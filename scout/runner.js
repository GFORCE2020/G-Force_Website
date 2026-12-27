// runner.js — runs a team's auto on the flat field with the simulator's own rules: the same path follower,
// wheel and acceleration model, BIOBUZZ obstacles, and shoot / intake / wait steps, without the 3D.
// Follower: simulator/js/path-simulator.js. Robot: simulator/js/robot.js. Steps: simulator/js/partner.js.
// Keep the numbers here the same as in those files.
import { World, boxPoly } from '../simulator/js/physics.js';
import { chainRunSteps, toSim, headingToSim } from './pedro-import.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const BOT = { size: 17.5, maxSpeed: 60, turn: 206 * Math.PI / 180, strafe: 0.85, accel: 180, turnAccel: 14 }; // the simulator's practice robot
const LOAD = 4; // a robot holds up to 4 game pieces and starts with 4
const STOP = { fwd: 0, strafe: 0, turn: 0, brake: true };

const world = new World();
for (const sx of [-1, 1]) world.addPoly(boxPoly(sx * 24.73, 0, 2, 38.95), 'HIVE frame');
for (const [x, z] of [[-24, -68.5], [68.5, -24], [24, 68.5], [-68.5, 24]]) world.addCircle(x, z, 3.4, 'FLOWER');

class Bot {
  constructor(p, vmax) { this.x = p.x; this.z = p.z; this.h = p.h; this.vx = this.vz = this.w = 0; this.maxSpeed = vmax; this.cmd = STOP; this.contacts = []; }
  forward() { return [-Math.sin(this.h), -Math.cos(this.h)]; }
  right() { return [Math.cos(this.h), -Math.sin(this.h)]; }
  update(dt) {
    const c = this.cmd, m = Math.max(1, Math.abs(c.fwd) + Math.abs(c.strafe) + Math.abs(c.turn));
    const vF = c.fwd / m, vS = c.strafe / m, vT = c.turn / m, [fx, fz] = this.forward(), [rx, rz] = this.right();
    let tvx = (fx * vF + rx * vS * BOT.strafe) * this.maxSpeed, tvz = (fz * vF + rz * vS * BOT.strafe) * this.maxSpeed, tw = -vT * BOT.turn;
    if (c.brake) tvx = tvz = tw = 0;
    const k = c.brake ? 2.5 : 1, acc = BOT.accel * k * dt, dvx = tvx - this.vx, dvz = tvz - this.vz, dl = Math.hypot(dvx, dvz);
    if (dl > acc) { this.vx += dvx / dl * acc; this.vz += dvz / dl * acc; } else { this.vx = tvx; this.vz = tvz; }
    const ta = BOT.turnAccel * k * dt; this.w += Math.max(-ta, Math.min(ta, tw - this.w));
    this.x += this.vx * dt; this.z += this.vz * dt; this.h += this.w * dt;
    this.contacts = world.resolveRobot(() => boxPoly(this.x, this.z, BOT.size, BOT.size, this.h), (dx, dz, nx, nz) => {
      this.x += dx; this.z += dz;
      const vn = this.vx * nx + this.vz * nz; if (vn < 0) { this.vx -= vn * nx; this.vz -= vn * nz; }
    });
  }
}

