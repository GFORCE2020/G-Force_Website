// field.js — top-down BIOBUZZ field, auto drawing and auto playback.
// Field parts and positions come from the G-Force simulator's BIOBUZZ field, which was measured off the
// 2026–27 BIOBUZZ Competition Manual figures (9-2, 10-2). They are approximate.
// Coordinates are Pedro Pathing inches: (0, 0) bottom-left, x to the right, y away from the audience.
import { parsePedro, toSim, headingToSim } from './pedro-import.js';
import { stepsFromCode, runSteps } from './runner.js';

const F = 144, ROBOT = 18;
const C = { tile: '#1c1c1a', tile2: '#222220', line: '#2f2f2c', wall: '#585852', red: '#ff3b4e', blue: '#3b8cff', lime: '#d4ff1a', pollen: '#ffd21f', ink: '#f4f4ee', mut: '#9a9a92' };

// sim (x right, z toward audience, centre origin) -> Pedro
const P = (x, z) => [x + 72, 72 - z];
const ZONES = [
  { c: C.red, a: 0.22, r: [P(-72, -24), P(-61, -47)], t: 'LOADING' },
  { c: C.blue, a: 0.22, r: [P(61, 47), P(72, 24)], t: 'LOADING' },
  { c: C.red, a: 0.55, r: [P(-72, 70), P(-49, 72)], t: '' },
  { c: C.blue, a: 0.55, r: [P(49, -72), P(72, -70)], t: '' },
];
const FLOWERS = [P(-24, -68.5), P(68.5, -24), P(24, 68.5), P(-68.5, 24)];

export function drawField(ctx, s, opts = {}) {
  const px = (x, y) => [x * s, (F - y) * s];
  ctx.save();
  ctx.fillStyle = '#0b0b0b'; ctx.fillRect(0, 0, F * s, F * s);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
    ctx.fillStyle = (i + j) % 2 ? C.tile : C.tile2;
    ctx.fillRect(i * 24 * s, j * 24 * s, 24 * s, 24 * s);
  }
  ctx.strokeStyle = C.line; ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(i * 24 * s, 0); ctx.lineTo(i * 24 * s, F * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * 24 * s); ctx.lineTo(F * s, i * 24 * s); ctx.stroke();
  }
  // alliance sides (red on the left from the audience)
  ctx.fillStyle = C.red; ctx.fillRect(0, 0, 3 * s / 2, F * s);
  ctx.fillStyle = C.blue; ctx.fillRect(F * s - 3 * s / 2, 0, 3 * s / 2, F * s);
  for (const z of ZONES) {
    const [a, b] = z.r, [x1, y1] = px(Math.min(a[0], b[0]), Math.max(a[1], b[1])), w = Math.abs(a[0] - b[0]) * s, h = Math.abs(a[1] - b[1]) * s;
    ctx.globalAlpha = z.a; ctx.fillStyle = z.c; ctx.fillRect(x1, y1, w, h);
    ctx.globalAlpha = 1; ctx.strokeStyle = z.c; ctx.lineWidth = 1.5; ctx.strokeRect(x1, y1, w, h);
  }
  // HIVE frame and the two HIVES (each with two CELLS)
  const [fx, fy] = px(72 - 24.73, 72 + 19.48);
  ctx.setLineDash([4, 4]); ctx.strokeStyle = '#8a9099'; ctx.lineWidth = 1.5;
  ctx.strokeRect(fx, fy, 49.46 * s, 38.95 * s); ctx.setLineDash([]);
  for (const [cx, col] of [[72 - 12.5, C.red], [72 + 12.5, C.blue]]) {
    for (const cz of [-9.4, 9.4]) {
      const [x, y] = px(cx - 10, 72 - cz + 6);
      ctx.globalAlpha = 0.85; ctx.fillStyle = col; ctx.fillRect(x, y, 20 * s, 12 * s); ctx.globalAlpha = 1;
      ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.strokeRect(x, y, 20 * s, 12 * s);
    }
  }
  ctx.strokeStyle = C.lime; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(...px(72 - 24.73, 72)); ctx.lineTo(...px(72 + 24.73, 72)); ctx.stroke();
  // FLOWERS
  for (const [x, y] of FLOWERS) {
    const [a, b] = px(x, y);
    ctx.fillStyle = C.pollen; ctx.beginPath(); ctx.arc(a, b, 4.5 * s, 0, 7); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(a, b, 2 * s, 0, 7); ctx.fill();
  }
  // game pieces at the start of a match, as in the simulator: 4 POLLEN in each FLOWER (drawn above) and
  // in each GARDEN, 3 NECTAR in each upward CELL (the other NECTAR start off the field, with the human players)
  if (opts.pieces !== false) {
    const dot = (x, y, r, col) => { const [a, b] = px(x, y); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(a, b, r * s, 0, 7); ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = Math.max(0.6, 0.3 * s); ctx.stroke(); };
    for (let k = 0; k < 4; k++) { dot(...P(-72 + 1.6 + k * 2.9, 72 - 1.6), 1.4, C.pollen); dot(...P(72 - 1.6 - k * 2.9, -72 + 1.6), 1.4, C.pollen); }
    for (const [cx, cy, col] of [[72 - 12.5, 72 - 9.4, C.red], [72 + 12.5, 72 + 9.4, C.blue]]) for (let k = -1; k <= 1; k++) dot(cx + k * 4.4, cy, 1.8, col === C.red ? '#ff6b78' : '#6aa9ff');
  }
  if (opts.labels !== false && s > 2.2) {
    ctx.fillStyle = C.mut; ctx.font = `700 ${Math.max(9, 3.4 * s)}px "Space Grotesk",sans-serif`; ctx.textAlign = 'center';
    ctx.fillText('HIVE', ...px(72, 72 + 23));
    ctx.fillText('AUDIENCE', ...px(72, 3));
    ctx.fillText('FLOWER', ...px(FLOWERS[0][0], FLOWERS[0][1] - 9));
  }
  ctx.restore();
}

