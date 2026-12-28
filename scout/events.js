import { livePanel } from './live.js';
// events.js — one BIOBUZZ event: dates, place, rankings, matches and scores, with its live FTC Events page on top.
// FTC Events has no open data feed for web pages, so the tables come from FTCScout, which copies them a little later.
const SEASON = 2026; // 2026–27, BIOBUZZ
const HOME = { INPUQ: 'Pune', INDNQ: 'Delhi NCR', INMUQ: 'Mumbai', INCMP: 'Nationals' }; // the buttons on top, in date order
const GONE = ['INAHQ']; // still on FTCScout, but FTC Events took its page down (checked 28 December 2026)
const HEAD = 'code name start end type location{city state country}';
const LIST = `query($t:String,$r:RegionOption,$l:Int){eventsSearch(season:${SEASON},searchText:$t,region:$r,limit:$l){${HEAD}}}`;
const ONE = `query($c:String!){eventByCode(season:${SEASON},code:$c){${HEAD}
  teams{teamNumber team{name} stats{... on TeamEventStats2026{rank rp wins losses ties opr{totalPoints}}}}
  matches{id tournamentLevel series matchNum hasBeenPlayed scheduledStartTime teams{teamNumber alliance} scores{... on MatchScores2026{red{totalPoints} blue{totalPoints}}}}}}`;
async function ask(query, variables) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 15000);
  try {
    const r = await fetch('https://api.ftcscout.org/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }), signal: stop.signal });
    const j = r.ok ? await r.json() : null; if (!j || j.errors || !j.data) throw new Error('data'); return j.data;
  } finally { clearTimeout(t); }
}

