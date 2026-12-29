// physics.js — 2D collision on the field floor (x/z plane, units = inches).
// Robots are oriented boxes; field structures are convex polygons or circles;
// game pieces are circles that robots can push around.

// Real gravity. The other numbers are our estimates for hollow polyethylene balls on foam TILES:
// the manual gives the ball sizes but not their weight or bounce.
export const GRAVITY = 386; // in/s²
const BOUNCE = { floor: 0.5, wall: 0.65, robot: 0.3, ball: 0.6 }, GRIP = { floor: 0.55, wall: 0.3, robot: 0.35, ball: 0.15 }, ROLL = 22;
const AIR = 0.0012; // air drag, 1/in: about what a light 2.8 in ball gets

// Air on a flying ball: drag against the motion, and lift from its spin (backspin carries, topspin dips).
export function air(p, dt) {
  const w = p.w, v = Math.hypot(p.vx, p.vy, p.vz), k = AIR * dt, ax = -v * p.vx + p.r * (w[1] * p.vz - w[2] * p.vy), ay = -v * p.vy + p.r * (w[2] * p.vx - w[0] * p.vz), az = -v * p.vz + p.r * (w[0] * p.vy - w[1] * p.vx);
  p.vx += ax * k; p.vy += ay * k - GRAVITY * dt; p.vz += az * k;
}
// A ball touches a surface that faces n and moves at s. It bounces back by e, and grip (mu) turns
// sliding into spin and spin into speed. A hollow ball has 2/3 of m·r² as its inertia.
// press: extra push into the surface (its weight on the floor).
export function touch(p, nx, ny, nz, e, mu, s = [0, 0, 0], press = 0) {
  const w = p.w, r = p.r, vn = (p.vx - s[0]) * nx + (p.vy - s[1]) * ny + (p.vz - s[2]) * nz;
  if (vn > 0 && !press) return 0;
  const push = vn < 0 ? -(1 + e) * vn : 0; p.vx += push * nx; p.vy += push * ny; p.vz += push * nz;
  // how fast the touching point slides along the surface
  let ux = p.vx - s[0] - r * (w[1] * nz - w[2] * ny), uy = p.vy - s[1] - r * (w[2] * nx - w[0] * nz), uz = p.vz - s[2] - r * (w[0] * ny - w[1] * nx);
  const un = ux * nx + uy * ny + uz * nz; ux -= un * nx; uy -= un * ny; uz -= un * nz;
  const u = Math.hypot(ux, uy, uz); if (u < 1e-4) return push;
  const j = -Math.min(mu * (push + press), u * 0.4) / u, jx = ux * j, jy = uy * j, jz = uz * j, k = -1.5 / r;
  p.vx += jx; p.vy += jy; p.vz += jz;
  w[0] += k * (ny * jz - nz * jy); w[1] += k * (nz * jx - nx * jz); w[2] += k * (nx * jy - ny * jx);
  return push;
}
// A tipping HIVE, seen in the direction it falls: o.x goes from -stop to +stop, o.v is its speed.
// load: the pull of the balls in the high CELL. The weight above the pivot holds it first and then throws it over.
// A soft damper meets the frame at the end. Returns the speed when it hits the stop, otherwise 0.
export function seesaw(o, load, dt, stop) {
  o.v += (load * Math.cos(o.x) + 5.45 * Math.sin(o.x) / Math.sin(stop) - 0.5 * o.v) * dt; // its own weight pulls it to the nearer side
  if (o.x > stop - 0.06 && o.v > 0) o.v -= o.v * Math.min(1, 8 * dt);
  o.x += o.v * dt; if (o.x < -stop) { o.x = -stop; o.v = Math.max(0, o.v); } if (o.x < stop) return 0;
  const hit = o.v; o.x = stop; o.v = hit > 0.25 ? -0.34 * hit : 0; return hit;
}
// Something driven by a motor: it speeds up, runs at its top speed and slows down in time to stop at `to`.
export function glide(o, to, dt, vmax, acc) {
  const d = to - o.x; if (!dt) return o.x;
  if (Math.abs(d) < 0.03 && Math.abs(o.v) < acc * dt * 1.5) { o.x = to; o.v = 0; return to; }
  const want = Math.sign(d) * Math.min(vmax, Math.sqrt(1.7 * acc * Math.abs(d)), Math.abs(d) / dt);
  o.v += Math.max(-acc * 1.3 * dt, Math.min(acc * 1.3 * dt, want - o.v)); return o.x += o.v * dt;
}
// a thrown ball: up, over the top and down to the target. over = how far the top is above the higher end
// It flies through real air with backspin, so the launch speed is searched for: try, see where it lands, correct.
export function lob(from, to, over = 9, r = 1.4) {
  const top = Math.max(from[1], to[1]) + over, dx = to[0] - from[0], dz = to[2] - from[2], d = Math.hypot(dx, dz), fx = d ? dx / d : 0, fz = d ? dz / d : 0, h = 1 / 90;
  let vy = Math.sqrt(2 * GRAVITY * (top - from[1])), v = d / (vy / GRAVITY + Math.sqrt(2 * (top - to[1]) / GRAVITY)), path, dur, p, end;
  for (let n = 0; n < 6; n++) {
    const spin = 0.4 * Math.hypot(v, vy) / r * Math.min(1, d / 12);
    p = { r, vx: fx * v, vy, vz: fz * v, w: [-fz * spin, 0, fx * spin] }; path = [[0, from[1]]];
    let s = 0, y = from[1], apex = y, i = 0;
    for (; i < 400; i++) {
      const s0 = s, y0 = y; air(p, h); s += (p.vx * fx + p.vz * fz) * h; y += p.vy * h; apex = Math.max(apex, y);
      if (p.vy < 0 && y <= to[1]) { const k = (y0 - to[1]) / (y0 - y || 1); end = s0 + (s - s0) * k; path.push([end, to[1]]); dur = (i + k) * h; break; }
      path.push([s, y]);
    }
    if (n === 5 || i === 400) break;
    vy *= Math.sqrt((top - from[1]) / Math.max(0.5, apex - from[1])); if (d > 0.5) v *= Math.max(0.5, Math.min(2, d / Math.max(0.5, end)));
  }
  dur ||= path.length * h; const last = path.length - 1, fix = d - (end ?? d);
  return { dur, vy, v: [p.vx, p.vy, p.vz], w: p.w, at: t => {
    const q = t * dur / h, i = Math.min(last - 1, Math.floor(q)), k = i === last - 1 ? Math.min(1, (q - i) / Math.max(1e-6, dur / h - i)) : q - i, a = path[i], b = path[i + 1], s = a[0] + (b[0] - a[0]) * k + fix * t;
    return [from[0] + fx * s, a[1] + (b[1] - a[1]) * k, from[2] + fz * s];
  } };
}