// one auto to play: [{ x, y, ang (canvas radians, direction the robot faces), t (s), act, name }]
// with .path (the planned line), .hits and .blocked. The robot is run by the simulator's rules (runner.js).
export function stepsFromPoints(pts) {
  const S = []; let d = 0;
  const q = pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.01);
  for (let i = 1; i < q.length; i++) {
    const [ax, ay] = q[i - 1], [bx, by] = q[i], len = Math.hypot(bx - ax, by - ay), h = headingToSim(Math.atan2(by - ay, bx - ax)), n = Math.max(2, Math.ceil(len));
    for (let k = i > 1 ? 1 : 0; k <= n; k++) S.push({ ...toSim(ax + (bx - ax) * k / n, ay + (by - ay) * k / n), h, d: d + len * k / n });
    d += len;
  }
  return S.length ? { steps: [{ act: 'drive', name: '', samples: S }], start: { x: S[0].x, z: S[0].z, h: S[0].h } } : { steps: [], start: null };
}

export function readCode(code, rrRot = 0) {
  const r = parsePedro(code, { rrRot });
  return { r, chains: r.chains.filter(c => c.used && !c.error), plan: stepsFromCode(r) };
}

function toTimeline(plan, speed) {
  const run = runSteps(plan, speed); if (!run) return [];
  const tl = run.log.map(p => { const [x, y] = P(p.x, p.z); return { x, y, ang: Math.atan2(-Math.cos(p.h), -Math.sin(p.h)), t: p.t, act: p.act, name: p.name }; });
  tl.path = plan.steps.flatMap(s => (s.samples || []).map(p => P(p.x, p.z)));
  tl.hits = run.hits; tl.blocked = run.blocked;
  return tl;
}

function at(tl, t) {
  if (!tl.length) return null;
  if (t <= 0) return tl[0];
  for (let i = 1; i < tl.length; i++) {
    if (tl[i].t >= t) {
      const a = tl[i - 1], b = tl[i], k = b.t > a.t ? (t - a.t) / (b.t - a.t) : 1;
      let da = b.ang - a.ang; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, ang: a.ang + da * k, act: a.act, name: a.name };
    }
  }
  return tl[tl.length - 1];
}

