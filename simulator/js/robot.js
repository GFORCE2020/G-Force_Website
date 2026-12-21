// robot.js — a configurable FTC-style practice robot (mecanum or tank) with optional
// mechanisms: intake, outtake, arm, lift, claw and a custom attachment.
// The default is a generic 17.5 in practice robot. It is NOT a model of Orbitron or Cheetah.
import * as THREE from 'three';
import { spotTexture } from './venue.js';
import { boxPoly } from './physics.js';
import { DEFAULT_ROBOT, normalizeRobot } from './robot-config.js';

// a box with small bevelled edges, so edges catch the light like machined parts (shared per size)
const boxes = new Map();
function bevelBox(w, h, d) {
  const key = [w, h, d].map(v => v.toFixed(2)).join();
  if (!boxes.has(key)) {
    const b = Math.min(0.16, Math.min(w, h, d) * 0.22), x = w / 2 - b, y = h / 2 - b, s = new THREE.Shape();
    s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, steps: 1 });
    g.translate(0, 0, -d / 2 + b); boxes.set(key, g);
  }
  return boxes.get(key);
}
// a soft dark patch under the robot, so it sits on the tiles
let blobTex = null;
function blob() {
  if (blobTex) return blobTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 20, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(0.6, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return (blobTex = new THREE.CanvasTexture(c));
}

const WHEEL_W = 1.8;
const TURN_ACCEL = 14;       // rad/s^2

// n copies round a wheel, drawn together in one call
function ring(geo, mat, n, place) {
  const m = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) { place(o, (i / n) * Math.PI * 2); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
  return m;
}

function rollerWheel(mecanum, side, front, R, accent) {
  const g = new THREE.Group();
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(R * 0.55, R * 0.55, WHEEL_W, 16),
    new THREE.MeshStandardMaterial({ color: 0x8a8f96, metalness: 0.7, roughness: 0.35 }));
  hub.rotation.z = Math.PI / 2;
  g.add(hub);
  if (mecanum) {
    const rollerMat = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.8 });
    const rr = Math.max(0.3, R * 0.2);
    const rollerGeo = new THREE.CylinderGeometry(rr, rr, WHEEL_W * 1.15, 8);
    // roller angle: X pattern seen from above (front-left & back-right share direction)
    const sign = (side === 'L') === front ? 1 : -1;
    g.add(ring(rollerGeo, rollerMat, 9, (o, a) => {
      o.position.set(0, Math.cos(a) * (R - rr), Math.sin(a) * (R - rr));
      o.rotation.set(a, 0, Math.PI / 2 + sign * Math.PI / 4);
    }));
  } else {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(R, R, WHEEL_W, 24),
      new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.9 }));
    tire.rotation.z = Math.PI / 2;
    g.add(tire);
    const blockMat = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.9 });
    g.add(ring(bevelBox(WHEEL_W * 1.02, 0.35, 0.5), blockMat, 12, (o, a) => { o.position.set(0, Math.cos(a) * R, Math.sin(a) * R); o.rotation.x = a; }));
  }
  // accent marker so wheel spin is easy to see
  const mark = new THREE.Mesh(bevelBox(WHEEL_W * 1.05, 0.5, 0.5),
    new THREE.MeshStandardMaterial({ color: accent, emissive: 0x2a3300 }));
  mark.position.y = R * 0.55;
  g.add(mark);
  return g;
}

let spotTex = null;
const spot = () => spotTex || (spotTex = spotTexture());

