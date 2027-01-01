// film.js — BIOBUZZ explained in 3D, for "This year's game" on the homepage (film.html, in an iframe).
// It is moved by scrolling: the homepage sends postMessage({ gfFilm: position, run }), where position 3.4 means
// scene 3, 40% in. Everything is worked out from that one number, so it plays forwards and backwards.
import * as THREE from 'three';
import { FieldKit, COLORS, pieceMesh } from './scene.js';
import { PieceSet, Match } from './scoring.js';
import { Robot } from './robot.js';
import { PRESETS, sameBody } from './robot-config.js';
import season from './seasons/biobuzz.js';
import { seesaw, lob } from './physics.js';
import { createPost } from './post.js';

const $ = id => document.getElementById(id), box = $('v'), PI = Math.PI;
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ez = k => (k = cl(k)) * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;
const rise = (t, a, b) => cl((t - a) / (b - a)), out3 = k => 1 - Math.pow(1 - cl(k), 3);
const rand = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(19013);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches; // phones and tablets: a lighter picture, so it stays smooth
let upright = innerWidth < innerHeight; // held upright: the words stand above and below the picture

/* ---------- the stage ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.04;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; box.append(renderer.domElement);
const pause = () => new Promise(r => setTimeout(r, 30)); // short breaks: the homepage shares its thread with this frame
await pause();
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, 1, 1500);
scene.userData.fine = true;
const hemi = new THREE.HemisphereLight(0xf1f4ff, 0x4a4c50, 0.95); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff6ea, 2.9); sun.castShadow = true; sun.shadow.mapSize.setScalar(touch ? 1024 : 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.1; sun.shadow.radius = 2.2; scene.add(sun, sun.target);
const rim = new THREE.DirectionalLight(0xcfe0ff, 1.1); rim.position.set(-90, 50, -120); scene.add(rim);
for (const [c, x] of [[0xff5a48, -160], [0x4a86ff, 160]]) { const l = new THREE.DirectionalLight(c, 0.4); l.position.set(x, 22, -40); scene.add(l); } // a little red and blue on the edges
{ // soft reflections for the metal parts
  const room = new THREE.Scene(); room.add(new THREE.Mesh(new THREE.SphereGeometry(100, 16, 10), new THREE.MeshBasicMaterial({ color: 0x5a5f68, side: THREE.BackSide })));
  const panel = (w, h, c, k, x, y, z) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); room.add(p); };
  for (const x of [-45, 0, 45]) for (const z of [-35, 35]) panel(26, 14, 0xffffff, 5, x, 74, z); // ceiling lights
  panel(120, 26, 0xffffff, 1.3, 0, 26, 88); panel(120, 9, 0xff3a2a, 2.2, -86, 14, 0); panel(120, 9, 0x2f6bff, 2.2, 86, 14, 0);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(room, 0.05).texture; scene.environmentIntensity = 1.1; pm.dispose();
}
await pause();
const shade = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.ShadowMaterial({ opacity: 0.26 })); shade.rotation.x = -PI / 2; shade.position.y = -0.01; shade.receiveShadow = true; scene.add(shade);

/* ---------- field, robots, balls ---------- */
const kit = new FieldKit(scene); season.build(kit); kit.labels.visible = false;
kit.root.children.forEach(o => { if (o.geometry && o.geometry.type === 'RingGeometry' && o.geometry.parameters.thetaSegments === 4) o.visible = false; }); // the dark mat round the field
const pieces = new PieceSet(scene, kit.world), quiet = () => { };
const bot = (i, side) => { const r = new Robot(scene, { logoUrl: i ? null : new URL('../assets/gforce-logo.png', import.meta.url).href, shooter: true, config: sameBody(PRESETS[i]) }); r.setAlliance(COLORS[side]); if (r.underMat) r.underMat.visible = false; return r; };
await pause(); const me = bot(0, 'red'); await pause(); const others = [bot(3, 'red')]; await pause(); others.push(bot(1, 'blue')); await pause(); others.push(bot(5, 'blue')); await pause();
const rules = season.createRules({ THREE, kit, world: kit.world, pieces, match: new Match(season.timing), robot: me, alliance: 'red', toast: quiet, pop: quiet, sfx: new Proxy({}, { get: () => quiet }), fractionIn: () => 0, updateObelisk: null, layer: null });
rules.setup(); pieces.list.slice().forEach(p => p.mesh.removeFromParent()); pieces.clear();
await pause();
const TILT = Math.PI / 6, PIVOT = 43.95, CZ = 15.45, HX = 12.75, LOW = -1.45; // the same HIVE sizes as in seasons/biobuzz.js
let tiles36 = [];
{ // the floor flies in as 36 tiles; the real floor takes over when they have landed
  const g = new THREE.BoxGeometry(23.7, 0.6, 23.7), m = new THREE.MeshStandardMaterial({ color: 0x74787c, roughness: 0.9 });
  for (let i = 0; i < 36; i++) { const t = new THREE.Mesh(g, m); t.castShadow = t.receiveShadow = true; const x = (i % 6 - 2.5) * 24, z = ((i / 6 | 0) - 2.5) * 24; t.userData = { x, z, from: [x * 1.7 + (rand() - .5) * 90, 30 + rand() * 90, z * 1.7 + (rand() - .5) * 90], rot: [rand() * 7 - 3.5, rand() * 5, rand() * 7 - 3.5], d: rand() * 0.35 }; scene.add(t); tiles36.push(t); }
}
const floor = kit.root.children.find(o => o.userData.relief); { const t = floor.userData.relief; t.bumpMap = t.userData.bump; t.bumpScale = 1.6; t.roughness = 0.62; t.needsUpdate = true; } // foam grain, dipped seams and a little shine
// stage light for the field scenes: spots that make pools of light on the floor, with soft beams
const stage = new THREE.Group(); scene.add(stage); // the lamps are never hidden, only dimmed: hiding a light makes every material start over
{
  const beamMat = c => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(c) } },
    vertexShader: 'varying float h; varying vec3 n, v; void main(){ h = uv.y; n = normalize(normalMatrix * normal); vec4 q = modelViewMatrix * vec4(position, 1.); v = normalize(-q.xyz); gl_Position = projectionMatrix * q; }',
    fragmentShader: 'uniform vec3 c; varying float h; varying vec3 n, v; void main(){ float k = pow(abs(dot(normalize(n), normalize(v))), 2.) * h * .5; gl_FragColor = vec4(c, k); }' });
  for (const [x, z, tx, tz, c, k] of [[-120, -110, -34, 6, 0xffb9a8, 1.7], [120, -110, 34, 6, 0xa8c4ff, 1.7], [0, -140, 0, -30, 0xffffff, 1.3], [-30, 120, -20, 30, 0xfff1d8, 0.9]]) {
    const l = new THREE.SpotLight(c, k, 0, 0.27, 0.75, 0); l.position.set(x, 190, z); l.target.position.set(tx, 0, tz); stage.add(l, l.target);
    if (z > 0) continue; // no beam between the camera and the field
    const from = l.position, to = l.target.position, d = from.clone().sub(to), len = d.length(), b = new THREE.Mesh(new THREE.CylinderGeometry(3, Math.tan(0.24) * len, len, 40, 1, true), beamMat(c));
    b.position.copy(from).add(to).multiplyScalar(0.5); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); b.renderOrder = 5; stage.add(b);
  }
}
const Y = 0xffd21a, ball = (c, d = 2.8) => { const m = pieceMesh('ball' + d, c); m.visible = false; scene.add(m); return m; };
const many = (n, c, d) => Array.from({ length: n }, () => ball(c, d));
const put = (m, x, y, z, s = 1) => { m.visible = s > 0.01; m.position.set(x, y, z); m.scale.setScalar(Math.max(0.01, s)); };
const arc = (m, a, b, k, h = 20) => { k = cl(k); put(m, ...lob(a, b, Math.max(4, h * .45)).at(k)); m.rotation.set(k * 14, 0, 0); };

