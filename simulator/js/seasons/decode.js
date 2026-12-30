// DECODE (2025–26) — field, staging and scoring.
// Source: 2025–2026 FIRST Tech Challenge DECODE Competition Manual (sections 9 & 10)
// and the official 2025–26 Field Acceptance Checklist reference images (V25-26.2).
import * as THREE from 'three';
import { COLORS } from '../scene.js';
import { boxPoly, pointInPoly, lob } from '../physics.js';
import { piecesInReach, holdPiece, takeHeld, dropPiece, inZone, dist, pieceTouchesZone } from '../scoring.js';

const H = 72, AXIS = new THREE.Vector3(1, 0, 0);
const BALL = 4.9;            // 5 in nominal ARTIFACT (4.9 in at the mold seam)
const PURPLE = 0x8a3ffc, GREEN = 0x2fd35a;
const MOTIFS = { 21: 'GPP', 22: 'PGP', 23: 'PPG' };

// Goals sit in the two rear (GOAL-side) corners: blue GOAL rear-left, red GOAL rear-right
// (Field Acceptance Checklist reference images: blue tag 20 on the left, red tag 24 on the right).
const GOAL = {
  blue: { corner: [-H, -H], sx: 1, tag: 20 },
  red: { corner: [H, -H], sx: -1, tag: 24 },
};
const goalPoly = a => { const [cx, cz] = GOAL[a].corner, s = GOAL[a].sx; return [[cx, cz], [cx + s * 27, cz], [cx, cz + 27]]; };
const goalMouth = a => { const [cx, cz] = GOAL[a].corner, s = GOAL[a].sx; return [cx + s * 9, 40, cz + 9]; };

const SLOPE = 0.16, rampY = z => 7.1 - (z + 23.5) * SLOPE; // RAMP: how steep it is, and how high its floor is at z (estimates)

