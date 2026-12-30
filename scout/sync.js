// sync.js — keeps every scouting device in step through free public MQTT relays (the same three
// the G-Force website and scorer use). No account and no server of our own.
//
// Each saved entry is its own retained message: .../r/<entry id>. The relays keep the latest copy of
// each entry, so a device that joins late gets everything, and two scouts saving at the same time
// never overwrite each other's entries. Every device also keeps all entries in its own browser, and
// when it connects it re-sends any entry a relay is missing, so the data heals itself even if a relay
// forgets it. Deleting sends a small "deleted" marker so other devices drop the entry too.
//
// Everything sent is encrypted with a key made from `secret` (see vault.js), which is never sent.
//
// createSync({ secret, devId, info, all, onRecord, onStatus, onPeers, onCtl, onBlocked })
//   -> { put(rec), hello(), ctl(devId, cmd), clearCtl(), setBlocked(map), behind(rec), close() }
// Presence: .../d/<device>  (who is online, kept while the page is open)
// Control:  .../ctl/<device> (log out / block messages from the scouting lead), .../blocked (blocked devices)

import { vault } from './vault.js';

const ROOT = 'gforce19013/scout/biobuzz/';
const BROKERS = [
  { name: 'EMQX', url: 'wss://broker.emqx.io:8084/mqtt' },
  { name: 'HiveMQ', url: 'wss://broker.hivemq.com:8884/mqtt' },
  { name: 'shiftr.io', url: 'wss://public.cloud.shiftr.io', user: 'public', pass: 'public' },
];
const te = new TextEncoder(), td = new TextDecoder();

