// checklist.js — the pit checklist: one list for each of our teams, YES or NO on every line, cleared for every match.
//
// One record per team, c-<team>, shared like every other entry: { id, kind: 'c', team, n, ticks, items, log, upd }.
//   n      the round. "Start next match" makes it one higher, and only ticks of the newest round count.
//   ticks  { line: { v, s, by, at } }  v is Y, N or '' · _label, _side, _pos, _auto, _tele are the match details
//   items  { line: { t, g, off, s, by } }  lines a team added, and lines it removed (off)
//   log    { row: { m, b, v1, v2, c, off, s, by, at } }  the battery log, it stays when the next match starts
// s counts up with every change, so the newest change wins even when a phone's clock is wrong (`at` is only shown).
// join() puts two copies together line by line, in any order, so two people ticking at once lose nothing.
// If both tap the same line at the same moment, NO wins: it is safer to check again.
// A phone still on an older copy of this page sends the list without the newer parts: join() puts them back.
import { upcoming } from './predict.js';

const OURS = '19013'; // stopper, turret and hood are on G-Force's robot
export const GROUPS = [
  { id: 'power', t: 'Battery and power', L: [['batw', 'No damaged battery wires or connectors'], ['switch', 'Power switch works'], ['restart', 'Robot does not restart by itself']] },
  { id: 'hubs', t: 'Control Hub and electronics', L: [
    ['chub', 'Control Hub powers on'], ['ehub', 'Expansion Hub powers on (if used)'], ['dsrc', 'Driver Station connects to the robot'], ['wifi', 'Right Wi-Fi connection'],
    ['hot', 'No hub overheating'], ['usb', 'No loose USB connections'], ['ports', 'Every motor, servo and sensor in the right port'], ['dmgw', 'No exposed or damaged wires'],
  ] },
  { id: 'hard', t: 'Robot hardware', L: [
    ['frame', 'Robot frame secure'], ['wheels', 'All wheels attached properly'], ['mec', 'Mecanum wheels the right way round'], ['rub', 'No wires touching moving parts'],
    ['link', 'Servos and linkages secure'], ['print', 'No loose or broken 3D-printed parts'], ['loose', 'Nothing loose inside the robot'], ['sharp', 'No sharp edges'],
  ] },
  { id: 'soft', t: 'Software and code', L: [
    ['comp', 'Code compiles without errors'], ['conf', 'Right hardware configuration selected'], ['mot', 'Right motor names and mappings'], ['srv', 'Right servo names and mappings'],
    ['dir', 'Motor directions checked'], ['enc', 'Encoder readings correct'], ['init', 'Servo starting positions correct'], ['still', 'No unexpected motor movement during init'],
    ['telem', 'Telemetry working'], ['err', 'No runtime errors'], ['estop', 'Emergency stop tested'],
  ] },
  { id: 'atest', t: 'Auto test', L: [
    ['apos', 'Right starting position and direction'], ['amov', 'Motors work and the robot moves the right way'], ['amech', 'Intake and shooter work in auto'], ['asens', 'Sensors working'],
    ['atag', 'AprilTag detection working (if used)'], ['apath', 'Path following working'], ['acol', 'No unexpected collisions'], ['astop', 'Auto stops correctly'], ['anew', 'Auto tested with the newest code'],
  ] },
  { id: 'ttest', t: 'TeleOp test', L: [
    ['tdrv1', 'Driver 1 controls working'], ['tdrv2', 'Driver 2 controls working'], ['tfwd', 'Forward and reverse working'], ['tstr', 'Strafing working'], ['tturn', 'Turning working'],
    ['tspd', 'Speed modes working'], ['tint', 'Intake controls working'], ['tsho', 'Shooter controls working'], ['tlift', 'Lift / arm controls working'], ['tpre', 'Servo presets working'],
    ['tlim', 'Sensors and limit switches working'], ['tbtn', 'No button conflicts'], ['tknow', 'Drivers understand all controls'],
  ] },
  { id: 'mech', t: 'Final mechanism test', L: [
    ['mint', 'Intake tested with one game element'], ['msho', 'Shooter tested with one game element'], ['mall', 'All moving mechanisms tested'], ['noise', 'No unusual noises'],
    ['vib', 'No unusual vibrations'], ['mhot', 'No overheating motors'], ['mloose', 'No loose parts after testing'], ['jam', 'Mechanisms do not jam'],
  ] },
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
    ['side', 'Right starting side confirmed'], ['gcha', 'Gamepads charged'], ['clear', 'No tools or loose objects on the robot'], ['dteam', 'Drive team ready'], ['human', 'Human player ready'],
  ] },
  { id: 'quick', t: 'Quick 60-second test', L: [
    ['q1', 'Drive forward and backward'], ['q2', 'Test strafing and turning'], ['q3', 'Run the intake'], ['q4', 'Test the shooter'], ['q5', 'Test all servos and lifts'],
    ['q6', 'Check sensors'], ['q7', 'Check battery voltage'], ['q8', 'Confirm the Driver Station connection'], ['q9', 'Check for loose wires'], ['q10', 'Confirm the right OpMode'],
  ] },
  { id: 'start', t: 'Just before the start', L: [
    ['place', 'Robot placed on the field'], ['stop', 'Stopper down', OURS], ['turret', 'Turret aligned', OURS], ['hood', 'Hood down', OURS],
    ['on', 'Robot turned on after the turret reset', OURS], ['on2', 'Robot turned on', '!' + OURS], ['load', 'Exactly 4 POLLEN pre-loaded'], ['pick', 'Right auto picked on the Driver Station'],
  ] },
  { id: 'after', t: 'After the match', L: [['aoff', 'Robot turned off'], ['charge', 'Battery on charge'], ['dmg', 'Looked for damage']] },
];
const GID = new Set(GROUPS.map(g => g.id)), KEY = /^(_label|_side|_pos|_auto|_tele|[a-z]\w{0,20})$/, MAX = 40, ROWS = 150;
const INFO = { _label: 12, _pos: 40, _auto: 40, _tele: 40 }, COND = ['Good', 'Weak', 'Damaged']; // typed match details and their length
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '', int = v => Number.isInteger(+v) && +v > 0 && +v < 1e9 ? +v : 0;
const volt = v => { const x = parseFloat(String(v == null ? '' : v).replace(',', '.')); return x >= 0 && x <= 20 ? Math.round(x * 100) / 100 : ''; };
const put = (o, f) => { const r = {}; for (const k of Object.keys(o && typeof o === 'object' ? o : {}).sort().slice(0, 200)) if (KEY.test(k) && o[k] && typeof o[k] === 'object') { const v = f(o[k], k); if (v) r[k] = v; } return r; };