export const FIELD_HALF = 72; // 144 in field, origin at centre

export function boxPoly(x, z, w, d, rot = 0) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const hw = w / 2, hd = d / 2;
  // local x -> world (c, -s), local z -> world (s, c)  (matches THREE rotation.y)
  return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([lx, lz]) => [x + lx * c + lz * s, z - lx * s + lz * c]);
}

function axesOf(poly) {
  const axes = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    let nx = -(b[1] - a[1]), nz = b[0] - a[0];
    const len = Math.hypot(nx, nz) || 1;
    axes.push([nx / len, nz / len]);
  }
  return axes;
}

function project(poly, ax) {
  let min = Infinity, max = -Infinity;
  for (const p of poly) { const v = p[0] * ax[0] + p[1] * ax[1]; if (v < min) min = v; if (v > max) max = v; }
  return [min, max];
}

function centroid(poly) {
  let x = 0, z = 0;
  for (const p of poly) { x += p[0]; z += p[1]; }
  return [x / poly.length, z / poly.length];
}

// Returns {depth, nx, nz} — move A by n*depth to separate from B. Null if no overlap.
export function polyPoly(A, B) {
  let best = null;
  for (const ax of [...axesOf(A), ...axesOf(B)]) {
    const [a0, a1] = project(A, ax), [b0, b1] = project(B, ax);
    const o = Math.min(a1, b1) - Math.max(a0, b0);
    if (o <= 0) return null;
    if (!best || o < best.depth) best = { depth: o, nx: ax[0], nz: ax[1] };
  }
  const ca = centroid(A), cb = centroid(B);
  if ((ca[0] - cb[0]) * best.nx + (ca[1] - cb[1]) * best.nz < 0) { best.nx = -best.nx; best.nz = -best.nz; }
  return best;
}

