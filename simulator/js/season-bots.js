// season-bots.js — the robot body for each past season, so a robot fits the game it plays.
//   DECODE: a wedge with a belt ramp and two big flywheels on a turret.
//   INTO THE DEEP: an intake that slides out, and tall slides with a bucket that tips.
//   CENTERSTAGE: a wide sweeper, leaning slides with a pixel box, hooks and a paper drone.
// All drawn by G-FORCE for this simulator. They are not models of any team's robot. BIOBUZZ keeps the body in robot.js.
import * as THREE from 'three';
import { bevelBox, ring, rollerWheel, plateTex } from './robot.js';
import { glide } from './physics.js';

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.2, ...o });
const ease = (v, to, dt, k) => v + (to - v) * Math.min(1, dt * k);
const sheet = (color, opacity = 0.36) => M(color, { transparent: true, opacity, roughness: 0.12, side: THREE.DoubleSide, depthWrite: false });

// a flat plate in the side view: outline and holes are lists of [z, y]
function plate(outline, holes = [], t = 0.35) {
  const s = new THREE.Shape(), draw = (p, l) => { l.forEach(([z, y], i) => (i ? p.lineTo(z, y) : p.moveTo(z, y))); p.closePath(); };
  draw(s, outline);
  for (const h of holes) { const p = new THREE.Path(); draw(p, h); s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); g.translate(0, 0, -t / 2); g.rotateY(-Math.PI / 2); return g;
}
const poly = (z, y, r, n, a = 0) => Array.from({ length: n }, (_, i) => [z + Math.cos(a + i / n * Math.PI * 2) * r, y + Math.sin(a + i / n * Math.PI * 2) * r]);

function start(r, body, o) {
  const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, to = body) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; to.add(m); return m; };
  const group = (x, y, z, rx = 0, to = body) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.x = rx; to.add(g); return g; };
  r.deckY = o.deckY; r.muzzle = r.barrel = r.flywheel = r.turretBase = null; r.turretYaw = 0;
  r.liftCarriage = r.armPivot = r.armTip = r.clawL = r.clawR = r.attachMesh = r.backRoller = r.intakeRoller = null;
  const dark = M(0x17191c, { roughness: 0.55 }), rubber = M(0x101113, { roughness: 0.95 }), white = M(0xe9ecef);
  const rod = (w, x, y, z, mat = dark, rad = 0.38, to = body) => add(new THREE.CylinderGeometry(rad, rad, w, 14), mat, x, y, z, 0, 0, Math.PI / 2, to);
  // a spinning roller with flap wheels, across the robot
  const roller = (w, n, rad, y, z, a, b, to = body) => {
    const g = group(0, y, z, 0, to); rod(w, 0, 0, 0, a, 0.42, g);
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + 1 + i * (w - 2) / (n - 1), mat = i % 2 ? b : a;
      add(new THREE.CylinderGeometry(rad * 0.55, rad * 0.55, 0.8, 12), mat, x, 0, 0, 0, 0, Math.PI / 2, g);
      for (let k = 0; k < 3; k++) add(bevelBox(0.7, rad * 2, 0.3), mat, x, 0, 0, k * Math.PI / 3, 0, 0, g);
    }
    return g;
  };
  return { add, group, rod, roller, dark, rubber, white };
}