// BIOBUZZ spelled in POLLEN (our own 5 x 7 letters)
const ABC = { B: ['1111.', '1...1', '1...1', '1111.', '1...1', '1...1', '1111.'], I: ['111', '.1.', '.1.', '.1.', '.1.', '.1.', '111'], O: ['.111.', '1...1', '1...1', '1...1', '1...1', '1...1', '.111.'], U: ['1...1', '1...1', '1...1', '1...1', '1...1', '1...1', '.111.'], Z: ['11111', '....1', '...1.', '..1..', '.1...', '1....', '11111'] };
const spots = []; { let x = 0; for (const c of 'BIOBUZZ') { ABC[c].forEach((row, j) => [...row].forEach((v, i) => v === '1' && spots.push([x + i, 6 - j]))); x += ABC[c][0].length + 1; } spots.forEach(s => { s[0] -= (x - 2) / 2; }); }
const word = new THREE.InstancedMesh(ball(Y).geometry, ball(Y).material, spots.length); word.castShadow = true; word.frustumCulled = false; scene.add(word);
const HOME = [-44, 34], START = 34; // where the robot ends up, and where it starts the sweep (x)
const drops = spots.map((s, i) => { const lane = i % 3 !== 0; return { land: lane ? [mix(START - 14, HOME[0] - 8, rand()), HOME[1] + (rand() - 0.5) * 15] : [mix(-100, 60, rand()), rand() < 0.75 ? mix(-60, 18, rand()) : mix(48, 58, rand())], d: rand() * 0.3, spin: rand() * 6, lane }; });
await pause();
const dummy = new THREE.Object3D();

const tunnel = many(5, Y), up = many(7, Y).map((m, i) => i < 3 ? ball(COLORS.red, 3.6) : m), blueUp = many(3, COLORS.blue, 3.6), handed = many(2, COLORS.red, 3.6);
const FL = [-24, -68.5], stack = [...many(4, Y), ball(COLORS.red, 3.6), ball(Y), ball(COLORS.blue, 3.6)], stackY = []; { let y = 0; stack.forEach((m, i) => { const d = i === 4 || i === 6 ? 3.6 : 2.8; stackY.push(y + d / 2); y += d; }); }
const rest = [[68.5, -24], [24, 68.5], [-68.5, 24]].flatMap(([x, z]) => many(4, Y).map((m, i) => ({ m, x, z, y: 1.4 + i * 2.8 })));
const garden = [...many(4, Y), ball(Y), ball(COLORS.blue, 3.6)], loose = many(16, Y).map(m => ({ m, x: mix(-62, 62, rand()), z: mix(-62, 62, rand()) })), shots = many(8, Y), lastN = [ball(COLORS.red, 3.6), ball(COLORS.blue, 3.6)];
const hv = { red: null, blue: null };
// the tip, worked out with the simulator's own physics: angles at 100 steps a second, scrolling plays them
const FALL = [], BACK = 6; { const o = { x: -TILT, v: 0 }; for (let i = 0; i < 160; i++) { FALL.push(o.x); if (o.x < TILT || o.v) seesaw(o, o.x < 0 ? 8 : 4, .01, TILT); } }
const swingAt = s => { const i = Math.min(FALL.length - 1.001, Math.max(0, s * 100)), k = i | 0; return mix(FALL[k], FALL[k + 1], i - k); };
const local = (a, idx, i, ang, r = 1.6, roll = 0) => { const s = idx ? 1 : -1, sd = a === 'red' ? -1 : 1, x = sd * (7.8 - (i % 5) * 3.7), y = LOW + r, z = s * (CZ - 4 + Math.floor(i / 5) * 3.7 + roll), c = Math.cos(ang), n = Math.sin(ang); return [(a === 'red' ? -HX : HX) + x, PIVOT + y * c - z * n, y * n + z * c]; };

