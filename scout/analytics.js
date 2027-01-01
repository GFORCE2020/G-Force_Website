// analytics.js — how good and how steady a team is, from the scouts' own answers, and teams side by side.
// Used by the team Scout and the public Scouter. Nothing here is guessed: too little data shows "–".
import '../assets/app/charts.js';
const C = window.GFCharts, { esc, fmt } = C;
document.documentElement.dataset.gfdark = '1'; // the scouters are always dark

const MIN = 3; // matches needed before we call a team steady or not
const TROUBLE = ['aFail', 'tJam', 'tStuck', 'eFail']; // AUTO failure, jam, stuck or lost control, failed Endgame
export const pc = v => v == null ? '–' : Math.round(v) + '%';
const order = (a, b) => String(a.region || '').localeCompare(String(b.region || '')) || (a.mtype === b.mtype ? a.match - b.match : a.mtype === 'q' ? -1 : 1);
const mName = r => (r.mtype === 'p' ? 'P' : 'Q') + r.match;

// HIVE TIPS a scout counted in one match. Nothing counted is null, never 0, and an old "Yes, it tipped" stays a Yes
const cnt = v => v === '' || v == null || !Number.isFinite(+v) ? null : +v;
export const tipsOf = a => { const au = cnt(a.aTips), te = cnt(a.tTips); return { au, te, all: au == null || te == null ? null : au + te }; };
export const tipText = a => { const t = tipsOf(a); return t.all != null ? `${t.all} tip${t.all === 1 ? '' : 's'}` : t.au != null ? `${t.au} AUTO tip${t.au === 1 ? '' : 's'}` : t.te != null ? `${t.te} TeleOp tip${t.te === 1 ? '' : 's'}` : ''; };
export function tipAvg(m) {
  const L = m.map(r => tipsOf(r.a || {})), avg = k => { const v = L.map(t => t[k]).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  return { tipsA: avg('au'), tipsT: avg('te'), tips: avg('all') };
}

// extra numbers for one team; m = its match entries, total(r) = the points it scored in one
export function steady(m, total) {
  const run = m.slice().sort(order).map(r => ({ r, v: total(r) })).filter(x => x.v != null), v = run.map(x => x.v), n = v.length;
  const mean = n ? v.reduce((a, b) => a + b, 0) / n : 0, swing = n >= MIN ? Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1)) : null;
  const seen = m.filter(r => TROUBLE.some(k => r.a[k] !== undefined && r.a[k] !== ''));
  const D = {}; for (const { r, v: p } of run) { const n = String(r.a.tWho || '').trim(); if (n) (D[n.toLowerCase()] = D[n.toLowerCase()] || { n, v: [] }).v.push(p); }
  const drivers = Object.values(D).map(d => ({ name: d.n, n: d.v.length, avg: d.v.reduce((a, b) => a + b, 0) / d.v.length, best: Math.max(...d.v) })).sort((a, b) => b.avg - a.avg);
  return {
    ...tipAvg(m), drivers, run, swing, cons: swing == null || mean <= 0 ? null : Math.max(0, 100 * (1 - swing / mean)),
    rel: seen.length ? 100 * seen.filter(r => !TROUBLE.some(k => r.a[k] === 'Yes')).length / seen.length : null,
  };
}
export const HOW = `<details class="mrow"><summary><b>?</b><span>How these numbers work</span></summary>
  <div class="ans"><span>Auto success</span><b>Matches where your scouts said the AUTO routine was completed</b></div>
  <div class="ans"><span>HIVE TIPS</span><b>Average of the matches where your scouts counted them. A match without a count is left out</b></div>
  <div class="ans"><span>Consistency</span><b>100% means the same score every match. Needs ${MIN} scored matches</b></div>
  <div class="ans"><span>Usual swing</span><b>How far scores normally move from the average (standard deviation)</b></div>
  <div class="ans"><span>Reliability</span><b>Matches with no AUTO failure, jam, loss of control or failed Endgame</b></div></details>`;

