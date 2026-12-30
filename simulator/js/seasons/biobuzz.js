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
// Measured from the official FIELD CAD, inches from the pivot with the HIVE level: a CELL runs from 9.44 to 21.46
const CELL_D = 12.02, CELL_Z = 15.45, FLOOR = -1.45; // CELL depth, its centre from the pivot, and its inside floor
const TILT = Math.PI / 6;              // a resting HIVE leans 30 degrees
const HIVE_X = { red: -12.75, blue: 12.75 };
const TIP_AT = 6;                      // SIMULATOR ASSUMPTION: elements in the upward CELL that make the HIVE tip
const FLOWER_MID = 3.55, FLOWER_TOP = 21.5; // middle ring and top ring heights (Figure 9-12)
// FLOWER positions on the wall (measured from Figure 10-2; approximate)
const FLOWERS = [
  { id: 'rear', x: -24, z: -H + 3.5, face: 0 },
  { id: 'right', x: H - 3.5, z: -24, face: -Math.PI / 2 },
  { id: 'aud', x: 24, z: H - 3.5, face: Math.PI },
  { id: 'left', x: -H + 3.5, z: 24, face: Math.PI / 2 },
];

// many shapes as one mesh, so they take one draw call
function joined(list, mat, at = [new THREE.Matrix4()]) {
  const pos = [], nor = [], flat = list.map(g => g.index ? g.toNonIndexed() : g);
  for (const m of at) for (const g of flat) { const c = g.clone().applyMatrix4(m); for (const v of c.attributes.position.array) pos.push(v); for (const v of c.attributes.normal.array) nor.push(v); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true; return mesh;
}
// a closed outline with rounded corners, from [x, y, corner radius]
function rounded(pts) {
  return pts.flatMap(([x, y, r], i) => {
    if (!r) return [new THREE.Vector2(x, y)];
    const c = new THREE.Vector2(x, y), leg = q => { const d = new THREE.Vector2(q[0], q[1]).sub(c).normalize(); return d; };
    const a = leg(pts.at(i - 1)), b = leg(pts[(i + 1) % pts.length]), cut = r / Math.tan(Math.acos(a.dot(b)) / 2);
    return new THREE.QuadraticBezierCurve(c.clone().addScaledVector(a, cut), c, c.clone().addScaledVector(b, cut)).getPoints(6);
  });
}
const slab = (outline, depth, holes = []) => { const s = new THREE.Shape(outline); holes.forEach(h => s.holes.push(new THREE.Path(h))); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 12 }); };
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const rod = (a, b, r, sides = 12) => { // a round bar, or a square one with sides = 4
  const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p), l = d.length(), g = sides === 4 ? new THREE.BoxGeometry(r * 2, l, r * 2) : new THREE.CylinderGeometry(r, r, l, sides);
  return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...p.add(q).multiplyScalar(0.5).toArray());
};