// Circle vs convex polygon. Returns {depth, nx, nz} pushing the CIRCLE out of the polygon.
export function circlePoly(cx, cz, r, P) {
  let best = null;
  const axes = axesOf(P);
  // closest vertex axis
  let cv = null, cd = Infinity;
  for (const p of P) { const d = Math.hypot(p[0] - cx, p[1] - cz); if (d < cd) { cd = d; cv = p; } }
  if (cv && cd > 1e-6) axes.push([(cx - cv[0]) / cd, (cz - cv[1]) / cd]);
  for (const ax of axes) {
    const [p0, p1] = project(P, ax);
    const c = cx * ax[0] + cz * ax[1];
    const o = Math.min(p1, c + r) - Math.max(p0, c - r);
    if (o <= 0) return null;
    if (!best || o < best.depth) best = { depth: o, nx: ax[0], nz: ax[1] };
  }
  const cp = centroid(P);
  if ((cx - cp[0]) * best.nx + (cz - cp[1]) * best.nz < 0) { best.nx = -best.nx; best.nz = -best.nz; }
  return best;
}

export function pointInPoly(x, z, P) {
  let inside = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, zi] = P[i], [xj, zj] = P[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-12) + xi) inside = !inside;
  }
  return inside;
}

// Area fraction of polygon A inside polygon B, estimated by sampling (used for "fully/partly in zone").
export function fractionInside(A, B, n = 7) {
  const xs = A.map(p => p[0]), zs = A.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  let tot = 0, ins = 0;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
    const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * j / n;
    if (!pointInPoly(x, z, A)) continue;
    tot++; if (pointInPoly(x, z, B)) ins++;
  }
  return tot ? ins / tot : 0;
}

export function polysOverlap(A, B) { return !!polyPoly(A, B); }

export function segIntersectsPoly(ax, az, bx, bz, P) {
  if (pointInPoly(ax, az, P) || pointInPoly(bx, bz, P)) return true;
  for (let i = 0; i < P.length; i++) {
    const c = P[i], d = P[(i + 1) % P.length];
    if (segSeg(ax, az, bx, bz, c[0], c[1], d[0], d[1])) return true;
  }
  return false;
}

function segSeg(ax, az, bx, bz, cx, cz, dx, dz) {
  const d1 = (dx - cx) * (az - cz) - (dz - cz) * (ax - cx);
  const d2 = (dx - cx) * (bz - cz) - (dz - cz) * (bx - cx);
  const d3 = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
  const d4 = (bx - ax) * (dz - az) - (bz - az) * (dx - ax);
  return d1 * d2 < 0 && d3 * d4 < 0;
}

/* ---------------- World ---------------- */

export class World {
  constructor() {
    this.obstacles = []; // {kind:'poly', pts, name} | {kind:'circle', x, z, r, name}
    this.pieces = [];    // game pieces with {x,z,r,vx,vz,held,removed,mesh}
    const H = FIELD_HALF, T = 6;
    // perimeter walls (thick boxes just outside the 144 in field)
    this.walls = [
      boxPoly(0, -H - T / 2, 2 * H + 2 * T, T), boxPoly(0, H + T / 2, 2 * H + 2 * T, T),
      boxPoly(-H - T / 2, 0, T, 2 * H + 2 * T), boxPoly(H + T / 2, 0, T, 2 * H + 2 * T),
    ];
  }

  addPoly(pts, name = 'structure') { this.obstacles.push({ kind: 'poly', pts, name }); }
  addCircle(x, z, r, name = 'structure') { this.obstacles.push({ kind: 'circle', x, z, r, name }); }

