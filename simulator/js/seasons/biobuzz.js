// BIOBUZZ (2026–27) — field, staging and scoring.
// Source: 2026–2027 FIRST Tech Challenge BIOBUZZ Competition Manual (checked against version TU15),
// sections 9 (ARENA) and 10 (Game Details), including Figure 9-2 and Figure 10-2.
import * as THREE from 'three';
import { COLORS } from '../scene.js';
import { boxPoly, lob, touch, seesaw } from '../physics.js';
import { piecesInReach, holdPiece, takeHeld, dropPiece, inZone, angleTo, dist, pieceTouchesZone } from '../scoring.js';

const H = 72;
const POLLEN = 2.8, NECTAR = 3.6;
const PIVOT_Y = 43.95;                 // pivot axis height (9.6.1)
const FRAME_W = 49.46, FRAME_D = 38.95; // HIVE frame (9.6.1)
const CELL_SPACING = 18.8, CELL_D = 12; // gap between the CELLS, and CELL depth (9.6.2, Figure 9-9)
const CELL_Z = (CELL_SPACING + CELL_D) / 2; // CELL centre from the pivot
const TILT = 0.4;                      // rad, measured by eye from Figure 9-7
const HIVE_X = { red: -12.5, blue: 12.5 };
const TIP_AT = 6;                      // SIMULATOR ASSUMPTION: elements in the upward CELL that make the HIVE tip
const FLOWER_MID = 3.55, FLOWER_TOP = 21.5; // middle ring and top ring heights (Figure 9-12)
// FLOWER positions on the wall (measured from Figure 10-2; approximate)
const FLOWERS = [
  { id: 'rear', x: -24, z: -H + 3.5, face: 0 },
  { id: 'right', x: H - 3.5, z: -24, face: -Math.PI / 2 },
  { id: 'aud', x: 24, z: H - 3.5, face: Math.PI },
  { id: 'left', x: -H + 3.5, z: 24, face: Math.PI / 2 },
];

