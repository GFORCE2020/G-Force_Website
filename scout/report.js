// report.js — the Excel file of the Scout: every team side by side, a sheet with graphs for each team, the drivers,
// and every answer. The file itself is made by assets/app/report.js, on this device.
import '../assets/app/report.js';
import { tipsOf } from './analytics.js';
import { MATCH, PIT, allQs } from './questions.js';
const G = window.GFReport, { S, C, heads, d1 } = G;
const END = 'D9822B', pct = v => v == null ? null : [v / 100, S.pct], mName = r => (r.mtype === 'p' ? 'P' : 'Q') + r.match, num = v => v === '' || v == null || !Number.isFinite(+v) ? null : +v;
const ans = v => num(v) != null ? +v : v ?? '', day = r => new Date(r.upd).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const pad = (R, n) => { while (R.length < n) R.push([]); return R; };
const FEW = 60; // a sheet for each of the best teams; the rest are still in the lists

function teamSheet(t, where) {
  const k = [['Average', t.total], ['Best match', t.best < 0 ? null : t.best, 1], ['Average AUTO', t.auto], ['Average TeleOp', t.tele], ['Average Endgame', t.end], ['Average cycles', t.cycles], ['HIVE TIPS per match', t.tips], ['AUTO tips', t.tipsA], ['TeleOp tips', t.tipsT], ['Auto success', t.autoOk, 2], ['Consistency', t.cons, 2], ['Reliability', t.rel, 2], ['Fouls per match', t.fouls], ['Want as partner', t.partner, 2], ['Matches', t.n, 1]];
  const R = [[[`${t.team} ${t.name || ''}`.trim(), S.title]], [[`${t.n} match${t.n === 1 ? '' : 'es'} scouted · ${where}. From our scouts’ answers, not official.`, S.note]], [], k.map(x => [x[0], S.small]), k.map(([, v, f]) => v == null ? ['–', S.big] : f === 2 ? [v / 100, S.bigpct] : [v, f ? S.bigint : S.big])], charts = [];
  const line = (r, v) => [mName(r), v, v == null ? null : d1(t.total), num(r.a.aPts), num(r.a.tPts), num(r.a.ePts), num(r.a.tCycles), tipsOf(r.a).au, tipsOf(r.a).te, r.a.tWho, r.a.xResult, r.region, r.scout, r.a.xStrength, r.a.xWeakness];
  const bare = (t.m || []).filter(r => !t.run.some(x => x.r === r)).sort((a, b) => (a.mtype === 'p') - (b.mtype === 'p') || a.match - b.match); // saved without points, so they come under the rows the graphs use
  if (t.run.length || bare.length) {
    pad(R, t.run.length ? 25 : 6).push([['Every match', S.h2]], heads(['Match', 'Points', 'Average', 'AUTO', 'TeleOp', 'Endgame', 'Cycles', 'AUTO tips', 'TeleOp tips', 'Driver', 'Result', 'Region', 'Scout', 'Strength', 'Weakness']));
    const a = R.length + 1; t.run.forEach(({ r, v }) => R.push(line(r, v))); const b = R.length; bare.forEach(r => R.push(line(r, null)));
    if (t.run.length) charts.push({ type: 'line', title: 'Points in every match', cat: 0, from: a, to: b, at: [0, 6, 6, 24], ser: [{ name: 'Points', col: 1, color: C.score, labels: 1 }, { name: 'Average', col: 2, color: C.avg, dash: 1 }] },
      { type: 'stack', title: 'AUTO, TeleOp and Endgame', cat: 0, from: a, to: b, at: [6, 6, 11, 24], ser: [{ name: 'AUTO', col: 3, color: C.auto }, { name: 'TeleOp', col: 4, color: C.tele }, { name: 'Endgame', col: 5, color: END }] });
  }
  if (t.drivers.length) {
    R.push([], [['Drivers', S.h2]], heads(['Driver', 'Matches', 'Average', 'Best'])); const a = R.length + 1; t.drivers.forEach(d => R.push([d.name, d.n, d1(d.avg), d.best]));
    if (t.run.length) charts.push({ type: 'col', title: 'By driver', cat: 0, from: a, to: R.length, at: [11, 6, 13, 24], ser: [{ name: 'Average', col: 2, color: C.score, labels: 1 }, { name: 'Best', col: 3, color: C.avg, labels: 1 }] });
  }
  if (t.pit) {
    R.push([], [['Pit interview', S.h2]], heads(['Question', '', '', '', '', '', 'Answer'])); allQs(PIT).forEach(q => { const v = (t.pit.a || {})[q.id]; if (v !== undefined && v !== '') R.push([q.t, null, null, null, null, null, ans(v)]); });
    if ((t.pit.autos || []).length) R.push(['Autos', null, null, null, null, null, t.pit.autos.map(x => x.name).join(', ')]);
  }
  return { name: `${t.team} ${t.name || ''}`.trim(), rows: R, widths: [15, 11, 12, 12, 12, 12, 13, 12, 12, 14, 12, 12, 14, 32, 32], charts };
}
const list = (name, title, L, groups, match) => {
  const qs = allQs(groups).filter(q => L.some(r => (r.a || {})[q.id] !== undefined && r.a[q.id] !== ''));
  return { name, charts: [], widths: [10, 24, ...(match ? [9, 10] : []), 14, 12, 20, ...qs.map(() => 20)], rows: [[[title, S.title]], [['Every answer our scouts saved.', S.note]], [], heads(['Team', 'Team name', ...(match ? ['Match', 'Alliance'] : []), 'Scout', 'Region', 'Saved', ...qs.map(q => q.t)]),
    ...L.map(r => [+r.team || r.team, r.teamName, ...(match ? [mName(r), r.alliance] : []), r.scout, r.region, day(r), ...qs.map(q => ans((r.a || {})[q.id]))])] };
};

