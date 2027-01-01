// predict.js — a rough guess of a match score. Each robot counts with its average from our own scouting; a team we have not
// scouted counts with FTCScout's OPR (its estimate of what that team adds by itself). No number is ever made up.
import { official, label } from './official.js';

// a team's matches that are not played yet, from FTCScout
export async function upcoming(team) {
  const t = await official(team); if (!t) return [];
  const num = L => L.map(q => String(q.teamNumber));
  return t.matches.filter(m => !m.us).sort((a, b) => String(a.at || '9').localeCompare(String(b.at || '9'))).map(m => {
    const us = [String(t.number), ...num(m.partners)], them = num(m.rivals);
    return { label: label(m), side: m.side, at: m.at, red: m.side === 'red' ? us : them, blue: m.side === 'red' ? them : us };
  });
}
const sum = v => v.reduce((a, b) => a + b, 0), ok = v => typeof v === 'number' && Number.isFinite(v);
// robots: [{ team, pts, swing }] for each side -> the guess
export function guess(red, blue) {
  const side = L => { const k = L.filter(r => ok(r.pts)), sw = L.filter(r => ok(r.swing)); return { pts: k.length ? Math.max(0, sum(k.map(r => r.pts))) : null, full: k.length === L.length, swing: sw.length ? Math.sqrt(sum(sw.map(r => r.swing ** 2))) : null, all: sw.length === L.length }; };
  const r = side(red), b = side(blue), s = [r.swing, b.swing].filter(ok), swing = s.length ? Math.sqrt(sum(s.map(x => x * x))) : null, sure = r.full && b.full;
  const gap = sure ? r.pts - b.pts : null;
  return { red: r, blue: b, swing, allSwing: r.all && b.all, gap, call: !sure ? 'none' : Math.round(r.pts) === Math.round(b.pts) || (swing != null && Math.abs(gap) < swing) ? 'close' : gap > 0 ? 'red' : 'blue' };
}

