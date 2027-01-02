// ui.js — shared UI pieces: modal dialogs, toasts, the settings screen (with key and
// gamepad remapping) and the live gamepad test screen. Used by the menu and season pages.
import { loadSettings, saveSettings, DEFAULT_KEYS, DEFAULT_PAD, KEY_LABELS, PAD_BUTTON_LABELS } from './storage.js';
import { runningText, gpu, SOFT_HELP } from './quality.js';
import { keyboardPicture, bindKeyboardPicture } from './settings-screen.js';
import { keyName } from './keyboard.js';
import { nice } from './text.js';
import { buttonName, padKind } from './gamepad.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

let toastBox = null;
export function toast(msg, kind = 'info', ms = 2600) {
  if (!toastBox) { toastBox = el('<div class="toasts" role="status" aria-live="polite"></div>'); document.body.appendChild(toastBox); }
  const t = el(`<div class="toast ${kind}">${esc(nice(msg))}</div>`);
  if (toastBox.lastChild && toastBox.lastChild.textContent === t.textContent) toastBox.lastChild.remove(); // the same message again replaces the old one
  toastBox.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, ms);
}

// Simple modal. Returns {root, close}. onClose called when dismissed.
export function modal(title, bodyEl, { onClose, wide = false } = {}) {
  const root = el(`<div class="modal-back"><div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <header><h2>${esc(title)}</h2><button type="button" class="x" aria-label="Close">✕</button></header>
    <div class="modal-body"></div></div></div>`);
  root.querySelector('.modal-body').appendChild(bodyEl);
  document.body.appendChild(root);
  const close = () => { root.remove(); window.removeEventListener('keydown', onKey, true); onClose && onClose(); };
  const onKey = e => { if (e.key === 'Escape' && !root.dataset.capturing) { e.stopPropagation(); e.preventDefault(); close(); } };
  window.addEventListener('keydown', onKey, true);
  root.querySelector('.x').onclick = close;
  root.addEventListener('pointerdown', e => { if (e.target === root) close(); });
  return { root, close };
}

/* ---------------- Settings ---------------- */

