// pad.js — a 3D game controller on the homepage (pad.html, in an iframe), with a line from every button to what it does.
// The models are CC BY 4.0, cut into one block of triangles per button here, so each can press and light up:
//   "Xbox controller" by wilsonR, https://sketchfab.com/3d-models/xbox-controller-a8d4bbaecf004885bfd68fe79b0c2077
//   "Playstation 5 Dualsense" by AHarmlessPotato, https://sketchfab.com/3d-models/playstation-5-dualsense-878c1f882808477ab81c2fe86d5a3936
// The homepage says when to run: postMessage({ run: true }). A real controller moves this one too.
// Settings sends { map: { A: 'Interact', ... } } with the player's own buttons, and gets { gfPadPick: 'A' } when a label is pressed.
import * as THREE from 'three';
import { DEFAULT_PAD } from './storage.js';

const LIME = 0xd4ff1a, HOT = new THREE.Color(0xff6a13),  PI = Math.PI, V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const renderer = new THREE.WebGLRenderer({ antialias: true }); document.body.prepend(renderer.domElement); const dom = renderer.domElement;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.15; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 1, 200); scene.background = new THREE.Color(LIME);
{ // soft studio light for the plastic
  const room = new THREE.Scene(); room.add(new THREE.Mesh(new THREE.SphereGeometry(50, 16, 10), new THREE.MeshBasicMaterial({ color: 0x4c5046, side: THREE.BackSide })));
  for (const [x, y, z, w, h, c] of [[-24, 30, 18, 26, 16, 5], [26, 22, 22, 18, 22, 3], [0, -30, 10, 40, 10, 1.2]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c, c, c) })); p.position.set(x, y, z); p.lookAt(0, 0, 0); room.add(p); }
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(room, 0.04).texture; pm.dispose();
}
const sun = new THREE.DirectionalLight(0xffffff, 1.8); sun.position.set(-7, 13, 18); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 50 }); scene.add(sun, new THREE.HemisphereLight(0xffffff, 0xd9e6a0, 0.7));