export default {
  id: 'decode',
  name: 'DECODE',
  year: '2025–26',
  title: 'DECODE · 2025–26',
  accent: '#8a3ffc',
  manual: {
    label: '2025–2026 DECODE Competition Manual',
    url: 'https://ftc-resources.firstinspires.org/ftc/archive/2026/game/cm-html',
  },
  layout: { left: 'red', right: 'blue', allianceArea: { w: 96, d: 54 } },
  timing: { auto: 30, transition: 8, teleop: 120 },
  capacity: 3,
  shooter: true,
  thirdView: { back: 58, up: 36, ahead: 40, y: 17 }, // high enough to see the GOAL opening
  touch: { score: 'Shoot', scoreAlt: 'Drop', gate: 'Gate' },
  tip: 'To shoot: stand in a LAUNCH ZONE and press SHOOT. The turret aims at your GOAL by itself (if you turned it off, turn the robot until the dots reach the GOAL).',
  facts: [
    'Field ~144 × 144 in, 36 tiles of ~24 in; red ALLIANCE AREA on the left from the audience (9.2, 9.5).',
    'GOAL ~27 × 27 × 54 in tall; top lip 38.75 in above the tiles; AprilTags: blue GOAL 20, red GOAL 24 (9.7, 9.10).',
    'OBELISK: equilateral prism 23 in tall, 11 in faces, centred just outside the GOAL-side wall; tags 21/22/23 = GPP/PGP/PPG (9.6, 10.5.2).',
    'LAUNCH ZONES: GOAL-side triangle 6 tiles wide × 3 deep; audience-side triangle 2 tiles wide × 1 deep (9.3).',
    'BASE ZONE 18 × 18 in; LOADING ZONE ~23 × 23 in; SECRET TUNNEL ~46.5 × 6.125 in; GATE ZONE 2.75 × 10 in; DEPOT tape ~30 in (9.3).',
    'ARTIFACTS: 5 in balls, 24 purple + 12 green. 3 on each of 6 SPIKE MARKS (near GPP, middle PGP, far PPG), 3 per LOADING ZONE (PGP), 6 per ALLIANCE AREA (4P 2G), up to 3 preloaded (9.9, 10.3.1).',
    'RAMP holds up to 9 CLASSIFIED ARTIFACTS before new ones OVERFLOW (9.8.2).',
    'Timing: AUTO 0:30, 8 s transition, TELEOP 2:00 (10.4).',
    'Points: LEAVE 3; CLASSIFIED 3; OVERFLOW 1; PATTERN 2 per matching ARTIFACT; DEPOT 1; BASE partial 5 / full 10 (Table 10-2).',
    'RP thresholds (all other events): MOVEMENT 16, GOAL 36, PATTERN 18 (Table 10-3).',
  ],
  approximations: [
    'Exact positions of the GOAL footprint, RAMP, GATE ZONE, BASE ZONES, SPIKE MARKS and LAUNCH-ZONE apexes were measured off the official reference drawing, not from written dimensions (the manual gives them only as figures). Expect a few inches of difference.',
    'GOAL is modelled as a corner prism with a diagonal front face; the real GOAL is a 3-sided corrugated plastic structure.',
    'The RAMP, SQUARE and GATE are simplified shapes. ARTIFACTS fly, spin, bounce, roll down the RAMP and queue behind the GATE by calculated physics; their weight, bounce and the RAMP angle are our estimates. The holes are drawn, not counted from the real ARTIFACT.',
    'Start positions are practice positions chosen for the simulator; check the manual for legal starting rules.',
  ],
  notSimulated: [
    'Fouls and penalties, opponent robots and the second alliance robot.',
    'Real launching physics. From a LAUNCH ZONE, a launch within about 20° of your GOAL goes in from any distance; outside that it misses and lands on the field.',
    'The MOTIF only scores PATTERN points; ARTIFACT order on the RAMP follows the order you launch.',
  ],
  controls: [
    'Intake (F): pick up an ARTIFACT in front of the robot (max 3). In your LOADING ZONE the human player hands you one from the ALLIANCE AREA while any are left.',
    'Shoot (G): launch one ARTIFACT. Stand in a LAUNCH ZONE and face your GOAL. Lime dots mean it will go in, orange dots mean it will miss.',
    'Open GATE (O, or D-pad left on a controller): inside your GATE ZONE (next to the low end of your RAMP), open the GATE to empty the RAMP. Interact (X / A) and Alt (H) also open it there.',
    'Alt (H): away from the GATE, drop an ARTIFACT on the floor.',
  ],

  build(kit) {
    kit.base(this.layout);
    // LAUNCH LINES (white tape) and zones
    const bigZone = [[-H, -H], [H, -H], [0, 0]];
    const smallZone = [[-24, H], [24, H], [0, 48]];
    kit.zone('launchBig', bigZone, { color: COLORS.white, opacity: 0.05, label: 'LAUNCH ZONE' });
    kit.zone('launchSmall', smallZone, { color: COLORS.white, opacity: 0.08, label: 'LAUNCH ZONE' });
    // LOADING ZONES (~23 × 23 in) in the audience corners next to each ALLIANCE AREA
    kit.zone('loadRed', [[-H, 49], [-49, 49], [-49, H], [-H, H]], { color: COLORS.white, opacity: 0.1, label: 'LOADING ZONE' });
    kit.zone('loadBlue', [[49, 49], [H, 49], [H, H], [49, H]], { color: COLORS.white, opacity: 0.1, label: 'LOADING ZONE' });
    // BASE ZONES 18 × 18 in (positions from the reference drawing)
    kit.zone('baseRed', [[-42.4, 28.7], [-24.4, 28.7], [-24.4, 46.7], [-42.4, 46.7]], { color: COLORS.red, opacity: 0.15, borderWidth: 1, label: 'BASE' });
    kit.zone('baseBlue', [[24.4, 28.7], [42.4, 28.7], [42.4, 46.7], [24.4, 46.7]], { color: COLORS.blue, opacity: 0.15, borderWidth: 1, label: 'BASE' });
    // SECRET TUNNEL ZONES along the side walls, between the GATE and the LOADING ZONE
    kit.zone('tunnelRed', [[-H, 2.5], [-H + 6.125, 2.5], [-H + 6.125, 49], [-H, 49]], { color: COLORS.red, opacity: 0.12 });
    kit.zone('tunnelBlue', [[H - 6.125, 2.5], [H, 2.5], [H, 49], [H - 6.125, 49]], { color: COLORS.blue, opacity: 0.12 });
    // GATE ZONES (2.75 × 10 in), next to each GATE at the low end of each RAMP
    kit.zone('gateBlue', [[-58, -2.4], [-48, -2.4], [-48, 0.35], [-58, 0.35]], { color: COLORS.blue, opacity: 0.25, label: 'GATE ZONE' });
    kit.zone('gateRed', [[48, -2.4], [58, -2.4], [58, 0.35], [48, 0.35]], { color: COLORS.red, opacity: 0.25, label: 'GATE ZONE' });
    // SPIKE MARKS (10 in white tape), 3 per side
    for (const sx of [-1, 1]) for (const z of [-12, 12, 36]) kit.tape([[sx * 48 - 5, z], [sx * 48 + 5, z]], COLORS.white, 1);

    for (const a of ['blue', 'red']) {
      const poly = goalPoly(a), col = COLORS[a], [cx, cz] = GOAL[a].corner, s = GOAL[a].sx;
      // GOAL body (prism up to the 38.75 in lip) + backboard to 54 in
      const shape = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
      const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 38.75, bevelEnabled: false }),
        kit.mat(col, { roughness: 0.7, transparent: true, opacity: 0.92 }));
      body.rotation.x = -Math.PI / 2; body.castShadow = true; body.receiveShadow = true; kit.root.add(body);
      const mouth = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(cx + (x - cx) * 0.8 + s * 1.5, -(cz + (z - cz) * 0.8 + 1.5))))),
        new THREE.MeshBasicMaterial({ color: 0x111111 }));
      mouth.rotation.x = -Math.PI / 2; mouth.position.y = 38.8; kit.root.add(mouth);
      (kit.mouths = kit.mouths || {})[a] = mouth;
      kit.box({ x: cx + s * 13.5, z: cz + 0.6, w: 27, d: 1.2, h: 15.25, y: 38.75, color: col });
      kit.box({ x: cx + s * 0.6, z: cz + 13.5, w: 1.2, d: 27, h: 15.25, y: 38.75, color: col });
      kit.collidePoly(poly, `${a} GOAL`);
      // GOAL AprilTag on the front face
      const mid = [cx + s * 13.5, cz + 13.5];
      kit.tagPanel(GOAL[a].tag, mid[0] + s * 0.4, 30, mid[1] + 0.4, s > 0 ? Math.PI / 4 : -Math.PI / 4, 8.125);
      // DEPOT tape (~30 in) along the GOAL front face
      const f0 = [cx + s * 27, cz], f1 = [cx, cz + 27];
      const k0 = 0.11, k1 = 0.89;
      const d0 = [f0[0] + (f1[0] - f0[0]) * k0, f0[1] + (f1[1] - f0[1]) * k0], d1 = [f0[0] + (f1[0] - f0[0]) * k1, f0[1] + (f1[1] - f0[1]) * k1];
      kit.tape([d0, d1], COLORS.white, 1);
      const nx = s * 0.707, nz = 0.707;
      kit.zones['depot' + a] = [[d0[0] - nx, d0[1] - nz], [d1[0] - nx, d1[1] - nz], [d1[0] + nx * 1.5, d1[1] + nz * 1.5], [d0[0] + nx * 1.5, d0[1] + nz * 1.5]];
      // CLASSIFIER RAMP along the side wall from the GOAL to the GATE
      const rx = cx + s * 3.25;
      const ramp = kit.box({ x: rx, z: (cz + 27 + -2) / 2, w: 6.5, d: (-2) - (cz + 27), h: 1, y: 6, color: 0x9aa0a6 });
      ramp.rotation.x = SLOPE; // down towards the GATE
      for (const off of [-3, 3]) kit.pipe([rx + off, rampY(cz + 27) + 3.4, cz + 27], [rx + off, rampY(-2) + 3.4, -2], 0.4, 0xb9bec4);
      kit.collidePoly(boxPoly(rx, (cz + 27 - 2) / 2, 6.5, -2 - (cz + 27)), `${a} RAMP`);
      kit.gates = kit.gates || {};
      const gate = kit.gates[a] = kit.box({ x: rx, z: -1.6, w: 6.2, d: 0.7, h: 5, color: col, collide: false }); // GATE, hinged at the end of the RAMP
      gate.geometry.translate(0, 2.5, 0); gate.position.y = rampY(-2) - 0.2;
      kit.pipe([rx - 3.4, gate.position.y, -1.6], [rx + 3.4, gate.position.y, -1.6], 0.45, 0xb9bec4);
      kit.label(`${a.toUpperCase()} GOAL`, cx + s * 12, 60, cz + 12, { size: 4 });
    }
    // OBELISK — outside the GOAL-side wall, centred
    const ob = new THREE.Mesh(new THREE.CylinderGeometry(11 / Math.sqrt(3), 11 / Math.sqrt(3), 23, 3), kit.mat(0x1d1d22));
    ob.position.set(0, 11.5, -H - 8); ob.rotation.y = Math.PI; ob.castShadow = true; kit.root.add(ob);
    kit.label('OBELISK', 0, 28, -H - 8, { size: 3.5 });
    this.obelisk = ob;

    return {
      startPoses: [
        { alliance: 'red', label: 'Red · audience LAUNCH ZONE', x: -11, z: 62, h: 0 },
        { alliance: 'red', label: 'Red · near red GOAL', x: 30, z: -44, h: Math.atan2(30, -44) },
        { alliance: 'blue', label: 'Blue · audience LAUNCH ZONE', x: 11, z: 62, h: 0 },
        { alliance: 'blue', label: 'Blue · near blue GOAL', x: -30, z: -44, h: Math.atan2(-30, -44) },
      ],
      checkpoints: [[-48, 50], [0, 20], [48, 50], [48, -30], [0, -40], [-48, -30]],
      parkZone: { red: 'baseRed', blue: 'baseBlue' },
    };
  },

  createRules(ctx) {
    const { kit, pieces, match } = ctx;
    const st = {};
    const own = () => ctx.alliance;
    const cap = a => a[0].toUpperCase() + a.slice(1);

    function ball(color, x, z) {
      return pieces.add({ kind: 'ball' + BALL, color: color === 'P' ? PURPLE : GREEN, type: color, x, z, r: BALL / 2 });
    }

    function atGate(robot, a) {
      return inZone(robot.x, robot.z, kit.zones['gate' + cap(a)]) || dist(robot, a === 'blue' ? -53 : 53, -1) < 13;
    }
    // ---- the RAMP and the GATE: ARTIFACTS roll down, queue up behind the GATE and run out when it opens ----
    const TOP = -43, STOP = -5, gates = {};
    const rampTop = a => [GOAL[a].corner[0] + GOAL[a].sx * 3.25, rampY(TOP) + BALL / 2, TOP];
    function rollRamp(a, dt) {
      const g = gates[a], list = st.ramp[a], pull = 386 * 0.6 * Math.sin(SLOPE) - 6; // a hollow ball rolls at 3/5 of a slide
      if (g.open > 0) { g.open -= dt; if (!list.length) g.open = Math.min(g.open, 0.35); }
      const under = list.some(p => p.roll && p.z > STOP + 0.1); // the GATE cannot close on a ball
      g.v += (g.open > 0 || under ? 75 : -42) * dt; g.v *= Math.exp(-dt * 1.5); g.x += g.v * dt; // pushed open, pulled shut by a spring
      if (g.x > 1.35) { g.x = 1.35; g.v = g.v > 1 ? g.v * -0.3 : 0; } else if (g.x < 0) { g.x = 0; g.v = g.v < -1 ? g.v * -0.3 : 0; }
      if (kit.gates[a]) kit.gates[a].rotation.x = g.x;
      const roll = (p, lift) => { const z = p.z; p.z += p.rv * dt; p.y = rampY(p.z) + BALL / 2 + lift; p.mesh.position.set(p.x, p.y, p.z); p.mesh.rotateOnWorldAxis(AXIS, (p.z - z) / p.r); };
      const leave = p => { p.roll = p.locked = false; p.vx = (Math.random() - 0.5) * 4; p.vy = -p.rv * SLOPE; p.vz = p.rv; p.w = [p.rv / p.r, 0, 0]; };
      for (let i = 0; i < list.length; i++) {
        const p = list[i], q = list[i - 1]; if (!p.roll) continue;
        p.rv += pull * dt;
        if (g.x < 0.7 && p.z <= STOP + 0.1 && p.z + p.rv * dt > STOP) { p.z = STOP; p.rv = p.rv > 5 ? -p.rv * 0.3 : 0; }
        if (q && q.roll && p.z + p.rv * dt > q.z - BALL) { // it knocks into the one in front and passes speed on
          const dv = p.rv - q.rv; if (dv > 4) { p.rv -= dv * 0.65; q.rv += dv * 0.65; } else if (dv > 0) p.rv = q.rv; p.z = Math.min(p.z, q.z - BALL);
        }
        roll(p, 0);
        if (p.z > 0.6) { list.splice(i--, 1); leave(p); }
      }
      for (let i = st.over.length - 1; i >= 0; i--) { // the RAMP is full: this one rolls over the others and over the GATE
        const p = st.over[i]; if (!p.roll || p.side !== a) continue; p.rv += pull * dt; roll(p, BALL * 0.88); if (p.z > 0.6) { st.over.splice(i, 1); leave(p); }
      }
    }
    // from the GOAL's opening it falls through and comes out at the top of the RAMP
    const dropIn = (a, p) => pieces.flyTo(p, rampTop(a), { lob: 0.4, done: () => { p.locked = p.roll = true; p.rv = 18; } });

    // ---- launching ----
    const AIM = 0.35; // rad either side of the GOAL that still goes in (a simulator simplification)
    const inLaunch = r => inZone(r.x, r.z, kit.zones.launchBig) || inZone(r.x, r.z, kit.zones.launchSmall);
    // signed turn to the GOAL in radians (+ = left)
    function aimError(robot, a) {
      const [mx, , mz] = goalMouth(a), e = Math.atan2(-(mx - robot.x), -(mz - robot.z)) - robot.h;
      return Math.atan2(Math.sin(e), Math.cos(e));
    }
    const muzzle = new THREE.Vector3();
    function launchPoint(robot) {
      if (robot.muzzle) robot.muzzle.getWorldPosition(muzzle); else muzzle.set(robot.x, 10, robot.z);
      return [muzzle.x, muzzle.y, muzzle.z];
    }
    // a miss goes straight ahead and lands before the first wall or GOAL
    function missPoint(robot) {
      const [fx, fz] = robot.forward(); let out = [robot.x, BALL / 2, robot.z];
      for (let d = 4; d <= 100; d += 4) {
        const x = robot.x + fx * d, z = robot.z + fz * d;
        if (Math.abs(x) > H - 10 || Math.abs(z) > H - 5 || pointInPoly(x, z, goalPoly('red')) || pointInPoly(x, z, goalPoly('blue'))) break;
        out = [x, BALL / 2, z];
      }
      return out;
    }
    const flight = (robot, a) => (Math.abs(aimError(robot, a)) <= AIM ? { to: goalMouth(a), over: 10, hit: true } : { to: missPoint(robot), over: 14, hit: false });
    function flashGoal(a) {
      const m = kit.mouths[a].material; m.color.setHex(0xd4ff1a);
      setTimeout(() => m.color.setHex(0x111111), 600);
    }

    return {
      // for the SHOOT button, the status text and the dotted flight line
      // where a turret would point (used by Run my code)
      aimPoint() { const [x, , z] = goalMouth(own()); return [x, z]; },

      aim(robot) {
        const a = own(), goal = a.toUpperCase() + ' GOAL';
        if (!robot.held.length) return { state: 'empty', text: 'No ARTIFACT: pick one up with Intake' };
        if (!inLaunch(robot)) return { state: 'zone', text: 'Go to a LAUNCH ZONE (white lines)' };
        const e = aimError(robot, a), s = flight(robot, a), from = launchPoint(robot);
        const arc = lob(from, s.to, s.over, BALL / 2).at;
        if (!s.hit) return { state: 'aim', text: `Turn ${e > 0 ? 'left' : 'right'} ${Math.round(Math.abs(e) * 180 / Math.PI)}° to the ${goal}`, arc };
        const [mx, , mz] = goalMouth(a);
        return { state: 'ready', text: `Ready · ${Math.round(dist(robot, mx, mz))} in to the ${goal}`, arc };
      },

      setup() {
        st.motifId = 21 + Math.floor(Math.random() * 3);
        st.motif = MOTIFS[st.motifId];
        st.ramp = { red: [], blue: [] }; st.over = [];
        for (const a of ['red', 'blue']) { gates[a] = { x: 0, v: 0, open: 0 }; if (kit.gates && kit.gates[a]) kit.gates[a].rotation.x = 0; }
        st.shots = { hit: 0, miss: 0 };
        st.scored = 0;            // artifacts through the SQUARE (for GOAL RP)
        st.pool = { red: 3, blue: 3 }; // ALLIANCE AREA artifacts left after a 3-artifact preload
        // SPIKE MARKS: near (audience) GPP, middle PGP, far (GOAL side) PPG
        const rows = [[36, 'GPP'], [12, 'PGP'], [-12, 'PPG']];
        for (const sx of [-1, 1]) for (const [z, pat] of rows) [...pat].forEach((c, i) => ball(c, sx * 48 + (i - 1) * 5.1, z));
        // LOADING ZONES: 3 each, PGP, against the wall
        for (const sx of [-1, 1]) [...'PGP'].forEach((c, i) => ball(c, sx * (H - 3), H - 3 - i * 5.1));
        if (ctx.updateObelisk) ctx.updateObelisk();
      },

      preload(robot, partner) {
        for (const c of 'PPG') { const p = ball(c, robot.x, robot.z); holdPiece(robot, p); }
        robot.startAt = { x: robot.x, z: robot.z };
      },

      motif() { return st.motifId; },

      tick(dt) { if (!st.ramp) return; for (let n = Math.max(1, Math.ceil(dt / 0.01)), i = 0; i < n; i++) { rollRamp('red', dt / n); rollRamp('blue', dt / n); } },

      intake(robot) {
        if (robot.held.length >= 3) return 'Full: the robot already holds 3 ARTIFACTS.';
        const p = piecesInReach(robot, pieces)[0];
        if (p) { holdPiece(robot, p); return null; }
        const lz = kit.zones['load' + cap(own())];
        if (inZone(robot.x, robot.z, lz) && st.pool[own()] > 0) {
          st.pool[own()]--;
          const c = st.pool[own()] % 3 === 0 ? 'G' : 'P';
          holdPiece(robot, ball(c, robot.x, robot.z));
          return `Human player loaded an ARTIFACT (${st.pool[own()]} left in the ALLIANCE AREA).`;
        }
        return 'Nothing to pick up in front of the intake.';
      },

      // Open your alliance's GATE. Returns undefined when the robot is not at the GATE,
      // so callers can fall back to their normal action.
      openGate(robot, onlyIfFull = false) {
        const a = own();
        if (!atGate(robot, a)) return undefined;
        const n = st.ramp[a].length;
        if (!n) return onlyIfFull ? undefined : 'The RAMP is already empty.';
        if (gates[a].open > 0) return onlyIfFull ? undefined : 'The GATE is open: the ARTIFACTS are rolling out.';
        gates[a].open = 4; // it stays open until the RAMP is empty, 4 s at most
        return `GATE opened: ${n} ARTIFACT${n === 1 ? '' : 'S'} rolling out of the RAMP.`;
      },
      gateHint(robot) {
        if (!atGate(robot, own())) return 'Drive into your GATE ZONE (the small zone at the low end of your RAMP) to open the GATE.';
        return undefined;
      },

      score(robot, alt) {
        const a = own();
        if (alt) {
          const g = this.openGate(robot);
          if (g !== undefined) return g;
          const p = takeHeld(robot); if (!p) return 'Not holding an ARTIFACT.';
          dropPiece(robot, pieces, p); return null;
        }
        if (!robot.held.length) return 'Not holding an ARTIFACT.';
        if (!inLaunch(robot)) return 'Go to a LAUNCH ZONE to shoot.';
        const s = flight(robot, a);
        const p = takeHeld(robot);
        const period = match.scorePeriod;
        if (robot.muzzle) { robot.muzzle.add(p.mesh); p.mesh.position.set(0, 0, 0); robot.fire(); }
        if (!s.hit) {
          pieces.flyTo(p, s.to, { lob: s.over, done: () => { // it keeps its speed and spin, and bounces on
            st.shots.miss++; p.locked = false; [p.vx, p.vy, p.vz] = p.hit;
            ctx.pop('MISSED', 'bad'); ctx.sfx.bump();
          } });
          return null;
        }
        pieces.flyTo(p, s.to, {
          lob: s.over,
          done: () => {
            st.scored++; st.shots.hit++;
            flashGoal(a); ctx.sfx.score();
            const slot = st.ramp[a].length;
            if (slot < 9) {
              st.ramp[a].push(p);
              dropIn(a, p);
              match.add('CLASSIFIED ARTIFACT', 3, period);
              ctx.pop('SCORED +3');
            } else {
              // OVERFLOW: counts 1, then leaves the GOAL back onto the field
              match.add('OVERFLOW ARTIFACT', 1, period);
              ctx.pop('OVERFLOW +1');
              p.side = a; st.over.push(p); dropIn(a, p);
            }
          },
        });
        return null;
      },

      periodEnd(period, robot, mate) {
        const team = mate ? [robot, mate] : [robot]; // LEAVE and BASE are for every robot
        const a = own();
        const pattern = () => {
          let n = 0;
          st.ramp[a].forEach((p, i) => { if (p.type === st.motif[i % 3]) n++; });
          return n;
        };
        if (period === 'AUTO') {
          const lines = [kit.zones.launchBig, kit.zones.launchSmall];
          for (const r of team) {
            const onLine = lines.some(z => r.poly().some(([x, zz]) => inZone(x, zz, z)) && !r.poly().every(([x, zz]) => inZone(x, zz, z)));
            const moved = r.startAt && Math.hypot(r.x - r.startAt.x, r.z - r.startAt.z) > 6;
            if (!onLine && moved) match.add('LEAVE', 3, 'AUTO');
          }
          const pm = pattern(); if (pm) match.add(`PATTERN (${pm} match ${st.motif})`, pm * 2, 'AUTO');
        }
        if (period === 'TELEOP') {
          const pm = pattern(); if (pm) match.add(`PATTERN (${pm} match ${st.motif})`, pm * 2, 'TELEOP');
          const depot = pieces.free().filter(p => pieceTouchesZone(p, kit.zones['depot' + a])).length;
          if (depot) match.add(`DEPOT (${depot})`, depot, 'TELEOP');
          for (const r of team) {
            const f = ctx.fractionIn(r, kit.zones['base' + cap(a)]);
            if (f > 0.98) match.add('BASE: fully returned', 10, 'TELEOP');
            else if (f > 0) match.add('BASE: partially returned', 5, 'TELEOP');
          }
        }
      },

      rankingPoints() {
        const leaveBase = match.log.filter(e => /LEAVE|BASE/.test(e.label)).reduce((s, e) => s + e.pts, 0);
        const pat = match.log.filter(e => /PATTERN/.test(e.label)).reduce((s, e) => s + e.pts, 0);
        return [
          { name: 'MOVEMENT RP', got: leaveBase >= 16, detail: `LEAVE + BASE ${leaveBase} / 16` },
          { name: 'GOAL RP', got: st.scored >= 36, detail: `ARTIFACTS through the SQUARE ${st.scored} / 36` },
          { name: 'PATTERN RP', got: pat >= 18, detail: `PATTERN points ${pat} / 18` },
        ];
      },

      hud() {
        const a = own();
        return [
          `Holding ${ctx.robot.held.length}/3 · RAMP ${st.ramp[a].length}/9`,
          `MOTIF ${st.motif}`,
          ...(st.shots.hit + st.shots.miss ? [`Shots: ${st.shots.hit} in · ${st.shots.miss} missed`] : []),
          ...(atGate(ctx.robot, a) ? [st.ramp[a].length ? 'At the GATE: Open GATE / Interact empties the RAMP' : 'At the GATE (RAMP empty)'] : []),
        ];
      },
    };
  },
};
