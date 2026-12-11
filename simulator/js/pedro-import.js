// pedro-import.js — reads Pedro Pathing or Road Runner path code (Java) and turns it into
// paths the simulator's path follower can drive. Road Runner support is at the end of the file. The code is NOT run: it is read as text, and only
// the parts that describe paths are understood:
//   Pose constants  (new Pose(x, y, Math.toRadians(h)), GFMirror(P), P.mirror())
//   double constants (double NAME = 12.5;)
//   path chains     (follower.pathBuilder() .addPath(new BezierLine / BezierCurve ...)
//                    .setLinear/Constant/TangentHeadingInterpolation(...) .setReversed(...) .build())
//   single paths    (NAME = new Path(new BezierLine(...)); NAME.setLinearHeadingInterpolation(...))
//   start pose      (follower.setStartingPose(P) or getStartPose() { return P; })
//   run order       (the order of followPath(NAME) / FollowPathAction(follower, NAME) calls, else build order)
// Everything else (motors, intake, shooting, waits, callbacks, constraints) is skipped and listed.
//
// Coordinates: Pedro Pathing uses inches on a 144 × 144 field with (0, 0) in a corner and
// heading 0 along +x, counter-clockwise positive. The mapping to the simulator was worked out
// from G-Force's own DECODE FieldPoses (BLUE_GOAL = (7, 139), RED_GOAL = (137, 139)):
// x = 0 is the blue side wall and y = 144 is the GOAL-side wall.

const FIELD = 144;
export const toSim = (x, y) => ({ x: x - FIELD / 2, z: FIELD / 2 - y });
export const headingToSim = th => th - Math.PI / 2;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/* ---------- text helpers ---------- */

function stripComments(src) {
  // remove /* */ and // comments but keep strings intact enough for our purposes
  return src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, '');
}

// index of the bracket matching the one at `open`
function matchParen(s, open) {
  const o = s[open], c = { '(': ')', '{': '}', '[': ']' }[o];
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === o) depth++;
    else if (s[i] === c && --depth === 0) return i;
  }
  return -1;
}

