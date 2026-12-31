/* G-FORCE 19013 · gf-link.js
   Links devices (laptop + phones) through free public MQTT relay servers over secure WebSockets.
   No account, no server of our own: every device connects to all relays at once, so if one relay
   or network path is blocked the others carry on. Messages are small JSON strings.

   GFLink.session(code, opts) -> session
     opts.role        'tv' | 'red' | 'blue'   (shown to the other devices)
     opts.onData(key, value, ageMs)           another device sent `value` for `key`
     opts.onDevices(map)                      { deviceId: role } of the other linked devices
     opts.onStatus(upCount, total)            relays connected changed
     opts.onReady()                           first relay connected and retained state has arrived
   session.send(key, value)                   share a value (kept by the relays for late joiners)
   session.close()                            leave the link
   GFLink.newCode()                           5-character code, no look-alike letters
*/
(function () {
  'use strict';
  var ROOT = 'gforce19013/biobuzz/v2/';
  var BROKERS = [
    { name: 'EMQX', url: 'wss://broker.emqx.io:8084/mqtt' },
    { name: 'HiveMQ', url: 'wss://broker.hivemq.com:8884/mqtt' },
    { name: 'shiftr.io', url: 'wss://public.cloud.shiftr.io', user: 'public', pass: 'public' }
  ];

  /* tiny MQTT 3.1.1 client: QoS 0, retained messages, last will, auto-reconnect */
  function Mq(o) {
    var ws = null, me = { up: false, name: o.name }, buf = new Uint8Array(0), ping = null, wait = 1000, dead = false, retry = null;
    var te = new TextEncoder(), td = new TextDecoder();
    function str(s) { var b = te.encode(s); return [b.length >> 8, b.length & 255].concat(Array.from(b)); }
    function bin(b) { return [b.length >> 8, b.length & 255].concat(Array.from(b)); }
    function pkt(h, body) {
      var n = body.length, len = [];
      do { var d = n % 128; n = Math.floor(n / 128); len.push(n > 0 ? d | 128 : d); } while (n > 0);
      return new Uint8Array([h].concat(len, body));
    }
    function send(p) { try { if (ws && ws.readyState === 1) ws.send(p); } catch (e) {} }
    function later() { if (dead) return; clearTimeout(retry); retry = setTimeout(open, wait); wait = Math.min(wait * 2, 15000); }
    function open() {
      if (dead) return;
      clearTimeout(retry); retry = null; me.tried = Date.now();
      try { ws = new WebSocket(o.url, ['mqtt']); } catch (e) { return later(); }
      ws.binaryType = 'arraybuffer';
      ws.onopen = function () {
        var fl = 2, pl = str(o.id);
        if (o.will) { fl |= 4 | (o.will.retain ? 32 : 0); pl = pl.concat(str(o.will.topic), bin(te.encode(o.will.payload || ''))); }
        if (o.user) { fl |= 128; pl = pl.concat(str(o.user)); }
        if (o.pass) { fl |= 64; pl = pl.concat(str(o.pass)); }
        send(pkt(16, str('MQTT').concat([4, fl, 0, 30], pl)));
      };
      ws.onmessage = function (ev) {
        me.rx = Date.now();
        var a = new Uint8Array(ev.data), c = new Uint8Array(buf.length + a.length); c.set(buf); c.set(a, buf.length); buf = c;
        for (;;) {
          if (buf.length < 2) return;
          var mul = 1, n = 0, i = 1, d;
          do { if (i >= buf.length) return; d = buf[i++]; n += (d & 127) * mul; mul *= 128; } while (d & 128);
          if (buf.length < i + n) return;
          var t = buf[0] >> 4, fb = buf[0], body = buf.subarray(i, i + n); buf = buf.slice(i + n);
          if (t === 2) {
            if (body[1] === 0) {
              me.up = true; wait = 1000;
              send(pkt(130, [0, 1].concat(str(o.sub), [0])));
              clearInterval(ping); ping = setInterval(function () { send(new Uint8Array([192, 0])); }, 20000);
              if (o.onUp) o.onUp(me);
            }
          } else if (t === 3) {
            var tl = (body[0] << 8) | body[1], topic = td.decode(body.subarray(2, 2 + tl)), off = 2 + tl + (((fb >> 1) & 3) ? 2 : 0);
            if (o.onMsg) o.onMsg(topic, td.decode(body.subarray(off)), !!(fb & 1), me);
          } else if (t === 9 && o.onSub) o.onSub(me);
        }
      };
      ws.onclose = function () { var was = me.up; me.up = false; clearInterval(ping); buf = new Uint8Array(0); if (was && o.onDown) o.onDown(me); later(); };
      ws.onerror = function () {};
    }
    me.pub = function (topic, payload, retain) { if (!me.up) return false; send(pkt(48 | (retain ? 1 : 0), str(topic).concat(Array.from(te.encode(payload))))); return true; };
    me.ping = function () { send(new Uint8Array([192, 0])); };
    /* leave a connection that no longer answers and make a new one at once */
    me.kick = function () {
      if (dead) return;
      var old = ws, was = me.up;
      if (old) { old.onopen = old.onmessage = old.onclose = old.onerror = null; send(new Uint8Array([224, 0])); try { old.close(); } catch (e) {} }
      me.up = false; clearInterval(ping); buf = new Uint8Array(0); wait = 1000;
      if (was && o.onDown) o.onDown(me);
      open();
    };
    /* waiting for the next try? Do not wait any longer */
    me.now = function () { if (!dead && !me.up && retry && Date.now() - me.tried > 2000) { wait = 1000; open(); } };
    me.close = function (last) { dead = true; clearInterval(ping); clearTimeout(retry); if (last) last(me); try { send(new Uint8Array([224, 0])); if (ws) ws.close(); } catch (e) {} };
    open();
    return me;
  }

  function newCode() {
    var A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', s = '';
    for (var i = 0; i < 5; i++) s += A[Math.floor(Math.random() * A.length)];
    return s;
  }

  function session(code, opts) {
    opts = opts || {};
    var myId = Math.random().toString(36).slice(2, 10), seq = 0, seen = {}, kept = {}, got = {}, dev = {}, on = {}, ready = false, closed = false, left = false;
    var base = ROOT + code + '/', hello = JSON.stringify({ i: myId, q: 0, v: { r: opts.role || '' } });
    function up() { return relays.filter(function (r) { return r.up; }).length; }
    function status() { if (opts.onStatus) opts.onStatus(up(), BROKERS.length); }
    /* A phone that slept or changed network can keep a dead connection that still looks open, and everything sent into it is lost.
       So each relay has to answer a ping after every message (relays answer in order: an answer means the message arrived).
       No answer: connect again and send what is still missing. `l` tells the others how late a message is */
    function probe(r, ms, ok) {
      if (!r.up) return;
      var t = Date.now(), n = r.bad || 0; r.ping();
      setTimeout(function check() {
        if (closed || !r.up || r.tried > t) return;
        if (r.rx >= t) { if (ok) ok(); r.bad = 0; } else { r.bad = Math.min(2, n + 1); r.kick(); }
      }, ms << n);
    }
    function give(r, key) {
      var k = kept[key], late = Date.now() - k.at;
      if (r.pub(base + key, JSON.stringify(late > 300 ? { i: k.i, q: k.q, at: k.at, l: late, v: k.v } : k), true)) probe(r, 1500, function () { got[r.name + '|' + key] = k.q; });
    }
    function wake() { if (!closed) relays.forEach(function (r) { if (r.up) probe(r, 1200); else r.now(); }); }
    function devs() { dev = {}; Object.keys(on).forEach(function (id) { Object.keys(on[id]).forEach(function (n) { dev[id] = on[id][n]; }); }); if (opts.onDevices) opts.onDevices(Object.assign({}, dev)); }
    function onMsg(topic, payload, retained, r) {
      if (closed || topic.indexOf(base) !== 0) return;
      var key = topic.slice(base.length);
      if (key.indexOf('dev/') === 0) {
        var id = key.slice(4); if (id === myId) { if (!payload && !left) r.pub(base + key, hello, true); return; } // a late goodbye of our own old connection
        var d = null; try { d = payload ? JSON.parse(payload) : null; } catch (e) {}
        on[id] = on[id] || {}; if (d && d.v && d.v.r) on[id][r.name] = d.v.r; else delete on[id][r.name]; // here while any relay still has it
        devs();
        return;
      }
      if (!payload) return;
      var o; try { o = JSON.parse(payload); } catch (e) { return; }
      if (!o || o.i === myId) return;
      var sk = key + '|' + o.i; if (seen[sk] >= o.q) return; seen[sk] = o.q;
      if (!retained && !o.l) delete kept[key]; // theirs is newer than ours
      if (opts.onData) opts.onData(key, o.v, retained ? Math.max(0, Date.now() - (o.at || Date.now())) : Math.max(0, +o.l || 0));
    }
    var relays = BROKERS.map(function (b, k) {
      return Mq({
        name: b.name, url: b.url, user: b.user, pass: b.pass, id: 'gf' + myId + k, sub: base + '#',
        will: { topic: base + 'dev/' + myId, payload: '', retain: true },
        onMsg: onMsg,
        onUp: function (r) {
          r.pub(base + 'dev/' + myId, hello, true);
          Object.keys(kept).forEach(function (key) { if (got[r.name + '|' + key] !== kept[key].q) give(r, key); });
          if (!ready) setTimeout(function () { if (closed || ready) return; ready = true; if (opts.onReady) opts.onReady(); }, opts.wait == null ? 900 : opts.wait);
          status();
        },
        onDown: status
      });
    });
    function bye() { relays.forEach(function (r) { r.pub(base + 'dev/' + myId, '', true); }); }
    window.addEventListener('pagehide', function () { if (!closed) { left = true; bye(); } });
    window.addEventListener('pageshow', function (e) { if (closed || !e.persisted) return; left = false; relays.forEach(function (r) { r.pub(base + 'dev/' + myId, hello, true); }); wake(); });
    window.addEventListener('online', wake);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) wake(); });
    var beat = setInterval(function () { relays.forEach(function (r) { if (r.up) probe(r, 4000); else if (Date.now() - r.tried > 20000) r.kick(); }); }, 8000);
    return {
      id: myId, code: code,
      send: function (key, value) {
        if (closed) return;
        kept[key] = { i: myId, q: ++seq, at: Date.now(), v: value };
        relays.forEach(function (r) { if (r.up) give(r, key); else r.now(); });
      },
      up: up, total: BROKERS.length,
      relays: function () { return relays.map(function (r) { return { name: r.name, up: r.up }; }); },
      devices: function () { return Object.assign({}, dev); },
      ready: function () { return ready; },
      close: function () { if (closed) return; closed = true; clearInterval(beat); relays.forEach(function (r) { r.close(function (x) { x.pub(base + 'dev/' + myId, '', true); }); }); }
    };
  }

  window.GFLink = { session: session, newCode: newCode, brokers: BROKERS.map(function (b) { return b.name; }), relayList: BROKERS, Mq: Mq };
})();

