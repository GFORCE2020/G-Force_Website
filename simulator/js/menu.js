// menu.js — the simulator's main menu (index.html). It loads no 3D code:
// season previews are small pre-rendered top-down images of each real field.
import { store, loadBoard, clearBoard, loadProgress } from './storage.js';
import { CHALLENGES } from './challenges.js';
import { openSettings, toast, esc, modal, el } from './ui.js';
import { Keyboard } from './keyboard.js';
import { GamepadManager } from './gamepad.js';
import { loadSettings } from './storage.js';
import { loadFields } from './custom/fields.js';
import { openRobotEditor } from './robot-config.js';

import { SEASONS } from './season-list.js';
const seasonById = id => SEASONS.find(s => s.id === id);
let current = seasonById(store.get('season', 'biobuzz')) ? store.get('season', 'biobuzz') : 'biobuzz';

const pane = document.getElementById('pane');
const home = document.getElementById('home');
const seasonBox = document.getElementById('seasons');
const href = (id, mode, extra = '') => `seasons/${id}.html?mode=${mode}${extra}`;
let open = null; // the pane on show, or null for the home screen

// one season picker for the whole menu
function setSeason(id) {
  current = id; store.set('season', id);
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
    const filter = store.get('boardFilter', 'all');
    const rows = loadBoard().filter(r => filter === 'all' || r.season === filter);
    const label = id => (seasonById(id) || { name: id }).name;
    pane.innerHTML = `${BACK}<h2>LEADERBOARD</h2>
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

let settings = loadSettings();
window.addEventListener('sim-settings', () => { settings = loadSettings(); });
const keyboard = new Keyboard(() => settings.keys);
const gamepads = new GamepadManager(() => settings.pad);
gamepads.on('connect', () => toast('Controller connected.', 'ok'));
// The menu owns the polling loop so gamepad remapping and the test screen work here too.
gamepads.loopOwned = true;
(function pollLoop() { const top = [...document.querySelectorAll('.modal-back')].pop(); gamepads.poll({ menu: !(top && top.classList.contains('padtest-back')) }); requestAnimationFrame(pollLoop); })();

// robot setup and settings are dialogs; the rest open in place of the home screen
const DIALOGS = {
  robot: () => openRobotEditor({ season: seasonById(current), onApply: () => {} }),
  settings: () => openSettings({ keyboard, gamepads }),
};
function show(name) {
  if (DIALOGS[name]) return DIALOGS[name]();
  open = PANES[name] ? name : null;
  home.hidden = !!open; pane.hidden = !open;
  if (open) { PANES[open](); window.scrollTo(0, 0); }
}
pane.addEventListener('click', e => { if (e.target.closest('[data-back]')) show(null); });
document.querySelectorAll('[data-pane]').forEach(b => b.onclick = () => show(b.dataset.pane));

setSeason(current);
// links from other pages: ?pane=play, drive, path, code, seasons, challenges, build, robot, board, settings
const want = new URLSearchParams(location.search).get('pane');
show(want);
const tile = document.querySelector(`[data-go="${{ play: 'match' }[want] || CSS.escape(want || '')}"]`);
if (tile) tile.classList.add('focus');
if (want === 'path') document.getElementById('more').open = true;

// Intro: shown once per browser tab session.
const intro = document.getElementById('intro');
if (!sessionStorage.getItem('gforce-sim:intro')) {
  intro.hidden = false;
  const go = () => { sessionStorage.setItem('gforce-sim:intro', '1'); intro.classList.add('hide'); setTimeout(() => { intro.hidden = true; }, 650); window.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
  document.getElementById('introGo').onclick = go;
  window.addEventListener('keydown', onKey);
  document.getElementById('introGo').focus();
}