class Follower {
  constructor(bot, S, speed) { this.r = bot; this.S = S; this.speed = speed; this.total = S[S.length - 1].d; this.idx = 0; this.stuck = 0; this.state = 'running'; }
  update(dt) {
    const r = this.r, S = this.S, end = S[S.length - 1];
    let best = this.idx, bd = Infinity;
    for (let i = this.idx; i < Math.min(S.length, this.idx + 80); i++) { const d = Math.hypot(S[i].x - r.x, S[i].z - r.z); if (d < bd) { bd = d; best = i; } }
    this.idx = best;
    const distEnd = Math.hypot(end.x - r.x, end.z - r.z), remaining = this.total - S[this.idx].d + distEnd * (this.idx > S.length - 4 ? 1 : 0);
    let t = this.idx; while (t < S.length - 1 && S[t].d - S[this.idx].d < 10) t++; // looks 10 in ahead
    const ex = S[t].x - r.x, ez = S[t].z - r.z, [fx, fz] = r.forward(), [rx, rz] = r.right();
    const sp = this.speed * Math.min(1, (this.idx > S.length - 30 ? distEnd : remaining) / 18 + 0.08); // slows down near the end
    const herr = wrap(((this.idx >= S.length - 2 || distEnd < 3) ? end.h : S[Math.min(S.length - 1, this.idx + 4)].h) - r.h);
    const lf = ex * fx + ez * fz, ls = ex * rx + ez * rz, m = Math.hypot(lf, ls) || 1, k = distEnd < 4 ? Math.min(1, distEnd / 4) : 1;
    r.cmd = { fwd: (lf / m) * sp * k, strafe: (ls / m) * sp * k / 0.85, turn: Math.max(-1, Math.min(1, -herr * 2.2)) * Math.max(0.35, this.speed), brake: false };
    if (distEnd < 1.6 && Math.abs(herr) < 0.05 && this.idx >= S.length - 3) { this.state = 'done'; r.cmd = STOP; return; }
    const hit = r.contacts.length > 0;
    if (Math.hypot(r.vx, r.vz) < 2 && Math.abs(r.w) < 0.05 && (distEnd > 3 || hit)) this.stuck += dt; else this.stuck = 0;
    if (this.stuck > 2.5) { this.state = 'stuck'; r.cmd = STOP; }
  }
}
// waiting or shooting: the robot holds where its last path ended
function hold(r, p) {
  const ex = p.x - r.x, ez = p.z - r.z, e = wrap(p.h - r.h);
  if (Math.hypot(ex, ez) < 0.6 && Math.abs(e) < 0.03) return STOP;
  const [fx, fz] = r.forward(), [rx, rz] = r.right(), k = v => Math.max(-0.5, Math.min(0.5, v));
  return { fwd: k((ex * fx + ez * fz) * 0.09), strafe: k((ex * rx + ez * rz) * 0.09 / 0.85), turn: k(-e * 2), brake: false };
}

// the paths, shots, intakes and waits in the code, in order
export function stepsFromCode(r) {
  const list = r.chains.filter(c => c.used && !c.error).map(c => ({ c, run: chainRunSteps(c) })).filter(x => x.run.some(s => s.samples)), out = [];
  if (!list.length) return { steps: [], start: null };
  if (r.preShoot) out.push({ act: 'shoot', name: 'Start' });
  if (r.preWait) out.push({ act: 'wait', wait: r.preWait, name: 'Start' });
  for (const { c, run } of list) {
    const cmd = c.cmd || {}, last = run.map(s => !!s.samples).lastIndexOf(true), name = c.name;
    run.forEach((st, k) => {
      out.push(st.samples ? { act: cmd.intake ? 'intake' : 'drive', samples: st.samples, name } : { act: 'wait', wait: st.wait, name });
      if (k === last && cmd.shoot) out.push({ act: 'shoot', name });
      if (k === last && cmd.wait) out.push({ act: 'wait', wait: cmd.wait, name });
    });
  }
  const f = list[0].run.find(s => s.samples).samples[0];
  return { steps: out, start: r.start ? { ...toSim(r.start.x, r.start.y), h: headingToSim(r.start.h) } : { x: f.x, z: f.z, h: f.h } };
}

// runs the steps and returns the robot's place every 0.05 s: [{ x, z, h, t, act, name }], plus what it hit and what was blocked
export function runSteps({ steps, start }, speed) {
  if (!steps.length || !start) return null;
  const vmax = Math.max(BOT.maxSpeed, speed), frac = speed / vmax, bot = new Bot(start, vmax), dt = 1 / 60, log = [], hits = [], blocked = [];
  let t = 0, n = 0, held = LOAD, rest = { ...start }, lastHit = -9, act = '', name = '';
  const put = () => log.push({ x: bot.x, z: bot.z, h: bot.h, t, act, name });
  const tick = st => {
    bot.update(dt); t += dt; if (++n % 3 === 0) put();
    if (bot.contacts.length) { if (t - lastHit > 0.8) hits.push({ t, what: bot.contacts[0], name: st.name }); lastHit = t; }
  };
  for (const st of steps) {
    act = st.act; name = st.name; put();
    if (st.samples) {
      const f = new Follower(bot, st.samples, frac);
      while (f.state === 'running' && t < 120) { f.update(dt); tick(st); }
      if (f.state === 'stuck') blocked.push(st.name);
      const e = st.samples[st.samples.length - 1]; rest = { x: e.x, z: e.z, h: e.h };
      if (st.act === 'intake') held = LOAD; // it can't know what was really picked up, so it counts as full
    } else { // one shot every 0.4 s until it is empty, as in the simulator
      const s = st.act === 'shoot' ? (held ? 0.15 + 0.4 * (held - 1) + 0.5 : 0.45) : st.wait, to = t + s;
      if (st.act === 'shoot') held = 0;
      while (t < to - 1e-6 && t < 120) { bot.cmd = hold(bot, rest); tick(st); }
    }
    if (t >= 120) break;
  }
  act = ''; put();
  return { log, hits, blocked };
}