const SLOTS = [['r1', 'Red 1'], ['r2', 'Red 2'], ['b1', 'Blue 1'], ['b2', 'Blue 2']];
// stat(team): our own numbers for it. name(team): a promise of its name
export function createPredict(box, { stat, name, me, esc, fmt, load, save }) {
  const $ = s => box.querySelector(s); let pick = load('guess', {}), next = null, no = 0, wait;
  if (!pick || typeof pick !== 'object') pick = {};
  box.innerHTML = `<div class="card"><h2 class="d">Score <em>prediction</em></h2>
      <p class="mut">Type the four teams, or tap one of our next matches.</p>
      <div class="chips ckNext" id="gNext"></div><p class="fine" id="gMsg"></p>
      <div class="gform">${SLOTS.map(([k, t]) => `<label class="f g${k[0]}">${t}<input class="in" id="g-${k}" type="number" inputmode="numeric" min="1" placeholder="Team #"></label>`).join('')}</div></div>
    <div id="gOut" aria-live="polite"></div>`;
  const put = () => SLOTS.forEach(([k]) => { $('#g-' + k).value = /^\d{1,6}$/.test(pick[k]) ? pick[k] : ''; });
  put();
  async function robot(team) {
    const s = stat(team), nm = name(team), base = { team, name: (s && s.name) || '' };
    if (s && ok(s.total)) return { ...base, src: 'us', n: s.run.length, pts: s.total, swing: s.swing, auto: s.auto, tele: s.tele, end: s.end, tips: s.tips };
    let t = null, off = false; try { t = await official(team); } catch (e) { off = true; }
    const q = t && t.stats; base.name = base.name || (t && t.name) || ((await nm) || {}).name || '';
    if (q && q.tot && ok(q.tot.value)) return { ...base, src: 'ftc', pts: q.tot.value, swing: null, auto: q.auto && q.auto.value, dc: q.dc && q.dc.value };
    return { ...base, src: off ? 'off' : 'none', pts: null, swing: null };
  }
  const SRC = { us: r => `Our scouting · ${r.n} match${r.n === 1 ? '' : 'es'}`, ftc: () => 'Not scouted · FTCScout OPR', none: () => 'No data', off: () => 'Not scouted, and FTCScout could not be reached' };
  async function show() {
    const id = ++no, T = SLOTS.map(([k]) => pick[k] || ''), out = $('#gOut');
    if (!T.some(Boolean)) { out.innerHTML = ''; return; }
    if (!T.every(t => /^\d{1,6}$/.test(t) && +t)) { out.innerHTML = '<p class="note">Type all four team numbers to see the guess.</p>'; return; }
    if (new Set(T.map(Number)).size < 4) { out.innerHTML = '<p class="note">The same team is in there twice.</p>'; return; }
    const slow = setTimeout(() => { if (id === no) out.innerHTML = '<p class="mut"><span class="spin"></span> Getting the numbers…</p>'; }, 200);
    const R = await Promise.all(T.map(t => robot(String(+t)))); clearTimeout(slow); if (id !== no) return;
    const red = R.slice(0, 2), blue = R.slice(2), g = guess(red, blue), n = v => ok(v) ? fmt(v) : '–', gone = R.filter(r => !ok(r.pts)).map(r => r.team);
    const big = (s, t) => `<div class="gs ${t.toLowerCase()}"><span>${t}</span><b>${s.pts == null ? 'No data' : Math.round(s.pts) + (s.full ? '' : ' + ?')}</b><small>${s.swing == null ? 'usual swing not known' : `usually ± ${Math.round(s.swing)}${s.all ? '' : ' (one robot only)'}`}</small></div>`;
    const call = { none: `Can’t say who is ahead: no data for ${gone.join(' and ')}.`, close: 'Too close to call.', red: `Red looks ahead by about ${Math.abs(Math.round(g.red.pts) - Math.round(g.blue.pts))}.`, blue: `Blue looks ahead by about ${Math.abs(Math.round(g.red.pts) - Math.round(g.blue.pts))}.` }[g.call];
    const few = R.filter(r => r.src === 'us' && r.n < 3), ftc = R.some(r => r.src === 'ftc');
    const part = (L, k) => { const v = L.map(r => r[k]); return v.every(ok) ? fmt(sum(v)) : '–'; }, dc = L => { const v = L.map(r => r.src === 'ftc' ? r.dc : ok(r.tele) && ok(r.end) ? r.tele + r.end : null); return v.every(ok) ? fmt(sum(v)) : '–'; };
    const rows = [['AUTO', L => part(L, 'auto')], ...(ftc ? [['TeleOp and Endgame', dc]] : [['TeleOp', L => part(L, 'tele')], ['Endgame', L => part(L, 'end')]])];
    out.innerHTML = `<div class="card gbox"><p class="gtag">Just a guess</p><div class="gscore">${big(g.red, 'Red')}<i>/</i>${big(g.blue, 'Blue')}</div>
        <p class="gcall ${g.call}">${call}</p>${g.call !== 'none' && g.swing == null ? '<p class="fine gmid">No team here has 3 scouted matches yet, so we can’t tell how far off this can be.</p>' : ''}
        <table class="cmpt gparts"><thead><tr><th></th><th>Red</th><th>Blue</th></tr></thead><tbody>${rows.map(([t, f]) => `<tr><td>${t}</td><td>${f(red)}</td><td>${f(blue)}</td></tr>`).join('')}</tbody></table></div>
      <div class="gteams">${R.map((r, i) => `<div class="card gt ${i < 2 ? 'red' : 'blue'}"><b>${esc(r.team)}</b><span>${esc(r.name)}</span><em>${ok(r.pts) ? fmt(r.pts) : 'No data'}</em>
        <small>${SRC[r.src](r)}</small><small>AUTO ${n(r.auto)} · ${r.src === 'ftc' ? `TeleOp and Endgame ${n(r.dc)}` : `TeleOp ${n(r.tele)} · Endgame ${n(r.end)}`}${ok(r.swing) ? ` · ± ${fmt(r.swing)}` : ''}${ok(r.tips) ? ` · HIVE TIPS ${fmt(r.tips)}` : ''}</small>${r.src === 'us' && r.n < 3 ? '<small class="warn">Fewer than 3 matches scouted, so this can be far off</small>' : ''}</div>`).join('')}</div>
      <p class="fine">How it works: the two robots’ averages added together. ${few.length ? `Only a few matches for ${few.map(r => esc(r.team)).join(', ')}. ` : ''}It doesn’t know about penalties, defence or a robot breaking. “Too close to call” means the gap is smaller than the usual swing.${ftc ? ' OPR is FTCScout’s own estimate from official scores.' : ''}</p>`;
  }
  async function matches() {
    const el = $('#gNext'), msg = $('#gMsg');
    try { next = await upcoming(me.team); } catch (e) { next = null; msg.textContent = 'Our next matches could not be loaded from FTCScout. You can still type the teams.'; el.innerHTML = ''; return; }
    el.innerHTML = next.slice(0, 12).map((m, i) => `<button type="button" data-i="${i}">${esc(m.label)}<small>${m.side}${m.at ? ' · ' + esc(new Date(m.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })) : ''}</small></button>`).join('');
    msg.textContent = next.length ? '' : `FTCScout has no upcoming matches for ${me.team} yet. They show up here once the match list is out.`;
  }
  $('#gNext').onclick = e => { const b = e.target.closest('button'), m = b && next && next[b.dataset.i]; if (!m) return; pick = { r1: m.red[0] || '', r2: m.red[1] || '', b1: m.blue[0] || '', b2: m.blue[1] || '' }; save('guess', pick); put(); show(); };
  box.addEventListener('input', e => { const k = (e.target.id || '').slice(2); if (!SLOTS.some(s => s[0] === k)) return; pick[k] = e.target.value.trim().slice(0, 6); save('guess', pick); no++; clearTimeout(wait); wait = setTimeout(show, 450); });
  return { open() { matches(); show(); } };
}
