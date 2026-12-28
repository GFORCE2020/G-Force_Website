// robot-config.js — virtual robot configurations: size, drivetrain, wheels, speed, turning,
// acceleration, weight and mechanisms. Several configurations can be saved (LocalStorage)
// and are shared by every season page. Season-specific limits are shown as warnings.
import { store } from './storage.js';
import { el, esc, modal, toast } from './ui.js';

export const DEFAULT_ROBOT = {
  id: 'default',
  name: 'Practice robot (default)',
  color: '#35d07f',
  width: 17.5, length: 17.5, height: 14.5,      // in
  drivetrain: 'mecanum',
  wheelDiameter: 4.1,                           // in (~104 mm)
  maxSpeed: 60,                                 // in/s
  turnSpeed: 206,                               // deg/s
  strafe: 0.85,                                 // sideways speed as a share of the top speed (mecanum)
  accel: 180,                                   // in/s²
  weight: 30,                                   // lb (used when pushing objects)
  intake: { on: true, capacity: 2, back: false }, // custom objects the robot can hold; back: a second intake at the back
  outtake: true,
  turret: false,                                // the launcher turns to the goal by itself
  arm: { on: false, length: 12 },
  lift: { on: false, maxHeight: 30, speed: 24 },
  claw: { on: false },
  attachment: { on: false, width: 12, length: 3, height: 3, reach: 6, color: '#ffffff' },
  style: 'classic',                             // gforce = white plates like our 19013; all others get plates in their own colour
};

/* Built-in robots to pick from. They are made up for this simulator: not models of any team's robot,
   and the numbers are simulator stats, not real-world measurements. All of them fit the global
   leaderboard limits (12 to 18 in, at most 70 in/s and 250 in/s²). */