function cat(parts) {
  let n = 0; for (const p of parts) n += p.length;
  const out = new Uint8Array(n); let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
const u16 = n => new Uint8Array([n >> 8, n & 255]);
const str = s => { const b = te.encode(s); return cat([u16(b.length), b]); };
function pkt(head, body) {
  let n = body.length; const len = [];
  do { let d = n % 128; n = Math.floor(n / 128); len.push(n > 0 ? d | 128 : d); } while (n > 0);
  return cat([new Uint8Array([head, ...len]), body]);
}

// one relay connection: MQTT 3.1.1, QoS 0, retained messages, last will, auto-reconnect
function relay(o) {
  let ws = null, buf = new Uint8Array(0), ping = null, wait = 1000, dead = false;
  const me = { up: false, name: o.name, seen: new Map() };
  const send = p => { try { if (ws && ws.readyState === 1) ws.send(p); } catch (e) {} };
  const later = () => { if (!dead) { setTimeout(open, wait); wait = Math.min(wait * 2, 15000); } };
  function open() {
    if (dead) return;
    try { ws = new WebSocket(o.url, ['mqtt']); } catch (e) { return later(); }
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => {
      let fl = 2; const pl = [str(o.id)];
      if (o.will) { fl |= 4 | 32; pl.push(str(o.will.topic), str(o.will.payload)); }
      if (o.user) { fl |= 128; pl.push(str(o.user)); }
      if (o.pass) { fl |= 64; pl.push(str(o.pass)); }
      send(pkt(16, cat([str('MQTT'), new Uint8Array([4, fl, 0, 60]), ...pl])));
    };
    ws.onmessage = ev => {
      buf = cat([buf, new Uint8Array(ev.data)]);
      for (;;) {
        if (buf.length < 2) return;
        let mul = 1, n = 0, i = 1, d;
        do { if (i >= buf.length) return; d = buf[i++]; n += (d & 127) * mul; mul *= 128; } while (d & 128);
        if (buf.length < i + n) return;
        const fb = buf[0], t = fb >> 4, body = buf.subarray(i, i + n); buf = buf.slice(i + n);
        if (t === 2 && body[1] === 0) {
          me.up = true; wait = 1000; me.seen = new Map();
          send(pkt(130, cat([new Uint8Array([0, 1]), str(o.sub), new Uint8Array([0])])));
          clearInterval(ping); ping = setInterval(() => send(new Uint8Array([192, 0])), 25000);
          o.onUp && o.onUp(me);
        } else if (t === 3) {
          const tl = (body[0] << 8) | body[1], topic = td.decode(body.subarray(2, 2 + tl));
          const off = 2 + tl + (((fb >> 1) & 3) ? 2 : 0);
          o.onMsg && o.onMsg(me, topic, td.decode(body.subarray(off)));
        }
      }
    };
    ws.onclose = () => { const was = me.up; me.up = false; clearInterval(ping); buf = new Uint8Array(0); if (was && o.onDown) o.onDown(me); later(); };
    ws.onerror = () => {};
  }
  me.pub = (topic, payload, retain) => {
    if (!me.up) return false;
    send(pkt(48 | (retain ? 1 : 0), cat([str(topic), te.encode(payload)])));
    return true;
  };
  me.close = () => { dead = true; clearInterval(ping); try { send(new Uint8Array([224, 0])); ws && ws.close(); } catch (e) {} };
  open();
  return me;
}

export function createSync(opts) {
  let base = '', box = null, relays = [];
  let out = Promise.resolve(), inn = Promise.resolve(); // locking and unlocking take a moment: keep messages in order
  const devId = opts.devId || Math.random().toString(36).slice(2, 10);
  const peers = {};            // devId -> presence info
  let closed = false;

  const hello = () => JSON.stringify({ ...(opts.info ? opts.info() : {}), at: Date.now() });
  const status = () => opts.onStatus && opts.onStatus(relays.filter(r => r.up).length, BROKERS.length);
  const pub = (r, rest, text) => {
    if (!r.up) return false;
    if (!text) return r.pub(base + rest, '', true);
    out = out.then(() => box.lock(rest, text)).then(s => r.pub(base + rest, s, true)).catch(() => {});
    return true;
  };
  const peersOut = () => {
    if (!opts.onPeers) return;
    const now = Date.now(), list = Object.entries(peers).filter(([, p]) => now - p.at < 100000).map(([id, p]) => ({ ...p, id, me: id === devId }));
    opts.onPeers(list);
  };

  function onMsg(r, topic, payload) {
    if (closed || !topic.startsWith(base) || payload.length > 2000000) return;
    const rest = topic.slice(base.length);
    inn = inn.then(async () => { const text = payload ? await box.open(rest, payload) : ''; if (!closed) take(r, rest, text); }).catch(() => {}); // not locked with our key: ignore it
  }
  function take(r, rest, payload) {
    if (rest.startsWith('d/')) {
      const id = rest.slice(2);
      if (!payload) delete peers[id]; else { try { const p = JSON.parse(payload); const o = {}; for (const k of ['n', 'team', 'reg', 'dev', 'os', 'tab', 'admin']) if (p[k] != null) o[k] = String(p[k]).slice(0, 40); o.at = Math.min(+p.at || 0, Date.now()); if (+p.on) o.on = Math.min(+p.on, Date.now()); peers[id] = o; } catch (e) {} }
      peersOut();
      return;
    }
    if (rest === 'ctl/' + devId) { if (payload) { try { const c = JSON.parse(payload); opts.onCtl && opts.onCtl(c); } catch (e) {} } return; }
    if (rest === 'blocked') { try { opts.onBlocked && opts.onBlocked(payload ? JSON.parse(payload) : { ids: {}, upd: 0 }); } catch (e) {} return; }
    if (!rest.startsWith('r/') || !payload) return;
    let rec; try { rec = JSON.parse(payload); } catch (e) { return; }
    if (!rec || typeof rec !== 'object' || rec.id !== rest.slice(2) || !+rec.upd) return;
    r.seen.set(rec.id, rec.upd); r.kept.set(rec.id, rec.upd);
    opts.onRecord && opts.onRecord(rec);
  }

  // after a relay has sent us what it keeps, give it anything it is missing or has an older copy of
  function heal(r) {
    if (!r.up || closed) return;
    for (const rec of opts.all()) {
      if ((r.seen.get(rec.id) || 0) < rec.upd) pub(r, 'r/' + rec.id, JSON.stringify(rec));
    }
  }

  vault(opts.secret).then(v => {
    if (closed) return;
    box = v; base = ROOT + v.room + '/';
    relays = BROKERS.map(b => relay({
      ...b, id: 'gfs-' + devId + '-' + Math.random().toString(36).slice(2, 6), sub: base + '#',
      will: { topic: base + 'd/' + devId, payload: '' },
      onUp: r => { r.kept = new Map(); status(); pub(r, 'd/' + devId, hello()); setTimeout(() => { inn = inn.then(() => heal(r)); }, 3000); },
      onDown: () => status(),
      onMsg,
    }));
  }).catch(() => status());
  const beat = setInterval(() => { relays.forEach(r => pub(r, 'd/' + devId, hello())); peersOut(); }, 30000);
  status();

  return {
    put(rec) {
      const s = JSON.stringify(rec);
      let sent = 0;
      relays.forEach(r => { if (pub(r, 'r/' + rec.id, s)) { r.seen.set(rec.id, rec.upd); sent++; } });
      return sent;
    },
    hello() { relays.forEach(r => pub(r, 'd/' + devId, hello())); },
    ctl(id, cmd) { const m = JSON.stringify({ cmd, at: Date.now() }); return relays.filter(r => pub(r, 'ctl/' + id, m)).length; },
    clearCtl() { relays.forEach(r => pub(r, 'ctl/' + devId, '')); },
    setBlocked(map) { const m = JSON.stringify(map); return relays.filter(r => pub(r, 'blocked', m)).length; },
    has: rec => relays.some(r => r.kept && (r.kept.get(rec.id) || 0) >= rec.upd), // a relay has sent it back to us, so it is really there
    behind: rec => relays.some(r => r.up && r.seen.get(rec.id) !== rec.upd), // a relay's last copy is not this one
    upCount: () => relays.filter(r => r.up).length,
    close() {
      closed = true; clearInterval(beat);
      relays.forEach(r => { pub(r, 'd/' + devId, ''); r.close(); });
    },
  };
}

// One time per device: entries used to be sent unlocked, in a room anyone could work out. Bring them into the
// locked room, and remove each old copy once a relay has confirmed the locked one.
export function moveOld({ room, onRecord, onBlocked, has, done }) {
  const base = ROOT + room + '/', found = new Map(); let blocked = null, ups = 0;
  const relays = BROKERS.map(b => relay({
    ...b, id: 'gfs-old-' + Math.random().toString(36).slice(2, 8), sub: base + '#', onUp: () => { ups++; },
    onMsg: (r, topic, payload) => {
      const rest = topic.slice(base.length); if (!topic.startsWith(base) || !payload) return;
      let j; try { j = JSON.parse(payload); } catch (e) { return; }
      if (!j || typeof j !== 'object') return;
      if (rest === 'blocked') { if (!blocked || (+j.upd || 0) > blocked.upd) blocked = { ids: j.ids || {}, upd: +j.upd || 0 }; return; }
      if (!rest.startsWith('r/') || j.id !== rest.slice(2) || !+j.upd) return;
      const old = found.get(j.id); if (!old || old.upd < j.upd) found.set(j.id, j);
    },
  }));
  let n = 0, moved = false;
  const t = setInterval(() => {
    n++;
    if (!moved && n >= 8 && ups) { moved = true; found.forEach(r => onRecord(r)); if (blocked && blocked.upd) onBlocked(blocked); }
    if (moved && n >= 14) found.forEach((r, id) => { if (has(r)) { relays.forEach(x => x.pub(base + 'r/' + id, '', true)); found.delete(id); } });
    const all = moved && n >= 16 && !found.size;
    if (all) relays.forEach(x => x.pub(base + 'blocked', '', true));
    if (all || n > 90) { clearInterval(t); setTimeout(() => relays.forEach(x => x.close()), 1500); if (all) done(); }
  }, 1000);
}