// one team's score, match by match
export function scoreLine(t, w) {
  const who = (t.drivers || []).length ? `<h3 class="d">By driver</h3><table class="cmpt"><thead><tr><th>Driver</th><th>Matches</th><th>Avg</th><th>Best</th></tr></thead><tbody>${t.drivers.map(d => `<tr><td><b>${esc(d.name)}</b></td><td>${d.n}</td><td>${fmt(d.avg)}</td><td>${fmt(d.best)}</td></tr>`).join('')}</tbody></table>` : '';
  if (!t.run || t.run.length < 2) return who;
  return who + `<h3 class="d">Score progression</h3>${C.line({ w, name: `Points per match, team ${t.team}`, labels: t.run.map(x => mName(x.r)), tips: t.run.map(x => mName(x.r) + (x.r.region ? ' · ' + x.r.region : '')), series: [{ name: 'Points', color: 'var(--t1)', pts: t.run.map(x => x.v) }, { name: 'Average', color: 'var(--gmut)', dash: 1, pts: t.run.map(() => t.total) }] })}`;
}

const MAX = 6;
const ROWS = [['Matches scouted', 'n', fmt, 0], ['Drivers', 'drivers', v => v && v.length ? v.map(d => esc(d.name)).join(', ') : '–', 0], ['Avg contribution', 'total', fmt, 1], ['Best match', 'best', v => v == null || v < 0 ? '–' : fmt(v), 1], ['Avg AUTO', 'auto', fmt, 1], ['Avg TeleOp', 'tele', fmt, 1], ['Avg Endgame', 'end', fmt, 1],
  ['HIVE TIPS / match', 'tips', fmt, 1], ['HIVE TIPS in AUTO', 'tipsA', fmt, 1], ['HIVE TIPS in TeleOp', 'tipsT', fmt, 1],
  ['Auto success', 'autoOk', pc, 1], ['Endgame success', 'endOk', pc, 1], ['Consistency', 'cons', pc, 1], ['Usual swing', 'swing', v => v == null ? '–' : '±' + fmt(v), -1], ['Reliability', 'rel', pc, 1], ['Fouls / match', 'fouls', fmt, -1], ['Want as partner', 'partner', pc, 1]];