// rounded corners that shade smoothly, while real edges stay sharp
function smooth(g) {
  g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position.array, n = g.attributes.normal.array, at = new Map(), out = new Float32Array(n.length);
  for (let i = 0; i < p.length; i += 3) { const k = Math.round(p[i] * 500) + ',' + Math.round(p[i + 1] * 500) + ',' + Math.round(p[i + 2] * 500); (at.get(k) || at.set(k, []).get(k)).push(i); }
  for (const l of at.values()) for (const i of l) { let x = 0, y = 0, z = 0; for (const j of l) if (n[i] * n[j] + n[i + 1] * n[j + 1] + n[i + 2] * n[j + 2] > 0.8) { x += n[j]; y += n[j + 1]; z += n[j + 2]; } const d = Math.hypot(x, y, z) || 1; out[i] = x / d; out[i + 1] = y / d; out[i + 2] = z / d; }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3)); return g;
}
// one small part drawn many times. put = [x, y, z, direction it points in]. Low graphics leaves these out.
function repeated(kit, geo, mat, put) {
  const m = new THREE.InstancedMesh(geo, mat, put.length), o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0);
  put.forEach(([x, y, z, d, s = [1, 1, 1]], i) => { o.position.set(x, y, z); if (d.isQuaternion) o.quaternion.copy(d); else o.quaternion.setFromUnitVectors(up, new THREE.Vector3(...d).normalize()); o.scale.set(...s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  return fine(kit, m);
}
const fine = (kit, m) => { m.userData.fine = true; m.visible = kit.scene.userData.fine !== false; m.receiveShadow = true; m.computeBoundingSphere?.(); return m; };
let small = null;
function smallParts() { // screw heads with a hex socket, lock nuts, wing nuts, washers and cable ties
  if (small) return small;
  const merge = list => joined(list, null).geometry, hex = (r, n = 6) => Array.from({ length: n }, (_, i) => new THREE.Vector2(r * Math.cos(i * 2 * Math.PI / n), r * Math.sin(i * 2 * Math.PI / n)));
  const up = g => g.rotateX(-Math.PI / 2);
  return small = {
    head: merge([smooth(up(slab(hex(0.156, 14), 0.19, [hex(0.08)]))), up(new THREE.CircleGeometry(0.1, 6)).translate(0, 0.05, 0)]),
    nut: merge([up(slab(hex(0.215), 0.17, [hex(0.09, 8)])), smooth(new THREE.CylinderGeometry(0.15, 0.18, 0.08, 12, 1, true).translate(0, 0.21, 0)), new THREE.CylinderGeometry(0.088, 0.088, 0.26, 8).translate(0, 0.13, 0)]),
    washer: new THREE.CylinderGeometry(0.24, 0.24, 0.05, 14),
    wing: merge([new THREE.CylinderGeometry(0.15, 0.21, 0.24, 10).translate(0, 0.12, 0), ...[-1, 1].map(s => slab(rounded([[0.1, 0], [0.24, 0.05], [0.5, 0.36, 0.08], [0.4, 0.46, 0.08], [0.24, 0.3], [0.1, 0.22]]), 0.08).translate(0, 0, -0.04).rotateY(s < 0 ? Math.PI : 0))]),
    clip: merge([[0.1, 0.035, 0.71, 0, 0.1, 0], [0.1, 0.035, 0.71, 0, -0.1, 0], [0.1, 0.22, 0.035, 0, 0, 0.34], [0.1, 0.22, 0.035, 0, 0, -0.34]].map(b => box(...b))), // round the rim of a rib
    loop: merge([new THREE.TorusGeometry(0.4, 0.05, 5, 16).scale(0.82, 1.15, 1), box(0.14, 0.12, 0.13, 0.36, 0.1, 0)]), // round a churro and both skins
  };
}
const STEEL = kit => kit.mat(0x99a5af, { roughness: 0.32, metalness: 0.75 }), ALU = kit => kit.mat(0xd2d5d9, { roughness: 0.36, metalness: 0.62 }), BLACK = kit => kit.mat(0x26272a, { roughness: 0.5 });
const RIB = { red: 0xf2100c, blue: 0x1224ee }, TIE = { red: 0xdd5027, blue: 0x1a50b0 }; // colours from the CAD, a little softer
// clear plastic: you see through it from the front, and it turns milky and shiny at a flat angle
function plastic() {
  const m = new THREE.MeshStandardMaterial({ color: 0xb9c0c6, transparent: true, opacity: 0.12, roughness: 0.2, depthWrite: false });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float edge = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 2.5);
    diffuseColor.a = min(0.55, mix(opacity, 0.42, edge) + dot(reflectedLight.directSpecular + reflectedLight.indirectSpecular, vec3(0.15)));
    outgoingLight = min(outgoingLight, vec3(0.75));
    #include <opaque_fragment>`); };
  return m;
}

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
    kit.root.add(joined(list, mat, FLOWERS.map(f => new THREE.Matrix4().makeRotationY(f.face).setPosition(f.x, 0, f.z))));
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

// ---- the HIVE, drawn from sizes measured in the official FIELD CAD (no CAD shapes are used) ----
// the CELL outline seen from its open end, from the pivot height; `by` moves it inwards
const house = by => { const w = 10.5 - by, low = -1.88 + by, top = 13.33 - by * 1.19, side = top - w * 0.643, r = 1.5 - by * 0.6; return [[-w, low, r], [w, low, r], [w, side, r], [0, top, 1.1], [-w, side, r]]; };
// AprilTags 30 to 45 of the 36h11 family, as the manual shows them: 6 x 6 squares, 4 squares per digit
const TAG36 = '6e0c5d527 5bc567bb4 1e6302bc2 8ac7d046a a65fe2326 5400eb616 f7a066836 2dd0afdf6 3b9cb60b1 ad6a1caf9 93b62efb5 bb210d93d dee55094b a0cd1479b 2a23abb27 4f67f4b5f'.split(' ');
const CLUSTERS = [['RED SCORING', 30, '#c01f2e'], ['RED AUDIENCE', 34, '#c01f2e'], ['BLUE AUDIENCE', 38, '#1f56b8'], ['BLUE SCORING', 42, '#1f56b8']];
let tagTex = null;
function tagTexture() { // the four stickers below each other, 17 x 5 in each (Figure 9-15)
  if (tagTex) return tagTex;
  const c = document.createElement('canvas'), U = 48, x = c.getContext('2d'); c.width = 17 * U; c.height = 20 * U; x.scale(U, U);
  CLUSTERS.forEach(([name, id, color], k) => {
    x.save(); x.translate(8.5, k * 5); x.fillStyle = '#fff'; x.fillRect(-8.5, 0, 17, 5); x.fillStyle = color; x.fillRect(-8.5, 4.5, 17, 0.5);
    x.font = 'bold 0.17px Arial, sans-serif'; x.textAlign = 'center';
    [-6.5, -2.75, 2.75, 6.5].forEach((mid, i) => {
      const s = 3.25 / 8, bits = [...TAG36[id + i - 30]].flatMap(h => [8, 4, 2, 1].map(b => parseInt(h, 16) & b)).reverse();
      x.fillStyle = '#0b0b0b'; x.fillRect(mid - 1.625, 0.625, 3.25, 3.25); x.fillText('ID: ' + (id + i), mid, 4.8);
      x.fillStyle = '#fff'; bits.forEach((b, j) => { if (b) x.fillRect(mid - 1.625 + (1 + j % 6) * s, 0.625 + (1 + (j / 6 | 0)) * s, s + 0.01, s + 0.01); });
    });
    x.fillStyle = '#0b0b0b'; x.fillText(name, -4.6, 4.7); x.fillText('Tag family: 36h11', -4.6, 4.9); x.restore();
  });
  tagTex = new THREE.CanvasTexture(c); tagTex.colorSpace = THREE.SRGBColorSpace; tagTex.anisotropy = 8; return tagTex;
}
// one HIVE around its pivot: 5 meshes, and 6 more with its small parts. sz = -1 is the scoring side, 1 the audience side.
function hiveShapes(kit, a) {
  const col = [], skin = [], metal = [], black = [], tags = [], rim = p => rounded(house(p)), heads = [], nuts = [], washers = [], wings = [], clips = [], loops = [];
  const RIM = [[0, 12.94], ...[-1, 1].flatMap(s => [[0.94, -1.7], [2.24, -1.7], [5.37, -1.7], [8.5, -1.7], [10.3, 0.11], [10.3, 2.74], [10.3, 5.36], [9.29, 7.24], [7.29, 8.5], [5.2, 9.84], [2.69, 11.47]].map(([x, y]) => [s * x, y]))]; // the small holes round a rib
  const holes = RIM.map(([x, y]) => new THREE.Path().absarc(x, y, 0.1, 0, Math.PI * 2, true).getPoints(8));
  const wedge = () => slab([[-0.02, 0], [0.33, 0], [-0.02, 0.5]].map(q => new THREE.Vector2(...q)), 0.85).translate(0, 0, -0.425);
  for (const sz of [-1, 1]) {
    const put = (list, g) => { if (sz < 0) g.rotateY(Math.PI); list.push(g); }; // drawn for +z; the other end is turned round
    for (const [z0, dir] of [[21.46, -1], [9.44, 1]]) { // the two ribs: a flat ring with a lip, stiffeners and the clamp for the tube
      const at = d => dir < 0 ? z0 - d : z0;
      put(col, slab(rounded([[-10.5, -1.88, 1.5], [-3.7, -1.88], [-0.75, -2.97], [0.75, -2.97], [3.7, -1.88], [10.5, -1.88, 1.5], ...house(0).slice(2)]), 0.12, [rim(0.47), ...holes]).translate(0, 0, at(0.12)));
      put(col, smooth(slab(rim(0), 0.56, [rim(0.09)])).translate(0, 0, at(0.56)));
      put(col, smooth(slab(rim(0.33), 1, [rim(0.47)])).translate(0, 0, at(1)));
      const o = house(0.33); o.forEach((p, i) => { // stiffeners
        const q = o[(i + 1) % 5], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), n = Math.floor((l - 2.4) / 1.6);
        for (let k = 0; k <= n; k++) { const f = (l / 2 + (k - n / 2) * 1.6) / l; put(col, wedge().applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(dy / l, -dx / l, 0), new THREE.Vector3(0, 0, dir), new THREE.Vector3(-dx / l * dir, -dy / l * dir, 0)).setPosition(p[0] + dx * f, p[1] + dy * f, z0 + dir * 0.5))); }
      });
      const cz = z0 + dir; put(col, box(1.5, 0.27, 2, 0, -1.58, cz)); put(col, box(1.5, 0.25, 2, 0, -2.84, cz)); for (const s of [-1, 1]) put(col, box(0.24, 1.26, 2, s * 0.63, -2.34, cz));
      for (const s of [-1, 1]) put(col, rod([s * 9.65, 6.22, z0 + dir * 0.02], [s * 9.65, 6.22, z0 + dir * 0.85], 0.3));
    }
    for (const s of [-1, 1]) { // the two churros that hold the ribs apart, with cable ties
      const star = Array.from({ length: 24 }, (_, i) => { const r = i % 4 < 2 ? 0.215 : 0.165, q = (i + 0.5) * Math.PI / 12; return new THREE.Vector2(r * Math.cos(q), r * Math.sin(q)); }); // a churro has six grooves
      put(metal, slab(star, 10.5).translate(s * 9.65, 6.22, 10.2));
      for (const z of [12.65, 15.52, 18.4]) loops.push([sz * s * 9.75, 6.3, sz * z, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, s * sz > 0 ? 0 : Math.PI, 0))]);
      for (const [z, d] of [[9.64, -1], [21.26, 1]]) heads.push([s * 9.66, 6.22, sz * z, [0, 0, sz * d]]);
    }
    put(metal, box(1, 1, 16.75, 0, -2.21, 13.085)); put(black, box(1, 1, 0.12, 0, -2.21, 21.52));
    // clear skins, 0.06 in thick: a sheet round the sides (two pieces that meet at the churros), and one over the inner end
    put(skin, smooth(slab(rim(0.41), 11.76, [rim(0.47)])).translate(0, 0, 9.6));
    put(skin, slab(rim(0.03), 0.05).translate(0, 0, 9.39));
    // screws, nuts and the wing nut that hold the ribs on the tube
    for (const z of [10.69, 11.19, 19.71, 20.21]) { heads.push([sz * 0.76, -2.21, sz * z, [sz, 0, 0]]); if (z < 20) nuts.push([-sz * 0.76, -2.21, sz * z, [-sz, 0, 0]]); }
    for (let k = 0; k < 5; k++) washers.push([-sz * (0.87 + k * 0.0625), -2.21, sz * 20.21, [1, 0, 0], [1.55, 1, 1.55]]); wings.push([-sz * 1.16, -2.21, sz * 20.21, [-sz, 0, 0]]);
    // the cable ties that hold the inner skin on its rib
    for (const [x, y] of RIM) { const r = Math.abs(x) > 9.8 ? [Math.sign(x), 0] : y < 0 ? [0, -1] : x ? [Math.sign(x) * 0.54, 0.84] : [0, 1]; clips.push([sz * (x + r[0] * 0.11), y + r[1] * 0.11, sz * 9.73, [sz * r[0], r[1], 0]]); }
    const row = (a === 'red' ? [0, 1] : [3, 2])[(sz + 1) / 2], tag = new THREE.PlaneGeometry(17, 5); // under the CELL, its coloured edge towards the pivot
    const uv = tag.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (row + 1 - uv.getY(i)) / 4);
    const back = tag.clone().rotateX(-Math.PI / 2).translate(0, -1.5, 14.02), bu = back.attributes.uv; for (let i = 0; i < bu.count; i++) bu.setXY(i, 0.5, 0.99); put(tags, back); // plain white from above
    put(tags, tag.rotateX(Math.PI / 2).translate(0, -1.52, 14.02));
  }
  // the bent plates that join the two arms, and their dampers
  const half = [[1.16, 0.87], [4.7, -1.71], [6.4, -1.71], [6.89, -1.95], [6.89, -2.45], [6.5, -2.71], [4.23, -2.71], [1.35, -0.6], [0.95, -0.52], [0.7, -0.6], [0.45, -0.86]];
  const plate = [...half, ...half.map(([z, y]) => [-z, y]).reverse()].map(([z, y]) => new THREE.Vector2(-z, y)), hole = new THREE.Path().absarc(0, 0, 0.43, 0, Math.PI * 2).getPoints(16);
  for (const x of [-0.575, 0.505]) metal.push(slab(plate, 0.07, [hole]).rotateY(Math.PI / 2).translate(x, 0, 0));
  metal.push(rod([-0.75, 0, 0], [0.75, 0, 0], 0.22, 16)); for (const s of [-1, 1]) metal.push(smooth(rod([s * 0.52, 0, 0], [s * 0.62, 0, 0], 0.49, 20)), smooth(rod([s * 0.62, 0, 0], [s * 0.7, 0, 0], 0.32, 20))); // axle and its flanged bearings
  for (const s of [-1, 1]) {
    for (const [y, z] of [[0, 1.5], [-0.9, 2.74], [-1.79, 3.96], [-2.21, 4.96], [-2.21, 6.46]]) { heads.push([-0.57, y, s * z, [-1, 0, 0]]); nuts.push([0.57, y, s * z, [1, 0, 0]]); }
    black.push(rod([-0.5, 0, s * 1.5], [0.5, 0, s * 1.5], 0.187, 12));
    // damper: a holder clamped between the plates, square to the arm, with the damper through it
    const lean = new THREE.Matrix4().makeRotationX(s * 0.63).setPosition(0, -1.5, s * 3.25), P = g => black.push(g.applyMatrix4(lean));
    P(box(0.98, 1.5, 1.05, 0, 0, 0)); P(box(1.18, 0.1, 1.5, 0, 0.78, 0)); P(box(1.18, 0.1, 1.5, 0, -0.78, 0));
    P(smooth(new THREE.CylinderGeometry(0.33, 0.33, 0.5, 16).translate(0, 1.1, 0))); P(smooth(new THREE.CylinderGeometry(0.3, 0.33, 0.35, 16).translate(0, -1, 0))); P(smooth(new THREE.CylinderGeometry(0.15, 0.15, 0.45, 10).translate(0, -1.35, 0)));
  }
  const parts = [joined(col, kit.mat(RIB[a], { roughness: 0.42 })), joined(metal, ALU(kit)), joined(black, BLACK(kit)), joined(skin, plastic())];
  parts[3].castShadow = false; parts[3].renderOrder = 2;
  const pos = [], nor = [], uv = []; tags.forEach(g => { g = g.toNonIndexed(); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); });
  const tg = new THREE.BufferGeometry(); [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]].forEach(([n, v, k]) => tg.setAttribute(n, new THREE.Float32BufferAttribute(v, k)));
  const S = smallParts(), tie = kit.mat(TIE[a], { roughness: 0.5 });
  parts.push(repeated(kit, S.head, STEEL(kit), heads), repeated(kit, S.nut, STEEL(kit), nuts), repeated(kit, S.washer, ALU(kit), washers), repeated(kit, S.wing, ALU(kit), wings), repeated(kit, S.clip, tie, clips), repeated(kit, S.loop, tie, loops));
  parts.push(new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ map: tagTexture(), color: 0xc4c8cc, roughness: 0.75 })));
  return parts;
}
// the frame that carries both: legs that lean in to a top bar, foot bars on the tiles, and a panel on each side
function buildFrame(kit) {
  const metal = [], black = [], comb = [], heads = [], nuts = [], washers = [], wings = [], turn = (x, s) => x * s;
  for (const s of [-1, 1]) {
    metal.push(box(1.98, 0.1, FRAME_D, turn(23.74, s), 0.05, 0), new THREE.BoxGeometry(0.1, 2.15, FRAME_D).rotateZ(s * 0.262).translate(s * 24.05, 1.08, 0));
    for (const e of [-1, 1]) {
      metal.push(rod([s * 23.65, 1, e * 18.5], [s * 12.75, 40.7, e * 0.55], 0.5, 4));
      black.push(rod([s * 23.64, 0.12, e * 18.78], [s * 23.08, 2.1, e * 17.92], 0.56, 4));
    }
    const cheek = [[-1.45, 39.5], [1.45, 39.5], [0.95, 41.6], [0.42, 44.05], [0.25, 44.22], [-0.25, 44.22], [-0.42, 44.05], [-0.95, 41.6]].map(q => new THREE.Vector2(...q));
    black.push(slab(cheek, 0.26).rotateY(Math.PI / 2).translate(s > 0 ? 13.5 : -13.76, 0, 0)); // outer cheek
    // honeycomb on the outside of the corner
    const inside = (y, z) => Math.abs(z) + 0.2 < 1.45 - (y - 39.5) * (y < 41.6 ? 0.238 : 0.216) - (y < 41.6 ? 0 : 0.02), cellsOut = [];
    for (let r = 0; r < 11; r++) for (let c = -3; c <= 3; c++) { const y = 39.85 + r * 0.36, z = (c + (r % 2) / 2) * 0.415; if (inside(y, z) && y < 43.45) cellsOut.push(Array.from({ length: 6 }, (_, i) => new THREE.Vector2(z + 0.18 * Math.sin(i * Math.PI / 3), y + 0.18 * Math.cos(i * Math.PI / 3)))); }
    comb.push(slab(cheek, 0.09, cellsOut).rotateY(Math.PI / 2).translate(s > 0 ? 13.76 : -13.85, 0, 0));
    // bolts: [middle, nut, length], from the CAD
    for (const [c, n, l] of [[[12.64, 40.8, 0.65], [12.98, 40.9, 0.59], 1.07], [[12.82, 40.13, 0.95], [13.17, 40.24, 0.88], 1.07], [[13.23, 39.35, 1.33], [13.23, 39.04, 0.68], 1.69], [[14.59, 34.36, 3.55], [14.59, 34.06, 2.9], 1.69], [[23.52, 1.67, 18.04], [22.79, 1.48, 18.14], 1.94], [[23.79, 0.79, 18.43], [23.02, 0.59, 18.54], 1.94]]) for (const e of [-1, 1]) {
      const d = c.map((v, i) => v - n[i]), len = Math.hypot(...d), at = (p, k) => [s * (p[0] + d[0] / len * k), p[1] + d[1] / len * k, e * (p[2] + d[2] / len * k)], dir = [s * d[0], d[1], e * d[2]];
      heads.push([...at(c, l / 2 - 0.19), dir]); nuts.push([...at(n, 0.12), dir.map(v => -v)]); if (l === 1.69) washers.push([...at(c, l / 2 - 0.2), dir]);
    }
    heads.push([s * 13.83, PIVOT_Y, 0, [s, 0, 0]]); wings.push([s * 11.01, 42.5, 0, [0, 1, 0]]); washers.push([s * 11.01, 42.42, 0, [0, 1, 0], [1.55, 4, 1.55]]);
    for (const e of [-1, 1]) wings.push([s * 23.6, 0.12, e * 16.53, [0, 1, 0], [1.05, 1.1, 1.05]]);
    black.push(box(2.9, 2, 1.5, s * 12.2, 40.95, 0));
    black.push(slab([[10.5, 41.9], [12.1, 41.9], [12.1, 44.3], [11.8, 44.3]].map(([x, y]) => new THREE.Vector2(s * x, y)), 1.1).translate(0, 0, -0.55)); // inner cheek
    metal.push(rod([s * 11.95, PIVOT_Y, 0], [s * 13.85, PIVOT_Y, 0], 0.2));
  }
  metal.push(box(24, 1, 1, 0, 41.45, 0));
  // panel: cream with honeycomb ends, like Figure 9-8. Only the name of the game, no logos.
  const c = document.createElement('canvas'), x = c.getContext('2d'), W = 1200, HH = 260; c.width = W; c.height = HH;
  x.fillStyle = '#f1eaa2'; x.fillRect(0, 0, W, HH); x.lineWidth = 9; x.strokeStyle = '#15130b';
  for (let i = 0; i < 26; i++) for (let j = 0; j < 5; j++) { const cx = i * 52, cy = j * 60 + (i % 2) * 30, end = Math.min(cx, W - cx); if (end > 130) continue; x.beginPath(); for (let k = 0; k < 6; k++) x.lineTo(cx + 35 * Math.cos(k * Math.PI / 3), cy + 35 * Math.sin(k * Math.PI / 3)); x.closePath(); x.fillStyle = (i + j) % 3 ? '#ffe11a' : '#c79a22'; x.fill(); x.stroke(); }
  x.fillStyle = '#15130b'; x.font = '900 150px Arial Black, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BIOBUZZ', W / 2, HH / 2 + 8);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const face = new THREE.MeshStandardMaterial({ map: tex, color: 0xd8d8d8, roughness: 0.6 }), P = [], U = [];
  for (const e of [-1, 1]) { // [x, y, distance from the centre]: wider at the bottom, like the legs
    const L = [-15.07, 34.1, 4.36], R = [15.07, 34.1, 4.36], TR = [13.6, 40.02, 1.72], TL = [-13.6, 40.02, 1.72], uv = [[0, 0], [1, 0], [1, 1], [0, 1]], q = [L, R, TR, TL];
    [0, 1, 2, 0, 2, 3].forEach(i => { P.push(q[i][0] * e, q[i][1], q[i][2] * e); U.push(...uv[i]); });
    [0, 2, 1, 0, 3, 2].forEach(i => { P.push(q[i][0] * e, q[i][1], (q[i][2] - 0.1) * e); U.push(0.5, 0.96); }); // plain back
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals();
  const panels = new THREE.Mesh(g, face); panels.castShadow = true;
  const S = smallParts();
  kit.root.add(joined(metal, ALU(kit)), joined(black, BLACK(kit)), panels, fine(kit, joined(comb, BLACK(kit))), repeated(kit, S.head, STEEL(kit), heads), repeated(kit, S.nut, STEEL(kit), nuts), repeated(kit, S.washer, STEEL(kit), washers), repeated(kit, S.wing, ALU(kit), wings));
}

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
    'The HIVE is drawn by us from sizes measured in the official field CAD (shape, places and the 30° lean); a few small parts are left out, and Low graphics leaves out the screws and ties. The panels carry only the name of the game. The space between the two legs on each side is treated as closed for driving.',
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
    // HIVE frame: the foot bars stop a robot, and so do the lower parts of the legs, which lean inwards
    buildFrame(kit);
    for (const sx of [-1, 1]) {
      kit.collidePoly(boxPoly(sx * 23.74, 0, 1.98, FRAME_D), 'HIVE frame');
      for (const e of [-1, 1]) kit.collidePoly([[23.7, 19.2], [19.6, 12.6], [20.4, 11.6], [24.4, 18.2]].map(([x, z]) => [sx * x, e * z]), 'HIVE frame');
    }
    kit.label('HIVE', 0, PIVOT_Y + 14, 0, { size: 4 });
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
    const hives = {}, shapes = {}; // the drawn parts are made once and kept for every restart

    function buildHive(a) {
      if (hives[a]) kit.root.remove(hives[a].group);
      const g = new THREE.Group(); g.position.set(HIVE_X[a], PIVOT_Y, 0);
      (shapes[a] ||= hiveShapes(kit, a)).forEach(m => g.add(m));
      // A CELL's back is towards the pivot and it is open at the outer end, so the raised CELL opens up and outwards.
      const cells = [-1, 1].map(sz => { const c = new THREE.Group(); c.position.set(0, 0, sz * CELL_Z); g.add(c); return c; });
      kit.root.add(g);
      hives[a] = { group: g, cells, up: a === 'red' ? 1 : 0, contents: [[], []], angle: a === 'red' ? -TILT : TILT, vel: 0, swing: 0, spillIdx: null };
      g.rotation.x = hives[a].angle;
    }

    // the middle of a CELL's opening, at its outer end
    function cellMouth(a, idx) {
      hives[a].group.updateMatrixWorld();
      const v = hives[a].cells[idx].localToWorld(new THREE.Vector3(0, 5, (idx ? 1 : -1) * CELL_D / 2)); return [v.x, v.y, v.z];
    }

    // elements rest in rows against the back wall, starting at the ALLIANCE side (10.3.1)
    function layoutCell(a, idx) {
      const hv = hives[a], sz = idx ? 1 : -1, side = a === 'red' ? -1 : 1;
      hv.contents[idx].forEach((p, i) => {
        hv.cells[idx].add(p.mesh);
        p.mesh.position.set(side * (7.8 - (i % 5) * 3.7), FLOOR + p.r, sz * slotZ(i));
      });
    }
    const slotZ = i => -CELL_D / 2 + 2 + Math.floor(i / 5) * 3.7, FALL = 386, SLOPE = FALL * 0.6; // a hollow ball rolls down a slope at 3/5 of a slide
    // a ball that just flew in: it drops to the floor of the CELL, rolls down to the back wall and comes to rest
    function settle(a, dt) {
      const hv = hives[a], idx = hv.up, sz = idx ? 1 : -1, side = a === 'red' ? -1 : 1;
      hv.contents[idx].forEach((p, i) => {
        const c = p.cell; if (!c) return;
        const m = p.mesh.position, low = FLOOR + p.r, tx = side * (7.8 - (i % 5) * 3.7), tz = slotZ(i), z0 = m.z;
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
        m.y = Math.max(FLOOR + p.r, m.y - 60 * dt); m.z += p.pour * sz * dt; p.mesh.rotateX(p.pour * sz * dt / p.r);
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

      // mate: the alliance partner, when it runs its own code (LEAVE and PARK are for every robot, 10.5.4)
      periodEnd(period, robot, mate) { endRobot(robot, period); if (mate) endRobot(mate, period); if (period !== 'AUTO') endField(own(robot), period); },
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

      // the end is only counted when everything has come to rest (10.5 A)
      moving: () => hives.red.swing > 0 || hives.blue.swing > 0,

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