export class Robot {
  constructor(scene, { logoUrl, shooter = false, drivetrain, allianceColor = 0xd4ff1a, config } = {}) {
    this.scene = scene;
    this.x = 0; this.z = 0; this.h = 0;       // h = heading (rad). forward = (-sin h, -cos h)
    this.vx = 0; this.vz = 0; this.w = 0;
    this.cmd = { fwd: 0, strafe: 0, turn: 0, boost: false, brake: false };
    this.mech = { lift: 0, arm: 0 };          // -1..1 mechanism commands (held)
    this.speedScale = 1;
    this.held = [];
    this.lift = 0;          // whole-robot lift (season hanging/ascent animations)
    this.liftTarget = 0;
    this.groundY = 0;       // height of a custom ramp/platform under the robot
    this.liftExt = 0;       // lift mechanism extension (in)
    this.armAngle = 0;      // arm angle (rad, 0 = level/forward, up to ~1.7)
    this.clawClosed = false;
    this.attachmentOut = false;
    this.contacts = [];
    this.wheelAngles = [0, 0, 0, 0];
    this.logoUrl = logoUrl;
    this.shooter = shooter;  // draw a launcher (seasons where the outtake launches pieces)
    this.fireT = 0;
    this.allianceColor = allianceColor;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.applyConfig(config || { ...DEFAULT_ROBOT, drivetrain: drivetrain || DEFAULT_ROBOT.drivetrain }, { rebuild: false });
    this.build();
  }

  applyConfig(cfg, { rebuild = true } = {}) {
    const c = normalizeRobot(cfg);
    this.config = c;
    this.width = c.width; this.length = c.length; this.height = c.height;
    this.size = c.length;                       // used for "front of robot" reach checks
    this.wheelR = c.wheelDiameter / 2;
    this.drivetrain = c.drivetrain;
    this.baseSpeed = c.maxSpeed;
    this.baseTurn = c.turnSpeed * Math.PI / 180;
    this.accel = c.accel;
    this.mass = c.weight;
    this.liftExt = Math.min(this.liftExt, c.lift.on ? c.lift.maxHeight : 0);
    if (!c.arm.on) this.armAngle = 0;
    if (!c.attachment.on) this.attachmentOut = false;
    if (rebuild) {
      const held = this.held.slice();
      this.build();
      held.forEach(p => this.holdAnchor.add(p.mesh));
    }
  }

  has(m) {
    const c = this.config;
    if (m === 'intake') return c.intake.on;
    if (m === 'outtake') return c.outtake;
    return !!(c[m] && c[m].on);
  }

  // Mechanisms the robot actually has (used for controller mechanism selection).
  mechanisms() {
    return ['outtake', 'intake', 'arm', 'lift', 'claw', 'attachment'].filter(m => this.has(m));
  }