// box: where it draws. list(): the teams to choose from (stats). open(team): shows a team.
export function createCompare(box, { list, load, save, open }) {
  box.classList.add('gfc'); // the graph colours
  let slots = load('cmp', []), last = ''; // a team keeps its place, so its colour never changes
  if (!Array.isArray(slots)) slots = [];
  slots = Array.from({ length: MAX }, (_, i) => /^\d{1,6}$/.test(slots[i]) ? String(slots[i]) : null);
  const keep = () => { save('cmp', slots); render(); };
  const add = t => { const i = slots.indexOf(null); if (i >= 0 && t && !slots.includes(t)) slots[i] = t; };
  function render() {
    const all = list().filter(t => t.n), by = Object.fromEntries(all.map(t => [t.team, t]));
    const on = slots.map((s, i) => s && by[s] ? { t: by[s], color: `var(--t${i + 1})` } : null).filter(Boolean), left = all.filter(t => !slots.includes(t.team)).sort((a, b) => +a.team - +b.team);
    const w = Math.max(280, Math.min(900, box.clientWidth - 2));
    let h = `<p class="mut">Pick three or more teams (up to ${MAX}) to see them side by side.</p>
      <div class="row wrap anpick">${on.map(({ t, color }) => `<button type="button" class="ghost sm" data-rm="${esc(t.team)}" aria-label="Remove team ${esc(t.team)}"><i style="background:${color}"></i>${esc(t.team)} ×</button>`).join('')}
      ${left.length && on.length < MAX ? `<select class="in" aria-label="Add a team"><option value="">+ Add a team</option>${left.map(t => `<option value="${esc(t.team)}">${esc(t.team)}${t.name ? ' · ' + esc(t.name) : ''}</option>`).join('')}</select>` : ''}
      ${all.length > 2 ? '<button type="button" class="ghost sm" data-top>Top 3 by average</button>' : ''}</div>`;
    if (!all.length) h = '<div class="empty"><div class="hex"></div><p>No matches scouted here yet. Save match entries first, then compare the teams.</p></div>';
    else if (on.length > 1) {
      const T = on.map(o => o.t), ser = on.map(o => ({ name: o.t.team, color: o.color }));
      h += `<h3 class="d">Side by side</h3><div class="tablewrap" tabindex="0"><table class="cmpt ancmp"><thead><tr><th></th>${on.map(({ t, color }) => `<th><i style="background:${color}"></i><button type="button" data-open="${esc(t.team)}">${esc(t.team)}</button><small>${esc(t.name || '')}</small></th>`).join('')}</tr></thead><tbody>${ROWS.map(([name, k, f, good]) => {
        const v = T.map(t => t[k] == null || (k === 'best' && t[k] < 0) ? null : t[k]), known = v.filter(x => x != null), top = good && known.length > 1 && new Set(known).size > 1 ? (good > 0 ? Math.max(...known) : Math.min(...known)) : null;
        return `<tr><td>${name}</td>${v.map(x => `<td${x != null && x === top ? ' class="best"' : ''}>${f(x)}${x != null && x === top ? ' <span aria-label="best">★</span>' : ''}</td>`).join('')}</tr>`;
      }).join('')}</tbody></table></div><p class="fine">★ marks the best of these teams.</p>`;
      h += `<h3 class="d">Average points</h3>${C.stack({ w, name: 'Average AUTO, TeleOp and Endgame points per team', parts: [{ name: 'AUTO', color: 'var(--c1)' }, { name: 'TeleOp', color: 'var(--c2)' }, { name: 'Endgame', color: 'var(--c3)' }], cols: T.map(t => ({ label: t.team, tip: `${t.team} ${t.name || ''}`, vals: [t.auto, t.tele, t.end] })) })}`;
      h += `<h3 class="d">Success and reliability</h3>${C.bars({ series: ser, max: 100, unit: '%', rows: [['Auto success', 'autoOk'], ['Consistency', 'cons'], ['Reliability', 'rel']].map(([label, k]) => ({ label, vals: T.map(t => t[k] == null ? null : Math.round(t[k])) })) })}`;
      const n = Math.max(...T.map(t => t.run.length));
      if (n > 1) h += `<h3 class="d">Score progression</h3>${C.line({ w, h: 220, name: 'Points in each scouted match, in order', labels: Array.from({ length: n }, (_, i) => String(i + 1)), tips: Array.from({ length: n }, (_, i) => `Scouted match ${i + 1}`), series: on.map(({ t, color }) => ({ name: t.team, color, pts: Array.from({ length: n }, (_, i) => t.run[i] ? t.run[i].v : null) })) })}<p class="fine">Each team’s scouted matches in order, so match 1 is its first one.</p>`;
      h += HOW;
    } else h += `<div class="empty"><p>${on.length ? 'Add at least one more team.' : 'No teams picked yet.'}</p></div>`;
    if (h !== last || !box.firstChild) { last = h; box.innerHTML = h; }
  }
  box.addEventListener('change', e => { if (e.target.matches('select')) { add(e.target.value); keep(); } });
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.rm) { slots[slots.indexOf(b.dataset.rm)] = null; keep(); }
    else if (b.dataset.open) open(b.dataset.open);
    else if ('top' in b.dataset) { slots.fill(null); list().filter(t => t.total != null).sort((x, y) => y.total - x.total).slice(0, 3).forEach(t => add(t.team)); keep(); }
  });
  return { render, forget() { last = ''; } };
}