/* ---------- the model ---------- */
const pad = new THREE.Group(); scene.add(pad);
const PS = new URLSearchParams(location.search).has('ps'); // pad.html?ps=1 is the PS5 controller
const buf = await fetch(new URL(PS ? '../assets/pads/ps5-aharmlesspotato.bin' : '../assets/pads/xbox-wilsonr.bin', import.meta.url)).then(r => { if (!r.ok) throw new Error('controller model ' + r.status); return r.arrayBuffer(); }).catch(e => { document.querySelector('.wait').textContent = 'The 3D controller did not load. Refresh to try again.'; throw e; });
document.querySelector('.wait').classList.add('off');
const hl = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), geo = {};
for (const b of head) {
  const at = 4 + hl + b.at, q = new Uint16Array(buf, at, b.v * 4), m = new Int8Array(buf, at + b.v * 8, b.v * 4), I = new (b.big ? Uint32Array : Uint16Array)(buf, at + b.v * 12, b.i), P = new Float32Array(b.v * 3), N = new Float32Array(b.v * 3);
  for (let i = 0; i < b.v; i++) for (let k = 0; k < 3; k++) { P[i * 3 + k] = b.lo[k] + q[i * 4 + k] / 65535 * (b.hi[k] - b.lo[k]); N[i * 3 + k] = m[i * 4 + k] / 127; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); geo[b.n] = { g, lo: b.lo, hi: b.hi, mid: V(...b.lo.map((v, k) => (v + b.hi[k]) / 2)) };
}
const COLOR = { shell: [0xf1f1ea, 0.36], back: [0xf1f1ea, 0.5], bridge: [0x121311, 0.2], grips: [0x191a17, 0.6], inside: [0x141512, 0.8], bits: [0x0d0e0c, 0.6], wells: [0x121311, 0.35], cups: [0xd9d9d2, 0.5], left: [0x1b1c1a, 0.75], right: [0x1b1c1a, 0.75], dpad: [0x20221e, 0.45], guide: [0x20221e, 0.4], View: [0x2b2d28, 0.4], Start: [0x2b2d28, 0.4] };
if (PS) { const white = [0xf4f4ef, 0.32], black = [0x1b1c1a, 0.6]; Object.assign(COLOR, { shell: [0xf1f1ea, 0.36], grips: black, dpad: white, A: white, B: white, X: white, Y: white, touch: [0xf4f4ef, 0.32], light: [0x2f6bff, 0.4], View: [0xc9c9c0, 0.4], Start: [0xc9c9c0, 0.4], LB: black, RB: black }); }
const parts = {}; // name: { g: group that moves, m: material, axis: which way it faces, home }
for (const n in geo) {
  const { g, mid, lo, hi } = geo[n], [c, r] = COLOR[n] || [0x161715, 0.36], m = new THREE.MeshStandardMaterial({ color: c, roughness: r, emissive: HOT, emissiveIntensity: 0, side: n === 'shell' || n === 'back' ? THREE.DoubleSide : THREE.FrontSide }), o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true;
  // sticks turn about their base, triggers about their top edge, everything else sits on its middle
  const home = n === 'left' || n === 'right' ? V(mid.x, mid.y + (n === 'left' ? 0.2 : 0.2), lo[2]) : n === 'LT' || n === 'RT' ? V(mid.x, hi[1] - 0.5, hi[2] - 0.2) : mid.clone(), G = new THREE.Group(); G.position.copy(home); o.position.copy(home).negate(); G.add(o); pad.add(G);
  const axis = V(0, 0, 0), a = g.attributes.normal; for (let i = 0; i < a.count; i++) if (a.getZ(i) > 0.55) axis.add(V(a.getX(i), a.getY(i), a.getZ(i))); axis.lengthSq() ? axis.normalize() : axis.set(0, 0, 1);
  let far = 0; const p = g.attributes.position, d = V(0, 0); for (let i = 0; i < p.count; i++) far = Math.max(far, d.set(p.getX(i), p.getY(i), p.getZ(i)).sub(mid).dot(axis)); parts[n] = { g: G, m, cold: new THREE.Color(c), axis, home, mid, far };
}
const flat = (n, tex, size, up = 0.02) => { const q = parts[n], o = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })); o.quaternion.setFromUnitVectors(V(0, 0, 1), q.axis); o.position.copy(q.mid).sub(q.home).addScaledVector(q.axis, q.far + up); q.g.add(o); return o; };
await document.fonts.load('400 40px Anton').catch(() => { });
const ink = (text, color) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = color; g.font = '400 180px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 138); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const sign = n => { // cross, circle, square and triangle
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.strokeStyle = '#2b2d28'; g.lineWidth = 17; g.lineJoin = g.lineCap = 'round'; g.beginPath();
  if (n === 'A') { g.moveTo(70, 70); g.lineTo(186, 186); g.moveTo(186, 70); g.lineTo(70, 186); } else if (n === 'B') g.arc(128, 128, 66, 0, 7); else if (n === 'X') g.rect(70, 70, 116, 116); else { g.moveTo(128, 52); g.lineTo(202, 178); g.lineTo(54, 178); g.closePath(); }
  g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
for (const n of ['A', 'B', 'X', 'Y']) parts[n].letter = flat(n, PS ? sign(n) : ink(n, '#ffffff'), PS ? 0.8 : 0.72);
new THREE.TextureLoader().load(new URL('../assets/gforce-logo.png', import.meta.url).href, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const o = flat('guide', t, 1.16, 0.06), q = parts.guide; o.geometry = new THREE.CircleGeometry(0.58, 48);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.64, 0.5, 48), new THREE.MeshStandardMaterial({ color: 0x161715, roughness: 0.4 })); cap.quaternion.setFromUnitVectors(V(0, 1, 0), q.axis); cap.position.copy(q.mid).sub(q.home).addScaledVector(q.axis, q.far + 0.04 - 0.25); q.g.add(cap); });

/* ---------- what each one does: the simulator's own default buttons ---------- */
const DOES = { interact: 'Interact', back: 'Back', mechanism: 'Use mechanism', camera: 'Change camera', prevMech: 'Previous mechanism', boost: 'Boost', reverse: 'Reverse or brake', accel: 'Accelerate', estop: 'Emergency stop', pause: 'Pause menu' };
const NUM = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, View: 8, Start: 9 }, act = n => DOES[Object.keys(DEFAULT_PAD.buttons).find(k => DEFAULT_PAD.buttons[k] === NUM[n])] || '';
// name, button, side of the picture, height (0 top to 1 bottom), tilt that shows it best, and where the line ends
let mapped = false;
const LABELS = [
  ['left', 'Left stick', 'Drive', 'L', 0.5, [0.2, 0.22]], ['right', 'Right stick', 'Turn', 'R', 0.94, [0.2, -0.2]], ['RT', 'RT', act('RT'), 'R', 0.05, [0.95, -0.15]], ['LT', 'LT', act('LT'), 'L', 0.05, [0.95, 0.15]],
  ['A', 'A', act('A'), 'R', 0.79, [0.2, -0.24]], ['B', 'B', act('B'), 'R', 0.64, [0.2, -0.24]], ['X', 'X', act('X'), 'R', 0.49, [0.2, -0.24]], ['Y', 'Y', act('Y'), 'R', 0.345, [0.2, -0.24]],
  ['LB', 'LB', act('LB'), 'L', 0.24, [0.7, 0.2]], ['RB', 'RB', act('RB'), 'R', 0.2, [0.7, -0.2]], ['dpad', 'D-pad', 'Mechanism controls', 'L', 0.8, [0.2, 0.2]], ['View', 'View', act('View'), 'TL', 0, [0.24, 0.05]], ['Start', 'Menu', act('Start'), 'TR', 0, [0.24, -0.05]]];