  // Resolve a robot polygon against walls + obstacles. Returns {dx, dz, hits:[names]}.
  resolveRobot(getPoly, apply) {
    const hits = [];
    for (let iter = 0; iter < 4; iter++) {
      let moved = false;
      const poly = getPoly();
      for (const w of this.walls) {
        const m = polyPoly(poly, w);
        if (m) { apply(m.nx * m.depth, m.nz * m.depth, m.nx, m.nz); hits.push('wall'); moved = true; }
      }
      for (const o of this.obstacles) {
        const p = getPoly();
        let m = null;
        if (o.kind === 'poly') m = polyPoly(p, o.pts);
        else { const c = circlePoly(o.x, o.z, o.r, p); if (c) m = { depth: c.depth, nx: -c.nx, nz: -c.nz }; }
        if (m) { apply(m.nx * m.depth, m.nz * m.depth, m.nx, m.nz); hits.push(o.name); moved = true; }
      }
      if (!moved) break;
    }
    return hits;
  }

  // Does a robot footprint at this pose overlap any structure? (used for path pre-checks)
  poseBlocked(poly) {
    for (const w of this.walls) if (polyPoly(poly, w)) return 'wall';
    for (const o of this.obstacles) {
      if (o.kind === 'poly' ? polyPoly(poly, o.pts) : circlePoly(o.x, o.z, o.r, poly)) return o.name;
    }
    return null;
  }

