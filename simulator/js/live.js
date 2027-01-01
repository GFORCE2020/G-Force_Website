// live.js — a small picture of the whole match: robots, balls, HIVES, clock and score. The host of an online
// room sends it to the guests, and a replay is a list of them.
import * as THREE from 'three';
import { holdPiece, layoutHeld } from './scoring.js';

const PERIODS = ['READY', 'COUNTDOWN', 'AUTO', 'TRANSITION', 'TELEOP', 'END'];
const TYPE = p => p.type === 'nectar-red' ? 'r' : p.type === 'nectar-blue' ? 'b' : 'y';
const v3 = new THREE.Vector3(), R = Math.round;
const fin = (v, lo, hi) => Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0;

// makes the pictures. Only balls that moved are in most of them; every tenth has everything.
export class Snapper {
  constructor() { this.old = []; this.k = 0; this.logs = -1; }
  take({ robots, pieces, rules, match, side }) {
    const full = this.k++ % 10 === 0, q = [];
    pieces.list.forEach((p, i) => {
      const h = robots.findIndex(r => r.held.includes(p)); let a;
      if (h >= 0) a = [i, 0, 0, 0, h]; else { p.mesh.getWorldPosition(v3); a = [i, R(v3.x * 10), R(v3.y * 10), R(v3.z * 10), p.locked ? -2 : -1]; }
      const key = a.join(); if (full || this.old[i] !== key) { this.old[i] = key; q.push(...a); }
    });
    const s = { p: PERIODS.indexOf(match.period), t: R(match.t * 100), c: R(match.countdown * 100), y: pieces.list.map(TYPE).join(''), q, h: rules.netState(),
      r: robots.map(r => [R(r.x * 10), R(r.z * 10), R(Math.atan2(Math.sin(r.h), Math.cos(r.h)) * 1000), R(r.turretYaw * 1000), r.intakeOn ? 1 : 0]) };
    if (full) s.f = 1;
    const n = match.log.length + match.opp.length;
    if (full || n !== this.logs) { this.logs = n; const row = (e, a) => [a, e.period === 'AUTO' ? 0 : 1, e.label, e.pts], other = side === 'red' ? 'blue' : 'red'; s.l = [...match.log.map(e => row(e, side[0])), ...match.opp.map(e => row(e, other[0]))]; }
    return s;
  }
}

// shows the pictures. mine: the number of the robot this player drives, or -1 (a replay)
export class Viewer {
  constructor({ robots, pieces, rules, match, side, mine }) { Object.assign(this, { robots, pieces, rules, match, side, mine }); this.got = 0; pieces.clear(); robots.forEach(r => { r.held.splice(0).forEach(p => p.mesh.removeFromParent()); }); }
  apply(s, jump = false) {
    if (!s || !Array.isArray(s.r) || !Array.isArray(s.q) || typeof s.y !== 'string' || s.y.length > 90) return;
    if (!this.got && !s.f) return; // wait for a complete picture
    this.got++;
    const { pieces, robots, match } = this;
    for (let i = pieces.list.length; i < s.y.length; i++) { const p = this.rules.netPiece(s.y[i]); p.mesh.visible = false; }
    s.r.forEach((a, i) => { const r = robots[i]; if (!r || (i === this.mine && PERIODS[s.p] !== 'END') || !Array.isArray(a)) return; /* at the end our own robot goes where the host scored it */ r.net = { x: fin(a[0], -720, 720) / 10, z: fin(a[1], -720, 720) / 10, h: fin(a[2], -3200, 3200) / 1000, yaw: fin(a[3], -7000, 7000) / 1000 }; r.intakeOn = !!a[4]; if (jump || this.got === 1) { r.setPose(r.net.x, r.net.z, r.net.h); r.turretYaw = r.net.yaw; } });
    for (let k = 0; k + 4 < s.q.length; k += 5) {
      const p = pieces.list[s.q[k]], h = s.q[k + 4]; if (!p) continue;
      const now = robots.find(r => r.held.includes(p)), want = h >= 0 ? robots[h] : null;
      if (now && now !== want) { now.held.splice(now.held.indexOf(p), 1); layoutHeld(now); }
      if (want) { if (now !== want) holdPiece(want, p); p.net = null; p.mesh.visible = true; continue; }
      const pos = [fin(s.q[k + 1], -900, 900) / 10, fin(s.q[k + 2], -50, 1200) / 10, fin(s.q[k + 3], -900, 900) / 10];
      if (p.mesh.parent !== pieces.group) { pieces.group.attach(p.mesh); p.x = p.mesh.position.x; p.y = p.mesh.position.y; p.z = p.mesh.position.z; }
      p.held = false; p.locked = h === -2;
      if (jump || !p.mesh.visible) { [p.x, p.y, p.z] = pos; p.mesh.position.set(...pos); p.mesh.visible = true; }
      p.net = pos;
    }
    if (Array.isArray(s.h) && s.h.length === 12 && s.h.every(Number.isFinite)) { this.hive = s.h; this.rules.netApply(s.h); }
    if (Array.isArray(s.l)) { const mk = a => s.l.filter(e => Array.isArray(e) && (e[0] === this.side[0]) === a).slice(0, 80).map(e => ({ period: e[1] ? 'TELEOP' : 'AUTO', label: String(e[2]).slice(0, 60), pts: fin(+e[3], 0, 200) })); match.log = mk(true); match.opp = mk(false); }
    match.t = fin(s.t, 0, 20000) / 100; match.countdown = fin(s.c, 0, 400) / 100; match.period = PERIODS[s.p] || 'READY';
  }
  tick(dt) {
    const k = 1 - Math.exp(-dt * 14);
    for (const r of this.robots) { const n = r.net; if (!n) continue;
      const dx = (n.x - r.x) * k, dz = (n.z - r.z) * k, dh = Math.atan2(Math.sin(n.h - r.h), Math.cos(n.h - r.h)) * k; r.vx = dx / dt; r.vz = dz / dt; r.x += dx; r.z += dz; r.h += dh; r.turretYaw += Math.atan2(Math.sin(n.yaw - r.turretYaw), Math.cos(n.yaw - r.turretYaw)) * k;
      const f = -(dx * Math.sin(r.h) + dz * Math.cos(r.h)); for (let i = 0; i < 4; i++) r.wheelAngles[i] -= f / r.wheelR; r.syncMesh(dt); }
    for (const p of this.pieces.list) { const n = p.net; if (!n || p.held) continue; const x = p.x; p.vx = (n[0] - p.x) * k / dt; p.vz = (n[2] - p.z) * k / dt; p.x += (n[0] - p.x) * k; p.y += (n[1] - p.y) * k; p.z += (n[2] - p.z) * k; if (Math.abs(p.x - x) < 1e-4) p.vx = 0; this.pieces.sync(p); }
  }
}