// wheels, bumpers with the number, logo, electronics and the user's own arm, claw or attachment
function finish(r, g, body, o, k, logo) {
  const { W, L, R, deckY, accent, metal, acc } = o, { add, dark } = k;
  add(bevelBox(W - 6.6, 0.25, L - 3), dark, 0, deckY - 0.6, 0.4);
  for (const z of [-L / 2 + 1.6, L / 2 - 1.2]) k.rod(W - 1, 0, 2.7, z);
  r.flagMat = new THREE.MeshStandardMaterial({ color: r.allianceColor, emissive: r.allianceColor, emissiveIntensity: 0.2, roughness: 0.5 });
  for (const sx of [-1, 1]) add(bevelBox(0.5, 2, L - 2), r.flagMat, sx * (W / 2 + 0.05), 1.75, 0, 0, 0, sx * 0.16);
  add(bevelBox(W - 1, 2.8, 0.5), r.flagMat, 0, 2.1, L / 2 - 0.1, -0.12);
  const text = (r.label || (r.logoUrl ? '19013' : r.config.name.split(' ')[0])).toUpperCase().slice(0, 12);
  const num = new THREE.MeshBasicMaterial({ map: plateTex(text), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
  add(new THREE.PlaneGeometry(8.4, 2.6), num, 0, 2.15, L / 2 + 0.2, -0.12).castShadow = false;
  for (const sx of [-1, 1]) { const n = add(new THREE.PlaneGeometry(5.6, 1.75), num, sx * (W / 2 + 0.34), 1.8, 0); n.rotation.set(0, sx * Math.PI / 2, sx * 0.16, 'ZYX'); n.castShadow = false; }
  if (r.logoUrl && logo) {
    const tex = new THREE.TextureLoader().load(r.logoUrl); tex.colorSpace = THREE.SRGBColorSpace;
    const [y, z] = logo; add(bevelBox(4.6, 4.6, 0.25), dark, 0, y, z);
    add(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ map: tex, transparent: true }), 0, y, z + 0.16).castShadow = false;
  }
  r.wheels = [];
  const wx = W / 2 - 1.75, wz = L / 2 - Math.max(2.8, R + 0.6), spots = [['L', true, -wx, -wz], ['R', true, wx, -wz], ['L', false, -wx, wz], ['R', false, wx, wz]];
  for (const [side, front, x, z] of spots) { const w = rollerWheel(r.drivetrain === 'mecanum', side, front, R, accent); w.position.set(x, R, z); w.traverse(m => { if (m.isMesh) m.castShadow = true; }); body.add(w); r.wheels.push(w); }
  r.buildDetails(g, body, { W: W - 1.2, L, R, deckY: deckY - 0.5, metal, acc, spots });
  r.buildMechs(body, { W, L, deckY, metal, acc });
  if (r.config.intake.on && r.config.intake.back) r.backRoller = k.roller(W - 5, 5, 1.2, deckY + 0.4, L / 2 + 0.3, acc, k.rubber);
  r.syncMesh();
}

