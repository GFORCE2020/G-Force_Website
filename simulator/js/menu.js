// menu.js — the simulator's main menu (index.html). The 3D arena behind it (arena.js) loads on its own
// afterwards; the menu works without it. Season previews are small pre-rendered top-down images.
import { store, loadBoard, clearBoard, loadProgress } from './storage.js';
import { CHALLENGES } from './challenges.js';
import { openSettings, toast, esc, modal, el } from './ui.js';
import { Keyboard } from './keyboard.js';
import { GamepadManager } from './gamepad.js';
import { loadSettings } from './storage.js';
import { loadFields } from './custom/fields.js';
import { openRobotEditor } from './robot-config.js';
import { playIntro } from './intro.js';
import { sfx, setSound } from './sound.js';

import { SEASONS } from './season-list.js';
import { watch, removeMine, player, EVENT_NAMES, periodKey } from './global.js';
let live = null;   // the open connection of the global leaderboard
const seasonById = id => SEASONS.find(s => s.id === id);
let current = seasonById(store.get('season', 'biobuzz')) ? store.get('season', 'biobuzz') : 'biobuzz';

const pane = document.getElementById('pane');
const home = document.getElementById('home');
const seasonBox = document.getElementById('seasons');
const href = (id, mode, extra = '') => `seasons/${id}.html?mode=${mode}${extra}`;
let arena = null; // the 3D arena behind the menu (a promise; null result when there is no 3D)
let open = null; // the pane on show, or null for the home screen

// one season picker for the whole menu
function setSeason(id) {
  current = id; store.set('season', id);
  if (arena) arena.then(a => a && a.setSeason(current)).catch(() => { });
  seasonBox.innerHTML = SEASONS.map(s => `<button data-pick="${s.id}" class="${s.id === current ? 'on' : ''}" aria-pressed="${s.id === current}">
    <img src="assets/previews/${s.id}.jpg" alt="" width="48" height="48"><span>${esc(s.name)}<small>${esc(s.year)}</small></span></button>`).join('');
  seasonBox.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { setSeason(b.dataset.pick); seasonBox.querySelector('.on').focus(); });
  document.querySelectorAll('[data-go]').forEach(a => { a.href = href(current, a.dataset.go); });
  if (open) PANES[open]();
}
const BACK = '<button class="back" data-back>← Back</button>';