/* ---------- the robot taken apart ---------- */
const parts = me.body.children.map(o => { const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()).sub(me.group.position); return { o, p: o.position.clone(), c }; });
const mats = new Map(); me.body.traverse(o => [].concat(o.material || []).forEach(m => mats.has(m) || mats.set(m, [m.opacity, m.transparent, m.depthWrite])));
function explode(k) { for (const { o, p, c } of parts) { const f = o === me.turretBase; o.position.set(p.x + c.x * 0.75 * k, p.y + ((f ? 13 : (c.y - 4) * 0.8)) * k, p.z + c.z * 0.7 * k); } }
let seen = -1; function xray(k) { k = Math.round(k * 20) / 20; if (k === seen) return; seen = k; mats.forEach(([o, t, d], m) => { m.opacity = o * (1 - 0.72 * k); m.transparent = t || k > 0; m.depthWrite = k > 0 ? false : d; }); }
const wire = p => { const L = me.length / 2, P = [[0, 1.4, -L - 7], [0, 2.4, -L], [0, 6, -4.5], [0, 10.5, -1], [0, 16, 0.4], [0, 19.6, -1.5], [0, 27, -12]], k = p * (P.length - 1), i = Math.min(P.length - 2, k | 0); return P[i].map((v, j) => mix(v, P[i + 1][j], k - i)); };
const world = ([x, y, z]) => { const c = Math.cos(me.h), s = Math.sin(me.h); return [me.x + x * c + z * s, y, me.z - x * s + z * c]; };

/* ---------- words ---------- */
const S = [
  { n: 'title', bg: 'lime', c: 'b', h: 'BIOBUZZ, explained' },
  { n: 'collect', bg: 'lime', big: ['Collect', 'POLLEN'], k: 'd', c: 't', p: '<b>POLLEN</b> is a yellow ball that belongs to nobody. <b>NECTAR</b> is bigger, and red or blue: each alliance has its own colour. A robot can hold 4 balls at a time.' },
  { n: 'robot', bg: 'paper', big: ['19013'], k: 'p', c: 'm', p: 'Balls go in at the front, climb the clear tunnel and leave through the turret, which turns to the HIVE by itself.' },
  { n: 'field', bg: 'ink', big: ['The field'], k: 'l', c: 'b', p: '36 foam tiles, about 12 ft on each side, with a wall round it. Red works from the left, blue from the right. Two teams on each side.' },
  { n: 'hive', bg: 'ink', big: ['Shoot', 'the HIVE'], k: 'l', c: 'b', p: 'Each alliance has a HIVE with two CELLS, like a seesaw. Launch balls into the CELL that is <b>up</b>. Any ball still in it when the match ends is worth 2 points.' },
  { n: 'tip', bg: 'ink', big: ['Tip it'], k: 'l', c: 'b', p: 'When enough balls are in, the HIVE tips over: <b>20 points</b>, every time. The balls fall out, the other CELL is up, and your human player may bring in one more NECTAR.' },
  { n: 'flower', bg: 'ink', big: ['Fill the', 'FLOWER'], k: 'l', c: 'b', p: 'A FLOWER already holds 4 POLLEN. In the <b>last minute</b> you drop balls in at the top. They stack up inside.' },
  { n: 'own', bg: 'ink', big: ['Who gets', 'it?'], k: 'l', c: 'b', h: 'Look at the NECTAR', p: '<b>Top NECTAR</b> owns the FLOWER: 2 points for <b>every</b> ball that counts, no matter who put it in. <b>Bottom NECTAR</b> gets a 5-point bonus.' },
  { n: 'garden', bg: 'ink', big: ['The GARDEN'], k: 'l', c: 't', p: 'A strip in the corner. Every ball touching it at the end is <b>1 point</b> for the colour of the GARDEN. It does not matter who put it there or what colour the ball is.' },
  { n: 'load', bg: 'ink', big: ['Load, then', 'park'], k: 'l', c: 't', p: 'In the LOADING ZONE your human player gives the robot NECTAR. Be parked in it when AUTO ends and again when the match ends: <b>5 points</b> each time.' },
  { n: 'clock', bg: 'ink', big: ['2:30'], k: 'l' },
];
export const NAMES = S.map(s => s.n);
function fitWords() { upright = innerWidth < innerHeight; S.forEach(s => { if (s.w && s.n !== 'clock') s.w.style.fontSize = upright ? `min(13vh, ${186 / Math.max(6, ...s.big.map(x => x.length))}vw)` : `min(${s.big.length > 1 ? 78 : s.big[0].length < 6 ? 60 : 100}vh, ${196 / s.big.join(' ').length}vw)`; }); }
S.forEach(s => {
  if (s.big) { s.w = document.createElement('div'); s.w.className = 'w ' + s.k; s.w.innerHTML = s.big.map(x => `<i>${[...x].map(c => `<b>${c === ' ' ? '&nbsp;' : c}</b>`).join('')}</i>`).join(''); s.b = [...s.w.querySelectorAll('b')]; if (s.n === 'clock') s.w.classList.add('clk'); $(s.n === 'clock' ? 'fx' : 'big').append(s.w); /* the clock stays in front of the field */ }
  if (s.c) { s.e = document.createElement('div'); s.e.className = `c ${s.c} ${s.bg === 'ink' ? 'k' : ''}`; s.e.innerHTML = (s.h ? `<h2>${s.h}</h2>` : '') + (s.p ? `<p>${s.p}</p>` : '') + (s.s ? `<small>${s.s}</small>` : ''); $('copy').append(s.e); }
});
const pops = [], pop = (scn, t, at, text, cls = '', hold = 0.22) => { const e = document.createElement('div'); e.className = 'pop ' + cls; e.textContent = text; $('fx').append(e); pops.push({ i: NAMES.indexOf(scn), t, at, e, hold }); };
const TAGS = [['Intake', [-3, 3, -9.5], 'L'], ['Clear tunnel', [-2.8, 9.5, -4], 'L'], ['Flywheel', [-2.4, 16.5, 1.6], 'L'], ['Turret', [4.6, 14.5, 3], 'R'], ['Mecanum wheels', [8, 3, 6], 'R']].map(([t, at, d]) => { const e = document.createElement('div'); e.className = 'tag ' + d; e.textContent = t; $('fx').append(e); return { e, at, d }; });

