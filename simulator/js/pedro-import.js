// pedro-import.js — reads Pedro Pathing or Road Runner path code (Java) and turns it into
// paths the simulator's path follower can drive. Road Runner support is at the end of the file. The code is NOT run: it is read as text, and only
// the parts that describe paths are understood:
//   Pose constants  (new Pose(x, y, Math.toRadians(h)), GFMirror(P), P.mirror())
//   double constants (double NAME = 12.5;)
//   path chains     (follower.pathBuilder() .addPath(new BezierLine / BezierCurve ...)
//                    .setLinear/Constant/TangentHeadingInterpolation(...) .setReversed(...) .build())
//   single paths    (NAME = new Path(new BezierLine(...)); NAME.setLinearHeadingInterpolation(...))
//   Pedro 3 paths   (Paths.line / curve / path(...) with .constant/.linear/.tangent/.heading(Interpolator...),
//                    poses from PoseFactory.degrees() / radians(), with mirrorX / mirrorY / rotateAround)
//   Visualizer .pp  (the JSON file saved by the Pedro Pathing Visualizer, with its waits)
//   commands        (shoot / intake calls around each follow(...), else the path's name: "Shoot Garden")
//   easy commands   (comments after a path: // intake on, // intake off, // shoot, // shooting on, // wait 1)
//   start pose      (follower.setStartingPose(P) or getStartPose() { return P; })
//   run order       (the order of followPath(NAME) / FollowPathAction(follower, NAME) calls, else build order)
// Waits: sleep(ms), Thread.sleep(ms), new WaitCommand(ms) and new SleepAction(s) between paths are waited for.
// Everything else (motors, intake, shooting, other waits, callbacks, constraints) is skipped and listed.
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
  const blank = m => m.replace(/[^\n]/g, ' ');
  return src.replace(/\/\*[\s\S]*?\*\//g, blank).replace(/\/\/[^\n]*/g, blank);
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
    const m = /^(.*)\.(getHeading|getX|getY|heading|x|y)$/.exec(name);
    if (m) {
      const p = this.ctx.pose(m[1]);
      return /eading$/.test(m[2]) ? p.h ?? 0 : /x$/i.test(m[2]) ? p.x : p.y;
    }
    throw new Error(`unknown function "${name}()"`);
  }
}

/* ---------- the reader ---------- */

