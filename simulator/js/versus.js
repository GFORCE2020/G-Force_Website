// versus.js — BIOBUZZ matches with two alliances that both score: Quick match against AI robots, online rooms,
// career and tournament matches, and replays. app.js runs the clock and the player's robot; this file adds the rest.
import { Robot } from './robot.js';
import { COLORS } from './scene.js';
import { PRESETS, sameBody, normalizeRobot, activeRobot } from './robot-config.js';
import { Brain, LEVELS } from './ai.js';
import { Snapper, Viewer } from './live.js';
import { joinRoom, joinQueue, newCode, okCode } from './net.js';
import { player, setPlayer, LIMITS, AI_NAMES } from './global.js';
import { downloadJSON, pickJSON } from './robot-config.js';
import { store, addBoardEntry } from './storage.js';
import { el, esc, modal, toast } from './ui.js';
import { openRobotSelect } from './robot-select.js';
import { teamNames } from './names.js';
import { matchDone, bump } from './awards.js';

const SIDES = ['red', 'blue', 'red', 'blue'];           // robot 0 and 2 are red, 1 and 3 are blue
const other = a => a === 'red' ? 'blue' : 'red';
const cl = (v, lo, hi) => Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0;
// everybody online drives a robot inside the leaderboard limits
const fair = c => { const r = normalizeRobot(c); r.maxSpeed = Math.min(r.maxSpeed, LIMITS.speed); r.accel = Math.min(r.accel, LIMITS.accel); r.turnSpeed = Math.min(r.turnSpeed, 300); for (const k of ['width', 'length']) r[k] = Math.max(LIMITS.min, Math.min(LIMITS.max, r[k])); r.attachment.on = false; delete r.cad; r.name = r.name.replace(/[^\w .()-]/g, ''); return r; };

/* the score sheet, laid out like our Scorer: both alliances side by side */
export function sheet({ red, blue, rp, names }) {
  const sum = (L, per, re) => L.filter(e => (e.period === 'AUTO') === (per === 'AUTO') && re.test(e.label)).reduce((a, e) => a + e.pts, 0), all = L => L.reduce((a, e) => a + e.pts, 0);
  const rows = [['Auto', 'LEAVE', 'AUTO', /^LEAVE/], ['', 'PARK', 'AUTO', /^PARK/], ['', 'HIVE TIPS', 'AUTO', /TIP/], ['TeleOp', 'HIVE TIPS', 'T', /TIP/], ['', 'Left in the upward CELL', 'T', /CELL/], ['', 'FLOWERS', 'T', /^FLOWER/], ['', 'GARDEN', 'T', /^GARDEN/], ['', 'PARK', 'T', /^PARK/]];
  const R = all(red), B = all(blue);
  return `<div class="vs-score"><div class="r ${R > B ? 'win' : ''}"><small>${esc(names[0])}</small><b>${R}</b></div><span>${R === B ? 'Tie' : R > B ? 'Red wins' : 'Blue wins'}</span><div class="b ${B > R ? 'win' : ''}"><small>${esc(names[1])}</small><b>${B}</b></div></div>
    <table class="vs-table"><tbody>${rows.map(([g, l, p, re]) => `${g ? `<tr class="g"><th colspan="3">${g}</th></tr>` : ''}<tr><td class="r">${sum(red, p, re)}</td><td>${l}</td><td class="b">${sum(blue, p, re)}</td></tr>`).join('')}
    ${rp ? `<tr class="g"><th colspan="3">Ranking points</th></tr>${rp.map(x => `<tr><td class="r">${x[1]}</td><td>${x[0]}</td><td class="b">${x[2]}</td></tr>`).join('')}` : ''}</tbody></table>`;
}