// anything that arrives is rebuilt field by field, always in the same order, so equal lists are equal texts
export function clean(r) {
  if (!r || typeof r !== 'object' || !/^c-\d{1,6}$/.test(r.id) || !(+r.upd > 0)) return null;
  return {
    id: r.id, kind: 'c', team: r.id.slice(2), n: int(r.n) || 1,
    ticks: put(r.ticks, (x, k) => { const v = has(INFO, k) ? str(x.v, INFO[k]) : k === '_side' ? (['red', 'blue'].includes(x.v) ? x.v : '') : ['Y', 'N'].includes(x.v) ? x.v : ''; return int(x.s) ? { v, s: int(x.s), by: str(x.by, 40), at: +x.at > 0 ? +x.at : 0 } : null; }),
    items: put(r.items, x => int(x.s) ? { t: str(x.t, 90), g: GID.has(x.g) ? x.g : 'pit', off: x.off ? 1 : 0, s: int(x.s), by: str(x.by, 40) } : null),
    log: put(r.log, x => int(x.s) ? { m: str(x.m, 12), b: str(x.b, 12), v1: volt(x.v1), v2: volt(x.v2), c: COND.includes(x.c) ? x.c : '', off: x.off ? 1 : 0, s: int(x.s), by: str(x.by, 40), at: +x.at > 0 ? +x.at : 0 } : null),
    upd: +r.upd,
  };
}
const text = r => JSON.stringify([r.n, r.ticks, r.items, r.log]);
const newer = (a, b) => !a ? b : !b ? a : a.s !== b.s ? (a.s > b.s ? a : b) : a.v !== b.v && (a.v === 'N' || b.v === 'N') ? (a.v === 'N' ? a : b)
  : a.g !== b.g && (a.g === 'pit' || b.g === 'pit') ? (a.g === 'pit' ? b : a) // an older copy calls every group it doesn't know 'pit'
  : JSON.stringify(a) >= JSON.stringify(b) ? a : b;
