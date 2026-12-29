// ai.js — robots that play BIOBUZZ by themselves: they collect, launch, use the FLOWERS and park.
// They follow the same rules and the same physics as you. The level only changes how fast they drive,
// how quickly they react, how much they carry and which parts of the game they know.
import { polyPoly, boxPoly, FIELD_HALF } from './physics.js';

export const LEVELS = {
  easy: { name: 'Easy', speed: 0.42, gap: 1.9, think: 1.5, pick: 0.6, cap: 2, park: 0.4, flowers: false, about: 'Slow, carries 2, often forgets to park.' },
  normal: { name: 'Normal', speed: 0.6, gap: 1.2, think: 0.8, pick: 0.35, cap: 3, park: 0.85, flowers: false, about: 'Steady cycles, carries 3 and usually parks.' },
  hard: { name: 'Hard', speed: 0.92, gap: 0.45, think: 0.1, pick: 0.2, cap: 4, park: 1, flowers: true, pro: true, about: 'Shoots while driving and plans the next HIVE TIP, but a little slower than Expert.' },
  expert: { name: 'Expert', speed: 1, gap: 0.16, think: 0, pick: 0.06, cap: 4, park: 1, flowers: true, pro: true, boost: true, about: 'As fast as the leaderboard allows. Shoots while driving, plans the next HIVE TIP and takes the FLOWERS.' },
};
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const STOP = { fwd: 0, strafe: 0, turn: 0, boost: false, brake: true };
// ways round the HIVE frame, whose two sides are walls
const VIA = [[-40, -32], [-40, 32], [0, -32], [0, 32], [40, -32], [40, 32], [-46, 0], [46, 0]];

export class Brain {
  constructor({ robot, side, level, rules, pieces, world, match, bots, slot = 0, timing }) {
    Object.assign(this, { r: robot, side, L: LEVELS[level] || LEVELS.normal, rules, pieces, world, match, bots, slot, timing });
    this.reset();
  }
  reset() { this.task = null; this.wait = 0.3 + this.slot * 0.35; this.t = 0; this.shotT = 0; this.stuck = 0; this.way = []; this.willPark = Math.random() < this.L.park; this.placed = 0; }
  get half() { return this.side === 'red' ? -1 : 1; }