// the timeline of one saved auto ({ kind: 'draw', pts } or { kind: 'code', code, rrRot })
export function timelineOf(auto, speed) {
  if (!auto) return { tl: [], parsed: null };
  if (auto.kind === 'code') {
    if (!auto.code) return { tl: [], parsed: null };
    try { const parsed = readCode(auto.code, auto.rrRot || 0); return { tl: toTimeline(parsed.plan, speed), parsed }; } catch (e) { return { tl: [], parsed: null }; }
  }
  const pts = auto.pts || [];
  if (pts.length === 1) return { tl: [{ x: pts[0][0], y: pts[0][1], ang: 0, t: 0 }], parsed: null };
  return { tl: toTimeline(stepsFromPoints(pts), speed), parsed: null };
}
// the same auto run by the other alliance (BIOBUZZ is laid out point-symmetric about the field centre)
export const flipTl = tl => { const o = tl.map(p => ({ ...p, x: F - p.x, y: F - p.y, ang: p.ang + Math.PI })); o.path = (tl.path || []).map(([x, y]) => [F - x, F - y]); o.hits = tl.hits; o.blocked = tl.blocked; return o; };
// what to tell the scout about one run: hits, blocked paths, longer than AUTO
export function runNotes(tl) {
  if (!tl || tl.length < 2) return [];
  const out = (tl.hits || []).filter(h => h.t > 0.3).slice(0, 3).map(h => `Touches the ${h.what} at ${h.t.toFixed(1)} s${h.name ? ` (${h.name})` : ''}.`), d = tl[tl.length - 1].t;
  for (const b of new Set(tl.blocked || [])) out.push(`${b || 'The path'} is blocked before its end point.`);
  if (d > 30) out.push(`Takes ${d.toFixed(1)} s, longer than the 30 s auto.`);
  return out;
}

// two autos run at the same time: how close do the robots get, and do their paths cross?
export function compare(A, B) {
  const T = Math.max(A.length ? A[A.length - 1].t : 0, B.length ? B[B.length - 1].t : 0);
  if (!A.length || !B.length) return null;
  let minD = 1e9, minT = 0, hitT = null, closeT = null;
  const pa = [], pb = [];
  for (let t = 0; t <= T + 1e-6; t += 0.05) {
    const a = at(A, t), b = at(B, t), d = Math.hypot(a.x - b.x, a.y - b.y);
    pa.push(a); pb.push(b);
    if (d < minD) { minD = d; minT = t; }
    if (d < ROBOT && hitT == null) hitT = t;
    if (d < ROBOT * 1.42 && closeT == null) closeT = t;
  }
  let pathMin = 1e9;
  for (const a of pa) for (const b of pb) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (d < pathMin) pathMin = d; }
  return { T, minD, minT, hitT, closeT, pathMin };
}