export function parsePedro(source, opts = {}) {
  const viz = visualizerFile(String(source || ''));
  if (viz) return parseVisualizer(viz);
  const dropped = [];
  const code = dropRepeatedClasses(stripComments(String(source || '')).replace(/^[ \t]*(?:intake|shoot|shooting|shooter|fire|launch|wait|sleep)\b[^\n;{}()=]*;?[ \t]*$/gim, m => easyCommands(m).length ? m.replace(/[^\n]/g, ' ') : m), dropped);
  const notes = easyCommands(String(source || '')).filter(n => !dropped.some(d => n.at >= d[0] && n.at <= d[1]));
  const scopes = classRanges(code);
  const clsAt = i => { let b = null; for (const c of scopes) if (i > c.from && i < c.to && (!b || c.from > b.from)) b = c; return b ? b.name : ''; };
  // "RedPaths paths" -> { paths: 'RedPaths' }, so paths.x() is looked up in the right class
  const varType = {};
  for (const c of scopes) for (const m of code.matchAll(new RegExp(`\\b${c.name}\\s+(\\w+)\\s*[=;]`, 'g'))) varType[m[1]] = c.name;
  const res = { poses: {}, chains: [], start: null, skipped: new Set(), errors: [], warnings: [] };
  const nums = { fieldLength: FIELD };
  const rawPoses = {};      // name -> expression text (resolved lazily, so order does not matter)
  const rawFactories = {};  // PoseFactory name -> expression text
  const homes = new Map();  // table -> { key: class it was written in }
  // several files can use the same names (every paths file has a "start"), so each name is also kept per class
  const define = (table, name, text, at) => {
    const cls = clsAt(at), h = homes.get(table) || homes.set(table, {}).get(table);
    for (const k of [name, `${cls}.${name}`]) { table[k] = text; h[k] = cls; }
  };
  const find = (table, text) => {
    const parts = text.replace(/\bthis\./, '').split('.'), k = parts.pop(), q = parts.pop();
    return [q && `${varType[q] || q}.${k}`, `${ctx.cls}.${k}`, k].find(x => x && table[x] != null);
  };
  const inClass = (cls, fn) => { const was = ctx.cls; ctx.cls = cls; try { return fn(); } finally { ctx.cls = was; } };
  // PoseFactory.degrees().mirrorX(72) -> { deg, ops }
  function factory(text) {
    const m = /^(?:(PoseFactory)\s*\.\s*(degrees|radians)\s*\(\s*\)|([A-Za-z_][\w.]*?)(?=\s*(?:\.\s*\w+\s*\(|$)))/.exec(text.trim());
    if (!m) throw new Error(`could not read the PoseFactory "${text.trim().slice(0, 50)}"`);
    let f;
    if (m[1]) f = { deg: m[2] === 'degrees', ops: [] };
    else {
      const k = find(rawFactories, m[3]);
      if (!k) throw new Error(`unknown PoseFactory "${m[3]}"`);
      if (resolving.has('f:' + k)) throw new Error(`"${k}" refers to itself`);
      resolving.add('f:' + k);
      try { const g = inClass(homes.get(rawFactories)[k], () => factory(rawFactories[k])); f = { deg: g.deg, ops: g.ops.slice() }; } finally { resolving.delete('f:' + k); }
    }
    const s = text.trim(); let i = m[0].length;
    const n = t => new Expr(ctx).num(t), ang = t => n(t) * (f.deg ? Math.PI / 180 : 1);
    const rot = (cx, cy, a) => p => { const x = p.x - cx, y = p.y - cy, c = Math.cos(a), si = Math.sin(a); return { x: cx + x * c - y * si, y: cy + x * si + y * c, h: p.h + a }; };
    while (i < s.length) {
      const c = /^\s*\.\s*(\w+)\s*\(/.exec(s.slice(i));
      if (!c) throw new Error(`could not read "${s.slice(i, i + 40)}"`);
      const open = i + c[0].length - 1, close = matchParen(s, open), a = splitArgs(s.slice(open + 1, close));
      i = close + 1;
      if (c[1] === 'mirrorX') { const v = n(a[0]); f.ops.push(p => ({ x: 2 * v - p.x, y: p.y, h: Math.PI - p.h })); }
      else if (c[1] === 'mirrorY') { const v = n(a[0]); f.ops.push(p => ({ x: p.x, y: 2 * v - p.y, h: -p.h })); }
      else if (c[1] === 'mirrorAroundPoint') { const q = a.length > 1 ? { x: n(a[0]), y: n(a[1]) } : ctx.pose(a[0]); f.ops.push(rot(q.x, q.y, Math.PI)); }
      else if (c[1] === 'rotateAround') { const q = a.length > 2 ? { x: n(a[0]), y: n(a[1]) } : ctx.pose(a[0]); f.ops.push(rot(q.x, q.y, ang(a[a.length - 1]))); }
      else throw new Error(`PoseFactory.${c[1]}(...) can't be read`);
    }
    return f;
  }
  const resolving = new Set();

  const ctx = {
    nums,
    cls: '',
    pose(text) {
      text = text.trim();
      // FACTORY.of(x, y, heading), in the factory's own angle unit
      const of = /^([\s\S]+?)\s*\.\s*of\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)$/.exec(text);
      if (of && !/^(List|Arrays|Set)$/.test(of[1])) {
        const fac = factory(of[1]), a = splitArgs(of[2]).map(t => new Expr(ctx).num(t));
        if (a.length < 2) throw new Error(`a pose needs x and y: "${text.slice(0, 60)}"`);
        return fac.ops.reduce((p, op) => op(p), { x: a[0], y: a[1], h: (a[2] || 0) * (fac.deg ? Math.PI / 180 : 1) });
      }
      if (/^Pose\s*\.\s*zero\s*\(\s*\)$/.test(text)) return { x: 0, y: 0, h: 0 };
      let w = /^([\s\S]*)\.(withX|withY|withHeading|toVector2D)\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)$/.exec(text);
      if (w) {
        const p = { ...ctx.pose(w[1]) };
        if (w[2] === 'toVector2D') p.h = null; else p[{ withX: 'x', withY: 'y', withHeading: 'h' }[w[2]]] = new Expr(ctx).num(w[3]);
        return p;
      }
      // P.mirror()
      let m = /^(.*)\.mirror\(\s*\)$/.exec(text);
      if (m) { const p = ctx.pose(m[1]); return { x: FIELD - p.x, y: p.y, h: wrap(Math.PI - p.h) }; }
      // GFMirror(P) and similar team helpers that mirror across x = 72
      m = /^(?:[\w.]*\.)?(\w*[Mm]irror\w*)\s*\(([\s\S]*)\)$/.exec(text);
      if (m) { const p = ctx.pose(m[2]); return { x: FIELD - p.x, y: p.y, h: wrap(Math.PI - p.h) }; }
      // new Pose(x, y[, h]) / new Point(x, y[, Point.CARTESIAN]) / Road Runner Pose2d, Vector2d
      m = /^new\s+(Pose2d|Pose|Point|Vector2[dD])\s*\(([\s\S]*)\)$/.exec(text);
      if (m) {
        const a = splitArgs(m[2]).filter(s => !/CARTESIAN|PedroCoordinates|INSTANCE|FTCCoordinates/.test(s));
        // Road Runner 1.0: new Pose2d(new Vector2d(x, y), heading)
        if (m[1] === 'Pose2d' && a.length === 2 && /^new\s+Vector2d/.test(a[0])) { const v = ctx.pose(a[0]); return { x: v.x, y: v.y, h: new Expr(ctx).num(a[1]) }; }
        if (a.length < 2) throw new Error(`${m[1]} needs x and y: "${text.slice(0, 60)}"`);
        const e = () => new Expr(ctx);
        return { x: e().num(a[0]), y: e().num(a[1]), h: a[2] != null ? e().num(a[2]) : null };
      }
      // a pose by name, or a method that returns one: paths.startPose()
      if (/^[A-Za-z_][\w.]*(\(\s*\))?$/.test(text)) {
        const k = find(rawPoses, text.replace(/\(\s*\)$/, '()'));
        if (k && res.poses[k]) return res.poses[k];
        if (k) {
          if (resolving.has(k)) throw new Error(`pose "${k}" refers to itself`);
          resolving.add(k);
          try { res.poses[k] = inClass(homes.get(rawPoses)[k], () => ctx.pose(rawPoses[k])); } finally { resolving.delete(k); }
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
  for (const m of code.matchAll(/\bPoseFactory\s+(\w+)\s*=\s*([^;]+);/g)) define(rawFactories, m[1], m[2], m.index);
  for (const m of code.matchAll(/(?:\b(?:Pose|Pose2d|Vector2[dD])\s+)(\w+)\s*=\s*([^;]+);/g)) define(rawPoses, m[1], m[2], m.index);
  for (const m of code.matchAll(/\bPose\s+(\w+)\s*\(\s*\)\s*\{\s*return\s+([^;]+);/g)) define(rawPoses, m[1] + '()', m[2], m.index);
  for (const m of code.matchAll(/\b(\w+)\s*=\s*(new\s+(?:Pose2d|Pose|Vector2d)\s*\([^;]*\))\s*;/g)) if (!(m[1] in rawPoses)) define(rawPoses, m[1], m[2], m.index);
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
    const chain = { name, paths: [], error: null, at: m.index, cls: clsAt(m.index), line: code.slice(0, m.index).split('\n').length };
    let i = m.index + m[0].length;
    ctx.cls = chain.cls;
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
    const chain = { name: m[1], paths: [], error: null, at: m.index, cls: clsAt(m.index), line: code.slice(0, m.index).split('\n').length };
    ctx.cls = chain.cls;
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

  // Pedro 3: Paths.line(...), Paths.curve(...), Paths.path(...)
  const v3 = [];
  {
    const bare = /import\s+static\s+com\.pedropathing\.api\.Paths\b/.test(code);
    const BUILD = new RegExp(`\\bPaths\\s*\\.\\s*(line|curve|through|path)\\s*\\(${bare ? '|(?<![\\w.])(line|curve|through|path)\\s*\\(' : ''}`, 'g');
    let end = -1;
    for (const m of code.matchAll(BUILD)) {
      if (m.index < end) continue; // inside a path already found
      const open = m.index + m[0].length - 1;
      let e = matchParen(code, open) + 1;
      for (let c; e > 0 && (c = /^\s*\.\s*\w+\s*\(/.exec(code.slice(e)));) e = matchParen(code, e + c[0].length - 1) + 1;
      if (e <= 0) e = code.length;
      end = e;
      const before = code.slice(Math.max(0, m.index - 400), m.index);
      const name = (/\bPath\s+(\w+)\s*\([^()]*\)\s*\{\s*return\s*$/.exec(before) || /(\w+)\s*=\s*$/.exec(before) || [])[1];
      v3.push({ name: name || `path ${v3.length + 1}`, v3: true, paths: [], error: null, at: m.index, cls: clsAt(m.index), line: code.slice(0, m.index).split('\n').length, text: code.slice(m.index, e) });
    }
  }
  const angle = t => { // a heading given as a number or as a pose
    try { return new Expr(ctx).num(t); } catch (e) { if (/[-+*/]|->|toRadians/.test(t)) throw e; return ctx.pose(t).h ?? 0; }
  };
  function interpolator(text) {
    const s = text.trim().replace(/^Interpolator\s*\.\s*/, ''), m = /^(\w+)\s*(\()?/.exec(s);
    const no = () => new Error(`can't read this heading: "${text.trim().slice(0, 50)}"`);
    if (!m || /->/.test(s.split('(')[0])) throw no();
    let i = m[0].length, a = [], out;
    if (m[2]) { const c = matchParen(s, i - 1); a = splitArgs(s.slice(i, c)); i = c + 1; }
    if (m[1] === 'constant') out = { type: 'constant', h: angle(a[0]) };
    else if (m[1] === 'linear' || m[1] === 'longLinear') out = { type: 'linear', from: angle(a[0]), to: angle(a[1]), long: m[1] === 'longLinear' };
    else if (m[1] === 'tangent') out = { type: 'tangent' };
    else if (m[1] === 'facingPoint') out = { type: 'facing', p: ctx.pose(a[0]) };
    else if (m[1] === 'piecewise') out = { type: 'piecewise', parts: [] };
    else throw no();
    for (let c; (c = /^\s*\.\s*(\w+)\s*\(/.exec(s.slice(i)));) {
      const open = i + c[0].length - 1, close = matchParen(s, open), b = splitArgs(s.slice(open + 1, close));
      i = close + 1;
      if (c[1] === 'reverse') out = { type: 'reverse', of: out };
      else if (c[1] === 'until' && out.parts) {
        const until = new Expr(ctx).num(b[0]), last = out.parts[out.parts.length - 1];
        if (until > 1 || until <= (last ? last.until : 0)) throw new Error(`piecewise .until(${b[0]}, ...) must go up and stay at or below 1`);
        out.parts.push({ until, ip: interpolator(b[1]) });
      } else throw no();
    }
    if (s.slice(i).trim()) throw no();
    if (out.parts && (!out.parts.length || out.parts[out.parts.length - 1].until < 1)) throw new Error('the piecewise heading must end with .until(1, ...)');
    return out;
  }
  function readV3(text) {
    const m = /^\s*(?:Paths\s*\.\s*)?(line|curve|through|path)\s*\(/.exec(text);
    if (!m) { // another path by name: turn() or turn
      const k = lastName(text.trim().replace(/\(\s*\)$/, '')), c = v3.find(x => x.name === k && x.cls === ctx.cls) || v3.find(x => x.name === k);
      if (!c) throw new Error(`unknown path "${text.trim().slice(0, 40)}"`);
      c.part = true;
      return readV3(c.text).map(p => ({ ...p }));
    }
    const close = matchParen(text, m[0].length - 1);
    if (close < 0) throw new Error('unbalanced brackets');
    const a = splitArgs(text.slice(m[0].length, close));
    let list;
    if (m[1] === 'path') {
      if (/^new\s+Bezier/.test(a[0] || '')) list = [{ ...curve(a[0]), heading: null }];
      else list = a.flatMap(readV3);
    } else {
      if (m[1] === 'through' && a.length > 2) throw new Error("Paths.through(...) can't be read yet. Use Paths.curve(...)");
      const pts = a.map(t => ctx.pose(t));
      if (pts.length < 2) throw new Error(`Paths.${m[1]} needs at least two poses`);
      list = [{ kind: m[1], pts, heading: null }];
    }
    let i = close + 1;
    for (let c; (c = /^\s*\.\s*(\w+)\s*\(/.exec(text.slice(i)));) {
      const open = i + c[0].length - 1, end = matchParen(text, open), b = splitArgs(text.slice(open + 1, end));
      i = end + 1;
      let ip = null;
      if (c[1] === 'heading') ip = interpolator(b[0]);
      else if (c[1] === 'constant') ip = { type: 'constant', h: angle(b[0]) };
      else if (c[1] === 'linear') {
        ip = { type: 'linear', from: angle(b[0]), to: angle(b[1]) };
        const t = b[2] != null ? new Expr(ctx).num(b[2]) : 1;
        if (t !== 1) ip = { type: 'piecewise', parts: [{ until: t, ip }, { until: 1, ip: { type: 'constant', h: ip.to } }] };
      } else if (c[1] === 'tangent') ip = { type: 'tangent' };
      else if (c[1] === 'reverseTangent') ip = { type: 'reverse', of: { type: 'tangent' } };
      else if (c[1] === 'facingPoint') ip = { type: 'facing', p: ctx.pose(b[0]) };
      else res.skipped.add(c[1]);
      if (ip) setWhole(list, ip);
    }
    return list;
  }
  for (const c of v3) {
    ctx.cls = c.cls;
    try {
      c.paths = readV3(c.text);
      if (c.paths.some(p => !p.heading)) res.warnings.push(`${c.name} has no heading set (.constant, .linear, .tangent ...). Pedro needs one on the real robot.`);
    } catch (e) { c.error = e.message; }
  }
  res.chains.push(...v3.filter(c => !c.part));
  ctx.cls = '';

  // Road Runner builders (actionBuilder / trajectorySequenceBuilder / trajectoryBuilder)
  parseRoadRunner(code, ctx, res, nameBefore, opts.rrRot || 0);
  res.kind = res.chains.some(c => c.rr) ? (res.chains.some(c => !c.rr) ? 'mixed' : 'rr') : 'pedro';

  // run order: follower.followPath(NAME ...) or helpers like new FollowPathAction(follower, NAME ...),
  // first use of each path name
  const order = [];
  const named = (q, k, at) => {
    const all = res.chains.filter(c => c.name === k);
    return all.find(c => q && c.cls === (varType[q] || q)) || all.find(c => c.cls === clsAt(at)) || all[0];
  };
  const add = c => { if (c && !order.includes(c)) order.push(c); };
  const hits = [];
  for (const m of code.matchAll(/\b(?:\w*[Ff]ollowPath\w*|follow)\s*\(\s*(?:\w+\s*,\s*)?([\w.]+)/g)) {
    const at = m.index + m[0].length - m[1].length, parts = m[1].split('.');
    const c = res.chains.find(x => x.v3 && x.at === at) || named(parts[parts.length - 2], parts[parts.length - 1], m.index);
    add(c);
    if (c) hits.push({ c, at: m.index });
  }
  // paths used through a team helper: go(paths.toShoot())
  if (!order.length && v3.length) for (const m of code.matchAll(/\b(\w+)\s*\.\s*(\w+)\s*\(\s*\)/g)) if (varType[m[1]]) add(named(m[1], m[2], m.index));
  if (order.length) {
    res.chains.sort((a, b) => {
      const ia = order.indexOf(a), ib = order.indexOf(b);
      return (ia < 0 ? 1e9 + a.line : ia) - (ib < 0 ? 1e9 + b.line : ib);
    });
    res.orderFrom = 'followPath';
  } else res.orderFrom = 'code';
  res.chains.forEach(c => { c.used = !order.length || order.includes(c); });
  readCommands(code, hits, res, notes, nums);

  // start pose
  const first = res.chains.find(c => c.used && !c.error);
  const starts = [...code.matchAll(/\bstart(?:ing)?Pose\s*\(\s*\)\s*\{\s*return\s+([^;]+);/gi)];
  const sp = /setStartingPose\s*\(([^;]*)\)\s*;/.exec(code) || /getStartPose\s*\(\s*\)\s*\{\s*return\s+([^;]+);/.exec(code)
    || (first && starts.find(m => clsAt(m.index) === first.cls));
  if (sp) { try { res.start = { ...inClass(clsAt(sp.index), () => ctx.pose(sp[1])) }; } catch (e) { res.warnings.push(`Start pose: ${e.message}`); } }
  if (first && first.rr) res.start = first.begin;
  else if (!res.start && first) {
    const p0 = first.paths[0].pts[0];
    res.start = { ...p0, h: p0.h ?? startHeading(first.paths[0]) };
    res.warnings.push('No setStartingPose(...) found: the robot starts at the first point of the first path.');
  } else if (res.start && res.start.h == null) res.start.h = first ? startHeading(first.paths[0]) : 0;

  // an auto that only uses paths kept in another file: say which file
  res.turret = /turret/i.test(code);
  if (!res.chains.length) res.needs = [...new Set([...code.matchAll(/new\s+(\w*Paths?\w*)\s*\(\s*\)/g)].map(m => m[1]))].filter(n => !scopes.some(c => c.name === n));
  if (!res.chains.length) res.errors.push('No paths found. Paste Pedro Pathing code (follower.pathBuilder() ... .build(), new Path(...)) or Road Runner code (drive.actionBuilder(...) ... .build()).');
  res.skipped = [...res.skipped];
  return res;
}

/* ---------- shoot / intake commands ---------- */

// what a call does, from its name: AutoShots.shooting(robot) -> shoot, IntakeSequence.start(robot) -> intake on
function callKind(full) {
  const last = full.split('.').pop();
  if (/shoot|shot|launch|fire|preload|outtake|deposit/i.test(last) && !/stop|ramp|spin|prep|ready|set|off|idle|wait/i.test(last)) return 'shoot';
  if (/intake|collect/i.test(full)) {
    if (/stop|off|halt|reverse|eject|spit|out$/i.test(last)) return 'intakeOff';
    if (/^(start|on|run|go|begin|enable)$|intake|collect/i.test(last) && !/wait/i.test(last)) return 'intakeOn';
  }
  return null;
}

// easy commands written as comments: "// intake on", "// shoot", "// wait 1.5" (several on one line
// with commas). They count where they are written: after a path = at the end of that path.
function easyCommands(src) {
  const out = [];
  // "// shoot" comments, or a command typed on a line of its own: "intake on"
  for (const m of src.matchAll(/\/\/([^\n]*)|^[ \t]*((?:intake|shoot|shooting|shooter|fire|launch|wait|sleep)\b[^\n;{}()=]*?);?[ \t]*$/gim)) {
    if (m[2] != null) m[1] = m[2];
    const parts = m[1].replace(/^\s*(sim|cmd|do)\s*:/i, '').split(/[,;]|\band\b|\bthen\b/i).map(s => s.trim().toLowerCase()).filter(Boolean);
    const found = [];
    for (const p of parts) {
      let k = null, t;
      if (/^intake\s+(on|start)$/.test(p)) k = 'intakeOn';
      else if (/^intake\s+(off|stop)$/.test(p)) k = 'intakeOff';
      else if (/^(shoot|shoot all|fire|launch)$/.test(p)) k = 'shoot';
      else if (/^(shooting|shooter|shoot)\s+(on|start)$/.test(p)) k = 'shootOn';
      else if (/^(shooting|shooter|shoot)\s+(off|stop)$/.test(p)) k = 'shootOff';
      else if ((t = /^(?:wait|sleep)\s+(\d*\.?\d+)\s*(ms|s|sec|seconds?)?$/.exec(p))) { k = 'wait'; t = +t[1] / (t[2] === 'ms' ? 1000 : 1); }
      if (!k) { found.length = 0; break; } // an ordinary comment, not a command line
      found.push({ at: m.index, kind: k, t });
    }
    out.push(...found);
  }
  return out;
}

// shoot / intake from the commands around each follow(...): a shot after a path counts for that
// path; the intake stays on from where it is started until it is stopped
function readCommands(code, hits, res, notes = [], nums = {}) {
  res.chains.forEach(c => { c.cmd = nameCommands(c.name); });
  const names = new Set(res.chains.map(c => c.name));
  const events = [];
  // easy comment commands win over everything else; without follow(...) calls the paths count in
  // the order they are written in the file
  if (notes.length) {
    events.push(...notes);
    if (!hits.length) hits = res.chains.filter(c => c.used && c.at != null).map(c => ({ c, at: c.at }));
  } else {
  // commands run next to a path in parallel(...) count from the start of that path
  const groups = [...code.matchAll(/\b(parallel|race|deadline|Parallel\w*)\s*\(/g)].map(m => { const o = m.index + m[0].length - 1; return { from: m.index, to: matchParen(code, o) }; });
  for (const m of code.matchAll(/\b([A-Za-z_][\w.]*)\s*\(/g)) {
    const last = m[1].split('.').pop();
    if (names.has(last) || /^(follow\w*|followPath)$/.test(last)) continue;
    const kind = callKind(m[1]);
    if (!kind) continue;
    const g = groups.filter(x => x.from < m.index && m.index < x.to && hits.some(h => h.at > x.from && h.at < x.to)).sort((a, b) => b.from - a.from)[0];
    events.push({ at: g ? g.from : m.index, kind });
  }
  // waits in the code: sleep(500), Thread.sleep(500), new WaitCommand(500) (ms) and new SleepAction(0.5) (s).
  // Very short sleeps (under 0.1 s) only pace a loop, so they are not waits.
  const val = t => { const n = Number(t); if (Number.isFinite(n)) return n; const k = String(t).split('.').pop(); return Number.isFinite(+nums[t]) ? +nums[t] : Number.isFinite(+nums[k]) ? +nums[k] : NaN; };
  for (const m of code.matchAll(/\b(?:Thread\s*\.\s*)?sleep\s*\(\s*([\w.]+)\s*\)|\bnew\s+WaitCommand\s*\(\s*([\w.]+)\s*\)|\bnew\s+SleepAction\s*\(\s*([\w.]+)\s*\)/g)) {
    const t = m[3] != null ? val(m[3]) : val(m[1] ?? m[2]) / 1000;
    if (t >= 0.1 && t < 60) events.push({ at: m.index, kind: 'wait', t });
  }
  }
  if (!hits.length || !events.length) return;
  res.cmdFrom = notes.length ? 'comments' : 'code';
  const sorted = hits.slice().sort((a, b) => a.at - b.at);
  let intake = false, shooting = false, e = 0;
  events.sort((a, b) => a.at - b.at);
  const seen = new Set();
  sorted.forEach((h, k) => {
    const next = sorted[k + 1] ? sorted[k + 1].at : Infinity;
    for (; e < events.length && events[e].at <= h.at; e++) {
      const ev = events[e];
      if (k === 0 && ev.kind === 'shoot') res.preShoot = true;
      if (k === 0 && ev.kind === 'wait') res.preWait = (res.preWait || 0) + ev.t;
      if (ev.kind === 'intakeOn') intake = true;
      if (ev.kind === 'intakeOff') intake = false;
      if (ev.kind === 'shootOn') shooting = true;
      if (ev.kind === 'shootOff') shooting = false;
    }
    let shoot = shooting, wait = 0;
    for (let j = e; j < events.length && events[j].at < next; j++) {
      if (events[j].kind === 'shoot') shoot = true;
      if (events[j].kind === 'wait') wait += events[j].t;
    }
    if (seen.has(h.c)) return;
    seen.add(h.c);
    h.c.cmd = { intake, shoot, wait, from: res.cmdFrom };
  });
}

// "Shoot Garden" -> shoot at the end; "gardenIntakeToShoot" -> what happens where it goes (Shoot)
export function nameCommands(name) {
  const parts = String(name).split(/To(?=[A-Z0-9_])|\bto\b|->|→/), end = parts[parts.length - 1];
  return {
    shoot: /shoot|shot|launch|score|fire|deposit/i.test(end),
    intake: /intake|collect|pick\s*up|pickup|grab/i.test(end),
    from: 'name',
  };
}

/* ---------- files with several classes ---------- */

function classRanges(code) {
  const out = [];
  for (const m of code.matchAll(/\b(?:class|object)\s+(\w+)[^{};()]*\{/g)) {
    const open = m.index + m[0].length - 1, close = matchParen(code, open);
    out.push({ name: m[1], start: m.index, from: open, to: close < 0 ? code.length : close });
  }
  return out;
}

// the same file pasted twice counts once (blanked, so line numbers stay right)
function dropRepeatedClasses(code, dropped = []) {
  const seen = new Set();
  for (const c of classRanges(code)) {
    const body = code.slice(c.start, c.to + 1), key = body.replace(/\s+/g, '');
    if (!key) continue;
    if (seen.has(key)) { code = code.slice(0, c.start) + body.replace(/[^\n]/g, ' ') + code.slice(c.to + 1); dropped.push([c.start, c.to]); }
    else seen.add(key);
  }
  return code;
}

/* ---------- Pedro Pathing Visualizer files (.pp) ---------- */

export function visualizerFile(text) {
  const s = text.replace(/^\s*(?:\/\/[^\n]*\n\s*)*/, '').trim();
  if (s[0] !== '{') return null;
  try { const d = JSON.parse(s); return d && Array.isArray(d.lines) && d.startPoint ? d : null; } catch { return null; }
}

function parseVisualizer(doc) {
  const res = { poses: {}, chains: [], start: null, skipped: [], errors: [], warnings: [], kind: 'viz', orderFrom: 'viz' };
  const rad = d => (+d || 0) * Math.PI / 180;
  const pt = p => { if (!p || !isFinite(p.x) || !isFinite(p.y)) throw new Error('a point has no x and y'); return { x: +p.x, y: +p.y, h: null }; };
  const one = (type, o, rev) => {
    let ip;
    if (type === 'linear') ip = { type: 'linear', from: rad(o.startDeg), to: rad(o.endDeg) };
    else if (type === 'constant') ip = { type: 'constant', h: rad(o.degrees) };
    else if (type === 'facing-point') ip = { type: 'facing', p: pt(o.point) };
    else ip = { type: 'tangent' };
    return rev ? { type: 'reverse', of: ip } : ip;
  };
  const head = l => {
    // older files keep the heading on the end point
    const h = l.heading && l.heading.type ? l.heading : l.endPoint && l.endPoint.heading ? { ...l.endPoint, type: l.endPoint.heading } : null;
    if (!h) return l.kind === 'compound' ? null : { type: 'tangent' };
    if (h.type !== 'piecewise') return one(h.type, h, h.type === 'tangential' && h.reverse);
    let prev = 0;
    const parts = ((h.piecewiseHeading || {}).segments || []).map(s => {
      const o = { ...(s.parameters || {}) };
      if (s.continueFromPrevious) { o.startDeg = prev; if (s.interpolationType === 'constant') o.degrees = prev; }
      prev = s.interpolationType === 'constant' ? o.degrees : o.endDeg;
      return { until: s.endProgress, ip: one(s.interpolationType, o, s.reversed) };
    });
    if (!parts.length) return { type: 'tangent' };
    parts[parts.length - 1].until = 1;
    return { type: 'piecewise', parts };
  };
  let at;
  const read = l => {
    if (l.kind === 'compound') { const list = (l.segments || []).flatMap(read), h = head(l); if (h) setWhole(list, h); return list; }
    const from = at, end = pt(l.endPoint);
    at = end;
    if ((l.throughPoints || []).length) throw new Error("curves with through points can't be read yet");
    return [{ kind: 'curve', pts: [from, ...(l.controlPoints || []).map(pt), end], heading: head(l) }];
  };
  const ms = (l, k) => Math.max(0, +(l[k + 'Ms'] ?? (l[k] || {}).durationMs) || 0) / 1000;
  const byId = {};
  try { at = pt(doc.startPoint); } catch (e) { res.errors.push(e.message); return res; }
  doc.lines.forEach((l, i) => {
    const c = { name: String(l.name || `Path ${i + 1}`).trim(), paths: [], error: null, line: i + 1, waitBefore: ms(l, 'waitBefore'), waitAfter: ms(l, 'waitAfter') };
    try { c.paths = read(l); if (!c.paths.length) throw new Error('has no path'); } catch (e) { c.error = e.message; }
    byId[l.id] = c;
  });
  const seq = Array.isArray(doc.sequence) && doc.sequence.length ? doc.sequence : doc.lines.map(l => ({ kind: 'path', lineId: l.id }));
  let lead = 0;
  for (const s of seq) {
    if (s.kind === 'wait') { const last = res.chains[res.chains.length - 1], t = Math.max(0, +s.durationMs || 0) / 1000; if (last) last.waitAfter += t; else lead += t; continue; }
    const c = byId[s.lineId];
    if (c) { res.chains.push({ ...c, waitBefore: c.waitBefore + lead, used: true }); lead = 0; }
  }
  const s0 = doc.startPoint, first = res.chains.find(c => !c.error);
  const h0 = first ? headingAt(first.paths[0], 0, 0) : 0;
  res.start = { ...pt(s0), h: s0.headingDeg != null ? rad(s0.headingDeg) : h0 };
  const off = Math.round(Math.abs(wrap(h0 - res.start.h)) * 180 / Math.PI);
  if (first && off > 5) res.warnings.push(`The start heading is ${Math.round(s0.headingDeg)}° but ${first.name} begins at ${Math.round(((h0 * 180 / Math.PI) % 360 + 360) % 360)}°, so the robot turns ${off}° as it sets off. Check the start heading in the Visualizer.`);
  if (!res.chains.length) res.errors.push('This Visualizer file has no paths.');
  res.chains.forEach(c => { c.cmd = nameCommands(c.name); });
  // the Visualizer's robot settings: size in inches, speeds in in/s and rad/s
  const rb = doc.robot, n = v => (Number.isFinite(+v) && +v > 0 ? +v : null);
  if (rb && typeof rb === 'object') {
    const v = { length: n(rb.rLength), width: n(rb.rWidth), forward: n(rb.forwardVelocity), strafe: n(rb.strafeVelocity), turn: n(rb.aVelocity) };
    if (Object.values(v).some(x => x != null)) res.vizRobot = v;
  }
  return res;
}

/* ---------- geometry ---------- */

const LEN_N = 100;
// distance along one path: [0, ..., length]
function lengths(path) {
  const cum = [0]; let prev = bez(path.pts, 0);
  for (let k = 1; k <= LEN_N; k++) { const p = bez(path.pts, k / LEN_N); cum.push(cum[k - 1] + Math.hypot(p[0] - prev[0], p[1] - prev[1])); prev = p; }
  return cum;
}

// one heading rule for a whole list of joined paths (each keeps the share of the distance it covers)
function setWhole(list, ip) {
  const len = list.map(p => lengths(p)[LEN_N]), all = len.reduce((a, b) => a + b, 0) || 1;
  let d = 0;
  list.forEach((p, i) => { p.heading = { type: 'ip', ip, c0: list.length > 1 ? d / all : 0, c1: list.length > 1 ? (d + len[i]) / all : 1 }; d += len[i]; });
}

// Pedro 3 headings: s is the share of the distance covered; tangent and facing use the curve itself
function ipHeading(ip, path, t, s) {
  if (ip.type === 'constant') return ip.h;
  if (ip.type === 'linear') { let d = wrap(ip.to - ip.from); if (ip.long) d -= Math.sign(d || 1) * 2 * Math.PI; return ip.from + d * s; }
  if (ip.type === 'reverse') return ipHeading(ip.of, path, t, s) + Math.PI;
  if (ip.type === 'facing') { const [x, y] = bez(path.pts, t); return Math.atan2(ip.p.y - y, ip.p.x - x); }
  if (ip.type === 'piecewise') {
    let a = 0;
    for (const p of ip.parts) { if (s <= p.until + 1e-9) return ipHeading(p.ip, path, t, Math.max(0, Math.min(1, (s - a) / (p.until - a || 1)))); a = p.until; }
  }
  const a = bez(path.pts, Math.max(0, t - 0.005)), b = bez(path.pts, Math.min(1, t + 0.005));
  return Math.atan2(b[1] - a[1], b[0] - a[0]);
}

function bez(pts, t) {
  let p = pts.map(q => [q.x, q.y]);
  while (p.length > 1) p = p.slice(1).map((q, i) => [p[i][0] + (q[0] - p[i][0]) * t, p[i][1] + (q[1] - p[i][1]) * t]);
  return p[0];
}

function startHeading(path) {
  const h = path.heading;
  if (h && h.type === 'linear') return h.from;
  if (h && h.type === 'constant') return h.h;
  if (h) return headingAt(path, 0, 0);
  const a = bez(path.pts, 0), b = bez(path.pts, 0.01);
  return Math.atan2(b[1] - a[1], b[0] - a[0]) + (path.reversed ? Math.PI : 0);
}

// Pedro heading (radians) at completion t of one path
function headingAt(path, t, s = t) {
  let h = path.heading || { type: 'tangent' }; // Pedro's default is tangent heading
  if (!h.type.startsWith('ip') && !['constant', 'linear', 'tangent'].includes(h.type)) h = { type: 'ip', ip: h, c0: 0, c1: 1 };
  if (h.type === 'ip') return ipHeading(h.ip, path, t, h.c0 + (h.c1 - h.c0) * s);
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
    const cum = lengths(path), len = cum[LEN_N];
    const share = t => { const u = t * LEN_N, k = Math.min(LEN_N - 1, Math.floor(u)); return len ? (cum[k] + (cum[k + 1] - cum[k]) * (u - k)) / len : t; };
    const n = Math.max(2, Math.ceil(len / step));
    for (let k = 0; k <= n; k++) {
      if (k === 0 && out.length) continue;
      const t = k / n, [x, y] = bez(path.pts, t), s = toSim(x, y);
      if (out.length) d += Math.hypot(s.x - out[out.length - 1].x, s.z - out[out.length - 1].z);
      out.push({ x: s.x, z: s.z, h: headingToSim(headingAt(path, t, share(t))), d, wp: 0 });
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
  if (!chain.rr) return [...(chain.waitBefore ? [{ wait: chain.waitBefore }] : []), { samples: chainSamples(chain) }, ...(chain.waitAfter ? [{ wait: chain.waitAfter }] : [])];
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