const TIP = 0.16, cellTop = [-HX, 70, 19];
pop('clock', .045, [-50, 26, 0], '+3', 'r', .08); pop('clock', .05, [50, 26, 0], '+3', 'u', .08); pop('clock', .22, [-60, 26, -35], '+5', 'r', .03); pop('clock', .22, [60, 26, 35], '+5', 'u', .03);
pop('clock', .97, [-60, 26, -35], '+5', 'r', .1); pop('clock', .97, [60, 26, 35], '+5', 'u', .1);
[[.3, '4 balls in'], [.5, '5 balls in']].forEach(([t, x]) => pop('hive', t, cellTop, x, 's', .16));
pop('tip', TIP + .03, [-HX, 76, 0], '+20', 'big', .55); pop('tip', .66, [-60, 12, -36], '+1 NECTAR', 's', .25);
[.12, .3, .48].forEach((t, i) => pop('flower', t + .1, [FL[0] + 7, stackY[4 + i], FL[1]], ['red NECTAR', 'POLLEN', 'blue NECTAR'][i], 's', .14));
[1, 2, 3, 4, 5, 6].forEach((k, i) => pop('own', .16 + i * .055, [FL[0] + 7, stackY[k], FL[1]], '+2', 'u', .4 - i * .03)); pop('own', .62, [FL[0] - 10, stackY[4], FL[1]], '+5', 'r', .3);
[0, 1, 2, 3, 4, 5].forEach(i => pop('garden', .34 + i * .08, [-70 + i * 3.6, 6.5, 70.5], '+1', 'r', .5 - i * .06));
pop('load', .3, [-60, 22, -36], '+1 NECTAR', 's', .16); pop('load', .66, [-60, 24, -36], '+5', '', .26);

/* ---------- cameras: [from], [look at], shift of the picture to the right ---------- */
const CAM = {
  title: t => [[START - 14, 21, 116], [START - 16, 21, 0], 0], collect: t => { const x = mix(START, HOME[0], ez(t)) - 6; return [[x - 16, 19, 104], [x - 3, 13, 20], 0.06]; },
  robot: t => { const a = -0.62 + t * 0.95; return [[HOME[0] + Math.sin(a) * 64, 24, HOME[1] + Math.cos(a) * 64], [HOME[0], 11, HOME[1]], 0.16]; },
  field: t => { const a = 0.15 + t * 0.4, d = mix(110, 225, ez(t * 1.4)); return [[Math.sin(a) * d - 18 * (1 - t), mix(30, 118, ez(t * 1.3)), Math.cos(a) * d + 20], [mix(-34, 0, ez(t * 1.5)), 8, mix(26, 4, t)], 0.04]; },
  hive: t => [[mix(-62, -44, t), mix(30, 34, t), mix(158, 142, t)], [-12, 36, 8], 0.12], tip: t => [[mix(-44, 62, ez(t)), 44, mix(140, 118, t)], [-5, 41, 0], 0.13],
  flower: t => [upright ? [mix(-10, -13, t), mix(16, 14, t), mix(-12, -19, t)] : [mix(-2, -12, t), mix(26, 17, t), mix(4, -18, t)], [FL[0], 13, FL[1]], 0.12], own: t => [[mix(-12, upright ? -15 : -30, t), 15, -20], [FL[0], 13, FL[1]], 0.1],
  garden: t => [[mix(-20, -36, t), 25, mix(30, 38, t)], [-61, 3, 70], 0.1], load: t => [[mix(-30, -38, t), 30, mix(22, 16, t)], [-60, 6, -37], 0.1],
  clock: t => { const a = -.5 + t * 1.1; return [[Math.sin(a) * 205, 118, Math.cos(a) * 205], [0, 2, 0], .1]; },
};
// held upright: how much further away the camera stands, so the important part still fits across (1 = the whole wide picture)
const UP = { title: 1, collect: .6, robot: .45, field: .6, hive: .62, tip: .66, flower: .42, own: .42, garden: .4, load: .5, clock: .62 };
// and how far the picture moves up (part of the height), to sit between the big words and the text
const LIFT = { title: .06, collect: .06, robot: .03, field: .04, hive: -.03, tip: -.03, flower: -.03, own: -.03, garden: 0, load: -.05, clock: .08 };
const V = new THREE.Vector3(), pos = [0, 0, 0], look = [0, 0, 0];

