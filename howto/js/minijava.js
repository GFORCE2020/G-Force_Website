/* minijava.js: runs a small part of Java, with the FTC SDK names the rookie course uses, on a simulated robot.
   It is a teaching tool, not a full Java: no lambdas, arrays, switch, generics or your own imports. */
(function () {
  "use strict";
  class Oops extends Error { constructor(m, line) { super(m); this.line = line; } }
  const bad = (m, l) => { throw new Oops(m, l); };
  /* ---------- words ---------- */
  function lex(src) {
    const out = []; let i = 0, line = 1;
    const OPS = ["++", "--", "+=", "-=", "*=", "/=", "%=", "==", "!=", "<=", ">=", "&&", "||"];
    while (i < src.length) {
      const c = src[i];
      if (c === "\n") { line++; i++; continue; }
      if (/\s/.test(c)) { i++; continue; }
      if (c === "/" && src[i + 1] === "/") { while (i < src.length && src[i] !== "\n") i++; continue; }
      if (c === "/" && src[i + 1] === "*") { const e = src.indexOf("*/", i); if (e < 0) bad("This comment never ends. Close it with */", line); line += src.slice(i, e).split("\n").length - 1; i = e + 2; continue; }
      let m;
      if ((m = /^(\d+\.\d*|\.\d+|\d+)([dDfFL]?)/.exec(src.slice(i))) && (/\d/.test(c) || /\d/.test(src[i + 1] || ""))) { const f = m[2].toLowerCase(); out.push({ t: "num", v: parseFloat(m[1]), T: f === "f" ? "float" : /\./.test(m[1]) || f === "d" ? "double" : "int", line }); i += m[0].length; continue; }
      if ((m = /^[A-Za-z_$][\w$]*/.exec(src.slice(i)))) { out.push({ t: "id", v: m[0], line }); i += m[0].length; continue; }
      if (c === '"') { let s = "", j = i + 1; while (j < src.length && src[j] !== '"') { if (src[j] === "\n") bad('This text is not closed. It needs a second " on the same line.', line); if (src[j] === "\\") { j++; const u = /^u+([0-9a-fA-F]{4})/.exec(src.slice(j, j + 9)), k = ({ n: "\n", t: "\t", r: "\r", b: "\b", f: "\f", s: " ", 0: "\0", '"': '"', "'": "'", "\\": "\\" })[src[j]];
          if (u) { s += String.fromCharCode(parseInt(u[1], 16)); j += u[0].length - 1; } else if (k !== undefined) s += k; else bad(`Java has no \\${(src[j] || "").trim()} in text. Use \\n for a new line, \\t for a tab, \\" for a quote and \\\\ for a backslash.`, line); } else s += src[j]; j++; } if (j >= src.length) bad('This text is not closed. It needs a second "', line); out.push({ t: "str", v: s, line }); i = j + 1; continue; }
      if (c === "'") bad('Use double quotes for text, like "arm".', line);
      const two = OPS.find(o => src.startsWith(o, i)); if (two) { out.push({ t: "op", v: two, line }); i += 2; continue; }
      if ("+-*/%=<>!(){}[];,.?:@".includes(c)) { out.push({ t: "op", v: c, line }); i++; continue; }
      bad(`Java does not know the sign ${c}`, line);
    }
    out.push({ t: "end", v: "the end", line }); return out;
  }
  /* ---------- grammar ---------- */
  const PRIM = ["int", "double", "float", "long", "boolean", "String", "void"], MODS = ["public", "private", "protected", "static", "final"];
  function parse(src) {
    const T = lex(src); let p = 0, prev = 1;
    const pk = (n = 0) => T[Math.min(p + n, T.length - 1)], is = (v, n = 0) => pk(n).v === v && pk(n).t !== "str", nx = () => { prev = pk().line; return T[p++]; }, ok = v => is(v) && (nx(), true);
    // the next word is on the line we are still reading, so the line did not simply end
    const same = () => pk().t !== "end" && pk().line === prev && !is("}"), word = t => t.t === "str" ? `"${t.v.replace(/\n/g, "\\n")}"` : t.v;
    // a variable's value: catches  double speed 0.8;  and  double my speed = 0.8;
    const seen = new Set(T.filter((t, i) => t.t === "id" && T[i + 1] && T[i + 1].v === "=").map(t => t.v)), value = n => { if (ok("=")) return expr(); if (!same() || is(";") || is(",")) return null;
      if (pk().t === "id" && !["true", "false", "null", "new"].includes(pk().v) && (pk(1).v === "=" || (pk(1).v === ";" && n.length > 2 && !seen.has(pk().v)))) bad(`A name cannot have a space in it. Write ${n}${pk().v[0].toUpperCase()}${pk().v.slice(1)}.`, prev);
      if (["num", "str", "id"].includes(pk().t) || ["-", "(", "!"].includes(pk().v)) bad(`An = is missing between ${n} and ${word(pk())}.`, prev); return null; };
    const need = (v, why) => { if (is(v)) return nx(); if (v === ";") bad(same() ? `Java did not expect ${word(pk())} here. A sign like + or a ; is missing before it.` : "A semicolon ; is missing at the end of this line.", prev);
      if (v === ")" && same() && ["id", "num", "str"].includes(pk().t)) bad(`Something is missing before ${word(pk())}. Join two values with +, or close the ( with a ).`, prev); bad(why || `Expected ${v} here, but found ${pk().v}.`, v === ")" || v === "}" ? prev : pk().line); };
    const id = w => pk().t === "id" ? nx().v : bad(`Expected ${w || "a name"} here, but found ${pk().v}.`, pk().line);
    const mods = () => { while (true) { if (ok("@")) { id(); if (ok("(")) { let d = 1; while (d && pk().t !== "end") { if (is("(")) d++; if (is(")")) d--; nx(); } } } else if (MODS.includes(pk().v) && pk().t === "id") nx(); else return; } };
    const type = () => { let t = id("a type"); while (is(".") && pk(1).t === "id" && /^[A-Z]/.test(pk(1).v)) { nx(); t += "." + id(); } if (is("[")) bad("Arrays are not in this course. Use separate variables.", pk().line); return t; };
    // is a declaration next: type name (= ; ,)
    const isDecl = () => { let q = 0; if (pk().t !== "id" || ["return", "new", "else"].includes(pk().v)) return false; q = 1; while (is(".", q) && pk(q + 1).t === "id") q += 2; return pk(q).t === "id" && ["=", ";", ",", ")"].includes(pk(q + 1).v) || (PRIM.includes(pk().v) && pk(1).t === "id"); };
    const params = () => { const a = []; need("("); while (!is(")")) { mods(); const t = type(); a.push({ T: t, n: id("a parameter name") }); if (!ok(",")) break; } need(")"); return a; };
    function cls() {
      const line = pk().line; need("class"); const c = { k: "class", n: id("a class name"), ext: null, fields: [], methods: {}, ctor: null, line }; if (ok("extends")) c.ext = type(); need("{", `Class ${c.n} needs a { here.`);
      while (!is("}")) { if (pk().t === "end") bad(`Class ${c.n} is not closed. A } is missing at the end.`, pk().line); mods();
        if (is("class")) { const x = cls(); (c.inner = c.inner || []).push(x); continue; }
        if (is(c.n) && is("(", 1)) { nx(); const a = params(); c.ctor = { params: a, body: block(), line: prev }; continue; }
        const l = pk().line, t = type(), n = id(); if (is("(")) { const a = params(); if (ok("throws")) type(); c.methods[n] = { n, T: t, params: a, body: block(), line: l }; } else { c.fields.push({ T: t, n, e: value(n), line: l }); while (ok(",")) c.fields.push({ T: t, n: id(), e: ok("=") ? expr() : null, line: l }); need(";"); } }
      need("}"); return c;
    }
    const block = () => { const l = pk().line, b = []; need("{", "A { is missing here."); while (!is("}")) { if (pk().t === "end") bad("A } is missing. Count your { and }.", l); b.push(stmt()); } nx(); return b; };
    const body = () => is("{") ? block() : [stmt()];
    function stmt() {
      const line = pk().line, L = o => ({ line, ...o });
      if (is("{")) return L({ k: "block", b: block() });
      if (ok(";")) return L({ k: "block", b: [] });
      if (ok("if")) { need("("); const c = expr(); if (is("=")) bad("One = stores a value. To compare, write ==", line); need(")", "The ) after this condition is missing."); if (ok(";")) bad("There is a ; right after the if ( ), so the if does nothing. Remove it.", line); const a = body(); return L({ k: "if", c, a, b: ok("else") ? body() : null }); }
      if (is("else")) bad("This else has no if before it. Check your { and }.", line);
      if (ok("while")) { need("("); const c = expr(); need(")", "The ) after this condition is missing."); if (is(";")) { nx(); return L({ k: "while", c, b: [] }); } return L({ k: "while", c, b: body() }); }
      if (ok("for")) { need("("); const a = is(";") ? (nx(), null) : stmt(), c = is(";") ? null : expr(); need(";"); const s = is(")") ? null : simple(); need(")"); return L({ k: "for", a, c, s, b: body() }); }
      if (ok("return")) { const e = is(";") ? null : expr(); need(";"); return L({ k: "ret", e }); }
      if (ok("break")) { need(";"); return L({ k: "break" }); }
      if (["switch", "try", "do", "throw"].includes(pk().v)) bad(`${pk().v} is real Java, but it is not in this course. Use if, while or for.`, line);
      while (ok("final")) ;
      if (isDecl()) { const t = type(), v = []; do { const n = id("a variable name"); v.push({ n, e: value(n) }); } while (ok(",")); need(";"); return L({ k: "decl", T: t, v }); }
      const s = simple(); need(";"); return s;
    }
    function simple() {
      const line = pk().line, e = expr();
      if (["=", "+=", "-=", "*=", "/=", "%="].includes(pk().v) && pk().t === "op") { const o = nx().v; if (e.k !== "var" && e.k !== "dot") bad("Only a variable can stand left of =", line); return { k: "set", to: e, o, e: expr(), line }; }
      if (is("++") || is("--")) return { k: "set", to: e, o: nx().v === "++" ? "+=" : "-=", e: { k: "lit", T: "int", v: 1, line }, line };
      if (e.k !== "call" && e.k !== "new") { if (pk().t === "id") bad(`Java does not understand ${T[p - 1].v} ${pk().v}. Is a type, a sign or a ; missing?`, line); bad("This line does nothing. Did you want to store a value with = or call a method with ( )?", line); }
      return { k: "ex", e, line };
    }
    const BIN = [["||"], ["&&"], ["==", "!="], ["<", ">", "<=", ">="], ["+", "-"], ["*", "/", "%"]];
    function expr() { const c = bin(0); if (is("?")) { const line = nx().line, a = expr(); need(":"); return { k: "tern", c, a, b: expr(), line }; } return c; }
    function bin(l) { if (l === BIN.length) return un(); let a = bin(l + 1); while (pk().t === "op" && BIN[l].includes(pk().v)) { const o = nx(); a = { k: "bin", o: o.v, a, b: bin(l + 1), line: o.line }; } return a; }
    function un() {
      const line = pk().line;
      if (ok("-")) return { k: "neg", e: un(), line }; if (ok("+")) return un(); if (ok("!")) return { k: "not", e: un(), line };
      if (is("(") && ["int", "double", "float"].includes(pk(1).v) && is(")", 2)) { nx(); const t = nx().v; nx(); return { k: "cast", T: t, e: un(), line }; }
      return post();
    }
    const args = () => { const a = []; need("("); while (!is(")")) { a.push(expr()); if (!ok(",")) break; } need(")", "A closing ) is missing here."); return a; };
    function post() {
      const t = pk(), line = t.line; let e;
      if (t.t === "num") { nx(); e = { k: "lit", T: t.T, v: t.v, line }; } else if (t.t === "str") { nx(); e = { k: "lit", T: "String", v: t.v, line }; }
      else if (ok("(")) { e = expr(); need(")", "A closing ) is missing here."); }
      else if (is("true") || is("false")) { nx(); e = { k: "lit", T: "boolean", v: t.v === "true", line }; } else if (ok("null")) e = { k: "lit", T: "null", v: null, line };
      else if (ok("new")) { const n = type(); e = { k: "new", n, a: args(), line }; }
      else if (t.t === "id") { nx(); e = is("(") ? { k: "call", o: null, n: t.v, a: args(), line } : { k: "var", n: t.v, line }; }
      else bad(t.t === "end" ? "The code stops too early. Something is missing here." : `Something is missing before ${t.v}`, t.t === "end" ? prev : line);
      while (is(".")) { nx(); const l = pk().line, n = id("a method or field name"); e = n === "class" ? { k: "lit", T: "Class", v: e.n, line: l } : is("(") ? { k: "call", o: e, n, a: args(), line: l } : { k: "dot", o: e, n, line: l }; }
      return e;
    }
    const prog = { classes: {}, methods: {}, top: [] };
    while (pk().t !== "end") {
      if (ok("import") || ok("package")) { while (!is(";")) { if (pk().t === "end") need(";"); nx(); } nx(); continue; }
      const q = p; mods();
      if (is("class")) { const c = cls(); prog.classes[c.n] = c; (c.inner || []).forEach(x => { prog.classes[x.n] = x; }); continue; }
      if (pk().t === "id" && pk(1).t === "id" && is("(", 2)) { const l = pk().line, t = type(), n = id(); prog.methods[n] = { n, T: t, params: params(), body: block(), line: l }; continue; }
      p = q; if (is("}")) bad("There is one } too many.", pk().line); prog.top.push(stmt());
    }
    return prog;
  }

  /* ---------- values ---------- */
  const V = (T, v) => ({ T, v }), num = x => x.T === "int" || x.T === "double" || x.T === "float" || x.T === "long";
  const show = x => x == null ? "null" : x.T === "double" || x.T === "float" ? (Number.isInteger(x.v) && Math.abs(x.v) < 1e7 ? x.v + ".0" : String(x.T === "float" ? +x.v.toFixed(6) : x.v)) : x.T === "enum" ? x.v.split(".").pop() : x.v === undefined ? x.T : String(x.v);
  const DEF = { int: 0, long: 0, double: 0, float: 0, boolean: false };
  const NATIVE = ["DcMotor", "DcMotorEx", "Servo", "IMU", "ElapsedTime", "YawPitchRollAngles"];
  const ENUM = { "DcMotor.Direction": ["FORWARD", "REVERSE"], "DcMotorSimple.Direction": ["FORWARD", "REVERSE"], "Servo.Direction": ["FORWARD", "REVERSE"], "DcMotor.RunMode": ["RUN_WITHOUT_ENCODER", "RUN_USING_ENCODER", "RUN_TO_POSITION", "STOP_AND_RESET_ENCODER"], "DcMotor.ZeroPowerBehavior": ["BRAKE", "FLOAT"], AngleUnit: ["DEGREES", "RADIANS"], "RevHubOrientationOnRobot.LogoFacingDirection": ["UP", "DOWN", "FORWARD", "BACKWARD", "LEFT", "RIGHT"], "RevHubOrientationOnRobot.UsbFacingDirection": ["UP", "DOWN", "FORWARD", "BACKWARD", "LEFT", "RIGHT"] };
  const ROOTS = new Set(Object.keys(ENUM).map(k => k.split(".")[0]).concat("Math", "Range", "System", "IMU", "Servo"));
  const near = (w, list) => list.find(x => x.toLowerCase() === w.toLowerCase());

  /* ---------- the robot ---------- */
  const TPI = 537.7 / (Math.PI * 96 / 25.4), MAX = 50; // encoder ticks per inch: a 312 rpm motor (537.7 ticks a turn) on a 96 mm wheel
  class World {
    constructor(o = {}) {
      this.kind = o.kind || null; this.x = o.x ?? 0; this.y = o.y ?? -50; this.h = o.h || 0; this.zone = o.zone || null; this.drift = o.drift || 0; this.path = [[this.x, this.y]]; this.motors = {}; this.servos = {}; this.t = 0; this.hit = false; this.zero = 0; this.imu = false;
      const names = this.kind === "tank" ? ["leftDrive", "rightDrive"] : this.kind === "mecanum" ? ["frontLeft", "frontRight", "backLeft", "backRight"] : [];
      names.concat(o.motors || []).forEach(n => { this.motors[n] = { p: 0, rev: false, v: 0, ticks: 0, mode: "RUN_WITHOUT_ENCODER", target: 0, stop: "FLOAT", load: (o.motors || []).includes(n) }; });
      (o.servos || []).forEach(n => { this.servos[n] = { pos: 0, set: false, hist: [] }; }); if (o.imu) this.imuName = "imu";
    }
    get yaw() { let a = this.h - this.zero; while (a > 180) a -= 360; while (a <= -180) a += 360; return a; }
    step(dt) {
      this.t += dt;
      for (const m of Object.values(this.motors)) {
        let want = m.p;
        if (m.mode === "RUN_TO_POSITION") { const e = m.target - m.ticks; want = Math.abs(e) < 4 ? 0 : Math.sign(e) * Math.min(Math.abs(m.p), Math.abs(e) / 180 + 0.04); }
        if (m.mode === "STOP_AND_RESET_ENCODER") { want = 0; m.ticks = 0; }
        m.v += (want - m.v) * Math.min(1, dt / (want === 0 && m.stop === "BRAKE" ? 0.03 : 0.09));
        if (m.load) { m.ticks += m.v * 900 * dt; if (m.p === 0 && m.stop === "FLOAT" && m.ticks > 0) m.ticks -= 700 * dt; m.ticks = Math.max(0, Math.min(1000, m.ticks)); m.top = Math.max(m.top || 0, m.ticks); } else m.ticks += m.v * MAX * TPI * dt;
      }
      if (!this.kind) return;
      const f = (n, left) => { const m = this.motors[n], raw = m.v * (m.rev ? -1 : 1); return (left ? -raw : raw) * (left ? 1 : 1 - this.drift) * MAX; };
      let fwd, str = 0, turn;
      if (this.kind === "tank") { const l = f("leftDrive", 1), r = f("rightDrive"); fwd = (l + r) / 2; turn = (r - l) / 15; }
      else { const a = f("frontLeft", 1), b = f("frontRight"), c = f("backLeft", 1), d = f("backRight"); fwd = (a + b + c + d) / 4; str = (a - b - c + d) / 4 * 0.85; turn = (b + d - a - c) / 2 / 16; }
      this.h += turn * dt * 180 / Math.PI; const q = this.h * Math.PI / 180, s = Math.sin(q), k = Math.cos(q);
      this.x += (-s * fwd + k * str) * dt; this.y += (k * fwd + s * str) * dt;
      const lim = 63; if (Math.abs(this.x) > lim || Math.abs(this.y) > lim) { this.hit = true; this.x = Math.max(-lim, Math.min(lim, this.x)); this.y = Math.max(-lim, Math.min(lim, this.y)); }
      const e = this.path[this.path.length - 1]; if (Math.hypot(e[0] - this.x, e[1] - this.y) > 1) this.path.push([this.x, this.y]);
    }
    get speed() { return Object.values(this.motors).reduce((a, m) => Math.max(a, Math.abs(m.v)), 0); }
    inZone() { const z = this.zone; return !!z && Math.abs(this.x - z[0]) <= z[2] / 2 && Math.abs(this.y - z[1]) <= z[3] / 2; }
  }

  /* ---------- running it ---------- */
  // opt: { world, drive: [[from, to, {stick: value}]], limit: seconds }
  class Runner {
    constructor(src, opt = {}) {
      this.prog = parse(src); this.opt = opt; this.w = new World(opt.world); this.out = []; this.tel = []; this.telBuf = []; this.telSeen = {}; this.started = false; this.stopped = false; this.t = 0; this.steps = 0; this.pad = {}; this.wait = 0; this.done = false; this.reads = {};
      const op = Object.values(this.prog.classes).find(c => c.ext); this.op = op || null;
      if (op && op.ext !== "LinearOpMode") bad(`This course uses LinearOpMode. ${op.ext} is not in it.`, op.line);
      if (op && !op.methods.runOpMode) bad("A LinearOpMode needs a method called runOpMode().", op.line);
      this.g = this.main();
    }
    *main() {
      if (this.op) { const self = yield* this.make(this.op, [], this.op.line); this.self = self; yield* this.invoke(this.op.methods.runOpMode, [], self, this.op.line); }
      else { this.glob = { v: new Map(), up: null }; yield* this.run(this.prog.top, this.glob); }
    }
    // moves everything on by dt seconds
    tick(dt) {
      if (this.done) { this.settle(dt); return; }
      this.t += dt; if (this.started) this.st = (this.st || 0) + dt;
      this.pad = {}; if (this.started) for (const [a, b, o] of this.opt.drive || []) if (this.st >= a && this.st < b) Object.assign(this.pad, o);
      const limit = this.opt.limit || 8; if (this.started && this.st > limit) this.stopped = true;
      this.w.step(dt); this.wait -= dt;
      while (this.wait <= 1e-6 && !this.done) { const r = this.g.next(); if (r.done) { this.end(); break; } this.wait += r.value; }
      if (this.stopped && this.st > limit + 1.5 && !this.done) { this.end(); this.stuck = true; }
      if (this.t > 60) this.end();
    }
    end() { this.done = true; Object.values(this.w.motors).forEach(m => { m.endP = m.p; m.p = 0; if (m.mode === "RUN_TO_POSITION") m.mode = "RUN_USING_ENCODER"; }); this.rest = 0.6; }
    settle(dt) { if (this.rest > 0) { this.rest -= dt; this.w.step(dt); } }
    get finished() { return this.done && !(this.rest > 0); }

    *run(list, env) { for (const s of list) { const r = yield* this.st1(s, env); if (r) return r; } }
    *st1(s, env) {
      if (++this.steps > 300000) bad("This loop never stops. Make its condition become false.", s.line);
      switch (s.k) {
        case "block": return yield* this.run(s.b, { v: new Map(), up: env });
        case "decl": this.type(s.T, s.line); for (const d of s.v) { if (this.find(env, d.n)) bad(`${d.n} already exists. Leave the type away to change it, or pick a new name.`, s.line); env.v.set(d.n, { T: s.T, v: d.e ? this.fit(yield* this.ev(d.e, env), s.T, s.line, d.n) : null }); } return;
        case "set": return yield* this.assign(s, env);
        case "ex": yield* this.ev(s.e, env, true); return;
        case "if": return yield* this.run((yield* this.cond(s.c, env)) ? s.a : s.b || [], { v: new Map(), up: env });
        case "while": while (yield* this.cond(s.c, env)) { if (++this.steps > 300000) bad("This loop never stops. Make its condition become false.", s.line); const r = yield* this.run(s.b, { v: new Map(), up: env }); if (r) { if (r.brk) break; return r; } if (this.op) yield 0.02; } return;
        case "for": { const e = { v: new Map(), up: env }; if (s.a) yield* this.st1(s.a, e); while (!s.c || (yield* this.cond(s.c, e))) { if (++this.steps > 300000) bad("This loop never stops.", s.line); const r = yield* this.run(s.b, { v: new Map(), up: e }); if (r) { if (r.brk) break; return r; } if (s.s) yield* this.st1(s.s, e); } return; }
        case "ret": return { ret: s.e ? yield* this.ev(s.e, env) : null, line: s.line };
        case "break": return { brk: true };
      }
    }
    *cond(c, env) { const v = yield* this.ev(c, env); if (v.T !== "boolean") bad(`A condition must be true or false, but this is ${v.T === "String" ? "text" : "a number"}. Compare it with something.`, c.line); return v.v; }
    type(t, line) { if (PRIM.includes(t) || NATIVE.includes(t) || this.prog.classes[t]) return; const n = near(t, [...PRIM, ...NATIVE, ...Object.keys(this.prog.classes)]); bad(n ? `Java has no type ${t}. Capital letters matter: write ${n}.` : `This course does not know the type ${t}.`, line); }
    fit(v, T, line, name) {
      if (!v) bad("This method gives nothing back, so there is nothing to store.", line);
      if (v.T === T || (v.T === "null" && !(T in DEF))) return v;
      if (T === "double" && num(v)) return V("double", v.v); if (T === "float" && v.T === "int") return V("float", v.v); if (T === "long" && v.T === "int") return V("long", v.v);
      if (T === "DcMotor" && v.T === "DcMotorEx") return v;
      const w = name ? `${name} is ${T === "int" ? "an int" : "a " + T}` : `This needs ${T === "int" ? "an int" : "a " + T}`;
      if (T === "int" && num(v)) bad(`${w}: whole numbers only. Use double, or write (int) in front.`, line);
      if (T === "float" && num(v)) bad(`${w}, and this number is a double. Use double.`, line);
      bad(`${w}, but this value is ${v.T === "String" ? "text (a String)" : v.T === "boolean" ? "true or false (a boolean)" : num(v) ? "a number" : v.T}.`, line);
    }
    find(env, n) { for (let e = env; e; e = e.up) { if (e.v.has(n)) return e.v.get(n); if (e.method) break; } return null; }
    self4(env) { for (let e = env; e; e = e.up) if (e.self) return e.self; return null; }
    lookup(n, env, line) {
      const a = this.find(env, n); if (a) return a; const s = this.self4(env); if (s && s.f && s.f[n]) return s.f[n]; if (!s && this.glob && this.glob.v.has(n)) return this.glob.v.get(n);
      const names = []; for (let e = env; e; e = e.up) names.push(...e.v.keys()); if (s) names.push(...Object.keys(s.f)); const k = near(n, names);
      bad(k ? `There is no ${n}, but there is ${k}. Capital letters matter.` : `Java does not know ${n}. Create it first, or check the spelling.`, line);
    }
    *assign(s, env) {
      let slot; if (s.to.k === "var") slot = this.lookup(s.to.n, env, s.line); else { const o = s.to.o.k === "var" && s.to.o.n === "this" ? this.self4(env) : yield* this.ev(s.to.o, env); if (!o || !o.f || !o.f[s.to.n]) bad(`There is no field ${s.to.n} to change here.`, s.line); slot = o.f[s.to.n]; }
      let v = yield* this.ev(s.e, env); if (s.o !== "=") { if (slot.v == null) bad("This variable has no value yet. Give it one first.", s.line); v = this.math(s.o[0], slot.v, v, s.line); if (slot.T === "int" && num(v)) v = V("int", Math.trunc(v.v)); }
      slot.v = this.fit(v, slot.T, s.line, s.to.n);
    }
    math(o, a, b, line) {
      if (!a || !b) bad("One side of this has no value.", line);
      if (o === "+" && (a.T === "String" || b.T === "String")) return V("String", show(a) + show(b));
      if (o === "==" || o === "!=") { if ((num(a) !== num(b)) || (!num(a) && a.T !== b.T && a.T !== "null" && b.T !== "null")) bad("These two cannot be compared: they are different types.", line); return V("boolean", (a.v === b.v) === (o === "==")); }
      if (!num(a) || !num(b)) bad(`${o} works on numbers, but this side is ${(num(a) ? b : a).T === "boolean" ? "true or false" : (num(a) ? b : a).T}.`, line);
      if (o === "<") return V("boolean", a.v < b.v); if (o === ">") return V("boolean", a.v > b.v); if (o === "<=") return V("boolean", a.v <= b.v); if (o === ">=") return V("boolean", a.v >= b.v);
      const T = a.T === "double" || b.T === "double" ? "double" : a.T === "float" || b.T === "float" ? "float" : "int";
      if (T === "int" && (o === "/" || o === "%") && b.v === 0) bad("You divided by zero.", line);
      const r = o === "+" ? a.v + b.v : o === "-" ? a.v - b.v : o === "*" ? a.v * b.v : o === "/" ? a.v / b.v : a.v % b.v; return V(T, T === "int" ? Math.trunc(r) : r);
    }
    path(n) { return n.k === "var" ? n.n : n.k === "dot" ? (this.path(n.o) ? this.path(n.o) + "." + n.n : null) : null; }
    *ev(n, env, stmt) {
      switch (n.k) {
        case "lit": return V(n.T, n.v);
        case "var": { if (n.n === "this") return this.self4(env); if (n.n === "gamepad1" || n.n === "gamepad2") { if (!this.op) bad(`${n.n} only exists inside an OpMode.`, n.line); return { T: "Gamepad", two: n.n === "gamepad2" }; } if ((n.n === "telemetry" || n.n === "hardwareMap") && this.op) return { T: n.n }; const s = this.lookup(n.n, env, n.line); if (s.v == null) { if (s.T in DEF && s.fld) return V(s.T, DEF[s.T]); if (s.fld) return V("null", null); bad(`${n.n} has no value yet. Give it one before you use it.`, n.line); } return s.v; }
        case "neg": { const v = yield* this.ev(n.e, env); if (!num(v)) bad("A minus needs a number.", n.line); return V(v.T, -v.v); }
        case "not": { const v = yield* this.ev(n.e, env); if (v.T !== "boolean") bad("! only works on true or false.", n.line); return V("boolean", !v.v); }
        case "cast": { const v = yield* this.ev(n.e, env); if (!num(v)) bad("Only numbers can be changed like this.", n.line); return V(n.T, n.T === "int" ? Math.trunc(v.v) : v.v); }
        case "tern": return yield* this.ev((yield* this.cond(n.c, env)) ? n.a : n.b, env);
        case "bin": { if (n.o === "&&" || n.o === "||") { const a = yield* this.cond(n.a, env); if (n.o === "&&" ? !a : a) return V("boolean", a); return V("boolean", yield* this.cond(n.b, env)); } const a = yield* this.ev(n.a, env); return this.math(n.o, a, yield* this.ev(n.b, env), n.line); }
        case "dot": return yield* this.dot(n, env);
        case "new": { const a = []; for (const x of n.a) a.push(yield* this.ev(x, env)); if (n.n === "ElapsedTime") return { T: "ElapsedTime", t0: this.t }; if (n.n === "IMU.Parameters" || n.n === "RevHubOrientationOnRobot") return { T: n.n }; const c = this.prog.classes[n.n]; if (!c) bad(`There is no class called ${n.n}.`, n.line); return yield* this.make(c, a, n.line); }
        case "call": return yield* this.call(n, env, stmt);
      }
    }
    *dot(n, env) {
      const p = this.path(n), root = p && p.split(".")[0];
      if (p && ROOTS.has(root) && !this.find(env, root)) {
        if (p === "Math.PI") return V("double", Math.PI); const k = p.split(".").slice(0, -1).join("."); if (ENUM[k]) { if (!ENUM[k].includes(n.n)) bad(`${k} has no ${n.n}. It has ${ENUM[k].join(", ")}.`, n.line); return V("enum", p.replace("DcMotorSimple.", "DcMotor.")); } bad(`Java does not know ${p}.`, n.line);
      }
      const o = yield* this.ev(n.o, env);
      if (o.T === "Gamepad") { const S = ["left_stick_x", "left_stick_y", "right_stick_x", "right_stick_y", "left_trigger", "right_trigger"], B = ["a", "b", "x", "y", "left_bumper", "right_bumper", "dpad_up", "dpad_down", "dpad_left", "dpad_right"]; this.reads[n.n] = 1; if (S.includes(n.n)) return V("float", o.two ? 0 : this.pad[n.n] || 0); if (B.includes(n.n)) return V("boolean", o.two ? false : !!this.pad[n.n]); bad(`The gamepad has no ${n.n}. Sticks are left_stick_y, left_stick_x and right_stick_x; buttons are a, b, x, y.`, n.line); }
      if (o.f) { if (!o.f[n.n]) bad(`${o.T} has no field called ${n.n}.`, n.line); const s = o.f[n.n]; return s.v == null ? (s.T in DEF ? V(s.T, DEF[s.T]) : V("null", null)) : s.v; }
      bad(o.T === "null" ? "This is null: nothing was stored in it yet." : `${o.T} has no ${n.n} here. Did you forget ( )?`, n.line);
    }
    *make(c, args, line) {
      const o = { T: c.n, c, f: {} }; for (const f of c.fields) { this.type(f.T, f.line); o.f[f.n] = { T: f.T, v: null, fld: 1 }; } const env = { v: new Map(), up: null, self: o, method: 1 };
      for (const f of c.fields) if (f.e) o.f[f.n].v = this.fit(yield* this.ev(f.e, env), f.T, f.line, f.n);
      if (c.ctor) yield* this.invoke({ n: c.n, T: "void", ...c.ctor }, args, o, line); else if (args.length) bad(`${c.n} has no constructor that takes values.`, line); return o;
    }
    *invoke(m, args, self, line) {
      if (args.length !== m.params.length) bad(`${m.n}() needs ${m.params.length} value${m.params.length === 1 ? "" : "s"}, but got ${args.length}.`, line);
      if ((this.depth = (this.depth || 0) + 1) > 60) bad(`${m.n}() calls itself again and again.`, line);
      const env = { v: new Map(), up: null, self, method: 1 }; m.params.forEach((q, i) => { this.type(q.T, m.line); env.v.set(q.n, { T: q.T, v: this.fit(args[i], q.T, line, q.n) }); });
      const r = yield* this.run(m.body, env); this.depth--; if (m.T === "void") { if (r && r.ret) bad(`${m.n}() is void, so it cannot give a value back.`, r.line); return null; }
      if (!r || !r.ret) bad(`${m.n}() must give back ${m.T === "int" ? "an int" : "a " + m.T}. A return is missing.`, m.line); return this.fit(r.ret, m.T, r.line);
    }
    *call(n, env) {
      const p = n.o && this.path(n.o); const A = []; for (const a of n.a) A.push(yield* this.ev(a, env));
      const L = n.line, nums = k => { if (A.length !== k) bad(`${n.n}() needs ${k} value${k === 1 ? "" : "s"}.`, L); A.forEach(a => { if (!a || !num(a)) bad(`${n.n}() needs a number.`, L); }); return A.map(a => a.v); };
      if (p === "System.out") { if (n.n !== "println" && n.n !== "print") bad("Use System.out.println( ).", L); this.print((A.length ? show(A[0]) : "") + (n.n === "println" ? "\n" : "")); return null; }
      if (p === "Math") { const F = { abs: 1, max: 2, min: 2, sqrt: 1, sin: 1, cos: 1, atan2: 2, hypot: 2, signum: 1, toRadians: 1, toDegrees: 1, round: 1, pow: 2 }; if (!F[n.n]) bad(`Math has no ${n.n} in this course.`, L); const v = nums(F[n.n]); if (n.n === "toRadians") return V("double", v[0] * Math.PI / 180); if (n.n === "toDegrees") return V("double", v[0] * 180 / Math.PI); if (n.n === "round") return V("long", Math.round(v[0])); const r = n.n === "signum" ? Math.sign(v[0]) : Math[n.n](...v); return V(["abs", "max", "min"].includes(n.n) ? (A.some(a => a.T === "double") ? "double" : A.some(a => a.T === "float") ? "float" : "int") : "double", r); }
      if (p === "Range") { if (n.n !== "clip") bad("Range has clip(number, min, max).", L); const v = nums(3); return V("double", Math.max(v[1], Math.min(v[2], v[0]))); }
      if (!n.o || p === "this") {
        const s = this.self4(env), m = s ? s.c.methods[n.n] : this.prog.methods[n.n]; if (m) return yield* this.invoke(m, A, s, L);
        if (s && s.c.ext) { switch (n.n) {
          case "waitForStart": this.ready = true; yield 0.6; this.started = true; return null;
          case "opModeIsActive": yield 0; if (!this.started) return V("boolean", false); return V("boolean", !this.stopped);
          case "opModeInInit": return V("boolean", !this.started); case "isStopRequested": return V("boolean", this.stopped); case "idle": yield 0.005; return null;
          case "sleep": { if (A.length !== 1 || A[0].T !== "int" && A[0].T !== "long") bad("sleep() needs a whole number of milliseconds, like sleep(1000).", L); if (!this.stopped) yield Math.max(0, A[0].v) / 1000; return null; } } }
        const all = [...Object.keys(s ? s.c.methods : this.prog.methods), "waitForStart", "opModeIsActive", "sleep"], k = near(n.n, all); bad(k ? `There is no ${n.n}(), but there is ${k}(). Capital letters matter.` : `There is no method called ${n.n}() here.`, L);
      }
      const o = yield* this.ev(n.o, env); if (!o || o.T === "null") bad("This is null: nothing was stored in it yet. Did you forget hardwareMap.get( )?", L);
      if (o.c) { const m = o.c.methods[n.n]; if (!m) { const k = near(n.n, Object.keys(o.c.methods)); bad(`${o.T} has no method ${n.n}().${k ? ` Did you mean ${k}()?` : ""}`, L); } return yield* this.invoke(m, A, o, L); }
      return this.native(o, n.n, A, L, nums);
    }
    native(o, f, A, L, nums) {
      const w = this.w, no = list => bad(`${o.T} has no method ${f}(). In this course it has ${list}.`, L), en = (a, k) => { if (!a || a.T !== "enum" || !a.v.startsWith(k + ".")) bad(`${f}() needs a value like ${k}.${ENUM[k][ENUM[k].length > 2 ? 2 : 1]}.`, L); return a.v.split(".").pop(); };
      switch (o.T) {
        case "hardwareMap": {
          if (f !== "get") bad("Use hardwareMap.get(DcMotor.class, \"name\").", L); if (A.length !== 2 || A[0].T !== "Class" || A[1].T !== "String") bad("Write it like this: hardwareMap.get(DcMotor.class, \"leftDrive\")", L);
          const [T, name] = [A[0].v, A[1].v], has = T === "DcMotor" || T === "DcMotorEx" ? w.motors : T === "Servo" ? w.servos : T === "IMU" ? (w.imuName ? { imu: 1 } : {}) : bad(`This course does not know ${T}.`, L);
          if (!has[name]) bad(`Unable to find a hardware device with name "${name}" and type ${T}. This robot’s configuration has: ${Object.keys(has).map(x => `"${x}"`).join(", ") || "none of that type"}.`, L); return { T, name };
        }
        case "telemetry": if (f === "addData") { if (A.length < 2 || A[0].T !== "String") bad("Write it like this: telemetry.addData(\"Name\", value)", L); this.telBuf.push([A[0].v, show(A[1])]); return null; } if (f === "addLine") { this.telBuf.push(["", A[0] ? show(A[0]) : ""]); return null; } if (f === "update") { this.tel = this.telBuf; this.telBuf = []; this.tel.forEach(([k, v]) => { (this.telSeen[k] = this.telSeen[k] || new Set()).add(v); }); this.updates = (this.updates || 0) + 1; return V("boolean", true); } return no("addData, addLine and update");
        case "DcMotor": case "DcMotorEx": { const m = w.motors[o.name]; switch (f) {
          case "setPower": { const [v] = nums(1); m.p = Math.max(-1, Math.min(1, v)); m.used = true; m.max = Math.max(m.max || 0, Math.abs(m.p)); if (!this.started) this.early = true; return null; } case "getPower": return V("double", m.p);
          case "setDirection": m.rev = en(A[0], "DcMotor.Direction") === "REVERSE"; return null; case "setMode": { const k = en(A[0], "DcMotor.RunMode"); if (k === "RUN_TO_POSITION" && !m.hasT) bad("Set a target first with setTargetPosition( ), then switch to RUN_TO_POSITION.", L); m.mode = k; if (k === "STOP_AND_RESET_ENCODER") { m.ticks = 0; m.v = 0; } return null; }
          case "setTargetPosition": if (A.length !== 1 || A[0].T !== "int") bad("setTargetPosition() needs an int. Write (int) in front of the calculation.", L); m.target = A[0].v; m.hasT = true; return null; case "getCurrentPosition": return V("int", Math.round(m.ticks)); case "isBusy": return V("boolean", m.mode === "RUN_TO_POSITION" && Math.abs(m.target - m.ticks) > 10); case "setZeroPowerBehavior": m.stop = en(A[0], "DcMotor.ZeroPowerBehavior"); return null; }
          return no("setPower, setDirection, setMode, setTargetPosition, getCurrentPosition, isBusy and setZeroPowerBehavior"); }
        case "Servo": { const s = w.servos[o.name]; if (f === "setPosition") { const [v] = nums(1); s.pos = Math.max(0, Math.min(1, v)); s.set = true; if (s.hist[s.hist.length - 1] !== s.pos) s.hist.push(s.pos); return null; } if (f === "getPosition") return V("double", s.pos); return no("setPosition and getPosition"); }
        case "IMU": if (f === "initialize") { if (!A[0] || A[0].T !== "IMU.Parameters") bad("initialize() needs new IMU.Parameters( ).", L); w.imu = true; return V("boolean", true); } if (f === "resetYaw") { w.zero = w.h; return null; } if (f === "getRobotYawPitchRollAngles") { if (!w.imu) bad("Call imu.initialize( ) first, so the hub knows how it is mounted.", L); return { T: "YawPitchRollAngles", y: w.yaw }; } return no("initialize, resetYaw and getRobotYawPitchRollAngles");
        case "YawPitchRollAngles": if (f === "getYaw") { const u = en(A[0], "AngleUnit"); return V("double", u === "DEGREES" ? o.y : o.y * Math.PI / 180); } return no("getYaw");
        case "ElapsedTime": if (f === "seconds") return V("double", this.t - o.t0); if (f === "milliseconds") return V("double", (this.t - o.t0) * 1000); if (f === "reset") { o.t0 = this.t; return null; } return no("seconds, milliseconds and reset");
        case "String": if (f === "equals") return V("boolean", !!A[0] && A[0].v === o.v); if (f === "length") return V("int", o.v.length); return no("equals and length");
      }
      bad(`${o.T} has no method ${f}() here.`, L);
    }
  }
  // what println and print wrote, as the lines you would see on screen
  Runner.prototype.print = function (t) { const a = t.split(/\r\n|\n|\r/); if (this.open) this.out[this.out.length - 1] += a.shift(); this.out.push(...a); this.open = true; if (this.out[this.out.length - 1] === "") { this.out.pop(); this.open = false; } };
  // runs to the end at once (tests, and lessons without a robot)
  Runner.prototype.all = function () { let n = 0; while (!this.finished && n++ < 9000) this.tick(0.01); return this; };
  window.MiniJava = { Runner, Oops, World, TPI, strip: s => s.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "") };
})();