// by: what is different about a robot in a past season, where it gets that season's body
export const PRESETS = [
  { id: 'p-gforce', name: 'G-Force 19013', type: 'Turret scorer', style: 'gforce', color: '#d4ff1a',
    about: 'Our 19013 simulator robot: POLLEN goes in at the front, up the clear tunnel and out of a turret that turns to the HIVE by itself. Drawn by us for this simulator.',
    width: 17, length: 17.5, height: 17, drivetrain: 'mecanum', wheelDiameter: 4.1, maxSpeed: 62, turnSpeed: 215, strafe: 0.85, accel: 200, weight: 32,
    intake: { on: true, capacity: 4 }, outtake: true, turret: true,
    by: {
      decode: { type: 'Twin flywheel shooter', about: 'Made for DECODE: balls ride a belt ramp up to two big flywheels on a turret that turns to the GOAL by itself. Drawn by us for this simulator.' },
      'into-the-deep': { type: 'Slides and bucket', turret: false, lift: { on: true, maxHeight: 38, speed: 34 }, about: 'Made for INTO THE DEEP: the intake slides out to grab a SAMPLE, then the tall slides lift it and the bucket tips it into the BASKET. Drawn by us for this simulator.' },
      centerstage: { type: 'Pixel placer', turret: false, lift: { on: true, maxHeight: 26, speed: 30 }, about: 'Made for CENTERSTAGE: a wide sweeper picks up Pixels and leaning slides place them on the Backdrop. It has hooks for the Rigging and a paper Drone. Drawn by us for this simulator.' },
    } },
  { id: 'p-dart', name: 'Dart', type: 'Fast mecanum scorer', style: 'dart', color: '#ff4fa3',
    about: 'Small and light. The quickest across the field and it turns fast, but it gets pushed around easily.',
    width: 14, length: 15, height: 12, drivetrain: 'mecanum', wheelDiameter: 3.8, maxSpeed: 70, turnSpeed: 260, strafe: 0.85, accel: 240, weight: 24,
    intake: { on: true, capacity: 2 }, outtake: true },
  { id: 'p-anvil', name: 'Anvil', type: 'Tank-drive defender', style: 'anvil', color: '#ff7a1a',
    about: 'Tank drive with a wide front plow. Slow to turn and it cannot strafe, but it is heavy, so it pushes game pieces and holds its spot.',
    width: 18, length: 18, height: 13, drivetrain: 'tank', wheelDiameter: 4.1, maxSpeed: 50, turnSpeed: 160, strafe: 0.85, accel: 170, weight: 42,
    intake: { on: true, capacity: 2 }, outtake: true, attachment: { on: true, width: 18, length: 2, height: 4, reach: 4, color: '#3a3d42' } },
  { id: 'p-swivel', name: 'Swivel', type: 'Turret shooter', style: 'swivel', color: '#38d8ff',
    about: 'Its launcher turns to the goal by itself, so it can shoot while facing any way. Average speed and weight.',
    width: 16, length: 17, height: 16, drivetrain: 'mecanum', wheelDiameter: 4.1, maxSpeed: 60, turnSpeed: 200, strafe: 0.85, accel: 190, weight: 32,
    intake: { on: true, capacity: 2 }, outtake: true, turret: true,
    by: Object.fromEntries(['into-the-deep', 'centerstage'].map(s => [s, { type: 'All-round scorer', turret: false, about: 'Average speed and weight. A good pick when you are not sure what you want.' }])) },
  { id: 'p-reach', name: 'Reach', type: 'Slides, arm and claw', style: 'reach', color: '#c58bff',
    about: 'Linear slides with an arm and a claw for high goals. Slower and top-heavy, but it reaches the highest.',
    width: 17, length: 17, height: 16, drivetrain: 'mecanum', wheelDiameter: 4.1, maxSpeed: 52, turnSpeed: 180, strafe: 0.85, accel: 170, weight: 34,
    intake: { on: true, capacity: 2 }, outtake: true, lift: { on: true, maxHeight: 34, speed: 30 }, arm: { on: true, length: 14 }, claw: { on: true } },
  { id: 'p-twin', name: 'Twin', type: 'Dual intake, front and back', style: 'twin', color: '#ffc61a',
    about: 'An intake at the front and another at the back, so it picks up game pieces driving either way and never has to turn round to collect. Average speed and weight.',
    width: 17, length: 18, height: 13, drivetrain: 'mecanum', wheelDiameter: 4.1, maxSpeed: 58, turnSpeed: 200, strafe: 0.85, accel: 190, weight: 33,
    intake: { on: true, capacity: 2, back: true }, outtake: true },
];
export const STYLES = ['classic', 'dart', 'anvil', 'swivel', 'reach', 'twin', 'gforce'];
// the other robots in a match: the same body as our 19013 in their own colour, without slides, arm, claw or plow
export const sameBody = p => { const g = PRESETS[0]; return { ...DEFAULT_ROBOT, ...p, width: g.width, length: g.length, height: g.height, drivetrain: 'mecanum', lift: { on: false }, arm: { on: false }, claw: { on: false }, attachment: { on: false } }; };
export const isBuiltIn = id => id === 'default' || PRESETS.some(p => p.id === id);
// the season being played: robots get that season's body, text and mechanisms
let seasonNow = 'biobuzz';
export const setRobotSeason = id => { seasonNow = id; };
export const robotSeason = () => seasonNow;
const forSeason = p => ({ ...p, ...((p.by || {})[seasonNow] || {}) });
export const presetInfo = id => { const p = PRESETS.find(x => x.id === id); return p ? forSeason(p) : null; };

const num = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(String(v)) ? String(v) : d);

