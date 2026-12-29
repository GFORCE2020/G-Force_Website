// bots.js — the other robots in a practice match: your partner and two opponents.
// They drive with the same physics as you, go to game pieces and back to their side, and get in the
// way. They do NOT pick up or shoot anything, except a partner that runs its own code (partner.js). A piece they push into a zone still counts for that zone.
import { Robot } from './robot.js';
import { PRESETS, sameBody } from './robot-config.js';
import { polyPoly, boxPoly, FIELD_HALF } from './physics.js';
import { COLORS } from './scene.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Bots {
  constructor({ scene, world, robot, pieces, startPoses, shooter }) {
    Object.assign(this, { scene, world, robot, pieces, startPoses, shooter });
    this.list = [];
  }
  clear() { for (const b of this.list) b.r.group.removeFromParent(); this.list = []; }

  // count 3 = partner + 2 opponents, 1 = partner only. partner: a robot setup for a partner that runs its own code
  spawn(count, alliance, partner = null) {
    this.clear();
    if (partner) count = Math.max(1, count);
    const other = alliance === 'red' ? 'blue' : 'red';
    const looks = PRESETS.filter(p => p.id !== this.robot.config.id).map(p => this.shooter ? sameBody(p) : p);
    for (let i = 0; i < count; i++) {
      const side = i === 0 ? alliance : other;
      const coded = !!partner && i === 0;
      const r = new Robot(this.scene, { logoUrl: null, shooter: this.shooter, config: coded ? partner : looks[i % looks.length] });
      r.setAlliance(COLORS[side]);
      const p = this.startPoses.filter(q => q.alliance === side).find(q => this.clearAt(r, q.x, q.z, q.h)) || this.spot(r, side);
      if (!p) { r.group.removeFromParent(); continue; }
      r.setPose(p.x, p.z, p.h || 0);
      this.list.push({ r, side, coded, wait: 0.4 + i * 0.5, goal: null, toPiece: true, stuck: 0 });
    }
  }
  others(r) { return [this.robot, ...this.list.map(b => b.r)].filter(x => x !== r); }
  clearAt(r, x, z, h = 0) { const P = r.poly(x, z, h); return !this.world.poseBlocked(P) && !this.others(r).some(o => polyPoly(P, o.poly())); }
  half(side) { // the sign of the x half an alliance starts on
    return Math.sign(this.startPoses.filter(q => q.alliance === side).reduce((a, q) => a + q.x, 0)) || 1;
  }
  spot(r, side) {
    const s = this.half(side);
    for (let i = 0; i < 60; i++) { const x = s * (14 + Math.random() * 46), z = (Math.random() - 0.5) * 112; if (this.clearAt(r, x, z)) return { x, z, h: 0 }; }
    return null;
  }
  open(r, x, z) { // is a straight drive there clear of structures?
    const R = Math.hypot(r.width, r.length) * 0.8, n = Math.ceil(Math.hypot(x - r.x, z - r.z) / 5);
    for (let i = 1; i <= n; i++) if (this.world.poseBlocked(boxPoly(r.x + (x - r.x) * i / n, r.z + (z - r.z) * i / n, R, R, 0))) return false;
    return true;
  }
  pick(b, auto) {
    const lim = FIELD_HALF - 15, r = b.r, s = this.half(b.side), tries = [], cl = v => Math.max(-lim, Math.min(lim, v));
    if (b.toPiece) {
      for (const p of this.pieces.free()) if (!auto || Math.sign(p.x) === s) tries.push([cl(p.x), cl(p.z)]);
      tries.sort(() => Math.random() - 0.5); tries.splice(8);
    }
    for (let i = 0; i < 14; i++) tries.push([(auto || Math.random() < 0.75 ? s : -s) * (10 + Math.random() * (lim - 10)), (Math.random() - 0.5) * 2 * lim]);
    b.goal = tries.find(([x, z]) => Math.hypot(x - r.x, z - r.z) > 14 && this.open(r, x, z)) || null;
    b.toPiece = !b.toPiece; b.stuck = 0;
  }

  // sets every bot's drive command. live = they may move now
  think(dt, live, auto) {
    for (const b of this.list) {
      if (b.brain) { b.r.frozen = !live; b.brain.think(dt, live, auto); continue; } // plays the game (ai.js)
      if (b.remote) { b.r.frozen = true; continue; }                              // driven by a person online (versus.js)
      if (b.coded) { b.r.frozen = !live; continue; } // driven by its code (partner.js)
      const r = b.r; r.frozen = !live; r.intakeOn = live;
      r.cmd = { fwd: 0, strafe: 0, turn: 0, boost: false, brake: true };
      if (!live || (b.wait -= dt) > 0) continue;
      if (!b.goal) {
        this.pick(b, auto);
        if (!b.goal) { b.wait = 0; r.cmd = { fwd: -0.4, strafe: 0, turn: 0.4, boost: false, brake: false }; continue; } // boxed in: back out
      }
      const gx = b.goal[0] - r.x, gz = b.goal[1] - r.z, d = Math.hypot(gx, gz);
      if (d < 7) { b.goal = null; b.wait = 0.3 + Math.random() * 0.9; continue; }
      let dx = gx / d, dz = gz / d;
      // slide past robots that are ahead
      for (const o of this.others(r)) {
        const ox = o.x - r.x, oz = o.z - r.z, od = Math.hypot(ox, oz) || 1;
        if (od > 34 || (ox * gx + oz * gz) / (od * d) < 0.3) continue;
        const away = ox * gz - oz * gx > 0 ? 1 : -1, k = (34 - od) / 18;
        dx += -gz / d * away * k; dz += gx / d * away * k;
      }
      const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      const err = wrap(Math.atan2(-dx, -dz) - r.h), tank = r.drivetrain !== 'mecanum';
      const [fx, fz] = r.forward(), [rx, rz] = r.right(), go = Math.min(0.7, 0.2 + d / 45);
      r.cmd = {
        fwd: (dx * fx + dz * fz) * go * (tank && Math.abs(err) > 0.7 ? 0.1 : 1), strafe: tank ? 0 : (dx * rx + dz * rz) * go,
        turn: Math.max(-0.7, Math.min(0.7, -err * 1.4)), boost: false, brake: false,
      };
      // not getting anywhere: choose another place
      b.stuck = Math.hypot(r.vx, r.vz) < 4 && Math.abs(r.w) < 0.4 ? b.stuck + dt : Math.max(0, b.stuck - dt);
      if (b.stuck > 0.9) { b.goal = null; b.wait = 0; }
    }
  }
  move(dt) { for (const b of this.list) if (!b.remote) b.r.update(dt, this.world); }

  // Robots push each other apart by weight, then come off the walls. True when you took a real bump.
  collide() {
    const all = [this.robot, ...this.list.map(b => b.r)]; let hit = false;
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const A = all[i], B = all[j];
      if (Math.hypot(A.x - B.x, A.z - B.z) > 60) continue;
      const m = polyPoly(A.poly(), B.poly()); if (!m) continue;
      const wa = A.config.weight || 30, wb = B.config.weight || 30, ka = wb / (wa + wb), kb = 1 - ka;
      A.x += m.nx * m.depth * ka; A.z += m.nz * m.depth * ka; B.x -= m.nx * m.depth * kb; B.z -= m.nz * m.depth * kb;
      const rel = (A.vx - B.vx) * m.nx + (A.vz - B.vz) * m.nz;
      if (rel < 0) {
        const hit2 = rel * 1.15, ox = (B.x - A.x) / 2, oz = (B.z - A.z) / 2, spin = (oz * m.nx - ox * m.nz) * 0.018; // bumpers give a little; an off-centre hit turns both
        A.vx -= hit2 * ka * m.nx; A.vz -= hit2 * ka * m.nz; B.vx += hit2 * kb * m.nx; B.vz += hit2 * kb * m.nz;
        const turn = v => Math.max(-1.6, Math.min(1.6, v)); A.w += turn(-hit2 * ka * spin); B.w += turn(-hit2 * kb * spin);
        if (i === 0 && rel < -14) hit = true;
      }
      for (const r of [A, B]) { this.world.resolveRobot(() => r.poly(), (x, z) => { r.x += x; r.z += z; }); r.syncMesh(0); }
    }
    return hit;
  }
}
