// settings-screen.js — Settings as a full screen in the menu: controls with a picture of the keyboard, graphics,
// gameplay and sound. Every change is saved at once, in this browser. The controller picture is the one from ui.js.
import { loadSettings, saveSettings, DEFAULT_KEYS, DEFAULT_SETTINGS, KEY_LABELS } from './storage.js';
import { keyName } from './keyboard.js';
import { openSettings, bindPadPicture, toast, esc } from './ui.js';
import { runningText, gpu, SOFT_HELP } from './quality.js';
import { sfx } from './sound.js';

const ROWS = [
  [['Escape', 'Esc', 1.3], ...[..."1234567890"].map(d => ['Digit' + d, d]), ['Minus', '-'], ['Equal', '='], ['Backspace', '⌫', 1.7]],
  [['Tab', 'Tab', 1.5], ...[..."QWERTYUIOP"].map(k => ['Key' + k, k]), ['BracketLeft', '['], ['BracketRight', ']'], ['Backslash', '\\', 1.5]],
  [['CapsLock', 'Caps', 1.8], ...[..."ASDFGHJKL"].map(k => ['Key' + k, k]), ['Semicolon', ';'], ['Quote', "'"], ['Enter', 'Enter', 2.2]],
  [['ShiftLeft', 'Shift', 2.3], ...[..."ZXCVBNM"].map(k => ['Key' + k, k]), ['Comma', ','], ['Period', '.'], ['Slash', '/'], ['ArrowUp', '↑'], ['ShiftRight', 'Shift', 1.7]],
  [['ControlLeft', 'Ctrl', 1.5], ['AltLeft', 'Alt', 1.5], ['Space', 'Space', 6.5], ['AltRight', 'Alt', 1.5], ['ArrowLeft', '←'], ['ArrowDown', '↓'], ['ArrowRight', '→'], ['ControlRight', 'Ctrl', 1]],
];
const MAIN = ['forward', 'back', 'left', 'right', 'rotL', 'rotR', 'boost', 'stop', 'intake', 'autoIntake', 'score', 'scoreAlt', 'camera', 'reset', 'pause'];
const SHORT = { forward: 'Forward', back: 'Back', left: 'Left', right: 'Right', rotL: 'Turn left', rotR: 'Turn right', stop: 'Stop', boost: 'Boost', intake: 'Intake', autoIntake: 'Auto intake', score: 'Launch', scoreAlt: 'Drop', camera: 'Camera', reset: 'Reset', pause: 'Menu', interact: 'Interact', mechanism: 'Use part', nextMech: 'Next part', prevMech: 'Prev part', gate: 'Gate', liftUp: 'Lift up', liftDown: 'Lift down', armUp: 'Arm up', armDown: 'Arm down', claw: 'Claw', attachment: 'Deploy', estop: 'E-stop' };
export const keyboardPicture = keys => { const by = {}; for (const [a, l] of Object.entries(keys)) l.forEach(c => { by[c] = a; }); return `<div class="kb" aria-hidden="true">${ROWS.map(r => `<div>${r.map(([c, t, w = 1]) => { const a = by[c]; return `<span class="${a ? MAIN.includes(a) ? 'on' : 'use' : ''}" style="flex:${w}" ${a ? `data-act="${a}" data-code="${c}"` : ''}><b>${esc(t)}</b>${a && SHORT[a] ? `<small>${SHORT[a]}</small>` : ''}</span>`; }).join('')}</div>`).join('')}</div>`; };

// a click on a key in the picture is a click on its box in the list
export const bindKeyboardPicture = (root, keys) => root.querySelectorAll('.kb [data-code]').forEach(k => { k.onclick = () => { const a = k.dataset.act, b = root.querySelector(`.keycap[data-key="${a}"][data-i="${Math.max(0, keys()[a].indexOf(k.dataset.code))}"]`); if (!b || root.querySelector('.kb .ask')) return; b.click(); if (b.classList.contains('wait')) { k.classList.add('ask'); k.innerHTML = '<small>Press a key</small>'; } }; });