// Clamp every value to a sensible range so a bad or imported config can never break the simulation.
export function normalizeRobot(c = {}) {
  const D = DEFAULT_ROBOT;
  const m = (k) => ({ ...D[k], ...(c[k] || {}) });
  const intake = m('intake'), arm = m('arm'), lift = m('lift'), att = m('attachment');
  return {
    id: String(c.id || D.id).slice(0, 40),
    name: String(c.name || D.name).slice(0, 48),
    color: hex(c.color, D.color),
    width: num(c.width, 8, 30, D.width),
    length: num(c.length, 8, 30, D.length),
    height: num(c.height, 6, 30, D.height),
    drivetrain: c.drivetrain === 'tank' ? 'tank' : 'mecanum',
    wheelDiameter: num(c.wheelDiameter, 2, 6, D.wheelDiameter),
    maxSpeed: num(c.maxSpeed, 10, 120, D.maxSpeed),
    turnSpeed: num(c.turnSpeed, 45, 540, D.turnSpeed),
    strafe: num(c.strafe, 0.3, 1, D.strafe),
    accel: num(c.accel, 40, 600, D.accel),
    weight: num(c.weight, 5, 60, D.weight),
    intake: { on: !!intake.on, capacity: Math.round(num(intake.capacity, 1, 6, 2)), back: !!intake.back },
    outtake: c.outtake !== false,
    turret: !!c.turret,
    arm: { on: !!arm.on, length: num(arm.length, 4, 30, 12) },
    lift: { on: !!lift.on, maxHeight: num(lift.maxHeight, 4, 50, 30), speed: num(lift.speed, 6, 60, 24) },
    claw: { on: !!(c.claw && c.claw.on) },
    style: STYLES.includes(c.style) ? c.style : 'classic',
    ...(c.cad && /^[\w-]{1,48}$/.test(c.cad.key) ? { cad: { key: c.cad.key, name: String(c.cad.name || 'CAD model').slice(0, 60), unit: ['mm', 'cm', 'm', 'in'].includes(c.cad.unit) ? c.cad.unit : 'fit', turn: [90, 180, 270].includes(+c.cad.turn) ? +c.cad.turn : 0, up: c.cad.up === 'z' ? 'z' : 'y' } } : {}), // your own CAD model (cad.js), in this browser only
    attachment: { on: !!att.on, width: num(att.width, 2, 30, 12), length: num(att.length, 1, 12, 3), height: num(att.height, 1, 12, 3), reach: num(att.reach, 0, 18, 6), color: hex(att.color, '#ffffff') },
  };
}

/* ---------------- storage ---------------- */

export function loadRobots() {
  const list = store.get('robots', []).map(normalizeRobot);
  if (!list.some(r => r.id === 'default')) list.unshift(normalizeRobot(DEFAULT_ROBOT));
  PRESETS.forEach((p, i) => { if (!list.some(r => r.id === p.id)) list.splice(1 + i, 0, normalizeRobot({ ...DEFAULT_ROBOT, ...forSeason(p) })); });
  return list;
}
export function saveRobots(list) { return store.set('robots', list.filter(r => !isBuiltIn(r.id))); }
export function activeRobotId() { return store.get('robotActive', 'p-gforce'); }
export function activeRobot() {
  const list = loadRobots();
  return list.find(r => r.id === activeRobotId()) || list[0];
}
// Sets the length and width of the robot in use. The built-in robot cannot change, so it gets a copy first.
export function setRobotSize(length, width) {
  let list = loadRobots(), cur = list.find(r => r.id === activeRobotId()) || list[0];
  if (isBuiltIn(cur.id)) { cur = normalizeRobot({ ...JSON.parse(JSON.stringify(cur)), id: 'r' + Date.now().toString(36), name: 'My ' + cur.name.replace(' (default)', '').toLowerCase() }); list.push(cur); }
  cur.length = length; cur.width = width;
  list = list.map(r => r.id === cur.id ? normalizeRobot(cur) : r);
  saveRobots(list); setActiveRobot(cur.id);
  return activeRobot();
}
// Makes (or updates) the robot "From Visualizer" from a .pp file's robot settings and puts it in use.
export function useVizRobot(v) {
  let list = loadRobots();
  const base = activeRobot(), old = list.find(r => r.id === 'viz');
  const cur = normalizeRobot({ ...JSON.parse(JSON.stringify(old || base)), id: 'viz', name: 'From Visualizer',
    ...(v.length ? { length: v.length } : {}), ...(v.width ? { width: v.width } : {}),
    ...(v.forward ? { maxSpeed: v.forward } : {}), ...(v.forward && v.strafe ? { strafe: v.strafe / v.forward } : {}),
    ...(v.turn ? { turnSpeed: v.turn * 180 / Math.PI } : {}) });
  list = old ? list.map(r => r.id === 'viz' ? cur : r) : [...list, cur];
  saveRobots(list); setActiveRobot('viz');
  return cur;
}
export function setActiveRobot(id) {
  store.set('robotActive', id);
  window.dispatchEvent(new CustomEvent('sim-robot', { detail: activeRobot() }));
}