const COLS = { red: C.red, blue: C.blue };
// a field canvas that shows one or more autos, lets you draw the first one, and plays them together
export function fieldView(canvas, opts = {}) {
  const ctx = canvas.getContext('2d');
  let s = 4, items = [], play = null, drag = -1;
  const me = { speed: 40, onChange: null, onTime: null, editable: !!opts.editable };
  const first = () => items[0] && items[0].auto;

  function size() {
    const w = canvas.clientWidth || 300, dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(w * dpr);
    s = (w * dpr) / F; draw();
  }
  const toPx = (x, y) => [x * s, (F - y) * s];
  const colOf = it => it.col || COLS[it.flip ? (it.auto.alliance === 'blue' ? 'red' : 'blue') : it.auto.alliance] || C.lime;

  function draw(t) {
    drawField(ctx, s);
    items.forEach((it, k) => {
      const col = colOf(it), tl = it.tl;
      if (tl.length > 1) {
        ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, s * 0.9); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        if (it.dash) ctx.setLineDash([s * 3, s * 2]);
        ctx.beginPath(); (tl.path || tl.map(p => [p.x, p.y])).forEach((p, i) => { const [a, b] = toPx(p[0], p[1]); i ? ctx.lineTo(a, b) : ctx.moveTo(a, b); }); ctx.stroke();
        ctx.setLineDash([]);
      }
      if (k === 0 && me.editable && it.auto.kind === 'draw') {
        (it.auto.pts || []).forEach((p, i) => {
          const [a, b] = toPx(p[0], p[1]);
          ctx.fillStyle = i === 0 ? C.lime : '#0b0b0b'; ctx.strokeStyle = col; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(a, b, Math.max(6, s * 1.8), 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = i === 0 ? '#000' : C.ink; ctx.font = `700 ${Math.max(10, s * 2.2)}px "Space Grotesk",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(i === 0 ? 'S' : String(i), a, b + 0.5);
        });
      }
      const r = t == null ? tl[0] : at(tl, t);
      if (r) robot(r, col, it.label);
    });
  }
  function robot(r, col, label) {
    const [a, b] = toPx(r.x, r.y), w = ROBOT * s;
    ctx.save(); ctx.translate(a, b); ctx.rotate(r.ang);
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(-w / 2, -w / 2, w, w);
    if (r.act === 'shoot' || r.act === 'intake') { ctx.fillStyle = r.act === 'shoot' ? 'rgba(212,255,26,.45)' : 'rgba(255,210,31,.35)'; ctx.fillRect(-w / 2, -w / 2, w, w); }
    ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, s * 0.7); ctx.strokeRect(-w / 2, -w / 2, w, w);
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2 - w * 0.3, -w * 0.22); ctx.lineTo(w / 2 - w * 0.3, w * 0.22); ctx.fill();
    ctx.restore();
    if (label) { ctx.fillStyle = C.ink; ctx.font = `700 ${Math.max(10, s * 2.6)}px "Space Grotesk",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, a, b - w * 0.2); }
  }
  function rebuild() {
    for (const it of items) {
      const r = timelineOf(it.auto, me.speed);
      it.parsed = r.parsed; it.tl = it.flip ? flipTl(r.tl) : r.tl;
    }
  }

  // list: [{ auto, flip, col, label, dash }]
  me.setMany = list => { stop(); items = (list || []).filter(x => x && x.auto).map(x => ({ ...x, tl: [] })); rebuild(); draw(); };
  me.set = a => me.setMany(a ? [{ auto: a }] : []);
  me.refresh = () => { rebuild(); draw(); };
  me.parsed = () => items[0] ? items[0].parsed : null;
  me.timelines = () => items.map(it => it.tl);
  me.duration = () => Math.max(0, ...items.map(it => it.tl.length ? it.tl[it.tl.length - 1].t : 0));
  me.notes = () => runNotes(items[0] && items[0].tl);
  // what the first robot is doing at a moment, e.g. "toHive: shooting"
  me.doing = t => { const r = items[0] && at(items[0].tl, t); if (!r || !r.act) return ''; const w = { drive: 'driving', intake: 'intake on', shoot: 'shooting', wait: 'waiting' }[r.act]; return r.name ? `${r.name}: ${w}` : w; };
  me.showAt = t => { stop(); draw(t); };
  function stop() { if (play) cancelAnimationFrame(play.raf); play = null; me.onTime && me.onTime(null); }
  me.stop = () => { stop(); draw(); };
  me.playing = () => !!play;
  me.play = () => {
    stop(); rebuild();
    if (!items.some(it => it.tl.length > 1)) return false;
    const t0 = performance.now(), dur = me.duration();
    const step = now => {
      const t = (now - t0) / 1000;
      draw(t); me.onTime && me.onTime(Math.min(t, dur), dur);
      if (t < dur + 0.6) play.raf = requestAnimationFrame(step); else { play = null; me.onTime && me.onTime(null); }
    };
    play = { raf: requestAnimationFrame(step) };
    return true;
  };

  // drawing: tap empty field = add a point, drag a point = move it, tap a point twice quickly = delete it
  function evPt(e) {
    const r = canvas.getBoundingClientRect(), k = F / r.width;
    const x = Math.max(0, Math.min(F, (e.clientX - r.left) * k)), y = Math.max(0, Math.min(F, F - (e.clientY - r.top) * k));
    return [Math.round(x * 2) / 2, Math.round(y * 2) / 2];
  }
  let lastTap = { i: -1, at: 0 }, moved = false;
  canvas.addEventListener('pointerdown', e => {
    const auto = first();
    if (!me.editable || !auto || auto.kind !== 'draw' || play) return;
    const [x, y] = evPt(e), pts = auto.pts || (auto.pts = []);
    const i = pts.findIndex(p => Math.hypot(p[0] - x, p[1] - y) < 5);
    moved = false;
    if (i >= 0) { drag = i; canvas.setPointerCapture(e.pointerId); }
    else { pts.push([x, y]); rebuild(); draw(); me.onChange && me.onChange(); }
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', e => {
    if (drag < 0) return;
    first().pts[drag] = evPt(e); moved = true; rebuild(); draw();
  });
  canvas.addEventListener('pointerup', () => {
    if (drag < 0) return;
    const now = Date.now();
    if (!moved && lastTap.i === drag && now - lastTap.at < 400) { first().pts.splice(drag, 1); rebuild(); draw(); lastTap = { i: -1, at: 0 }; }
    else lastTap = { i: drag, at: now };
    drag = -1; me.onChange && me.onChange();
  });

  new ResizeObserver(size).observe(canvas);
  size();
  return me;
}
