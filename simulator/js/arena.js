// arena.js — the live 3D arena behind the main menu, and the camera work of the opening.
// It stages a real season field with the simulator's own robots driving on it. Loaded by menu.js
// after the menu is ready, so the menu still works if 3D does not.
import * as THREE from 'three';
import { level } from './quality.js';
import { createRenderer, FieldKit, COLORS } from './scene.js';
import { fractionInside } from './physics.js';
import { PieceSet, Match } from './scoring.js';
import { Robot } from './robot.js';
import { PRESETS, activeRobot } from './robot-config.js';
import { loadSettings } from './storage.js';

const LOGO = new URL('../assets/gforce-logo.png', import.meta.url).href;
// where the robots drive, per season: ellipses [centre x, centre z, radius x, radius z, direction]
const LOOPS = {
  biobuzz: [[-44, 2, 7, 42, 1], [46, 4, 7, 34, -1]],
  decode: [[0, 40, 38, 14, 1], [0, -12, 26, 14, -1]],
  'into-the-deep': [[0, 49, 34, 9, 1], [0, -49, 34, 9, 1]],
  centerstage: [[0, 51, 38, 7, 1], [0, -24, 34, 9, -1]],
};
const ease = k => k * k * (3 - 2 * k);

export async function createArena(box, seasonId) {
  let settings = loadSettings();
  const view = createRenderer(box, settings), { renderer, scene, applySettings } = view;
  const cam = new THREE.PerspectiveCamera(42, 1, 1, 1600); cam.layers.enable(1);
  const paint = () => { rig.visible = !view.fancy; view.draw(cam); };
  // Low graphics has no hall (venue.js): just rows of glowing panels that fade into the dark
  const rig = new THREE.Group();
  const panelMat = new THREE.MeshBasicMaterial({ color: 0xeaf2ff, fog: false });
  const trussMat = new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.7 });
  for (const z of [-150, 150]) for (const x of [-120, -40, 40, 120]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(34, 2, 7), panelMat); p.position.set(x, 84, z * 1.25); rig.add(p);
  }
  for (const z of [-150, 150]) { const t = new THREE.Mesh(new THREE.BoxGeometry(330, 4, 4), trussMat); t.position.set(0, 88, z * 1.25); rig.add(t); }
  scene.add(rig);
  const front = new THREE.DirectionalLight(0xdfe9ff, 1.1); scene.add(front, front.target); // lights what the camera looks at

  let slow = 0, resting = false, warming = 0, wait = 0, late = 0; // wait: the shortest time between two menu pictures
  let stage = null, shot = 'menu', t0 = 0, time = 0, raf = 0, last = 0, still = 0, token = 0, dead = false;

  function clear() {
    if (!stage) return;
    for (const g of [stage.kit.root, stage.pieces.group, ...stage.robots.map(r => r.group)]) {
      g.removeFromParent();
      g.traverse(o => { if (o.geometry) o.geometry.dispose(); for (const m of [].concat(o.material || [])) { if (m.map) m.map.dispose(); m.dispose(); } });
    }
    stage = null;
  }

  async function setSeason(id) {
    const my = ++token;
    const season = (await import(`./seasons/${id}.js`)).default;
    if (my !== token || dead) return;
    clear();
    const kit = new FieldKit(scene);
    season.build(kit);
    kit.labels.visible = false;
    const pieces = new PieceSet(scene, kit.world), match = new Match(season.timing);
    const own = activeRobot(), other = PRESETS.find(p => p.id !== own.id) || PRESETS[0];
    const robots = [own, other].slice(0, level(settings) === 'low' ? 1 : 2).map((config, i) => {
      const r = new Robot(scene, { logoUrl: LOGO, shooter: !!season.shooter, config });
      r.setAlliance(i ? COLORS.blue : COLORS.red); return r;
    });
    const quiet = () => { };
    const rules = season.createRules({
      THREE, kit, world: kit.world, pieces, match, robot: robots[0], alliance: 'red', toast: quiet, pop: quiet,
      sfx: new Proxy({}, { get: () => quiet }), fractionIn: (r, poly) => fractionInside(r.poly(), poly), updateObelisk: null, layer: null,
    });
    stage = { season, kit, pieces, match, robots, rules, shootT: 1.5, phase: robots.map((_, i) => i * 2.2) };
    rules.setup();
    if (rules.preload) rules.preload(robots[0]);
    step(0.001); live(0.001); frameShot();
    warming++; await view.warm(cam); warming--;
    still = 0;
  }

  function step(dt) {
    const s = stage; if (!s) return;
    s.robots.forEach((r, i) => {
      const [cx, cz, rx, rz, dir] = LOOPS[s.season.id][i];
      const at = a => [cx + Math.cos(a) * rx, cz + Math.sin(a) * rz];
      const a = s.phase[i], speedAt = Math.hypot(Math.sin(a) * rx, Math.cos(a) * rz);
      s.phase[i] += dir * dt * 30 / Math.max(8, speedAt);
      const [x, z] = at(s.phase[i]), [nx, nz] = at(s.phase[i] + dir * 0.05);
      let d = Math.atan2(-(nx - x), -(nz - z)) - r.h; d = Math.atan2(Math.sin(d), Math.cos(d));
      r.h += dt < 0.01 ? d : d * Math.min(1, dt * 5);
      r.x = x; r.z = z;
      if (r.wheelAngles) for (let k = 0; k < r.wheelAngles.length; k++) r.wheelAngles[k] -= dt * 14;
      r.intakeOn = true;
      r.syncMesh(dt);
    });
    // the first robot aims and shoots by the season's own rules, as if it had a turret
    const r = s.robots[0], { rules } = s;
    if (rules.aimPoint && rules.aim && r.has('outtake')) {
      const p = rules.aimPoint(r), h = r.h;
      const ax = p.x ?? p[0], az = p.z ?? p[1];
      if (r.config.turret) r.turretYaw = Math.atan2(-(ax - r.x), -(az - r.z)) - h;
      if ((s.shootT -= dt) <= 0) {
        s.shootT = 1.3;
        if (!r.held.length && rules.preload) rules.preload(r);
        r.h = Math.atan2(-(ax - r.x), -(az - r.z));
        try { if (rules.aim(r).state === 'ready') rules.score(r, false); } finally { r.h = h; }
      }
    }
    s.kit.world.stepPieces(dt, s.robots);
    s.pieces.update(dt);
    if (rules.tick) rules.tick(dt);
  }

  /* ---------- camera shots ---------- */
  const look = new THREE.Vector3();
  let out = 0;
  function frameShot() {
    const t = time - t0, r = stage.robots[0], q = stage.robots[1] || r, w = cam.aspect < 0.8 ? 1.45 : 1;
    const fx = -Math.sin(r.h), fz = -Math.cos(r.h), gx = -Math.sin(q.h), gz = -Math.cos(q.h);
    cam.fov = 42;
    if (shot === 'track') { // low, beside the robot, inside the field
      const side = r.x < 0 ? 1 : -1;
      cam.position.set(r.x + fx * 34 * w + side * 15, 9 + t * 1.5, r.z + fz * 34 * w); look.set(r.x, 9, r.z);
    } else if (shot === 'chase') { // just ahead of the other robot, looking back at it
      cam.fov = 50; cam.position.set(q.x + gx * 38 * w + 5, 13, q.z + gz * 38 * w); look.set(q.x, 8, q.z);
    } else if (shot === 'around') { // close, circling the first robot
      if (!out) out = Math.cos(r.h) * r.x - Math.sin(r.h) * r.z > 0 ? -1 : 1; // the side away from the middle, so nothing stands in front
      const a = r.h + Math.PI + out * (0.25 + t * 0.4), d = 36 * w;
      cam.position.set(r.x + Math.sin(a) * d, 17, r.z + Math.cos(a) * d); look.set(r.x, 9, r.z);
    } else if (shot === 'behind') { // over the first robot's shoulder, the way it is driving
      cam.fov = 50; cam.position.set(r.x - fx * 42 * w, 30, r.z - fz * 42 * w); look.set(r.x + fx * 26, 6, r.z + fz * 26);
    } else if (shot === 'rise') { // from the audience wall up to the whole field
      const k = ease(Math.min(1, t / 2.4));
      cam.position.set(-60 + k * 70, 22 + k * 62, 100 + k * 92 * w); look.set(0, 22 - k * 10, 0);
    } else { // title and menu: a slow orbit
      const a = 0.35 + Math.sin(time * 0.07) * 0.55, d = (shot === 'title' ? 178 : 188) * w;
      cam.position.set(Math.sin(a) * d, shot === 'title' ? 74 : 60, Math.cos(a) * d); look.set(0, 16, 0);
    }
    cam.lookAt(look);
    front.position.copy(cam.position); front.position.y += 25; front.target.position.copy(look);
    // on wide screens the menu sits on the left, so the field moves to the right
    const W = box.clientWidth, Hh = box.clientHeight;
    if (shot === 'menu' && W > 900) cam.setViewOffset(W, Hh, -W * 0.2, 0, W, Hh); else cam.clearViewOffset();
    cam.updateProjectionMatrix();
  }

  const live = dt => stage && view.show(dt, { match: stage.match, pieces: stage.pieces, robot: stage.robots[0], alliance: 'red' });

  function loop(now) {
    raf = requestAnimationFrame(loop);
    const gap = now - last;
    // the menu runs at full speed, or at 30 fps if the computer cannot keep up, and rests while a dialog or a leaderboard covers it
    if (shot === 'menu' && gap < wait) return;
    last = now;
    if (shot === 'menu' && !wait && gap < 2000) { late = Math.max(0, late + (gap > 24 ? 2 : -1)); if (late > 60) wait = 31; }
    if (!stage || warming || document.hidden || document.querySelector('.modal-back')) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Low graphics and reduced motion: the menu shows a still picture
    if ((calm || (shot === 'menu' && (resting || level(settings) === 'low' || settings.performance))) && still > 3) return;
    still++;
    // a device that cannot keep up gets a still picture behind the menu instead
    if (shot === 'menu' && gap < 2000) { slow = Math.max(0, slow + (gap > 70 ? 1 : -1)); if (slow > 25) resting = true; }
    const dt = Math.min(0.05, gap / 1000);
    if (!calm) { time += dt; step(dt); live(dt); }
    frameShot();
    if (!wait) view.pace(gap);
    paint();
  }
  function size() { const w = box.clientWidth || innerWidth, h = box.clientHeight || innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; still = 0; }
  renderer.domElement.style.cssText = 'width:100%;height:100%;display:block';
  addEventListener('resize', size);
  addEventListener('sim-settings', () => { settings = loadSettings(); applySettings(settings); size(); });
  size();
  await setSeason(seasonId);
  raf = requestAnimationFrame(loop);
  return {
    setSeason, setShot(s) { shot = s; t0 = time; out = 0; still = 0; },
    stop() { dead = true; cancelAnimationFrame(raf); clear(); renderer.dispose(); },
    tick(dt) { time += dt; step(dt); live(dt); }, draw() { frameShot(); paint(); return renderer.info.render; },
    get info() { return { shot, season: stage?.season.id, still, robots: stage?.robots.map(r => ({ x: r.x, z: r.z, blocked: stage.kit.world.poseBlocked(r.poly()) })) }; },
  };
}