  stepPieces(dt, robots) {
    const H = FIELD_HALF;
    const live = this.pieces.filter(p => !p.held && !p.removed && !p.locked);
    // hit a surface facing n that moves at speed s along n: bounce back by e
    const hit = (p, nx, nz, s, e) => { const v = p.vx * nx + p.vz * nz - s; if (v < 0) { p.vx -= (1 + e) * v * nx; p.vz -= (1 + e) * v * nz; } };
    for (const p of live) {
      const ball = p.kind.startsWith('ball'); p.vy ||= 0; if (ball) p.w ||= [0, 0, 0];
      for (const r of robots) {
        if (Math.abs(p.x - r.x) > 22 || Math.abs(p.z - r.z) > 22) continue;
        const c = circlePoly(p.x, p.z, p.r, r.poly()); if (!c) continue;
        const top = r.height || 14;
        if (ball && p.y > top) { // it landed on the robot: bounce and roll off
          if (p.y - p.r < top) { p.y = top + p.r; touch(p, 0, 1, 0, 0.4, GRIP.robot, [r.vx, 0, r.vz], GRAVITY * dt); const ox = p.x - r.x, oz = p.z - r.z, d = Math.hypot(ox, oz) || 1; p.vx += ox / d * 4; p.vz += oz / d * 4; }
          continue;
        }
        p.x += c.nx * c.depth; p.z += c.nz * c.depth;
        // the speed of the robot's side where it touches, with its turning
        const vx = r.vx + r.w * (p.z - r.z), vz = r.vz - r.w * (p.x - r.x);
        if (ball) { const k = Math.min(1, 120 / (Math.hypot(vx, vz) || 1)); touch(p, c.nx, 0, c.nz, BOUNCE.robot, GRIP.robot, [vx * k, 0, vz * k]); }
        else hit(p, c.nx, c.nz, Math.min(120, vx * c.nx + vz * c.nz), 0);
      }
      p.x += p.vx * dt; p.z += p.vz * dt;
      if (ball) {
        if (p.y > p.r + 0.05 || p.vy > 0) {
          air(p, dt); p.y += p.vy * dt;
          if (p.y <= p.r) { p.y = p.r; touch(p, 0, 1, 0, p.vy < -26 ? BOUNCE.floor : 0, GRIP.floor); if (p.vy < 1) p.vy = 0; }
        } else { // on the foam: it slides until its spin matches, then rolls and slowly stops
          p.y = p.r; p.vy = 0; touch(p, 0, 1, 0, 0, GRIP.floor, undefined, GRAVITY * dt);
          const s = Math.hypot(p.vx, p.vz), k = s ? Math.max(0, s - (ROLL + AIR * s * s) * dt) / s : 0, W = p.w;
          p.vx *= k; p.vz *= k; W[0] *= k; W[1] *= Math.exp(-dt * 3); W[2] *= k;
          if (s < 0.3) W[0] = W[1] = W[2] = 0;
        }
      } else { const fr = Math.exp(-dt * (p.friction ?? 4)); p.vx *= fr; p.vz *= fr; } // flat pieces slide and stop
      if (Math.hypot(p.vx, p.vz) < 0.3) { p.vx = 0; p.vz = 0; }
      // walls
      const e = ball ? BOUNCE.wall : 0.3, lim = H - p.r;
      const wall = (nx, nz) => (ball ? touch(p, nx, 0, nz, e, GRIP.wall) : hit(p, nx, nz, 0, e));
      if (p.x < -lim) { p.x = -lim; wall(1, 0); }
      if (p.x > lim) { p.x = lim; wall(-1, 0); }
      if (p.z < -lim) { p.z = -lim; wall(0, 1); }
      if (p.z > lim) { p.z = lim; wall(0, -1); }
      // structures
      for (const o of this.obstacles) {
        if (p.ignoreObstacles && p.ignoreObstacles.includes(o.name)) continue;
        if (o.kind === 'poly') {
          const c = circlePoly(p.x, p.z, p.r, o.pts);
          if (c) { p.x += c.nx * c.depth; p.z += c.nz * c.depth; wall(c.nx, c.nz); }
        } else {
          const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), m = p.r + o.r;
          if (d < m && d > 1e-6) { p.x += dx / d * (m - d); p.z += dz / d * (m - d); wall(dx / d, dz / d); }
        }
      }
    }
    // piece vs piece: the heavier one moves less, and balls knock each other away
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
      const a = live[i], b = live[j];
      const dx = b.x - a.x, dz = b.z - a.z, m = a.r + b.r;
      if (Math.abs(dx) > m || Math.abs(dz) > m) continue;
      const balls = a.kind.startsWith('ball') && b.kind.startsWith('ball'), dy = balls ? b.y - a.y : 0, d = Math.hypot(dx, dy, dz);
      if (d >= m || d < 1e-6) continue;
      const nx = dx / d, ny = dy / d, nz = dz / d, wa = a.r * a.r, wb = b.r * b.r, ka = wb / (wa + wb), kb = 1 - ka, push = m - d;
      a.x -= nx * push * ka; a.z -= nz * push * ka; b.x += nx * push * kb; b.z += nz * push * kb;
      if (!balls) continue;
      a.y = Math.max(a.r, a.y - ny * push * ka); b.y = Math.max(b.r, b.y + ny * push * kb);
      const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + (b.vz - a.vz) * nz; if (v >= 0) continue;
      const J = -(1 + BOUNCE.ball) * v;
      a.vx -= J * ka * nx; a.vy -= J * ka * ny; a.vz -= J * ka * nz; b.vx += J * kb * nx; b.vy += J * kb * ny; b.vz += J * kb * nz;
      // they rub too: a spinning ball passes some spin on
      const wx = a.w[0] * a.r + b.w[0] * b.r, wy = a.w[1] * a.r + b.w[1] * b.r, wz = a.w[2] * a.r + b.w[2] * b.r;
      let ux = b.vx - a.vx - (wy * nz - wz * ny), uy = b.vy - a.vy - (wz * nx - wx * nz), uz = b.vz - a.vz - (wx * ny - wy * nx); const un = ux * nx + uy * ny + uz * nz; ux -= un * nx; uy -= un * ny; uz -= un * nz;
      const u = Math.hypot(ux, uy, uz); if (u < 1e-3) continue;
      const f = -Math.min(GRIP.ball * J, u * 0.4) / u, fx = ux * f, fy = uy * f, fz = uz * f, tx = ny * fz - nz * fy, ty = nz * fx - nx * fz, tz = nx * fy - ny * fx, ia = -1.5 * ka / a.r, ib = -1.5 * kb / b.r;
      a.vx -= fx * ka; a.vy -= fy * ka; a.vz -= fz * ka; b.vx += fx * kb; b.vy += fy * kb; b.vz += fz * kb;
      a.w[0] += ia * tx; a.w[1] += ia * ty; a.w[2] += ia * tz; b.w[0] += ib * tx; b.w[1] += ib * ty; b.w[2] += ib * tz;
    }
  }
}
