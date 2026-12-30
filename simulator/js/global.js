// global.js — the global leaderboard, carried by the same three free public relays the scorer uses
// (EMQX, HiveMQ, shiftr.io). There is no account and no database of our own.
//
// Each player's best run on each board is one retained message:
//   gforce19013/sim/board/v1/<season>/<event>/<period>/<player id>
// The Daily challenge has the event "daily" and the period "d<year>-<month>-<day>" (the day in India), so each day has its own board.
// <period> is "all", "w<year>-<week>" or "m<year>-<month>", so weekly and monthly boards start empty.
// The message carries the run log and the robot's path. Every device that shows the board counts the
// score again from them (global-rules.js) and hides anything that does not add up.
// Honest limits: relays can forget messages, and a skilled programmer could still make a fake run that
// passes the checks. Nobody can log in to remove a score. These are practice scores, nothing official.

import { store } from './storage.js';
import { judge, judgeDaily, SEASONS, EVENTS } from './global-rules.js';
import { dailyTask, dayKey } from './daily.js';

const ROOT = 'gforce19013/sim/board/v1/';
export const BROKERS = [
  { name: 'EMQX', url: 'wss://broker.emqx.io:8084/mqtt' },
  { name: 'HiveMQ', url: 'wss://broker.hivemq.com:8884/mqtt' },
  { name: 'shiftr.io', url: 'wss://public.cloud.shiftr.io', user: 'public', pass: 'public' },
];
export const LIMITS = { speed: 70, accel: 250, min: 12, max: 18 };
export const EVENT_NAMES = { match: 'Full match', blitz: '60 s TeleOp blitz', auto: '30 s autonomous', sprint: 'Checkpoint sprint', park: 'Precision park' };
export const AI_NAMES = Object.fromEntries([1, 2].flatMap(n => [['expert', 'Expert'], ['hard', 'Hard'], ['normal', 'Normal'], ['easy', 'Easy']].map(([k, t]) => [`ai${n}-${k}`, `Against ${t} AI, ${n} v ${n}`])));
const MAX = 60000;   // longest message we accept, in characters

/* ---------- a small MQTT 3.1.1 client over WebSocket (QoS 0, retained messages) ---------- */
const te = new TextEncoder(), td = new TextDecoder();
const cat = parts => { let n = 0; for (const p of parts) n += p.length; const o = new Uint8Array(n); let i = 0; for (const p of parts) { o.set(p, i); i += p.length; } return o; };
const str = s => { const b = te.encode(s); return cat([new Uint8Array([b.length >> 8, b.length & 255]), b]); };
function pkt(head, body) { let n = body.length; const len = []; do { let d = n % 128; n = Math.floor(n / 128); len.push(n > 0 ? d | 128 : d); } while (n > 0); return cat([new Uint8Array([head, ...len]), body]); }
export function relay(o) {
  let ws = null, buf = new Uint8Array(0), ping = null, wait = 1000, dead = false;
  const me = { up: false, name: o.name, got: new Set() };
  const send = p => { try { if (ws && ws.readyState === 1) ws.send(p); } catch { } };
  const later = () => { if (!dead) { setTimeout(open, wait); wait = Math.min(wait * 2, 15000); } };
  function open() {
    if (dead) return;
    try { ws = new WebSocket(o.url, ['mqtt']); } catch { return later(); }
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => { let fl = 2; const pl = [str('gfsim' + Math.random().toString(36).slice(2, 12))]; if (o.user) { fl |= 128; pl.push(str(o.user)); } if (o.pass) { fl |= 64; pl.push(str(o.pass)); } send(pkt(16, cat([str('MQTT'), new Uint8Array([4, fl, 0, 60]), ...pl]))); };
    ws.onmessage = ev => {
      buf = cat([buf, new Uint8Array(ev.data)]);
      for (;;) {
        if (buf.length < 2) return;
        let mul = 1, n = 0, i = 1, d; do { if (i >= buf.length) return; d = buf[i++]; n += (d & 127) * mul; mul *= 128; } while (d & 128);
        if (buf.length < i + n) return;
        const fb = buf[0], t = fb >> 4, body = buf.subarray(i, i + n); buf = buf.slice(i + n);
        if (t === 2 && body[1] === 0) { me.up = true; wait = 1000; if (o.sub) send(pkt(130, cat([new Uint8Array([0, 1]), str(o.sub), new Uint8Array([0])]))); clearInterval(ping); ping = setInterval(() => send(new Uint8Array([192, 0])), 25000); o.onUp && o.onUp(me); }
        else if (t === 3) { const tl = (body[0] << 8) | body[1], topic = td.decode(body.subarray(2, 2 + tl)), off = 2 + tl + (((fb >> 1) & 3) ? 2 : 0); me.got.add(topic); o.onMsg && o.onMsg(topic, body.length - off > MAX ? '' : td.decode(body.subarray(off))); }
      }
    };
    ws.onclose = () => { me.up = false; clearInterval(ping); buf = new Uint8Array(0); later(); };
    ws.onerror = () => { };
  }
  me.pub = (topic, payload, keep = true) => { if (!me.up) return false; send(pkt(keep ? 49 : 48, cat([str(topic), te.encode(payload)]))); return true; };
  me.close = () => { dead = true; clearInterval(ping); try { send(new Uint8Array([224, 0])); ws && ws.close(); } catch { } };
  open();
  return me;
}

