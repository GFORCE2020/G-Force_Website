// pad.js — our own 3D game controller on the homepage (pad.html, in an iframe). Modelled in code for this site.
// The homepage says which control to show: postMessage({ gfPad: 0..7 or -1, run: true }). A real controller moves it too.
import * as THREE from 'three';

const LIME = 0xd4ff1a, PI = Math.PI, V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const renderer = new THREE.WebGLRenderer({ antialias: true }); document.body.append(renderer.domElement); const dom = renderer.domElement;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.2; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 1, 200); scene.background = new THREE.Color(LIME);
{ // soft studio light for the plastic
  const room = new THREE.Scene(); room.add(new THREE.Mesh(new THREE.SphereGeometry(50, 16, 10), new THREE.MeshBasicMaterial({ color: 0x4c5046, side: THREE.BackSide })));
  for (const [x, y, z, w, h, c] of [[-24, 30, 18, 26, 16, 5], [26, 22, 22, 18, 22, 3], [0, -30, 10, 40, 10, 1.2]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c, c, c) })); p.position.set(x, y, z); p.lookAt(0, 0, 0); room.add(p); }
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(room, 0.04).texture; pm.dispose();
}
const sun = new THREE.DirectionalLight(0xffffff, 1.8); sun.position.set(-7, 13, 18); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 50 }); scene.add(sun); scene.add(new THREE.HemisphereLight(0xffffff, 0xd9e6a0, 0.9));

const pad = new THREE.Group(); scene.add(pad);
const plastic = (color, roughness = 0.42) => new THREE.MeshStandardMaterial({ color, roughness });
const shell = plastic(0xe9e9e0, 0.42), dark = plastic(0x161715, 0.45), mid = plastic(0x2b2d28, 0.4), rubber = plastic(0x1c1d1b, 0.8), limeM = plastic(LIME, 0.4);
const mesh = (g, m, x = 0, y = 0, z = 0, to = pad) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };

/* the shell: an outline puffed up from a curved spine, so it is round everywhere like a real one */
const half = [[0, 3.05], [2.2, 3.1], [4.2, 3.5], [6.1, 3.15], [7.35, 1.7], [8.15, -0.7], [8.75, -3.3], [8.55, -5.1], [7.35, -5.8], [6.05, -5.0], [4.95, -3.35], [3.6, -2.45], [1.8, -2.25], [0, -2.25]];
const edge = new THREE.CatmullRomCurve3([...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(p => V(...p)), true, 'centripetal').getSpacedPoints(260).slice(0, 260);
const spine = new THREE.CatmullRomCurve3([[-7.35, -4.3], [-6.7, -1.9], [-5.0, 0.35], [-2.4, 0.5], [0, 0.45], [2.4, 0.5], [5.0, 0.35], [6.7, -1.9], [7.35, -4.3]].map(p => V(...p))).getSpacedPoints(500);
function puff(top, scale = 1) {
  const RINGS = 26, pos = [], idx = [], n = edge.length;
  let at = edge.map(p => { let b = 0; spine.forEach((q, i) => { if (q.distanceToSquared(p) < spine[b].distanceToSquared(p)) b = i; }); return b; });
  for (let k = 0; k < 60; k++) at = at.map((v, i) => (at[(i + n - 1) % n] + v * 2 + at[(i + 1) % n]) / 4); // no jumps along the spine, so no gaps
  const mid = at.map(v => spine[Math.round(v)]);
  for (let r = 0; r <= RINGS; r++) { const s = Math.sin(r / RINGS * PI / 2); edge.forEach((p, i) => { const q = mid[i], x = q.x + (p.x - q.x) * s, y = q.y + (p.y - q.y) * s, grip = Math.max(0, -y - 0.6), h = top ? 1.25 : -(1.05 + grip * 0.16); pos.push(x * scale, y * scale, h * Math.pow(1 - Math.pow(s, 3.2), 1 / 2.1) - grip * grip * 0.035); }); }
  for (let r = 0; r < RINGS; r++) for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n, c = a + n, d = b + n; top ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
shell.side = THREE.DoubleSide; const face = mesh(puff(true), shell); face.castShadow = false; mesh(puff(false), dark).material.side = THREE.DoubleSide;
mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge.filter((_, i) => i % 4 === 0).map(p => V(p.x, p.y, -Math.pow(Math.max(0, -p.y - 0.6), 2) * 0.035)), true), 260, 0.07, 6, true), limeM); // the lime seam
mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spine.filter((_, i) => i % 10 === 0).map(p => V(p.x, p.y, 0.94 - Math.pow(Math.max(0, -p.y - 0.6), 2) * 0.035))), 160, 0.3, 14), shell).castShadow = false; // closes the hairline along the middle
const ray = new THREE.Raycaster(); pad.updateMatrixWorld(true);
const top = (x, y) => { ray.set(V(x, y, 20), V(0, 0, -1)); const h = ray.intersectObject(face)[0]; return h ? h.point.z : 0; };