// The four FLOWERS, to the sizes in section 9.7 and Figure 9-12: a black floor ring, a black middle ring
// 3.55 in up, four pipes and an orange top ring at 21.5 in. The square posts and the purple backstop are
// on the wall side. Pipes are green here; some official FIELDS have yellow ones (Team Update 15).
// All four are merged by colour, so the FLOWERS take 5 draw calls.
function buildFlowers(kit) {
  const plate = (hole, h) => { // 4.8 in deep, 5.9 in wide, pointed at both sides
    const s = new THREE.Shape([[-2.95, 0], [-2.35, -2], [-1.95, -2.4], [1.95, -2.4], [2.35, -2], [2.95, 0], [2.35, 2], [1.95, 2.4], [-1.95, 2.4], [-2.35, 2]].map(q => new THREE.Vector2(...q)));
    s.holes.push(new THREE.Path().absarc(0, 0, hole, 0, Math.PI * 2, true));
    return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 20 }).rotateX(-Math.PI / 2);
  };
  const tube = (r, y0, y1, x, z) => new THREE.CylinderGeometry(r, r, y1 - y0, 14).translate(x, (y0 + y1) / 2, z);
  const bar = (x0, z0, x1, z1, y) => new THREE.BoxGeometry(Math.hypot(x1 - x0, z1 - z0) + 0.35, 0.22, 0.45).rotateY(-Math.atan2(z1 - z0, x1 - x0)).translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const legs = [[-1.95, -1.7], [1.95, -1.7], [-1.95, 1.7], [1.95, 1.7]], M = FLOWER_MID, T = FLOWER_TOP, B = T + 1.25 - 0.11;
  const parts = [
    [kit.mat(0x4f9a35, { roughness: 0.45 }), legs.map(([x, z]) => tube(0.475, M + 0.3, T - 0.3, x, z))],
    [kit.mat(0xeeb45c, { roughness: 0.55 }), [plate(2, 0.35).translate(0, T - 0.35, 0), ...legs.map(([x, z]) => tube(0.6, T - 1.2, T - 0.3, x, z))]],
    [kit.mat(0x26272a, { roughness: 0.55 }), [plate(1.4, 0.43), plate(2, 0.35).translate(0, M, 0), ...legs.map(([x, z]) => tube(0.6, M + 0.3, M + 1.2, x, z))]],
    [kit.mat(0xb9bdc4, { roughness: 0.35, metalness: 0.6 }), [...[-1.4, 1.4].map(x => new THREE.BoxGeometry(0.7, M - 0.43, 0.7).translate(x, (M + 0.43) / 2, -1.95)), ...[-2.4, 2.4].map(x => tube(0.14, T, B, x, -0.65))]],
    [kit.mat(0x7a3f96, { roughness: 0.4 }), [bar(-2.4, -0.65, -1, -2.15, B), bar(-1, -2.15, 1, -2.15, B), bar(1, -2.15, 2.4, -0.65, B)]],
  ];
  for (const [mat, list] of parts) {
    const flat = list.map(g => g.index ? g.toNonIndexed() : g), pos = [], nor = [];
    for (const f of FLOWERS) {
      const m = new THREE.Matrix4().makeRotationY(f.face).setPosition(f.x, 0, f.z);
      for (const g of flat) { const c = g.clone().applyMatrix4(m); for (const v of c.attributes.position.array) pos.push(v); for (const v of c.attributes.normal.array) nor.push(v); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true; kit.root.add(mesh);
  }
}

// Only elements at least partly between the middle and top rings score (10.5.2).
// The lowest POLLEN sits below the middle ring, so it does not count.
function scoringInFlower(list) {
  let y = 0;
  return list.filter(p => {
    const low = y; y += p.r * 2;
    return y > FLOWER_MID && low < FLOWER_TOP;
  });
}

// the CELL outline seen from its open end, from the pivot height
const HOUSE = [[-10, -2], [10, -2], [10, 6.5], [0, 12], [-10, 6.5]];

export default {
  id: 'biobuzz',
  name: 'BIOBUZZ',
  year: '2026–27',
  title: 'BIOBUZZ · 2026–27',
  manual: {
    label: '2026–2027 BIOBUZZ Competition Manual',
    url: 'https://ftc-resources.firstinspires.org/ftc/game/cm-html',
  },
  layout: { left: 'red', right: 'blue', allianceArea: { w: 97, d: 54 } },
  timing: { auto: 30, transition: 8, teleop: 120 },
  cues: [{ at: 60, label: 'FLOWER ownership unlocked — last 60 s' }, { at: 20, label: 'Final 20 seconds' }],
  capacity: 4,
  shooter: true,
  facts: [
    'Field ~144 × 144 in, tiles ~24 in; red ALLIANCE AREA on the left from the audience; columns A–C are red\'s side, D–F blue\'s (9.2, 9.5, G304).',
    'HIVE Structure in the field centre: frame 49.46 in wide × 38.95 in deep, pivot axis 43.95 in above the tiles; a red and a blue HIVE, each with 2 CELLS ~18.8 in apart; CELL opening ~20 × 14 × 12 in (9.6).',
    'Four FLOWERS on the perimeter wall: top opening ~4 in, ~21.5 in above the tiles; retrieval opening at the bottom (9.7).',
    'LOADING ZONE ~23 × 11 in against the wall next to each ALLIANCE AREA; GARDEN ~23 × 2 in in opposite corners (9.3).',
    'POLLEN: 40 yellow ~2.8 in balls (4 per FLOWER, 4 per GARDEN, 4 preloaded per robot). NECTAR: 8 red + 8 blue ~3.6 in balls (3 in each upward CELL, 5 per ALLIANCE AREA) (9.8, 10.3.1).',
    'Timing: AUTO 0:30, 8 s transition, TELEOP 2:00; FLOWER ownership unlocked at 1:00 (10.4, Table 9-1).',
    'Points: LEAVE 3 (AUTO); PARK in LOADING ZONE 5 / 5; HIVE TIP 20 / 20; element left in an upward CELL 2; FLOWER bottom-NECTAR bonus 5; element in an owned FLOWER 2 (only between the top and middle rings, 10.5.2); element in your GARDEN 1 (Table 10-2).',
    'RP: SWARM (LEAVE + PARK ≥ 16), POLLINATOR 1 (4 TIPS), POLLINATOR 2 (7 TIPS) for regional/other events (Table 10-3). Fouls: MINOR 5, MAJOR 20 (Table 10-4).',
    'NECTAR from the human player: one per HIVE TIP of that colour, or all remaining once 60 s or less are left (G426).',
  ],
  approximations: [
    'How many elements make a HIVE tip is NOT a number in the manual (it is a physical tip). The simulator tips a HIVE when its upward CELL holds 6 elements. How it then falls is calculated: slow start, faster fall, a knock on the damper, and the balls roll out by themselves. The weights and the damper are our estimates.',
    'POLLEN and NECTAR fly, spin, bounce and roll by calculated physics (gravity, air, grip). The manual gives their size, not their weight or bounce, so those numbers are our estimates. The holes are drawn, not counted from the real balls.',
    'FLOWER, LOADING ZONE and GARDEN positions were measured off the manual figures (Figure 9-2, 10-2), not from written coordinates.',
    'HIVE geometry is simplified: CELLS are the manual\'s shape and spacing, the tilt angle is read off a figure; the frame plane is treated as solid for driving.',
    'The manual defines no launch zone. The simulator lets you launch only from your own half of the field (red: the left half, blue: the right half), within 80 in of your HIVE and from the side its raised CELL opens to. A CELL is open only at its outer end (Figures 9-7, 9-9), so after a HIVE TIP you shoot from the other end of the field.',
    'A shot that lands while the HIVE is still swinging bounces off and does not count (the manual warns that launching at a tipping HIVE may stop the TIP, 10.5.1).',
    'Start positions are practice positions that follow G304 (own side, touching the wall, outside the LOADING ZONE).',
  ],
  notSimulated: [
    'Fouls (e.g. NECTAR into a FLOWER before 1:00). Opponents and a partner that score are only in Quick match, Online, Career and Tournament.',
    'Real ball physics in the HIVE and FLOWERS; FLOWER contents stack in the order you score them.',
  ],
  controls: [
    'Intake (F): pick up POLLEN/NECTAR in front of the robot (max 4). Facing a FLOWER\'s bottom, take POLLEN out of the retrieval opening. In your LOADING ZONE the human player gives you NECTAR when it is unlocked.',
    'Score (G): on your own half, within 80 in of your HIVE, on the side its raised CELL opens to → launch one element into the CELL (the turret does the aiming). After a HIVE TIP, go to the other end. Facing a FLOWER in the last 60 s → drop an element in.',
    'Drop (H): into the FLOWER you are facing (last 60 s), or on the floor (e.g. into your GARDEN).',
  ],

  build(kit) {
    kit.base(this.layout);
    kit.zone('loadred', [[-H, -47], [-H + 11, -47], [-H + 11, -24], [-H, -24]], { color: COLORS.red, opacity: 0.2, label: 'LOADING ZONE' });
    kit.zone('loadblue', [[H - 11, 24], [H, 24], [H, 47], [H - 11, 47]], { color: COLORS.blue, opacity: 0.2, label: 'LOADING ZONE' });
    kit.zone('gardenred', [[-H, H - 2], [-H + 23, H - 2], [-H + 23, H], [-H, H]], { color: COLORS.red, opacity: 0.4, label: 'RED GARDEN' });
    kit.zone('gardenblue', [[H - 23, -H], [H, -H], [H, -H + 2], [H - 23, -H + 2]], { color: COLORS.blue, opacity: 0.4, label: 'BLUE GARDEN' });
    // HIVE frame: two triangular frames joined by a crossbar at the apex
    const hw = FRAME_W / 2, hd = FRAME_D / 2;
    for (const sx of [-1, 1]) {
      kit.pipe([sx * hw, 0, -hd], [sx * hw, PIVOT_Y + 2, 0], 0.9, 0x8a9099);
      kit.pipe([sx * hw, 0, hd], [sx * hw, PIVOT_Y + 2, 0], 0.9, 0x8a9099);
      kit.collidePoly(boxPoly(sx * hw, 0, 2, FRAME_D), 'HIVE frame');
    }
    kit.pipe([-hw, PIVOT_Y + 2, 0], [hw, PIVOT_Y + 2, 0], 0.8, 0xd4ff1a);
    kit.label('HIVE', 0, PIVOT_Y + 12, 0, { size: 4 });
    // FLOWERS
    buildFlowers(kit);
    for (const f of FLOWERS) {
      kit.world.addCircle(f.x, f.z, 3.4, 'FLOWER');
      kit.label('FLOWER', f.x, 28, f.z, { size: 2.6 });
    }
    return {
      startPoses: [
        { alliance: 'red', label: 'Red · left wall, centre', x: -H + 9, z: 6, h: -Math.PI / 2 },
        { alliance: 'red', label: 'Red · left wall, audience end', x: -H + 9, z: 50, h: -Math.PI / 2 },
        { alliance: 'blue', label: 'Blue · right wall, centre', x: H - 9, z: -6, h: Math.PI / 2 },
        { alliance: 'blue', label: 'Blue · right wall, rear end', x: H - 9, z: -50, h: Math.PI / 2 },
      ],
      checkpoints: [[-45, 45], [-45, -45], [0, -45], [45, -45], [45, 45], [0, 45]],
      parkZone: { red: 'loadred', blue: 'loadblue' },
    };
  },

  createRules(ctx) {
    const { kit, pieces, match } = ctx;
    const st = {};
    const own = r => (r && r.side) || ctx.alliance; // robots in a versus match carry their own side
    const ball = (type, x, z, y) => pieces.add({
      kind: 'ball' + (type === 'pollen' ? POLLEN : NECTAR),
      color: type === 'pollen' ? 0xffd21a : COLORS[type.split('-')[1]],
      type, x, z, y, r: (type === 'pollen' ? POLLEN : NECTAR) / 2,
    });
    const hives = {};

    function buildHive(a) {
      if (hives[a]) kit.root.remove(hives[a].group);
      const g = new THREE.Group(); g.position.set(HIVE_X[a], PIVOT_Y, 0);
      const solid = kit.mat(COLORS[a], { roughness: 0.4 }), pane = new THREE.MeshStandardMaterial({ color: COLORS[a], transparent: true, opacity: 0.3, roughness: 0.2, side: THREE.DoubleSide, depthWrite: false });
      // A CELL is a house-shaped tube (20 wide, 14 tall, 12 deep). Its back is towards the pivot and it
      // is open at the outer end, so the raised CELL opens up and outwards (Figures 9-7, 9-9).
      const cells = [-1, 1].map(sz => {
        const c = new THREE.Group(); c.position.set(0, 0, sz * CELL_Z);
        const out = sz * CELL_D / 2, v = (p, z) => new THREE.Vector3(p[0], p[1], z), tri = [];
        HOUSE.forEach((p, i) => {
          const q = HOUSE[(i + 1) % 5];
          tri.push(v(p, -out), v(q, -out), v(q, out), v(p, -out), v(q, out), v(p, out)); // side
          if (i > 0 && i < 4) tri.push(v(HOUSE[0], -out), v(p, -out), v(q, -out));      // back wall
        });
        const shell = new THREE.BufferGeometry().setFromPoints(tri); shell.computeVertexNormals();
        c.add(new THREE.Mesh(shell, pane));
        const floor = new THREE.Mesh(new THREE.BoxGeometry(20, 0.5, CELL_D), solid); floor.position.y = HOUSE[0][1] - 0.2; floor.castShadow = true; c.add(floor);
        const edges = []; for (const z of [-out, out]) HOUSE.forEach((p, i) => edges.push([v(p, z), v(HOUSE[(i + 1) % 5], z)])); HOUSE.forEach(p => edges.push([v(p, -out), v(p, out)]));
        const bars = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.55, 0.55, 1, 8), solid, edges.length), m = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
        edges.forEach(([p, q], i) => { const d = q.clone().sub(p), l = d.length(); bars.setMatrixAt(i, m.compose(p.clone().add(q).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(up, d.normalize()), new THREE.Vector3(1, l + 0.6, 1))); });
        bars.castShadow = true; c.add(bars);
        g.add(c); return c;
      });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(3, 1.6, CELL_SPACING + 1), kit.mat(0x333333));
      beam.position.y = -1; g.add(beam);
      kit.root.add(g);
      hives[a] = { group: g, cells, up: a === 'red' ? 1 : 0, contents: [[], []], angle: a === 'red' ? -TILT : TILT, vel: 0, swing: 0, spillIdx: null };
      g.rotation.x = hives[a].angle;
    }

    // the middle of a CELL's opening, at its outer end
    function cellMouth(a, idx) {
      hives[a].group.updateMatrixWorld();
      const v = hives[a].cells[idx].localToWorld(new THREE.Vector3(0, 4, (idx ? 1 : -1) * CELL_D / 2)); return [v.x, v.y, v.z];
    }

    // elements rest in rows against the back wall, starting at the ALLIANCE side (10.3.1)
    function layoutCell(a, idx) {
      const hv = hives[a], sz = idx ? 1 : -1, side = a === 'red' ? -1 : 1;
      hv.contents[idx].forEach((p, i) => {
        hv.cells[idx].add(p.mesh);
        p.mesh.position.set(side * (7.8 - (i % 5) * 3.7), HOUSE[0][1] + p.r, sz * slotZ(i));
      });
    }
    const slotZ = i => -CELL_D / 2 + 2 + Math.floor(i / 5) * 3.7, FALL = 386, SLOPE = FALL * 0.6; // a hollow ball rolls down a slope at 3/5 of a slide
    // a ball that just flew in: it drops to the floor of the CELL, rolls down to the back wall and comes to rest
    function settle(a, dt) {
      const hv = hives[a], idx = hv.up, sz = idx ? 1 : -1, side = a === 'red' ? -1 : 1;
      hv.contents[idx].forEach((p, i) => {
        const c = p.cell; if (!c) return;
        const m = p.mesh.position, low = HOUSE[0][1] + p.r, tx = side * (7.8 - (i % 5) * 3.7), tz = slotZ(i), z0 = m.z;
        c.vy -= FALL * dt; m.y += c.vy * dt; if (m.y < low) { m.y = low; c.vy = c.vy < -20 ? -c.vy * 0.38 : 0; }
        c.vz += SLOPE * Math.sin(hv.angle) * sz * dt; let z = m.z * sz + c.vz * dt; if (z < tz) { z = tz; c.vz = c.vz < -5 ? -c.vz * 0.35 : 0; }
        m.z = z * sz; m.x += (tx - m.x) * Math.min(1, dt * 6); p.mesh.rotateX((m.z - z0) / p.r);
        if (z - tz < 0.03 && !c.vz && !c.vy && Math.abs(tx - m.x) < 0.05) p.cell = null;
      });
    }

    function tip(a) {
      const hv = hives[a];
      const spillIdx = hv.up;
      hv.up = 1 - hv.up;
      if (hv.spillIdx != null) spill(a, 0, true);
      hv.swing = 3;                           // more than 0 while the HIVE is moving: shots that land now bounce off
      hv.spillIdx = spillIdx;                 // that CELL pours out once it points down
      hv.load = hv.contents[spillIdx].length; hv.contents[spillIdx].forEach(p => { p.cell = null; p.pour = 0; p.slip = 0.85 + Math.random() * 0.3; });
      st.tips[a]++;
      st.nectarUnlocked[a]++;
      ctx.pop(a === ctx.alliance ? 'HIVE TIP +20' : `${a} HIVE TIP`);
      ctx.sfx.unlock();
    }

    // the balls roll down the tilted CELL, leave it at the open end and fall
    function spill(a, dt, now) {
      const hv = hives[a], idx = hv.spillIdx, sz = idx ? 1 : -1, sin = Math.sin(hv.angle), cos = Math.cos(hv.angle), list = hv.contents[idx];
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i], m = p.mesh.position, pull = SLOPE * sin * sz; // more than 0: the open end is lower
        if (pull > 12) p.pour += (pull - 6) * p.slip * dt; else p.pour = Math.max(0, p.pour - 40 * dt);
        m.y = Math.max(HOUSE[0][1] + p.r, m.y - 60 * dt); m.z += p.pour * sz * dt; p.mesh.rotateX(p.pour * sz * dt / p.r);
        if (m.z * sz < CELL_D / 2 && !now) continue;
        list.splice(i, 1); pieces.group.attach(p.mesh); p.locked = false; p.held = false;
        p.x = p.rx = m.x; p.y = m.y; p.z = p.rz = m.z;
        // its own speed along the CELL, and the speed of the swinging CELL
        p.vx = (Math.random() - 0.5) * 8; p.vy = -sin * sz * p.pour - hv.vel * p.z; p.vz = cos * sz * p.pour + hv.vel * (p.y - PIVOT_Y);
        p.w = [p.pour * sz / p.r, 0, 0];
      }
      if (!list.length) hv.spillIdx = null;
    }

    // a shot that hits the edge, or a HIVE that is still moving: it bounces off that surface (facing nx, ny, nz)
    function bounce(a, p, nx, ny, nz) {
      pieces.group.attach(p.mesh); p.locked = false; p.held = false;
      const d = Math.hypot(nx, ny, nz); [p.vx, p.vy, p.vz] = p.hit || [0, -60, 0];
      touch(p, nx / d, ny / d, nz / d, 0.45, 0.3, [0, 0, hives[a].vel * -6]); p.vz += Math.sign(nz || p.z || 1) * 8;
      p.mesh.position.set(p.x, p.y, p.z);
    }
    // the FLOWER the robot's front is at (its real front, also while a turret aims elsewhere)
    function flowerAt(robot) {
      const h = robot.bodyH ?? robot.h, d = robot.size / 2 + 5, fx = robot.x - Math.sin(h) * d, fz = robot.z - Math.cos(h) * d;
      return FLOWERS.findIndex(f => Math.hypot(f.x - fx, f.z - fz) < 9);
    }
    const flowerOpen = () => match.kind !== 'match' || match.teleopLeft <= 60;
    // Only a robot past the raised CELL's open end can score: a lob drops into the tilted opening.
    // From the tipped-down side the shot would hit the back of the CELL.
    const inFront = (robot, idx, mz) => (robot.z - mz) * (idx ? 1 : -1) > 0;
    function hiveAim(robot) {
      const a = own(robot), hv = hives[a], name = a.toUpperCase() + ' HIVE';
      const [mx, my, mz] = cellMouth(a, hv.up), d = dist(robot, mx, mz), end = hv.up ? 'audience' : 'rear';
      if (!ownHalf(robot, a)) return { state: 'zone', text: `Go to your own half (${a === 'red' ? 'left' : 'right'} of the centre line)` };
      if (!inFront(robot, hv.up, mz)) return { state: 'zone', text: `Go to the ${end} side: the raised CELL opens there` };
      const range = robot.perk ? robot.perk.range : 80;
      if (d > range) return { state: 'zone', text: `Get within ${range} in of the ${name} (${Math.round(d)} in now)` };
      const from = [robot.x, 16, robot.z], to = [mx, my, mz];
      const arc = lob(from, to).at;
      const e = angleTo(robot, mx, mz);
      if (e > 0.3) return { state: 'aim', text: `Face the ${name}'s raised CELL (${Math.round(e * 180 / Math.PI)}° off)`, arc };
      if (hv.swing > 0) return { state: 'aim', text: `Wait: the ${name} is still swinging`, arc };
      return { state: 'ready', text: `Ready · ${Math.round(d)} in to the ${name}`, arc };
    }
    function toFlower(robot, fi) {
      const f = FLOWERS[fi];
      const p = robot.held.find(q => q.type.startsWith('nectar')) ? takeHeld(robot, q => q.type.startsWith('nectar')) : takeHeld(robot);
      pieces.flyTo(p, [f.x, 23, f.z], { lob: 3, done: () => {
        p.locked = true; st.flowers[fi].push(p);
        p.x = f.x; p.z = f.z; p.fall = 0; p.mesh.position.set(p.x, p.y, p.z);
      } });
      return null;
    }
    const ownHalf = (robot, a) => (a === 'red' ? robot.x < 0 : robot.x > 0);
    // points a robot gets at the end of a period
    function endRobot(robot, period) {
      const a = own(robot), park = ctx.fractionIn(robot, kit.zones['load' + a]) > 0, from = robot.startAt;
      if (period === 'AUTO') {
        const touchingWall = robot.poly().some(([x, z]) => Math.abs(x) > H - 0.6 || Math.abs(z) > H - 0.6);
        if (!touchingWall && from && Math.hypot(robot.x - from.x, robot.z - from.z) > 3) match.add('LEAVE', 3, 'AUTO', a);
        if (park) match.add('PARK: LOADING ZONE', 5, 'AUTO', a);
      } else if (park) match.add('PARK: LOADING ZONE', 5, 'TELEOP', a);
    }
    // points an alliance gets for what is left on the field at the end
    function endField(a) {
      const inCell = hives[a].contents[hives[a].up].length;
      if (inCell) match.add(`Elements left in upward CELL (${inCell})`, inCell * 2, 'TELEOP', a);
      st.flowers.forEach((all, i) => {
        const list = scoringInFlower(all);
        const nect = list.filter(p => p.type.startsWith('nectar'));
        if (!nect.length) return;
        const top = nect[nect.length - 1], bottom = nect[0];
        if (top.type === 'nectar-' + a) match.add(`FLOWER ${FLOWERS[i].id}: owned, ${list.length} elements`, list.length * 2, 'TELEOP', a);
        if (bottom.type === 'nectar-' + a) match.add(`FLOWER ${FLOWERS[i].id}: bottom NECTAR bonus`, 5, 'TELEOP', a);
      });
      const g = pieces.free().filter(p => pieceTouchesZone(p, kit.zones['garden' + a])).length;
      if (g) match.add(`GARDEN (${g})`, g, 'TELEOP', a);
    }

    return {
      setup() {
        buildHive('red'); buildHive('blue');
        st.tips = { red: 0, blue: 0 };
        st.nectarPool = { red: 5, blue: 5 };
        st.nectarUnlocked = { red: 0, blue: 0 };
        st.flowers = FLOWERS.map(() => []);
        // 4 POLLEN in each FLOWER
        FLOWERS.forEach((f, i) => { for (let k = 0; k < 4; k++) { const p = ball('pollen', f.x, f.z, 1.4 + k * 2.8); p.locked = true; st.flowers[i].push(p); } });
        // 4 POLLEN in each GARDEN, in a line from the corner nearest that ALLIANCE AREA
        for (let k = 0; k < 4; k++) { ball('pollen', -H + 1.6 + k * 2.9, H - 1.6); ball('pollen', H - 1.6 - k * 2.9, -H + 1.6); }
        // 3 NECTAR in each upward CELL of the matching colour
        for (const a of ['red', 'blue']) {
          const hv = hives[a];
          for (let k = 0; k < 3; k++) { const p = ball('nectar-' + a, 0, 0); p.locked = true; hv.contents[hv.up].push(p); }
          layoutCell(a, hv.up);
        }
      },

      preload(robot, partner) { for (let k = 0; k < 4; k++) holdPiece(robot, ball('pollen', robot.x, robot.z)); robot.startAt = { x: robot.x, z: robot.z }; },

      tick(dt) {
        for (const a of ['red', 'blue']) {
          const hv = hives[a]; if (!hv) continue;
          const dir = hv.up === 1 ? -1 : 1, n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n;
          for (let i = 0; i < n; i++) {
            if (hv.swing > 0) { // tipping: slow at first, then it falls over and knocks against the damper
              const o = { x: hv.angle * dir, v: hv.vel * dir }, left = hv.spillIdx == null ? 0 : hv.contents[hv.spillIdx].length / (hv.load || 1);
              const hit = seesaw(o, 8 * left, h, TILT); hv.angle = o.x * dir; hv.vel = o.v * dir;
              if (hit > 1) ctx.sfx.bump(); hv.swing = hit && !o.v ? 0 : Math.max(0, hv.swing - h);
            } else { // at rest on the soft damper: the raised CELL sinks a little as it fills, and every hit rocks it
              hv.vel += ((dir * (TILT - hv.contents[hv.up].length * 0.014) - hv.angle) * 60 - hv.vel * 7) * h; hv.angle += hv.vel * h;
            }
            if (hv.spillIdx != null) { hv.group.rotation.x = hv.angle; spill(a, h); }
            settle(a, h);
          }
          hv.group.rotation.x = hv.angle;
        }
        // balls in a FLOWER fall onto the one below, also when a robot takes one out at the bottom
        for (const list of st.flowers || []) { let y = 0; for (const p of list) {
          const rest = Math.min(23, y + p.r); y += p.r * 2; if (p.y <= rest && !p.fall) { if (p.y < rest) { p.y = rest; p.mesh.position.y = rest; } continue; }
          p.fall = (p.fall || 0) - FALL * dt; p.y += p.fall * dt; if (p.y <= rest) { p.y = rest; p.fall = p.fall < -20 ? -p.fall * 0.3 : 0; } p.mesh.position.set(p.x, p.y, p.z);
        } }
      },

      // for the SHOOT button, the status text and the dotted flight line
      aim(robot) {
        if (!robot.held.length) return { state: 'empty', text: 'Nothing to launch: pick up POLLEN or NECTAR' };
        const s = hiveAim(robot);
        return s.state !== 'ready' && flowerOpen() && flowerAt(robot) >= 0 ? { state: 'ready', text: 'Ready · drop into the FLOWER' } : s;
      },

      // where a turret would point (used by Run my code)
      aimPoint(robot) { const a = own(robot), [x, , z] = cellMouth(a, hives[a].up); return [x, z]; },

      intake(robot) {
        const cap = robot.perk ? robot.perk.cap : 4;
        if (robot.held.length >= cap) return `The robot already holds ${cap} elements.`;
        const p = piecesInReach(robot, pieces)[0];
        if (p) { holdPiece(robot, p); return null; }
        // retrieval opening at the bottom of a FLOWER
        const [fx, fz] = robot.frontPoint(robot.size / 2 + 4);
        const fi = FLOWERS.findIndex(f => Math.hypot(f.x - fx, f.z - fz) < 7);
        if (fi >= 0) {
          const list = st.flowers[fi];
          const idx = list.findIndex(q => q.type === 'pollen');
          if (idx < 0) return 'No POLLEN left in this FLOWER.';
          const [q] = list.splice(idx, 1); q.locked = false; holdPiece(robot, q);
          return null;
        }
        const a = own(robot);
        if (ctx.fractionIn(robot, kit.zones['load' + a]) > 0) {
          const late = match.kind !== 'match' || match.teleopLeft <= 60;
          if (st.nectarPool[a] <= 0) return 'No NECTAR left in your ALLIANCE AREA.';
          if (!late && st.nectarUnlocked[a] <= 0) return 'NECTAR comes in one per HIVE TIP, or all of it once 60 s or less remain (G426).';
          if (!late) st.nectarUnlocked[a]--;
          st.nectarPool[a]--;
          holdPiece(robot, ball('nectar-' + a, robot.x, robot.z));
          return `Human player passed NECTAR in (${st.nectarPool[a]} left).`;
        }
        return 'Nothing to pick up in front of the intake.';
      },

      score(robot, alt) {
        const a = own(robot);
        if (!robot.held.length) return 'Not holding POLLEN or NECTAR.';
        // the HIVE comes first when it is lined up; Drop (H) always means the FLOWER you are facing
        const fi = flowerAt(robot), s = hiveAim(robot);
        if (fi >= 0 && flowerOpen() && (alt || s.state !== 'ready')) return toFlower(robot, fi);
        if (alt) { const p = takeHeld(robot); dropPiece(robot, pieces, p); return null; }
        if (fi >= 0 && s.state !== 'ready') return `FLOWER scoring starts when 1:00 remains. For the HIVE: ${s.text}.`;
        const hv = hives[a];
        if (s.state !== 'ready' && !(s.state === 'aim' && hv.swing > 0 && s.text.startsWith('Wait'))) return s.text + '.';
        const [mx, my, mz] = cellMouth(a, hv.up);
        const p = takeHeld(robot);
        const period = match.scorePeriod;
        const cellIdx = hv.up;
        hv.air = (hv.air || 0) + 1; // shots on their way
        // no launcher is perfect: shots spread more from far away and while driving
        const wide = 0.35 + dist(robot, mx, mz) * 0.017 + Math.hypot(robot.vx, robot.vz) * 0.014, rnd = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) * 1.73 * wide;
        const ex = rnd(), ez = rnd(), out = Math.abs(ex) > 10 - p.r || Math.abs(ez) > 7 - p.r; // the opening is about 20 x 14 in
        pieces.flyTo(p, [mx + ex, my + (out ? 2 : 0), mz + ez], { lob: 9, done: () => {
          hv.air = Math.max(0, hv.air - 1);
          if (out) { bounce(a, p, Math.abs(ex) > 10 - p.r ? Math.sign(ex) : 0, 0.7, Math.abs(ez) > 7 - p.r ? Math.sign(ez) : 0); if (a === ctx.alliance) ctx.pop('Off the edge'); return; }
          hv.vel += (cellIdx ? 1 : -1) * 0.2 * (p.r / 1.4) ** 2; // the hit rocks the HIVE, a heavier ball more
          if (hv.up !== cellIdx || hv.swing > 0) { bounce(a, p, 0, 0.5, cellIdx ? 0.87 : -0.87); if (a === ctx.alliance) ctx.pop('Bounced off the moving HIVE'); return; }
          p.locked = true;
          hv.contents[cellIdx].push(p); hv.cells[cellIdx].attach(p.mesh); p.cell = { vy: p.hit[1] * 0.5, vz: p.hit[2] * (cellIdx ? 0.5 : -0.5) };
          if (hv.up === cellIdx && hv.contents[cellIdx].length >= TIP_AT) { tip(a); match.add('HIVE TIP', 20, period, a); }
        } });
        return null;
      },

      periodEnd(period, robot) { endRobot(robot, period); if (period !== 'AUTO') endField(own(robot), period); },
      // versus matches: every robot, then each alliance's part of the field
      versusEnd(period, robots) { robots.forEach(r => endRobot(r, period)); if (period !== 'AUTO') ['red', 'blue'].forEach(a => endField(a, period)); },

      rankingPoints(side) {
        const swarm = (side && side !== ctx.alliance ? match.opp : match.log).filter(e => /LEAVE|PARK/.test(e.label)).reduce((s, e) => s + e.pts, 0);
        const t = st.tips[side || own()];
        return [
          { name: 'SWARM RP', got: swarm >= 16, detail: `LEAVE + PARK ${swarm} / 16` },
          { name: 'POLLINATOR 1 RP', got: t >= 4, detail: `HIVE TIPS ${t} / 4` },
          { name: 'POLLINATOR 2 RP', got: t >= 7, detail: `HIVE TIPS ${t} / 7` },
        ];
      },

      // for AI robots: what is where (positions are where the robot should go)
      scout(a) {
        return {
          mouth: hives[a].up, count: hives[a].contents[hives[a].up].length, air: hives[a].air || 0, flowers: FLOWERS.map((f, i) => ({ x: f.x, z: f.z, i, pollen: st.flowers[i].filter(p => p.type === 'pollen').length, top: (st.flowers[i].filter(p => p.type.startsWith('nectar')).pop() || {}).type })),
          load: a === 'red' ? [-H + 9, -35] : [H - 9, 35], nectar: st.nectarPool[a], given: st.nectarUnlocked[a],
          garden: p => pieceTouchesZone(p, kit.zones['garden' + a]),
        };
      },
      // the parts of the game an online guest or a replay needs (live.js)
      netState() { return ['red', 'blue'].flatMap(a => [hives[a].up, Math.round(hives[a].angle * 1000), Math.round(hives[a].swing * 100), hives[a].contents[hives[a].up].length, st.tips[a], st.nectarPool[a]]); },
      netApply(n) {
        ['red', 'blue'].forEach((a, i) => {
          const hv = hives[a], v = n.slice(i * 6, i * 6 + 6); if (!hv) return;
          hv.up = v[0] ? 1 : 0; hv.angle = v[1] / 1000; hv.swing = v[2] / 100; hv.shown = v[3]; st.tips[a] = v[4]; st.nectarPool[a] = v[5]; hv.group.rotation.x = hv.angle;
        });
      },
      netPiece: t => ball(t === 'r' ? 'nectar-red' : t === 'b' ? 'nectar-blue' : 'pollen', 0, 0),

      hud() {
        const a = own(), hv = hives[a];
        return [
          `HIVE: ${hv.shown ?? hv.contents[hv.up].length}/${TIP_AT} in upward CELL · TIPS ${st.tips[a]}`,
          `Held ${ctx.robot.held.length}/4 · NECTAR in ALLIANCE AREA ${st.nectarPool[a]}`,
        ];
      },
    };
  },
};