export function eventsView({ quick, out, esc, fmt, onTeam }) {
  let id = 0, now = '', home = null, last = '', timer = 0;
  const day = d => new Date(d + 'T12:00').toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
  const dates = e => e.start === e.end ? day(e.start) : `${day(e.start)} – ${day(e.end)}`;
  const place = e => e.location ? [e.location.city, e.location.state, e.location.country].map(x => String(x || '').trim()).filter(Boolean).join(', ') : '';
  const team = n => `<button type="button" class="linkbtn" data-n="${esc(n)}">${esc(n)}</button>`;
  const wait = t => { out.innerHTML = `<p class="mut"><span class="spin"></span> ${t}</p>`; };
  const sorry = () => { out.innerHTML = '<p class="note">Could not load this. Check the internet and try again. <button type="button" class="linkbtn" data-again="1">Try again</button></p>'; };
  const pick = L => `<div class="evs">${L.map(e => `<button type="button" class="mrow evb" data-c="${esc(e.code)}"><b>${esc(e.name)}</b><small>${esc(dates(e))} · ${esc(place(e))}</small></button>`).join('')}</div>`;

  function match(m) {
    const s = m.hasBeenPlayed && m.scores && m.scores.red && m.scores.blue ? m.scores : null, side = c => m.teams.filter(t => t.alliance.toLowerCase() === c).map(t => team(t.teamNumber)).join(' ') || '–';
    const quals = m.tournamentLevel === 'Quals', tag = quals ? 'Q' + m.matchNum : 'P' + (m.series || m.matchNum) + (m.series && m.matchNum > 1 ? '-' + m.matchNum : '');
    const r = s && s.red.totalPoints, b = s && s.blue.totalPoints;
    return `<tr><td><b>${esc(tag)}</b></td><td class="evr${s && r > b ? ' w' : ''}">${side('red')}</td><td class="evs2">${s ? `<b>${r} – ${b}</b>` : `<small>${m.scheduledStartTime ? esc(new Date(m.scheduledStartTime).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) : 'Not played yet'}</small>`}</td><td class="evu${s && b > r ? ' w' : ''}">${side('blue')}</td></tr>`;
  }
  function draw(e) {
    const c = encodeURIComponent(e.code), nums = tables(e);
    out.innerHTML = `<div class="ohead"><h3 class="d">${esc(e.name)}</h3><p class="mut">${esc(dates(e))} · ${esc(place(e))} · ${esc(e.code)}</p></div><div data-live></div><div data-nums>${nums}</div>`;
    livePanel(out.querySelector('[data-live]'), [['Rankings', c + '/rankings'], ['Matches', c + '/qualifications'], ['Playoffs', c + '/playoffs'], ['Event', c]], GONE.includes(e.code) ? 'FTC Events has taken this event down, so it may be cancelled.' : '');
    // on the event days the FTCScout tables update by themselves every minute, while this tab is on screen
    clearInterval(timer); const today = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    if (today >= e.start && today <= e.end) timer = setInterval(() => { if (!document.hidden && out.offsetParent && now === e.code) renew(); }, 60000);
  }
  async function renew() { // only the tables, so the live page keeps its place
    const code = now, box = out.querySelector('[data-nums]'); if (!box) return;
    try { const e = (await ask(ONE, { c: code })).eventByCode; if (e && now === code && box.isConnected) { const at = [...box.querySelectorAll('.tablewrap')].map(x => x.scrollTop); box.innerHTML = tables(e); box.querySelectorAll('.tablewrap').forEach((x, i) => { x.scrollTop = at[i] || 0; }); } } catch (x) { /* keeps the last numbers */ }
  }
  function tables(e) {
    const T = (e.teams || []).slice().sort((a, b) => ((a.stats || {}).rank || 1e9) - ((b.stats || {}).rank || 1e9) || a.teamNumber - b.teamNumber), ranked = T.some(t => t.stats && t.stats.rank);
    const M = (e.matches || []).slice().sort((a, b) => (a.tournamentLevel === 'Quals' ? 0 : 1) - (b.tournamentLevel === 'Quals' ? 0 : 1) || (a.series || 0) - (b.series || 0) || a.matchNum - b.matchNum);
    const table = (title, L) => L.length ? `<h4>${title} · ${L.length}</h4><div class="tablewrap" tabindex="0"><table class="cmpt evm"><thead><tr><th></th><th>Red</th><th>Score</th><th>Blue</th></tr></thead><tbody>${L.map(match).join('')}</tbody></table></div>` : '';
    return `<div class="row wrap lhead"><h4 class="lsrc">From FTCScout</h4><button type="button" class="ghost sm" data-renew="1">Refresh</button></div>
      <section class="oev">${T.length ? `<h4>${ranked ? 'Rankings' : 'Teams'} · ${T.length}</h4><div class="tablewrap" tabindex="0"><table class="cmpt evm"><thead><tr>${ranked ? '<th>Rank</th>' : ''}<th>Team</th>${ranked ? '<th>RP</th><th>W–L–T</th><th>OPR</th>' : ''}</tr></thead><tbody>${T.map(t => { const s = t.stats || {}; return `<tr>${ranked ? `<td><b>${s.rank || '–'}</b></td>` : ''}<td>${team(t.teamNumber)} ${esc((t.team || {}).name || '')}</td>${ranked ? `<td>${fmt(s.rp)}</td><td>${s.rank ? `${s.wins}–${s.losses}–${s.ties}` : '–'}</td><td>${fmt(s.opr && s.opr.totalPoints)}</td>` : ''}</tr>`; }).join('')}</tbody></table></div>` : '<p class="mut">The team list is not out yet.</p>'}
      ${M.length ? table('Qualification matches', M.filter(m => m.tournamentLevel === 'Quals')) + table('Playoffs', M.filter(m => m.tournamentLevel !== 'Quals')) : '<p class="mut">No matches yet. The schedule and scores show up here when they are posted.</p>'}</section>
      <p class="fine">These tables come from FTCScout, which copies FTC Events a little later. If they differ, FTC Events is right. Tap a team number to see its results.</p>`;
  }
  async function show(code) {
    clearInterval(timer); const n = ++id; now = code; [...quick.children].forEach(b => b.classList.toggle('on', b.dataset.c === code)); wait('Getting the event…');
    try { const e = (await ask(ONE, { c: code })).eventByCode; if (n !== id) return; if (e) draw(e); else out.innerHTML = '<p class="note">There is no BIOBUZZ event with that code.</p>'; }
    catch (x) { if (n === id) sorry(); }
  }
  async function find(text) {
    clearInterval(timer); last = text; const n = ++id; now = ''; wait('Looking for events…'); [...quick.children].forEach(b => b.classList.remove('on'));
    try {
      const code = /^[a-z0-9]{4,12}$/i.test(text) ? text.toUpperCase() : '';
      const [one, many] = await Promise.all([code ? ask(ONE, { c: code }) : null, ask(LIST, { t: text, l: 20 })]); if (n !== id) return;
      if (one && one.eventByCode) { now = code; return draw(one.eventByCode); }
      const L = many.eventsSearch, t = text.toLowerCase(), hit = e => (e.name + ' ' + place(e)).toLowerCase().includes(t); // the search also returns loose matches
      if (L.length === 1 && hit(L[0])) return show(L[0].code);
      out.innerHTML = L.length ? (L.some(hit) ? '' : '<p class="mut">No exact match. The closest events:</p>') + pick(L) : '<p class="note">No BIOBUZZ event found. Try the city, like Pune, or the event code, like INMUQ.</p>';
    } catch (x) { if (n === id) sorry(); }
  }
  const open = () => { // Pune, Delhi NCR, Mumbai and Nationals, loaded the first time the tab opens
    if (home) return;
    home = ask(LIST, { r: 'IN', l: 40 }).then(d => {
      const L = d.eventsSearch.filter(e => HOME[e.code]).sort((a, b) => a.start.localeCompare(b.start));
      quick.innerHTML = L.map(e => `<button type="button" data-c="${esc(e.code)}">${HOME[e.code]}<small>${esc(day(e.start).replace(/,? \d{4}$/, ''))}</small></button>`).join('');
      [...quick.children].forEach(b => b.classList.toggle('on', b.dataset.c === now));
    }).catch(() => { home = null; if (!out.innerHTML) sorry(); });
  };
  out.onclick = e => {
    const b = e.target.closest('[data-c],[data-n],[data-again],[data-renew]'); if (!b) return;
    if (b.dataset.renew) return renew();
    if (b.dataset.c) show(b.dataset.c); else if (b.dataset.n) onTeam(b.dataset.n); else if (now) show(now); else if (last) find(last); else { out.innerHTML = ''; open(); }
  };
  const clear = () => { id++; now = last = ''; clearInterval(timer); out.innerHTML = ''; [...quick.children].forEach(b => b.classList.remove('on')); };
  return { open, show, find, clear };
}