// split "a, f(b, c), d" at top-level commas
function splitArgs(s) {
  const out = []; let depth = 0, cur = '';
  for (const ch of s) {
    if ('([{'.includes(ch)) depth++;
    if (')]}'.includes(ch)) depth--;
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

const lastName = q => q.split('.').pop(); // FieldPoses.BNA_START -> BNA_START

/* ---------- a tiny, safe expression reader (no eval) ---------- */

class Expr {
  constructor(ctx) { this.ctx = ctx; }

  // number expression
  num(src) {
    this.s = src.trim(); this.i = 0;
    const v = this.sum();
    this.ws();
    if (this.i < this.s.length) throw new Error(`could not read "${src.trim()}"`);
    return v;
  }
  ws() { while (/\s/.test(this.s[this.i] || '')) this.i++; }
  sum() {
    let v = this.prod();
    for (;;) { this.ws(); const c = this.s[this.i]; if (c === '+' || c === '-') { this.i++; const r = this.prod(); v = c === '+' ? v + r : v - r; } else return v; }
  }
  prod() {
    let v = this.unary();
    for (;;) { this.ws(); const c = this.s[this.i]; if (c === '*' || c === '/') { this.i++; const r = this.unary(); v = c === '*' ? v * r : v / r; } else return v; }
  }
  unary() {
    this.ws();
    if (this.s[this.i] === '-') { this.i++; return -this.unary(); }
    if (this.s[this.i] === '+') { this.i++; return this.unary(); }
    // Java casts like (double) 5
    const cast = /^\(\s*(double|float|int|long)\s*\)/.exec(this.s.slice(this.i));
    if (cast) { this.i += cast[0].length; return this.unary(); }
    return this.atom();
  }
  atom() {
    this.ws();
    const rest = this.s.slice(this.i);
    if (rest[0] === '(') {
      const end = matchParen(this.s, this.i);
      const v = new Expr(this.ctx).num(this.s.slice(this.i + 1, end));
      this.i = end + 1; return v;
    }
    const n = /^\d*\.?\d+(?:[eE][-+]?\d+)?[dDfFlL]?/.exec(rest);
    if (n) { this.i += n[0].length; return parseFloat(n[0]); }
    const id = /^[A-Za-z_][\w.]*/.exec(rest);
    if (!id) throw new Error(`could not read "${rest.slice(0, 30)}"`);
    this.i += id[0].length;
    let name = id[0];
    this.ws();
    if (this.s[this.i] === '(') {
      const end = matchParen(this.s, this.i);
      const args = splitArgs(this.s.slice(this.i + 1, end));
      this.i = end + 1;
      return this.call(name, args);
    }
    if (name === 'Math.PI') return Math.PI;
    const k = lastName(name);
    if (k in this.ctx.nums) return this.ctx.nums[k];
    throw new Error(`unknown value "${name}"`);
  }
  call(name, args) {
    const f = lastName(name);
    const one = () => new Expr(this.ctx).num(args[0]);
    if (f === 'toRadians') return one() * Math.PI / 180;
    if (f === 'toDegrees') return one() * 180 / Math.PI;
    if (f === 'abs') return Math.abs(one());
    if (f === 'sqrt') return Math.sqrt(one());
    if (f === 'sin') return Math.sin(one());
    if (f === 'cos') return Math.cos(one());
    if (f === 'atan2') return Math.atan2(new Expr(this.ctx).num(args[0]), new Expr(this.ctx).num(args[1]));
    if (f === 'normalizeAngle') return wrap(one());
    // P.getHeading() / P.getX() / P.getY()
    const m = /^(.*)\.(getHeading|getX|getY)$/.exec(name);
    if (m) {
      const p = this.ctx.pose(m[1]);
      return m[2] === 'getHeading' ? p.h : m[2] === 'getX' ? p.x : p.y;
    }
    throw new Error(`unknown function "${name}()"`);
  }
}

/* ---------- the reader ---------- */

export function parsePedro(source, opts = {}) {
  const code = stripComments(String(source || ''));
  const res = { poses: {}, chains: [], start: null, skipped: new Set(), errors: [], warnings: [] };
  const nums = { fieldLength: FIELD };
  const rawPoses = {};      // name -> expression text (resolved lazily, so order does not matter)
  const resolving = new Set();

  const ctx = {
    nums,
    pose(text) {
      text = text.trim();
      // P.mirror()
      let m = /^(.*)\.mirror\(\s*\)$/.exec(text);
      if (m) { const p = ctx.pose(m[1]); return { x: FIELD - p.x, y: p.y, h: wrap(Math.PI - p.h) }; }
      // GFMirror(P) and similar team helpers that mirror across x = 72
      m = /^(?:[\w.]*\.)?(\w*[Mm]irror\w*)\s*\(([\s\S]*)\)$/.exec(text);
      if (m) { const p = ctx.pose(m[2]); return { x: FIELD - p.x, y: p.y, h: wrap(Math.PI - p.h) }; }
      // new Pose(x, y[, h]) / new Point(x, y[, Point.CARTESIAN]) / Road Runner Pose2d, Vector2d
      m = /^new\s+(Pose2d|Pose|Point|Vector2d)\s*\(([\s\S]*)\)$/.exec(text);
      if (m) {
        const a = splitArgs(m[2]).filter(s => !/CARTESIAN|PedroCoordinates|INSTANCE|FTCCoordinates/.test(s));
        // Road Runner 1.0: new Pose2d(new Vector2d(x, y), heading)
        if (m[1] === 'Pose2d' && a.length === 2 && /^new\s+Vector2d/.test(a[0])) { const v = ctx.pose(a[0]); return { x: v.x, y: v.y, h: new Expr(ctx).num(a[1]) }; }
        if (a.length < 2) throw new Error(`${m[1]} needs x and y: "${text.slice(0, 60)}"`);
        const e = () => new Expr(ctx);
        return { x: e().num(a[0]), y: e().num(a[1]), h: a[2] != null ? e().num(a[2]) : null };
      }
      if (/^[A-Za-z_][\w.]*$/.test(text)) {
        const k = lastName(text);
        if (res.poses[k]) return res.poses[k];
        if (rawPoses[k] != null) {
          if (resolving.has(k)) throw new Error(`pose "${k}" refers to itself`);
          resolving.add(k);
          try { res.poses[k] = ctx.pose(rawPoses[k]); } finally { resolving.delete(k); }
          return res.poses[k];
        }
        throw new Error(`unknown pose "${text}" — paste the file where it is defined too (e.g. FieldPoses.java)`);
      }
      throw new Error(`could not read the pose "${text.slice(0, 60)}"`);
    },
  };

  // double / float / int constants
  for (const m of code.matchAll(/\b(?:double|float|int|long)\s+(\w+)\s*=\s*([^;]+);/g)) {
    try { nums[m[1]] = new Expr(ctx).num(m[2]); } catch { /* not a plain number; ignore */ }
  }
  // Pose constants: "Pose NAME = <expr>;"  (also "NAME = new Pose(...);")
  for (const m of code.matchAll(/(?:\b(?:Pose|Pose2d|Vector2d)\s+)(\w+)\s*=\s*([^;]+);/g)) rawPoses[m[1]] = m[2];
  for (const m of code.matchAll(/\b(\w+)\s*=\s*(new\s+(?:Pose2d|Pose|Vector2d)\s*\([^;]*\))\s*;/g)) if (!(m[1] in rawPoses)) rawPoses[m[1]] = m[2];
  for (const k of Object.keys(rawPoses)) { try { ctx.pose(k); } catch (e) { /* reported only if a path uses it */ } }

  // a curve's control points
  function curve(text) {
    const m = /^new\s+(BezierLine|BezierCurve|BezierPoint)\s*\(([\s\S]*)\)$/.exec(text.trim());
    if (!m) throw new Error(`only BezierLine, BezierCurve and BezierPoint paths are supported: "${text.trim().slice(0, 50)}"`);
    let args = splitArgs(m[2]);
    // Pedro 2 also accepts a list: new BezierCurve(Arrays.asList(a, b, c)) / List.of(...)
    if (args.length === 1 && /^(Arrays\.asList|List\.of)\s*\(/.test(args[0])) args = splitArgs(args[0].slice(args[0].indexOf('(') + 1, -1));
    const pts = args.map(a => ctx.pose(a));
    if (m[1] === 'BezierPoint') pts.push({ ...pts[0] });
    if (pts.length < 2) throw new Error(`${m[1]} needs at least two points`);
    return { kind: m[1], pts };
  }

  // heading settings shared by chains and single paths
  function applySetter(name, args, target, all) {
    const e = s => new Expr(ctx).num(s);
    const list = all || [target];
    if (/^set(Global)?LinearHeadingInterpolation$/.test(name)) list.forEach(p => { p.heading = { type: 'linear', from: e(args[0]), to: e(args[1]), endT: args[2] != null ? e(args[2]) : 1 }; });
    else if (/^set(Global)?ConstantHeadingInterpolation$/.test(name)) list.forEach(p => { p.heading = { type: 'constant', h: e(args[0]) }; });
    else if (/^set(Global)?TangentHeadingInterpolation$/.test(name)) list.forEach(p => { p.heading = { type: 'tangent' }; });
    else if (/^set(Global)?Reversed$/.test(name)) { const v = args[0] == null || args[0] === 'true'; list.forEach(p => { p.reversed = v; }); }
    else return false;
    return true;
  }

  // name a chain from the text just before "follower.pathBuilder()"
  function nameBefore(pos) {
    const before = code.slice(Math.max(0, pos - 200), pos);
    const m = /(\w+)\s*=\s*(?:[\w.]+\s*\(\s*)*$/.exec(before.replace(/\s+$/, ''))
      || /(\w+)\s*=[^=;]*$/.exec(before);
    return m ? m[1] : null;
  }

  // path chains
  for (const m of code.matchAll(/\.pathBuilder\s*\(\s*\)/g)) {
    const name = nameBefore(m.index) || `chain ${res.chains.length + 1}`;
    const chain = { name, paths: [], error: null, line: code.slice(0, m.index).split('\n').length };
    let i = m.index + m[0].length;
    try {
      for (;;) {
        const call = /^\s*\.\s*(\w+)\s*\(/.exec(code.slice(i));
        if (!call) break;
        const open = i + call[0].length - 1, close = matchParen(code, open);
        if (close < 0) throw new Error('unbalanced brackets');
        const args = splitArgs(code.slice(open + 1, close));
        const fn = call[1];
        i = close + 1;
        if (fn === 'build') break;
        if (fn === 'addPath' || fn === 'curve') {
          // addPath(new BezierLine(...)) or addPath(a, b) in Pedro 2 shorthand
          const c = args.length === 1 ? curve(args[0]) : { kind: args.length === 2 ? 'BezierLine' : 'BezierCurve', pts: args.map(a => ctx.pose(a)) };
          chain.paths.push({ ...c, heading: null, reversed: false });
        } else if (fn === 'addPaths') {
          for (const a of args) chain.paths.push({ ...curve(a), heading: null, reversed: false });
        } else {
          const last = chain.paths[chain.paths.length - 1];
          const global = /^setGlobal/.test(fn);
          if (!(last || global) || !applySetter(fn, args, last, global ? chain.paths : null)) res.skipped.add(fn);
        }
      }
      if (!chain.paths.length) throw new Error('has no addPath(...)');
    } catch (e) { chain.error = e.message; }
    res.chains.push(chain);
  }

  // single paths: NAME = new Path(new BezierLine(...));
  for (const m of code.matchAll(/\b(\w+)\s*=\s*new\s+Path\s*\(/g)) {
    const open = m.index + m[0].length - 1, close = matchParen(code, open);
    const chain = { name: m[1], paths: [], error: null, line: code.slice(0, m.index).split('\n').length };
    try {
      const p = { ...curve(code.slice(open + 1, close)), heading: null, reversed: false };
      chain.paths.push(p);
      for (const s of code.matchAll(new RegExp(`\\b${m[1]}\\s*\\.\\s*(\\w+)\\s*\\(`, 'g'))) {
        const so = s.index + s[0].length - 1, sc = matchParen(code, so);
        if (!applySetter(s[1], splitArgs(code.slice(so + 1, sc)), p)) res.skipped.add(s[1]);
      }
    } catch (e) { chain.error = e.message; }
    res.chains.push(chain);
  }

  // Road Runner builders (actionBuilder / trajectorySequenceBuilder / trajectoryBuilder)
  parseRoadRunner(code, ctx, res, nameBefore, opts.rrRot || 0);
  res.kind = res.chains.some(c => c.rr) ? (res.chains.some(c => !c.rr) ? 'mixed' : 'rr') : 'pedro';

  // run order: follower.followPath(NAME ...) or helpers like new FollowPathAction(follower, NAME ...),
  // first use of each path name
  const names = new Set(res.chains.map(c => c.name));
  const order = [];
  for (const m of code.matchAll(/\w*[Ff]ollowPath\w*\s*\(\s*(?:\w+\s*,\s*)?([\w.]+)/g)) {
    const k = lastName(m[1]);
    if (names.has(k) && !order.includes(k)) order.push(k);
  }
  if (order.length) {
    res.chains.sort((a, b) => {
      const ia = order.indexOf(a.name), ib = order.indexOf(b.name);
      return (ia < 0 ? 1e9 + a.line : ia) - (ib < 0 ? 1e9 + b.line : ib);
    });
    res.orderFrom = 'followPath';
  } else res.orderFrom = 'code';
  res.chains.forEach(c => { c.used = !order.length || order.includes(c.name); });

  // start pose
  const sp = /setStartingPose\s*\(([^;]*)\)\s*;/.exec(code) || /getStartPose\s*\(\s*\)\s*\{\s*return\s+([^;]+);/.exec(code);
  if (sp) { try { res.start = ctx.pose(sp[1]); } catch (e) { res.warnings.push(`Start pose: ${e.message}`); } }
  const first = res.chains.find(c => c.used && !c.error);
  if (first && first.rr) res.start = first.begin;
  else if (!res.start && first) {
    const p0 = first.paths[0].pts[0];
    res.start = { ...p0, h: p0.h ?? startHeading(first.paths[0]) };
    res.warnings.push('No setStartingPose(...) found: the robot starts at the first point of the first path.');
  } else if (res.start && res.start.h == null) res.start.h = first ? startHeading(first.paths[0]) : 0;

  if (!res.chains.length) res.errors.push('No paths found. Paste Pedro Pathing code (follower.pathBuilder() ... .build(), new Path(...)) or Road Runner code (drive.actionBuilder(...) ... .build()).');
  res.skipped = [...res.skipped];
  return res;
}

/* ---------- geometry ---------- */

function bez(pts, t) {
  let p = pts.map(q => [q.x, q.y]);
  while (p.length > 1) p = p.slice(1).map((q, i) => [p[i][0] + (q[0] - p[i][0]) * t, p[i][1] + (q[1] - p[i][1]) * t]);
  return p[0];
}

function startHeading(path) {
  const h = path.heading;
  if (h && h.type === 'linear') return h.from;
  if (h && h.type === 'constant') return h.h;
  const a = bez(path.pts, 0), b = bez(path.pts, 0.01);
  return Math.atan2(b[1] - a[1], b[0] - a[0]) + (path.reversed ? Math.PI : 0);
}

// Pedro heading (radians) at completion t of one path
function headingAt(path, t) {
  const h = path.heading || { type: 'tangent' }; // Pedro's default is tangent heading
  if (h.type === 'constant') return h.h;
  if (h.type === 'linear') return h.from + wrap(h.to - h.from) * Math.min(1, t / (h.endT || 1));
  const a = bez(path.pts, Math.max(0, t - 0.005)), b = bez(path.pts, Math.min(1, t + 0.005));
  return Math.atan2(b[1] - a[1], b[0] - a[0]) + (path.reversed ? Math.PI : 0);
}

// Samples in simulator coordinates for PathFollower: [{x, z, h, d}]
export function chainSamples(chain, step = 1) {
  const out = [];
  let d = 0;
  for (const path of chain.paths) {
    // estimate length, then sample about every `step` inches
    let len = 0, prev = bez(path.pts, 0);
    for (let k = 1; k <= 50; k++) { const p = bez(path.pts, k / 50); len += Math.hypot(p[0] - prev[0], p[1] - prev[1]); prev = p; }
    const n = Math.max(2, Math.ceil(len / step));
    for (let k = 0; k <= n; k++) {
      if (k === 0 && out.length) continue;
      const t = k / n, [x, y] = bez(path.pts, t), s = toSim(x, y);
      if (out.length) d += Math.hypot(s.x - out[out.length - 1].x, s.z - out[out.length - 1].z);
      out.push({ x: s.x, z: s.z, h: headingToSim(headingAt(path, t)), d, wp: 0 });
    }
  }
  return out;
}

/* ---------- Road Runner ---------- */
// Road Runner measures from the field centre (inches, radians, CCW positive). The simulator turns
// that into the Pedro-style 0–144 frame used above. Which way Road Runner's axes point on the
// real field depends on how a team set up its code, so the rotation is a setting (rrRot, degrees);
// 0 means "same directions as the Pedro frame, centred".
const BUILDERS = /\b(actionBuilder|trajectorySequenceBuilder|trajectoryBuilder)\s*\(|\b(\w+)\s*\.\s*(?:endTrajectory\s*\(\s*\)\s*\.\s*)?fresh\s*\(\s*\)/g;

function parseRoadRunner(code, ctx, res, nameBefore, rrRotDeg) {
  const rot = rrRotDeg * Math.PI / 180, c = Math.cos(rot), s = Math.sin(rot);
  const toPedro = p => ({ x: p.x * c - p.y * s + FIELD / 2, y: p.x * s + p.y * c + FIELD / 2, h: p.h + rot });
  const num = t => new Expr(ctx).num(t);
  const byName = {};
  let n = 0;
  for (const m of code.matchAll(BUILDERS)) {
    let i = m.index + m[0].length, begin;
    const name = nameBefore(m.index) || `path ${++n}`;
    const chain = { name, rr: true, steps: [], error: null, line: code.slice(0, m.index).split('\n').length, paths: [] };
    try {
      if (m[1]) {
        const close = matchParen(code, i - 1);
        // skip the method definition itself, e.g. "TrajectoryActionBuilder actionBuilder(Pose2d beginPose) {"
        if (/^\s*(?:final\s+)?\w+\s+\w+\s*$/.test(code.slice(i, close))) continue;
        begin = ctx.pose(code.slice(i, close));
        i = close + 1;
      } else {
        const from = byName[m[2]];
        if (!from) continue; // .fresh() on something that is not a path we read
        begin = { ...from.endRR };
      }
      if (begin.h == null) begin.h = 0;
      // robot state while walking the builder (Road Runner coordinates)
      let x = begin.x, y = begin.y, h = begin.h, tan = begin.h, rev = false, cur = [{ x, y, h }];
      const flush = () => { if (cur.length > 1) chain.steps.push({ kind: 'move', pts: cur.map(toPedro) }); cur = [{ x, y, h }]; };
      const line = (ex, ey, eh) => {
        const len = Math.hypot(ex - x, ey - y), k = Math.max(2, Math.ceil(len));
        const h0 = h, dh = wrap(eh - h0);
        for (let j = 1; j <= k; j++) cur.push({ x: x + (ex - x) * j / k, y: y + (ey - y) * j / k, h: h0 + dh * j / k });
        if (len > 1e-6) tan = Math.atan2(ey - y, ex - x);
        x = ex; y = ey; h = h0 + dh;
      };
      // cubic Hermite spline like Road Runner's: start tangent = current tangent, end tangent given
      const spline = (ex, ey, endTan, headMode, eh) => {
        const d = Math.hypot(ex - x, ey - y) || 1e-6, k = Math.max(8, Math.ceil(d * 1.5));
        const p0 = [x, y], p1 = [ex, ey], m0 = [Math.cos(tan) * d, Math.sin(tan) * d], m1 = [Math.cos(endTan) * d, Math.sin(endTan) * d];
        const at = u => {
          const u2 = u * u, u3 = u2 * u;
          const a = 2 * u3 - 3 * u2 + 1, b = u3 - 2 * u2 + u, cc = -2 * u3 + 3 * u2, dd = u3 - u2;
          return [a * p0[0] + b * m0[0] + cc * p1[0] + dd * m1[0], a * p0[1] + b * m0[1] + cc * p1[1] + dd * m1[1]];
        };
        const h0 = h, dh = eh != null ? wrap(eh - h0) : 0;
        for (let j = 1; j <= k; j++) {
          const u = j / k, [px, py] = at(u), [qx, qy] = at(Math.max(0, u - 0.002)), [rx, ry] = at(Math.min(1, u + 0.002));
          const tng = Math.atan2(ry - qy, rx - qx);
          const hh = headMode === 'tangent' ? tng + (rev ? Math.PI : 0) : headMode === 'linear' ? h0 + dh * u : h0;
          cur.push({ x: px, y: py, h: hh });
        }
        x = ex; y = ey; tan = endTan;
        h = cur[cur.length - 1].h;
      };
      const along = (dist, dir, eh) => line(x + Math.cos(dir) * dist, y + Math.sin(dir) * dist, eh ?? h);
      const toAxis = (axis, v, eh) => {
        const cs = axis === 'x' ? Math.cos(tan) : Math.sin(tan);
        if (Math.abs(cs) < 1e-3) throw new Error(`lineTo${axis.toUpperCase()} cannot reach ${axis} = ${v}: the path is heading the wrong way (set the tangent first)`);
        const t = (v - (axis === 'x' ? x : y)) / cs;
        line(x + Math.cos(tan) * t, y + Math.sin(tan) * t, eh ?? h);
      };
      for (;;) {
        const call = /^\s*\.\s*(\w+)\s*\(/.exec(code.slice(i));
        if (!call) break;
        const open = i + call[0].length - 1, close = matchParen(code, open);
        if (close < 0) throw new Error('unbalanced brackets');
        const a = splitArgs(code.slice(open + 1, close)), fn = call[1];
        i = close + 1;
        if (fn === 'build') break;
        const P = k => ctx.pose(a[k]);
        const headArg = () => (a.length > 1 ? num(a[1]) : P(0).h);
        switch (fn) {
          case 'strafeTo': case 'strafeToConstantHeading': case 'lineTo': case 'lineToConstantHeading': { const p = P(0); line(p.x, p.y, h); break; }
          case 'strafeToLinearHeading': case 'strafeToSplineHeading': case 'lineToLinearHeading': case 'lineToSplineHeading': { const p = P(0); line(p.x, p.y, headArg()); break; }
          case 'lineToX': case 'lineToXConstantHeading': toAxis('x', num(a[0])); break;
          case 'lineToY': case 'lineToYConstantHeading': toAxis('y', num(a[0])); break;
          case 'lineToXLinearHeading': case 'lineToXSplineHeading': toAxis('x', num(a[0]), num(a[1])); break;
          case 'lineToYLinearHeading': case 'lineToYSplineHeading': toAxis('y', num(a[0]), num(a[1])); break;
          case 'forward': along(num(a[0]), h); break;
          case 'back': along(num(a[0]), h + Math.PI); break;
          case 'strafeLeft': along(num(a[0]), h + Math.PI / 2); break;
          case 'strafeRight': along(num(a[0]), h - Math.PI / 2); break;
          case 'splineTo': { const p = P(0); spline(p.x, p.y, num(a[1]), 'tangent'); break; }
          case 'splineToConstantHeading': { const p = P(0); spline(p.x, p.y, num(a[1]), 'constant'); break; }
          case 'splineToLinearHeading': case 'splineToSplineHeading': { const p = P(0); spline(p.x, p.y, num(a[1]), 'linear', p.h ?? h); break; }
          case 'setTangent': tan = num(a[0]); break;
          case 'setReversed': rev = a[0] == null || a[0] === 'true'; tan = h + (rev ? Math.PI : 0); break;
          case 'turn': flush(); h += num(a[0]); chain.steps.push({ kind: 'turn', ...toPedro({ x, y, h }) }); cur = [{ x, y, h }]; break;
          case 'turnTo': flush(); h = num(a[0]); chain.steps.push({ kind: 'turn', ...toPedro({ x, y, h }) }); cur = [{ x, y, h }]; break;
          case 'waitSeconds': flush(); chain.steps.push({ kind: 'wait', t: num(a[0]) }); break;
          case 'endTrajectory': case 'fresh': break;
          default: res.skipped.add(fn);
        }
      }
      flush();
      if (!chain.steps.length) throw new Error('has no movement');
      chain.begin = toPedro(begin);
      chain.endRR = { x, y, h };
    } catch (e) { chain.error = e.message; }
    byName[name] = chain;
    res.chains.push(chain);
  }
  // Pedro-style paths list for counting/drawing: one entry per move step
  for (const ch of res.chains) if (ch.rr) ch.paths = ch.steps.filter(st => st.kind === 'move');
}

// Steps for the runner, in simulator coordinates: [{samples} | {wait: seconds}]
export function chainRunSteps(chain) {
  if (!chain.rr) return [{ samples: chainSamples(chain) }];
  return chain.steps.map(st => {
    if (st.kind === 'wait') return { wait: st.t };
    if (st.kind === 'turn') { const p = toSim(st.x, st.y), h = headingToSim(st.h); return { samples: [{ x: p.x, z: p.z, h, d: 0, wp: 0 }, { x: p.x, z: p.z, h, d: 0, wp: 0 }] }; }
    let d = 0;
    const out = st.pts.map((q, k) => {
      const p = toSim(q.x, q.y);
      if (k) { const o = toSim(st.pts[k - 1].x, st.pts[k - 1].y); d += Math.hypot(p.x - o.x, p.z - o.z); }
      return { x: p.x, z: p.z, h: headingToSim(q.h), d, wp: 0 };
    });
    return { samples: out };
  });
}
