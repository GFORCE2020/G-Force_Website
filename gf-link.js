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
    var ws = null, me = { up: false, name: o.name }, buf = new Uint8Array(0), ping = null, wait = 1000, dead = false;
    var te = new TextEncoder(), td = new TextDecoder();
    function str(s) { var b = te.encode(s); return [b.length >> 8, b.length & 255].concat(Array.from(b)); }
    function bin(b) { return [b.length >> 8, b.length & 255].concat(Array.from(b)); }
    function pkt(h, body) {
      var n = body.length, len = [];
      do { var d = n % 128; n = Math.floor(n / 128); len.push(n > 0 ? d | 128 : d); } while (n > 0);
      return new Uint8Array([h].concat(len, body));
    }
    function send(p) { try { if (ws && ws.readyState === 1) ws.send(p); } catch (e) {} }
    function later() { if (dead) return; setTimeout(open, wait); wait = Math.min(wait * 2, 15000); }
    function open() {
      if (dead) return;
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
            if (o.onMsg) o.onMsg(topic, td.decode(body.subarray(off)), !!(fb & 1));
          }
        }
      };
      ws.onclose = function () { var was = me.up; me.up = false; clearInterval(ping); buf = new Uint8Array(0); if (was && o.onDown) o.onDown(me); later(); };
      ws.onerror = function () {};
    }
    me.pub = function (topic, payload, retain) { if (!me.up) return false; send(pkt(48 | (retain ? 1 : 0), str(topic).concat(Array.from(te.encode(payload))))); return true; };
    me.close = function (last) { dead = true; clearInterval(ping); if (last) last(me); try { send(new Uint8Array([224, 0])); if (ws) ws.close(); } catch (e) {} };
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
    var myId = Math.random().toString(36).slice(2, 10), seq = 0, seen = {}, kept = {}, dev = {}, ready = false, closed = false;
    var base = ROOT + code + '/', hello = JSON.stringify({ i: myId, q: 0, v: { r: opts.role || '' } });
    function up() { return relays.filter(function (r) { return r.up; }).length; }
    function status() { if (opts.onStatus) opts.onStatus(up(), BROKERS.length); }
    function onMsg(topic, payload, retained) {
      if (closed || topic.indexOf(base) !== 0) return;
      var key = topic.slice(base.length);
      if (key.indexOf('dev/') === 0) {
        var id = key.slice(4); if (id === myId) return;
        var d = null; try { d = payload ? JSON.parse(payload) : null; } catch (e) {}
        if (d && d.v && d.v.r) dev[id] = d.v.r; else delete dev[id];
        if (opts.onDevices) opts.onDevices(Object.assign({}, dev));
        return;
      }
      if (!payload) return;
      var o; try { o = JSON.parse(payload); } catch (e) { return; }
      if (!o || o.i === myId) return;
      var sk = key + '|' + o.i; if (seen[sk] >= o.q) return; seen[sk] = o.q;
      if (opts.onData) opts.onData(key, o.v, retained ? Math.max(0, Date.now() - (o.at || Date.now())) : 0);
    }
    var relays = BROKERS.map(function (b, k) {
      return Mq({
        name: b.name, url: b.url, user: b.user, pass: b.pass, id: 'gf' + myId + k, sub: base + '#',
        will: { topic: base + 'dev/' + myId, payload: '', retain: true },
        onMsg: onMsg,
        onUp: function (r) {
          r.pub(base + 'dev/' + myId, hello, true);
          Object.keys(kept).forEach(function (key) { r.pub(base + key, kept[key], true); });
          if (!ready) setTimeout(function () { if (closed || ready) return; ready = true; if (opts.onReady) opts.onReady(); }, opts.wait == null ? 900 : opts.wait);
          status();
        },
        onDown: status
      });
    });
    function bye() { relays.forEach(function (r) { r.pub(base + 'dev/' + myId, '', true); }); }
    window.addEventListener('pagehide', function () { if (!closed) bye(); });
    return {
      id: myId, code: code,
      send: function (key, value) {
        if (closed) return;
        var p = JSON.stringify({ i: myId, q: ++seq, at: Date.now(), v: value });
        kept[key] = p;
        relays.forEach(function (r) { r.pub(base + key, p, true); });
      },
      up: up, total: BROKERS.length,
      relays: function () { return relays.map(function (r) { return { name: r.name, up: r.up }; }); },
      devices: function () { return Object.assign({}, dev); },
      ready: function () { return ready; },
      close: function () { if (closed) return; closed = true; relays.forEach(function (r) { r.close(function (x) { x.pub(base + 'dev/' + myId, '', true); }); }); }
    };
  }

  window.GFLink = { session: session, newCode: newCode, brokers: BROKERS.map(function (b) { return b.name; }), Mq: Mq };
})();