  build() {
    const g = this.group;
    while (g.children.length) g.remove(g.children[0]);
    const c = this.config, W = this.width, L = this.length, R = this.wheelR;
    const accent = parseInt((c.color || '#d4ff1a').slice(1), 16);
    const body = new THREE.Group();
    this.body = body;
    g.add(body);
    const metal = new THREE.MeshStandardMaterial({ color: 0x565b64, metalness: 0.8, roughness: 0.36 });
    const plate = new THREE.MeshStandardMaterial({ color: 0x24272c, metalness: 0.35, roughness: 0.45 });
    const acc = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.36, metalness: 0.1 });
    const deckY = Math.max(3.4, R * 2 + 0.6);
    // side rails and cross members
    for (const sx of [-1, 1]) {
      const rail = new THREE.Mesh(bevelBox(1.2, 3.2, L - 1), metal);
      rail.position.set(sx * (W / 2 - 3.2), deckY - 1.7, 0);
      rail.castShadow = true; body.add(rail);
    }
    for (const sz of [-1, 1]) {
      const cm = new THREE.Mesh(bevelBox(W - 1, 2.2, 1.2), metal);
      cm.position.set(0, deckY - 1.9, sz * (L / 2 - 1.2));
      cm.castShadow = true; body.add(cm);
    }
    const deck = new THREE.Mesh(bevelBox(Math.max(4, W - 6.6), 0.25, L - 2), plate);
    deck.position.set(0, deckY, 0); deck.castShadow = true; deck.receiveShadow = true; body.add(deck);
    this.deckY = deckY;
    // towers up to the configured robot height
    const towerH = Math.max(2, c.height - deckY - 1);
    for (const sx of [-1, 1]) {
      const t = new THREE.Mesh(bevelBox(1, towerH, 1), metal);
      t.position.set(sx * Math.min(5.5, W / 2 - 3), deckY + towerH / 2, L * 0.2); t.castShadow = true; body.add(t);
    }
    const bar = new THREE.Mesh(bevelBox(Math.min(12, W - 5), 1, 1), acc);
    bar.position.set(0, deckY + towerH, L * 0.2); bar.castShadow = true; body.add(bar);
    // top plate with the real team logo (kept square so it is never distorted)
    const ls = Math.min(8, W - 8, L - 8);
    if (ls > 3) {
      const top = new THREE.Mesh(bevelBox(ls + 1, 0.2, ls + 1), plate);
      top.position.set(0, deckY + 0.3, L * 0.14); body.add(top);
      if (this.logoUrl) {
        const tex = new THREE.TextureLoader().load(this.logoUrl);
        tex.colorSpace = THREE.SRGBColorSpace;
        const logo = new THREE.Mesh(new THREE.PlaneGeometry(ls, ls), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
        logo.rotation.x = -Math.PI / 2;
        logo.position.set(0, deckY + 0.45, L * 0.14);
        body.add(logo);
      }
    }
    // intake at the front (front = local -z)
    this.intakeRoller = null;
    if (c.intake.on) {
      const intake = new THREE.Mesh(bevelBox(W - 4, 2.4, 2.2), plate);
      intake.position.set(0, 2.2, -L / 2 + 0.6); body.add(intake);
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, W - 5, 12), acc);
      roller.rotation.z = Math.PI / 2; roller.position.set(0, 1.4, -L / 2 - 0.4);
      this.intakeRoller = roller; body.add(roller);
      if (c.intake.back) { // the same intake again at the back (+z)
        const back = intake.clone(); back.position.z = L / 2 - 0.6; body.add(back);
        const r2 = roller.clone(); r2.position.z = L / 2 + 0.4; this.backRoller = r2; body.add(r2);
      } else this.backRoller = null;
    } else this.backRoller = null;
    // front arrow so heading is obvious from the top view
    const arrowShape = new THREE.Shape();
    arrowShape.moveTo(0, -3); arrowShape.lineTo(2.4, 1); arrowShape.lineTo(-2.4, 1); arrowShape.closePath();
    const arrow = new THREE.Mesh(new THREE.ShapeGeometry(arrowShape), new THREE.MeshBasicMaterial({ color: accent }));
    arrow.rotation.x = -Math.PI / 2; arrow.position.set(0, deckY + 0.5, -L / 2 + 4.5); body.add(arrow);
    // alliance flags
    this.flagMat = new THREE.MeshStandardMaterial({ color: this.allianceColor, emissive: this.allianceColor, emissiveIntensity: 0.25 });
    for (const sx of [-1, 1]) {
      const f = new THREE.Mesh(bevelBox(0.3, 2.2, Math.max(2, Math.min(6, L - 6))), this.flagMat);
      f.position.set(sx * (W / 2 - 2.4), deckY + 0.9, 0); body.add(f);
    }
    // wheels
    this.wheels = [];
    const mec = this.drivetrain === 'mecanum';
    const wx = W / 2 - 1.4, wz = L / 2 - Math.max(2.8, R + 0.6);
    const spots = [['L', true, -wx, -wz], ['R', true, wx, -wz], ['L', false, -wx, wz], ['R', false, wx, wz]];
    for (const [side, front, x, z] of spots) {
      const w = rollerWheel(mec, side, front, R, accent);
      w.position.set(x, R, z);
      w.traverse(o => { if (o.isMesh) o.castShadow = true; });
      body.add(w); this.wheels.push(w);
    }

    // ----- mechanisms -----
    // lift: two rails with a carriage that rises
    this.liftCarriage = null;
    if (c.lift.on) {
      const lh = Math.max(6, c.height - deckY);
      for (const sx of [-1, 1]) {
        const r = new THREE.Mesh(bevelBox(0.8, lh, 0.8), metal);
        r.position.set(sx * Math.min(4.5, W / 2 - 3), deckY + lh / 2, -L / 2 + 3.5); body.add(r);
      }
      const car = new THREE.Group();
      car.add(new THREE.Mesh(bevelBox(Math.min(10, W - 5), 1.2, 3), acc));
      car.position.set(0, deckY + 1, -L / 2 + 3.5);
      body.add(car); this.liftCarriage = car; this.liftBaseY = deckY + 1;
    }
    // arm: pivots at the front of the robot (on the lift carriage if there is one)
    this.armPivot = null; this.armTip = null; this.clawL = this.clawR = null;
    if (c.arm.on) {
      const pivot = new THREE.Group();
      const len = c.arm.length;
      const beam = new THREE.Mesh(bevelBox(1.2, 1.2, len), metal);
      beam.position.z = -len / 2; beam.castShadow = true; pivot.add(beam);
      const tip = new THREE.Group(); tip.position.z = -len; pivot.add(tip);
      this.armTip = tip;
      if (this.liftCarriage) { pivot.position.set(0, 0.6, -1.5); this.liftCarriage.add(pivot); }
      else { pivot.position.set(0, deckY + 2, -L / 2 + 3); body.add(pivot); }
      this.armPivot = pivot;
    }
    // claw: two fingers at the arm tip (or at the front of the robot)
    if (c.claw.on) {
      let holder = this.armTip;
      if (!holder) { holder = new THREE.Group(); holder.position.set(0, deckY + 1, -L / 2 - 0.5); body.add(holder); }
      const fingerGeo = bevelBox(0.6, 2.5, 3.2);
      this.clawL = new THREE.Mesh(fingerGeo, acc); this.clawR = new THREE.Mesh(fingerGeo, acc);
      this.clawL.position.set(-2.4, 0, -1.4); this.clawR.position.set(2.4, 0, -1.4);
      holder.add(this.clawL, this.clawR);
    }
    // custom attachment: a box that can be deployed forward (pusher / bar)
    this.attachMesh = null;
    if (c.attachment.on) {
      const a = c.attachment;
      const m = new THREE.Mesh(bevelBox(a.width, a.height, a.length),
        new THREE.MeshStandardMaterial({ color: parseInt(a.color.slice(1), 16), roughness: 0.5 }));
      m.castShadow = true;
      m.position.set(0, a.height / 2 + 0.5, -L / 2 + a.length / 2);
      body.add(m); this.attachMesh = m;
    }
    // launcher: lime flywheel and a raised barrel on top of the towers
    this.muzzle = this.barrel = this.flywheel = this.turretBase = null; this.turretYaw = 0;
    if (this.shooter && c.outtake) {
      const sh = new THREE.Group();
      sh.position.set(0, Math.max(deckY + 8, deckY + towerH - 1), L * 0.2 - 2); body.add(sh); this.turretBase = sh;
      const fly = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 1.6, 14), acc);
      fly.rotation.z = Math.PI / 2; fly.position.set(0, -0.6, 2.4); sh.add(fly); this.flywheel = fly;
      for (const sx of [-1, 1]) { const s = new THREE.Mesh(bevelBox(0.5, 4.5, 6), metal); s.position.set(sx * 3.3, 0, 0.8); sh.add(s); }
      const barrel = new THREE.Group(); barrel.rotation.x = 0.7; sh.add(barrel);
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 6, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0x3c4046, metalness: 0.5, roughness: 0.4, side: THREE.DoubleSide }));
      tube.rotation.x = Math.PI / 2; tube.position.z = -2.5; barrel.add(tube);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.4, 8, 22), acc); rim.position.z = -5.5; barrel.add(rim);
      this.muzzle = new THREE.Group(); this.muzzle.position.z = -5.5; barrel.add(this.muzzle);
      this.barrel = barrel;
      sh.traverse(o => { if (o.isMesh) o.castShadow = true; });
    }
    this.buildDetails(g, body, { W, L, R, deckY, metal, acc, spots });
    this.buildStyle(body, { W, L, deckY, towerH, metal, plate, acc });
    // held-piece anchor
    this.holdAnchor = new THREE.Group();
    this.holdAnchor.position.set(0, deckY + 2.7, -1);
    body.add(this.holdAnchor);
    this.syncMesh();
  }

  // Small parts every FTC robot has: a motor at each wheel, a battery, a hub with a status light,
  // wires and bolts. Looks only, and hidden on Low graphics.
  buildDetails(g, body, { W, L, R, deckY, metal, acc, spots }) {
    const fine = new THREE.Group(); fine.userData.fine = true; fine.visible = this.scene.userData.fine !== false; body.add(fine);
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; fine.add(m); return m; };
    const under = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.35, L * 1.35), new THREE.MeshBasicMaterial({ map: blob(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
    under.rotation.x = -Math.PI / 2; under.position.y = 0.06; fine.add(under);
    // alliance-coloured light under the robot
    this.underMat = new THREE.MeshBasicMaterial({ map: spot(), color: this.allianceColor, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    const lit = new THREE.Mesh(new THREE.PlaneGeometry(W * 2.1, L * 2), this.underMat); lit.rotation.x = -Math.PI / 2; lit.position.y = 0.09; fine.add(lit);
    if (L < 10 || W < 11) return;
    const dark = new THREE.MeshStandardMaterial({ color: 0x1d1f23, roughness: 0.5, metalness: 0.2 });
    const motor = new THREE.CylinderGeometry(0.75, 0.75, 3, 14), cap = new THREE.CylinderGeometry(0.55, 0.55, 0.7, 12);
    for (const [, , x, z] of spots) {
      const s = Math.sign(x);
      add(motor, metal, x - s * 3.6, R, z).rotation.z = Math.PI / 2; add(cap, dark, x - s * 5.4, R, z).rotation.z = Math.PI / 2;
    }
    const bz = L / 2 - 3.6;
    add(bevelBox(2.2, 1.9, 4.4), dark, -2.6, deckY + 1.1, bz); add(bevelBox(2.3, 0.5, 4.5), acc, -2.6, deckY + 1.5, bz); // battery
    add(bevelBox(3.4, 1.1, 4.2), new THREE.MeshStandardMaterial({ color: 0x3a3e45, roughness: 0.6 }), 2, deckY + 0.7, bz); // hub
    add(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 2.4, 0.6) }), 3, deckY + 1.35, bz - 1.2);
    const P = a => new THREE.Vector3(...a);
    const wire = (color, a, b, top) => add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(P(a), new THREE.Vector3((a[0] + b[0]) / 2, top, (a[2] + b[2]) / 2), P(b)), 10, 0.14, 5), new THREE.MeshStandardMaterial({ color, roughness: 0.6 }), 0, 0, 0);
    wire(0xc62828, [-1.6, deckY + 1.6, bz - 0.4], [0.6, deckY + 1, bz - 0.4], deckY + 3); wire(0x111111, [-1.6, deckY + 1.6, bz + 0.2], [0.6, deckY + 1, bz + 0.2], deckY + 2.7);
    for (const s of [-1, 1]) wire(0x2b2f36, [2 + s, deckY + 1, bz + 1.6], [s * (W / 2 - 3.4), deckY - 0.4, bz], deckY + 2);
    const n = Math.max(3, Math.floor(L / 3)), mm = new THREE.Matrix4();
    const bolts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 6), new THREE.MeshStandardMaterial({ color: 0xb8bdc4, metalness: 0.9, roughness: 0.3 }), n * 2);
    for (let i = 0; i < n; i++) [-1, 1].forEach((s, k) => bolts.setMatrixAt(i * 2 + k, mm.makeTranslation(s * (W / 2 - 3.2), deckY - 0.04, -L / 2 + 1.6 + i * (L - 3.2) / (n - 1))));
    bolts.frustumCulled = false; fine.add(bolts);
  }

  // Extra parts that give each built-in robot its own look (style in Robot setup). Looks only:
  // the collision footprint stays width x length.
  buildStyle(body, { W, L, deckY, towerH, metal, plate, acc }) {
    const st = this.config.style || 'classic';
    if (st === 'classic') return;
    const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; body.add(m); return m; };
    const poly = new THREE.MeshStandardMaterial({ color: 0x9fb4c8, transparent: true, opacity: 0.28, roughness: 0.15, metalness: 0.1, depthWrite: false });
    const dark = new THREE.MeshStandardMaterial({ color: 0x24262a, metalness: 0.35, roughness: 0.55 });
    // clear side plates on every built-in robot
    for (const sx of [-1, 1]) add(bevelBox(0.25, Math.max(3, towerH * 0.7), L - 3), poly, sx * (W / 2 - 2.6), deckY + Math.max(3, towerH * 0.7) / 2, 0);
    if (st === 'dart') {
      // low, angled skirts and a front wedge
      for (const sx of [-1, 1]) add(bevelBox(0.5, 2.2, L - 2), acc, sx * (W / 2 - 0.2), deckY - 0.6, 0, 0, 0, sx * 0.35);
      add(bevelBox(W - 5, 0.4, 4), acc, 0, deckY + 0.8, -L / 2 + 2.2, -0.45, 0, 0);
      add(bevelBox(W - 6, 0.5, 1.6), dark, 0, deckY + towerH * 0.55 + 1.5, L / 2 - 1.5, 0.3, 0, 0);
    } else if (st === 'anvil') {
      // a heavy guard frame all round, with an accent stripe
      for (const sx of [-1, 1]) { add(bevelBox(1.4, 2.6, L + 0.6), dark, sx * (W / 2 + 0.1), 2.6, 0); add(bevelBox(1.45, 0.5, L + 0.7), acc, sx * (W / 2 + 0.1), 3.4, 0); }
      add(bevelBox(W + 1.6, 2.6, 1.4), dark, 0, 2.6, L / 2 + 0.1);
      add(bevelBox(W + 1.6, 0.5, 1.45), acc, 0, 3.4, L / 2 + 0.1);
      for (let i = -1; i <= 1; i++) add(bevelBox(2.2, 0.35, L * 0.6), dark, i * 3.2, deckY + 0.35, 0);
    } else if (st === 'swivel') {
      // a turntable; without a launcher (seasons with no shooting) a small turret head turns on it
      const y = deckY + 0.6, z = L * 0.2 - 2;
      add(new THREE.CylinderGeometry(4.2, 4.6, 1, 28), dark, 0, y, z);
      add(new THREE.TorusGeometry(4.4, 0.35, 8, 32), acc, 0, y + 0.55, z, Math.PI / 2);
      if (!this.turretBase) {
        const head = new THREE.Group(); head.position.set(0, y + 1, z); body.add(head);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(3, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), metal); dome.castShadow = true; head.add(dome);
        const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 4, 12), acc); nose.rotation.x = Math.PI / 2; nose.position.set(0, 1.4, -3.2); head.add(nose);
        this.turretBase = head;
      }
    } else if (st === 'twin') {
      // two hoppers, one behind each intake, and a centre spine with an accent stripe
      for (const sz of [-1, 1]) {
        add(bevelBox(W - 6, 0.4, 4.6), dark, 0, deckY + 0.5, sz * (L / 2 - 4.2), -sz * 0.28, 0, 0);
        for (const sx of [-1, 1]) add(bevelBox(0.4, 2.6, 4.2), acc, sx * (W / 2 - 3.4), deckY + 1.6, sz * (L / 2 - 4.2));
      }
      add(bevelBox(2.4, 1.2, L - 9), dark, 0, deckY + 0.9, 0);
      add(bevelBox(2.45, 0.3, L - 9.2), acc, 0, deckY + 1.6, 0);
    } else if (st === 'reach') {
      // a cable carrier beside the slides and a second stage
      const lh = Math.max(6, this.config.height - deckY);
      for (let i = 0; i < Math.floor(lh / 1.6); i++) add(bevelBox(1.2, 1.2, 1.4), dark, W / 2 - 4.2, deckY + 0.8 + i * 1.6, -L / 2 + 6);
      for (const sx of [-1, 1]) add(bevelBox(0.5, lh * 0.9, 0.5), acc, sx * Math.min(3.6, W / 2 - 4), deckY + lh * 0.45, -L / 2 + 4.6);
    }
  }

  fire() { this.fireT = 0.35; }

  setDrivetrain(type) { if (type !== this.drivetrain) this.applyConfig({ ...this.config, drivetrain: type }); }
  setAlliance(color) { this.allianceColor = color; this.flagMat.color.setHex(color); this.flagMat.emissive.setHex(color); if (this.underMat) this.underMat.color.setHex(color); }

  forward() { return [-Math.sin(this.h), -Math.cos(this.h)]; }
  right() { return [Math.cos(this.h), -Math.sin(this.h)]; }
  // Collision footprint. A deployed attachment extends it forward.
  poly(x = this.x, z = this.z, h = this.h) {
    let L = this.length, off = 0;
    if (this.attachmentOut && this.config.attachment.on) {
      const ext = this.config.attachment.reach;
      L += ext; off = ext / 2;
    }
    return boxPoly(x - Math.sin(h) * off, z - Math.cos(h) * off, this.width, L, h);
  }
  frontPoint(dist = this.length / 2) { const [fx, fz] = this.forward(); return [this.x + fx * dist, this.z + fz * dist]; }

  // Highest point (in, above the floor) where the robot can place something. Used by custom goals.
  reachHeight() {
    const c = this.config;
    let h = this.deckY + 3;
    if (c.lift.on) h = Math.max(h, this.liftBaseY + this.liftExt + 1);
    if (c.arm.on) h = Math.max(h, (c.lift.on ? this.liftBaseY + this.liftExt + 0.6 : this.deckY + 2) + Math.sin(this.armAngle) * c.arm.length);
    return h + this.groundY;
  }

  setPose(x, z, h) {
    this.x = x; this.z = z; this.h = h;
    this.vx = this.vz = this.w = 0;
    this.lift = this.liftTarget = 0;
    this.syncMesh();
  }

  get maxSpeed() { return this.baseSpeed * this.speedScale; }

  // dt seconds. cmd values -1..1 (robot-centric). Returns list of things hit.
  update(dt, world) {
    const c = this.cmd;
    const boost = c.boost ? 1.35 : 1;
    let fwd = c.fwd, str = this.drivetrain === 'mecanum' ? c.strafe : 0, turn = c.turn;
    if (this.frozen || this.estop) { fwd = str = turn = 0; }
    let fl = fwd + str + turn, fr = fwd - str - turn, bl = fwd - str + turn, br = fwd + str - turn;
    const m = Math.max(1, Math.abs(fl), Math.abs(fr), Math.abs(bl), Math.abs(br));
    fl /= m; fr /= m; bl /= m; br /= m;
    const vF = (fl + fr + bl + br) / 4, vS = (fl - fr - bl + br) / 4, vT = (fl - fr + bl - br) / 4;
    const vmax = this.maxSpeed * boost;
    const strafeEff = this.config.strafe || 0.85; // mecanum rollers lose some speed sideways
    const [fx, fz] = this.forward(), [rx, rz] = this.right();
    let tvx = (fx * vF + rx * vS * strafeEff) * vmax;
    let tvz = (fz * vF + rz * vS * strafeEff) * vmax;
    let tw = -vT * this.baseTurn * Math.min(1.4, this.speedScale) * (c.boost ? 1.15 : 1);
    const brake = c.brake || this.estop;
    if (brake) { tvx = tvz = tw = 0; }
    const acc = (brake ? this.accel * 2.5 : this.accel) * dt;
    const dvx = tvx - this.vx, dvz = tvz - this.vz, dl = Math.hypot(dvx, dvz);
    if (dl > acc) { this.vx += dvx / dl * acc; this.vz += dvz / dl * acc; } else { this.vx = tvx; this.vz = tvz; }
    const ta = (brake ? TURN_ACCEL * 2.5 : TURN_ACCEL) * dt;
    this.w += Math.max(-ta, Math.min(ta, tw - this.w));
    if (this.lift > 0.5) { this.vx = this.vz = this.w = 0; }

    // mechanisms (held commands)
    const cfg = this.config;
    if (!this.estop && !this.frozen) {
      if (cfg.lift.on) this.liftExt = Math.max(0, Math.min(cfg.lift.maxHeight, this.liftExt + this.mech.lift * cfg.lift.speed * dt));
      if (cfg.arm.on) this.armAngle = Math.max(-0.2, Math.min(1.7, this.armAngle + this.mech.arm * 1.6 * dt));
    }

    const prev = [this.x, this.z, this.h];
    this.x += this.vx * dt; this.z += this.vz * dt; this.h += this.w * dt;
    const hits = world.resolveRobot(() => this.poly(), (dx, dz, nx, nz) => {
      if (!Number.isFinite(dx) || !Number.isFinite(dz)) return;
      this.x += dx; this.z += dz;
      const vn = this.vx * nx + this.vz * nz;
      if (vn < 0) { this.vx -= vn * nx; this.vz -= vn * nz; }
    });
    if (!Number.isFinite(this.x) || !Number.isFinite(this.z) || !Number.isFinite(this.h)) {
      console.warn('Robot pose became invalid; restoring the last good pose.', { prev, vx: this.vx, vz: this.vz, w: this.w, cmd: this.cmd });
      [this.x, this.z, this.h] = prev; this.vx = this.vz = this.w = 0;
    }
    this.contacts = hits;

    // wheel spin from actual motion (so blocked wheels slow down visually)
    const lf = this.vx * fx + this.vz * fz, ls = (this.vx * rx + this.vz * rz) / (this.config.strafe || 0.85);
    const lt = -this.w * Math.max(this.width, this.length) * 0.7;
    const wl = [lf + ls + lt, lf - ls - lt, lf - ls + lt, lf + ls - lt]; // FL, FR, BL, BR
    for (let i = 0; i < 4; i++) this.wheelAngles[i] -= (wl[i] / this.wheelR) * dt;
    this.lift += (this.liftTarget - this.lift) * Math.min(1, dt * 3);
    this.syncMesh(dt);
    return hits;
  }

  syncMesh(dt = 0) {
    this.group.position.set(this.x, this.lift + this.groundY, this.z);
    this.group.rotation.y = this.h;
    if (this.wheels) this.wheels.forEach((w, i) => { w.rotation.x = this.wheelAngles[i]; });
    if (this.intakeRoller && this.intakeOn) this.intakeRoller.rotation.x += dt * 20;
    if (this.backRoller && this.intakeOn) this.backRoller.rotation.x -= dt * 20;
    if (this.turretBase) this.turretBase.rotation.y = this.turretYaw;
    if (this.barrel) {
      this.fireT = Math.max(0, this.fireT - dt);
      this.barrel.position.set(0, -this.fireT * 2, this.fireT * 5); // recoil
      this.flywheel.rotation.x -= dt * (this.fireT ? 45 : this.held.length ? 12 : 0);
    }
    if (this.liftCarriage) this.liftCarriage.position.y = this.liftBaseY + this.liftExt;
    if (this.armPivot) this.armPivot.rotation.x = this.armAngle;
    if (this.clawL) { const o = this.clawClosed ? 1.0 : 2.6; this.clawL.position.x = -o; this.clawR.position.x = o; }
    if (this.attachMesh) {
      const a = this.config.attachment;
      this.attachMesh.position.z = -this.length / 2 + a.length / 2 - (this.attachmentOut ? a.reach : 0);
    }
  }

  dispose() { this.scene.remove(this.group); }
}
