// garage.js — the My robot screen of the menu: robots on the left, a 3D view you can turn (and drop a CAD file on)
// in the middle, the setup on the right. Everything is saved in this browser as you change it.
import { level } from './quality.js';
import * as THREE from 'three';
import { Robot } from './robot.js';
import { loadRobots, saveRobots, activeRobotId, setActiveRobot, presetInfo, isBuiltIn, normalizeRobot, openRobotEditor, downloadJSON } from './robot-config.js';
import { importFile, dropFile, cadObject } from './cad.js';
import { store } from './storage.js';
import { loadSettings } from './storage.js';
import { esc, toast } from './ui.js';
import { player, setPlayer } from './global.js';
import { bump } from './awards.js';

const LOGO = new URL('../assets/gforce-logo.png', import.meta.url).href;
const M = { in: [1, 'in', 1], cm: [2.54, 'cm', 1] };
let stopLast = null;

export function garagePane(pane, BACK, { shooter = true } = {}) {
  if (stopLast) stopLast();
  let list = loadRobots(), cur = list.find(r => r.id === activeRobotId()) || list[0], unit = store.get('unit', 'in'), busy = '';
  pane.innerHTML = `${BACK}<div class="gg"><div class="gg-list" data-list></div>
    <div class="gg-view" data-drop><canvas aria-label="3D view of your robot. Drag to turn it."></canvas><div class="gg-cad" data-cad></div></div>
    <form class="gg-set" data-set></form></div><input type="file" accept=".glb,.gltf,.stl,.obj" data-file hidden>`;
  const q = s => pane.querySelector(s), canvas = q('canvas'), file = q('[data-file]');

  /* ---------- 3D ---------- */
  let renderer = null, robot = null, yaw = 0.7, pitch = 0.36, dist = 62, raf = 0, last = performance.now(), drag = false, idle = 9;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 1, 500), low = level(loadSettings()) === 'low';
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !low, alpha: true, powerPreference: 'high-performance' }); } catch { }
  const stop = () => { cancelAnimationFrame(raf); if (renderer) { renderer.dispose(); renderer.forceContextLoss(); renderer = null; } stopLast = null; };
  stopLast = stop;
  if (renderer) {
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1; renderer.shadowMap.enabled = !low;
    renderer.setPixelRatio(Math.min(low ? 1 : 2, devicePixelRatio)); scene.userData.fine = !low;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x222222, 1.1));
    const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(30, 60, 40); key.castShadow = !low; Object.assign(key.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30 }); scene.add(key);
    const rim = new THREE.DirectionalLight(0xd4ff1a, 0.8); rim.position.set(-40, 25, -50); scene.add(rim);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(19, 19, 0.8, 64), new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.7 })); disc.position.y = -0.42; disc.receiveShadow = true; scene.add(disc);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(19, 0.22, 8, 90), new THREE.MeshBasicMaterial({ color: 0xd4ff1a })); ring.rotation.x = Math.PI / 2; scene.add(ring);
    robot = new Robot(scene, { logoUrl: LOGO, shooter, config: cur }); robot.setAlliance(0xe02424); robot.setPose(0, 0, 0);
    const loop = t => {
      if (!renderer || !document.body.contains(canvas)) return stop();
      const dt = Math.min(0.05, (t - last) / 1000); last = t; const w = canvas.clientWidth || 300, h = canvas.clientHeight || 300;
      renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
      if (!drag && (idle += dt) > 1.5) yaw += dt * 0.35;
      if (robot.config.turret) robot.turretYaw = Math.sin(t / 900) * 0.9; robot.aimLift = robot.rig && Math.sin(t / 1500) > 0 ? 26 : 0; robot.intakeOn = Math.sin(t / 1500) < -0.2; robot.syncMesh(dt);
      const H = robot.config.height, d = dist * Math.max(1, 1.05 / cam.aspect); cam.position.set(Math.sin(yaw) * Math.cos(pitch) * d, Math.sin(pitch) * d + H * 0.3, Math.cos(yaw) * Math.cos(pitch) * d); cam.lookAt(0, H * 0.42, 0);
      renderer.render(scene, cam); raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    let px = 0, py = 0;
    canvas.onpointerdown = e => { drag = true; px = e.clientX; py = e.clientY; canvas.setPointerCapture(e.pointerId); };
    canvas.onpointermove = e => { if (!drag) return; yaw -= (e.clientX - px) * 0.01; pitch = Math.max(0.05, Math.min(1.3, pitch + (e.clientY - py) * 0.006)); px = e.clientX; py = e.clientY; idle = 0; };
    canvas.onpointerup = canvas.onpointercancel = () => { drag = false; idle = 0; };
    canvas.addEventListener('wheel', e => { e.preventDefault(); dist = Math.max(36, Math.min(110, dist + e.deltaY * 0.05)); }, { passive: false });
  }

  /* ---------- changes ---------- */
  // the built-in robots cannot change, so the first change makes your own copy
  function mine() {
    if (!isBuiltIn(cur.id)) return;
    let n = 1; while (list.some(r => r.name === `My robot ${n}`)) n++;
    cur = { ...JSON.parse(JSON.stringify(cur)), id: 'r' + Date.now().toString(36), name: `My robot ${n}` }; list.push(cur);
    toast('That robot is built in, so you got your own copy to change.', 'ok', 3600); bump('robots');
  }
  function change(f, redraw = true) { const was = cur.id; mine(); f(cur); cur = normalizeRobot(cur); const i = list.findIndex(r => r.id === cur.id); list[i] = cur; saveRobots(list); setActiveRobot(cur.id); if (robot) robot.applyConfig(cur); if (redraw || was !== cur.id) draw(); else rows(); }
  async function cad(f) {
    if (!f || busy) return; busy = `Opening ${f.name}…`; draw();
    try { const key = 'c' + Date.now().toString(36), got = await importFile(f, key), old = cur.cad; busy = ''; change(r => { r.cad = { key, name: got.name, unit: 'fit', turn: 0, up: 'y' }; }); if (old && !isBuiltIn(cur.id) && !list.some(r => r.cad && r.cad.key === old.key)) dropFile(old.key).catch(() => { }); if (got.tris > 600000) toast(`That model has ${Math.round(got.tris / 1000)} thousand triangles and may be slow. A lighter export helps.`, 'warn', 6000); bump('cad'); }
    catch (e) { busy = ''; draw(); toast(e.message || 'Could not open that file.', 'bad', 7000); }
  }
  // real-size units also set the robot's length and width
  async function setCad(o) { const c = { ...cur.cad, ...o }; let s = null; if (c.unit !== 'fit') try { s = (await cadObject(c, cur.width, cur.length)).userData.size; } catch { } change(r => { r.cad = c; if (s) { [r.width, r.length, r.height] = s.map(v => Math.round(v * 10) / 10); } }); if (s && (s[0] > 30 || s[1] > 30 || s[0] < 8 || s[1] < 8)) toast('With that unit the model is not robot-sized. Try another unit, or Fit to my robot.', 'warn', 5000); }

  /* ---------- drawing ---------- */
  function rows() {
    q('[data-list]').innerHTML = `${list.map(r => `<button type="button" class="gg-r ${r.id === cur.id ? 'on' : ''}" data-r="${esc(r.id)}" style="--c:${esc(r.color)}" aria-pressed="${r.id === cur.id}"><b>${esc(r.name.replace(' (default)', ''))}</b><small>${r.cad ? 'Your CAD model' : esc(presetInfo(r.id)?.type || (r.id === 'default' ? 'Practice robot' : 'Your robot'))}</small></button>`).join('')}<button type="button" class="gg-add" data-add>+ Add a robot</button>`;
    pane.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { cur = list.find(r => r.id === b.dataset.r); setActiveRobot(cur.id); if (robot) robot.applyConfig(cur); draw(); });
    q('[data-add]').onclick = () => { let n = 1; while (list.some(r => r.name === `My robot ${n}`)) n++; cur = normalizeRobot({ ...JSON.parse(JSON.stringify(cur)), id: 'r' + Date.now().toString(36), name: `My robot ${n}`, cad: undefined }); list.push(cur); saveRobots(list); setActiveRobot(cur.id); if (robot) robot.applyConfig(cur); bump('robots'); draw(); q('[name=name]').select(); };
  }
  function draw() {
    rows();
    const c = cur.cad, u = M[unit], len = v => Math.round(v * u[0] * 10) / 10, opt = (v, on, l) => l.map(([k, t]) => `<option value="${k}"${String(k) === String(on) ? ' selected' : ''}>${t}</option>`).join('');
    q('[data-cad]').innerHTML = busy ? `<p>${esc(busy)}</p>` : c ? `<p><b>${esc(c.name)}</b></p><div class="row wrap"><label>Size <select data-c="unit">${opt(0, c.unit, [['fit', 'Fit to my robot'], ['mm', 'File is in mm'], ['cm', 'File is in cm'], ['m', 'File is in metres'], ['in', 'File is in inches']])}</select></label><label>Which way is up <select data-c="up">${opt(0, c.up, [['y', 'Y'], ['z', 'Z']])}</select></label><button type="button" data-turn>Turn 90°</button><button type="button" data-file2>Change file</button><button type="button" data-nocad>Remove the model</button></div>`
      : '<button type="button" class="gg-dropb" data-file2><b>Import your CAD model</b><span>Drop a GLB, STL or OBJ file here, or click to pick one. From STEP or SolidWorks: export it as GLB or STL first.</span></button>';
    const t = player(), set = q('[data-set]'), num = (k, l, a, b, s = 0.5) => `<label>${l}<input type="number" name="${k}" min="${len(a)}" max="${len(b)}" step="${s}" value="${len(cur[k])}"></label>`;
    set.innerHTML = `<h3>Setup</h3>
      <label>Robot name<input name="name" maxlength="40" value="${esc(cur.name)}"></label>
      <label>Team number<input name="team" maxlength="5" inputmode="numeric" placeholder="19013" value="${esc(t.team || '')}"></label>
      <label>Units<select name="unit">${opt(0, unit, [['in', 'Inches'], ['cm', 'Centimetres']])}</select></label>
      <div class="two">${num('width', `Width (${u[1]})`, 8, 18)}${num('length', `Length (${u[1]})`, 8, 18)}</div>
      <label>Launcher<select name="turret">${opt(0, cur.turret ? 1 : 0, [[1, 'Turret: turns to the goal by itself'], [0, 'Fixed: turn the robot to aim']])}</select></label>
      <label>Drivetrain<select name="drivetrain">${opt(0, cur.drivetrain, [['mecanum', 'Mecanum'], ['tank', 'Tank']])}</select></label>
      <label>Top speed <output>${len(cur.maxSpeed)} ${u[1]}/s</output><input type="range" name="maxSpeed" min="30" max="70" step="1" value="${cur.maxSpeed}"></label>
      <label>Acceleration <output>${len(cur.accel)} ${u[1]}/s²</output><input type="range" name="accel" min="80" max="250" step="5" value="${cur.accel}"></label>
      <label>Colour<input type="color" name="color" value="${esc(cur.color)}"></label>
      <div class="row wrap"><button type="button" data-more>All settings…</button><button type="button" data-export>Export</button>${isBuiltIn(cur.id) ? '' : '<button type="button" data-del>Delete</button>'}</div>
      <p class="small">${c ? 'The model changes how the robot looks. Size, speed and mechanisms come from this list. Friends online see the drawn robot, because your file never leaves this browser.' : 'Saved in this browser as you change it.'}</p>`;
    set.onsubmit = e => e.preventDefault();
    set.oninput = e => { const o = e.target.previousElementSibling; if (e.target.type === 'range' && o) o.textContent = `${len(+e.target.value)} ${u[1]}/s${e.target.name === 'accel' ? '²' : ''}`; };
    set.onchange = e => { const n = e.target.name, v = e.target.value;
      if (n === 'unit') { unit = v; store.set('unit', v); return draw(); }
      if (n === 'team') { if (v && !/^\d{1,5}$/.test(v)) return toast('A team number has up to 5 digits.', 'warn'); try { setPlayer(t.name || 'Driver', v); } catch (x) { toast(x.message, 'warn'); } return; }
      change(r => { r[n] = n === 'turret' ? v === '1' : n === 'width' || n === 'length' ? (+v || 17) / u[0] : n === 'maxSpeed' || n === 'accel' ? +v : v; if (n === 'name' && !v.trim()) r.name = 'My robot'; }); };
    const on = (s, f) => { const b = q(s); if (b) b.onclick = f; };
    on('[data-file2]', () => file.click()); on('[data-turn]', () => setCad({ turn: (c.turn + 90) % 360 })); on('[data-nocad]', () => { const k = cur.cad.key; change(r => { delete r.cad; }); if (!list.some(r => r.cad && r.cad.key === k)) dropFile(k).catch(() => { }); });
    pane.querySelectorAll('[data-c]').forEach(s => s.onchange = () => setCad({ [s.dataset.c]: s.value }));
    on('[data-more]', () => { openRobotEditor({ id: cur.id }); addEventListener('sim-robot', () => { list = loadRobots(); cur = list.find(r => r.id === activeRobotId()) || list[0]; if (document.body.contains(canvas)) { if (robot) robot.applyConfig(cur); draw(); } }, { once: true }); });
    on('[data-export]', () => { const r = normalizeRobot(cur); delete r.cad; downloadJSON({ format: 'gforce-sim-robot', version: 1, robot: r }, `robot-${cur.name}.json`); });
    on('[data-del]', () => { if (!confirm(`Delete “${cur.name}”? This cannot be undone.`)) return; const k = cur.cad && cur.cad.key; list = list.filter(r => r.id !== cur.id); saveRobots(list); if (k && !list.some(r => r.cad && r.cad.key === k)) dropFile(k).catch(() => { }); cur = list.find(r => r.id === 'p-gforce') || list[0]; setActiveRobot(cur.id); if (robot) robot.applyConfig(cur); draw(); });
  }
  file.onchange = () => { cad(file.files[0]); file.value = ''; };
  const zone = q('[data-drop]');
  zone.ondragover = e => { e.preventDefault(); zone.classList.add('over'); }; zone.ondragleave = () => zone.classList.remove('over'); zone.ondrop = e => { e.preventDefault(); zone.classList.remove('over'); cad(e.dataTransfer.files[0]); };
  draw();
}
