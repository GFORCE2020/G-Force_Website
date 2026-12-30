// checklist.js — the pit checklist: one list for each of our teams, YES or NO on every line, cleared for every match.
//
// One record per team, c-<team>, shared like every other entry: { id, kind: 'c', team, n, ticks, items, upd }.
//   n      the round. "Start next match" makes it one higher, and only ticks of the newest round count.
//   ticks  { line: { v, s, by, at } }  v is Y, N or '' · _label is the match, _side the alliance
//   items  { line: { t, g, off, s, by } }  lines a team added, and lines it removed (off)
// s counts up with every change, so the newest change wins even when a phone's clock is wrong (`at` is only shown).
// join() puts two copies together line by line, in any order, so two people ticking at once lose nothing.
// If both tap the same line at the same moment, NO wins: it is safer to check again.
import { upcoming } from './predict.js';

const OURS = '19013'; // stopper, turret and hood are on G-Force's robot
export const GROUPS = [
  { id: 'pit', t: 'In the pit', L: [
    ['bat', 'Battery above 13.67 V'], ['strap', 'Battery strapped in and its plug tight'], ['spare', 'Spare charged battery packed'],
    ['ds', 'DS (Driver Station) above 80%'], ['bank', 'Power bank and USB-C cable packed'], ['bolts', 'Bolts, gears, belts and chains tight'],
    ['wires', 'Wires and hubs plugged in'], ['spin', 'Wheels and intake spin freely'], ['size', 'Nothing sticks out of the 18 inch start size'],
    ['code', 'Newest code on the robot'], ['timer', 'Timer off in the auto code'], ['tele', 'TeleOp code ready'], ['cam', 'Camera and sensors clean'],
    ['tools', 'Spare parts and tools packed'], ['off', 'Robot turned off'],
  ] },
  { id: 'field', t: 'On the way and at the field', L: [
    ['plate', 'Plate changed to match our alliance'], ['auto', 'Auto is right for our alliance'], ['paths', 'Paths in sync with our alliance'],
    ['plan', 'Plan agreed with our partner'], ['glass', 'Safety glasses on'], ['pads', 'Gamepads connected'], ['cable', 'Gamepad wires clear'],
  ] },
  { id: 'start', t: 'Just before the start', L: [
    ['place', 'Robot placed on the field'], ['stop', 'Stopper down', OURS], ['turret', 'Turret aligned', OURS], ['hood', 'Hood down', OURS],
    ['on', 'Robot turned on after the turret reset', OURS], ['on2', 'Robot turned on', '!' + OURS], ['load', 'Exactly 4 POLLEN pre-loaded'], ['pick', 'Right auto picked on the Driver Station'],
  ] },
  { id: 'after', t: 'After the match', L: [['aoff', 'Robot turned off'], ['charge', 'Battery on charge'], ['dmg', 'Looked for damage']] },
];
const GID = new Set(GROUPS.map(g => g.id)), KEY = /^(_label|_side|[a-z]\w{0,20})$/, MAX = 40;
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '', int = v => Number.isInteger(+v) && +v > 0 && +v < 1e9 ? +v : 0;
const put = (o, f) => { const r = {}; for (const k of Object.keys(o && typeof o === 'object' ? o : {}).sort().slice(0, 200)) if (KEY.test(k) && o[k] && typeof o[k] === 'object') { const v = f(o[k], k); if (v) r[k] = v; } return r; };

// anything that arrives is rebuilt field by field, always in the same order, so equal lists are equal texts
export function clean(r) {
  if (!r || typeof r !== 'object' || !/^c-\d{1,6}$/.test(r.id) || !(+r.upd > 0)) return null;
  return {
    id: r.id, kind: 'c', team: r.id.slice(2), n: int(r.n) || 1,
    ticks: put(r.ticks, (x, k) => { const v = k === '_label' ? str(x.v, 12) : k === '_side' ? (['red', 'blue'].includes(x.v) ? x.v : '') : ['Y', 'N'].includes(x.v) ? x.v : ''; return int(x.s) ? { v, s: int(x.s), by: str(x.by, 40), at: +x.at > 0 ? +x.at : 0 } : null; }),
    items: put(r.items, x => int(x.s) ? { t: str(x.t, 90), g: GID.has(x.g) ? x.g : 'pit', off: x.off ? 1 : 0, s: int(x.s), by: str(x.by, 40) } : null),
    upd: +r.upd,
  };
}
const text = r => JSON.stringify([r.n, r.ticks, r.items]);
const newer = (a, b) => !a ? b : !b ? a : a.s !== b.s ? (a.s > b.s ? a : b) : a.v !== b.v && (a.v === 'N' || b.v === 'N') ? (a.v === 'N' ? a : b) : JSON.stringify(a) >= JSON.stringify(b) ? a : b;
const both = (a, b) => { const o = {}; for (const k of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) o[k] = newer(has(a, k) && a[k], has(b, k) && b[k]); return o; };
// mine and what arrived -> the two together. upd stays the same only when nothing changed, so a list is never sent round in circles
export function join(mine, came) {
  if (!mine) return came;
  const m = { ...mine, n: Math.max(mine.n, came.n), items: both(mine.items, came.items) };
  m.ticks = mine.n === came.n ? both(mine.ticks, came.ticks) : mine.n > came.n ? mine.ticks : came.ticks;
  const t = text(m), a = t === text(mine), b = t === text(came);
  m.upd = a && b ? Math.max(mine.upd, came.upd) : b ? (came.upd > mine.upd ? came.upd : mine.upd + 1) : a ? (mine.upd > came.upd ? mine.upd : came.upd + 1) : Math.max(mine.upd, came.upd) + 1;
  return m;
}