  clear(ax, az, bx, bz) {
    const r = this.r, R = Math.max(r.width, r.length) * 1.12, d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / 5));
    for (let i = 1; i <= n; i++) { const P = boxPoly(ax + (bx - ax) * i / n, az + (bz - az) * i / n, R, R, 0); for (const o of this.world.obstacles) if (o.kind === 'poly' && polyPoly(P, o.pts)) return false; }
    return true;
  }
  // straight there, or by one or two corners round the HIVE
  route(x, z) {
    const r = this.r; if (this.clear(r.x, r.z, x, z)) return [[x, z]];
    let best = null, bd = 1e9; const len = (a, b, c, d) => Math.hypot(a - c, b - d);
    const from = VIA.filter(v => this.clear(r.x, r.z, v[0], v[1])), to = VIA.filter(v => this.clear(v[0], v[1], x, z));
    for (const a of from) for (const b of to) {
      if (a !== b && !this.clear(a[0], a[1], b[0], b[1])) continue;
      const d = len(r.x, r.z, ...a) + len(...a, ...b) + len(...b, x, z); if (d < bd) { bd = d; best = a === b ? [a, [x, z]] : [a, b, [x, z]]; }
    }
    return best || [[x, z]];
  }
  go(kind, x, z, extra = {}) { const lim = FIELD_HALF - 11; x = Math.max(-lim, Math.min(lim, x)); z = Math.max(-lim, Math.min(lim, z)); this.task = { kind, x, z, age: 0, ...extra }; this.way = this.route(x, z); }

  // Expert: the closest place on our half where the raised CELL (after any shots still in the air) can be hit
  spot(up) {
    const r = this.r, s = up ? 1 : -1; let best = null, bd = 1e9;
    for (let x = 10; x <= 58; x += 8) for (let z = 34; z <= 60; z += 6.5) {
      if (Math.hypot(x - 12.5, z - 24) > 60) continue;
      const X = this.half * x, Z = s * z, d = Math.hypot(X - r.x, Z - r.z) + (this.clear(r.x, r.z, X, Z) ? 0 : 40) + (this.bots().some(o => o !== r && Math.hypot(o.x - X, o.z - Z) < 22) ? 30 : 0);
      if (d < bd) { bd = d; best = [X, Z]; }
    }
    return [best[0], best[1], bd];
  }
  choosePro(auto, left) {
    const r = this.r, s = this.rules.scout(this.side), held = r.held.length, mates = this.bots().filter(o => o !== r && o.side === this.side && o.brain && o.brain.task).map(o => o.brain.task);
    const near = q => Math.hypot(q.x - r.x, q.z - r.z), nectar = r.held.filter(p => p.type === 'nectar-' + this.side).length;
    const up = s.count + s.air >= 6 ? 1 - s.mouth : s.mouth, need = up === s.mouth ? 6 - s.count - s.air : 6;
    if (!auto && left < 2.2 + Math.hypot(r.x - s.load[0], r.z - s.load[1]) / 48) return this.go('park', s.load[0], s.load[1], { face: null });
    if (!auto && left < 59.5 && left > 5) {
      const open = s.flowers.filter(f => f.top !== 'nectar-' + this.side && !mates.some(t => t.kind === 'flower' && t.i === f.i)).sort((a, b) => near(a) - near(b));
      if (nectar && open.length) return this.at('flower', open[0]);
      if (open.length && s.nectar > 0 && held < 2 && left > 9 && !mates.some(t => t.kind === 'load')) return this.go('load', s.load[0], s.load[1], { face: null, max: Math.min(4, open.length + held) });
    }
    const go = () => { const [x, z] = this.spot(up); this.go('shoot', x, z, { mouth: up }); };
    if (held >= 4 || (held && (held >= need || left < 9))) return go();
    const taken = p => mates.some(t => t.p === p), spot = this.spot(up);
    let best = null, bd = 1e9;
    for (const p of this.pieces.free()) {
      if (p === this.skip || taken(p) || Math.abs(p.x) > 69 || Math.abs(p.z) > 69 || (p.type.startsWith('nectar') && p.type !== 'nectar-' + this.side) || s.garden(p) || (auto && Math.sign(p.x) !== this.half)) continue;
      const back = Math.hypot(p.x - spot[0], p.z - spot[1]);
      const d = near(p) + (this.clear(r.x, r.z, p.x, p.z) ? 0 : 35) + (Math.sign(p.x) === this.half ? 0 : 12) + back * 0.35; if (d < bd) { bd = d; best = p; }
    }
    // the FLOWERS hold POLLEN too, but near the end those are worth more where they are
    const fl = (left > 75 || !best) && s.flowers.filter(f => f.pollen > 1 && this.skip !== f.i && (!auto || Math.sign(f.x) === this.half) && !mates.some(t => t.i === f.i)).map(f => [f, near(f) + (4 - held) * 4 + Math.hypot(f.x - spot[0], f.z - spot[1]) * 0.35 - (Math.min(f.pollen, 4 - held) - 1) * 22]).sort((a, b) => a[1] - b[1])[0];
    if (held && Math.min(bd, fl ? fl[1] : 1e9) > spot[2] + 45) return go();
    if (fl && fl[1] < bd) return this.at('take', fl[0]);
    if (best) return this.go('piece', best.x, best.z, { p: best });
    if (held) return go();
    this.skip = null; const [x, z] = spot; this.go('roam', x, z, { face: null });
  }
  // Expert shoots whenever the raised CELL is in reach, also while driving
  fireAway(dt, off, left, auto) {
    const r = this.r, k = this.task; this.shotT -= dt;
    if (!r.held.length || this.shotT > 0 || off > 0.25 || (k && (k.kind === 'flower' || k.kind === 'load'))) return;
    const s = this.rules.scout(this.side); if (s.count + s.air >= 6) return;
    this.aimed(() => { const a = this.rules.aim(r); if (a.state !== 'ready' || a.text.includes('FLOWER') || this.rules.score(r, false)) return; this.shotT = this.L.gap; r.fire(); });
  }

  choose(auto, left) {
    if (this.L.pro) return this.choosePro(auto, left);
    const r = this.r, s = this.rules.scout(this.side), held = r.held.length, nectar = r.held.filter(p => p.type.startsWith('nectar')).length;
    const mate = this.bots().filter(o => o !== r && o.side === this.side);
    if (!auto && this.willPark && left < 9 + Math.hypot(r.x - s.load[0], r.z - s.load[1]) / (24 * this.L.speed + 8)) return this.go('park', s.load[0], s.load[1], { face: null });
    // last minute: NECTAR into a FLOWER we do not own yet
    if (!auto && this.L.flowers && left < 60 && left > 14) {
      const open = s.flowers.filter(f => f.top !== 'nectar-' + this.side).sort((a, b) => Math.hypot(a.x - r.x, a.z - r.z) - Math.hypot(b.x - r.x, b.z - r.z));
      if (nectar && open.length) { const f = open[Math.min(this.slot, open.length - 1)]; return this.at('flower', f); }
      if (!held && s.nectar > 0 && open.length && this.placed < 4) return this.go('load', s.load[0], s.load[1], { face: null });
    }
    if (held >= Math.min(this.L.cap, this.full || 9) || (held && left < 20)) return this.shoot(s);
    const claimed = p => mate.some(o => o.brain && o.brain.task && o.brain.task.p === p);
    const free = this.pieces.free().filter(p => !claimed(p) && Math.abs(p.x) < 69 && Math.abs(p.z) < 69 && !(p.type.startsWith('nectar') && p.type !== 'nectar-' + this.side) && !s.garden(p) && (!auto || Math.sign(p.x) === this.half));
    let best = null, bd = 1e9;
    for (const p of free) { if (this.skip === p) continue; const d = Math.hypot(p.x - r.x, p.z - r.z) + (this.clear(r.x, r.z, p.x, p.z) ? 0 : 45) + (Math.sign(p.x) === this.half ? 0 : 25); if (d < bd) { bd = d; best = p; } }
    const fl = s.flowers.filter(f => f.pollen && (!auto || Math.sign(f.x) === this.half) && !mate.some(o => o.brain && o.brain.task && o.brain.task.i === f.i)).map(f => [f, Math.hypot(f.x - r.x, f.z - r.z) + 15 + (this.skip === f.i ? 200 : 0)]).sort((a, b) => a[1] - b[1])[0];
    if (best && (!fl || bd < fl[1])) return this.go('piece', best.x, best.z, { p: best });
    if (fl) return this.at('take', fl[0]);
    if (held) return this.shoot(s);
    this.skip = null; this.go('roam', this.half * (25 + Math.random() * 30), (Math.random() - 0.5) * 90, { face: null });
  }
  // stand in front of a FLOWER, which is on a wall
  at(kind, f) { const d = this.r.length / 2 + 5, wx = Math.abs(f.x) > 60, x = wx ? f.x - Math.sign(f.x) * d : f.x, z = wx ? f.z : f.z - Math.sign(f.z) * d; this.go(kind, x, z, { i: f.i, face: [f.x, f.z] }); }
  shoot(s) { const z = (s.mouth ? 1 : -1) * (46 - this.slot % 2 * 6), x = this.half * (this.slot % 2 ? 46 : 26); this.go('shoot', x, z, { mouth: s.mouth }); }

  aimed(fn) { const r = this.r, [x, z] = this.rules.aimPoint(r), h = r.h; r.bodyH = h; r.h = Math.atan2(-(x - r.x), -(z - r.z)); try { return fn(); } finally { r.h = h; r.bodyH = undefined; } }
  yaw(dt) { const r = this.r, [x, z] = this.rules.aimPoint(r), d = wrap(Math.atan2(-(x - r.x), -(z - r.z)) - r.h - r.turretYaw); r.turretYaw += Math.sign(d) * Math.min(Math.abs(d), dt * 6); return Math.abs(d); }

  think(dt, live, auto) {
    const r = this.r, turret = !!r.config.turret; r.cmd = { ...STOP };
    if (!live) { r.intakeOn = false; return; }
    const left = auto ? this.timing.auto - this.match.t + 200 : this.timing.teleop - this.match.t;
    const off = turret ? this.yaw(dt) : 0, pro = this.L.pro && turret;
    if (pro) this.fireAway(dt, off, left, auto);
    // collecting works while driving, like a real intake
    const T = this.task, want = T && ['piece', 'take', 'load', 'roam'].includes(T.kind) && r.held.length < this.L.cap; r.intakeOn = !!want;
    if (want && (this.t -= dt) <= 0) {
      this.t = this.L.pick; const n = r.held.length;
      if (T.kind !== 'load' || Math.hypot(r.x - T.x, r.z - T.z) < 8) this.rules.intake(r);
      if (r.held.length > n) { if (T.kind === 'piece') this.task = null; T.got = 0; } else if (T.kind !== 'piece') T.got = (T.got || 0) + (this.near ? 1 : 0);
    }
    if ((this.wait -= dt) > 0) return;
    if (!this.task) { this.choose(auto, left); if (!this.task) return; }
    const k = this.task; k.age += dt; this.near = false;
    if (!auto && k.kind !== 'park' && this.willPark && left < (this.L.pro ? 2.2 + Math.hypot(r.x - this.half * 63, r.z - this.half * 35) / 48 : 9)) { this.choose(auto, left); return; }
    if (pro && k.kind === 'shoot' && !r.held.length) { this.task = null; return; }
    if (pro && k.kind !== 'park' && k.kind !== 'shoot' && k.age > (k.kind === 'piece' ? 3.5 : 6)) { this.skip = k.p || k.i; this.task = null; return; }
    if (k.kind === 'piece') { if (k.p.held || k.p.locked || k.p.removed) { this.task = null; return; } k.x = k.p.x; k.z = k.p.z; if (this.way.length) this.way[this.way.length - 1] = [k.x, k.z]; }
    if (k.kind === 'shoot' && this.rules.scout(this.side).mouth !== k.mouth && !(pro && this.rules.scout(this.side).count + this.rules.scout(this.side).air >= 6)) { this.task = null; this.wait = this.L.think; return; } // the HIVE tipped: go to the other end
    if (k.age > 9) { this.skip = k.p || k.i; this.task = null; return; }

    const way = this.way, g = way[0] || [k.x, k.z], gx = g[0] - r.x, gz = g[1] - r.z, d = Math.hypot(gx, gz), last = way.length <= 1;
    if (!last && d < 9) { way.shift(); return; }
    const stop = k.kind === 'piece' ? 1 : k.kind === 'shoot' ? 6 : 3;
    if (last && d < stop + 2) {
      this.near = true;
      const face = k.kind === 'shoot' && !turret ? this.rules.aimPoint(r) : k.face;
      let e = 0; if (face) { e = wrap(Math.atan2(-(face[0] - r.x), -(face[1] - r.z)) - r.h); r.cmd = { ...STOP, brake: Math.abs(e) < 0.05, turn: Math.max(-0.6, Math.min(0.6, -e * 1.6)) }; }
      if (k.kind === 'shoot') {
        if (!r.held.length) { this.task = null; this.wait = this.L.think; return; }
        if (!pro && (this.shotT -= dt) <= 0 && off < 0.2 && Math.abs(e) < 0.25) {
          this.shotT = this.L.gap * (0.8 + Math.random() * 0.4);
          const m = turret ? this.aimed(() => this.rules.score(r, false)) : this.rules.score(r, false);
          if (m) { this.miss = (this.miss || 0) + 1; if (this.miss > 4) { this.miss = 0; this.task = null; } } else { this.miss = 0; r.fire(); }
        }
      } else if (k.kind === 'flower') {
        if (Math.abs(e) < 0.2 && (this.shotT -= dt) <= 0) { this.shotT = this.L.gap; const n = r.held.length; this.rules.score(r, true); if (r.held.length < n) this.placed++; if (!r.held.some(p => p.type.startsWith('nectar')) || r.held.length === n) this.task = null; }
      } else if (k.kind === 'take' || k.kind === 'load') { if ((Math.abs(e) < 0.25 && (k.got || 0) > 2) || r.held.length >= (k.max || this.L.cap)) { if (!r.held.length) this.skip = k.i; else if (k.kind === 'take') this.full = 0; this.task = null; if (k.kind === 'load' && r.held.length) this.full = r.held.length; } }
      else if (k.kind === 'park') { if (left > 9 && !pro) this.task = null; }
      else this.task = null;
      if (k.kind !== 'piece') return;
    }
    if (!this.task) return;
    // drive: go round other robots, face the way we are going (or the thing we want)
    let dx = gx / (d || 1), dz = gz / (d || 1);
    for (const o of this.bots()) {
      if (o === r) continue; const ox = o.x - r.x, oz = o.z - r.z, od = Math.hypot(ox, oz) || 1;
      if (od > 32 || (ox * gx + oz * gz) / (od * (d || 1)) < 0.35) continue;
      const away = ox * gz - oz * gx > 0 ? 1 : -1, f = (32 - od) / 18; dx += -gz / (d || 1) * away * f; dz += gx / (d || 1) * away * f;
    }
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const look = last && k.face && d < 26 ? [k.face[0] - r.x, k.face[1] - r.z] : [dx, dz], err = wrap(Math.atan2(-look[0], -look[1]) - r.h), tank = r.drivetrain !== 'mecanum';
    const [fx, fz] = r.forward(), [rx, rz] = r.right(), go = this.L.speed * (last ? Math.min(1, (pro ? (k.kind === 'piece' ? 0.5 : 0.24) : 0.18) + d / 34) : 1) * (k.kind === 'piece' && Math.abs(err) > 0.6 && d < 24 ? 0.25 : 1);
    r.cmd = { fwd: (dx * fx + dz * fz) * go * (tank && Math.abs(err) > 0.7 ? 0.1 : 1), strafe: tank ? 0 : (dx * rx + dz * rz) * go, turn: pro ? Math.max(-1, Math.min(1, -err * 2)) : Math.max(-0.8, Math.min(0.8, -err * 1.5)), boost: !!this.L.boost && (d > 22 || !last), brake: false };
    this.stuck = Math.hypot(r.vx, r.vz) < 4 && Math.abs(r.w) < 0.5 ? this.stuck + dt : Math.max(0, this.stuck - dt);
    if (this.stuck > 1.1) { this.stuck = 0; this.skip = k.p || k.i; this.go('roam', r.x + (Math.random() - 0.5) * 50, r.z + (Math.random() - 0.5) * 50, { face: null }); }
  }
}