const PANES = {
  challenges() {
    const prog = loadProgress();
    pane.innerHTML = `${BACK}<h2>CHALLENGES</h2>
      ${CHALLENGES.map(c => {
        const p = prog[`${current}:${c.id}`];
        return `<div class="chal"><b>${esc(c.name)}</b>${p && p.done ? ' <span class="ok small">✓ completed</span>' : ''}
          <p class="small">${esc(c.desc)}</p>
          <a class="btn" href="${href(current, 'challenge', '&challenge=' + c.id)}">Start</a></div>`;
      }).join('')}`;
  },

  build() {
    const s = seasonById(current);
    const fields = loadFields(current);
    pane.innerHTML = `${BACK}<h2>BUILD A FIELD</h2>
      <p class="hint">Make your own copy of the field, or start blank. Saved in this browser.</p>
      <div class="row wrap" style="gap:8px">
        <a class="btn primary" href="${href(current, 'build', '&field=new-official')}">COPY THE OFFICIAL ${esc(s.name)} FIELD</a>
        <a class="btn" href="${href(current, 'build', '&field=new-blank')}">START A BLANK FIELD</a>
      </div>
      <h3>Saved ${esc(s.name)} fields</h3>
      ${fields.length ? `<div class="chal-list">${fields.map(f => `<div class="chal"><b>${esc(f.name)}</b> <span class="small">${f.base === 'blank' ? 'Blank' : 'Official copy'} · ${f.objects.length} object${f.objects.length === 1 ? '' : 's'} · ${esc(f.updated.slice(0, 10))}</span>
        <div class="row" style="gap:6px"><a class="btn" href="${href(current, 'build', '&field=' + encodeURIComponent(f.id))}">Edit</a><a class="btn" href="${href(current, 'drive', '&field=' + encodeURIComponent(f.id))}">Drive</a></div></div>`).join('')}</div>`
        : '<p class="small">No saved fields for this season yet.</p>'}`;
  },

  board() {
    if (store.get('boardTab', 'global') === 'global') return globalBoard();
    const filter = store.get('boardFilter', 'all');
    const rows = loadBoard().filter(r => filter === 'all' || r.season === filter);
    const label = id => (seasonById(id) || { name: id }).name;
    pane.innerHTML = `${BACK}<h2>LEADERBOARD</h2>${TABS('local')}
      <p class="hint">Saved in this browser only. Time challenges score 1000 − 10 × seconds.</p>
      <label class="row" style="gap:10px;align-items:center;margin:10px 0">Show
        <select data-filter><option value="all">All seasons</option>${SEASONS.map(s => `<option value="${s.id}"${s.id === filter ? ' selected' : ''}>${s.name}</option>`).join('')}</select></label>
      ${rows.length ? `<div style="overflow-x:auto"><table class="lb-table">
        <tr><th>#</th><th>Name</th><th>Season</th><th>Event</th><th>Score</th><th>Time</th><th>Date</th></tr>
        ${rows.slice(0, 50).map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.name || '—')}</td><td>${esc(label(r.season))}</td><td>${esc(r.label || r.kind)}</td>
          <td class="n">${esc(r.score)}</td><td>${r.time != null ? esc(Number(r.time).toFixed(2)) + ' s' : '—'}</td><td>${esc((r.date || '').slice(0, 10))}</td></tr>`).join('')}
      </table></div>
      <div class="row" style="margin-top:14px"><button data-clear>Clear leaderboard…</button></div>`
      : '<p class="small">No scores yet. Finish a match or a challenge and choose “Save to leaderboard”.</p>'}`;
    tabs();
    pane.querySelector('[data-filter]').onchange = e => { store.set('boardFilter', e.target.value); PANES.board(); };
    const clr = pane.querySelector('[data-clear]');
    if (clr) clr.onclick = () => {
      const body = el('<div><p>This deletes every saved score in this browser. It cannot be undone.</p><div class="row" style="gap:8px"><button class="primary" data-yes>Delete all scores</button><button data-no>Cancel</button></div></div>');
      const m = modal('Clear leaderboard?', body);
      body.querySelector('[data-no]').onclick = () => m.close();
      body.querySelector('[data-yes]').onclick = () => { clearBoard(); m.close(); PANES.board(); toast('Leaderboard cleared.', 'ok'); };
    };
  },

};

/* ---------- global leaderboard (global.js): live from the three relays ---------- */
const TABS = on => `<div class="row" role="group" aria-label="Which leaderboard" style="gap:8px;margin:10px 0"><button data-tab="global" class="${on === 'global' ? 'primary' : ''}" aria-pressed="${on === 'global'}">Global</button><button data-tab="local" class="${on === 'local' ? 'primary' : ''}" aria-pressed="${on === 'local'}">This browser</button></div>`;
const tabs = () => pane.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { store.set('boardTab', b.dataset.tab); PANES.board(); });
function globalBoard() {
  const f = { season: 'overall', event: 'match', period: 'all', ...store.get('globalFilter', {}) }, me = player();
  const timed = f.season !== 'overall' && (f.event === 'sprint' || f.event === 'park');
  pane.innerHTML = `${BACK}<h2>LEADERBOARD</h2>${TABS('global')}
    <p class="hint">The best drivers from every team. Scores travel through three free public relays, with no accounts. Every device counts each score again from its run log and robot path, and hides the ones that do not add up.</p>
    <div class="row wrap" style="gap:8px;margin:10px 0">
      <select data-f="season" aria-label="Season"><option value="overall">Overall: best full match of each season, added</option>${SEASONS.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}</select>
      <select data-f="event" aria-label="Event"${f.season === 'overall' ? ' hidden' : ''}>${Object.entries(EVENT_NAMES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
      <select data-f="period" aria-label="Time"><option value="all">All time</option><option value="month">This month</option><option value="week">This week</option></select></div>
    <p class="small" role="status" data-st>Connecting to the relays…</p><div data-rows><p class="small">Loading…</p></div>
    <details style="margin-top:18px"><summary><b>How to get on it, and the limits</b></summary><ul class="small">
      <li>Finish a full match, a 60 s blitz, a 30 s autonomous, the checkpoint sprint or the precision park, then press “Send to the global leaderboard”.</li>
      <li>Official fields only. Robot: at most 70 in/s, at most 250 in/s², 12 to 18 in wide and long.</li>
      <li>Only your best run on each board is kept. Timed events score 1000 − 10 × seconds.</li>
      <li>The relays are free public servers. They can forget old messages, and a skilled programmer could still fake a run. These are practice scores, not real FTC results, and have nothing to do with our Scorer or Scouter.</li>
      <li>Your name, team number, scores and the robot's path for each run are public. Nothing else is sent.</li></ul>
      ${me.name ? `<p><button data-rm>Remove my scores</button></p>` : ''}</details>`;
  tabs();
  pane.querySelectorAll('[data-f]').forEach(s => { s.value = f[s.dataset.f]; s.onchange = () => { store.set('globalFilter', { ...f, [s.dataset.f]: s.value }); PANES.board(); }; });
  const rm = pane.querySelector('[data-rm]');
  if (rm) rm.onclick = () => { const body = el('<div><p>This takes all your scores off the global leaderboard on every relay that answers. It cannot be undone.</p><div class="row" style="gap:8px"><button class="primary" data-yes>Remove my scores</button><button data-no>Cancel</button></div></div>'), m = modal('Remove your scores?', body); body.querySelector('[data-no]').onclick = () => m.close(); body.querySelector('[data-yes]').onclick = async () => { m.close(); toast('Removing…'); await removeMine(); toast('Your scores were removed.', 'ok'); PANES.board(); }; };
  const per = periodKey(f.period), filter = f.season === 'overall' ? `+/match/${per}/+` : `${f.season}/${f.event}/${per}/+`, box = pane.querySelector('[data-rows]'), st = pane.querySelector('[data-st]');
  live && live.close();
  live = watch(filter, list => {
    let rows;
    if (f.season === 'overall') { const by = {}; list.forEach(e => { const p = by[e.pid] = by[e.pid] || { ...e, score: 0, seasons: 0, at: 0 }; p.score += e.score; p.seasons++; p.at = Math.max(p.at, e.at); }); rows = Object.values(by).sort((a, b) => b.score - a.score || a.at - b.at); }
    else rows = list.sort((a, b) => timed ? a.time - b.time || a.at - b.at : b.score - a.score || a.at - b.at);
    box.innerHTML = rows.length ? `<div style="overflow-x:auto"><table class="lb-table"><tr><th>#</th><th>Name</th><th>Team</th><th>${timed ? 'Time' : 'Score'}</th>${f.season === 'overall' ? '<th>Seasons</th>' : ''}<th>Date</th></tr>
      ${rows.slice(0, 100).map((e, i) => `<tr${e.pid === me.id ? ' style="outline:2px solid currentColor"' : ''}><td>${i + 1}</td><td>${esc(e.name)}</td><td>${esc(e.team || '—')}</td><td class="n">${timed ? e.time.toFixed(2) + ' s' : e.score}</td>${f.season === 'overall' ? `<td>${e.seasons}</td>` : ''}<td>${new Date(e.at).toISOString().slice(0, 10)}</td></tr>`).join('')}</table></div>`
      : '<p class="small">No scores here yet. The first place is free.</p>';
  }, (up, all) => { st.textContent = up ? `Live. Connected to ${up} of ${all} relays.` : 'No relay answers yet. Check your internet.'; });
}

let settings = loadSettings();
window.addEventListener('sim-settings', () => { settings = loadSettings(); });
const keyboard = new Keyboard(() => settings.keys);
const gamepads = new GamepadManager(() => settings.pad);
gamepads.on('connect', () => toast('Controller connected.', 'ok'));
// The menu owns the polling loop so gamepad remapping and the test screen work here too.
gamepads.loopOwned = true;
(function pollLoop() { if (!document.getElementById('intro').hidden) return requestAnimationFrame(pollLoop); const top = [...document.querySelectorAll('.modal-back')].pop(); gamepads.poll({ menu: !(top && top.classList.contains('padtest-back')) }); requestAnimationFrame(pollLoop); })();

// a short fade, then the field. what: a mode, or 'challenge:<id>'
function leave(what) {
  const [mode, id] = what.split(':'), go = () => { location.href = href(current, mode, id ? '&challenge=' + id : ''); };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return go();
  sfx.click(); document.body.classList.add('leaving'); setTimeout(go, 280);
}
// robot setup and settings are dialogs; the rest open in place of the home screen
const DIALOGS = {
  // the robot select screen needs three.js: loaded only when it is opened (the plain editor if that fails)
  robot: () => import('./robot-select.js').then(m => m.openRobotSelect({ shooter: ['biobuzz', 'decode'].includes(current) })).catch(() => openRobotEditor({ season: seasonById(current), onApply: () => {} })),
  // pick a robot and what to practise, then go to the field with it
  practise: () => import('./robot-select.js').then(m => m.openRobotSelect({ shooter: ['biobuzz', 'decode'].includes(current), practise: leave })).catch(() => leave('drive')),
  settings: () => openSettings({ keyboard, gamepads }),
  controls: () => openSettings({ keyboard, gamepads, section: 'controls' }),
};
function show(name) {
  if (DIALOGS[name]) return DIALOGS[name]();
  if (live) { live.close(); live = null; }
  open = PANES[name] ? name : null;
  home.hidden = !!open; pane.hidden = !open;
  if (open) { PANES[open](); window.scrollTo(0, 0); }
}
pane.addEventListener('click', e => { if (e.target.closest('[data-back]')) show(null); });
document.querySelectorAll('[data-pane]').forEach(b => b.onclick = e => { e.preventDefault(); show(b.dataset.pane); });

setSeason(current);
// links from other pages: ?pane=play, drive, path, code, seasons, challenges, build, robot, board, settings
const want = new URLSearchParams(location.search).get('pane');
if (new URLSearchParams(location.search).get('global')) store.set('boardTab', 'global');
show(want);
const tile = document.querySelector(`[data-go="${{ play: 'match' }[want] || CSS.escape(want || '')}"]`);
if (tile) tile.classList.add('focus');
if (want === 'path') document.getElementById('more').open = true;

// The 3D arena: the menu and the intro go on without it when WebGL or three.js is missing.
arena = import('./arena.js').then(m => m.createArena(document.getElementById('arena'), current))
  .then(a => { document.body.classList.add('has-arena'); return a; }).catch(() => null);

// Intro: shown once per browser tab session, and not when a link opens one part of the menu.
setSound(settings.sound, settings.volume);
window.addEventListener('sim-settings', () => setSound(settings.sound, settings.volume));
const intro = document.getElementById('intro');
// browsers allow sound only after the first press, so the first opening is silent until then
const sound = { cut() { if (heard()) sfx.whoosh(); }, hit() { if (heard()) sfx.boom(); }, start() { sfx.boom(); } };
const heard = () => navigator.userActivation ? navigator.userActivation.hasBeenActive : false;
const runIntro = () => playIntro({ root: intro, arena, sound, onDone: () => sessionStorage.setItem('gforce-sim:intro', '1') });
if (!sessionStorage.getItem('gforce-sim:intro') && !want) runIntro();
document.getElementById('introBot').onclick = () => show('practise'); // the same click also closes the intro
document.getElementById('replayIntro').onclick = () => { window.scrollTo(0, 0); runIntro(); };

// a short fade into the field
document.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.button || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  e.preventDefault(); sfx.click(); document.body.classList.add('leaving'); setTimeout(() => { location.href = a.href; }, 280);
}));
window.addEventListener('pageshow', () => document.body.classList.remove('leaving'));