/* ---------- one picture, worked out from p ---------- */
let time = 0;
function draw(p, dt) {
  const i = Math.min(S.length - 1, p | 0), t = p - i, s = S[i], n = s.n, at = k => NAMES.indexOf(k), P = k => cl(p - at(k)), on = (a, b = a) => i >= at(a) && i <= at(b);
  // paper and dark open as a circle
  document.querySelector('.bg.paper').style.clipPath = `circle(${ez(rise(p, at('robot') - .1, at('robot') + .1)) * 120}% at 60% 55%)`;
  document.querySelector('.bg.ink').style.clipPath = `circle(${ez(rise(p, at('field') - .1, at('field') + .12)) * 120}% at 60% 55%)`;
  // words
  S.forEach((q, k) => {
    const l = p - k, last = k === S.length - 1, vis = l > -.12 && l < 1.02;
    if (q.w) { q.w.style.visibility = vis ? '' : 'hidden'; if (vis) q.b.forEach((b, j) => { const f = j / q.b.length * .1, a = out3(rise(last ? l * 5 : l, .0 + f, .16 + f)), z = last ? 0 : ez(rise(l, .86 + f * .6, .96 + f * .6)); b.style.transform = `translateY(${(1 - a) * 108 - z * 108}%)`; }); }
    if (q.e) { const a = q.n === 'title' ? 1 - rise(l, .3, .45) : rise(l, .1, .2) * (1 - rise(l, .88, .96)); q.e.style.opacity = a; q.e.style.visibility = a > 0.01 ? '' : 'hidden'; q.e.style.transform = `translateY(${(1 - a) * 22}px)`; }
  });

  /* the word made of balls: it stands, falls, and gets swept up */
  const Wd = p < at('robot') + .1; word.visible = Wd; const rx = mix(START, HOME[0], ez(P('collect') * 1.08));
  if (Wd) {
    const f = (p - .42) / .5, pitch = 2.95;
    spots.forEach((q, k) => {
      const d = drops[k], x0 = START - 16 + q[0] * pitch, y0 = 25 + q[1] * pitch + (calm ? 0 : Math.sin(time * 2 + k) * .12), z0 = -18, u = cl(f - d.d * .6, 0, 1.2), fall = cl(u / .45), y1 = fall < 1 ? y0 - (y0 - 1.4) * fall * fall : 1.4 + Math.abs(Math.sin((u - .45) * 9)) * 9 * Math.max(0, 1 - (u - .45) * 2.2), e = ez(u / .95);
      let x = mix(x0, d.land[0], e), z = mix(z0, d.land[1], e), y = y1, sc = 1;
      if (d.lane) { const ahead = x - (rx - 9); if (P('collect') > 0 && ahead > -7) { const g = cl((ahead + 7) / 7); x = mix(x, rx - 6, g); z = mix(z, HOME[1], g * .7); y += g * 5; sc = 1 - ez(g); } }
      dummy.position.set(x, y, z); dummy.scale.setScalar(Math.max(.001, sc)); dummy.rotation.set(d.spin + u * 9, d.spin, u * 5); dummy.updateMatrix(); word.setMatrixAt(k, dummy.matrix);
    }); word.instanceMatrix.needsUpdate = true;
  }

  /* our robot */
  const go = ez(P('hive') * 6); me.x = mix(rx, -27, go); me.z = mix(HOME[1], 50, go); me.h = PI / 2; me.turretYaw = 0; me.intakeOn = on('collect') || on('robot', 'field');
  if (i >= at('hive')) { const k = ez(P('hive') * 5); me.turretYaw = Math.atan2(-(-HX - me.x), -(20 - me.z)) * k - me.h * k; }
  if (n === 'load') { me.x = mix(-28, -60, ez(rise(t, 0, .2))); me.z = -36; me.turretYaw = 0; }
  me.group.visible = !(upright && n === 'garden'); // it would stand right in front of the camera
  const spin = me.x * -0.49; me.wheelAngles = [spin, spin, spin, spin];
  if (n === 'clock') matchRobots(t);
  others.forEach(r => { r.group.visible = n === 'clock'; r.syncMesh(dt); });
  const rt = p - at('robot'); xray(on('robot') ? ez(rise(rt, .42, .56)) * (1 - ez(rise(rt, .86, .97))) : 0); explode(on('robot') ? ez(rise(rt, .05, .24)) * (1 - ez(rise(rt, .36, .54))) : 0);
  if (me.barrel) me.fireT = 0; me.syncMesh(dt); if (me.flywheel && i >= at('robot')) me.flywheel.rotation.x -= dt * 12;
  tunnel.forEach((m, k) => { const v = on('robot') ? ez(rise(rt, .3, .42)) * (1 - ez(rise(rt, .84, .94))) : 0; if (!v) { m.visible = false; return; } const q = (time * .22 + k / tunnel.length) % 1; put(m, ...world(wire(q)), v * Math.min(1, q * 8, (1 - q) * 8)); });

  /* the field builds itself */
  const F = p - at('field'), full = F > .52; kit.root.visible = F > .3; shade.visible = F < .52; floor.visible = full;
  tiles36.forEach(m => { const u = m.userData, k = ez((F + .06 - u.d * .5) / .36); m.visible = F > -.06 && !full; if (!m.visible) return; m.position.set(mix(u.from[0], u.x, k), mix(u.from[1], -.31, k), mix(u.from[2], u.z, k)); m.rotation.set(u.rot[0] * (1 - k), u.rot[1] * (1 - k), u.rot[2] * (1 - k)); m.scale.setScalar(Math.max(.01, Math.min(1, k * 3))); });
  const grow = out3(rise(F, .34, .62)); kit.root.scale.y = Math.max(.001, grow);
  { const k = ez(rise(F, .3, .7)); stage.children.forEach(o => { if (o.isSpotLight) o.intensity = (o.userData.k ??= o.intensity) * k; else if (o.material) { o.visible = k > 0; o.scale.setScalar(Math.max(.01, k)); } }); hemi.intensity = mix(.95, .6, k); sun.intensity = mix(2.9, 2.5, k); }
  const st = F > .5 && grow > .97;

  /* the HIVE */
  const T = p - at('tip'), k0 = T - TIP, sec = k0 * BACK, swing = swingAt(sec), angB = Math.PI * 0 + TILT;
  if (st) rules.netApply([T > TIP ? 0 : 1, swing * 1000, 0, 0, 0, 5, 0, angB * 1000, 0, 0, 0, 5]);
  const fired = [[.14, .28], [.34, .48]], muz = world([0, 19, -1]);
  up.forEach((m, k) => {
    m.visible = false; if (!st || k > 5) return; const R = k < 3 ? 1.8 : 1.4, seat = local('red', 1, k, k0 <= 0 ? -TILT : swing, R);
    const go = sec - .5 - k * .03; if (go > 0) { // it rolls down the CELL, drops off the open end, bounces and rolls away
      const roll = Math.min(10, 45 * go * go), a = local('red', 1, k, swing, R, roll), f = go - .47; if (f <= 0) { put(m, ...a); m.rotation.set(roll / R, 0, 0); return; }
      const v = 34 + (k * 7 % 5) * 3, drop = a[1] - R, t1 = Math.sqrt(drop / 193), g = f - t1, h2 = drop * .22, t2 = 2 * Math.sqrt(h2 / 193), far = v * Math.min(f, t1) + (g > 0 ? v * .55 * (1 - Math.exp(-g * 1.4)) / 1.4 : 0);
      put(m, a[0] + (k - 2.5) * Math.min(1.3, f) * 2, R + (g < 0 ? drop - 193 * f * f : g < t2 ? 193 * g * (t2 - g) : 0), a[2] + far); m.rotation.set((roll + far) / R, 0, 0); return;
    }
    if (k < 3) return put(m, ...seat);
    const h = p - at('hive'), w = k < 5 ? fired[k - 3] : null, q = w ? rise(h, w[0], w[1]) : rise(T, 0, TIP); if (q <= 0) return; if (q >= 1) return put(m, ...seat); arc(m, muz, seat, q, 26);
  });
  blueUp.forEach((m, k) => { m.visible = false; if (st) put(m, ...local('blue', 0, k, angB, 1.8)); });

  /* balls lying about, and in the other FLOWERS */
  rest.forEach(o => { o.m.visible = false; if (st) put(o.m, o.x, o.y, o.z); });
  loose.forEach(o => { o.m.visible = false; if (st && !(Math.abs(o.x) < 27 && Math.abs(o.z) < 21) && !on('garden')) put(o.m, o.x, 1.4, o.z); });

  /* the FLOWER: red NECTAR, POLLEN, then blue NECTAR on top */
  const f6 = p - at('flower'), f7 = p - at('own');
  stack.forEach((m, k) => { m.visible = false; if (!st) return; const w = [.12, .3, .48][k - 4], q = k < 4 ? 1 : rise(f6, w - .06, w + .1); if (q <= 0) return; const y = stackY[k]; put(m, mix(FL[0] + 16, FL[0], ez(q * 2)), q < .5 ? 30 + Math.sin(q * 2 * PI) * 7 : mix(30, y, Math.pow((q - .5) * 2, 2)), mix(FL[1] + 16, FL[1], ez(q * 2)));
    const lit = f7 > 0 && f7 < .95 && k > 0 ? Math.max(0, 1 - Math.abs(f7 - .16 - (k - 1) * .055) / .05) : 0; m.scale.setScalar(1 + lit * .18); });
  const ta = on('flower', 'own') ? Math.min(rise(f6, .1, .18), 1 - rise(f7, .9, .97)) : 0, tl = $('tally'); tl.style.opacity = ta; tl.style.transform = `translateY(${(1 - ta) * 20}px)`;
  if (ta) { const rN = f6 > .22, pN = f6 > .4, bN = f6 > .58, red = bN ? 5 : rN ? (4 + (pN ? 1 : 0)) * 2 + 5 : 0, blu = bN ? 12 : 0; [red, blu].forEach((v, k) => { const e = tl.children[k].lastChild; if (e.textContent !== String(v)) e.textContent = v; }); }

  /* the GARDEN and the LOADING ZONE */
  garden.forEach((m, k) => { m.visible = false; if (!st) return; const g = p - at('garden'), x = -70.2 + k * 3.6; if (k < 4) return put(m, x, 1.4, 70.4); const q = out3(rise(g, .1 + (k - 4) * .08, .3 + (k - 4) * .08)); if (q <= 0) return; put(m, mix(-34 + k * 3, x, q), k === 5 ? 1.8 : 1.4, mix(44, k === 5 ? 70 : 70.4, q)); m.rotation.set(q * 14, 0, q * 8); });
  handed.forEach((m, k) => { m.visible = false; if (!st) return; if (k === 0 && on('tip') && T > .58) return put(m, mix(-92, -66, out3(rise(T, .58, .78))), 1.8 + Math.sin(PI * rise(T, .58, .78)) * 15, -36); if (k && n === 'load' && t > .16 && t < .36) arc(m, [-94, 26, -36], [me.x + 4, 9, me.z], rise(t, .18, .32), 14); });
  matchBalls(n === 'clock' && st ? t : -1, swing, angB);

  /* points that pop up on the field */
  const W = innerWidth, H = innerHeight;
  frameCam(i, t);
  for (const o of pops) { const l = p - o.i - o.t, vis = l > 0 && l < o.hold + .06; o.e.style.opacity = vis ? Math.min(1, l / .02) * (1 - rise(l, o.hold, o.hold + .06)) : 0; if (!vis) continue; V.set(...o.at).project(cam); const z = .35 + .65 * (1 + Math.sin(cl(l / .06) * PI) * .3) * out3(l / .06); o.e.style.transform = `translate(${cl((V.x + 1) / 2 * W, 90, W - 90)}px,${Math.max(64, (1 - V.y) / 2 * H - Math.min(26, l * 120))}px) translate(-50%,-50%) scale(${z})`; }
  const tg = on('robot') ? ez(rise(rt, .2, .3)) * (1 - ez(rise(rt, .84, .92))) : 0, ex = on('robot') ? ez(rise(rt, .05, .24)) * (1 - ez(rise(rt, .36, .54))) : 0;
  TAGS.forEach(({ e, at: a, d }, k) => { e.style.opacity = tg; if (!tg) return; const y = a[1] + (k === 2 || k === 3 ? 13 : (a[1] - 4) * .8) * ex; V.set(...world([a[0] * (1 + .75 * (k > 1 && k < 4 ? 0 : ex)), y, a[2] * (1 + .7 * ex)])).project(cam); const x = (V.x + 1) / 2 * W, yy = (1 - V.y) / 2 * H; const w = upright ? (e.offsetWidth || 90) + 46 : 0; e.style.transform = `translate(${d === 'L' ? Math.max(w, x) : Math.min(W - w || x, x)}px,${yy}px) translate(${d === 'L' ? 'calc(-100% - 38px)' : '38px'},-50%)`; });

  /* the match clock */
  const C = n === 'clock' ? t : 0, tb = $('tl'), ca = n === 'clock' ? rise(t, .015, .04) : 0; tb.style.opacity = ca; $('ph').style.opacity = ca;
  if (ca) {
const k = Math.min(3, C * 4 | 0), q = cl((C * 4 - k - .06) / .9), left = [30, 8, 120, 60][k] - [30, 8, 60, 60][k] * q, txt = `${left / 60 | 0}:${String(Math.ceil(left % 60) % 60).padStart(2, '0')}`;
    [...$('ph').children].forEach((e, j) => { const v = j === k ? Math.min(1, rise(C * 4 - k, .02, .1)) * (k < 3 ? 1 - rise(C * 4 - k, .93, 1) : 1) : 0; e.style.opacity = v; e.style.transform = `translateX(${(1 - v) * -60}px)`; });
    [...tb.children].forEach((e, j) => { e.classList.toggle('on', j === k); e.children[1].style.width = (j < k ? 100 : j === k ? q * 100 : 0) + '%'; });
    const w = S[S.length - 1]; if (w.txt !== txt) { w.txt = txt; w.b.forEach((b, j) => { b.textContent = txt[j]; }); w.w.style.color = k === 3 ? '#ffd21a' : ''; }
  }
}
/* the last scene: one match in four parts (AUTO, the switch, TELEOP, the last minute), a quarter of the scene each.
   Robots: 19013 and Swivel for red (left half), then Dart and Twin for blue (right half).
   Launches follow the rules of the simulator: from the robot's own half, from the end where its raised CELL is open
   (here z < 0), and never at a HIVE that is still swinging. */
