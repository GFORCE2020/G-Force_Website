// partner.js — your alliance partner running its own auto code (Pedro Pathing, Road Runner or a .pp file),
// read the same way as Run my code. It follows its paths, uses its intake and shoots through the season's
// own rules, so whatever it scores counts for the alliance.
import { parsePedro, chainRunSteps, toSim, headingToSim } from './pedro-import.js';
import { PathFollower } from './path-simulator.js';

const STOP = { fwd: 0, strafe: 0, turn: 0, boost: false, brake: true };

// During a wait or a shot the robot holds where its last path ended (as Pedro Pathing holds the end
// point), so a bump from another robot does not move it on. A tank drive cannot strafe, so it brakes.
export function holdCmd(r, p) {
  if (!p) return STOP;
  const ex = p.x - r.x, ez = p.z - r.z, e = Math.atan2(Math.sin(p.h - r.h), Math.cos(p.h - r.h));
  if (Math.hypot(ex, ez) < 0.6 && Math.abs(e) < 0.03) return STOP;
  const [fx, fz] = r.forward(), [rx, rz] = r.right(), k = v => Math.max(-0.5, Math.min(0.5, v));
  if (r.drivetrain !== 'mecanum') return { ...STOP, turn: k(-e * 2) };
  return { fwd: k((ex * fx + ez * fz) * 0.09), strafe: k((ex * rx + ez * rz) * 0.09 / 0.85), turn: k(-e * 2), boost: false, brake: false };
}

// The paths in a piece of code that can run, or null when there are none.
// opts are your choices in the partner's list: use = {path: on or off}, cmd = {path: 'none', 'intake', 'shoot' or 'both'},
// pre = shoot the preload, turret = the turret aims. What is not in them stays as the code says.
export function readPartnerCode(text, rot = 0, opts = {}) {
  if (!String(text || '').trim()) return null;
  let r; try { r = parsePedro(text, { rrRot: rot }); } catch { return null; }
  const all = r.chains.filter(c => !c.error).map(c => { c.run = chainRunSteps(c); return c; }).filter(c => c.run.some(s => s.samples));
  const first = all.find(c => c.used), seen = {};
  if (!first) return null;
  for (const c of all) {
    c.key = c.name + '#' + (seen[c.name] = (seen[c.name] ?? -1) + 1);
    c.used = opts.use?.[c.key] ?? c.used;
    c.len = c.run.reduce((a, s) => a + (s.samples ? s.samples[s.samples.length - 1].d : 0), 0);
    c.waits = c.run.reduce((a, s) => a + (s.wait || 0), 0);
    const v = opts.cmd?.[c.key]; c.own = c.cmd || {};
    if (v) c.cmd = { ...c.own, intake: v === 'intake' || v === 'both', shoot: v === 'shoot' || v === 'both' };
  }
  return { r, all, first, list: all.filter(c => c.used), pre: opts.pre ?? !!r.preShoot, turret: opts.turret };
}

export class PartnerRun {
  constructor(robot, { r, list, first, pre, turret }, { rules, speed = 0.7, aim = false }) {
    Object.assign(this, { robot, rules, speed, aim: turret ?? (aim || !!r.turret || !!robot.config.turret) });
    const steps = [];
    const begin = !list.length || list[0] === first; // without its first path the robot starts at the next one
    if (begin && list.length && pre) steps.push({ shoot: true });
    if (begin && list.length && r.preWait) steps.push({ wait: r.preWait });
    for (const c of list) {
      const cmd = c.cmd || {}, last = c.run.map(s => !!s.samples).lastIndexOf(true);
      c.run.forEach((st, k) => {
        steps.push({ ...st, intake: cmd.intake });
        if (k === last && cmd.shoot) steps.push({ shoot: true, intake: cmd.intake });
        if (k === last && cmd.wait) steps.push({ wait: cmd.wait, intake: cmd.intake });
      });
    }
    this.steps = steps; this.i = -1; this.f = null; this.shots = 0; this.wait = 0; this.intakeT = 0; this.done = false; this.scored = 0;
    // where the code starts
    const st = begin && r.start, at = (list[0] || first).run.find(s => s.samples).samples[0];
    this.start = st ? { ...toSim(st.x, st.y), h: headingToSim(st.h) } : { x: at.x, z: at.z, h: at.h };
  }
  place() { this.robot.setPose(this.start.x, this.start.z, this.start.h); this.hold = { ...this.start }; }

  update(dt) {
    const R = this.robot;
    if (this.done) return;
    if (this.intake && R.held.length < 6 && this.rules.intake) {
      R.intakeOn = true;
      if ((this.intakeT -= dt) <= 0) { this.intakeT = 0.15; this.rules.intake(R); }
    } else R.intakeOn = false;
    if (this.f) { this.f.update(dt); if (this.f.state === 'running') return; const e = this.f.samples[this.f.samples.length - 1]; this.hold = { x: e.x, z: e.z, h: e.h }; this.f = null; R.cmd = STOP; return this.next(); }
    R.cmd = holdCmd(R, this.hold);
    if (this.shots > 0) { if ((this.shotT -= dt) <= 0) { this.shotT = 0.4; this.shoot(); } return; }
    if (this.wait > 0) { if ((this.wait -= dt) <= 0) this.next(); return; }
    this.next();
  }
  next() {
    const R = this.robot, st = this.steps[++this.i];
    R.cmd = STOP;
    if (!st) { this.stop(); return; }
    this.intake = !!st.intake && R.has('intake');
    if (st.shoot) { this.shots = 8; this.shotT = 0.15; return; }
    if (st.wait != null) { this.wait = Math.max(0.01, st.wait); return; }
    this.f = new PathFollower(R, st.samples, { speed: this.speed });
  }
  shoot() {
    const R = this.robot;
    if (!R.held.length || !this.rules.score) { this.shots = 0; return; }
    const m = this.aimed(() => this.rules.score(R, false));
    if (m) { this.shots = 0; return; }
    this.shots--; this.scored++;
    if (!R.held.length) this.shots = 0;
  }
  // a turret (or code that says it has one) points the launcher at the goal
  aimed(fn) {
    if (!this.aim || !this.rules.aimPoint) return fn();
    const R = this.robot, [x, z] = this.rules.aimPoint(R), h = R.h;
    R.bodyH = h; R.h = Math.atan2(-(x - R.x), -(z - R.z));
    try { return fn(); } finally { R.h = h; R.bodyH = undefined; }
  }
  stop() { this.done = true; this.f = null; this.shots = 0; this.robot.cmd = STOP; this.robot.intakeOn = false; }
}