/* ---------- DECODE: balls ride a belt ramp up to two flywheels ---------- */
function decode(r, g, body, o) {
  const { W, L, deckY, acc, accent } = o, k = start(r, body, o), { add, group, rod, dark, rubber, white } = k, ours = r.config.style === 'gforce';
  const purple = M(0x8b3dff), green = M(0x27c45a), side = ours ? white : M(accent), a = -L / 2 + 0.4, b = L / 2 - 0.4;
  const top = z => 4.2 + (z - a) / (b - a) * 5.6, wedge = plate([[a, 2.1], [b, 2.1], [b, top(b)], [a, top(a)]], [[[a + 5.6, 3.1], [b - 1, 3.1], [b - 1, top(b - 1) - 1], [a + 5.6, top(a + 5.6) - 1]]]);
  const glass = plate([[a + 5.4, 3], [b - 0.8, 3], [b - 0.8, top(b - 1) - 0.8], [a + 5.4, top(a + 5.6) - 0.8]], [], 0.14);
  for (const sx of [-1, 1]) {
    add(wedge, side, sx * (W / 2 - 0.35)); add(glass, sheet(ours ? 0x8b3dff : accent, 0.42), sx * (W / 2 - 0.35));
    add(wedge, dark, sx * (W / 2 - 3.1));
    add(bevelBox(0.5, 0.45, Math.hypot(b - a, 5.6)), sx < 0 ? purple : green, sx * (W / 2 - 0.35), (top(a) + top(b)) / 2 + 0.2, 0, -Math.atan2(5.6, b - a)); // coloured top edge
  }
  // the ramp: three belts between two clear walls
  const ramp = group(0, 6.4, -1.4, -0.5);
  add(bevelBox(6, 0.2, 13.4), dark, 0, 0, 0, 0, 0, 0, ramp);
  [purple, acc, green].forEach((m, i) => add(bevelBox(0.8, 0.22, 13.2), m, -1.9 + i * 1.9, 0.16, 0, 0, 0, 0, ramp));
  for (const sx of [-1, 1]) add(bevelBox(0.16, 3.6, 13.2), sheet(0xffffff, 0.2), sx * 3, 1.8, 0, 0, 0, 0, ramp);
  for (const z of [-6.5, 6.5]) rod(6.4, 0, 0, z, acc, 0.55, ramp);
  r.holdAnchor = new THREE.Group(); r.holdAnchor.position.set(0, 0.2, -1); r.holdAnchor.rotation.y = Math.PI / 2; ramp.add(r.holdAnchor);
  if (r.config.intake.on) { r.intakeRoller = k.roller(W - 2, 7, 1.5, 3, -L / 2 + 0.2, green, purple); rod(W - 1, 0, 5.2, -L / 2 + 1.6, side); }
  // turret with two flywheels lying flat, one each side of the ball
  for (const sx of [-1, 1]) add(plate([[-0.2, 5], [5.6, 5], [4.8, 10.4], [0.8, 10.4]], [[[1.2, 6], [4.4, 6], [3.8, 9.4], [1.6, 9.4]]]), side, sx * 4.1);
  const sh = group(0, 10.7, 2.8); r.turretBase = sh;
  add(new THREE.CylinderGeometry(4.6, 4.6, 0.6, 40), dark, 0, 0, 0, 0, 0, 0, sh);
  sh.add(ring(bevelBox(0.42, 0.6, 0.42), acc, 36, (m, t) => { m.position.set(Math.cos(t) * 4.7, 0, Math.sin(t) * 4.7); m.rotation.y = -t; }));
  if (r.config.outtake) {
    const barrel = new THREE.Group(); sh.add(barrel); r.barrel = barrel; r.flywheel = new THREE.Group();
    const gun = group(0, 3.1, 0, 0.62, barrel), wheels = [];
    for (const y of [-2.2, 2.2]) add(bevelBox(5.4, 0.22, 8), y < 0 ? dark : sheet(accent, 0.4), 0, y, -0.6, 0, 0, 0, gun);
    for (const sx of [-1, 1]) {
      for (const y of [-1.7, 1.7]) add(bevelBox(4.4, 0.3, 3), side, sx * 4.3, y, -0.6, 0, 0, 0, gun);
      const w = group(sx * 4.4, 0, -0.6, 0, gun); wheels.push(w);
      add(new THREE.CylinderGeometry(2.3, 2.3, 1.5, 28), sx < 0 ? purple : green, 0, 0, 0, 0, 0, 0, w); add(new THREE.CylinderGeometry(1.5, 1.5, 1.7, 20), rubber, 0, 0, 0, 0, 0, 0, w);
      add(bevelBox(3.6, 1.8, 0.4), white, 0, 0, 0, 0, 0, 0, w);
      add(new THREE.CylinderGeometry(0.75, 0.75, 2.4, 16), dark, sx * 4.4, 3, -0.6, 0, 0, 0, gun);
    }
    add(new THREE.TorusGeometry(2.75, 0.32, 10, 30), acc, 0, 0, -4.7, 0, 0, 0, gun);
    add(bevelBox(1.6, 1, 0.8), dark, 0, 3, -3.4, 0, 0, 0, gun); add(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 14), new THREE.MeshBasicMaterial({ color: 0x7dff9a }), 0, 3, -3.85, Math.PI / 2, 0, 0, gun);
    r.muzzle = group(0, 0, -4.7, 0, gun);
    r.rig = () => { wheels[0].rotation.y = r.flywheel.rotation.x; wheels[1].rotation.y = -r.flywheel.rotation.x; };
  }
  finish(r, g, body, o, k, [6.6, L / 2 - 1.1]);
}