const both = (a, b) => { const o = {}; for (const k of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) o[k] = newer(has(a, k) && a[k], has(b, k) && b[k]); return o; };
// mine and what arrived -> the two together. upd stays the same only when nothing changed, so a list is never sent round in circles
export function join(mine, came) {
  if (!mine) return came;
  if (!mine.log) mine = { ...mine, log: {} }; // saved before the battery log was added
  if (!came.log) came = { ...came, log: {} };
  const m = { ...mine, n: Math.max(mine.n, came.n), items: both(mine.items, came.items), log: both(mine.log, came.log) };
  m.ticks = mine.n === came.n ? both(mine.ticks, came.ticks) : mine.n > came.n ? mine.ticks : came.ticks;
  const t = text(m), a = t === text(mine), b = t === text(came);
  m.upd = a && b ? Math.max(mine.upd, came.upd) : b ? (came.upd > mine.upd ? came.upd : mine.upd + 1) : a ? (mine.upd > came.upd ? mine.upd : came.upd + 1) : Math.max(mine.upd, came.upd) + 1;
  return m;
}

// box: where it draws. teams: the lists this person sees (their own team's). get(team): its record. store(rec): save and send. may(team): can this person change it?
export function createChecklist(box, { teams, sis, me, get, store, may, esc, ask = m => confirm(m) }) {
  let team = teams.some(t => t.n === me.team) ? me.team : teams[0].n, edit = false, last = '', row = '', fold = {}, next = [], nextFor = '';
  const $ = s => box.querySelector(s);
  box.innerHTML = `<div class="chips wrap teampick" id="ckTeam"></div>
    <div class="card ckhead"><div class="row wrap"><h2 class="d grow">Pit <em>checklist</em></h2><span id="ckRound" class="mut"></span></div>
      <div class="row wrap ckmatch"><label class="f">Match<input class="in" id="ckLabel" data-info="_label" maxlength="12" autocomplete="off" placeholder="e.g. Q12"></label>
        <div class="f">Our alliance<div class="chips" id="ckSide"><button type="button" class="red" data-v="red">Red</button><button type="button" class="blue" data-v="blue">Blue</button></div></div></div>
      <div class="chips ckNext" id="ckNext"></div>
      <div class="ckinfo"><label class="f">Starting position<input class="in" data-info="_pos" maxlength="40" autocomplete="off"></label><label class="f">Auto OpMode<input class="in" data-info="_auto" maxlength="40" autocomplete="off"></label><label class="f">TeleOp OpMode<input class="in" data-info="_tele" maxlength="40" autocomplete="off"></label></div>
      <div id="ckState"></div></div>
    <p class="note cknote">Never mark a line without checking it on the robot. If anything fails, fix it before the robot goes on the field.</p>
    <div id="ckList"></div>
    <div class="card" id="ckLog"><h3>Battery log<small id="ckRows"></small></h3><div id="ckLogs"></div>
      <form id="ckBat" class="ckbat"><label class="f">Match<input class="in" name="m" maxlength="12" autocomplete="off"></label><label class="f">Battery number<input class="in" name="b" maxlength="12" autocomplete="off"></label>
        <label class="f">Starting voltage (V)<input class="in" name="v1" maxlength="6" inputmode="decimal" autocomplete="off"></label><label class="f">Ending voltage (V)<input class="in" name="v2" maxlength="6" inputmode="decimal" autocomplete="off"></label>
        <label class="f">Battery condition<select class="in" name="c"><option value="">Choose</option>${COND.map(c => `<option>${c}</option>`).join('')}</select></label>
        <div class="row wrap"><button class="pri" type="submit" id="ckSave">Add to log</button><button class="ghost" type="button" id="ckCancel" hidden>Cancel</button></div></form>
      <p class="fine" id="ckLogMsg" role="status">The log stays when you start the next match. Add the ending voltage later with Edit.</p></div>
    <div class="card"><div class="row wrap"><button type="button" class="pri" id="ckGo">Start next match</button><button type="button" class="ghost" id="ckEdit"></button></div>
      <form class="row wrap" id="ckAdd" hidden><input class="in grow" id="ckText" maxlength="90" autocomplete="off" placeholder="New line, e.g. Banner packed" aria-label="New line"><select class="in" id="ckWhen" aria-label="When">${GROUPS.map(g => `<option value="${g.id}">${g.t}</option>`).join('')}</select><button class="ghost" type="submit">Add line</button></form>
      <div id="ckGone"></div>
      <p class="fine">Tap YES or NO. Tap it again to clear it. Everyone on this team sees every tick straight away.</p></div>`;

  const rec = () => ({ id: 'c-' + team, kind: 'c', team, n: 1, ticks: {}, items: {}, log: {}, upd: 0, ...get(team) });
  const lines = r => GROUPS.map(g => ({ ...g, L: [
    ...g.L.filter(([, , only]) => !only || (only[0] === '!' ? team !== only.slice(1) : team === only)).map(([id, t]) => ({ id, t })),
    ...Object.entries(r.items).filter(([k, x]) => x.t && x.g === g.id && !GROUPS.some(q => q.L.some(l => l[0] === k))).map(([id, x]) => ({ id, t: x.t, own: 1 })),
  ].map(l => ({ ...l, off: has(r.items, l.id) && r.items[l.id].off })) }));
  function change(f) { // f changes a fresh copy; s is the next change number
    if (!may(team)) return;
    const r = JSON.parse(JSON.stringify(rec())), s = Math.max(0, ...Object.values(r.ticks).map(x => x.s), ...Object.values(r.items).map(x => x.s), ...Object.values(r.log).map(x => x.s)) + 1;
    const tick = (k, v) => { r.ticks[k] = { v, s, by: me.name, at: Date.now() }; };
    f(r, tick, s); r.upd = Math.max(Date.now(), r.upd + 1); store(clean(r)); render();
  }
  function render() {
    const r = rec(), ok = may(team), G = lines(r), at = k => has(r.ticks, k) ? r.ticks[k] : {}, on = g => g.L.filter(l => !l.off);
    const before = G.filter(g => g.id !== 'after').flatMap(on), yes = before.filter(l => at(l.id).v === 'Y').length, no = G.flatMap(on).filter(l => at(l.id).v === 'N'), open = before.filter(l => !at(l.id).v).length;
    const label = at('_label').v || '', side = at('_side').v || '';
    const names = [...new Set(Object.values(r.ticks).filter(x => x.v && x.by).map(x => x.by))];
    const st = [team, ok, edit, row, JSON.stringify(fold), text(r), sis(team), next.length, nextFor].join('|'); if (st === last) return; last = st;
    $('#ckTeam').hidden = teams.length < 2; $('#ckTeam').innerHTML = teams.map(t => `<button type="button" data-v="${t.n}" class="${t.n === team ? 'on' : ''}">${t.n}<small>${esc(sis(t.n))}</small></button>`).join('');
    $('#ckRound').textContent = `${team} · match list ${r.n}`;
    box.querySelectorAll('[data-info]').forEach(e => { if (document.activeElement !== e) e.value = at(e.dataset.info).v || ''; e.disabled = !ok; });
    box.querySelectorAll('#ckSide button').forEach(b => { b.classList.toggle('on', b.dataset.v === side); b.disabled = !ok; });
    $('#ckNext').innerHTML = ok ? next.map((m, i) => `<button type="button" data-i="${i}" class="${m.label === label && m.side === side ? 'on' : ''}">${esc(m.label)}<small>${m.side}</small></button>`).join('') : ''; $('#ckNext').hidden = !ok || !next.length;
    const ready = before.length > 0 && yes === before.length;
    $('#ckState').innerHTML = `<div class="ckready${ready ? ' all' : ''}" role="status"><b>${ready ? 'Ready to play' : `Ready ${yes} of ${before.length}`}</b><span>${label ? esc(label) + ' · ' : ''}${open ? `${open} not checked yet` : no.length ? '' : 'every line is YES'}</span></div>
      <p class="ckwho">Final status: <b class="${ready ? 'ok' : 'bad'}">${ready ? 'Ready' : 'Not ready'}</b>${names.length ? ` · Checked by ${names.map(esc).join(', ')}` : ''}</p>
      <div class="prog"><div style="width:${before.length ? 100 * yes / before.length : 0}%"></div></div>
      ${no.length ? `<div class="ckno"><b>${no.length} ${no.length === 1 ? 'line is' : 'lines are'} NO</b><ul>${no.map(l => `<li><button type="button" data-see="${esc(l.id)}">${esc(l.t)}</button><small>${esc(at(l.id).by || '')}</small></li>`).join('')}</ul></div>` : ''}
      ${ok ? '' : `<p class="note">Only ${esc(team)} or a dev can change this list. You can look at it.</p>`}`;
    const shown = G.filter(g => on(g).length), first = shown.find(g => on(g).some(l => at(l.id).v !== 'Y'));
    if (!('n' in fold) || fold.n !== r.n || fold.t !== team) fold = { n: r.n, t: team, o: first ? { [first.id]: 1 } : {} }; // a new match opens the first section again
    $('#ckList').innerHTML = shown.map(g => { const L = on(g), y = L.filter(l => at(l.id).v === 'Y').length, x = L.filter(l => at(l.id).v === 'N').length, open = !!fold.o[g.id];
      return `<section class="card ckg${y === L.length ? ' done' : ''}"><h3><button type="button" data-g="${g.id}" aria-expanded="${open}"><span>${g.t}</span>${x ? `<em>${x} NO</em>` : ''}<small>${y}/${L.length}</small></button></h3>${!open ? '' : L.map(l => { const x = at(l.id);
      const t = l.id === 'plate' && side ? `Plate changed to ${side.toUpperCase()}` : l.t;
      return `<div class="ckl${x.v === 'Y' ? ' y' : x.v === 'N' ? ' n' : ''}" data-k="${esc(l.id)}"><span>${esc(t)}${x.v ? `<small>${esc(x.by || '?')}${x.at ? ' · ' + new Date(x.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</small>` : ''}</span>${edit && ok ? '<button type="button" class="ghost bad sm" data-v="del">Remove</button>' : `<div class="yn"><button type="button" data-v="Y" aria-pressed="${x.v === 'Y'}"${ok ? '' : ' disabled'}>Yes</button><button type="button" data-v="N" aria-pressed="${x.v === 'N'}"${ok ? '' : ' disabled'}>No</button></div>`}</div>`; }).join('') + (edit && ok ? `<button type="button" class="ghost bad sm ckall" data-cut="${g.id}">Remove this whole section</button>` : '')}</section>`; }).join('');
    $('#ckGo').hidden = $('#ckEdit').hidden = !ok; $('#ckEdit').textContent = edit ? 'Done changing lines' : 'Add or remove lines'; $('#ckAdd').hidden = !(edit && ok);
    const cut = G.map(g => ({ ...g, L: g.L.filter(l => l.off) })).filter(g => g.L.length);
    $('#ckGone').innerHTML = edit && ok && cut.length ? `<p class="mut">Removed lines. Tap one to put it back.</p>${cut.map(g => `<p class="ckcut">${g.t}</p><div class="chips wrap">${g.L.length > 1 ? `<button type="button" data-back="${g.id}">All ${g.L.length} lines</button>` : ''}${g.L.map(l => `<button type="button" data-b="${esc(l.id)}">${esc(l.t)}</button>`).join('')}</div>`).join('')}` : '';
    const rows = Object.entries(r.log).filter(([, x]) => !x.off).sort((a, b) => b[1].at - a[1].at || (a[0] < b[0] ? 1 : -1)), V = v => v === '' ? '–' : v + ' V';
    if (row && !rows.some(([k]) => k === row)) endRow();
    $('#ckRows').textContent = rows.length ? rows.length : ''; $('#ckBat').hidden = !ok; $('#ckSave').textContent = row ? 'Save changes' : 'Add to log'; $('#ckCancel').hidden = !row;
    $('#ckLogs').innerHTML = rows.map(([k, x]) => `<div class="ckl${k === row ? ' cur' : ''}"><span><b>${esc(x.m || 'No match')} · Battery ${esc(x.b || '?')}</b><small>Start ${V(x.v1)} · End ${V(x.v2)}${x.c ? ' · ' + x.c : ''}${x.by ? ' · ' + esc(x.by) : ''}</small></span>${ok ? `<div class="yn"><button type="button" data-row="${esc(k)}">Edit</button><button type="button" data-rm="${esc(k)}" aria-label="Remove row">✕</button></div>` : ''}</div>`).join('') || '<p class="mut">No batteries logged yet.</p>';
  }
  function endRow() { row = ''; $('#ckBat').reset(); }
  async function look() { // our next matches, if FTCScout has them
    const t = team; if (nextFor === t) return; nextFor = t; next = [];
    try { const L = (await upcoming(t)).slice(0, 4); if (t === team) { next = L; render(); } } catch (e) { if (t === team) nextFor = ''; }
  }
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.closest('#ckTeam')) { team = b.dataset.v; edit = false; next = []; $('#ckLabel').blur(); render(); look(); return; }
    if (b.closest('#ckSide')) return change((r, tick) => tick('_side', (r.ticks._side || {}).v === b.dataset.v ? '' : b.dataset.v));
    if (b.closest('#ckNext')) { const m = next[b.dataset.i]; return m && change((r, tick) => { tick('_label', m.label); tick('_side', m.side); }); }
    if (b.dataset.g) { fold.o[b.dataset.g] = fold.o[b.dataset.g] ? 0 : 1; render(); return; }
    if (b.dataset.see) { const g = lines(rec()).find(q => q.L.some(l => l.id === b.dataset.see)); if (!g) return; fold.o[g.id] = 1; render(); const e = box.querySelector(`[data-k="${b.dataset.see}"]`); if (e) e.scrollIntoView({ block: 'center' }); return; }
    if (b.id === 'ckCancel') { endRow(); render(); return; }
    if (b.dataset.row) { const x = rec().log[b.dataset.row], f = $('#ckBat').elements; if (!x) return; row = b.dataset.row; for (const k of ['m', 'b', 'v1', 'v2', 'c']) f[k].value = x[k]; render(); $('#ckBat').scrollIntoView({ block: 'center' }); f.v2.focus({ preventScroll: true }); return; }
    if (b.dataset.rm) { const x = rec().log[b.dataset.rm]; if (x && ask(`Remove battery ${x.b || '?'}, ${x.m || 'no match'} from the log on all devices?`)) change((r, tick, s) => { r.log[b.dataset.rm] = { ...r.log[b.dataset.rm], off: 1, s, by: me.name }; }); return; }
    if (b.dataset.cut) { const g = lines(rec()).find(q => q.id === b.dataset.cut); if (ask(`Remove all of "${g.t}" from this team's list? You can put it back later.`)) change((r, tick, s) => { for (const l of g.L) if (!l.off) r.items[l.id] = { t: '', g: 'pit', ...(has(r.items, l.id) ? r.items[l.id] : {}), off: 1, s, by: me.name }; }); return; }
    if (b.dataset.back) { const g = lines(rec()).find(q => q.id === b.dataset.back); return change((r, tick, s) => { for (const l of g.L) if (l.off) r.items[l.id] = { ...r.items[l.id], off: 0, s, by: me.name }; }); }
    if (b.id === 'ckEdit') { edit = !edit; render(); return; }
    if (b.id === 'ckGo') { if (ask('Start the next match? This clears every tick of this list on all devices. The battery log and the TeleOp OpMode stay.')) { if (box.contains(document.activeElement)) document.activeElement.blur(); change(r => { r.n++; r.ticks = r.ticks._tele ? { _tele: r.ticks._tele } : {}; }); scrollTo({ top: 0 }); } return; }
    if (b.dataset.b) return change((r, tick, s) => { const o = r.items[b.dataset.b]; r.items[b.dataset.b] = { ...o, off: 0, s, by: me.name }; });
    const k = (b.closest('.ckl') || { dataset: {} }).dataset.k; if (!k) return;
    if (b.dataset.v === 'del') return change((r, tick, s) => { r.items[k] = { t: '', g: 'pit', ...(has(r.items, k) ? r.items[k] : {}), off: 1, s, by: me.name }; });
    change((r, tick) => tick(k, has(r.ticks, k) && r.ticks[k].v === b.dataset.v ? '' : b.dataset.v));
  });
  box.addEventListener('change', e => { const k = e.target.dataset.info, v = e.target.value.trim(); if (k) change((r, tick) => tick(k, v)); });
  $('#ckBat').onsubmit = e => {
    e.preventDefault(); const f = e.target.elements, say = t => { $('#ckLogMsg').textContent = t; }, v = k => f[k].value.trim();
    if (!v('b')) return say('Type the battery number first.');
    for (const k of ['v1', 'v2']) if (v(k) && (!/^\d+([.,]\d+)?$/.test(v(k)) || volt(v(k)) === '')) return say('Type the voltage as a number from 0 to 20, like 13.7.');
    if (!row && Object.keys(rec().log).length >= ROWS) return say('The log is full.');
    const id = row || 'b' + Math.random().toString(36).slice(2, 10), n = { m: v('m'), b: v('b'), v1: volt(v('v1')), v2: volt(v('v2')), c: v('c') };
    row = ''; e.target.reset(); say('Saved.');
    change((r, tick, s) => { r.log[id] = { at: Date.now(), ...(has(r.log, id) ? r.log[id] : {}), ...n, off: 0, s, by: me.name }; });
  };
  $('#ckBat').elements.m.onfocus = e => { if (!e.target.value) e.target.value = ((rec().ticks || {})._label || {}).v || ''; };
  $('#ckAdd').onsubmit = e => {
    e.preventDefault(); const t = $('#ckText').value.trim(); if (!t) return;
    if (Object.values(rec().items).filter(x => x.t && !x.off).length >= MAX) return;
    const g = $('#ckWhen').value; $('#ckText').value = '';
    fold.o[g] = 1; change((r, tick, s) => { r.items['o' + Math.random().toString(36).slice(2, 10)] = { t, g, off: 0, s, by: me.name }; });
  };
  return { render, open() { render(); look(); } };
}