// teams: the stats, best first. M and P: the match and pit entries. where: the region that is showing
export function scoutFile({ teams, M, P, where }) {
  const T = teams.slice().sort((a, b) => (b.total ?? -1) - (a.total ?? -1) || +a.team - +b.team), sheets = [], pts = T.filter(t => t.total != null), H = 21;
  const R = pad([[['All teams', S.title]], [[`${T.length} team${T.length === 1 ? '' : 's'} · ${where} · ${M.length} match entr${M.length === 1 ? 'y' : 'ies'} · ${P.length} pit interview${P.length === 1 ? '' : 's'}. Best average first. From our scouts’ answers, not official.`, S.note]]], H);
  R.push(heads(['Team', 'Team name', 'Matches', 'Average', 'Best match', 'Average AUTO', 'Average TeleOp', 'Average Endgame', 'Average cycles', 'HIVE TIPS per match', 'AUTO tips', 'TeleOp tips', 'Auto success', 'Endgame success', 'Consistency', 'Reliability', 'Fouls per match', 'Want as partner', 'Drivers', 'Pit done']));
  T.forEach(t => R.push([String(t.team), t.name, t.n, d1(t.total), t.best == null || t.best < 0 ? null : t.best, d1(t.auto), d1(t.tele), d1(t.end), d1(t.cycles), d1(t.tips), d1(t.tipsA), d1(t.tipsT), pct(t.autoOk), pct(t.endOk), pct(t.cons), pct(t.rel), d1(t.fouls), pct(t.partner), t.drivers.map(d => d.name).join(', '), t.pit ? 'Yes' : 'No']));
  const from = H + 2, to = H + 1 + Math.min(20, pts.length), top = pts.length > 20 ? ' (top 20)' : '';
  sheets.push({ name: 'Teams', rows: R, widths: [10, 26, 10, 10, 10, 11, 11, 11, 11, 13, 11, 11, 11, 11, 12, 11, 11, 11, 24, 10], charts: pts.length ? [
    { type: 'col', title: 'Average and best match' + top, cat: 0, from, to, at: [0, 2, 7, 20], ser: [{ name: 'Average', col: 3, color: C.score, labels: pts.length <= 12 }, { name: 'Best match', col: 4, color: C.avg, labels: pts.length <= 12 }] },
    { type: 'stack', title: 'Average AUTO, TeleOp and Endgame' + top, cat: 0, from, to, at: [7, 2, 15, 20], ser: [{ name: 'AUTO', col: 5, color: C.auto }, { name: 'TeleOp', col: 6, color: C.tele }, { name: 'Endgame', col: 7, color: END }] }] : [] });
  const D = T.flatMap(t => t.drivers.map(d => ({ ...d, t }))).sort((a, b) => b.avg - a.avg);
  if (D.length) {
    const Q = pad([[['Drivers', S.title]], [['From “Who was driving?”. Points are for that robot, from our scouts’ answers.', S.note]]], H); Q.push(heads(['Driver', 'Team', 'Team name', 'Matches', 'Average', 'Best'])); D.forEach(d => Q.push([d.name, String(d.t.team), d.t.name, d.n, d1(d.avg), d.best]));
    sheets.push({ name: 'Drivers', rows: Q, widths: [22, 12, 28, 12, 12, 12, 12, 12], charts: [{ type: 'col', title: 'Average and best for each driver' + (D.length > 20 ? ' (top 20)' : ''), cat: 0, from, to: H + 1 + Math.min(20, D.length), at: [0, 2, 8, 20], ser: [{ name: 'Average', col: 4, color: C.score, labels: D.length <= 12 }, { name: 'Best', col: 5, color: C.avg, labels: D.length <= 12 }] }] });
  }
  T.slice(0, FEW).forEach(t => sheets.push(teamSheet(t, where)));
  const by = (a, b) => +a.team - +b.team || (a.match || 0) - (b.match || 0);
  if (M.length) sheets.push(list('All match answers', 'All match answers', M.slice().sort(by), MATCH, true));
  if (P.length) sheets.push(list('All pit answers', 'All pit answers', P.slice().sort(by), PIT, false));
  return G.file(sheets);
}