var W0 = Math.PI / 2, // facing: 0 = -z, W0 = -x, -W0 = +x, PI = +z
  AUTO = [ // [part of the period, x, z, facing]
    [[0, -61, 4, -W0], [.12, -61, 4, -W0], [.36, -40, -30, -.6], [.74, -40, -30, -.6], [.94, -60.5, -35.5, 0], [1, -60.5, -35.5, 0]],
    [[0, -61, 50, -W0], [.12, -61, 50, -W0], [.5, -40, 30, -W0], [.8, -40, 8, 0], [1, -40, 8, 0]],
    [[0, 61, -4, W0], [.14, 61, -4, W0], [.4, 40, -34, .6], [.8, 40, -34, .6], [1, 44, -20, .6]],
    [[0, 61, 8, W0], [.14, 61, 8, W0], [.5, 40, 14, PI], [.74, 44, 35, PI], [.94, 60.5, 35.5, PI], [1, 60.5, 35.5, PI]]],
  LAST = [
    [[0, -42, -30, -.6], [.3, -42, -30, -.6], [.6, -42, 0, PI], [.88, -60.5, -35.5, 0], [1, -60.5, -35.5, 0]],
    [[0, -44, 24, W0], [.2, -54, 24, W0], [.8, -54, 24, W0], [1, -48, 24, W0]],
    [[0, 44, -24, -W0], [.24, 54, -24, -W0], [.8, 54, -24, -W0], [1, 48, -24, -W0]],
    [[0, 42, 20, 0], [.4, 42, -10, 0], [.88, 60.5, 35.5, PI], [1, 60.5, 35.5, PI]]],
  LAPS = [[-43, 6, 11, 40, 0, -.42], [-43, 6, 11, 40, Math.PI, -.42], [43, -4, 11, 38, 0, .5], [43, -4, 11, 38, Math.PI, .5]]; // teleop laps: centre, half sizes, start angle, speed