if (PS) { const say = { A: '✕', B: '○', X: '□', Y: '△', LB: 'L1', RB: 'R1', LT: 'L2', RT: 'R2', View: 'Create', Start: 'Options' }; for (const l of LABELS) { l[1] = say[l[0]] || l[1]; if (l[0] === 'left') l[4] = 0.8; if (l[0] === 'dpad') l[4] = 0.5; } }
if (PS) { const by = document.querySelector('.by a'); by.textContent = 'AHarmlessPotato'; by.href = 'https://sketchfab.com/3d-models/playstation-5-dualsense-878c1f882808477ab81c2fe86d5a3936'; }
for (const b of document.querySelectorAll('.pick button')) { const on = (b.value === 'ps') === PS; b.setAttribute('aria-pressed', on); b.onclick = () => { if (!on) location.replace(location.pathname + (b.value === 'ps' ? '?ps=1' : '')); }; }
const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), box = document.createElement('div'); svg.setAttribute('aria-hidden', 'true'); box.className = 'tags'; document.body.append(svg, box);
const tags = LABELS.map(([n, key, does, side, y, tilt], i) => {
  const b = document.createElement('button'), line = document.createElementNS(NS, 'path'), dot = document.createElementNS(NS, 'circle'); b.type = 'button'; b.className = 'tag ' + side; if (side.length === 1) b.style.top = `calc(${(y * 100).toFixed(1)}% - ${(y * 46).toFixed(0)}px)`; b.innerHTML = '<b></b><span></span>'; b.firstChild.textContent = key; b.lastChild.textContent = does; box.append(b); svg.append(line, dot); dot.setAttribute('r', 5);
  b.onpointerenter = b.onfocus = () => { if (!mapped) pick(i, 7); }; b.onclick = () => { pick(i, mapped ? 1e9 : 7); if (mapped) parent.postMessage({ gfPadPick: n }, location.origin); }; const q = parts[n], end = n === 'LT' || n === 'RT' ? V(q.mid.x * 1.02, PS ? 5 : 5.5, PS ? -1.6 : -1.3) : n === 'LB' || n === 'RB' ? V(q.mid.x * 1.06, q.mid.y + 0.45, q.mid.z + 0.45) : q.mid.clone().addScaledVector(q.axis, q.far);
  if (q.letter) end.add(V(0.42, -0.02, -0.12)); // beside the letter, not on it
  return { n, b, line, dot, side, tilt, end: end.sub(q.home), q };
});

/* ---------- moving it ---------- */
let on = 0, hold = 2.4, run = true, last = 0, time = 0, tx = 0.3, ty = 0, drag = null, dx = 0, dy = 0, W = 1, H = 1; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, amount = {};
const pick = (i, s) => { if (i !== on) { tags[on].b.classList.remove('on'); tags[on].line.classList.remove('on'); tags[on].dot.classList.remove('on'); } on = i; hold = s; const t = tags[i]; for (const e of [t.b, t.line, t.dot]) e.classList.add('on'); svg.append(t.line, t.dot); };
addEventListener('message', e => { if (e.source !== parent || !e.data || typeof e.data !== 'object') return; if ('run' in e.data) run = !!e.data.run;
  if (e.data.map) { mapped = true; for (const t of tags) if (typeof e.data.map[t.n] === 'string') t.b.lastChild.textContent = e.data.map[t.n]; size(); } });