function label(text, w, h, ink = '#d4ff1a', px = 150) {
  const c = document.createElement('canvas'); c.width = 256 * Math.max(1, w / h); c.height = 256; const g = c.getContext('2d'); g.fillStyle = ink; g.font = `400 ${px}px Anton, Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, 138);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }));
}
const controls = {}; // name: { move(k), glow: [materials] }
const own = (m, light = LIME) => { const c = m.clone(); c.emissive = new THREE.Color(light); c.emissiveIntensity = 0; return c; };
const dome = (r, h, m, x, y, z, to) => { const pts = [[0, h], [r * 0.6, h * 0.98], [r * 0.88, h * 0.86], [r, h * 0.62], [r, -0.3]].map(p => new THREE.Vector2(...p)); const o = mesh(new THREE.LatheGeometry(pts, 40), m, x, y, z, to); o.rotation.x = PI / 2; return o; };

/* sticks */
for (const [name, x, y] of [['left', -4.75, 1.25], ['right', 2.55, -0.95]]) {
  const z = Math.max(...[0, 1, 2, 3, 4, 5, 6, 7].map(i => top(x + Math.cos(i * PI / 4) * 1.1, y + Math.sin(i * PI / 4) * 1.1))); mesh(new THREE.TorusGeometry(1.12, 0.13, 14, 48), mid, x, y, z + 0.02); mesh(new THREE.CylinderGeometry(1.16, 1.2, 0.6, 44), dark, x, y, z - 0.28).rotation.x = PI / 2;
  const g = new THREE.Group(); g.position.set(x, y, z - 0.25); pad.add(g); const cap = own(rubber), ring = own(mid);
  mesh(new THREE.SphereGeometry(0.72, 30, 14, 0, PI * 2, 0, PI / 2), dark, 0, 0, 0.05, g).rotation.x = PI / 2; mesh(new THREE.CylinderGeometry(0.34, 0.42, 1.0, 24), dark, 0, 0, 0.75, g).rotation.x = PI / 2;
  mesh(new THREE.LatheGeometry([[0, 0.1], [0.55, 0.12], [0.68, 0.24], [0.8, 0.22], [0.84, 0.08], [0.78, -0.08], [0.3, -0.14]].map(p => new THREE.Vector2(...p)), 44), cap, 0, 0, 1.3, g).rotation.x = PI / 2;
  mesh(new THREE.TorusGeometry(0.72, 0.035, 8, 48), ring, 0, 0, 1.55, g);
  controls[name] = { glow: [cap, ring], move: (k, t) => { g.rotation.x = -Math.sin(t * 3) * 0.32 * k; g.rotation.y = Math.cos(t * 3) * 0.32 * k; }, stick: (a, b) => { g.rotation.y = a * 0.34; g.rotation.x = b * 0.34; } };
}
/* A B X Y */
for (const [n, x, y] of [['A', 0, -1], ['B', 1, 0], ['X', -1, 0], ['Y', 0, 1]]) {
  const X = 4.75 + x * 0.86, Y = 1.25 + y * 0.86, z = top(X, Y), m = own(dark), g = new THREE.Group(); g.position.set(X, Y, z); pad.add(g);
  mesh(new THREE.TorusGeometry(0.44, 0.05, 10, 36), mid, X, Y, z + 0.01); dome(0.4, 0.34, m, 0, 0, 0, g); const t = label(n, 0.56, 0.56, '#d4ff1a', 180); t.position.z = 0.36; g.add(t);
  controls[n] = { glow: [m], letter: t, move: k => { g.position.z = z - 0.17 * k; } };
}
/* D-pad */
{ const x = -2.55, y = -0.95, z = top(x, y), g = new THREE.Group(); g.position.set(x, y, z); pad.add(g); mesh(new THREE.CylinderGeometry(1.0, 1.06, 0.16, 44), mid, x, y, z + 0.02).rotation.x = PI / 2;
  const s = new THREE.Shape(), a = 0.29, b = 0.84; [[-a, b], [a, b], [a, a], [b, a], [b, -a], [a, -a], [a, -b], [-a, -b], [-a, -a], [-b, -a], [-b, a], [-a, a]].forEach(([u, v], i) => i ? s.lineTo(u, v) : s.moveTo(u, v));
  mesh(new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 4 }), dark, 0, 0, 0.1, g); }
/* middle: our logo, View and Menu */
new THREE.TextureLoader().load(new URL('../assets/gforce-logo.png', import.meta.url).href, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const o = new THREE.Mesh(new THREE.CircleGeometry(0.7, 48), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); o.position.set(0, 1.75, top(0, 1.75) + 0.13); pad.add(o); });
mesh(new THREE.CylinderGeometry(0.76, 0.82, 0.2, 48), mid, 0, 1.75, top(0, 1.75) + 0.02).rotation.x = PI / 2;
for (const [n, x] of [['View', -1.45], ['Start', 1.45]]) { const z = top(x, 0.95), m = own(mid), g = new THREE.Group(); g.position.set(x, 0.95, z); pad.add(g); const o = mesh(new THREE.CapsuleGeometry(0.17, 0.32, 8, 18), m, 0, 0, 0.02, g); o.rotation.z = PI / 2; controls[n] = { glow: [m], move: k => { g.position.z = z - 0.1 * k; } }; }
/* bumpers and triggers */
for (const s of [-1, 1]) {
  const bar = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => V(x * s, y, z))), 40, r, 18), caps = (g, pts, r, m) => pts.forEach(([x, y, z]) => mesh(new THREE.SphereGeometry(r, 18, 14), m, x * s, y, z, g));
  const bp = [[2.75, 3.2, 0.12], [4.3, 3.52, 0.12], [5.9, 3.2, 0.1], [6.85, 2.4, 0.02]], bm = own(mid, 0xffffff), bg = new THREE.Group(); pad.add(bg); mesh(bar(bp, 0.42), bm, 0, 0, 0, bg); caps(bg, [bp[0], bp[3]], 0.42, bm);
  const bl = label(s > 0 ? 'RB' : 'LB', 1.1, 0.7, '#d4ff1a', 190); bl.position.set(4.4 * s, 3.97, 0.14); bl.rotation.x = -PI / 2; bg.add(bl);
  controls[s > 0 ? 'RB' : 'LB'] = { glow: [bm], letter: bl, move: k => { bg.position.y = -0.16 * k; } };
  const tg = new THREE.Group(); tg.position.set(4.7 * s, 2.7, -0.75); pad.add(tg); const tm = own(dark, 0xffffff), sh = new THREE.Shape(); sh.moveTo(-0.95, 0); sh.lineTo(0.95, 0); sh.quadraticCurveTo(1.15, 0.9, 0.75, 1.55); sh.quadraticCurveTo(0, 1.95, -0.75, 1.55); sh.quadraticCurveTo(-1.15, 0.9, -0.95, 0);
  const o = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.55, bevelSize: 0.16, bevelThickness: 0.2, bevelSegments: 6, curveSegments: 18 }), tm, 0, 0, -0.75, tg); o.rotation.x = -0.18;
  const tl = label(s > 0 ? 'RT' : 'LT', 1.1, 0.7, '#d4ff1a', 190); tl.position.set(0, 1.22, 0.24); tl.rotation.x = -0.18; tg.add(tl);
  controls[s > 0 ? 'RT' : 'LT'] = { glow: [tm], letter: tl, move: k => { tg.rotation.x = -0.42 * k; } };
}

/* the eight cards under the picture, in order */
const CARDS = [['left'], ['right'], ['RT', 'LT'], ['A'], ['X'], ['RB'], ['Y'], ['Start']], PADMAP = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Start'];
const VIEW = [[0.34, 0.24], [0.34, -0.2], [0.95, 0], [0.3, -0.28], [0.3, -0.28], [0.85, -0.25], [0.3, -0.28], [0.3, -0.1]]; // the tilt that shows each one best
let card = -1, run = true, last = 0, time = 0, tx = 0, ty = 0, drag = null, dx = 0, dy = 0; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, amount = {};
addEventListener('message', e => { if (e.source !== parent || !e.data || typeof e.data !== 'object') return; if (Number.isInteger(e.data.gfPad)) card = e.data.gfPad; if ('run' in e.data) { run = !!e.data.run; } });
dom.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY, dx, dy]; dom.setPointerCapture(e.pointerId); });
dom.addEventListener('pointermove', e => { if (drag) { dx = drag[2] + (e.clientX - drag[0]) * 0.008; dy = Math.max(-1.2, Math.min(1.2, drag[3] + (e.clientY - drag[1]) * 0.006)); } });
for (const n of ['pointerup', 'pointercancel']) dom.addEventListener(n, () => { drag = null; });
function draw(dt) {
  time += dt; const live = navigator.getGamepads ? [...navigator.getGamepads()].find(g => g && g.connected) : null, ease = 1 - Math.exp(-dt * 9), on = CARDS[card] || [];
  const v = VIEW[card] || [0.34, 0], slow = 1 - Math.exp(-dt * 4); if (!drag) { dx *= 1 - Math.min(1, dt * 1.6); dy *= 1 - Math.min(1, dt * 1.6); }
  tx += (v[0] - tx) * slow; ty += (v[1] - ty) * slow; pad.rotation.set(tx + dy + (calm ? 0 : Math.sin(time * 0.9) * 0.03), ty + dx + (calm ? 0 : Math.sin(time * 0.6) * 0.07), 0); pad.position.y = 0.55 + (calm ? 0 : Math.sin(time * 1.3) * 0.09);
  let hit = -1;
  for (const n in controls) {
    const c = controls[n], i = PADMAP.indexOf(n), real = live && i >= 0 && live.buttons[i] ? live.buttons[i].value : 0, shown = on.includes(n), stick = !!c.stick;
    const press = Math.max(real, shown ? (stick || calm ? 1 : 0.5 - 0.5 * Math.cos(time * 4.2)) : 0), a = amount[n] || (amount[n] = { p: 0, g: 0 }); a.p += (press - a.p) * Math.min(1, ease * 2.2); a.g += ((shown || real > 0.1 ? 1 : 0) - a.g) * ease;
    c.move(a.p, calm ? 0.5 : time); if (stick && live) { const o = n === 'left' ? 0 : 2, x = live.axes[o] || 0, y = live.axes[o + 1] || 0; if (Math.hypot(x, y) > 0.12) { c.stick(x, y); a.g = 1; hit = o ? 1 : 0; } }
    if (real > 0.3) { const k = CARDS.findIndex(q => q.includes(n)); if (k >= 0) hit = k; }
    c.glow.forEach(m => { m.emissiveIntensity = a.g * 0.95; }); if (c.letter) c.letter.material.color.setScalar(1 - a.g * 0.96);
  }
  if (hit >= 0 && hit !== card && parent !== window) parent.postMessage({ gfPadHit: hit }, location.origin);
  renderer.render(scene, cam);
}
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (run && !document.hidden) draw(dt); }
function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(1.5, devicePixelRatio || 1)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.position.set(0, 0, Math.max(24, 38 / cam.aspect)); cam.updateProjectionMatrix(); }
addEventListener('resize', size); size();
await renderer.compileAsync(scene, cam); draw(0.001); requestAnimationFrame(frame); parent !== window && parent.postMessage({ gfPadReady: 1 }, location.origin);