function lap(L, t) { const q = L[4] + L[5] * t, e = q + .02 * Math.sign(L[5]), x = L[0] + Math.cos(q) * L[2], z = L[1] + Math.sin(q) * L[3]; return [x, z, Math.atan2(-(L[0] + Math.cos(e) * L[2] - x), -(L[1] + Math.sin(e) * L[3] - z))]; }
function turn(a, b, k) { return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k; }
function key(K, q) { let i = 0; while (i < K.length - 2 && q > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], k = ez((q - a[0]) / (b[0] - a[0])); return [mix(a[1], b[1], k), mix(a[2], b[2], k), turn(a[3], b[3], k)]; }
function matchRobots(t) {
  const part = Math.min(3, t * 4 | 0), q = cl(t * 4 - part);
  [me, ...others].forEach((r, k) => {
    const lp = lap(LAPS[k], time), join = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u), turn(a[2], b[2], u)];
    const o = part === 0 ? key(AUTO[k], q) : part === 1 ? key(AUTO[k], 1) : part === 2 ? join(key(AUTO[k], 1), lp, ez(q / .16)) : join(lp, key(LAST[k], q), ez(q / .14));
    const px = r.x, pz = r.z; r.x = o[0]; r.z = o[1]; r.h = o[2]; r.intakeOn = part !== 1;
    const go = Math.min(3, Math.hypot(r.x - px, r.z - pz)); r.wheelAngles = r.wheelAngles.map(v => v - go * .49);
    r.turretYaw = Math.atan2(-((k < 2 ? -HX : HX) - r.x), r.z + 20) - r.h;
  });
}
function matchBalls(t, swing, angB) {
  shots.forEach(m => { m.visible = false; }); lastN.forEach(m => { m.visible = false; }); if (t < 0) return;
  const part = Math.min(3, t * 4 | 0), q = cl(t * 4 - part), cell = (red, i) => local(red ? 'red' : 'blue', 0, i, red ? swing : angB);
  const send = (m, x, z, red, i, u) => { if (u > 0 && u < 1) arc(m, [x, 17, z], cell(red, i), u, 24); };
  if (part === 0) for (let j = 0; j < 3; j++) { send(shots[j], -40, -30, true, j, (q - .38 - j * .1) / .13); send(shots[j + 3], 40, -34, false, j, (q - .43 - j * .1) / .13); }
  if (part === 2 && q > .2 && q < .97) shots.forEach((m, k) => { const L = LAPS[k % 4], T2 = 2 * PI / Math.abs(L[5]), best = (-PI / 2 - L[4]) / L[5] + (k < 4 ? -.45 : .45), ago = ((time - best) % T2 + T2) % T2, f = lap(L, time - ago); send(m, f[0], f[1], k % 4 < 2, k % 3, ago / .95); });
  if (part === 3) {
    send(shots[0], -42, -30, true, 0, (q - .17) / .13);
    [[-68.5, 24, -54], [68.5, -24, 54]].forEach(([x, z, rx], k) => [0, 1].forEach(j => { // NECTAR first, then POLLEN, on top of the 4 inside
      const u = cl((q - .3 - j * .2 - k * .05) / .16), m = j ? shots[2 + k] : lastN[k], y = 11.2 + (j ? 3.6 + 1.4 : 1.8); if (u <= 0) return;
      put(m, mix(rx, x, ez(u * 2)), u < .5 ? mix(17, 30, u * 2) + Math.sin(u * 2 * PI) * 7 : mix(30, y, Math.pow((u - .5) * 2, 2)), z); }));
  }
}
function frameCam(i, t) {
  const get = (k, u) => CAM[NAMES[k]](cl(u)), a = get(i, t), k = i ? ez(t / (i === S.length - 1 ? .05 : .2)) : 1, b = k < 1 ? get(i - 1, 1) : a, W = innerWidth, H = innerHeight, wide = 1.5 / (W / H), far = k => upright ? 1 + (wide - 1) * (UP[NAMES[k]] ?? .55) : Math.max(1, wide), tall = i ? mix(far(i - 1), far(i), k) : far(0);
  for (let j = 0; j < 3; j++) { pos[j] = mix(b[0][j], a[0][j], k); look[j] = mix(b[1][j], a[1][j], k); }
  cam.position.set(...pos); V.set(...look); cam.position.sub(V).multiplyScalar(tall).add(V); cam.lookAt(V);
  if (upright) cam.setViewOffset(W, H, 0, H * (i ? mix(LIFT[NAMES[i - 1]], LIFT[NAMES[i]], k) : LIFT.title), W, H); else cam.setViewOffset(W, H, -W * mix(b[2], a[2], k), 0, W, H); cam.updateMatrixWorld();
  const near = i < 3; const r = near ? 70 : 120; sun.position.set(look[0] + 40, 150, look[2] + 80); sun.target.position.set(near ? look[0] : 0, 0, near ? 10 : 0); if (!near) sun.position.set(50, 190, 100);
  if (sun.shadow.camera.right !== r) { Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 20, far: 420 }); sun.shadow.camera.updateProjectionMatrix(); }
}

