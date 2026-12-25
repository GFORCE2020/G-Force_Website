// ai.js — robots that play BIOBUZZ by themselves: they collect, launch, use the FLOWERS and park.
// They follow the same rules and the same physics as you. The level only changes how fast they drive,
// how quickly they react, how much they carry and which parts of the game they know.
import { polyPoly, boxPoly, FIELD_HALF } from './physics.js';

export const LEVELS = {
  easy: { name: 'Easy', speed: 0.42, gap: 1.9, think: 1.5, pick: 0.6, cap: 2, park: 0.4, flowers: false, about: 'Slow, carries 2, often forgets to park.' },
  normal: { name: 'Normal', speed: 0.6, gap: 1.2, think: 0.8, pick: 0.35, cap: 3, park: 0.85, flowers: false, about: 'Steady cycles, carries 3 and usually parks.' },
  hard: { name: 'Hard', speed: 0.82, gap: 0.7, think: 0.35, pick: 0.2, cap: 4, park: 1, flowers: true, about: 'Fast, full loads, uses the FLOWERS in the last minute.' },
  expert: { name: 'Expert', speed: 1, gap: 0.42, think: 0.1, pick: 0.12, cap: 4, park: 1, flowers: true, about: 'Full speed, hardly waits, plays every part of the game.' },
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

  choose(auto, left) {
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
    const off = turret ? this.yaw(dt) : 0;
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
    if (!auto && k.kind !== 'park' && this.willPark && left < 9) { this.choose(auto, left); return; }
    if (k.kind === 'piece') { if (k.p.held || k.p.locked || k.p.removed) { this.task = null; return; } k.x = k.p.x; k.z = k.p.z; if (this.way.length) this.way[this.way.length - 1] = [k.x, k.z]; }
    if (k.kind === 'shoot' && this.rules.scout(this.side).mouth !== k.mouth) { this.task = null; this.wait = this.L.think; return; } // the HIVE tipped: go to the other end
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
        if ((this.shotT -= dt) <= 0 && off < 0.2 && Math.abs(e) < 0.25) {
          this.shotT = this.L.gap * (0.8 + Math.random() * 0.4);
          const m = turret ? this.aimed(() => this.rules.score(r, false)) : this.rules.score(r, false);
          if (m) { this.miss = (this.miss || 0) + 1; if (this.miss > 4) { this.miss = 0; this.task = null; } } else { this.miss = 0; r.fire(); }
        }
      } else if (k.kind === 'flower') {
        if (Math.abs(e) < 0.2 && (this.shotT -= dt) <= 0) { this.shotT = this.L.gap; const n = r.held.length; this.rules.score(r, true); if (r.held.length < n) this.placed++; if (!r.held.some(p => p.type.startsWith('nectar')) || r.held.length === n) this.task = null; }
      } else if (k.kind === 'take' || k.kind === 'load') { if ((Math.abs(e) < 0.25 && (k.got || 0) > 2) || r.held.length >= this.L.cap) { if (!r.held.length) this.skip = k.i; else if (k.kind === 'take') this.full = 0; this.task = null; if (k.kind === 'load' && r.held.length) this.full = r.held.length; } }
      else if (k.kind === 'park') { if (left > 9) this.task = null; }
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
    const [fx, fz] = r.forward(), [rx, rz] = r.right(), go = this.L.speed * (last ? Math.min(1, 0.18 + d / 34) : 1) * (k.kind === 'piece' && Math.abs(err) > 0.6 && d < 24 ? 0.25 : 1);
    r.cmd = { fwd: (dx * fx + dz * fz) * go * (tank && Math.abs(err) > 0.7 ? 0.1 : 1), strafe: tank ? 0 : (dx * rx + dz * rz) * go, turn: Math.max(-0.8, Math.min(0.8, -err * 1.5)), boost: false, brake: false };
    this.stuck = Math.hypot(r.vx, r.vz) < 4 && Math.abs(r.w) < 0.5 ? this.stuck + dt : Math.max(0, this.stuck - dt);
    if (this.stuck > 1.1) { this.stuck = 0; this.skip = k.p || k.i; this.go('roam', r.x + (Math.random() - 0.5) * 50, r.z + (Math.random() - 0.5) * 50, { face: null }); }
  }
}