/* G-FORCE 19013 · view counts + dev mode (GFViews)
   Anonymous counters kept on the same free public relays the scorer uses for linking.
   Each page open (once per browser tab session) adds 1 to: total views, views that day (India time)
   and the kind of device (phone / tablet / computer). A browser's first ever visit also adds 1 to
   "unique visitors". Nothing else is sent: no names, no match data, no cookies, no location.
   Counts are approximate: two visits in the very same second can count as one.
   Dev mode is never stored: it lasts only while the panel opened by the secret entry is open.

   GFViews.hit(site)          count this page open ('site', 'scorer' or 'sim') and send a still-here signal while it stays open
   GFViews.check(n, e, m)     Promise<boolean>: is this the dev-mode entry (checked as a SHA-256 hash)
   GFViews.activate()         open the dev panel (until it is closed)
   GFViews.devButton()        removes any old DEV button (dev mode no longer stays on)
   GFViews.panel()            open the dev panel
*/
(function () {
  'use strict';
  if (!window.GFLink || !GFLink.Mq || !GFLink.relayList) return;
  var ROOT = 'gforce19013/stats/v1/v/', DEVK = 'gf-dev';
  var KEYHASH = 'cad51108b846eb07597ef9e9d60783408d7518eddbe6150f91fea109fb0227be';
  var SITES = [['site', 'Website'], ['scorer', 'Scorer'], ['sim', 'Simulator'], ['howto', 'How To'], ['blog', 'Blog'], ['scouter', 'Scouter']];
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  var devOn = false; ls(DEVK, null); /* dev mode is never remembered: only while the panel opened by the secret entry is open */
  function isDev() { return devOn; }
  function day(d) { d = d || new Date(); try { return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }); } catch (e) { return d.toISOString().slice(0, 10); } }
  function devType() { var w = Math.min(window.innerWidth || 1200, (screen && screen.width) || 1200); return w < 700 ? 'phone' : w < 1100 ? 'tablet' : 'desktop'; }
  function num(p) { try { return Math.max(0, Math.floor(+JSON.parse(p).n || 0)); } catch (e) { return 0; } }
  /* The totals can never be less than what the days and the devices add up to, or than what we had already counted */
  var BASE = { site: 544, sim: 165, scorer: 237, howto: 55, blog: 19, scouter: 65 };
  function heal(site, m) {
    var d = 0, v = 0, s = 0; Object.keys(m).forEach(function (k) { if (k.indexOf('d/') === 0) d += m[k]; else if (k.indexOf('dev/') === 0) v += m[k]; else if (k.indexOf('s/') === 0) s += m[k]; });
    m.total = Math.max(m.total || 0, d, v, BASE[site] || 0); if (s) m.secs = Math.max(m.secs || 0, s); return m;
  }
  /* A relay may only be written to once it has told us the numbers it holds. Writing earlier is what used to reset the counts. */
  function reader(done) { var ts = {}, sub = {}; function arm(n) { clearTimeout(ts[n]); ts[n] = setTimeout(function () { done(n); }, 500); }
    return { sub: function (n) { sub[n] = 1; arm(n); }, msg: function (n) { if (sub[n]) arm(n); }, down: function (n) { sub[n] = 0; clearTimeout(ts[n]); } }; }
  function cid() { return 'gfv-' + Math.random().toString(36).slice(2, 10); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- count one view ---------- */
  function hit(site) {
    if (isDev() || !window.WebSocket || !/^[a-z]+$/.test(site)) return; if (/^(localhost|127\.|\[::1\]|$)/.test(location.hostname)) return; /* our own test copies do not count */
    try { presence(site); } catch (e) {}
    try { if (sessionStorage.getItem('gf-v-' + site)) return; sessionStorage.setItem('gf-v-' + site, '1'); } catch (e) {}
    var first = !ls('gf-seen-' + site); if (first) ls('gf-seen-' + site, String(Date.now()));
    var base = ROOT + site + '/', keys = ['total', 'd/' + day(), 'dev/' + devType()].concat(first ? ['uniq'] : []);
    var seen = {}, mine = {}, target = null, planT = null, conns = [], ready = {};
    var rd = reader(function (n) {
      ready[n] = 1; if (target) conns.forEach(push); else if (Object.keys(ready).length === GFLink.relayList.length) plan(); else if (!planT) planT = setTimeout(plan, 1500);
    });
    function plan() { if (target) return; clearTimeout(planT); heal(site, seen); target = {}; keys.forEach(function (k) { target[k] = (seen[k] || 0) + 1; }); conns.forEach(push); }
    function push(c) {
      if (!target || c.sent || !c.up || !ready[c.name]) return; c.sent = true;
      keys.forEach(function (k) { var v = Math.max(target[k], (mine[c.name] && mine[c.name][k]) || 0); c.pub(base + k, JSON.stringify({ n: v, t: Date.now() }), true); });
    }
    GFLink.relayList.forEach(function (b) {
      var c = GFLink.Mq({
        name: b.name, url: b.url, user: b.user, pass: b.pass, id: cid(), sub: base + '#',
        onSub: function () { rd.sub(b.name); }, onDown: function () { rd.down(b.name); delete ready[b.name]; },
        onMsg: function (t, p) {
          var k = t.slice(base.length); if (!ready[b.name]) rd.msg(b.name);
          var n = num(p); mine[b.name] = mine[b.name] || {}; mine[b.name][k] = Math.max(mine[b.name][k] || 0, n);
          if (!target) seen[k] = Math.max(seen[k] || 0, n);
        }
      });
      conns.push(c);
    });
    setTimeout(function () { conns.forEach(function (c) { try { c.close(); } catch (e) {} }); }, 15000);
  }

  /* ---------- who's here now: a small "still here" signal while a page is open ---------- */
  var LIVE = 'gforce19013/stats/v1/live/', me = null;
  function presence(site) {
    if (me || !window.WebSocket || !/^[a-z]+$/.test(site)) return;
    var id = cid().slice(4), topic = LIVE + site + '/' + id, conns = [], tick = null, ready = {}, rd = reader(function (n) { ready[n] = 1; });
    /* time used: seconds this page is open and in view, added to shared counters about once a minute */
    var base = ROOT + site + '/', known = {}, secs = 0, since = document.visibilityState === 'hidden' ? 0 : Date.now();
    function seen() { if (since) { secs += (Date.now() - since) / 1000; since = Date.now(); } }
    function flush() {
      seen(); var add = Math.floor(secs); if (add < 5) return;
      var up = conns.filter(function (c) { return c.up && ready[c.name]; }); if (!up.length) return;
      secs -= add;
      ['secs', 's/' + day()].forEach(function (k) {
        var cur = 0; Object.keys(known).forEach(function (n) { cur = Math.max(cur, known[n][k] || 0); });
        var v = cur + add; up.forEach(function (c) { c.pub(base + k, JSON.stringify({ n: v, t: Date.now() }), true); known[c.name] = known[c.name] || {}; known[c.name][k] = v; });
      });
    }
    function body() { return JSON.stringify({ t: Date.now(), d: devType(), a: document.visibilityState === 'hidden' ? 0 : 1 }); }
    function beat() { conns.forEach(function (c) { if (c.up) c.pub(topic, body(), true); }); }
    function vis() { if (document.visibilityState === 'hidden') { seen(); since = 0; flush(); } else since = Date.now(); beat(); }
    function gone(noTime) { clearInterval(tick); document.removeEventListener('visibilitychange', vis); if (!noTime) flush(); conns.forEach(function (c) { try { if (c.up) c.pub(topic, '', true); c.close(); } catch (e) {} }); conns = []; me = null; }
    GFLink.relayList.forEach(function (b) {
      conns.push(GFLink.Mq({ name: b.name, url: b.url, user: b.user, pass: b.pass, id: cid(), sub: base + '#',
        will: { topic: topic, payload: '', retain: true }, onSub: function () { rd.sub(b.name); }, onDown: function () { rd.down(b.name); delete ready[b.name]; }, onUp: function (c) { c.pub(topic, body(), true); },
        onMsg: function (t, p) { var k = t.slice(base.length); if (!ready[b.name]) rd.msg(b.name); if (k !== 'secs' && k.indexOf('s/') !== 0) return; known[b.name] = known[b.name] || {}; known[b.name][k] = Math.max(known[b.name][k] || 0, num(p)); } }));
    });
    var n = 0; tick = setInterval(function () { beat(); if (++n % 3 === 0) flush(); }, 20000);
    document.addEventListener('visibilitychange', vis);
    window.addEventListener('pagehide', function () { gone(); });
    me = { site: site, id: id, stop: function () { gone(true); } };
  }

  /* ---------- read every counter + who's online (dev panel) ---------- */
  function watch(cb) {
    var data = {}, live = {}, byRelay = {}, conns = [], t = null;
    function fire() { clearTimeout(t); t = setTimeout(function () { if (conns.some(function (c) { return c.up; })) Object.keys(data).forEach(function (s) { heal(s, data[s]); }); cb(data, conns.filter(function (c) { return c.up; }).length, conns.length, live); }, 120); }
    GFLink.relayList.forEach(function (b) {
      conns.push(GFLink.Mq({
        name: b.name, url: b.url, user: b.user, pass: b.pass, id: cid(), sub: 'gforce19013/stats/v1/#',
        onUp: fire, onDown: fire,
        onMsg: function (topic, p) {
          if (topic.indexOf(LIVE) === 0) {
            var r = topic.slice(LIVE.length).split('/'); if (r.length !== 2) return;
            var o = null; try { o = p ? JSON.parse(p) : null; } catch (e) {}
            var S = byRelay[r[0]] = byRelay[r[0]] || {}, R = S[r[1]] = S[r[1]] || {};
            if (o && o.t) R[b.name] = o; else delete R[b.name];
            /* a person counts as here while any relay still has them */
            var best = null; Object.keys(R).forEach(function (n) { if (!best || R[n].t > best.t) best = R[n]; });
            live[r[0]] = live[r[0]] || {}; if (best) live[r[0]][r[1]] = best; else { delete live[r[0]][r[1]]; delete S[r[1]]; }
            fire(); return;
          }
          if (topic.indexOf(ROOT) !== 0) return;
          var rest = topic.slice(ROOT.length), i = rest.indexOf('/'); if (i < 0) return;
          var site = rest.slice(0, i), k = rest.slice(i + 1), n = num(p);
          data[site] = data[site] || {}; data[site][k] = Math.max(data[site][k] || 0, n); fire();
        }
      }));
    });
    fire();
    var tk = setInterval(fire, 5000); /* so people who left without a goodbye drop off */
    return function () { clearInterval(tk); conns.forEach(function (c) { try { c.close(); } catch (e) {} }); };
  }

  /* ---------- dev mode ---------- */
  function sha256s(str) { /* small synchronous SHA-256, so the check is ready the instant the form is sent */
    var b = window.TextEncoder ? Array.from(new TextEncoder().encode(str)) : unescape(encodeURIComponent(str)).split('').map(function (c) { return c.charCodeAt(0); });
    var K = [], H = [], i, j, p = 2, n = 0;
    function fr(x) { return ((x - Math.floor(x)) * 4294967296) | 0; }
    while (n < 64) { for (j = 2; j * j <= p; j++) if (p % j === 0) break; if (j * j > p) { if (n < 8) H[n] = fr(Math.pow(p, 1 / 2)); K[n++] = fr(Math.pow(p, 1 / 3)); } p++; }
    var l = b.length * 8; b.push(0x80); while (b.length % 64 !== 56) b.push(0);
    for (i = 7; i >= 0; i--) b.push(i > 3 ? 0 : (l >>> (i * 8)) & 255);
    function r(x, c) { return (x >>> c) | (x << (32 - c)); }
    for (i = 0; i < b.length; i += 64) {
      var w = [], a = H.slice(0);
      for (j = 0; j < 64; j++) {
        if (j < 16) w[j] = (b[i + j * 4] << 24) | (b[i + j * 4 + 1] << 16) | (b[i + j * 4 + 2] << 8) | b[i + j * 4 + 3];
        else w[j] = (r(w[j - 2], 17) ^ r(w[j - 2], 19) ^ (w[j - 2] >>> 10)) + w[j - 7] + (r(w[j - 15], 7) ^ r(w[j - 15], 18) ^ (w[j - 15] >>> 3)) + w[j - 16] | 0;
        var t1 = a[7] + (r(a[4], 6) ^ r(a[4], 11) ^ r(a[4], 25)) + ((a[4] & a[5]) ^ (~a[4] & a[6])) + K[j] + w[j] | 0;
        var t2 = (r(a[0], 2) ^ r(a[0], 13) ^ r(a[0], 22)) + ((a[0] & a[1]) ^ (a[0] & a[2]) ^ (a[1] & a[2])) | 0;
        a = [t1 + t2 | 0, a[0], a[1], a[2], a[3] + t1 | 0, a[4], a[5], a[6]];
      }
      for (j = 0; j < 8; j++) H[j] = H[j] + a[j] | 0;
    }
    return H.map(function (x) { return ('0000000' + (x >>> 0).toString(16)).slice(-8); }).join('');
  }
  function checkNow(n, e, m) {
    try { return sha256s([n, e, m].map(function (x) { return String(x || '').trim().toLowerCase(); }).join('|')) === KEYHASH; } catch (x) { return false; }
  }
  function check(n, e, m) {
    var s = [n, e, m].map(function (x) { return String(x || '').trim().toLowerCase(); }).join('|');
    if (!window.crypto || !crypto.subtle || !window.TextEncoder) return Promise.resolve(false);
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (h) {
      return Array.from(new Uint8Array(h)).map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join('') === KEYHASH;
    }, function () { return false; });
  }
  var CSS = '#gfdevb{display:none}' +
    '#gfdev{position:fixed;inset:0;z-index:2147483001;background:radial-gradient(1200px 600px at 15% -10%,rgba(212,255,26,.16),transparent 60%),radial-gradient(900px 500px at 110% 110%,rgba(80,170,255,.12),transparent 60%),rgba(4,5,5,.88);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;padding:14px;font:15px/1.4 "Space Grotesk",system-ui,-apple-system,Segoe UI,sans-serif;color:#f4f4ee;animation:gxin .35s ease}' +
    '@keyframes gxin{from{opacity:0;transform:scale(.985)}to{opacity:1;transform:none}}' +
    '#gfdev *{box-sizing:border-box}#gfdev .gxp{position:relative;background:linear-gradient(180deg,#121211,#0c0c0b);border:1px solid #2a2a27;border-radius:26px;padding:22px;width:min(1120px,100%);max-height:95vh;overflow:auto;box-shadow:0 40px 120px rgba(0,0,0,.7),inset 0 1px 0 rgba(255,255,255,.04)}' +
    '#gfdev .gxp:before{content:"";position:absolute;inset:0;border-radius:26px;pointer-events:none;background-image:linear-gradient(rgba(255,255,255,.025) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.025) 1px,transparent 1px);background-size:28px 28px;mask-image:linear-gradient(180deg,#000,transparent 70%);-webkit-mask-image:linear-gradient(180deg,#000,transparent 70%)}' +
    '#gfdev h2{margin:0;font:400 clamp(28px,4.4vw,44px)/1 Anton,Impact,sans-serif;letter-spacing:.02em;text-transform:uppercase}#gfdev h2 b{font-weight:400;background:linear-gradient(90deg,#d4ff1a,#7dffb0);-webkit-background-clip:text;background-clip:text;color:transparent}' +
    '#gfdev .gxtop{position:relative;display:flex;align-items:center;gap:12px;flex-wrap:wrap;justify-content:space-between}' +
    '#gfdev .gxst{display:inline-flex;align-items:center;gap:8px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#bdbdb4;background:#161615;border:1px solid #2a2a27;border-radius:99px;padding:7px 12px}#gfdev .gxst i{width:8px;height:8px;border-radius:50%;background:#ff6b6b}#gfdev .gxst.on i{background:#d4ff1a;box-shadow:0 0 0 0 rgba(212,255,26,.7);animation:gxp 1.6s infinite}' +
    '@keyframes gxp{0%{box-shadow:0 0 0 0 rgba(212,255,26,.6)}70%{box-shadow:0 0 0 10px rgba(212,255,26,0)}100%{box-shadow:0 0 0 0 rgba(212,255,26,0)}}' +
    '#gfdev .gxhero{position:relative;display:grid;grid-template-columns:1.2fr 1fr 1fr 1fr;gap:12px;margin-top:18px}' +
    '#gfdev .gxbig{border-radius:20px;padding:18px 20px;background:#151514;border:1px solid #262624;overflow:hidden;position:relative}' +
    '#gfdev .gxbig.live{background:linear-gradient(135deg,rgba(212,255,26,.18),rgba(212,255,26,.03) 60%),#141413;border-color:rgba(212,255,26,.45)}' +
    '#gfdev .gxbig small{display:flex;align-items:center;gap:8px;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#a9a9a0}#gfdev .gxbig.live small{color:#d4ff1a}' +
    '#gfdev .gxdot{width:10px;height:10px;border-radius:50%;background:#d4ff1a;animation:gxp 1.4s infinite}' +
    '#gfdev .gxbig b{display:block;font:400 clamp(52px,8vw,84px)/1 Anton,Impact,sans-serif;margin-top:6px;font-variant-numeric:tabular-nums}' +
    '#gfdev .gxbig .gxsub{font-size:13px;color:#a9a9a0;margin-top:4px}#gfdev .gxchips{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}#gfdev .gxchips span{font-size:12px;background:rgba(0,0,0,.35);border:1px solid #2c2c29;border-radius:99px;padding:4px 10px}#gfdev .gxchips span b{font:700 12px system-ui;display:inline;margin:0;color:#d4ff1a}' +
    '#gfdev .gxmain{position:relative;display:grid;grid-template-columns:1fr 300px;gap:12px;margin-top:12px}' +
    '#gfdev .gxg{display:grid;gap:12px}' +
    '#gfdev .gxc{background:#151514;border:1px solid #262624;border-radius:20px;padding:16px;transition:border-color .3s}#gfdev .gxc.ping{border-color:#d4ff1a}' +
    '#gfdev .gxbig b[data-k="all:hrs"]{font-size:clamp(38px,4.6vw,60px);white-space:nowrap;margin-top:12px}' +
    '#gfdev .gxtime{font-size:12.5px;color:#a9a9a0;margin:-4px 0 10px}#gfdev .gxtime b{color:#7dffb0;font-weight:700}' +
    '#gfdev .gxch{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}#gfdev .gxch h3{margin:0;font:400 22px/1 Anton,Impact,sans-serif;letter-spacing:.04em;text-transform:uppercase}' +
    '#gfdev .gxon{font-size:12px;border-radius:99px;padding:5px 10px;background:#1e1e1c;color:#8c8c84;display:inline-flex;align-items:center;gap:6px}#gfdev .gxon i{width:7px;height:7px;border-radius:50%;background:#55554f}#gfdev .gxon.y{background:rgba(212,255,26,.13);color:#d4ff1a}#gfdev .gxon.y i{background:#d4ff1a;animation:gxp 1.4s infinite}' +
    '#gfdev .gxn{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}#gfdev .gxn div{background:#0e0e0d;border:1px solid #1f1f1d;border-radius:14px;padding:10px 12px}#gfdev .gxn b{display:block;font:400 30px/1.05 Anton,Impact,sans-serif;font-variant-numeric:tabular-nums;transition:color .4s}#gfdev .gxn b.up{color:#d4ff1a}#gfdev .gxn span{font-size:10.5px;color:#8f8f87;text-transform:uppercase;letter-spacing:.1em}' +
    '#gfdev .gxchart{position:relative;margin:12px 0 2px;height:92px}#gfdev .gxchart svg{width:100%;height:100%;display:block;overflow:visible}#gfdev .gxax{display:flex;justify-content:space-between;font-size:11px;color:#6f6f68;margin-top:4px}' +
    '#gfdev .gxdv{margin-top:12px}#gfdev .gxbar{display:flex;height:8px;border-radius:99px;overflow:hidden;background:#1f1f1d}#gfdev .gxbar i{display:block;height:100%;transition:width .6s}#gfdev .gxleg{display:flex;gap:12px;flex-wrap:wrap;font-size:12px;color:#a9a9a0;margin-top:7px}#gfdev .gxleg em{font-style:normal;display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:5px}#gfdev .gxleg b{color:#f4f4ee}' +
    '#gfdev .gxfeed{background:#151514;border:1px solid #262624;border-radius:20px;padding:16px;display:flex;flex-direction:column;min-height:240px}#gfdev .gxfeed h3{margin:0 0 10px;font:400 22px/1 Anton,Impact,sans-serif;text-transform:uppercase;letter-spacing:.04em}' +
    '#gfdev .gxfeed ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;overflow:auto;max-height:520px}#gfdev .gxfeed li{display:flex;gap:10px;align-items:flex-start;font-size:13px;background:#0e0e0d;border:1px solid #1f1f1d;border-radius:12px;padding:8px 10px;animation:gxli .45s ease}#gfdev .gxfeed li span{flex:1}#gfdev .gxfeed li time{color:#6f6f68;font-size:11px;white-space:nowrap}' +
    '#gfdev .gxfeed li.in{border-color:rgba(212,255,26,.35)}#gfdev .gxfeed li.v{border-color:rgba(125,200,255,.3)}#gfdev .gxfeed .gxempty{color:#6f6f68;font-size:13px}' +
    '@keyframes gxli{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}' +
    '#gfdev .gxextra{position:relative;margin-top:12px}#gfdev .gxft{position:relative;display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;align-items:center;justify-content:space-between}' +
    '#gfdev button.gxpri{font:700 14px system-ui,sans-serif;border-radius:99px;padding:12px 20px;cursor:pointer;border:0;background:#d4ff1a;color:#0b0f00}#gfdev .gxnote{color:#6f6f68;font-size:12px;margin:0;max-width:640px}' +
    '@media (max-width:900px){#gfdev .gxmain{grid-template-columns:1fr}#gfdev .gxhero{grid-template-columns:1fr 1fr 1fr}#gfdev .gxbig.live{grid-column:1/-1}}' +
    '@media (max-width:560px){#gfdev .gxp{padding:16px;border-radius:20px}#gfdev .gxn{grid-template-columns:repeat(2,1fr)}}' +
    '@media (prefers-reduced-motion:reduce){#gfdev *{animation:none!important;transition:none!important}}';
  function style() { if (!document.getElementById('gfdevcss')) { var s = document.createElement('style'); s.id = 'gfdevcss'; s.textContent = CSS; document.head.appendChild(s); } }
  function devButton() { var b = document.getElementById('gfdevb'); if (b) b.remove(); }
  var stop = null, FRESH = 60000;
  var DEVN = { phone: 'phone', tablet: 'tablet', desktop: 'computer' }, DEVC = { phone: '#d4ff1a', tablet: '#7dffb0', desktop: '#6fb8ff' };
  function ago(t) { var s = Math.max(0, Math.round((Date.now() - t) / 1000)); return s < 5 ? 'just now' : s < 60 ? s + 's ago' : s < 3600 ? Math.floor(s / 60) + 'm ago' : Math.floor(s / 3600) + 'h ago'; }
  /* animated numbers: each <b data-k> counts up to its new value */
  function hrs(m) { m = Math.round(m); return m < 60 ? m + ' min' : (m / 60).toFixed(m < 600 ? 1 : 0) + ' h'; }
  function setNum(root, k, v, fmt) {
    var el = root.querySelector('[data-k="' + k + '"]'); if (!el) return;
    var from = +el.getAttribute('data-v') || 0; if (from === v && el.textContent !== '' && el.textContent !== '–') return;
    el.setAttribute('data-v', v);
    if (v > from && el.textContent !== '–') { el.classList.add('up'); setTimeout(function () { el.classList.remove('up'); }, 1400); }
    var t0 = performance.now(), dur = Math.min(900, 250 + Math.abs(v - from) * 40);
    (function step(t) { var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); var x = from + (v - from) * e; el.textContent = fmt ? fmt(x) : Math.round(x).toLocaleString('en-IN'); if (p < 1) requestAnimationFrame(step); })(t0);
  }
  function chart(days, gid) {
    var mx = 1, W = 300, H = 92, n = days.length, pts = [];
    days.forEach(function (x) { mx = Math.max(mx, x[1]); });
    days.forEach(function (x, i) { pts.push([+(i / (n - 1) * W).toFixed(1), +(H - 6 - x[1] / mx * (H - 14)).toFixed(1)]); });
    var line = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0] + ' ' + p[1]; }).join(' ');
    var last = pts[n - 1];
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-label="Views per day, last 30 days"><defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d4ff1a" stop-opacity=".45"/><stop offset="1" stop-color="#d4ff1a" stop-opacity="0"/></linearGradient></defs>' +
      [.25, .5, .75].map(function (f) { return '<line x1="0" x2="' + W + '" y1="' + (H * f) + '" y2="' + (H * f) + '" stroke="#232321" stroke-width="1" vector-effect="non-scaling-stroke"/>'; }).join('') +
      '<path d="' + line + ' L' + W + ' ' + H + ' L0 ' + H + ' Z" fill="url(#' + gid + ')"/><path d="' + line + '" fill="none" stroke="#d4ff1a" stroke-width="2.2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>' +
      days.map(function (x, i) { return '<rect x="' + (pts[i][0] - W / n / 2) + '" y="0" width="' + (W / n) + '" height="' + H + '" fill="transparent"><title>' + x[0] + ': ' + x[1] + ' view' + (x[1] === 1 ? '' : 's') + '</title></rect>'; }).join('') +
      '<circle cx="' + last[0] + '" cy="' + last[1] + '" r="3.5" fill="#d4ff1a" vector-effect="non-scaling-stroke"/></svg>';
  }
  function panel(opts) {
    opts = opts || {}; style();
    var old = document.getElementById('gfdev'); if (old) old.remove();
    var el = document.createElement('div'); el.id = 'gfdev'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Dev mode');
    var cards = SITES.map(function (s) {
      return '<div class="gxc" data-site="' + s[0] + '"><div class="gxch"><h3>' + s[1] + '</h3><span class="gxon" data-on><i></i><span>0 online</span></span></div><div class="gxtime" data-time>Time used: –</div><div class="gxn">' +
        '<div><b data-k="' + s[0] + ':total">–</b><span>Total views</span></div><div><b data-k="' + s[0] + ':uniq">–</b><span>Unique visitors</span></div>' +
        '<div><b data-k="' + s[0] + ':today">–</b><span>Today</span></div><div><b data-k="' + s[0] + ':wk">–</b><span>Last 7 days</span></div></div>' +
        '<div class="gxchart" data-chart></div><div class="gxax"><span data-ax0></span><span data-axm></span><span>Today</span></div>' +
        '<div class="gxdv"><div class="gxbar" data-bar></div><div class="gxleg" data-leg></div></div></div>';
    }).join('');
    el.innerHTML = '<div class="gxp"><div class="gxtop"><h2>G-FORCE <b>dev mode</b></h2><span class="gxst" id="gfdevst"><i></i><span>Connecting…</span></span></div>' +
      '<div class="gxhero"><div class="gxbig live"><small><span class="gxdot"></span>Online right now</small><b data-k="all:live">0</b><div class="gxsub" data-livesub>Waiting for the relays…</div><div class="gxchips" data-livechips></div></div>' +
      '<div class="gxbig"><small>Views today · all</small><b data-k="all:today">–</b><div class="gxsub" data-todaysub>&nbsp;</div></div>' +
      '<div class="gxbig"><small>All-time views</small><b data-k="all:total">–</b><div class="gxsub" data-totalsub>&nbsp;</div></div>' +
      '<div class="gxbig"><small>Hours used · all devices</small><b data-k="all:hrs">–</b><div class="gxsub" data-hrssub>&nbsp;</div></div></div>' +
      '<div class="gxmain"><div class="gxg">' + cards + '</div><div class="gxfeed"><h3>Live activity</h3><ol data-feed><li class="gxempty" style="border:0;background:none;padding:0">Things will appear here as people open, leave and view the pages.</li></ol></div></div>' +
      '<div class="gxextra" data-extra>' + (opts.extra || '') + '</div>' +
      '<div class="gxft"><p class="gxnote">Live from the free public relays (EMQX, HiveMQ, shiftr.io). Anonymous and approximate: each browser tab counts as one view; “online” means a page sent a still-here signal in the last minute (it sends one every 20 s). Hours used = time pages were open and in view, on every device, added up about once a minute. Days are India time. Dev mode ends when you close this panel.</p><button class="gxpri" data-x="close">Close and exit dev mode</button></div></div>';
    document.body.appendChild(el);
    var feed = el.querySelector('[data-feed]'), feedN = 0, settled = false, prevTot = {}, prevLive = {};
    setTimeout(function () { settled = true; }, 4000);
    function log(cls, txt) {
      if (!settled) return;
      if (!feedN) feed.innerHTML = '';
      var li = document.createElement('li'); li.className = cls; li.setAttribute('data-t', Date.now());
      li.innerHTML = '<span>' + txt + '</span><time>just now</time>'; feed.insertBefore(li, feed.firstChild); feedN++;
      while (feed.children.length > 40) feed.removeChild(feed.lastChild);
    }
    var agoT = setInterval(function () { [].forEach.call(feed.querySelectorAll('li[data-t]'), function (li) { li.querySelector('time').textContent = ago(+li.getAttribute('data-t')); }); }, 5000);
    function paint(data, up, total, live) {
      if (!document.body.contains(el)) return;
      live = live || {}; var now = Date.now(), today = day(), mine = 0, allLive = 0, looking = 0, allToday = 0, allTotal = 0, allMin = 0, todayMin = 0, chips = [], perMin = [];
      var st = el.querySelector('#gfdevst'); st.className = 'gxst' + (up ? ' on' : ''); st.lastChild.textContent = up ? 'Live · ' + up + '/' + total + ' relays' : 'Connecting…';
      SITES.forEach(function (s, si) {
        var k = s[0], d = data[k] || {}, c = el.querySelector('[data-site="' + k + '"]');
        var L = live[k] || {}, on = 0, act = 0, cur = {};
        Object.keys(L).forEach(function (id) { var o = L[id]; if (o && now - o.t < FRESH) { on++; if (o.a) act++; cur[id] = o; } });
        Object.keys(cur).forEach(function (id) { if (!prevLive[k] || !prevLive[k][id]) log('in', '<b>Someone opened the ' + s[1] + '</b> on a ' + (DEVN[cur[id].d] || 'device')); });
        if (prevLive[k]) Object.keys(prevLive[k]).forEach(function (id) { if (!cur[id]) log('', 'Someone left the ' + s[1]); });
        prevLive[k] = cur;
        if (prevTot[k] !== undefined && (d.total || 0) > prevTot[k]) { log('v', '+' + ((d.total || 0) - prevTot[k]) + ' view on the ' + s[1] + ' · now ' + (d.total || 0).toLocaleString('en-IN')); c.classList.add('ping'); setTimeout(function () { c.classList.remove('ping'); }, 1500); }
        if (up) prevTot[k] = d.total || 0;
        if (me && cur[me.id]) mine++; allLive += on; looking += act; if (on) chips.push('<span>' + s[1] + ' <b>' + on + '</b></span>');
        var days = [], wk = 0, mo = 0;
        for (var i = 29; i >= 0; i--) { var dt = day(new Date(now - i * 864e5)), v = d['d/' + dt] || 0; days.push([dt, v]); if (i < 7) wk += v; mo += v; }
        allToday += d['d/' + today] || 0; allTotal += d.total || 0;
        var sm = (d.secs || 0) / 60, tm = (d['s/' + today] || 0) / 60; allMin += sm; todayMin += tm; perMin.push(s[1] + ' ' + hrs(sm));
        c.querySelector('[data-time]').innerHTML = 'Time used: <b>' + hrs(sm) + '</b> in total · <b>' + hrs(tm) + '</b> today';
        setNum(c, k + ':total', d.total || 0); setNum(c, k + ':uniq', d.uniq || 0); setNum(c, k + ':today', d['d/' + today] || 0); setNum(c, k + ':wk', wk);
        var sig = days.map(function (x) { return x[1]; }).join(',');
        var ch = c.querySelector('[data-chart]'); if (ch.getAttribute('data-sig') !== sig) { ch.setAttribute('data-sig', sig); ch.innerHTML = chart(days, 'gxg' + si); }
        c.querySelector('[data-ax0]').textContent = days[0][0].slice(5); c.querySelector('[data-axm]').textContent = '30 days · ' + mo.toLocaleString('en-IN') + ' views';
        var pill = c.querySelector('[data-on]'); pill.className = 'gxon' + (on ? ' y' : ''); pill.lastChild.textContent = on + ' online';
        var dv = ['phone', 'tablet', 'desktop'], sum = 0; dv.forEach(function (x) { sum += d['dev/' + x] || 0; });
        c.querySelector('[data-bar]').innerHTML = dv.map(function (x) { return '<i style="width:' + (sum ? (d['dev/' + x] || 0) / sum * 100 : 0) + '%;background:' + DEVC[x] + '"></i>'; }).join('');
        c.querySelector('[data-leg]').innerHTML = dv.map(function (x) { return '<span><em style="background:' + DEVC[x] + '"></em>' + { phone: 'Phones', tablet: 'Tablets', desktop: 'Computers' }[x] + ' <b>' + (d['dev/' + x] || 0) + '</b></span>'; }).join('');
      });
      setNum(el, 'all:live', allLive); setNum(el, 'all:today', allToday); setNum(el, 'all:total', allTotal); setNum(el, 'all:hrs', allMin, hrs);
      el.querySelector('[data-hrssub]').textContent = hrs(todayMin) + ' today · ' + perMin.join(' · ');
      el.querySelector('[data-livesub]').textContent = up ? (allLive ? (mine ? 'You' + (allLive > mine ? ' + ' + (allLive - mine) + ' other' + (allLive - mine > 1 ? 's' : '') : ' only') + ' · ' : '') + looking + ' looking at the page · ' + (allLive - looking) + ' in another tab' : 'Nobody is on right now') : 'Waiting for the relays…';
      el.querySelector('[data-livechips]').innerHTML = chips.join('');
      el.querySelector('[data-todaysub]').textContent = 'Website, scorer, simulator, How To, blog and scouter';
      el.querySelector('[data-totalsub]').textContent = SITES.map(function (s) { return s[1] + ' ' + ((data[s[0]] || {}).total || 0).toLocaleString('en-IN'); }).join(' · ');
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    function close() { devOn = false; clearInterval(agoT); if (stop) { stop(); stop = null; } document.removeEventListener('keydown', onKey); if (el.parentNode) el.remove(); if (opts.onClose) try { opts.onClose(); } catch (e) {} }
    el.addEventListener('click', function (e) { var x = e.target.getAttribute && e.target.getAttribute('data-x'); if (e.target === el || x === 'close') close(); });
    document.addEventListener('keydown', onKey);
    if (opts.onMount) try { opts.onMount(el.querySelector('[data-extra]'), close); } catch (e) {}
    if (stop) stop(); stop = watch(paint);
    return close;
  }
  function activate(opts) { devOn = true; return panel(opts); }

  /* any <form data-gfdev> with fields gn, ge, gc (name, email, code) opens dev mode, e.g. in the scorer */
  document.addEventListener('submit', function (ev) {
    var f = ev.target; if (!f || !f.getAttribute || f.getAttribute('data-gfdev') === null) return;
    ev.preventDefault(); var el = f.elements, msg = f.querySelector('[data-gfmsg]');
    var ok = el.gn && el.ge && el.gc && checkNow(el.gn.value, el.ge.value, el.gc.value);
    if (ok) { f.reset(); if (msg) msg.textContent = ''; activate(); return; }
    if (msg) { msg.textContent = 'Checking…'; setTimeout(function () { msg.textContent = 'Not recognised.'; }, 900); }
  }, true);
  window.GFViews = { hit: hit, check: check, checkNow: checkNow, activate: activate, devButton: devButton, panel: panel, isDev: isDev, watch: watch };
})();
