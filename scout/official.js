import { livePanel } from './live.js';
// official.js — a team's official BIOBUZZ results from FTCScout: events, qualification matches, playoffs, scores and penalties.
const SEASON = 2026; // 2026–27, BIOBUZZ
const SIDE = 'autoLeavePoints autoHivePoints autoParkPoints autoPoints dcHivePoints dcFlowerPoints dcGardenPoints dcParkPoints dcPoints tips swarmRp pollinator1Rp pollinator2Rp minorsCommitted majorsCommitted penaltyPointsCommitted penaltyPointsByOpp totalPoints';
const QUERY = `query($n:Int!,$s:Int!){teamByNumber(number:$n){number name updatedAt location{city state country}
  quickStats(season:$s){count tot{value rank} auto{value rank} dc{value rank}}
  awards(season:$s){type placement eventCode}
  events(season:$s){eventCode event{name start end} stats{... on TeamEventStats2026{rank rp}}}
  matches(season:$s){alliance surrogate noShow dq eventCode match{id tournamentLevel series matchNum hasBeenPlayed scheduledStartTime
    teams{teamNumber alliance team{name}} scores{... on MatchScores2026{red{${SIDE}} blue{${SIDE}}}}}}}}`;

const kept = new Map(); // team -> { at, p }, for a minute, so tapping around doesn't ask again
export function official(team, fresh) {
  const n = +team, old = kept.get(n);
  if (!fresh && old && Date.now() - old.at < 60000) return old.p;
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 15000);
  const p = fetch('https://api.ftcscout.org/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: QUERY, variables: { n, s: SEASON } }), signal: stop.signal })
    .then(r => { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
    .then(j => { if (j.errors || !j.data) throw new Error('data'); return j.data.teamByNumber && tidy(j.data.teamByNumber); })
    .finally(() => clearTimeout(t));
  kept.set(n, { at: Date.now(), p }); p.catch(() => { if ((kept.get(n) || {}).p === p) kept.delete(n); });
  return p;
}
function tidy(t) {
  const matches = (t.matches || []).filter(m => m.match).map(m => {
    const x = m.match, quals = x.tournamentLevel === 'Quals', red = m.alliance === 'Red', s = x.hasBeenPlayed && x.scores && x.scores.red && x.scores.blue ? x.scores : null;
    const us = s && (red ? s.red : s.blue), them = s && (red ? s.blue : s.red);
    return {
      event: m.eventCode, id: x.id, quals, no: quals ? x.matchNum : x.series || x.matchNum, again: !quals && x.matchNum > 1 ? x.matchNum : 0,
      side: red ? 'red' : 'blue', us, them, at: x.scheduledStartTime, dq: m.dq, noShow: m.noShow, surrogate: m.surrogate,
      result: !s ? '' : us.totalPoints > them.totalPoints ? 'Win' : us.totalPoints < them.totalPoints ? 'Loss' : 'Tie',
      partners: (x.teams || []).filter(q => q.alliance === m.alliance && q.teamNumber !== t.number), rivals: (x.teams || []).filter(q => q.alliance !== m.alliance),
    };
  }).sort((a, b) => (b.quals - a.quals) || a.no - b.no || a.again - b.again);
  const events = (t.events || []).map(e => ({ code: e.eventCode, ...(e.event || {}), rank: e.stats && e.stats.rank, awards: (t.awards || []).filter(a => a.eventCode === e.eventCode), matches: matches.filter(m => m.event === e.eventCode) }))
    .sort((a, b) => String(b.start || '').localeCompare(String(a.start || '')));
  // FTC Events only has a page for teams signed up this season; this is the best sign of that FTCScout gives
  const signed = events.length > 0 || String(t.updatedAt || '') >= SEASON + '-08';
  return { number: t.number, name: t.name, signed, loc: t.location ? [t.location.city, t.location.state, t.location.country].filter(Boolean).join(', ') : '', stats: t.quickStats, events, matches };
}
export const label = m => (m.quals ? 'Q' : 'P') + m.no + (m.again ? '-' + m.again : '');
export const fouls = s => { const a = s.minorsCommitted || 0, b = s.majorsCommitted || 0; return a + b ? [a && `${a} minor`, b && `${b} major`].filter(Boolean).join(', ') : 'none'; };
const record = L => { const c = r => L.filter(m => m.result === r).length; return `${c('Win')}–${c('Loss')}–${c('Tie')}`; };
const avg = v => v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
const ROWS = [
  ['Auto', s => s.autoPoints, 1], ['Leave', s => s.autoLeavePoints], ['Hive', s => s.autoHivePoints], ['Park', s => s.autoParkPoints],
  ['TeleOp and Endgame', s => s.dcPoints, 1], ['Hive', s => s.dcHivePoints], ['Flowers', s => s.dcFlowerPoints], ['Garden', s => s.dcGardenPoints], ['Park', s => s.dcParkPoints], ['Hive tips', s => s.tips],
  ['Penalties made', fouls, 1], ['Points given to the other side', s => s.penaltyPointsCommitted], ['Points got from their penalties', s => s.penaltyPointsByOpp],
  ['Final score', s => s.totalPoints, 1],
];

export function officialView({ form, input, out, esc, fmt }) {
  let ask = 0, now = '';
  const who = L => L.map(q => `<button type="button" class="linkbtn" data-o="${esc(q.teamNumber)}">${esc(q.teamNumber)}</button> ${esc((q.team || {}).name || '')}`).join(' · ') || '–';
  const day = d => d ? new Date(d + 'T12:00').toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  const place = n => n ? n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th') : '';
  const RP = [['swarmRp', 'Swarm'], ['pollinator1Rp', 'Pollinator 1'], ['pollinator2Rp', 'Pollinator 2']];
  function row(m) {
    const top = `<b>${esc(label(m))}</b><i class="al ${m.side}">${m.side}</i>`;
    if (!m.us) return `<div class="mrow orow"><div class="oplain">${top}<span>Not played yet</span><small>${m.at ? esc(new Date(m.at).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) : ''}</small></div></div>`;
    const notes = [m.dq && 'This team was disqualified in this match.', m.noShow && 'This team did not show up.', m.surrogate && 'Surrogate match: it does not count for their ranking.'].filter(Boolean);
    const rp = s => RP.filter(r => s[r[0]]).map(r => r[1]).join(', ') || 'none';
    return `<details class="mrow orow"><summary>${top}<em class="res ${m.result}">${m.result === 'Loss' ? 'Lost' : m.result === 'Win' ? 'Won' : 'Tie'}</em><span><strong>${m.us.totalPoints} – ${m.them.totalPoints}</strong></span><small>Penalties: ${esc(fouls(m.us))}</small></summary>
      <p class="mut">With ${who(m.partners)}<br>Against ${who(m.rivals)}</p>${notes.map(n => `<p class="note">${n}</p>`).join('')}
      <table class="cmpt otab"><thead><tr><th></th><th>Their alliance</th><th>Other alliance</th></tr></thead><tbody>${[...ROWS, ...(m.quals ? [['Bonus ranking points', rp]] : [])].map(([t, f, big]) => `<tr class="${big ? 'osum' : ''}"><td>${t}</td><td>${esc(f(m.us) ?? '–')}</td><td>${esc(f(m.them) ?? '–')}</td></tr>`).join('')}</tbody></table></details>`;
  }
  function draw(t) {
    const L = t.matches.filter(m => m.us), st = t.stats, tile = (v, l) => `<div class="tile"><b>${v}</b><span>${l}</span></div>`;
    const head = `<div class="row wrap ohead"><div class="grow"><h3 class="d"><em>${esc(t.number)}</em> ${esc(t.name)}</h3><p class="mut">${esc(t.loc)}</p></div><button type="button" class="ghost sm" data-o="again">Refresh</button><a class="link" href="https://ftcscout.org/teams/${esc(t.number)}" target="_blank" rel="noopener">FTCScout page ↗</a></div><div data-live></div>`;
    const live = () => livePanel(out.querySelector('[data-live]'), [['Team', 'team/' + t.number]], t.signed ? '' : 'This team may not be signed up for BIOBUZZ yet, so FTC Events may have no page for it.');
    if (!t.matches.length) {
      out.innerHTML = head + `<div class="empty"><div class="hex"></div><p>${esc(t.name)} has no official BIOBUZZ matches on FTCScout yet.${t.events.length ? '<br>Signed up for: ' + t.events.map(e => `${esc(e.name || e.code)} (${esc(day(e.start))})`).join(', ') + '.' : ''}<br>Their matches show up here after they play. ${t.signed ? 'FTC Events above can have them first.' : ''}</p></div>`; live(); return;
    }
    const mine = L.map(m => m.us.totalPoints);
    out.innerHTML = head + `<h4 class="lsrc">From FTCScout</h4><div class="tiles">${tile(record(L), 'Won – lost – tied')}${tile(fmt(avg(mine)), 'Avg alliance score')}${tile(mine.length ? Math.max(...mine) : '–', 'Best alliance score')}${tile(st && st.tot ? fmt(st.tot.value) : '–', st && st.tot ? `OPR · ${place(st.tot.rank)} of ${st.count}` : 'OPR')}</div>
      ${st && st.tot ? `<p class="fine">OPR is FTCScout's estimate of the points this team adds by itself: ${fmt(st.auto && st.auto.value)} in auto and ${fmt(st.dc && st.dc.value)} in TeleOp.</p>` : ''}
      ${t.events.map(e => { const q = e.matches.filter(m => m.quals), p = e.matches.filter(m => !m.quals), done = l => l.filter(m => m.us);
        return `<section class="oev"><h3>${esc(e.name || e.code)}</h3><p class="mut">${esc(day(e.start))}${e.rank ? ` · ranked ${place(e.rank)}` : ''}${e.awards.length ? ' · ' + e.awards.map(a => esc(String(a.type).replace(/([a-z])([A-Z])/g, '$1 $2') + (a.placement ? ' ' + place(a.placement) : ''))).join(', ') : ''}</p>
        ${[['Qualification', q], ['Playoffs', p]].map(([n, l]) => l.length ? `<h4>${n} · ${l.length} match${l.length > 1 ? 'es' : ''} · ${record(done(l))}</h4>${l.map(row).join('')}` : '').join('') || '<p class="mut">No matches yet.</p>'}</section>`; }).join('')}
      <p class="fine">Official results from FTCScout, BIOBUZZ 2026–27 only. Scores and penalties belong to the whole alliance, not one robot. Tap a match to see how the points were scored.</p>`;
    live();
  }
  async function show(team, fresh) {
    team = String(team || '').trim(); input.value = now = team;
    if (!/^\d{1,6}$/.test(team) || !+team) { out.innerHTML = '<p class="note">Type a team number, for example 25100.</p>'; return; }
    const id = ++ask; out.innerHTML = '<p class="mut"><span class="spin"></span> Getting official results from FTCScout…</p>';
    try {
      const t = await official(team, fresh); if (id !== ask) return;
      if (t) draw(t); else out.innerHTML = `<p class="note">FTCScout has no team ${esc(team)}.</p>`;
    } catch (e) { if (id === ask) out.innerHTML = '<p class="note">Could not reach FTCScout. Check the internet and try again. <button type="button" class="linkbtn" data-o="again">Try again</button></p>'; }
  }
  out.onclick = e => { const b = e.target.closest('[data-o]'); if (!b) return; if (b.dataset.o === 'again') show(now, true); else { show(b.dataset.o); form.scrollIntoView({ block: 'center' }); } };
  return { show, clear: () => { ask++; out.innerHTML = ''; } };
}