let tab = 'controls';
export function settingsPane(pane, BACK, { keyboard, gamepads, start }) {
  if (start) tab = start;
  let s = loadSettings();
  const keep = () => { saveSettings(JSON.parse(JSON.stringify(s))); }, draw = () => settingsPane(pane, BACK, { keyboard, gamepads });
  const pills = (k, l) => `<div class="pills" role="group">${l.map(([v, t]) => `<button type="button" data-set="${k}" data-v="${v}" class="${String(s[k]) === String(v) ? 'on' : ''}" aria-pressed="${String(s[k]) === String(v)}">${t}</button>`).join('')}</div>`;
  const row = (t, d, c) => `<div class="st-row"><div><b>${t}</b>${d ? `<small>${d}</small>` : ''}</div>${c}</div>`, yes = k => pills(k, [[true, 'On'], [false, 'Off']]);
  const slide = (k, a, b, st = 0.05) => `<label class="st-sl"><input type="range" data-sl="${k}" min="${a}" max="${b}" step="${st}" value="${s[k]}" aria-label="${k}"><output>${Math.round(s[k] * 100)}%</output></label>`;
  const T = {
    controls: ['Keyboard', () => `${keyboardPicture(s.keys)}<p class="hint">Click a black key, or a box below, then press the new key. Esc cancels. One key does one thing.</p>
      <div class="st-keys">${[...MAIN, ...Object.keys(DEFAULT_KEYS).filter(k => !MAIN.includes(k))].map(a => `<div><span>${esc(KEY_LABELS[a])}</span><span>${[0, 1].map(i => `<button type="button" class="keycap" data-key="${a}" data-i="${i}" aria-label="${esc(KEY_LABELS[a])}, key ${i + 1}">${keyName(s.keys[a][i])}</button>`).join('')}</span></div>`).join('')}</div>
      <div class="row wrap"><button type="button" data-more>Turning, intake and turret…</button><button type="button" data-rk>Reset the keyboard</button></div>`],
    pad: ['Controller', () => `<div class="pad-pic"></div><div class="row wrap"><button type="button" data-more>Dead zones, turning and more…</button><button type="button" data-rp>Reset the controller</button></div>`],
    graphics: ['Graphics', () => row('Quality', 'Automatic picks the best level for this computer. Ultra has the softest shadows and the sharpest picture. If it gets slow, the picture is drawn a little smaller for a while.', pills('graphics', [['auto', 'Automatic'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']])) + `<p class="st-now" data-now role="status">${esc(runningText(s))}</p>${gpu().soft ? `<p class="st-now warn">${esc(SOFT_HELP)}</p>` : ''}` + row('Shadows', '', yes('shadows')) + row('Crowd and camera effects', 'Cheers, end confetti and small camera moves, on every level but Low.', yes('effects')) + row('Performance mode', 'Lower resolution, no shadows, 30 pictures a second.', yes('performance'))],
    gameplay: ['Gameplay', () => row('Camera at the start', '', pills('camera', [['third', 'Third person'], ['follow', 'Follow'], ['top', 'Top'], ['free', 'Free'], ['cinematic', 'Cinematic']])) + row('Launcher turns to the goal by itself', 'BIOBUZZ and DECODE.', yes('autoAim')) + row('Auto intake', 'Picks up in front of the robot without a key.', yes('autoIntake')) + row('Intake key', '', pills('intakeMode', [['toggle', 'On, then off'], ['tap', 'One grab']])) + row('Drive mode', 'Robot centric: forward is where the robot faces. Field centric: forward is always away from you, the driver. Tank drive cannot slide sideways, so it always drives robot centric.', pills('driveMode', [['robot', 'Robot centric'], ['field', 'Field centric']])) + row('Drive sensitivity', '', slide('sensitivity', 0.4, 1.6)) + row('Turn speed', '', slide('turnSpeed', 0.3, 1)) + row('Small stick turns', 'Smooth is easier for aiming.', pills('turnCurve', [['linear', 'Straight'], ['smooth', 'Smooth']]))],
    audio: ['Audio', () => row('Sound', '', yes('sound')) + row('Volume', '', slide('volume', 0, 1))],
  };
  pane.innerHTML = `${BACK}<div class="st"><nav class="st-nav" aria-label="Settings">${Object.entries(T).map(([k, [n]]) => `<button type="button" data-t="${k}" class="${k === tab ? 'on' : ''}" aria-current="${k === tab}">${n}</button>`).join('')}<button type="button" data-all class="st-all">Reset everything</button></nav><section class="st-main"><h3>${T[tab][0]}</h3>${T[tab][1]()}</section></div>`;
  const all = (q, f) => pane.querySelectorAll(q).forEach(f);
  all('[data-t]', b => b.onclick = () => { tab = b.dataset.t; draw(); pane.querySelector(`[data-t="${tab}"]`).focus(); });
  all('[data-set]', b => b.onclick = () => { const v = b.dataset.v, k = b.dataset.set; s[k] = v === 'true' ? true : v === 'false' ? false : v; keep(); draw(); pane.querySelector(`[data-set="${k}"].on`)?.focus(); });
  all('[data-sl]', i => { i.oninput = () => { i.nextElementSibling.textContent = Math.round(i.value * 100) + '%'; }; i.onchange = () => { s[i.dataset.sl] = +i.value; keep(); if (i.dataset.sl === 'volume') sfx.click(); }; });
  all('[data-key]', b => b.onclick = () => { all('.keycap.wait', x => x.classList.remove('wait')); b.textContent = 'Press…'; b.classList.add('wait'); pane.dataset.capturing = '1';
    keyboard.captureNext(code => { setTimeout(() => delete pane.dataset.capturing, 0); if (code) { for (const a in s.keys) s.keys[a] = s.keys[a].filter(c => c !== code); const l = s.keys[b.dataset.key]; l[+b.dataset.i] = code; s.keys[b.dataset.key] = l.filter(Boolean); keep(); } draw(); pane.querySelector(`[data-key="${b.dataset.key}"]`)?.focus(); }); });
  const on = (q, f) => { const b = pane.querySelector(q); if (b) b.onclick = f; };
  const now = pane.querySelector('[data-now]'); if (now) { const t = () => { if (!now.isConnected) return window.removeEventListener('sim-quality', t); now.textContent = runningText(s); }; window.addEventListener('sim-quality', t); }
  if (tab === 'controls') bindKeyboardPicture(pane, () => s.keys);
  if (tab === 'pad') bindPadPicture(pane, () => s, keep, gamepads);
  on('[data-more]', () => openSettings({ keyboard, gamepads, section: 'controls', onChange: () => { s = loadSettings(); draw(); } }));
  on('[data-rp]', () => { s.pad = JSON.parse(JSON.stringify(DEFAULT_SETTINGS.pad)); keep(); draw(); toast('Controller reset.', 'ok'); });
  on('[data-rk]', () => { s.keys = JSON.parse(JSON.stringify(DEFAULT_KEYS)); keep(); draw(); toast('Keyboard reset.', 'ok'); });
  on('[data-all]', () => { if (!confirm('Reset all simulator settings to the defaults?')) return; const n = s.playerName; s = { ...JSON.parse(JSON.stringify(DEFAULT_SETTINGS)), playerName: n }; keep(); draw(); });
}