/* ---------- slides: rails that pull out one after the other. Returns the carriage that rides on top ---------- */
function slides(r, k, o, { to, x, z, len, stages, color }) {
  const { add, group, dark } = k, parts = [], mats = [o.metal, color, k.white, o.metal];
  for (let i = 0; i <= stages; i++) {
    const s = group(0, 0, 0, 0, to); parts.push(s);
    for (const sx of [-1, 1]) add(bevelBox(1.15 - i * 0.12, len, 1.3 - i * 0.16), mats[i % 4], sx * (x - i * 0.62), len / 2, z, 0, 0, 0, s);
    if (i) add(bevelBox(2 * (x - i * 0.62), 0.5, 0.6), mats[i % 4], 0, len - 0.4, z, 0, 0, 0, s);
  }
  for (const sx of [-1, 1]) add(new THREE.CylinderGeometry(0.9, 0.9, 0.5, 18), dark, sx * x, 0.9, z + 1, 0, 0, Math.PI / 2, parts[0]);
  const car = group(0, 0, z, 0, to); add(bevelBox(2 * (x - stages * 0.62) - 0.6, 1.4, 0.9), o.acc, 0, 0.7, 0, 0, 0, 0, car);
  r.liftCarriage = car;
  return { car, move(ext, rest) { parts.forEach((s, i) => { s.position.y = ext * i / (stages + 1); }); car.position.y = rest + ext; } };
}
// how far the slides are out: the driver's lift keys, or by themselves when there is a goal in front
function reachOut(r, base, slope, max) {
  let ext = 0, hold = 0, tip = 0, was = 0; const m = { x: 0, v: 0 }; // motors: speed up, run, slow down
  return dt => {
    const want = r.aimLift ? Math.max(0, Math.min(max, (r.aimLift - base) / slope)) : 0;
    if (r.aimLift) { hold = 0.7; was = want; } else hold = Math.max(0, hold - dt);
    ext = dt ? glide(m, Math.max(hold ? was : 0, r.liftExt), dt, 95, 520) : m.x = Math.max(ext, r.liftExt); r.reachOut = ext;
    tip = ease(tip, r.fireT > 0 ? 1 : 0, dt, r.fireT > 0 ? 20 : 6);
    return [ext, tip];
  };
}