/* ---------------- season limits ---------------- */

// FTC robot rules in these manuals require the robot to fit an 18 × 18 × 18 in sizing box at the start.
// Possession limits come from each season file (`season.capacity`, from its manual).
export function seasonWarnings(cfg, season) {
  const c = normalizeRobot(cfg);
  const w = [];
  if (c.width > 18 || c.length > 18 || c.height > 18)
    w.push(`Starting size ${c.width} × ${c.length} × ${c.height} in is bigger than the 18 × 18 × 18 in FTC sizing limit. Fine for practice, not legal at an event.`);
  if (c.attachment.on && c.length + c.attachment.reach > 18)
    w.push('With the attachment deployed the robot is longer than 18 in. Check your season\'s expansion rules in the manual.');
  if (season && season.capacity != null && c.intake.on && c.intake.capacity > season.capacity)
    w.push(`${season.name}: the manual limits possession to ${season.capacity} game element${season.capacity === 1 ? '' : 's'}. Official ${season.name} pieces still use that limit; your capacity (${c.intake.capacity}) applies only to custom objects.`);
  if (c.lift.on && c.height + c.lift.maxHeight > 60)
    w.push('Very tall lift — check your season\'s height/expansion limits in the manual.');
  return w;
}

/* ---------------- editor ---------------- */