dom.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY, dx, dy]; dom.setPointerCapture(e.pointerId); });
dom.addEventListener('pointermove', e => { if (drag) { dx = drag[2] + (e.clientX - drag[0]) * 0.008; dy = Math.max(-1.2, Math.min(1.2, drag[3] + (e.clientY - drag[1]) * 0.006)); } });
for (const n of ['pointerup', 'pointercancel']) dom.addEventListener(n, () => { drag = null; });
const move = { // k: how far it is pressed, 0 to 1
  stick: (q, a, b) => { q.g.rotation.set(b * 0.3, a * 0.3, 0); }, LT: (q, k) => { q.g.rotation.x = -0.3 * k; }, LB: (q, k) => { q.g.position.y = q.home.y - 0.13 * k; }, dpad: (q, k, t) => { q.g.rotation.set(-Math.sin(t * 2.4) * 0.09 * k, Math.cos(t * 2.4) * 0.09 * k, 0); }, push: (q, k) => { q.g.position.copy(q.home).addScaledVector(q.axis, -0.16 * k); }
}; move.RT = move.LT; move.RB = move.LB;
const at = V(0, 0);
function draw(dt) {
  time += dt; const live = navigator.getGamepads ? [...navigator.getGamepads()].find(g => g && g.connected) : null, ease = 1 - Math.exp(-dt * 9), slow = 1 - Math.exp(-dt * 4);
  if (!drag) { hold -= dt; if (hold <= 0) pick((on + 1) % tags.length, 2.4); dx *= 1 - Math.min(1, dt * 1.6); dy *= 1 - Math.min(1, dt * 1.6); }
  const v = tags[on].tilt; tx += (v[0] - tx) * slow; ty += (v[1] - ty) * slow; pad.rotation.set(tx + dy + (calm ? 0 : Math.sin(time * 0.9) * 0.02), ty + dx + (calm ? 0 : Math.sin(time * 0.6) * 0.04), 0); pad.position.y = -0.35 + (calm ? 0 : Math.sin(time * 1.3) * 0.06);
  tags.forEach((t, i) => {
    const { n, q } = t, b = NUM[n], axis = n === 'left' ? 0 : n === 'right' ? 2 : -1, a = amount[n] || (amount[n] = { p: 0, g: 0 });
    const sx = live && axis >= 0 ? live.axes[axis] || 0 : 0, sy = live && axis >= 0 ? live.axes[axis + 1] || 0 : 0, real = !live ? 0 : axis >= 0 ? (Math.hypot(sx, sy) > 0.15 ? 1 : 0) : n === 'dpad' ? (live.buttons.slice(12, 16).some(x => x.pressed) ? 1 : 0) : live.buttons[b] ? live.buttons[b].value : 0;
    if (real > 0.3 && !drag) { if (i !== on) pick(i, 3); else hold = 3; }
    const shown = i === on, press = Math.max(real, shown ? (axis >= 0 || n === 'dpad' || calm ? 1 : 0.5 - 0.5 * Math.cos(time * 4.2)) : 0); a.p += (press - a.p) * Math.min(1, ease * 2.2); a.g += ((shown || real > 0.1 ? 1 : 0) - a.g) * ease;
    if (axis >= 0) real ? move.stick(q, sx, sy) : move.stick(q, n === 'right' ? Math.sin(time * 2.4) * a.p : Math.cos(time * 2.6) * a.p, n === 'right' ? 0 : Math.sin(time * 2.6) * a.p); else (move[n] || move.push)(q, a.p, calm ? 0.5 : time);
    q.m.color.copy(q.cold).lerp(HOT, a.g); q.m.emissiveIntensity = a.g * 0.35;
  });
  pad.updateMatrixWorld(true);
  for (const t of tags) { // the line from the label to the button
    at.copy(t.end); t.q.g.localToWorld(at).project(cam); const x = (at.x + 1) / 2 * W, y = (1 - at.y) / 2 * H, [lx, ly] = t.from; t.line.setAttribute('d', `M${lx.toFixed(1)} ${ly.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`); t.dot.setAttribute('cx', x.toFixed(1)); t.dot.setAttribute('cy', y.toFixed(1));
  }
  renderer.render(scene, cam);
}
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (run && W && H && !document.hidden) draw(dt); }
function size() {
  W = innerWidth; H = innerHeight; if (!W || !H) return; renderer.setPixelRatio(Math.min(1.5, devicePixelRatio || 1)); renderer.setSize(W, H, false); cam.aspect = W / H; cam.position.set(0, 0, Math.max(27, 56 / cam.aspect)); cam.updateProjectionMatrix(); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  for (const t of tags) { const r = t.b.getBoundingClientRect(); t.from = t.side === 'L' ? [r.right, r.top + r.height / 2] : t.side === 'R' ? [r.left, r.top + r.height / 2] : [r.left + r.width / 2, r.bottom]; }
}
addEventListener('resize', size); size(); document.fonts.ready.then(size); pick(0, 2.4);
await renderer.compileAsync(scene, cam); if (W && H) draw(0.001); requestAnimationFrame(frame); parent !== window && parent.postMessage({ gfPadReady: 1 }, location.origin);