/* ---------- INTO THE DEEP: slide out, grab a sample, lift it to the high basket ---------- */
function deep(r, g, body, o) {
  const { W, L, deckY, acc, accent, metal } = o, k = start(r, body, o), { add, group, rod, dark, white } = k, ours = r.config.style === 'gforce';
  const side = ours ? M(0x23262b, { metalness: 0.45 }) : M(accent), a = -L / 2 + 0.4, b = L / 2 - 0.4, blue = M(0x2f8cff), yellow = M(0xffd21a);
  const holes = [-6.2, -3.1, 0, 3.1, 6.2].filter(z => z > a + 1.6 && z < b - 1.6).map(z => poly(z, 4.1, 1.15, 20));
  const side1 = plate([[a, 2.1], [b, 2.1], [b, 6], [b - 1, 6.6], [a + 2.4, 6.6], [a, 4.4]], holes);
  for (const sx of [-1, 1]) {
    add(side1, side, sx * (W / 2 - 0.35)); add(side1, white, sx * (W / 2 - 3.1));
    add(bevelBox(0.55, 0.4, L - 4.2), acc, sx * (W / 2 - 0.35), 6.75, 0.7);
  }
  // tall slides with a bucket
  const base = deckY + 2.6, sl = slides(r, k, o, { to: group(0, deckY - 0.6, 0), x: 6, z: 3.4, len: 12.6, stages: 3, color: ours ? acc : side }), cup = group(0, 0.9, -1, 0, sl.car);
  const wall = sheet(ours ? 0xffd21a : accent, 0.55);
  add(bevelBox(5.4, 0.25, 6), dark, 0, 0, -3, 0, 0, 0, cup); add(bevelBox(5.4, 3, 0.2), wall, 0, 1.4, 0, 0, 0, 0, cup);
  for (const sx of [-1, 1]) add(plate([[-6, 0], [0, 0], [0, 3], [-3.4, 3], [-6, 1]], [], 0.2), wall, sx * 2.7, 0, 0, 0, 0, 0, cup);
  r.holdAnchor = new THREE.Group(); r.holdAnchor.position.set(0, 0.3, -3); cup.add(r.holdAnchor);
  for (const sx of [-1, 1]) { // hooks for the rungs
    const h = group(sx * 7.3, deckY + 1.6, 3.4); add(bevelBox(0.6, 9, 0.9), metal, 0, 4.5, 0, 0, 0, 0, h);
    add(new THREE.TorusGeometry(1.1, 0.28, 8, 18, Math.PI * 1.15), acc, 0, 9.2, -1, 0, Math.PI / 2, 0, h);
  }
  // the intake slides out of the front
  const out = group(0, 0, 0); const reach = { x: 0, v: 0 };
  if (r.config.intake.on) {
    for (const sx of [-1, 1]) { add(bevelBox(0.7, 0.7, 11), metal, sx * 3.1, deckY + 0.5, -2.6); add(bevelBox(0.5, 0.5, 11), blue, sx * 2.4, deckY + 0.5, -2.8, 0, 0, 0, out); }
    const z = -L / 2 + 0.6;
    for (const sx of [-1, 1]) add(plate([[z - 1.8, 1], [z + 1.8, 1], [z + 2.2, deckY + 1.1], [z - 0.4, deckY + 1.1]]), ours ? acc : side, sx * 3.4, 0, 0, 0, 0, 0, out);
    add(bevelBox(6.6, 0.3, 3), dark, 0, deckY + 1.1, z + 0.8, 0, 0, 0, out);
    r.intakeRoller = k.roller(6.4, 4, 1.35, 2.5, z - 0.6, blue, yellow, out);
  }
  const step = reachOut(r, base + 1, 1, 40);
  r.rig = dt => {
    const [ext, tip] = step(dt); sl.move(ext, base - deckY + 0.6); cup.rotation.x = -1.15 * tip;
    out.position.z = -glide(reach, r.intakeOn ? 7 : 0, dt, 40, 320);
  };
  r.liftBaseY = base; r.rig(0);
  finish(r, g, body, o, k, [8.4, L / 2 - 1.2]);
}