// box: where it draws. teams: the lists this person sees (their own team's). get(team): its record. store(rec): save and send. may(team): can this person change it?
export function createChecklist(box, { teams, sis, me, get, store, may, esc, ask = m => confirm(m) }) {
  let team = teams.some(t => t.n === me.team) ? me.team : teams[0].n, edit = false, last = '', next = [], nextFor = '';
  const $ = s => box.querySelector(s);
  box.innerHTML = `<div class="chips wrap teampick" id="ckTeam"></div>
    <div class="card ckhead"><div class="row wrap"><h2 class="d grow">Pit <em>checklist</em></h2><span id="ckRound" class="mut"></span></div>
      <div class="row wrap ckmatch"><label class="f">Match<input class="in" id="ckLabel" maxlength="12" autocomplete="off" placeholder="e.g. Q12"></label>
        <div class="f">Our alliance<div class="chips" id="ckSide"><button type="button" class="red" data-v="red">Red</button><button type="button" class="blue" data-v="blue">Blue</button></div></div></div>
      <div class="chips ckNext" id="ckNext"></div>
      <div id="ckState"></div></div>
    <div id="ckList"></div>
    <div class="card"><div class="row wrap"><button type="button" class="pri" id="ckGo">Start next match</button><button type="button" class="ghost" id="ckEdit"></button></div>
      <form class="row wrap" id="ckAdd" hidden><input class="in grow" id="ckText" maxlength="90" autocomplete="off" placeholder="New line, e.g. Banner packed" aria-label="New line"><select class="in" id="ckWhen" aria-label="When">${GROUPS.map(g => `<option value="${g.id}">${g.t}</option>`).join('')}</select><button class="ghost" type="submit">Add line</button></form>
      <div id="ckGone"></div>
      <p class="fine">Tap YES or NO. Tap it again to clear it. Everyone on this team sees every tick straight away.</p></div>`;

  const rec = () => get(team) || { id: 'c-' + team, kind: 'c', team, n: 1, ticks: {}, items: {}, upd: 0 };
  const lines = r => GROUPS.map(g => ({ ...g, L: [
    ...g.L.filter(([, , only]) => !only || (only[0] === '!' ? team !== only.slice(1) : team === only)).map(([id, t]) => ({ id, t })),
    ...Object.entries(r.items).filter(([k, x]) => x.t && x.g === g.id && !GROUPS.some(q => q.L.some(l => l[0] === k))).map(([id, x]) => ({ id, t: x.t, own: 1 })),
  ].map(l => ({ ...l, off: has(r.items, l.id) && r.items[l.id].off })) }));
  function change(f) { // f changes a fresh copy; s is the next change number
    if (!may(team)) return;
    const r = JSON.parse(JSON.stringify(rec())), s = Math.max(0, ...Object.values(r.ticks).map(x => x.s), ...Object.values(r.items).map(x => x.s)) + 1;
    const tick = (k, v) => { r.ticks[k] = { v, s, by: me.name, at: Date.now() }; };
    f(r, tick, s); r.upd = Math.max(Date.now(), r.upd + 1); store(clean(r)); render();
  }
  function render() {
    const r = rec(), ok = may(team), G = lines(r), at = k => has(r.ticks, k) ? r.ticks[k] : {}, on = g => g.L.filter(l => !l.off);
    const before = G.filter(g => g.id !== 'after').flatMap(on), yes = before.filter(l => at(l.id).v === 'Y').length, no = G.flatMap(on).filter(l => at(l.id).v === 'N'), open = before.filter(l => !at(l.id).v).length;
    const label = at('_label').v || '', side = at('_side').v || '';
    const st = [team, ok, edit, text(r), sis(team), next.length, nextFor].join('|'); if (st === last) return; last = st;
    $('#ckTeam').hidden = teams.length < 2; $('#ckTeam').innerHTML = teams.map(t => `<button type="button" data-v="${t.n}" class="${t.n === team ? 'on' : ''}">${t.n}<small>${esc(sis(t.n))}</small></button>`).join('');
    $('#ckRound').textContent = `${team} · match list ${r.n}`;
    if (document.activeElement !== $('#ckLabel')) $('#ckLabel').value = label;
    $('#ckLabel').disabled = !ok; box.querySelectorAll('#ckSide button').forEach(b => { b.classList.toggle('on', b.dataset.v === side); b.disabled = !ok; });
    $('#ckNext').innerHTML = ok ? next.map((m, i) => `<button type="button" data-i="${i}" class="${m.label === label && m.side === side ? 'on' : ''}">${esc(m.label)}<small>${m.side}</small></button>`).join('') : ''; $('#ckNext').hidden = !ok || !next.length;
    const ready = before.length > 0 && yes === before.length;
    $('#ckState').innerHTML = `<div class="ckready${ready ? ' all' : ''}" role="status"><b>${ready ? 'Ready to play' : `Ready ${yes} of ${before.length}`}</b><span>${label ? esc(label) + ' · ' : ''}${open ? `${open} not checked yet` : no.length ? '' : 'every line is YES'}</span></div>
      <div class="prog"><div style="width:${before.length ? 100 * yes / before.length : 0}%"></div></div>
      ${no.length ? `<div class="ckno"><b>${no.length} ${no.length === 1 ? 'line is' : 'lines are'} NO</b><ul>${no.map(l => `<li>${esc(l.t)}<small>${esc(at(l.id).by || '')}</small></li>`).join('')}</ul></div>` : ''}
      ${ok ? '' : `<p class="note">Only ${esc(team)} or a dev can change this list. You can look at it.</p>`}`;
    $('#ckList').innerHTML = G.filter(g => on(g).length).map(g => { const L = on(g); return `<section class="card ckg"><h3>${g.t}<small>${L.filter(l => at(l.id).v === 'Y').length}/${L.length}</small></h3>${L.map(l => { const x = at(l.id);
      const t = l.id === 'plate' && side ? `Plate changed to ${side.toUpperCase()}` : l.t;
      return `<div class="ckl${x.v === 'Y' ? ' y' : x.v === 'N' ? ' n' : ''}" data-k="${esc(l.id)}"><span>${esc(t)}${x.v ? `<small>${esc(x.by || '?')}${x.at ? ' · ' + new Date(x.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</small>` : ''}</span>${edit && ok ? '<button type="button" class="ghost bad sm" data-v="del">Remove</button>' : `<div class="yn"><button type="button" data-v="Y" aria-pressed="${x.v === 'Y'}"${ok ? '' : ' disabled'}>Yes</button><button type="button" data-v="N" aria-pressed="${x.v === 'N'}"${ok ? '' : ' disabled'}>No</button></div>`}</div>`; }).join('')}</section>`; }).join('');
    $('#ckGo').hidden = $('#ckEdit').hidden = !ok; $('#ckEdit').textContent = edit ? 'Done changing lines' : 'Add or remove lines'; $('#ckAdd').hidden = !(edit && ok);
    const gone = G.flatMap(g => g.L.filter(l => l.off));
    $('#ckGone').innerHTML = edit && ok && gone.length ? `<p class="mut">Removed lines. Tap one to put it back.</p><div class="chips">${gone.map(l => `<button type="button" data-b="${esc(l.id)}">${esc(l.t)}</button>`).join('')}</div>` : '';
  }
  async function look() { // our next matches, if FTCScout has them
    const t = team; if (nextFor === t) return; nextFor = t; next = [];
    try { const L = (await upcoming(t)).slice(0, 4); if (t === team) { next = L; render(); } } catch (e) { if (t === team) nextFor = ''; }
  }
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.closest('#ckTeam')) { team = b.dataset.v; edit = false; next = []; $('#ckLabel').blur(); render(); look(); return; }
    if (b.closest('#ckSide')) return change((r, tick) => tick('_side', (r.ticks._side || {}).v === b.dataset.v ? '' : b.dataset.v));
    if (b.closest('#ckNext')) { const m = next[b.dataset.i]; return m && change((r, tick) => { tick('_label', m.label); tick('_side', m.side); }); }
    if (b.id === 'ckEdit') { edit = !edit; render(); return; }
    if (b.id === 'ckGo') { if (ask('Start the next match? This clears every tick of this list on all devices.')) { $('#ckLabel').blur(); change(r => { r.n++; r.ticks = {}; }); scrollTo({ top: 0 }); } return; }
    if (b.dataset.b) return change((r, tick, s) => { const o = r.items[b.dataset.b]; r.items[b.dataset.b] = { ...o, off: 0, s, by: me.name }; });
    const k = (b.closest('.ckl') || { dataset: {} }).dataset.k; if (!k) return;
    if (b.dataset.v === 'del') return change((r, tick, s) => { r.items[k] = { t: '', g: 'pit', ...(has(r.items, k) ? r.items[k] : {}), off: 1, s, by: me.name }; });
    change((r, tick) => tick(k, has(r.ticks, k) && r.ticks[k].v === b.dataset.v ? '' : b.dataset.v));
  });
  $('#ckLabel').addEventListener('change', e => { const v = e.target.value.trim(); change((r, tick) => tick('_label', v)); });
  $('#ckAdd').onsubmit = e => {
    e.preventDefault(); const t = $('#ckText').value.trim(); if (!t) return;
    if (Object.values(rec().items).filter(x => x.t && !x.off).length >= MAX) return;
    const g = $('#ckWhen').value; $('#ckText').value = '';
    change((r, tick, s) => { r.items['o' + Math.random().toString(36).slice(2, 10)] = { t, g, off: 0, s, by: me.name }; });
  };
  return { render, open() { render(); look(); } };
}
