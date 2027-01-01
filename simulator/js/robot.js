// robot.js — a configurable FTC-style practice robot (mecanum or tank) with optional
// mechanisms: intake, outtake, arm, lift, claw and a custom attachment.
// The default is a generic 17.5 in practice robot. It is NOT a model of Orbitron or Cheetah.
import * as THREE from 'three';
import { spotTexture } from './venue.js';
import { boxPoly, glide } from './physics.js';
import { DEFAULT_ROBOT, normalizeRobot, robotSeason } from './robot-config.js';
import { SEASON_BODIES } from './season-bots.js';

// a box with small bevelled edges, so edges catch the light like machined parts (shared per size)
const boxes = new Map();
export function bevelBox(w, h, d) {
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
export function ring(geo, mat, n, place) {
  const m = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) { place(o, (i / n) * Math.PI * 2); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
  return m;
}

export function rollerWheel(mecanum, side, front, R, accent) {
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

const numTex = new Map(); // the number plates
export function plateTex(text) {
  if (numTex.has(text)) return numTex.get(text);
  const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${text.length > 6 ? 110 : 150}px "Arial Black", Arial, sans-serif`; x.fillText(text, 256, 88, 490);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; numTex.set(text, t); return t;
}
let spotTex = null;
const spot = () => spotTex || (spotTex = spotTexture());

// gives the memory of these shapes on the graphics chip back (a shape that is still used somewhere is sent there again)
const freeShapes = g => g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); });

export class Robot {
  constructor(scene, { logoUrl, shooter = false, drivetrain, allianceColor = 0xd4ff1a, config, label, season = robotSeason() } = {}) {
    this.season = season;     // each season has its own robot body (season-bots.js)
    this.scene = scene; this.label = label; // what the number plates say
    this.x = 0; this.z = 0; this.h = 0;       // h = heading (rad). forward = (-sin h, -cos h)
    this.vx = 0; this.vz = 0; this.w = 0;
    this.cmd = { fwd: 0, strafe: 0, turn: 0, boost: false, brake: false };
    this.mech = { lift: 0, arm: 0 };          // -1..1 mechanism commands (held)
    this.speedScale = 1;
    this.held = [];
    this.lift = 0;          // whole-robot lift (season hanging/ascent animations)
    this.liftTarget = 0;
    this.groundY = 0;       // height of a custom ramp/platform under the robot
    this.aimLift = 0;       // height a season wants the game piece at (in), so the slides go up by themselves
    this.liftExt = 0;       // lift mechanism extension (in)
    this.armAngle = 0;      // arm angle (rad, 0 = level/forward, up to ~1.7)
    this.clawClosed = false;
    this.attachmentOut = false;
    // how each moving part is moving now: x = position, v = speed
    this.liftM = { x: 0, v: 0 }; this.armM = { x: 0, v: 0 }; this.attachM = { x: 0, v: 0 }; this.clawM = { x: 2.6, v: 0 };
    this.contacts = [];
    this.wheelAngles = [0, 0, 0, 0];
    this.logoUrl = logoUrl;
    this.shooter = shooter;  // draw a launcher (seasons where the outtake launches pieces)
    this.fireT = 0;
    this.allianceColor = allianceColor;
    this.group = new THREE.Group(); this.group.rotation.order = 'YXZ';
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
    if (!this.attachmentOut) this.attachM.x = this.attachM.v = 0;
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
    this.buildBody();
    if (this.config.cad) this.dress(this.config.cad);
  }
  // the look from the user's own CAD file (cad.js); the drawn robot stays when the file is not in this browser
  async dress(cad) {
    const body = this.body; let o = null;
    try { o = await (await import('./cad.js')).cadObject(cad, this.width, this.length); } catch { }
    if (!o || this.body !== body) return;
    body.children.forEach(m => { if (m === this.holdAnchor) return; if (m.userData.fine) m.children.forEach(k => { if (k.geometry && k.geometry.type !== 'PlaneGeometry') k.visible = false; }); else m.visible = false; });
    body.add(o); this.cad = o;
  }

  buildBody() {
    const g = this.group;
    freeShapes(g); while (g.children.length) g.remove(g.children[0]);
    const c = this.config, W = this.width, L = this.length, R = this.wheelR;
    const accent = parseInt((c.color || '#d4ff1a').slice(1), 16);
    const body = new THREE.Group();
    this.body = body;
    g.add(body);
    const metal = new THREE.MeshStandardMaterial({ color: 0x565b64, metalness: 0.8, roughness: 0.36 });
    const plate = new THREE.MeshStandardMaterial({ color: 0x24272c, metalness: 0.35, roughness: 0.45 });
    const acc = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.36, metalness: 0.1 });
    const deckY = Math.max(3.4, R * 2 + 0.6);
    this.rig = this.dronePart = null;
    if (W >= 12 && L >= 12 && SEASON_BODIES[this.season]) return SEASON_BODIES[this.season](this, g, body, { W, L, R, deckY, accent, metal, plate, acc });
    if (W >= 12 && L >= 12) return this.buildGforce(g, body, { W, L, R, deckY, accent, metal, plate, acc });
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

    this.buildMechs(body, { W, L, deckY, metal, acc });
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
    // held-piece anchor
    this.holdAnchor = new THREE.Group();
    this.holdAnchor.position.set(0, deckY + 2.7, -1);
    body.add(this.holdAnchor);
    this.syncMesh();
  }

  // In BIOBUZZ every robot has the G-Force 19013 body (past seasons: season-bots.js): open truss side plates, a clear ball tunnel and a hooded turret.
  // Our own is white with lime; the others have plates in their own colour. With a back intake it is the same at both ends.
  buildGforce(g, body, { W, L, R, deckY, accent, metal, acc }) {
    const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, to = body) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; to.add(m); return m; };
    const white = new THREE.MeshStandardMaterial({ color: 0xe9ecef, metalness: 0.25, roughness: 0.42 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x17191c, metalness: 0.3, roughness: 0.55 });
    const rubber = new THREE.MeshStandardMaterial({ color: 0x101113, roughness: 0.95 });
    const clear = new THREE.MeshStandardMaterial({ color: accent, transparent: true, opacity: 0.34, roughness: 0.12, side: THREE.DoubleSide, depthWrite: false });
    this.deckY = deckY; this.liftCarriage = this.armPivot = this.armTip = this.clawL = this.clawR = this.attachMesh = this.backRoller = this.intakeRoller = null;
    const two = this.config.intake.on && this.config.intake.back, tz = two ? 0 : 1.6, ours = this.config.style === 'gforce', side = ours ? white : new THREE.MeshStandardMaterial({ color: accent, metalness: 0.2, roughness: 0.42 });
    // a plate cut into triangles, like a pocketed side plate. pts: outline in (z, y); n: number of pockets
    const truss = (len, lowF, topF, topB, n, t = 0.35) => {
      const s = new THREE.Shape(), a = -len / 2, b = len / 2, top = z => topF + (topB - topF) * (z - a) / len;
      s.moveTo(a, lowF); s.lineTo(b, lowF); s.lineTo(b, topB); s.lineTo(a, topF); s.closePath();
      const e = 0.55, w = (len - 2 * e) / n;
      for (let i = 0; i < n; i++) {
        const z0 = a + e + i * w, z1 = z0 + w, h = new THREE.Path(), y0 = lowF + e;
        if (i % 2) { h.moveTo(z0 + 0.45, y0); h.lineTo(z1 - 0.12, y0); h.lineTo(z1 - 0.12, top(z1) - e - 0.35); }
        else { h.moveTo(z0 + 0.12, y0 + 0.35); h.lineTo(z0 + 0.12, top(z0) - e); h.lineTo(z1 - 0.45, top(z1) - e); }
        h.closePath(); s.holes.push(h);
      }
      const geo = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); geo.translate(0, 0, -t / 2); geo.rotateY(-Math.PI / 2); return geo;
    };
    for (const sx of [-1, 1]) {
      add(truss(L - 1, 2.1, deckY + 1.6, deckY + 3.4, 8), side, sx * (W / 2 - 0.35), 0, 0);        // outer plate
      add(truss(L - 1, 2.1, deckY + 1.6, deckY + 3.4, 8), white, sx * (W / 2 - 3.1), 0, 0);         // inner plate
      add(truss(9, deckY + 0.6, deckY + 3, deckY + 5.2, 4), side, sx * 4.4, 0, tz);               // turret tower
    }
    const tube = (w, x, y, z, mat = dark, r = 0.38) => add(new THREE.CylinderGeometry(r, r, w, 14), mat, x, y, z, 0, 0, Math.PI / 2);
    for (const z of [-L / 2 + 1.2, L / 2 - 1.2]) tube(W - 1, 0, 2.7, z);
    tube(W - 1, 0, deckY + 2.8, L / 2 - 1.2); tube(W - 1, 0, deckY + 1.2, -L / 2 + 2.6);
    add(bevelBox(W - 6.6, 0.25, L - 3), dark, 0, deckY - 0.6, 0.6);
    // intake: a roller in front, then black flap wheels, and a clear tunnel up to the turret; twice for a dual intake
    const end = new THREE.Group(); body.add(end);
    if (this.config.intake.on) {
      const roller = new THREE.Group(); roller.position.set(0, 2.6, -L / 2 + 0.2); end.add(roller); this.intakeRoller = roller;
      add(new THREE.CylinderGeometry(0.45, 0.45, W - 2, 12), acc, 0, 0, 0, 0, 0, Math.PI / 2, roller);
      for (let i = 0; i < 6; i++) { const w = add(new THREE.CylinderGeometry(1.25, 1.25, 0.9, 10), i % 2 ? rubber : acc, -W / 2 + 2.6 + i * (W - 5.2) / 5, 0, 0, 0, 0, Math.PI / 2, roller); w.scale.x = 0.9; }
      for (const z of [-L / 2 + 3.2, -L / 2 + 5.6]) for (let i = 0; i < 4; i++) add(new THREE.CylinderGeometry(1, 1, 0.8, 12), rubber, -3.6 + i * 2.4, 3.6 + (z + L / 2) * 0.35, z, 0, 0, Math.PI / 2, end);
    }
    const tl = two ? 7.6 : 9.4, tc = two ? -4.7 : -3.4;
    add(bevelBox(5.6, 0.18, tl), clear, 0, deckY + 1.9 - (two ? 0.4 : 0), tc, 0.56, 0, 0, end);
    for (const sx of [-1, 1]) add(bevelBox(0.16, 3, tl - 0.2), clear, sx * 2.8, deckY + 1 - (two ? 0.4 : 0), tc, 0.56, 0, 0, end);
    if (two) { const back = end.clone(); back.rotation.y = Math.PI; body.add(back); this.backRoller = back.children[0]; }
    // turret: ring gear, two hood plates, the bent hood sheet, flywheels and a camera
    const ty = deckY + 5.3, sh = new THREE.Group(); sh.position.set(0, ty, tz); body.add(sh); this.turretBase = sh; this.turretYaw = 0;
    add(new THREE.CylinderGeometry(4.5, 4.5, 0.5, 40), dark, 0, 0, 0, 0, 0, 0, sh);
    const teeth = ring(bevelBox(0.42, 0.5, 0.42), white, 36, (o, a) => { o.position.set(Math.cos(a) * 4.6, 0, Math.sin(a) * 4.6); o.rotation.y = -a; }); sh.add(teeth);
    this.barrel = this.muzzle = this.flywheel = null;
    if (this.config.outtake) {
      const barrel = new THREE.Group(); sh.add(barrel); this.barrel = barrel;
      const hood = new THREE.Shape(), R1 = 5.6, R0 = 3.6, A0 = -0.15, A1 = 2.05; // (z, y), around the flywheel axle
      hood.absarc(0, 0, R1, A0, A1, false); hood.absarc(0, 0, R0, A1, A0, true); hood.closePath();
      const hg = new THREE.ExtrudeGeometry(hood, { depth: 0.3, bevelEnabled: false, curveSegments: 20 }); hg.translate(0, 0, -0.15); hg.rotateY(-Math.PI / 2);
      for (const sx of [-1, 1]) {
        add(hg, side, sx * 2.6, 1.9, 0, 0, 0, 0, barrel);
        add(bevelBox(0.3, 2.6, 5.4), side, sx * 2.6, 1.2, 0.8, 0, 0, 0, barrel);
        add(bevelBox(0.12, 0.7, 4), acc, sx * 2.8, 1.1, 0.8, 0, 0, 0, barrel);
      }
      // the sheet the ball rolls along: a strip that follows the outer arc
      const strip = new THREE.CylinderGeometry(5.3, 5.3, 4.9, 24, 1, true, 0, A1 - A0), sm = add(strip, clear, 0, 1.9, 0, 0, 0, Math.PI / 2, barrel);
      sm.rotation.set(Math.PI / 2 - A1 + Math.PI / 2 - Math.PI / 2, 0, Math.PI / 2);
      const fly = new THREE.Group(); fly.position.set(0, 1.9, 0); sh.add(fly); this.flywheel = fly;
      for (const x of [-1.3, 1.3]) add(new THREE.CylinderGeometry(2, 2, 1, 22), rubber, x, 0, 0, 0, 0, Math.PI / 2, fly);
      add(new THREE.CylinderGeometry(0.4, 0.4, 5.8, 12), acc, 0, 0, 0, 0, 0, Math.PI / 2, fly); add(bevelBox(0.3, 3.4, 0.5), acc, 1.95, 0, 0, 0, 0, 0, fly);
      add(bevelBox(1.8, 1.2, 0.8), dark, 3.9, 1.9, -1.2, 0, 0, 0, barrel);
      add(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 14), new THREE.MeshBasicMaterial({ color: 0x7dff9a }), 3.9, 1.9, -1.65, Math.PI / 2, 0, 0, barrel);
      this.muzzle = new THREE.Group(); this.muzzle.position.set(0, 6.4, -2); barrel.add(this.muzzle);
    }
    // alliance bumpers with the team number
    this.flagMat = new THREE.MeshStandardMaterial({ color: this.allianceColor, emissive: this.allianceColor, emissiveIntensity: 0.2, roughness: 0.5 });
    for (const sx of [-1, 1]) add(bevelBox(0.5, 2, L - 2), this.flagMat, sx * (W / 2 + 0.05), 1.75, 0, 0, 0, sx * 0.16);
    const py = two ? deckY + 2.9 : 2.1, pz = two ? L / 2 - 0.8 : L / 2 - 0.1;
    add(bevelBox(W - 1, two ? 2.2 : 2.8, 0.5), this.flagMat, 0, py, pz, -0.12);
    const text = (this.label || (this.logoUrl ? '19013' : this.config.name.split(' ')[0])).toUpperCase().slice(0, 12);
    const num = new THREE.MeshBasicMaterial({ map: plateTex(text), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
    add(new THREE.PlaneGeometry(two ? 7 : 8.4, two ? 2.2 : 2.6), num, 0, py + 0.05, pz + 0.3, -0.12).castShadow = false;
    for (const sx of [-1, 1]) { const n = add(new THREE.PlaneGeometry(5.6, 1.75), num, sx * (W / 2 + 0.34), 1.8, 0); n.rotation.set(0, sx * Math.PI / 2, sx * 0.16, 'ZYX'); n.castShadow = false; } // leans like the plate behind it
    if (this.logoUrl && !two) {
      const tex = new THREE.TextureLoader().load(this.logoUrl); tex.colorSpace = THREE.SRGBColorSpace;
      add(bevelBox(5, 0.2, 3.6), dark, 0, deckY + 2.95, L / 2 - 2.6); add(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: tex, transparent: true }), 0, deckY + 3.08, L / 2 - 2.6, -Math.PI / 2).castShadow = false;
    }
    // wheels, hubs and wires
    this.wheels = [];
    const wx = W / 2 - 1.75, wz = L / 2 - Math.max(2.8, R + 0.6), spots = [['L', true, -wx, -wz], ['R', true, wx, -wz], ['L', false, -wx, wz], ['R', false, wx, wz]];
    for (const [side, front, x, z] of spots) { const w = rollerWheel(this.drivetrain === 'mecanum', side, front, R, accent); w.position.set(x, R, z); w.traverse(o => { if (o.isMesh) o.castShadow = true; }); body.add(w); this.wheels.push(w); }
    this.buildDetails(g, body, { W: W - 1.2, L, R, deckY: deckY - 0.5, metal, acc, spots, mid: two });
    this.buildMechs(body, { W, L, deckY, metal, acc });
    this.holdAnchor = new THREE.Group(); this.holdAnchor.position.set(0, deckY + 2.1, -3); this.holdAnchor.rotation.set(0.56, Math.PI / 2, 0, 'YXZ'); body.add(this.holdAnchor);
    this.syncMesh();
  }

  // Small parts every FTC robot has: a motor at each wheel, a battery, a hub with a status light,
  // wires and bolts. Looks only, and hidden on Low graphics.
  buildDetails(g, body, { W, L, R, deckY, metal, acc, spots, mid = false }) {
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
    const bz = mid ? 0 : L / 2 - 3.6;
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

  // lift, arm, claw and attachment
  buildMechs(body, { W, L, deckY, metal, acc }) {
    const c = this.config;
    // lift: two rails with a carriage that rises
    if (this.rig && this.liftCarriage); // this body has its own slides
    else if (c.lift.on) {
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
  }

  fire() { this.fireT = 0.35; }

  setDrivetrain(type) { if (type !== this.drivetrain) this.applyConfig({ ...this.config, drivetrain: type }); }
  setAlliance(color) { this.allianceColor = color; this.flagMat.color.setHex(color); this.flagMat.emissive.setHex(color); if (this.underMat) this.underMat.color.setHex(color); }

  forward() { return [-Math.sin(this.h), -Math.cos(this.h)]; }
  right() { return [Math.cos(this.h), -Math.sin(this.h)]; }
  // Collision footprint. A deployed attachment extends it forward.
  poly(x = this.x, z = this.z, h = this.h) {
    let L = this.length, off = 0;
    if (this.attachM.x > 0 && this.config.attachment.on) {
      const ext = this.attachM.x;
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
      if (cfg.lift.on) this.liftExt = this.drive(this.liftM, this.liftExt, this.mech.lift * cfg.lift.speed, cfg.lift.speed * 5, 0, cfg.lift.maxHeight, dt);
      if (cfg.arm.on) this.armAngle = this.drive(this.armM, this.armAngle, this.mech.arm * 1.6, 7, -0.2, 1.7, dt);
      if (cfg.attachment.on) glide(this.attachM, this.attachmentOut ? cfg.attachment.reach : 0, dt, 40, 260);
      glide(this.clawM, this.clawClosed ? 1 : 2.6, dt, 16, 160);
    } else this.liftM.v = this.armM.v = 0;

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

  // A lift or arm motor: it needs time to reach its speed and slows down before the end stop.
  drive(m, x, want, acc, lo, hi, dt) {
    const room = want > 0 ? hi - x : x - lo; want = Math.sign(want) * Math.min(Math.abs(want), Math.sqrt(2 * acc * Math.max(0, room)));
    m.v += Math.max(-acc * 1.2 * dt, Math.min(acc * 1.2 * dt, want - m.v)); x += m.v * dt;
    if (x <= lo || x >= hi) { x = Math.max(lo, Math.min(hi, x)); m.v = 0; }
    return m.x = x;
  }

  syncMesh(dt = 0) {
    this.group.position.set(this.x, this.lift + this.groundY, this.z);
    this.group.rotation.y = this.h;
    if (dt > 0) { // the body leans when it speeds up, brakes or slides sideways; more with the lift up (weight up high)
      const L = this.lean ||= { x: 0, z: 0, vx: this.vx, vz: this.vz }, [fx, fz] = this.forward(), [rx, rz] = this.right(), high = 1 + Math.min(1.2, (this.reachOut || this.liftExt) / 32), lim = v => high * Math.max(-0.035, Math.min(0.035, v * 0.00013)), k = Math.min(1, dt * 10);
      const ax = (this.vx - L.vx) / dt, az = (this.vz - L.vz) / dt; L.vx = this.vx; L.vz = this.vz;
      L.x += (lim(ax * fx + az * fz) - L.x) * k; L.z += (lim(ax * rx + az * rz) - L.z) * k;
      this.group.rotation.x = L.x; this.group.rotation.z = L.z;
    }
    if (this.wheels) this.wheels.forEach((w, i) => { w.rotation.x = this.wheelAngles[i]; });
    if (this.intakeRoller && this.intakeOn) this.intakeRoller.rotation.x += dt * 20;
    if (this.backRoller && this.intakeOn) this.backRoller.rotation.x -= dt * 20;
    if (this.turretBase) this.turretBase.rotation.y = this.turretYaw;
    this.fireT = Math.max(0, this.fireT - dt);
    if (this.barrel) {
      this.barrel.position.set(0, -this.fireT * 2, this.fireT * 5); // recoil
      this.flywheel.rotation.x -= dt * (this.fireT ? 45 : this.held.length ? 12 : 0);
    }
    if (this.rig) this.rig(dt);
    else if (this.liftCarriage) this.liftCarriage.position.y = this.liftBaseY + this.liftExt;
    if (this.armPivot) this.armPivot.rotation.x = this.armAngle;
    if (this.clawL) { const o = this.clawM.x; this.clawL.position.x = -o; this.clawR.position.x = o; }
    if (this.attachMesh) {
      const a = this.config.attachment;
      this.attachMesh.position.z = -this.length / 2 + a.length / 2 - this.attachM.x;
    }
  }

  dispose() { this.group.removeFromParent(); freeShapes(this.group); }
}
