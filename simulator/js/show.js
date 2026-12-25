// show.js — the 3D field in "This year's game" on the homepage (show.html, in an iframe). Four AI robots play
// a match on it, and the homepage says which part to look at: postMessage({ gfShow: step, run: true }).
import * as THREE from 'three';
import { createRenderer, FieldKit, COLORS, pieceMesh } from './scene.js';
import { fractionInside } from './physics.js';
import { PieceSet, Match, fmtTime } from './scoring.js';
import { Robot } from './robot.js';
import { PRESETS, DEFAULT_ROBOT } from './robot-config.js';
import { Brain } from './ai.js';
import { loadSettings } from './storage.js';
import season from './seasons/biobuzz.js';

// The homepage shares its thread with this frame, so nothing here may hold it for long: load in small steps, let the
// graphics card build its shaders in the background, and only then draw.
const rest = () => new Promise(r => setTimeout(r, 40));
const settings = { ...loadSettings(), graphics: 'medium', shadows: true, performance: false }, box = document.getElementById('v');
const view = createRenderer(box, { ...settings, graphics: 'low' }); await rest(); view.applySettings(settings); await rest();
const { renderer, scene } = view, cam = new THREE.PerspectiveCamera(44, 1, 1, 1600); cam.layers.enable(1);
const kit = new FieldKit(scene), info = season.build(kit); kit.labels.visible = false; await rest();
const pieces = new PieceSet(scene, kit.world), match = new Match(season.timing), quiet = () => { };
const side = ['red', 'blue', 'red', 'blue'], used = { red: 0, blue: 0 };
const robots = side.map((s, i) => { const r = new Robot(scene, { logoUrl: i ? null : new URL('../assets/gforce-logo.png', import.meta.url).href, shooter: true, config: { ...DEFAULT_ROBOT, ...PRESETS[[0, 1, 3, 4][i]] } }); r.setAlliance(COLORS[s]); r.side = s; return r; });
await rest();
const rules = season.createRules({ THREE, kit, world: kit.world, pieces, match, robot: robots[0], alliance: 'red', toast: quiet, pop: quiet, sfx: new Proxy({}, { get: () => quiet }), fractionIn: (r, p) => fractionInside(r.poly(), p), updateObelisk: null, layer: null });
const brains = robots.map((r, i) => r.brain = new Brain({ robot: r, side: r.side, level: 'hard', rules, pieces, world: kit.world, match, bots: () => robots, slot: i > 1 ? 1 : 0, timing: season.timing }));
match.side = 'red';
function start(period = 'TELEOP') {
  robots.forEach(r => r.held.splice(0).forEach(p => p.mesh.removeFromParent())); pieces.clear(); rules.setup(); match.reset('match'); match.period = period; match.running = true; used.red = used.blue = 0;
  robots.forEach((r, i) => { const at = info.startPoses.filter(p => p.alliance === r.side)[used[r.side]++]; r.setPose(at.x, at.z, at.h); rules.preload(r, true); brains[i].reset(); });
}
// the three kinds of ball, big and close, for the "pieces" step
const demo = new THREE.Group(); [[2.8, 0xffd21a, -5.4], [3.6, COLORS.red, 0], [3.6, COLORS.blue, 5.4]].forEach(([d, c, x]) => { const m = pieceMesh('ball' + d, c); m.position.set(x, 0, 0); demo.add(m); }); demo.position.set(0, 20, 52); demo.visible = false; scene.add(demo);

const TAGS = [['Intake', 0, 3.5, -9], ['Clear tunnel', 0, 10.5, -5], ['Turret', -4.6, 10.4, 2], ['Launcher hood', 0, 17.2, 2], ['Camera', 4, 13, 0], ['Truss side plates', 8.4, 7.4, 4], ['Mecanum wheels', 7, 4, -6]];
const tagBox = document.getElementById('tags'), tags = TAGS.map(([t]) => { const d = document.createElement('div'); d.className = 'tag'; d.textContent = t; d.hidden = true; tagBox.append(d); return d; });

let step = 0, run = true, time = 0, last = 0, cut = true; const pos = new THREE.Vector3(), look = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Vector3();
// where the camera is for each step: [x, y, z], [look at], frozen field?
const orbit = (cx, cy, cz, d, h, a) => [[cx + Math.sin(a) * d, h, cz + Math.cos(a) * d], [cx, cy, cz]];
const SHOTS = {
  field: t => orbit(0, 8, 0, 178, 108, 0.35 + Math.sin(t * 0.12) * 0.5), pieces: () => [[0, 25, 84], [0, 19, 52]],
  hive: t => orbit(0, 32, 0, 92, 62, 0.6 + Math.sin(t * 0.2) * 0.5), flowers: t => [[2 + Math.sin(t * 0.3) * 8, 25, 26], [24, 11, 68]],
  garden: t => [[-26 + Math.sin(t * 0.3) * 6, 24, 40], [-61, 2, 71]], loading: t => [[-22 + Math.sin(t * 0.3) * 5, 30, -14], [-66, 2, -36]],
  robot: t => orbit(robots[0].x, 8, robots[0].z, 43, 25, t * 0.28), auto: t => orbit(-22, 8, 0, 120, 66, -0.9 + Math.sin(t * 0.1) * 0.3), teleop: t => orbit(0, 14, 0, 138, 74, -0.5 + t * 0.05), last: t => orbit(0, 8, 0, 165, 92, 2.6 + Math.sin(t * 0.1) * 0.5),
};
const NAMES = Object.keys(SHOTS);
function go(i) {
  if (!NAMES[i] || i === step) return; const was = NAMES[step], n = NAMES[i]; step = i; cut = was === 'pieces' || n === 'pieces'; demo.visible = n === 'pieces';
  if (n === 'auto') start('AUTO'); else if (was === 'auto') start(); else if (n === 'last' && match.t < 58) match.t = 58;
  if (n === 'robot') { const r = robots[0]; r.setPose(-44, 34, 0.6); robots.forEach((o, k) => { if (k && Math.hypot(o.x + 44, o.z - 34) < 34) o.setPose(o.side === 'red' ? -40 : 44, -44 + k * 6, 0); }); r.syncMesh(0); cut = true; }
}
addEventListener('message', e => { if (e.source !== parent || !e.data || typeof e.data !== 'object') return; if (Number.isInteger(e.data.gfShow)) go(e.data.gfShow); if ('run' in e.data) run = !!e.data.run; });