export function openRobotEditor({ season, onApply, id } = {}) {
  let list = loadRobots();
  let cur = JSON.parse(JSON.stringify(list.find(r => r.id === (id || activeRobotId())) || list[0]));
  const body = el('<div class="robot-editor"></div>');
  const persist = () => { const i = list.findIndex(r => r.id === cur.id); if (i >= 0) list[i] = normalizeRobot(cur); else list.push(normalizeRobot(cur)); saveRobots(list); };

  const field = (label, path, attrs = '', unit = '') => {
    const v = path.split('.').reduce((o, k) => o[k], cur);
    return `<label>${label}${unit ? ` <small>(${unit})</small>` : ''}<input type="number" step="any" data-p="${path}" value="${v}" ${attrs}></label>`;
  };
  const chk = (label, path) => {
    const v = path.split('.').reduce((o, k) => o[k], cur);
    return `<label class="chk"><input type="checkbox" data-p="${path}" ${v ? 'checked' : ''}> ${label}</label>`;
  };

  const render = () => {
    const isDefault = isBuiltIn(cur.id);
    const warns = seasonWarnings(cur, season);
    body.innerHTML = `
      <div class="row wrap">
        <select data-x="list" aria-label="Saved robots">${list.map(r => `<option value="${esc(r.id)}" ${r.id === cur.id ? 'selected' : ''}>${esc(r.name)}${r.id === activeRobotId() ? ' (in use)' : ''}</option>`).join('')}</select>
        <button data-x="new">New</button><button data-x="dup">Duplicate</button><button data-x="del" class="danger" ${isDefault ? 'disabled' : ''}>Delete</button>
      </div>
      ${isDefault ? '<p class="hint">Built-in robots cannot be changed. Press <b>Duplicate</b> to make your own copy to edit.</p>' : ''}
      <fieldset ${isDefault ? 'disabled' : ''}>
      <label>Name <input data-p="name" value="${esc(cur.name)}" maxlength="48"></label>
      <div class="grid3">
        ${field('Width', 'width', 'min="8" max="30"', 'in')}${field('Length', 'length', 'min="8" max="30"', 'in')}${field('Height', 'height', 'min="6" max="30"', 'in')}
      </div>
      <p class="small">Width × length is also the collision footprint.</p>
      <details class="tuck px-size" ${store.get('fieldPx', 0) ? 'open' : ''}><summary>Or type the size in px (like the Pedro Visualizer)</summary>
        <div class="grid3">
          <label>Field picture <input type="number" data-px="field" min="0" step="1" value="${store.get('fieldPx', 0) || ''}" placeholder="e.g. 720"><small>px for the whole 144 in field</small></label>
          <label>Width <input type="number" data-px="width" min="0" step="any" ${store.get('fieldPx', 0) ? '' : 'disabled'}><small>px</small></label>
          <label>Length <input type="number" data-px="length" min="0" step="any" ${store.get('fieldPx', 0) ? '' : 'disabled'}><small>px</small></label>
        </div>
        <p class="small">First type how many px wide the field is in your Visualizer. Then px and inches change together.</p>
      </details>
      <div class="grid3">
        <label>Drivetrain <select data-p="drivetrain"><option value="mecanum" ${cur.drivetrain === 'mecanum' ? 'selected' : ''}>Mecanum</option><option value="tank" ${cur.drivetrain === 'tank' ? 'selected' : ''}>Tank</option></select></label>
        ${field('Wheel diameter', 'wheelDiameter', 'min="2" max="6"', 'in')}
        <label>Accent colour <input type="color" data-p="color" value="${cur.color}"></label>
      </div>
      <div class="grid3">
        ${field('Top speed', 'maxSpeed', 'min="10" max="120"', 'in/s')}${field('Strafe share', 'strafe', 'min="0.3" max="1" step="0.01"', 'of top speed')}${field('Turn speed', 'turnSpeed', 'min="45" max="540"', '°/s')}${field('Acceleration', 'accel', 'min="40" max="600"', 'in/s²')}
      </div>
      ${field('Weight', 'weight', 'min="5" max="60"', 'lb — heavier robots push objects more easily')}
      <h3>Mechanisms</h3>
      <div class="mech-grid">
        <div>${chk('Intake (picks up objects)', 'intake.on')}${chk('Second intake at the back', 'intake.back')}${field('Capacity', 'intake.capacity', 'min="1" max="6" step="1"', 'objects')}</div>
        <div>${chk('Outtake (scores / releases)', 'outtake')}${chk('Turret (the launcher aims at your goal by itself)', 'turret')}</div>
        <div>${chk('Arm', 'arm.on')}${field('Arm length', 'arm.length', 'min="4" max="30"', 'in')}</div>
        <div>${chk('Lift', 'lift.on')}${field('Max extension', 'lift.maxHeight', 'min="4" max="50"', 'in')}${field('Lift speed', 'lift.speed', 'min="6" max="60"', 'in/s')}</div>
        <div>${chk('Claw (grab / release one object)', 'claw.on')}</div>
        <div>${chk('Custom attachment (deployable pusher)', 'attachment.on')}
          <div class="grid3">${field('W', 'attachment.width', 'min="2" max="30"', 'in')}${field('L', 'attachment.length', 'min="1" max="12"', 'in')}${field('H', 'attachment.height', 'min="1" max="12"', 'in')}</div>
          ${field('Deploy reach', 'attachment.reach', 'min="0" max="18"', 'in')}<label>Colour <input type="color" data-p="attachment.color" value="${cur.attachment.color}"></label></div>
      </div>
      </fieldset>
      <p class="small">The arm and lift set how high the robot can reach. Custom goals placed higher than that need them.</p>
      ${warns.length ? `<div class="warnbox">${warns.map(w => `<div>⚠ ${esc(w)}</div>`).join('')}</div>` : `<div class="okbox">✓ Fits the 18 in FTC starting size${season ? ` · no ${esc(season.name)} limit warnings` : ''}.</div>`}
      <div class="row wrap"><button class="primary" data-x="use">Use this robot</button><button data-x="export">Export JSON</button><button data-x="import">Import JSON</button></div>`;

    // px boxes: px = inches × field px / 144
    const pxIn = k => body.querySelector(`[data-px="${k}"]`), inBox = k => body.querySelector(`[data-p="${k}"]`);
    const showPx = () => { const f = store.get('fieldPx', 0); for (const k of ['width', 'length']) { const b = pxIn(k); if (!b) continue; b.disabled = !f || isDefault; b.value = f ? Math.round(cur[k] * f / 144 * 10) / 10 : ''; } };
    if (pxIn('field')) {
      pxIn('field').disabled = false;
      pxIn('field').onchange = () => { const f = Math.round(+pxIn('field').value); store.set('fieldPx', f > 0 && f <= 10000 ? f : 0); showPx(); };
      for (const k of ['width', 'length']) pxIn(k).onchange = () => {
        const f = store.get('fieldPx', 0), v = +pxIn(k).value; if (!f || !(v > 0)) return showPx();
        const inch = Math.round(v * 144 / f * 10) / 10;
        if (inch < 8 || inch > 30) { toast(`That is ${inch} in. Use 8 to 30 in.`, 'warn'); return showPx(); }
        const b = inBox(k); b.value = inch; b.dispatchEvent(new Event('change'));
      };
      showPx();
    }
    body.querySelectorAll('[data-p]').forEach(inp => {
      inp.addEventListener(inp.type === 'checkbox' || inp.tagName === 'SELECT' || inp.type === 'color' ? 'change' : 'change', () => {
        const path = inp.dataset.p.split('.');
        let o = cur; for (let i = 0; i < path.length - 1; i++) o = o[path[i]];
        const k = path[path.length - 1];
        o[k] = inp.type === 'checkbox' ? inp.checked : inp.type === 'number' ? Number(inp.value) : inp.value;
        cur = normalizeRobot(cur); persist(); render();
      });
    });
    const q = s => body.querySelector(`[data-x="${s}"]`);
    q('list').onchange = () => { cur = JSON.parse(JSON.stringify(list.find(r => r.id === q('list').value))); render(); };
    q('new').onclick = () => { cur = normalizeRobot({ ...DEFAULT_ROBOT, id: 'r' + Date.now().toString(36), name: `My robot ${list.length}` }); list.push(cur); saveRobots(list); render(); };
    q('dup').onclick = () => { cur = normalizeRobot({ ...JSON.parse(JSON.stringify(cur)), id: 'r' + Date.now().toString(36), name: (cur.name.replace(' (default)', '') + ' copy').slice(0, 48) }); list.push(cur); saveRobots(list); render(); toast('Robot duplicated — you can edit this copy.'); };
    q('del').onclick = () => {
      if (isBuiltIn(cur.id) || !confirm(`Delete the robot "${cur.name}"? This cannot be undone.`)) return;
      list = list.filter(r => r.id !== cur.id); saveRobots(list);
      if (activeRobotId() === cur.id) setActiveRobot('default');
      cur = list[0]; render();
    };
    q('use').onclick = () => { persist(); setActiveRobot(cur.id); onApply && onApply(normalizeRobot(cur)); toast(`Now driving: ${cur.name}`, 'ok'); render(); };
    q('export').onclick = () => downloadJSON({ format: 'gforce-sim-robot', version: 1, robot: normalizeRobot(cur) }, `robot-${cur.name}.json`);
    q('import').onclick = () => pickJSON(data => {
      const r = data && data.format === 'gforce-sim-robot' ? data.robot : null;
      if (!r) { toast('That file is not a G-Force simulator robot export.', 'bad'); return; }
      cur = normalizeRobot({ ...r, id: 'r' + Date.now().toString(36) }); list.push(cur); saveRobots(list); render(); toast('Robot imported.', 'ok');
    });
  };
  render();
  return modal('Robot configuration', body, { wide: true });
}

/* ---------------- small JSON file helpers (shared) ---------------- */

export function downloadJSON(obj, name) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name.replace(/[^a-z0-9._-]+/gi, '-').toLowerCase();
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

export function pickJSON(cb) {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'application/json,.json';
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    if (f.size > 2e6) { toast('That file is too big (over 2 MB).', 'bad'); return; }
    try { cb(JSON.parse(await f.text())); } catch { toast('Could not read that file as JSON.', 'bad'); }
  };
  inp.click();
}