/* ---------- the player (kept in this browser) ---------- */
export function player() {
  let p = store.get('player', null);
  if (!p || !/^[a-z0-9]{12}$/.test(p.id)) { p = { id: Array.from(crypto.getRandomValues(new Uint8Array(12)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join(''), name: '', team: '' }; store.set('player', p); }
  return p;
}
export function setPlayer(name, team) {
  name = String(name || '').trim().replace(/\s+/g, ' '); team = String(team || '').trim();
  if (!/^[A-Za-z0-9 _-]{3,20}$/.test(name)) throw new Error('Use 3 to 20 letters, numbers, spaces, - or _ for the name.');
  if (team && !/^\d{1,5}$/.test(team)) throw new Error('The team number must be digits only, at most 5.');
  const p = { ...player(), name, team }; store.set('player', p); return p;
}

/* ---------- which boards a run goes on ---------- */
function week(d) { const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y = t.getUTCFullYear(); return y + '-' + String(Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7)).padStart(2, '0'); }
export const periodKey = (p, d = new Date()) => p === 'week' ? 'w' + week(d) : p === 'month' ? 'm' + d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') : 'all';
const better = (a, b, timed) => !b || (timed ? a.time < b.time : a.score > b.score);

/* Checks one message. Returns a clean entry, or null if anything is wrong. */
export function check(topic, text) {
  try {
    const m = topic.slice(ROOT.length).split('/'); if (m.length !== 4 || !text) return null;
    const [season, event, period, pid] = m, e = JSON.parse(text), daily = event === 'daily';
    if (!SEASONS[season] || !(daily ? season === 'biobuzz' && /^d\d{4}-\d\d-\d\d$/.test(period) : event in EVENTS && /^(all|w\d{4}-\d\d|m\d{4}-\d\d)$/.test(period)) || !/^[a-z0-9]{12}$/.test(pid)) return null;
    if (e.v !== 1 || e.pid !== pid || e.season !== season || e.event !== event || !/^(red|blue)$/.test(e.alliance)) return null;
    if (typeof e.name !== 'string' || !/^[A-Za-z0-9 _-]{3,20}$/.test(e.name) || (e.team && !/^\d{1,5}$/.test(e.team))) return null;
    if (!Number.isFinite(e.at) || e.at > Date.now() + 6e5 || e.at < Date.UTC(2026, 11, 1)) return null;
    if (daily ? 'd' + dayKey(e.at) !== period : period !== 'all' && periodKey(period[0] === 'w' ? 'week' : 'month', new Date(e.at)) !== period) return null;
    const r = e.robot || {};
    if (!(r.speed > 0 && r.speed <= LIMITS.speed && r.accel > 0 && r.accel <= LIMITS.accel && [r.w, r.l].every(v => v >= LIMITS.min && v <= LIMITS.max))) return null;
    const j = daily ? judgeDaily(dailyTask(period.slice(1)), e) : judge(season, event, e.alliance, e);                     // counts the score again from the log and the path
    if (j.score !== e.score || (j.time ?? null) !== (e.time ?? null)) return null;
    if (!(e.real >= j.real - 5)) return null;                           // the run took at least as long in real life
    return { pid, season, event, period, name: e.name, team: e.team || '', score: j.score, opp: j.opp ?? null, time: j.time, at: e.at, msg: text };
  } catch { return null; }
}

/* Opens a live view of some boards. onChange(list of entries) runs whenever something new arrives. */
export function watch(filter, onChange, onStatus) {
  const best = new Map(), mine = store.get('globalMine', {});
  let changed = 0;
  const flush = () => { clearTimeout(changed); changed = setTimeout(() => onChange([...best.values()]), 120); };
  const relays = BROKERS.map(b => relay({ ...b, sub: ROOT + filter,
    onUp: () => { onStatus && onStatus(relays.filter(r => r.up).length, BROKERS.length); setTimeout(() => heal(relays.find(r => r.name === b.name)), 4000); },
    onMsg: (topic, text) => { const e = check(topic, text); if (!e) return; const k = topic, old = best.get(k); if (!old || better(e, old, e.time != null) || (e.at > old.at && e.score === old.score)) { best.set(k, e); flush(); } } }));
  // a relay that forgot this player's own scores gets them again
  const heal = r => { if (!r || !r.up) return; for (const t in mine) if (matches(filter, t.slice(ROOT.length)) && !r.got.has(t)) r.pub(t, mine[t]); };
  setTimeout(flush, 3500);
  return { close: () => relays.forEach(r => r.close()), relays };
}
const matches = (f, t) => { const a = f.split('/'), b = t.split('/'); return a.length === b.length && a.every((x, i) => x === '+' || x === b[i]); };

/* Sends a finished run. A Daily challenge run (with its day) goes on that day's board only. Others go on the all time, this week and this month boards when it beats the player's own best there. */
export function send({ day, ...run }) {
  const p = player(); if (!p.name) throw new Error('Choose a name first.');
  const e = { v: 1, pid: p.id, name: p.name, team: p.team, ...run, at: Date.now() };
  if (day && day !== dayKey(e.at)) throw new Error('A new challenge started at midnight, Indian time, so the board for this one is closed.');
  let j; try { j = day ? judgeDaily(dailyTask(day), e) : judge(e.season, e.event, e.alliance, e); } catch (x) { throw new Error('This run did not pass the checks: ' + x.message); }
  e.score = j.score; e.time = j.time;                                   // the same count every viewer will make
  const text = JSON.stringify(e); if (text.length > MAX) throw new Error('This run is too long to send.');
  const timed = e.time != null, ownBest = store.get('globalBest', {}), mine = store.get('globalMine', {}), topics = [];
  for (const per of day ? ['d' + day] : ['all', 'week', 'month'].map(x => periodKey(x))) {
    const t = `${ROOT}${e.season}/${e.event}/${per}/${p.id}`, b = ownBest[t];
    if (!check(t, text)) throw new Error('This run did not pass the checks, so it was not sent.');
    if (better(e, b, timed)) { topics.push(t); ownBest[t] = { score: e.score, time: e.time }; mine[t] = text; }
  }
  if (!topics.length) return Promise.resolve({ sent: 0 });
  const past = day ? Object.keys(mine).filter(t => t.includes('/daily/') && !topics.includes(t)) : []; // your scores from earlier days come off the relays
  past.forEach(t => { delete mine[t]; delete ownBest[t]; });
  return new Promise(ok => {
    let done = false, n = 0;
    const finish = () => { if (done) return; done = true; relays.forEach(r => r.close()); if (n) { store.set('globalBest', ownBest); store.set('globalMine', mine); } ok({ sent: n, topics: topics.length }); };
    const relays = BROKERS.map(b => relay({ ...b, onUp: r => { topics.forEach(t => r.pub(t, text)); past.forEach(t => r.pub(t, '')); n++; if (n === BROKERS.length) setTimeout(finish, 800); } }));
    setTimeout(finish, 8000);
  });
}

/* Takes this player's scores off every board (sends empty retained messages). */
export function removeMine() {
  const mine = store.get('globalMine', {}), topics = Object.keys(mine);
  return new Promise(ok => {
    let n = 0; const relays = BROKERS.map(b => relay({ ...b, onUp: r => { topics.forEach(t => r.pub(t, '')); if (++n === BROKERS.length) setTimeout(end, 800); } }));
    const end = () => { relays.forEach(r => r.close()); store.set('globalMine', {}); store.set('globalBest', {}); ok(n); };
    setTimeout(end, 8000);
  });
}