function sim(dt) {
  const auto = match.period === 'AUTO'; match.t += dt;
  if (auto ? match.t > season.timing.auto : match.t > season.timing.teleop) return start(auto ? 'AUTO' : 'TELEOP');
  brains.forEach(b => b.think(dt, true, auto));
  for (let k = 0; k < 2; k++) { robots.forEach(r => r.update(dt / 2, kit.world)); kit.world.stepPieces(dt / 2, robots); }
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const a = robots[i], b = robots[j], dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz) || 1, o = 19 - d; if (o > 0) { a.x += dx / d * o / 2; a.z += dz / d * o / 2; b.x -= dx / d * o / 2; b.z -= dz / d * o / 2; } }
  pieces.update(dt); rules.tick(dt);
}
// smooth first: if this computer cannot keep up, draw fewer pixels, then update the shadows every second frame
let ratio = Math.min(1.25, devicePixelRatio || 1), slow = 0, seen = 0, half = false, odd = false;
function pace(gap) {
  if (half) { odd = !odd; renderer.shadowMap.needsUpdate = odd; }
  if (gap > 200) return; seen++; if (gap > 21) slow++;
  if (seen < 60) return; const bad = slow > 15; seen = slow = 0; if (!bad) return;
  if (!half) { half = true; renderer.shadowMap.autoUpdate = false; } else if (ratio > 0.7) { ratio = Math.max(0.65, ratio * 0.82); size(); }
}
const sb = document.querySelectorAll('.sb span');
function frame(now) {
  requestAnimationFrame(frame); const gap = now - last; if (!run || document.hidden ) return; last = now; pace(gap);
  const dt = Math.min(0.05, gap / 1000), n = NAMES[step]; time += dt; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (n !== 'robot' && !calm) sim(dt); else robots[0].syncMesh(dt);
  demo.children.forEach(m => { m.rotation.y += dt * 0.7; });
  const [p, l] = SHOTS[n](calm ? 0 : time), k = cut ? 1 : 1 - Math.exp(-dt * 2.6), wide = cam.aspect < 1 ? 1.35 : 1; cut = false;
  P.set(...p); Q.set(...l); if (wide > 1) P.sub(Q).multiplyScalar(wide).add(Q); pos.lerp(P, k); look.lerp(Q, k); cam.position.copy(pos); cam.lookAt(look);
  view.show(dt, { match, pieces, robot: robots[0], alliance: 'red' }); view.draw(cam);
  const r = robots[0], c = Math.cos(r.h), s = Math.sin(r.h), W = box.clientWidth, H = box.clientHeight;
  tags.forEach((d, i) => { d.hidden = n !== 'robot'; if (d.hidden) return; const [, x, y, z] = TAGS[i]; Q.set(r.x + x * c + z * s, y, r.z - x * s + z * c).project(cam); d.style.transform = `translate(${(Q.x + 1) / 2 * W}px,${(1 - Q.y) / 2 * H - 18}px) translate(-50%,-100%)`; });
  const T = [match.total, fmtTime(match.remaining), match.oppTotal]; sb.forEach((x, i) => { if (x.textContent !== String(T[i])) x.textContent = T[i]; });
}
function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener('resize', size); size(); start(); await rest();
pos.set(...SHOTS.field(0)[0]); cam.position.copy(pos); cam.lookAt(0, 8, 0); cam.updateMatrixWorld(); view.show(0.001, { match, pieces, robot: robots[0], alliance: 'red' });
demo.visible = true; await view.warm(cam); demo.visible = false;
// send the models to the graphics card a few at a time
{
  const all = []; scene.traverse(o => { if ((o.isMesh || o.isSprite || o.isPoints || o.isLine) && o.visible) all.push(o); }); all.forEach(o => { o.visible = false; });
  for (let i = 0; i < all.length;) { const t = performance.now(); do { for (let k = 0; k < 6 && i < all.length; k++) all[i++].visible = true; view.draw(cam); } while (performance.now() - t < 6 && i < all.length); await new Promise(requestAnimationFrame); }
}
requestAnimationFrame(frame);
window.show = { go: n => { step = -1; go(n); }, NAMES, robots, match };
parent !== window && parent.postMessage({ gfShowReady: 1 }, location.origin);