/* ---------- CENTERSTAGE: sweep up pixels, slide them up the Backdrop, hang, fly a paper drone ---------- */
function stage(r, g, body, o) {
  const { W, L, deckY, acc, accent, metal } = o, k = start(r, body, o), { add, group, rod, dark, rubber, white } = k, ours = r.config.style === 'gforce';
  const side = M(accent), a = -L / 2 + 0.4, b = L / 2 - 0.4, orange = M(0xff7a1a), purple = M(0x8b3dff);
  const hex = []; for (let z = a + 2.2; z < b - 1.4; z += 2.75) hex.push(poly(z, 4.2, 1.2, 6, Math.PI / 6)); for (let z = a + 6.3; z < b - 1.4; z += 2.75) hex.push(poly(z, 6.7, 1.2, 6, Math.PI / 6));
  const side1 = plate([[a, 2.1], [b, 2.1], [b, 8.2], [a + 5, 8.2], [a, 5.6]], hex);
  for (const sx of [-1, 1]) { add(side1, side, sx * (W / 2 - 0.35)); add(side1, dark, sx * (W / 2 - 3.1)); }
  // sweeper with a round guard
  if (r.config.intake.on) {
    r.intakeRoller = k.roller(W - 2, 6, 1.9, 2.5, -L / 2 + 0.6, orange, rubber);
    const guard = new THREE.CylinderGeometry(2.9, 2.9, W - 1.4, 24, 1, true, 0, Math.PI * 0.62); add(guard, sheet(accent, 0.4), 0, 2.7, -L / 2 + 0.6, 0, 0, Math.PI / 2);
    rod(W - 1, 0, 5.7, -L / 2 + 0.4, white, 0.3);
  }
  add(bevelBox(5.6, 0.2, 9), sheet(accent, 0.4), 0, deckY + 1.6, -1.6, -0.34); // pixel ramp
  // slides that lean forward over the robot, with a box for two pixels
  const lean = 0.44, tilt = group(0, deckY - 0.4, 5.6, -lean), sl = slides(r, k, o, { to: tilt, x: 5, z: 0, len: 11, stages: 2, color: white }), box = group(0, 1.4, -0.6, lean, sl.car), base = deckY + 3.4;
  add(bevelBox(4.6, 0.25, 4.6), dark, 0, 0, -2.4, 0, 0, 0, box); for (const sx of [-1, 1]) add(bevelBox(0.25, 2.2, 4.6), purple, sx * 2.3, 1, -2.4, 0, 0, 0, box);
  add(bevelBox(4.6, 2.2, 0.25), purple, 0, 1, -0.1, 0, 0, 0, box); add(bevelBox(4.4, 0.15, 3.2), sheet(0xffffff, 0.3), 0, 2.1, -1.8, 0, 0, 0, box);
  r.holdAnchor = new THREE.Group(); r.holdAnchor.position.set(0, 0.1, -2.4); box.add(r.holdAnchor);
  for (const sx of [-1, 1]) add(bevelBox(0.5, 8.4, 0.5), metal, sx * 5.9, deckY + 3.4, 4.6, 0.32); // braces
  // hooks for the Rigging
  const hang = group(0, 0, 0); const up = { x: 0, v: 0 };
  for (const sx of [-1, 1]) {
    add(bevelBox(0.9, 7, 1.2), metal, sx * 7.4, 8.4, 1.6); add(bevelBox(0.6, 7.4, 0.8), white, sx * 7.4, 9.4, 1.6, 0, 0, 0, hang);
    add(new THREE.TorusGeometry(1.1, 0.3, 8, 18, Math.PI * 1.15), orange, sx * 7.4, 13.3, 0.6, 0, Math.PI / 2, 0, hang);
  }
  // paper drone on its launcher
  const pad = group(-5.6, 9.6, 6.2, 0.5); add(bevelBox(1.2, 0.3, 6), dark, 0, 0, 0, 0, 0, 0, pad); rod(3.4, 0, -1.6, 1.4, dark, 0.3, pad);
  const fold = new THREE.BufferGeometry(); fold.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.5, -3.4, -2.2, 1.1, 2.4, 0, 0.7, 2.4, 0, 0.5, -3.4, 0, 0.7, 2.4, 2.2, 1.1, 2.4, 0, 0.5, -3.4, 0, 0.7, 2.4, 0, -0.1, 2.4], 3)); fold.computeVertexNormals();
  r.dronePart = add(fold, M(ours ? 0xffffff : accent, { side: THREE.DoubleSide, roughness: 0.7 }), 0, 0.3, 0, 0, 0, 0, pad);
  const step = reachOut(r, base + 1.5, Math.cos(lean), 30);
  r.rig = dt => {
    const [ext, tip] = step(dt); sl.move(ext, 3); box.rotation.x = lean - 0.7 * tip;
    hang.position.y = glide(up, r.liftTarget > 1 ? 3.4 : 0, dt, 9, 50);
  };
  r.liftBaseY = base; r.rig(0);
  finish(r, g, body, o, k, [6, L / 2 - 0.9]);
}

export const SEASON_BODIES = { decode, 'into-the-deep': deep, centerstage: stage };