export function createVersus(d) {
  const { scene, robot, pieces, match, world, rules, season, state, bots, app, panel, startPoses } = d;
  let kind = 'versus', slots = [], view = null, snap = null, rec = null, recT = 0, room = null, net = null, netT = 0, over = false, rep = null, saved = null, lent = false;
  const cfg = { fmt: '2v2', level: 'normal', ghost: true, ...store.get('versus', {}) }, names = teamNames(4); // made-up names for the AI robots
  let ghost = null; // your best match in this format, driven again by a see-through robot
  const keep = () => store.set('versus', { ...store.get('versus', {}), fmt: cfg.fmt, level: cfg.level, side: state.alliance });
  const real = { intake: rules.intake, score: rules.score };
  const guest = () => !!net && !net.host;
  const robots = () => slots.map(s => s.robot);
  const sideName = (a) => slots.filter(s => s.side === a).map(s => s.name).join(' + ') || a;

  /* ---------- robots ---------- */
  const giveBack = () => { if (lent) { lent = false; robot.applyConfig(activeRobot()); } };
  function clear() { dropGhost(); bots.clear(); view = null; snap = null; robot.net = null; robot.perk = null; robot.side = undefined; rules.intake = real.intake; rules.score = real.score; slots = []; }
  // list: [{ name, cfg, level | pid, me }] in slot order
  function field(list) {
    clear();
    const count = { red: 0, blue: 0 };
    slots = list.map((s, i) => {
      const side = SIDES[i], at = startPoses.filter(p => p.alliance === side), pose = at[count[side]++ % at.length];
      let r = robot; if (s.me && s.cfg) { robot.applyConfig(s.cfg); lent = true; }
      if (!s.me) { r = new Robot(scene, { logoUrl: null, shooter: true, config: s.cfg, label: String(s.name || '').trim().split(' ').pop() }); r.setAlliance(COLORS[side]); }
      r.side = side; r.held.splice(0).forEach(p => p.mesh.removeFromParent()); r.setPose(pose.x, pose.z, pose.h);
      const o = { ...s, i, side, robot: r, name: String(s.name || 'Robot').slice(0, 24) };
      if (!s.me) { const b = { r, side, remote: !s.level, goal: null }; r.frozen = true; if (s.level) o.brain = b.brain = r.brain = new Brain({ robot: r, side, level: s.level, rules, pieces, world, match, bots: robots, slot: i > 1 ? 1 : 0, timing: season.timing }); bots.list.push(b); }
      return o;
    });
    match.side = state.alliance;
    if (!guest() && kind !== 'replay') robots().forEach(r => { r.brain && r.brain.reset(); rules.preload(r, true); });
  }
  const looks = ['p-dart', 'p-swivel', 'p-twin', 'p-reach'].map(id => sameBody(PRESETS.find(p => p.id === id)));
  // Hard and Expert robots get a turret; Expert ones also drive at the leaderboard's limits, like the best robots people build here
  const ai = (i, level, name) => ({ name: name || names[i % 4], cfg: level === 'expert' ? { ...looks[i % looks.length], maxSpeed: LIMITS.speed, accel: LIMITS.accel, turnSpeed: 300, turret: true } : { ...looks[i % looks.length], turret: level === 'hard' || looks[i % looks.length].turret }, level });

  /* ---------- quick, career and tournament matches ---------- */
  function quickList() {
    const n = (saved ? saved.fmt : cfg.fmt) === '1v1' ? 2 : 4, lvl = saved ? saved.level : cfg.level, mine = state.alliance === 'red' ? 0 : 1, nm = saved || {};
    let foe = 0;
    return Array.from({ length: n }, (_, i) => i === mine ? { me: true, name: nm.me || '19013', cfg: nm.cfg ? normalizeRobot(nm.cfg) : null } : SIDES[i] === state.alliance ? ai(i, nm.mateLevel || lvl, nm.mate) : ai(i, lvl, (nm.foes || [])[foe++]));
  }
  /* ---------- the ghost: 10 places a second of your best match, saved in this browser ---------- */
  const ghostKey = () => `ghost:${cfg.fmt}:${state.alliance}`, myself = () => slots.findIndex(s => s.me);
  function dropGhost() { if (ghost) { ghost.r.dispose(); ghost = null; } }
  function callGhost() {
    dropGhost(); const g = kind === 'versus' && !saved && cfg.ghost ? store.get(ghostKey(), null) : null; if (!g || !Array.isArray(g.t) || g.t.length < 30) return;
    const r = new Robot(scene, { logoUrl: null, shooter: true, config: { ...robot.config, cad: undefined }, label: '19013' }), m = new Map(); r.setAlliance(0xd4ff1a);
    r.group.traverse(o => { o.castShadow = false; if (o.material) { const l = [].concat(o.material).map(x => { if (!m.has(x)) { const c = x.clone(); c.transparent = true; c.opacity = Math.min(c.opacity, 0.2); c.depthWrite = false; m.set(x, c); } return m.get(x); }); o.material = Array.isArray(o.material) ? l : l[0]; } });
    ghost = { r, t: g.t, best: g.best }; moveGhost(0);
  }
  function moveGhost(dt) {
    const g = ghost, i = Math.min(g.t.length / 3 - 1, rec ? rec.snaps.length : 0) * 3, k = dt ? 1 - Math.exp(-dt * 12) : 1, r = g.r;
    r.x += (g.t[i] / 10 - r.x) * k; r.z += (g.t[i + 1] / 10 - r.z) * k; const h = g.t[i + 2] / 1000; r.h += Math.atan2(Math.sin(h - r.h), Math.cos(h - r.h)) * k; r.syncMesh(dt);
    r.group.visible = match.period !== 'END' && Math.hypot(r.x - robot.x, r.z - robot.z) > 9; // not on top of you
  }
  // called by app.js when the field is staged, and again when the match starts
  function stage() {
    over = false;
    if (kind === 'replay') return;
    if (net || kind === 'online') { if (net && net.play) field(net.play); else clear(); return; }
    field(quickList()); if (saved && saved.perk) robot.perk = saved.perk;
  }
  function begin() { match.side = state.alliance; snap = new Snapper(); rec = { app: 'gforce-sim-replay', v: 1, slots: slots.map(s => ({ name: s.name, cfg: s.robot.config })), snaps: [] }; recT = 0; callGhost(); if (guest()) guestStart(); }

  /* ---------- every step ---------- */
  function tick(dt) {
    if (kind === 'replay') return repTick(dt);
    if (guest()) { if (view) { view.tick(dt); robot.frozen = !['AUTO', 'TELEOP'].includes(match.period); guestSend(dt); } return; }
    if (net && net.host) hostRobots(dt);
    if (ghost) moveGhost(dt);
    if (!snap || match.period === 'READY') return;
    if ((recT -= dt) > 0) return; recT = 0.1;
    if (over && over !== true && performance.now() > over) return;
    const s = snap.take({ robots: robots(), pieces, rules, match, side: state.alliance });
    if (rec && rec.snaps.length < 2400) rec.snaps.push(s);
    if (net && net.host) room.send({ s });
  }

  /* ---------- results ---------- */
  const board = () => kind === 'versus' && !saved && season.id === 'biobuzz' ? `ai${cfg.fmt[0]}-${cfg.level}` : null; // its leaderboard
  function rpRows() {
    const r = rules.rankingPoints('red'), b = rules.rankingPoints('blue'), R = side('red'), B = side('blue'), w = (x, y) => x > y ? 3 : x === y ? 1 : 0;
    const rows = [['Win (tie 1)', w(R, B), w(B, R)], ...r.map((x, i) => [x.name.replace(' RP', ''), x.got ? 1 : 0, b[i].got ? 1 : 0])];
    rows.push(['Total', rows.reduce((a, x) => a + x[1], 0), rows.reduce((a, x) => a + x[2], 0)]); return rows;
  }
  const side = a => a === state.alliance ? match.total : match.oppTotal;
  function finish() {
    over = performance.now() + 3000;
    const red = state.alliance === 'red' ? match.log : match.opp, blue = state.alliance === 'red' ? match.opp : match.log, rp = rpRows(), us = match.total, them = match.oppTotal;
    if (saved) store.set('seasonResult', { id: saved.id, us, them, rp: rp[rp.length - 1][state.alliance === 'red' ? 1 : 2], tips: match.log.filter(e => /TIP/.test(e.label)).length, at: Date.now() });
    const tips = match.log.filter(e => /TIP/.test(e.label)).length, flowers = match.log.filter(e => /^FLOWER/.test(e.label) && !/bonus/i.test(e.label)).length, all = store.get('versusBest', {}) || {}, was = all[cfg.fmt] || { best: 0, n: 0, w: 0 }, first = kind === 'versus' && !saved && us > was.best;
    if (kind === 'versus' && !saved) {
      all[cfg.fmt] = { best: Math.max(was.best, us), n: was.n + 1, w: was.w + (us > them ? 1 : 0) }; store.set('versusBest', all);
      const g = store.get(ghostKey(), null), i = myself(); if (rec && i >= 0 && us > 0 && (!g || us > g.best)) store.set(ghostKey(), { best: us, t: rec.snaps.flatMap(s => s.r && s.r[i] ? [s.r[i][0], s.r[i][1], s.r[i][2]] : []) });
    }
    if (kind !== 'replay') matchDone({ us, them, tips, flowers, fmt: net ? (slots.length > 2 ? '2v2' : '1v1') : (saved ? saved.fmt : cfg.fmt), level: saved ? saved.level : cfg.level, online: !!net && (!net.host || slots.some(s => !s.me && !s.level)), ghostBeaten: !!ghost && us > ghost.best });
    const body = el(`<div class="results">${first ? `<p class="vs-best">New best in ${cfg.fmt === '1v1' ? '1 v 1' : '2 v 2'}${was.best ? `: ${us - was.best} more than before` : ''}.</p>` : ''}${sheet({ red, blue, rp, names: [sideName('red'), sideName('blue')] })}
      <p class="small">Practice scores counted by the simulator, with no fouls. FIRST’s referees decide real matches.</p>
      <div class="row wrap">${saved ? `<a class="btn primary" href="../index.html?pane=${esc(saved.back)}">Go on with your ${saved.back === 'cup' ? 'tournament' : 'career'}</a>` : net ? '' : '<button class="primary" data-again>Play again</button>'}${rec && rec.snaps.length ? '<button data-watch>Watch the replay</button><button data-file>Save the replay file</button>' : ''}</div></div>`);
    if (board()) body.querySelector('.vs-score').after(d.ranked.panel(() => us, name => { d.playerName(name); addBoardEntry({ season: season.id, kind: board(), label: `${AI_NAMES[board()]} (${us > them ? 'won' : us === them ? 'tie' : 'lost'} ${us}–${them})`, name, score: us, alliance: state.alliance }); }));
    const m = modal(us > them ? 'You won' : us === them ? 'A tie' : 'You lost', body, { wide: true });
    const on = (k, f) => { const b = body.querySelector(`[data-${k}]`); if (b) b.onclick = f; };
    on('again', () => { m.close(); d.setMode('versus'); }); on('watch', () => { const r = rec; m.close(); if (net) leaveRoom(); play(r); });
    on('file', () => downloadJSON(rec, `gforce-replay-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`));
    if (net) { net.play = null; if (net.host) net.phase = net.pub ? 'done' : 'lobby'; setTimeout(render, 50); }
  }

  /* ---------- replays ---------- */
  function play(r) {
    try { if (!r || r.app !== 'gforce-sim-replay' || !Array.isArray(r.snaps) || !r.snaps.length || !Array.isArray(r.slots) || r.slots.length > 4) throw 0; } catch { return toast('That file is not a replay from this simulator.', 'bad'); }
    d.setMode('replay'); kind = 'replay'; state.alliance = 'red'; d.newField();
    const list = r.slots.map((s, i) => ({ name: s.name, cfg: normalizeRobot(s.cfg || {}), me: i === 0 }));
    robot.setAlliance(COLORS.red); field(list); match.reset('match'); match.running = false; match.side = 'red'; robot.frozen = true;
    view = new Viewer({ robots: robots(), pieces, rules, match, side: 'red', mine: -1 });
    rep = { snaps: r.snaps.slice(0, 2400), i: 0, t: 0, run: true, speed: 1, file: r }; view.apply(rep.snaps[0], true); d.camera('free'); render(); d.panelOpen(false);
  }
  function seek(i) { let k = i; while (k > 0 && !rep.snaps[k].f) k--; for (; k <= i; k++) view.apply(rep.snaps[k], true); rep.i = i; rep.t = i / 10; }
  function repTick(dt) {
    if (!rep || !view) return;
    if (rep.run) { rep.t += dt * rep.speed; const to = Math.min(rep.snaps.length - 1, Math.floor(rep.t * 10)); while (rep.i < to) view.apply(rep.snaps[++rep.i]); if (to >= rep.snaps.length - 1 && rep.run) { rep.run = false; render(); } }
    view.tick(dt); const r = panel.querySelector('[data-seek]'); if (r && document.activeElement !== r) r.value = rep.i;
  }

  /* ---------- online ---------- */
  const cleanName = s => String(s || '').replace(/[^A-Za-z0-9 _-]/g, '').trim().slice(0, 20) || 'Driver', cleanTeam = t => /^\d{1,5}$/.test(t) ? String(t) : '';
  // pub: a room of a random match
  function openRoom(code, host, pub = '') {
    leaveRoom(true); const p = player();
    net = { code, host, pub, side: host && !pub ? 'red' : '', sideN: 0, opened: Date.now(), pid: p.id, me: { name: p.name || 'Driver', team: pub ? '' : p.team }, people: new Map(), phase: 'lobby', fmt: pub || '1v1', level: 'normal', up: 0, fill: true, lobby: null, last: 0, id: 0 };
    const mine = net, on = host ? hostMsg : guestMsg; // late messages of a room you left are ignored
    room = joinRoom({ code, host, pid: p.id, onStatus: up => { if (net === mine && net.up !== up) { net.up = up; render(); } }, onMsg: (from, m) => { if (net === mine) on(from, m); } });
    if (host && !pub) bump('rooms'); net.beat = setInterval(host ? hostBeat : guestBeat, 1000);
    history.replaceState(null, '', pub ? '?mode=online' : `?mode=online&room=${code}${host ? '&host=1' : ''}`); render();
  }
  function leaveRoom(quiet) {
    if (!net) return; clearInterval(net.beat); if (room) { if (!net.host) room.send({ bye: 1 }); else room.send({ closed: 1 }); const r = room; setTimeout(() => r.close(), 400); }
    room = null; net = null; rules.intake = real.intake; rules.score = real.score; if (!quiet) { history.replaceState(null, '', '?mode=online'); render(); }
  }
  addEventListener('pagehide', () => { stopFind(); leaveRoom(true); });

  /* --- who plays where. Places 0 and 2 are red, 1 and 3 are blue. Everybody can choose a side that has a free place. */
  const places = fmt => fmt === '1v1' ? 2 : 4, okSide = s => s === 'red' || s === 'blue' ? s : '';
  const everyone = () => [{ pid: net.pid, ...net.me, cfg: null, side: net.side }, ...net.people.values()];
  // the people in place order; a free place is null. First everyone who chose a side, then the rest.
  function seats() {
    const n = places(net.fmt), out = Array(n).fill(null), ppl = everyone().slice(0, n), rest = [];
    for (const p of ppl) { const i = out.findIndex((x, k) => !x && SIDES[k] === p.side); if (i >= 0) out[i] = p; else rest.push(p); }
    for (const p of rest) { let i = p.pid === net.pid ? 0 : 1; if (out[i]) i = out.findIndex(x => !x); out[i] = p; }
    return out;
  }
  // everyone keeps the place they have now, so one change does not move somebody else
  const fix = () => seats().forEach((p, i) => { if (!p) return; if (p.pid === net.pid) net.side = SIDES[i]; else net.people.get(p.pid).side = SIDES[i]; });
  const put = (pid, side) => { if (pid === net.pid) net.side = side; else if (net.people.has(pid)) net.people.get(pid).side = side; };
  // swap: the host may trade two people when that side is full
  function moveTo(pid, side, swap) {
    fix(); const s = seats(), at = s.findIndex(p => p && p.pid === pid); if (at < 0 || SIDES[at] === side) return;
    const free = s.some((p, i) => !p && SIDES[i] === side);
    if (!free) { if (!swap) return; const i = s.map((p, k) => SIDES[k] === side ? k : -1).filter(k => k >= 0).pop(); put(s[i].pid, other(side)); }
    put(pid, side); hostBeat(); render();
  }
  // host with one friend: on the same team, or against each other
  function pairUp(same) {
    if (same) net.fmt = '2v2'; fix(); net.same = same; const f = [...net.people.values()][0]; if (f) f.side = same ? net.side : other(net.side);
    hostBeat(); render();
  }
  const together = () => { const f = [...net.people.values()][0]; if (!f) return !!net.same; const s = seats(), at = id => SIDES[s.findIndex(p => p && p.pid === id)]; return at(f.pid) === at(net.pid); };

  /* --- random match: no code. Join a room that still has a place, or open one and wait for people. */
  let find = null; // { fmt, ads: open rooms by code, avoid: rooms that did not work, up, from }
  const FILL = 20000, ALONE = 45000, awayMs = 6000;
  function findMatch(fmt) {
    stopFind(); leaveRoom(true);
    find = { fmt, ads: new Map(), avoid: new Map(), up: 0, from: 0, began: Date.now(), sent: 0, wait: 2200 + Math.random() * 1600 };
    find.q = joinQueue({ pid: player().id, onStatus: up => { if (find) find.up = up; }, onAd: (_, a) => { if (find && find.ads.size < 100) find.ads.set(a.room, { ...a, at: Date.now() }); } });
    find.beat = setInterval(findBeat, 500); render();
  }
  function stopFind() { if (!find) return; clearInterval(find.beat); find.q.close(); find = null; }
  const again = code => { if (!find) return; if (code) find.avoid.set(code, Date.now()); leaveRoom(true); find.from = 0; render(); }; // back to looking
  function findBeat() {
    if (!find) return; const now = Date.now(), max = places(find.fmt);
    for (const [k, a] of find.ads) if (now - a.at > 4000) find.ads.delete(k);
    for (const [k, t] of find.avoid) if (now - t > 15000) find.avoid.delete(k);
    if (document.hidden) { if (net) leaveRoom(true); find.from = 0; find.paused = true; return; } // nobody should wait for a player who is not looking
    if (find.paused) { find.paused = false; render(); }
    const best = [...find.ads.values()].filter(a => a.fmt === find.fmt && a.n < max && !find.avoid.has(a.room) && !(net && a.room === net.code)).sort((a, b) => b.n - a.n || (a.room < b.room ? -1 : 1))[0];
    if (!net) {
      if (!find.up) return render();
      find.from = find.from || now;
      if (best) openRoom(best.room, false, find.fmt); else if (now - find.from > find.wait) openRoom(newCode(), true, find.fmt); else render();
    } else if (net.host) {
      const n = net.people.size + 1;
      // two rooms that are both waiting become one: the smaller one moves
      if (best && n < max && best.n + n <= max && (best.n > n || (best.n === n && best.room < net.code))) { room.send({ goto: best.room }); find.avoid.set(net.code, now); return openRoom(best.room, false, find.fmt); }
      if (n < max && now - find.sent > 900) { find.sent = now; find.q.send({ fmt: find.fmt, room: net.code, n }); }
      if (n < 2) net.two = 0; else net.two = net.two || now;
      const goAt = n >= max ? (net.full = net.full || now) + 3000 : ((net.full = 0), net.two ? net.two + FILL : net.opened + ALONE);
      net.startIn = goAt ? Math.max(0, Math.ceil((goAt - now) / 1000)) : null;
      if (goAt && now >= goAt) return hostGo(); render();
    } else if (now - Math.max(net.last, net.opened) > awayMs) again(net.code); // that host does not answer
  }

  // --- host: people come in, the host's computer runs everything
  function hostMsg(pid, m) {
    if (!net || !/^[a-z0-9]{12}$/.test(pid) || pid === net.pid) return;
    let p = net.people.get(pid);
    if (m.bye) { net.people.delete(pid); if (p && p.slot) toAI(p.slot, p.name); return render(); }
    if (m.j) {
      if (!p && net.pub && (net.phase !== 'lobby' || net.people.size >= places(net.fmt) - 1)) return room.send({ full: pid });
      if (!p) { if (net.people.size >= 7) return; p = { pid, s: 0, d: 0, qs: 0, qd: 0 }; net.people.set(pid, p); if (net.same && net.people.size === 1) p.side = net.side; toast(`${cleanName(m.j.name)} joined ${net.pub ? 'the match' : 'the room'}.`, 'ok'); }
      p.name = cleanName(m.j.name); p.team = cleanTeam(m.j.team); try { p.cfg = fair(m.j.cfg || {}); } catch { p.cfg = fair({}); } p.at = Date.now();
      if (!net.pub && net.phase === 'lobby' && okSide(m.j.side) && Number.isFinite(m.j.sideN) && m.j.sideN !== p.sideN) { p.sideN = m.j.sideN; if (m.j.sideN) moveTo(pid, m.j.side, false); }
      render();
    }
    if (p && Array.isArray(m.u)) {
      p.at = Date.now(); const [x, z, h, yaw, on, s, dr, aim] = m.u, o = p.slot; if (!o || !net.play || m.g !== net.id) return;
      o.net = { x: cl(x, -720, 720) / 10, z: cl(z, -720, 720) / 10, h: cl(h, -3200, 3200) / 1000, yaw: cl(yaw, -7000, 7000) / 1000 }; o.on = !!on; o.aim = !!aim;
      if (s > p.s) { p.qs = Math.min(6, p.qs + s - p.s); p.s = s; } if (dr > p.d) { p.qd = Math.min(4, p.qd + dr - p.d); p.d = dr; }
    }
  }
  function toAI(o, name) { if (!net || !net.play || o.brain) return; const b = bots.list.find(x => x.r === o.robot); if (!b) return; b.remote = false; o.brain = b.brain = o.robot.brain = new Brain({ robot: o.robot, side: o.side, level: 'normal', rules, pieces, world, match, bots: robots, slot: 0, timing: season.timing }); toast(`${name} left. An AI robot drives on.`, 'warn'); }
  function hostBeat() {
    const now = Date.now(); let ch = false;
    for (const [pid, p] of net.people) if (now - p.at > 7000) { net.people.delete(pid); if (p.slot) toAI(p.slot, p.name); ch = true; }
    if (ch) render(); const S = seats();
    room.send({ l: { fmt: net.fmt, level: net.level, phase: net.phase, id: net.id, in: net.pub ? net.startIn : undefined, people: everyone().map(p => ({ pid: p.pid, name: p.name, team: p.team, at: S.findIndex(x => x && x.pid === p.pid) })), play: net.play ? net.play.map(s => ({ pid: s.pid || '', name: s.name, cfg: s.cfg })) : null } });
  }
  function hostGo() {
    if (!net.people.size && !net.pub && !confirm('Nobody has joined yet. Play against AI robots?')) return;
    if (net.pub) { // random teams, with the real people shared out over both
      const mix = everyone().map(p => [Math.random(), p.pid]).sort((a, b) => a[0] - b[0]), first = Math.random() < 0.5 ? 'red' : 'blue';
      mix.forEach(([, pid], i) => put(pid, i % 2 ? other(first) : first)); stopFind();
    }
    const S = seats(), list = S.map((p, i) => !p ? ai(i, net.level) : p.pid === net.pid ? { me: true, pid: net.pid, name: net.me.name, cfg: fair(robot.config) } : { pid: p.pid, name: p.name, cfg: p.cfg }), mine = list.findIndex(s => s.me);
    net.id = Date.now() % 1e9; net.phase = 'play'; net.play = list; state.alliance = SIDES[mine]; state.startIdx = 0; hostBeat(); d.setMode('online'); d.start();
    for (const p of net.people.values()) { const i = S.indexOf(p); p.slot = i < 0 ? null : slots[i]; p.s = p.d = p.qs = p.qd = 0; }
    if (net.pub) toast(`You are on the ${state.alliance} alliance${slots.some(s => s.side === state.alliance && !s.me) ? ' with ' + slots.find(s => s.side === state.alliance && !s.me).name : ''}.`, 'ok', 4000);
  }
  function hostRobots(dt) {
    for (const p of net.people.values()) {
      const o = p.slot; if (!o || o.brain || !slots.includes(o)) continue; const r = o.robot, n = o.net, live = ['AUTO', 'TELEOP'].includes(match.period) && match.running;
      if (n && live) { const k = 1 - Math.exp(-dt * 16), dx = (n.x - r.x) * k, dz = (n.z - r.z) * k; r.vx = dx / dt; r.vz = dz / dt; r.x += dx; r.z += dz; r.h += Math.atan2(Math.sin(n.h - r.h), Math.cos(n.h - r.h)) * k; r.turretYaw = n.yaw; for (let i = 0; i < 4; i++) r.wheelAngles[i] += (dx * Math.sin(r.h) + dz * Math.cos(r.h)) / r.wheelR; world.resolveRobot(() => r.poly(), (x, z) => { r.x += x; r.z += z; }); r.syncMesh(dt); }
      r.intakeOn = o.on && live; o.it = (o.it || 0) - dt; o.st = (o.st || 0) - dt;
      if (!live) { p.qs = p.qd = 0; continue; }
      if (o.on && o.it <= 0 && r.held.length < 4) { o.it = 0.15; real.intake(r); }
      if ((p.qs || p.qd) && o.st <= 0) { o.st = 0.16; const drop = !p.qs; if (drop) p.qd--; else p.qs--; const f = () => real.score(r, drop); if (!(o.aim && !drop ? o0aim(r, f) : f()) && !drop) r.fire(); }
    }
  }
  const o0aim = (r, f) => { const [x, z] = rules.aimPoint(r), h = r.h; r.bodyH = h; r.h = Math.atan2(-(x - r.x), -(z - r.z)); try { return f(); } finally { r.h = h; r.bodyH = undefined; } };

  // --- guest
  function guestMsg(_, m) {
    if (!net) return; net.last = Date.now();
    if (net.pub && find) { // still looking for players
      if (m.closed || m.full === net.pid) return again(net.code);
      if (okCode(m.goto)) { find.avoid.set(net.code, Date.now()); return openRoom(m.goto, false, net.pub); }
    }
    if (m.closed && net.pub && over) return leaveRoom(); // the match is over: keep the result on the screen
    if (m.closed) { toast(net.pub ? 'The player whose computer ran the match left.' :'The host closed the room.', 'warn', 5000); leaveRoom(); return d.setMode('online'); }
    if (m.l && typeof m.l === 'object') {
      const l = m.l; net.lobby = { fmt: l.fmt === '2v2' ? '2v2' : '1v1', people: (Array.isArray(l.people) ? l.people : []).slice(0, 8).map(p => ({ pid: String(p.pid), name: cleanName(p.name), team: cleanTeam(p.team), at: Number.isInteger(p.at) && p.at >= -1 && p.at < 4 ? p.at : undefined })), in: Number.isFinite(l.in) ? cl(l.in, 0, 60) : null };
      if (l.phase === 'play' && Array.isArray(l.play) && l.id !== net.id) {
        const at = l.play.findIndex(s => s.pid === net.pid);
        if (at < 0 || at > 3) { if (net.pub && find) return again(net.code); net.lobby.busy = true; return render(); }
        stopFind();
        net.id = l.id; net.play = l.play.slice(0, 4).map((s, i) => ({ name: cleanName(s.name), cfg: fair(s.cfg || {}), me: i === at })); net.slot = at; net.s = net.d = 0;
        state.alliance = SIDES[at]; state.startIdx = 0; robot.applyConfig(net.play[at].cfg); d.setMode('online'); d.start();
        if (net.pub) { const w = slots.find(s => s.side === state.alliance && !s.me); toast(`You are on the ${state.alliance} alliance${w ? ' with ' + w.name : ''}.`, 'ok', 4000); } return;
      }
      render();
    }
    if (m.s && view && net.play) { const was = match.period; view.apply(m.s); if (was !== match.period) d.periodSound(was, match.period); if (match.period === 'END' && !over) finish(); }
  }
  function guestStart() {
    view = new Viewer({ robots: robots(), pieces, rules, match, side: state.alliance, mine: net.slot }); match.running = true;
    rules.intake = () => { net.want = performance.now(); return null; };
    rules.score = (r, alt) => { if (alt) { net.d++; return r.held.length ? null : 'Not holding POLLEN or NECTAR.'; } const a = rules.aim(r); if (a.state !== 'ready') return a.text + '.'; if (r.held.length <= net.s - (net.sSeen || 0) && performance.now() - net.sAt < 500) return null; if (performance.now() - (net.sAt || 0) > 500) net.sSeen = net.s; net.s++; net.sAt = performance.now(); r.fire(); return null; };
  }
  function guestBeat() { if (net) { room.send({ j: { ...net.me, cfg: activeRobot(), side: net.side, sideN: net.sideN } });
    if (net.pub && net.play && !over && net.last && Date.now() - net.last > 12000) { toast('The player whose computer ran the match is gone.', 'warn', 6000); leaveRoom(); return d.setMode('online'); }
    if (net.last && Date.now() - net.last > 9000 && !net.lost) { net.lost = true; toast('No news from the host. Their computer may be offline or its tab hidden.', 'warn', 6000); } else if (Date.now() - net.last < 3000) net.lost = false; } }
  function guestSend(dt) { if ((netT -= dt) > 0 || !room) return; netT = 0.09; room.send({ g: net.id, u: [Math.round(robot.x * 10), Math.round(robot.z * 10), Math.round(Math.atan2(Math.sin(robot.h), Math.cos(robot.h)) * 1000), Math.round(robot.turretYaw * 1000), robot.intakeOn || performance.now() - (net.want || 0) < 300 ? 1 : 0, net.s, net.d, d.turret() ? 1 : 0] }); }

  /* ---------- panels ---------- */
  const seg = (key, list, on) => `<div class="seg" role="group">${list.map(([v, t]) => `<button type="button" data-${key}="${v}" class="${v === on ? 'on' : ''}" aria-pressed="${v === on}">${t}</button>`).join('')}</div>`;
  const levels = Object.entries(LEVELS).map(([k, l]) => [k, l.name]);
  const click = (k, f) => panel.querySelectorAll(`[data-${k}]`).forEach(b => b.onclick = () => f(b.dataset[k]));
  function render() {
    if (!state.versus) return;
    if (kind === 'replay') return repPanel();
    if (kind === 'online') return onlinePanel();
    if (saved) {
      panel.innerHTML = `<h2>${esc(saved.title)}</h2><p class="hint">${esc(saved.note || '')}</p><section class="pcard"><h3>The match</h3><p class="small"><b>You${saved.mate ? ' + ' + esc(saved.mate) : ''}</b><br>against ${esc((saved.foes || []).join(' + '))}<br>AI level: ${LEVELS[saved.level].name}</p></section>
        <section class="pcard"><h3>Auto period</h3>${d.autoPicker()}</section><button class="primary big" data-go>Start match</button><p><a href="../index.html?pane=${esc(saved.back)}">Back without playing</a></p>`;
    } else {
      panel.innerHTML = `<h2>Quick match</h2><p class="hint">Every robot collects, launches and parks. Both alliances score.</p>
        <section class="pcard"><h3>Robots</h3>${seg('fmt', [['1v1', '1 v 1'], ['2v2', '2 v 2']], cfg.fmt)}<h3>AI level</h3>${seg('lvl', levels, cfg.level)}<p class="small">${LEVELS[cfg.level].about}</p><label class="chk"><input type="checkbox" data-gh${cfg.ghost ? ' checked' : ''}> Ghost of your best match</label></section>
        <section class="pcard"><h3>Your side and robot</h3>${seg('side', [['red', 'Red'], ['blue', 'Blue']], state.alliance)}<p class="small">${esc(robot.config.name)} <button type="button" data-bot="1">Change robot</button></p></section>
        <section class="pcard"><h3>Auto period</h3>${d.autoPicker()}</section><button class="primary big" data-go>Start match</button>
        <p class="small">After the match you can put your score on the leaderboard for this AI level, or watch the replay. <a href="../index.html?pane=board&global=1&event=${board()}">See the leaderboard</a></p>`;
      click('fmt', v => { cfg.fmt = v; keep(); d.setMode('versus'); }); click('lvl', v => { cfg.level = v; keep(); d.setMode('versus'); });
      const gh = panel.querySelector('[data-gh]'); gh.onchange = () => { cfg.ghost = gh.checked; store.set('versus', { ...store.get('versus', {}), ghost: cfg.ghost }); };
      click('side', v => { state.alliance = v; d.setMode('versus'); }); click('bot', () => { const m = openRobotSelect({ shooter: true }); addEventListener('sim-robot', () => setTimeout(() => d.setMode('versus'), 0), { once: true }); return m; });
    }
    d.bindAuto(); const g = panel.querySelector('[data-go]'); if (g) g.onclick = () => d.start(panel.querySelector('[data-auto]')?.value);
  }
  // while a random match looks for players, and after it
  function randomPanel() {
    const now = Date.now(), fmt = find ? find.fmt : net.pub, max = places(fmt), L = net ? (net.host ? { people: everyone(), in: net.startIn } : net.lobby) : null, ppl = L ? L.people.slice(0, max) : [{ pid: player().id, name: player().name }], secs = find ? Math.floor((now - find.began) / 1000) : 0;
    if (!find) { // the match is on, or it is over
      const on = !!net.play; draw(`<h2>Random match</h2><p class="hint">${on ? (net.host ? 'The match is on. Keep this tab open: your computer runs the match for everyone.' : 'The match is on.') : 'That match is over.'}</p>${on ? '' : '<button type="button" class="primary big" data-next="1">Find another match</button>'}<p><button type="button" data-leave="1">${on ? 'Leave the match' : 'Back'}</button></p>`);
      click('next', () => findMatch(fmt)); click('leave', () => { leaveRoom(); d.setMode('online'); }); return;
    }
    const wait = find.paused ? 'Paused. The search goes on when you come back to this tab.' : !find.up ? 'Connecting to the relays…' : L && L.in != null ? (ppl.length >= max ? `Everyone is here. Starting in ${L.in}…` : `Starting in ${L.in} s${ppl.length > 1 || L.in <= 15 ? '. AI robots take the free places.' : ' if nobody comes. AI robots take the free places.'}`) : secs < 15 || ppl.length > 1 ? 'Looking for players…' : 'Nobody else is looking right now. Keep waiting, or start with AI robots.';
    draw(`<h2>Finding players</h2><div class="find"><b>${ppl.length}/${max}</b><span>${fmt === '1v1' ? '1 v 1' : '2 v 2'}<br><small data-time></small></span></div>
      <ol class="find-l">${Array.from({ length: max }, (_, i) => ppl[i] ? `<li class="on">${esc(ppl[i].name)}${ppl[i].pid === player().id ? ' <small>(you)</small>' : ''}</li>` : '<li>Waiting…</li>').join('')}</ol>
      <p class="hint" role="status"></p>${net && net.host && secs >= 5 && ppl.length < max ? '<button type="button" data-hgo="1">Start now with AI robots</button> ' : ''}<button type="button" data-stop="1">Stop looking</button>
      <p class="small">Teams are random. Stay in this tab: a hidden tab stops looking.</p>`);
    const say = (q, t) => { const e = panel.querySelector(q); if (e && e.textContent !== t) e.textContent = t; };
    say('[data-time]', `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`); say('[role=status]', wait);
    click('hgo', hostGo); click('stop', () => { stopFind(); leaveRoom(true); d.setMode('online'); });
  }
  // a new panel only when something changed, so a click or the keyboard focus is not lost every second
  let drawn = '', first = null;
  const draw = html => { if (html !== drawn || panel.firstElementChild !== first) { panel.innerHTML = html; drawn = html; first = panel.firstElementChild; } };
  function onlinePanel() {
    if (find || (net && net.pub)) return randomPanel();
    if (!net) {
      const p = player();
      panel.innerHTML = `<h2>Play online</h2><p class="hint">Play with anyone who is looking for a match, or with friends in a room. No account.</p>
        <section class="pcard"><h3>You</h3><label>Name <input data-n maxlength="20" autocomplete="nickname" placeholder="Not your full real name"></label><label>Team number <input data-t maxlength="5" inputmode="numeric" placeholder="19013"></label><p class="small">Your robot: ${esc(robot.config.name)} <button type="button" data-bot="1">Change</button></p></section>
        <section class="pcard"><h3>Random match</h3><p class="small">No code. You get real people when they are looking too, and AI robots take the free places.</p>${seg('rf', [['1v1', '1 v 1'], ['2v2', '2 v 2']], cfg.rnd || '2v2')}<button type="button" class="primary big" data-rnd="1">Find a match</button></section>
        <section class="pcard"><h3>Play with friends</h3><button type="button" data-new="1">Open a room</button><label>Room code <input data-c maxlength="6" autocapitalize="characters" autocomplete="off" placeholder="6 letters"></label><button type="button" data-join="1">Join</button></section>
        <p class="small">Messages go through three free public relays, so a room can be slow or drop out. Anyone who has the code can join, and people in your match see your name, team number and robot. In a random match those are people you don’t know: they see your name and robot, not your team number. There is no chat. Nothing is kept after the match.</p>`;
      const n = panel.querySelector('[data-n]'), t = panel.querySelector('[data-t]'), c = panel.querySelector('[data-c]'); n.value = p.name; t.value = p.team; c.value = d.params.get('room') || '';
      const me = () => { try { setPlayer(n.value, t.value); return true; } catch (e) { toast(e.message, 'warn', 4000); n.focus(); return false; } };
      click('rf', v => { cfg.rnd = v; store.set('versus', { ...store.get('versus', {}), rnd: v }); panel.querySelectorAll('[data-rf]').forEach(b => { const on = b.dataset.rf === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); });
      click('rnd', () => { if (me()) findMatch(cfg.rnd || '2v2'); });
      click('new', () => { if (me()) openRoom(newCode(), true); }); click('join', () => { const v = c.value.trim().toUpperCase(); if (!okCode(v)) return toast('A room code has 6 letters or numbers.', 'warn'); if (me()) openRoom(v, false); });
      click('bot', () => { openRobotSelect({ shooter: true }); addEventListener('sim-robot', () => setTimeout(() => d.setMode('online'), 0), { once: true }); });
      return;
    }
    const S = net.host ? seats() : null, L = net.host ? { fmt: net.fmt, people: everyone().map(p => ({ ...p, at: S.findIndex(x => x && x.pid === p.pid) })) } : net.lobby, st = net.up ? `Connected through ${net.up} of 3 relays.` : 'Connecting to the relays…', max = L && L.fmt === '1v1' ? 2 : 4;
    draw(`<h2>Room <span class="vs-code">${net.code}</span></h2><p class="small" role="status">${st}</p>
      ${net.host ? `<button type="button" data-copy="1">Copy the invite link</button>` : ''}
      <section class="pcard"><h3>Teams</h3>${L ? teams(L, max) : '<p class="small">Looking for the host…</p>'}</section>
      ${net.host ? (net.phase === 'play' ? '<p class="small">The match is on. Keep this tab open: your computer runs the match for everyone.</p>' : `<section class="pcard"><h3>Match</h3>${net.people.size < 2 ? `${seg('pair', [['vs', 'Against each other'], ['with', 'Same alliance']], together() ? 'with' : 'vs')}` : ''}${seg('of', [['1v1', '1 v 1'], ['2v2', '2 v 2']], net.fmt)}<p class="small">Empty places are played by AI robots.</p>${seg('ol', levels, net.level)}</section><button class="primary big" data-hgo="1">Start the match</button><p class="small">Keep this tab open: your computer runs the match for everyone.</p>`) : `<p class="hint">${L && L.busy ? 'A match is on. You can play in the next one.' : net.play ? 'The match is on.' : 'Waiting for the host to start.'}</p>`}
      <p><button type="button" data-leave="1">Leave the room</button></p>`);
    click('pair', v => pairUp(v === 'with')); click('side', v => { if (net.host) return moveTo(net.pid, v, true); net.side = v; net.sideN = Date.now(); guestBeat(); }); click('mv', pid => { const i = seats().findIndex(p => p && p.pid === pid); if (i >= 0) moveTo(pid, other(SIDES[i]), true); });
    click('of', v => { fix(); net.fmt = v; if (v === '1v1') { net.same = false; const f = [...net.people.values()][0]; if (f) f.side = other(net.side); } render(); }); click('ol', v => { net.level = v; render(); }); click('hgo', hostGo); click('leave', () => { leaveRoom(); d.setMode('online'); });
    click('copy', () => { const u = `${location.origin}${location.pathname}?mode=online&room=${net.code}`; navigator.clipboard ? navigator.clipboard.writeText(u).then(() => toast('Invite link copied.', 'ok'), () => prompt('Copy this link', u)) : prompt('Copy this link', u); });
  }
  // red and blue side by side: who sits where, the free places, and the buttons to change it
  function teams(L, max) {
    const free = net.phase === 'play' || net.play, seat = p => p.at ?? L.people.indexOf(p), mine = seat(L.people.find(p => p.pid === net.pid) || {});
    const col = side => `<div class="tm ${side}"><h4>${side === 'red' ? 'Red' : 'Blue'}</h4>${[0, 1, 2, 3].filter(i => i < max && SIDES[i] === side).map(i => { const p = L.people.find(x => seat(x) === i); return p ? `<p>${esc(p.name)}${p.team ? ` <small>${esc(p.team)}</small>` : ''}${p.pid === net.pid ? ' <small>(you)</small>' : net.host && !free ? ` <button type="button" data-mv="${esc(p.pid)}" aria-label="Move ${esc(p.name)} to ${other(side)}">⇄</button>` : ''}</p>` : '<p class="ai">AI robot</p>'; }).join('')}${!free && mine >= 0 && SIDES[mine] !== side && (net.host || [0, 1, 2, 3].some(i => i < max && SIDES[i] === side && !L.people.some(x => seat(x) === i))) ? `<button type="button" data-side="${side}">Join ${side}</button>` : ''}</div>`;
    const out = L.people.filter(p => { const i = seat(p); return i < 0 || i >= max; });
    return `<div class="tms">${col('red')}${col('blue')}</div>${out.length ? `<p class="small">Waiting for a place: ${out.map(p => esc(p.name)).join(', ')}</p>` : ''}${!net.host && !free && max === 2 && mine >= 0 ? '<p class="small">To be on the same alliance, ask the host to pick “Same alliance”.</p>' : ''}`;
  }
  function repPanel() {
    panel.innerHTML = `<h2>Replay</h2>${rep ? `<p class="small">${esc(sideName('red'))} against ${esc(sideName('blue'))}</p><section class="pcard"><div class="row wrap"><button class="primary" data-pp="1">${rep.run ? 'Pause' : 'Play'}</button>${[0.5, 1, 2, 4].map(v => `<button type="button" data-sp="${v}" class="${rep.speed === v ? 'on' : ''}">${v}×</button>`).join('')}</div><label>Time <input type="range" data-seek min="0" max="${rep.snaps.length - 1}" value="${rep.i}"></label></section><p class="hint">Drag on the field to look around, or pick another camera below it. More → Record video saves it as a video.</p><button type="button" data-save="1">Save the replay file</button> ` : '<p class="hint">Open a replay file that you or a friend saved after a match.</p>'}<button type="button" data-open="1">Open a replay file</button>`;
    click('pp', () => { if (!rep.run && rep.i >= rep.snaps.length - 1) seek(0); rep.run = !rep.run; render(); }); click('sp', v => { rep.speed = +v; render(); });
    click('save', () => downloadJSON(rep.file, "gforce-replay.json")); click('open', () => pickJSON(play)); const k = panel.querySelector('[data-seek]'); if (k) k.oninput = () => seek(+k.value);
  }

  // links from the menu: ?go=1 starts the match, ?room=CODE&join=1 joins, ?new=1 opens a room
  function link(p) {
    if (kind === 'versus' && p.get('go') === '1') { keep(); return panel.querySelector('[data-go]')?.click(); }
    if (kind !== 'online' || !player().name) return;
    const code = String(p.get('room') || '').toUpperCase(), rnd = p.get('random'); if (rnd === '1v1' || rnd === '2v2') return findMatch(rnd);
    if (p.get('new') === '1') openRoom(newCode(), true); else if (p.get('join') === '1' && okCode(code)) openRoom(code, false);
  }

  return {
    link, LEVELS, render, stage, begin, tick, finish, guest, robots,
    set(k, m) { giveBack(); if (k !== 'online') { stopFind(); leaveRoom(true); } if (k !== 'replay') rep = null; kind = k; saved = m || null; },
    leave() { stopFind(); leaveRoom(true); clear(); match.side = undefined; giveBack(); rep = null; kind = 'versus'; },
    get still() { return guest() || kind === 'replay'; }, get kind() { return kind; }, get rec() { return rec; }, play, openRoom, get net() { return net; }, get find() { return find; }, findMatch, hostGo,
    names: () => [sideName('red'), sideName('blue')],
    get board() { return board(); },
  };
}