// section 'general' (default): graphics, sound and the rest. section 'controls': keyboard, controller,
// turning and (when given) a help tab. help() returns the help tab's content.
export function openSettings({ keyboard, gamepads, onChange, section = 'general', onControls, help } = {}) {
  let s = loadSettings();
  const ctl = section === 'controls';
  const body = el(`<div class="settings${ctl ? ' controls-edit' : ''}"></div>`);
  const first = ctl ? 'keys' : 'general';
  // after a change, render again and stay on the same tab
  const again = tab => { render(); body.querySelector(`[data-tab="${tab}"]`).click(); };
  // Settings save as you change them. Controls are kept as a draft until Save (or a yes on closing).
  let dirty = false, bar = null;
  const commit = () => { const c = JSON.parse(JSON.stringify(s)); saveSettings(c); onChange && onChange(c); mark(false); };
  const mark = d => { dirty = d; if (bar) { bar.querySelector('span').textContent = d ? 'Changes not saved yet' : 'Saved on this device'; bar.querySelector('button').disabled = !d; } };
  const save = () => { if (ctl) mark(true); else commit(); };

  const render = () => {
    body.innerHTML = `
      <div class="tabs" role="tablist">
        ${ctl ? `<button data-tab="keys" class="on">Keyboard</button><button data-tab="pad">Controller</button><button data-tab="turn">Turning</button><button data-tab="auto">Intake &amp; turret</button>${help ? '<button data-tab="help">Help</button>' : ''}` : '<button data-tab="general" class="on">General</button>'}
      </div>
      <section data-pane="general"${ctl ? ' hidden' : ''}>
        <label>Graphics quality <select name="graphics"><option value="auto">Automatic (the best for this computer)</option><option value="low">Low (no shadows or effects)</option><option value="medium">Medium</option><option value="high">High (glow, contact shadows)</option><option value="ultra">Ultra (softest shadows, sharpest picture)</option></select></label>
        <p class="st-now" data-now role="status"></p>${gpu().soft ? `<p class="st-now warn">${esc(SOFT_HELP)}</p>` : ''}
        <label class="chk"><input type="checkbox" name="effects"> End-of-match confetti, crowd cheers and camera movement <small>(not on Low)</small></label>
        <label class="chk"><input type="checkbox" name="shadows"> Shadows</label>
        <label class="chk"><input type="checkbox" name="performance"> Performance mode <small>(lower resolution, no shadows, 30 fps cap)</small></label>
        <label>Drive mode <select name="driveMode"><option value="robot">Robot centric (forward is where the robot faces)</option><option value="field">Field centric (forward is always away from you, the driver)</option></select></label>
        <p class="small">Tank drive cannot slide sideways, so it always drives robot centric.</p>
        <label>Drive sensitivity <input type="range" name="sensitivity" min="0.4" max="1.6" step="0.05"><output></output></label>
        <label>Robot top speed <input type="range" name="speed" min="0.4" max="1.5" step="0.05"><output></output></label>
        <p class="small">Drivetrain, robot size, weight and mechanisms are in <b>Robot setup</b> (Robot button on a season page, or Robot in the main menu).</p>
        <label>Default camera <select name="camera"><option value="top">Top-down</option><option value="third">Third-person</option><option value="follow">Follow</option><option value="free">Free</option><option value="cinematic">Cinematic</option></select></label>
        <label>Touch joysticks <select name="touch"><option value="auto">Automatic</option><option value="on">Always show</option><option value="off">Hide</option></select></label>
        <label class="chk"><input type="checkbox" name="sound"> Sound</label>
        <label>Volume <input type="range" name="volume" min="0" max="1" step="0.05"><output></output></label>
        <div class="row"><button type="button" data-act="controls" class="primary">Change controls (keys, controller, turning, intake, turret)</button></div>
        <div class="row"><button type="button" data-act="fullscreen">Toggle fullscreen</button><button type="button" data-act="reset-all" class="ghost">Reset all settings</button></div>
        <p class="hint">Settings are saved in this browser only (LocalStorage).</p>
      </section>
      <section data-pane="keys"${ctl ? '' : ' hidden'}>
        ${keyboardPicture(s.keys)}
        <p class="hint">Click a black key, or a box below, then press the new key. Esc cancels. Each action can have two keys.</p>
        <table class="map">${Object.keys(DEFAULT_KEYS).map(a => `<tr><th>${KEY_LABELS[a]}</th>${[0, 1].map(i => `<td><button type="button" class="keycap" data-key="${a}" data-i="${i}">${keyName(s.keys[a][i])}</button></td>`).join('')}</tr>`).join('')}</table>
        <button type="button" data-act="reset-keys" class="ghost">Reset keyboard to defaults</button>
      </section>
      <section data-pane="pad" hidden>
        <div class="pad-status"></div>
        <div class="pad-pic"></div>
        <label>Stick dead zone <input type="range" name="pad.deadzone" min="0" max="0.4" step="0.01"><output></output></label>
        <label>Stick sensitivity <input type="range" name="pad.sensitivity" min="0.5" max="2" step="0.05"><output></output></label>
        <label>Trigger dead zone <input type="range" name="pad.triggerDeadzone" min="0" max="0.4" step="0.01"><output></output></label>
        <label>Trigger sensitivity <input type="range" name="pad.triggerSensitivity" min="0.5" max="2" step="0.05"><output></output></label>
        <label class="chk"><input type="checkbox" name="pad.invertX"> Invert strafe (left stick X)</label>
        <label class="chk"><input type="checkbox" name="pad.invertY"> Invert drive (left stick Y)</label>
        <label class="chk"><input type="checkbox" name="pad.invertR"> Invert rotation</label>
        <div class="row wrap"><button type="button" data-act="calib">Calibrate sticks</button><span class="small calib-info">${(s.pad.calib || []).some(v => v) ? 'Calibrated: ' + s.pad.calib.map(v => (+v).toFixed(2)).join(' / ') : 'Not calibrated (no stick drift correction).'}</span></div>
        <h3>Axes</h3>
        <table class="map">
          ${['moveX', 'moveY', 'rot'].map(a => `<tr><th>${{ moveX: 'Left stick X · strafe', moveY: 'Left stick Y · drive', rot: 'Right stick X · rotate' }[a]}</th><td><select data-axis="${a}"><option value="-1">None</option>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<option value="${i}">Axis ${i}</option>`).join('')}</select></td></tr>`).join('')}
        </table>
        <h3>Buttons</h3>
        <p class="small">Click a box, then press the button on the controller. Mechanism controls only act if your robot (Robot setup) has that mechanism. Menus are always navigated with the D-pad / left stick, A to confirm and B to go back.</p>
        <table class="map">
          ${Object.keys(DEFAULT_PAD.buttons).map(b => `<tr><th>${PAD_BUTTON_LABELS[b]}</th><td><button type="button" class="keycap" data-pad="${b}">${buttonName(currentKind(gamepads), s.pad.buttons[b])}</button></td><td><button type="button" class="ghost sm" data-unpad="${b}" title="Unassign">✕</button></td></tr>`).join('')}
        </table>
        <div class="row"><button type="button" data-act="pad-test">Open controller test screen</button><button type="button" data-act="reset-pad" class="ghost">Reset gamepad to defaults</button></div>
      </section>
      <section data-pane="turn" hidden>
        <p class="hint">How the robot turns, for the keyboard, the controller and the phone joystick.</p>
        <label>Turn with (controller) <select data-turnwith>
          <option value="right">Right stick (default)</option>
          <option value="left">Left stick turns, right strafes</option>
          <option value="buttons">Only the turn buttons below</option>
          <option value="custom">Custom axis (set in Controller)</option></select></label>
        <table class="map">
          ${['turnLeft', 'turnRight'].map(b => `<tr><th>${b === 'turnLeft' ? 'Turn left (hold)' : 'Turn right (hold)'}</th><td><button type="button" class="keycap" data-pad="${b}" data-back-tab="turn">${buttonName(currentKind(gamepads), s.pad.buttons[b])}</button></td><td><button type="button" class="ghost sm" data-unpad="${b}" data-back-tab="turn" title="Unassign">✕</button></td></tr>`).join('')}
          <tr><th>Keyboard turn left</th><td colspan="2">${keyName(s.keys.rotL[0])}${s.keys.rotL[1] ? ' / ' + keyName(s.keys.rotL[1]) : ''} <small>(change in Keyboard)</small></td></tr>
          <tr><th>Keyboard turn right</th><td colspan="2">${keyName(s.keys.rotR[0])}${s.keys.rotR[1] ? ' / ' + keyName(s.keys.rotR[1]) : ''} <small>(change in Keyboard)</small></td></tr>
        </table>
        <p class="small">Turn buttons work with any controller button, for example LB and RB. A button used for turning stops doing its old job.</p>
        <label>Turn speed <input type="range" name="turnSpeed" min="0.3" max="1" step="0.05"><output></output></label>
        <label>Turn response <select name="turnCurve"><option value="linear">Straight (stick position = turn speed)</option><option value="smooth">Smooth (slow small turns, for aiming)</option></select></label>
        <label class="chk"><input type="checkbox" name="pad.invertR"> Invert turning (controller)</label>
        <button type="button" data-act="reset-turn" class="ghost">Reset turning to defaults</button>
      </section>
      <section data-pane="auto" hidden>
        <label>Intake button <select name="intakeMode"><option value="toggle">Press on, press off</option><option value="tap">One grab each press</option></select></label>
        <table class="map">
          <tr><th>Intake key</th><td><button type="button" class="keycap" data-key="intake" data-i="0" data-back-tab="auto">${keyName(s.keys.intake[0])}</button></td><td></td></tr>
          <tr><th>Controller button</th><td><button type="button" class="keycap" data-pad="intake" data-back-tab="auto">${buttonName(currentKind(gamepads), s.pad.buttons.intake)}</button></td><td><button type="button" class="ghost sm" data-unpad="intake" data-back-tab="auto" title="Unassign">✕</button></td></tr>
        </table>
        <label class="chk"><input type="checkbox" name="autoIntake"> Auto intake (always on)</label>
        <p class="hint">When it is on, the robot picks up game pieces in front of its intake while you drive. No button press needed. Your robot needs an intake (Robot setup).</p>
        <table class="map">
          <tr><th>Key to turn it on / off</th><td><button type="button" class="keycap" data-key="autoIntake" data-i="0" data-back-tab="auto">${keyName(s.keys.autoIntake[0])}</button></td><td></td></tr>
          <tr><th>Controller button</th><td><button type="button" class="keycap" data-pad="autoIntake" data-back-tab="auto">${buttonName(currentKind(gamepads), s.pad.buttons.autoIntake)}</button></td><td><button type="button" class="ghost sm" data-unpad="autoIntake" data-back-tab="auto" title="Unassign">✕</button></td></tr>
        </table>
        <label class="chk"><input type="checkbox" name="autoAim"> Auto-aligning turret</label>
        <p class="hint">In BIOBUZZ and DECODE the launcher turns to your goal by itself, whichever way the robot faces. Turn it off to aim with the whole robot (a robot with its own Turret still aims).</p>
        <p class="small">On a phone, use the "Auto in" button on the screen.</p>
      </section>
      ${help ? '<section data-pane="help" hidden></section>' : ''}`;
    if (help) body.querySelector('[data-pane="help"]').appendChild(help());
    // values
    const now = body.querySelector('[data-now]'); if (now) { const t = () => { if (body.isConnected === false && now.dataset.seen) return window.removeEventListener('sim-quality', t); if (body.isConnected) now.dataset.seen = 1; now.textContent = runningText(s); }; t(); window.addEventListener('sim-quality', t); }
    body.querySelectorAll('[name]').forEach(inp => {
      const path = inp.name.split('.');
      const v = path.length === 2 ? s[path[0]][path[1]] : s[path[0]];
      if (inp.type === 'checkbox') inp.checked = !!v; else inp.value = v;
      const out = inp.parentElement.querySelector('output');
      const show = () => { if (out) out.textContent = inp.name === 'volume' || inp.name === 'turnSpeed' ? Math.round(inp.value * 100) + '%' : (+inp.value).toFixed(2); };
      show();
      inp.addEventListener('input', () => {
        const val = inp.type === 'checkbox' ? inp.checked : inp.type === 'range' ? +inp.value : inp.value;
        if (path.length === 2) s[path[0]][path[1]] = val; else s[path[0]] = val;
        show(); save();
      });
    });
    body.querySelectorAll('[data-axis]').forEach(sel => {
      sel.value = s.pad.axes[sel.dataset.axis];
      sel.onchange = () => { s.pad.axes[sel.dataset.axis] = +sel.value; save(); };
    });
    // "Turn with" sets the stick axes; anything else shows as custom
    const tw = body.querySelector('[data-turnwith]'), ax = s.pad.axes;
    tw.value = ax.rot === 2 && ax.moveX === 0 ? 'right' : ax.rot === 0 && ax.moveX === 2 ? 'left' : ax.rot < 0 ? 'buttons' : 'custom';
    tw.onchange = () => {
      if (tw.value === 'right') Object.assign(ax, { moveX: 0, rot: 2 });
      else if (tw.value === 'left') Object.assign(ax, { moveX: 2, rot: 0 });
      else if (tw.value === 'buttons') { ax.rot = -1; if (ax.moveX < 0) ax.moveX = 0; }
      save(); again('turn');
    };
    body.querySelector('[data-act="reset-turn"]').onclick = () => {
      Object.assign(s.pad.axes, { moveX: DEFAULT_PAD.axes.moveX, rot: DEFAULT_PAD.axes.rot });
      s.pad.buttons.turnLeft = -1; s.pad.buttons.turnRight = -1; s.pad.invertR = false; s.turnSpeed = 1; s.turnCurve = 'linear';
      save(); again('turn');
    };
    const ctlBtn = body.querySelector('[data-act="controls"]');
    ctlBtn.onclick = () => { body.closest('.modal-back').querySelector('.x').click(); if (onControls) onControls(); else openSettings({ keyboard, gamepads, onChange, section: 'controls' }); };
    body.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
      body.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b));
      body.querySelectorAll('[data-pane]').forEach(p => p.hidden = p.dataset.pane !== b.dataset.tab);
    });
    body.querySelectorAll('[data-key]').forEach(btn => btn.onclick = () => {
      if (!keyboard) { toast('Key remapping works on season pages and the main menu.', 'warn'); return; }
      btn.textContent = 'Press a key…'; btn.classList.add('wait');
      const back = btn.closest('.modal-back'); back.dataset.capturing = '1';
      keyboard.captureNext(code => {
        delete back.dataset.capturing;
        if (code) {
          // remove the key from any other action so one key never does two things
          for (const a of Object.keys(s.keys)) s.keys[a] = s.keys[a].map(c => (c === code ? undefined : c)).filter(Boolean);
          const arr = s.keys[btn.dataset.key];
          arr[+btn.dataset.i] = code;
          s.keys[btn.dataset.key] = arr.filter(Boolean);
          save();
        }
        again(btn.dataset.backTab || 'keys');
      });
    });
    body.querySelectorAll('[data-pad]').forEach(btn => btn.onclick = () => {
      if (!gamepads || !gamepads.active()) { toast('Connect a gamepad and press any button on it first.', 'warn'); return; }
      btn.textContent = 'Press a pad button…'; btn.classList.add('wait');
      gamepads.captureNextButton(i => {
        // one button = one action: unassign it from any other action
        for (const a of Object.keys(s.pad.buttons)) if (s.pad.buttons[a] === i) s.pad.buttons[a] = -1;
        s.pad.buttons[btn.dataset.pad] = i; save(); again(btn.dataset.backTab || 'pad');
      });
    });
    body.querySelectorAll('[data-unpad]').forEach(btn => btn.onclick = () => { s.pad.buttons[btn.dataset.unpad] = -1; save(); again(btn.dataset.backTab || 'pad'); });
    body.querySelector('[data-act="calib"]').onclick = () => {
      if (!gamepads || !gamepads.active()) { toast('Connect a gamepad and press any button on it first.', 'warn'); return; }
      toast('Hands off the sticks…', 'info', 1200);
      setTimeout(() => { const c = gamepads.calibrate(); if (!c) return; s.pad.calib = c; save(); render(); body.querySelector('[data-tab="pad"]').click(); toast('Sticks calibrated.', 'ok'); }, 1200);
    };
    body.querySelector('[data-act="reset-keys"]').onclick = () => { s.keys = JSON.parse(JSON.stringify(DEFAULT_KEYS)); save(); again('keys'); };
    body.querySelector('[data-act="reset-pad"]').onclick = () => { s.pad = JSON.parse(JSON.stringify(DEFAULT_PAD)); save(); again('pad'); };
    body.querySelector('[data-act="reset-all"]').onclick = () => { if (confirm('Reset all simulator settings to defaults?')) { const name = s.playerName; s = loadSettingsDefaults(); s.playerName = name; save(); again(first); } };
    body.querySelector('[data-act="fullscreen"]').onclick = toggleFullscreen;
    body.querySelector('[data-act="pad-test"]').onclick = () => { if (ctl && dirty) { commit(); toast('Controls saved.', 'ok', 1500); } openPadTest(gamepads); };
    const ps = body.querySelector('.pad-status');
    const upd = () => {
      if (!document.body.contains(ps)) return;
      const pads = gamepads ? gamepads.pads() : [];
      ps.innerHTML = !('getGamepads' in navigator) ? '<b class="bad">This browser has no Gamepad API.</b>'
        : pads.length ? pads.map(p => `<div><b class="ok">● Connected:</b> ${esc(p.id)} <small>(${padKind(p.id)}, mapping: ${p.mapping || 'non-standard'})</small></div>`).join('')
        : '<b class="warn">No gamepad detected.</b> Plug one in (or pair it) and press any button — browsers only report a pad after a button press.';
      setTimeout(upd, 800);
    };
    upd();
    if (ctl) bindKeyboardPicture(body, () => s.keys);
    bindPadPicture(body, () => s, save, gamepads);
  };
  render();
  const m = modal(ctl ? 'Controls' : 'Settings', body, { wide: true, onClose: () => { if (ctl && dirty && confirm('Save your control changes?')) commit(); } });
  if (ctl) {
    bar = el('<div class="save-bar"><span role="status"></span><button type="button" class="primary">Save controls</button></div>');
    bar.querySelector('button').onclick = () => { commit(); toast('Controls saved.', 'ok', 1500); m.close(); };
    m.root.querySelector('.modal').appendChild(bar);
    mark(false);
  }
  return m;
}

/* ---------------- Controller picture (Gamepad tab) ---------------- */

const PAD_SHORT = {
  interact: 'Interact', back: 'Back', mechanism: 'Use mechanism', camera: 'Camera', prevMech: 'Prev. mechanism',
  nextMech: 'Next mechanism', boost: 'Boost', reverse: 'Reverse / brake', accel: 'Accelerate', estop: 'Emergency stop',
  pause: 'Pause menu', reset: 'Reset robot', mechUp: 'Mechanism up', mechDown: 'Mechanism down', gate: 'Open gate',
  turnLeft: 'Turn left', turnRight: 'Turn right', autoIntake: 'Auto intake', intake: 'Intake', score: 'Score', scoreAlt: 'Score (alt)', claw: 'Claw', attachment: 'Attachment', stop: 'Stop / brake',
};
// standard-mapping button positions on the drawing (x, y, shape)
const PAD_SPOTS = {
  6: [215, 32, 'trig'], 7: [545, 32, 'trig'], 4: [215, 66, 'bump'], 5: [545, 66, 'bump'],
  8: [335, 128, 'small'], 9: [425, 128, 'small'], 16: [380, 170, 'home'],
  10: [255, 135, 'stick'], 11: [455, 225, 'stick'],
  12: [305, 200, 'dpad'], 13: [305, 250, 'dpad'], 14: [280, 225, 'dpad'], 15: [330, 225, 'dpad'],
  3: [505, 105, 'face'], 0: [505, 165, 'face'], 2: [475, 135, 'face'], 1: [535, 135, 'face'],
};
const LEFT_SIDE = [6, 4, 8, 10, 12, 14, 15, 13], RIGHT_SIDE = [7, 5, 9, 3, 2, 1, 0, 11, 16];
const FACE_GLYPH = { Xbox: ['A', 'B', 'X', 'Y'], PS: ['✕', '○', '□', '△'] };

function padSvg(kind, buttons) {
  const names = BUTTON_NAMES_FOR(kind);
  const actionsOn = i => Object.keys(buttons).filter(a => buttons[a] === i).map(a => PAD_SHORT[a] || a);
  const xb = !/Dual/.test(kind); // Xbox and generic pads use Xbox names
  const glyph = i => {
    if (i <= 3) return (xb ? FACE_GLYPH.Xbox : FACE_GLYPH.PS)[i];
    if (i >= 12 && i <= 15) return ['▲', '▼', '◀', '▶'][i - 12];
    return { 4: xb ? 'LB' : 'L1', 5: xb ? 'RB' : 'R1', 6: xb ? 'LT' : 'L2', 7: xb ? 'RT' : 'R2', 8: '⧉', 9: '≡', 10: 'L', 11: 'R', 16: xb ? '⌂' : 'PS' }[i];
  };
  const shape = (i, [x, y, t]) => {
    const g = esc(glyph(i));
    if (t === 'trig') return `<rect x="${x - 34}" y="${y - 12}" width="68" height="24" rx="10"/><text x="${x}" y="${y + 5}">${g}</text>`;
    if (t === 'bump') return `<rect x="${x - 40}" y="${y - 9}" width="80" height="18" rx="9"/><text x="${x}" y="${y + 5}">${g}</text>`;
    if (t === 'stick') return `<circle cx="${x}" cy="${y}" r="25"/><circle cx="${x}" cy="${y}" r="15" class="cap"/><text x="${x}" y="${y + 5}">${g}</text>`;
    if (t === 'dpad') return `<rect x="${x - 13}" y="${y - 13}" width="26" height="26" rx="4"/><text x="${x}" y="${y + 5}">${g}</text>`;
    if (t === 'home') return `<circle cx="${x}" cy="${y}" r="13"/><text x="${x}" y="${y + 5}">${g}</text>`;
    if (t === 'small') return `<rect x="${x - 13}" y="${y - 9}" width="26" height="18" rx="9"/><text x="${x}" y="${y + 5}">${g}</text>`;
    return `<circle cx="${x}" cy="${y}" r="16"/><text x="${x}" y="${y + 6}">${g}</text>`;
  };
  const label = (i, side, k, n) => {
    const [bx, by] = PAD_SPOTS[i];
    const ly = 22 + k * (290 / Math.max(1, n - 1));
    const lx = side === 'L' ? 150 : 610, tx = side === 'L' ? 144 : 616;
    const acts = actionsOn(i);
    return `<g class="pp-btn${acts.length ? '' : ' free'}" data-btn="${i}">
      <polyline points="${bx},${by} ${lx},${ly}" class="lead"/>
      <text x="${tx}" y="${ly + 4}" text-anchor="${side === 'L' ? 'end' : 'start'}" class="lbl"><tspan class="bn">${esc(names[i] || 'Button ' + i)}</tspan> ${esc(acts.join(' + ') || '— nothing —')}</text>
    </g>`;
  };
  return `<svg viewBox="-50 0 860 330" class="pad-svg" role="img" aria-label="Controller layout with the action on each button">
    <path class="body" d="M215 85 C150 85 120 120 108 190 C95 265 110 320 160 320 C200 320 215 280 245 262 L515 262 C545 280 560 320 600 320 C650 320 665 265 652 190 C640 120 610 85 545 85 Z"/>
    ${LEFT_SIDE.map((i, k) => label(i, 'L', k, LEFT_SIDE.length)).join('')}
    ${RIGHT_SIDE.map((i, k) => label(i, 'R', k, RIGHT_SIDE.length)).join('')}
    ${Object.entries(PAD_SPOTS).map(([i, p]) => `<g class="pp-btn pp-shape" data-btn="${i}">${shape(+i, p)}</g>`).join('')}
    <text x="255" y="178" class="stick-lbl">drive / strafe</text><text x="455" y="268" class="stick-lbl">rotate</text>
  </svg>`;
}
const BUTTON_NAMES_FOR = kind => Array.from({ length: 17 }, (_, i) => buttonName(kind, i).replace(/ \(\d+\)$/, ''));

// The 3D controller (pad.html, Xbox or PS5) with the player's own buttons on it. A browser
// without 3D, gets the drawing. Click a button on either one to choose its action.
const PAD_TAGS = { left: [10], right: [11], dpad: [12, 13, 14, 15], A: [0], B: [1], X: [2], Y: [3], LB: [4], RB: [5], LT: [6], RT: [7], View: [8], Start: [9] };
let has3d = null;
const can3d = () => { if (has3d === null) { try { has3d = innerWidth >= 900 && !!document.createElement('canvas').getContext('webgl2'); } catch { has3d = false; } } return has3d; };
function padWords({ axes, buttons }) {
  const on = i => Object.keys(buttons).filter(a => buttons[a] === i).map(a => PAD_SHORT[a] || a).join(' + ') || 'Nothing', w = {};
  for (const n in PAD_TAGS) w[n] = on(PAD_TAGS[n][0]);
  w.dpad = PAD_TAGS.dpad.every(i => on(i) === 'Nothing') ? 'Nothing' : 'Four actions';
  const stick = x => [axes.moveX === x || axes.moveY === x + 1 ? 'Drive' : '', axes.rot === x ? 'Turn' : ''].filter(Boolean).join(' and ') || 'Nothing';
  w.left = stick(0); w.right = stick(2); return w;
}
export function bindPadPicture(body, getS, save, gamepads) {
  const box = body.querySelector('.pad-pic');
  if (!box) return;
  let shownFor = null, picked = null, raf = 0, frame = null;
  const tell = () => { if (frame && frame.contentWindow) frame.contentWindow.postMessage({ run: true, map: padWords(getS().pad) }, location.origin); };
  const heard = e => { if (!frame || e.source !== frame.contentWindow || !e.data) return; if (e.data.gfPadReady) { tell(); if (picked != null) pick(picked); } if (Object.hasOwn(PAD_TAGS, e.data.gfPadPick)) { pick(PAD_TAGS[e.data.gfPadPick]); box.querySelector('[data-pp-act]')?.focus(); } };
  window.addEventListener('message', heard);
  const kindNow = () => { const p = gamepads && gamepads.active(); return p ? padKind(p.id) : null; };
  const isPs = () => { try { return !!frame && new URLSearchParams(frame.contentWindow.location.search).has('ps'); } catch { return false; } };
  const kindShown = () => (frame ? (isPs() ? 'DualSense' : 'Xbox') : kindNow() || 'Xbox'); // the names of the controller in the picture
  const draw = () => {
    const kind = kindNow();
    shownFor = kind;
    if (can3d()) {
      const src = new URL('../pad.html' + (/Dual/.test(kind || '') ? '?ps=1' : ''), import.meta.url).href;
      if (frame && box.contains(frame)) { if (kind && /Dual/.test(kind) !== isPs()) frame.src = src; else tell(); }
      else {
        box.innerHTML = '<p class="small"><b>Click a label</b> to choose what that button does. Drag the controller to turn it round. Yours moves this one too.</p><div class="pad3d"><iframe title="A 3D game controller with what each button does" tabindex="-1" allow="gamepad"></iframe></div><div class="pp-pick" hidden></div>';
        frame = box.querySelector('iframe'); frame.src = src;
      }
      if (picked != null) pick(picked);
      return;
    }
    frame = null;
    const s = getS();
    box.innerHTML = `<p class="small"><b>Click a button on the picture</b> to choose what it does. Buttons light up when you press them.</p>${padSvg(kind || 'Xbox', s.pad.buttons)}<div class="pp-pick" hidden></div>`;
    box.querySelectorAll('.pp-btn').forEach(g => g.addEventListener('click', () => pick([+g.dataset.btn])));
    if (picked != null) pick(picked);
  };
  const pick = list => {
    picked = list;
    const s = getS(), kind = kindShown();
    box.querySelectorAll('.pp-shape').forEach(g => g.classList.toggle('sel', list.includes(+g.dataset.btn)));
    const el2 = box.querySelector('.pp-pick'); if (!el2) return;
    el2.hidden = false;
    el2.innerHTML = `${list.map(i => { const cur = Object.keys(s.pad.buttons).filter(a => s.pad.buttons[a] === i); return `<label><b>${esc(buttonName(kind, i))}</b> does
      <select data-pp-act="${i}">${['', ...Object.keys(DEFAULT_PAD.buttons)].map(a => `<option value="${a}" ${(a ? cur[0] === a : !cur.length) ? 'selected' : ''}>${a ? esc(PAD_SHORT[a] || a) + (s.pad.buttons[a] >= 0 && s.pad.buttons[a] !== i ? ` (now on ${esc(buttonName(kind, s.pad.buttons[a]).replace(/ \(\d+\)$/, ''))})` : '') : '— nothing —'}</option>`).join('')}</select></label>`; }).join('')}
      <p class="small">Picking an action moves it here from any other button. Menus always use the D-pad, A and B.</p>`;
    el2.querySelectorAll('[data-pp-act]').forEach(sel => sel.onchange = e => {
      const i = +sel.dataset.ppAct, a = e.target.value, st = getS();
      for (const k of Object.keys(st.pad.buttons)) if (st.pad.buttons[k] === i) st.pad.buttons[k] = -1;
      if (a) st.pad.buttons[a] = i;
      save();
      // keep the button table below in step
      body.querySelectorAll('[data-pad]').forEach(b => { b.textContent = buttonName(kind, st.pad.buttons[b.dataset.pad]); });
      draw();
      toast(a ? `${buttonName(kind, i).replace(/ \(\d+\)$/, '')} now: ${PAD_SHORT[a] || a}` : `${buttonName(kind, i).replace(/ \(\d+\)$/, '')} now does nothing`, 'ok', 1500);
      box.querySelector(`[data-pp-act="${i}"]`)?.focus();
    });
  };
  let attached = false;
  const live = () => {
    // runs from before the dialog is on the page until it is closed
    if (document.body.contains(box)) attached = true;
    else if (attached) { cancelAnimationFrame(raf); window.removeEventListener('message', heard); return; }
    if (kindNow() !== shownFor) draw();
    const p = gamepads && gamepads.active();
    if (p && !box.closest('[hidden]')) {
      box.querySelectorAll('.pp-shape').forEach(g => { const b = p.buttons[+g.dataset.btn]; g.classList.toggle('on', !!b && (b.pressed || b.value > 0.5)); });
    }
    raf = requestAnimationFrame(live);
  };
  draw(); live();
}

function loadSettingsDefaults() {
  localStorage.removeItem('gforce-sim:settings');
  return loadSettings();
}

function currentKind(gp) { const p = gp && gp.active(); return p ? padKind(p.id) : 'Xbox'; }

export function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => toast('Fullscreen was blocked by the browser.', 'warn'));
}

/* ---------------- Gamepad test screen ---------------- */

export function openPadTest(gamepads) {
  const body = el('<div class="padtest"><p class="hint">Move the sticks and press buttons. Bars show raw values (before dead zone and calibration). Pressed buttons show their mapped action below.</p><div class="pt-live"></div></div>');
  const live = body.querySelector('.pt-live');
  let raf = 0;
  const draw = () => {
    if (!gamepads || !('getGamepads' in navigator)) { live.innerHTML = '<b class="bad">This browser has no Gamepad API.</b>'; return; }
    if (!gamepads.loopOwned) gamepads.poll();
    const pads = gamepads.pads();
    if (!pads.length) live.innerHTML = '<b class="warn">No gamepad detected yet. Press any button on the controller.</b>';
    else {
      const s = loadSettings();
      live.innerHTML = pads.map(p => {
        const kind = padKind(p.id);
        return `<div class="pt-pad"><h3>${esc(p.id)}</h3><small>${kind} · mapping: ${p.mapping || 'non-standard'} · index ${p.index}${p.index === gamepads.index ? ' · <b class="ok">Active</b>' : ''}</small>
          <div class="pt-axes">${p.axes.map((v, i) => `<div><span>Axis ${i}</span><meter min="-1" max="1" value="${v.toFixed(2)}"></meter><code>${v.toFixed(2)}</code>${Math.abs(v) < s.pad.deadzone ? '<em>dead</em>' : ''}</div>`).join('')}</div>
          <div class="pt-btns">${p.buttons.map((b, i) => `<span class="${b.pressed || b.value > 0.5 ? 'on' : ''}" title="${esc(buttonName(kind, i))}">${esc(buttonName(kind, i))}${b.value > 0 && b.value < 1 ? ' ' + b.value.toFixed(2) : ''}</span>`).join('')}</div></div>`;
      }).join('');
      const st = gamepads.lastState;
      if (st) live.insertAdjacentHTML('beforeend', st.menu ? '<p class="small">Driving output is paused while a menu is open (this screen is a menu). Close it to drive; the pad re-arms once every control is released.</p>'
        : `<p><b>Processed output:</b> ${st.armed ? '<b class="ok">armed</b>' : '<b class="warn">not armed — release every control</b>'} · drive ${st.fwd.toFixed(2)} · strafe ${st.strafe.toFixed(2)} · turn ${st.turn.toFixed(2)} · RT ${(st.accel || 0).toFixed(2)} · LT ${(st.reverse || 0).toFixed(2)}${st.mech ? ' · mechanism ' + (st.mech > 0 ? 'up' : 'down') : ''}${st.boost ? ' · boost' : ''}</p>`);
      const s2 = loadSettings();
      live.insertAdjacentHTML('beforeend', `<p class="small"><b>Live actions:</b> ${Object.entries(s2.pad.buttons).filter(([, i]) => i >= 0 && pads[0].buttons[i] && (pads[0].buttons[i].pressed || pads[0].buttons[i].value > 0.5)).map(([a]) => esc(PAD_BUTTON_LABELS[a] || a)).join(', ') || 'none pressed'}</p>`);
    }
    raf = requestAnimationFrame(draw);
  };
  draw();
  const m = modal('Controller test', body, { wide: true, onClose: () => cancelAnimationFrame(raf) });
  m.root.classList.add('padtest-back'); // the pad is read live here instead of navigating the dialog
  return m;
}