/* ---------- running it ---------- */
let want = 0, cur = 0, run = true, last = 0, slow = 0, ratio = Math.min(touch ? 1.5 : 2, devicePixelRatio), post = touch ? null : createPost(renderer, true); // post: contact shadows, light glow and a film-like grade, as on High in the simulator
const show = () => post ? post(scene, cam) : renderer.render(scene, cam);
function size() { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); fitWords(); }
addEventListener('resize', size); size();
renderer.domElement.addEventListener('webglcontextlost', () => { if (parent !== window) parent.postMessage({ gfFilmLost: 1 }, location.origin); }); // a phone took the memory back: the homepage shows the pictures
addEventListener('message', e => { if (e.source !== parent || !e.data || typeof e.data !== 'object') return; if (Number.isFinite(e.data.gfFilm)) { const g = e.data.gfFilm, m = S.length - 1; want = cl(g < m ? g : m + (g - m) / 4, 0, S.length - .001); } /* the match clock is four steps long */ if ('run' in e.data) run = !!e.data.run; });
function frame(now) {
  requestAnimationFrame(frame); const gap = now - last; last = now; if (!run || document.hidden) return;
  const dt = Math.min(.05, gap / 1000), d = want - cur; time += calm ? 0 : dt;
  cur = calm || Math.abs(d) > 2.5 ? want : cur + d * (1 - Math.exp(-dt * 7)); // follows the scroll softly
  draw(cur, dt); show();
  slow = gap > (post ? 38 : 45) && gap < 500 ? slow + 1 : Math.max(0, slow - 1); if (slow > 30 && (post || ratio > .7)) { if (post && ratio <= 1.2) post = null; else ratio = Math.max(.7, ratio * .75); slow = 0; size(); } // slower computers get a softer picture
}
window.film = { me, cam, renderer, scene, go(p) { want = cur = p; }, NAMES, still(p) { run = false; cur = want = p; time = 3; draw(p, .001); show(); } };
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { draw(0, .001); return Promise.race([renderer.compileAsync(scene, cam), new Promise(r => setTimeout(r, 8000))]).catch(() => { }); }).then(async () => {
  // send the models to the graphics card a few at a time, so the homepage never stops
  const all = []; scene.traverse(o => { if (o.isMesh || o.isSprite || o.isPoints || o.isLine) all.push([o, o.visible]); }); all.forEach(a => { a[0].visible = false; });
  for (let i = 0; i < all.length;) { const t = performance.now(); do { for (let k = 0; k < 6 && i < all.length; k++) { const a = all[i++]; a[0].visible = a[1]; } renderer.render(scene, cam); } while (performance.now() - t < 6 && i < all.length); await new Promise(requestAnimationFrame); }
  draw(0, .001); show(); requestAnimationFrame(frame); if (parent !== window) parent.postMessage({ gfFilmReady: S.length }, location.origin); });
