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

  window.GFLink = { session: session, newCode: newCode, brokers: BROKERS.map(function (b) { return b.name; }), relayList: BROKERS, Mq: Mq };
})();

/* G-FORCE 19013 · view counts + dev mode (GFViews)
   Anonymous counters kept on the same free public relays the scorer uses for linking.
   Each page open (once per browser tab session) adds 1 to: total views, views that day (India time)
   and the kind of device (phone / tablet / computer). A browser's first ever visit also adds 1 to
   "unique visitors". Nothing else is sent: no names, no match data, no cookies, no location.
   Counts are approximate: two visits in the very same second can count as one.
   Dev mode is never stored: it lasts only while the panel opened by the secret entry is open.

   GFViews.hit(site)          count this page open ('site' or 'scorer')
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
  var SITES = [['site', 'Website'], ['scorer', 'Scorer']];
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  var devOn = false; ls(DEVK, null); /* dev mode is never remembered: only while the panel opened by the secret entry is open */
  function isDev() { return devOn; }
  function day(d) { d = d || new Date(); try { return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }); } catch (e) { return d.toISOString().slice(0, 10); } }
  function devType() { var w = Math.min(window.innerWidth || 1200, (screen && screen.width) || 1200); return w < 700 ? 'phone' : w < 1100 ? 'tablet' : 'desktop'; }
  function num(p) { try { return Math.max(0, Math.floor(+JSON.parse(p).n || 0)); } catch (e) { return 0; } }
  function cid() { return 'gfv-' + Math.random().toString(36).slice(2, 10); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- count one view ---------- */
  function hit(site) {
    if (isDev() || !window.WebSocket || !/^[a-z]+$/.test(site)) return;
    try { if (sessionStorage.getItem('gf-v-' + site)) return; sessionStorage.setItem('gf-v-' + site, '1'); } catch (e) {}
    var first = !ls('gf-seen-' + site); if (first) ls('gf-seen-' + site, String(Date.now()));
    var base = ROOT + site + '/', keys = ['total', 'd/' + day(), 'dev/' + devType()].concat(first ? ['uniq'] : []);
    var seen = {}, mine = {}, target = null, planT = null, conns = [];
    function plan() { target = {}; keys.forEach(function (k) { target[k] = (seen[k] || 0) + 1; }); conns.forEach(push); }
    function push(c) {
      if (!target || c.sent || !c.up) return; c.sent = true;
      keys.forEach(function (k) { var v = Math.max(target[k], (mine[c.name] && mine[c.name][k]) || 0); c.pub(base + k, JSON.stringify({ n: v, t: Date.now() }), true); });
    }
    GFLink.relayList.forEach(function (b) {
      var c = GFLink.Mq({
        name: b.name, url: b.url, user: b.user, pass: b.pass, id: cid(), sub: base + '#',
        onUp: function (me) { if (target) setTimeout(function () { push(me); }, 700); else if (!planT) planT = setTimeout(plan, 1500); },
        onMsg: function (t, p) {
          var k = t.slice(base.length); if (keys.indexOf(k) < 0) return;
          var n = num(p); mine[b.name] = mine[b.name] || {}; mine[b.name][k] = Math.max(mine[b.name][k] || 0, n);
          if (!target) seen[k] = Math.max(seen[k] || 0, n);
        }
      });
      conns.push(c);
    });
    setTimeout(function () { conns.forEach(function (c) { try { c.close(); } catch (e) {} }); }, 15000);
  }

  /* ---------- read every counter (dev panel) ---------- */
  function watch(cb) {
    var data = {}, conns = [], t = null;
    function fire() { clearTimeout(t); t = setTimeout(function () { cb(data, conns.filter(function (c) { return c.up; }).length, conns.length); }, 150); }
    GFLink.relayList.forEach(function (b) {
      conns.push(GFLink.Mq({
        name: b.name, url: b.url, user: b.user, pass: b.pass, id: cid(), sub: ROOT + '#',
        onUp: fire, onDown: fire,
        onMsg: function (topic, p) {
          var rest = topic.slice(ROOT.length), i = rest.indexOf('/'); if (i < 0) return;
          var site = rest.slice(0, i), k = rest.slice(i + 1), n = num(p);
          data[site] = data[site] || {}; data[site][k] = Math.max(data[site][k] || 0, n); fire();
        }
      }));
    });
    fire();
    return function () { conns.forEach(function (c) { try { c.close(); } catch (e) {} }); };
  }

  /* ---------- dev mode ---------- */
  function check(n, e, m) {
    var s = [n, e, m].map(function (x) { return String(x || '').trim().toLowerCase(); }).join('|');
    if (!window.crypto || !crypto.subtle || !window.TextEncoder) return Promise.resolve(false);
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (h) {
      return Array.from(new Uint8Array(h)).map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join('') === KEYHASH;
    }, function () { return false; });
  }
  var CSS = '#gfdevb{position:fixed;left:14px;bottom:14px;z-index:2147483000;font:800 12px/1 system-ui,sans-serif;letter-spacing:.14em;background:#d4ff1a;color:#0b0f00;border:0;border-radius:99px;padding:10px 14px;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.45)}' +
    '#gfdev{position:fixed;inset:0;z-index:2147483001;background:rgba(5,6,6,.78);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;font:15px/1.4 system-ui,-apple-system,Segoe UI,sans-serif;color:#f4f4ee}' +
    '#gfdev .gxp{background:#111110;border:1px solid #2c2c29;border-radius:22px;padding:22px;width:min(980px,100%);max-height:94vh;overflow:auto;box-shadow:0 30px 80px rgba(0,0,0,.6)}' +
    '#gfdev h2{margin:0;font:400 34px/1 Anton,Impact,sans-serif;letter-spacing:.02em;text-transform:uppercase}#gfdev h2 b{color:#d4ff1a;font-weight:400}' +
    '#gfdev .gxtop{display:flex;align-items:center;gap:12px;flex-wrap:wrap;justify-content:space-between;margin-bottom:6px}#gfdev .gxst{color:#9a9a92;font-size:13px}#gfdev .gxst i{display:inline-block;width:8px;height:8px;border-radius:50%;background:#d4ff1a;margin-right:6px}#gfdev .gxst i.gxoff{background:#ff6b6b}' +
    '#gfdev .gxg{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(420px,100%),1fr));gap:14px;margin-top:14px}' +
    '#gfdev .gxc{background:#171716;border:1px solid #262624;border-radius:18px;padding:16px}#gfdev .gxc h3{margin:0 0 10px;font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#d4ff1a}' +
    '#gfdev .gxn{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}#gfdev .gxn div{background:#0d0d0c;border-radius:12px;padding:10px}#gfdev .gxn b{display:block;font:400 30px/1.05 Anton,Impact,sans-serif}#gfdev .gxn span{font-size:11px;color:#9a9a92;text-transform:uppercase;letter-spacing:.08em}' +
    '#gfdev .gxbars{display:flex;align-items:flex-end;gap:3px;height:110px;margin:14px 0 4px;border-bottom:1px solid #2c2c29}#gfdev .gxbars i{flex:1;background:#d4ff1a;border-radius:4px 4px 0 0;min-height:2px;opacity:.85;position:relative}#gfdev .gxbars i.gxz{background:#2c2c29}#gfdev .gxbars i:hover{opacity:1}' +
    '#gfdev .gxax{display:flex;justify-content:space-between;font-size:11px;color:#7a7a72}#gfdev .gxdv{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}#gfdev .gxdv span{background:#0d0d0c;border-radius:99px;padding:5px 11px;font-size:12px;color:#c9c9c0}#gfdev .gxdv b{color:#f4f4ee}' +
    '#gfdev .gxft{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px;align-items:center}#gfdev button{font:700 14px system-ui,sans-serif;border-radius:12px;padding:11px 16px;cursor:pointer;border:1px solid #3a3a36;background:transparent;color:#f4f4ee}#gfdev button.gxpri{background:#d4ff1a;color:#0b0f00;border-color:#d4ff1a}#gfdev .gxnote{color:#7a7a72;font-size:12px;margin:12px 0 0}' +
    '@media (max-width:560px){#gfdev .gxn{grid-template-columns:repeat(2,1fr)}#gfdev h2{font-size:26px}}';
  function style() { if (!document.getElementById('gfdevcss')) { var s = document.createElement('style'); s.id = 'gfdevcss'; s.textContent = CSS; document.head.appendChild(s); } }
  function devButton() { var b = document.getElementById('gfdevb'); if (b) b.remove(); }
  var stop = null;
  function siteCard(label, d) {
    d = d || {}; var today = day(), days = [], i, mx = 1, wk = 0, mo = 0;
    for (i = 29; i >= 0; i--) { var dt = day(new Date(Date.now() - i * 864e5)), v = d['d/' + dt] || 0; days.push([dt, v]); mx = Math.max(mx, v); if (i < 7) wk += v; mo += v; }
    var dv = ['phone', 'tablet', 'desktop'].map(function (k) { return '<span>' + { phone: 'Phones', tablet: 'Tablets', desktop: 'Computers' }[k] + ' <b>' + (d['dev/' + k] || 0) + '</b></span>'; }).join('');
    return '<div class="gxc"><h3>' + label + '</h3><div class="gxn">' +
      '<div><b>' + (d.total || 0) + '</b><span>Total views</span></div><div><b>' + (d.uniq || 0) + '</b><span>Unique visitors</span></div>' +
      '<div><b>' + (d['d/' + today] || 0) + '</b><span>Today</span></div><div><b>' + wk + '</b><span>Last 7 days</span></div></div>' +
      '<div class="gxbars" aria-label="Views per day, last 30 days">' + days.map(function (x) { return '<i class="' + (x[1] ? '' : 'gxz') + '" style="height:' + Math.max(2, Math.round(x[1] / mx * 100)) + '%" title="' + x[0] + ': ' + x[1] + ' view' + (x[1] === 1 ? '' : 's') + '"></i>'; }).join('') + '</div>' +
      '<div class="gxax"><span>' + days[0][0].slice(5) + '</span><span>30 days · ' + mo + ' views</span><span>Today</span></div><div class="gxdv">' + dv + '</div></div>';
  }
  function panel() {
    style(); var el = document.getElementById('gfdev');
    if (!el) {
      el = document.createElement('div'); el.id = 'gfdev'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Dev mode');
      el.innerHTML = '<div class="gxp"><div class="gxtop"><h2>G-FORCE <b>dev mode</b></h2><span class="gxst" id="gfdevst"><i class="gxoff"></i>Connecting to the relays…</span></div><div class="gxg" id="gfdevg"></div>' +
        '<p class="gxnote">Counts are anonymous and approximate, kept on the free public relays (EMQX, HiveMQ, shiftr.io); each tab session counts once. Days are India time. Dev mode ends when you close this panel; enter the details in the contact form again to reopen it.</p>' +
        '<div class="gxft"><button class="gxpri" data-x="close">Close and exit dev mode</button></div></div>';
      document.body.appendChild(el);
      el.addEventListener('click', function (e) {
        var x = e.target.getAttribute && e.target.getAttribute('data-x');
        if (e.target === el || x === 'close') close();
        
      });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.getElementById('gfdev')) close(); });
    }
    function paint(data, up, total) {
      var g = document.getElementById('gfdevg'), st = document.getElementById('gfdevst'); if (!g) return;
      g.innerHTML = SITES.map(function (s) { return siteCard(s[1], data[s[0]]); }).join('');
      st.innerHTML = '<i class="' + (up ? '' : 'gxoff') + '"></i>' + (up ? 'Live · ' + up + ' of ' + total + ' relays' : 'Connecting to the relays…');
    }
    paint({}, 0, 3);
    if (stop) stop(); stop = watch(paint);
    function close() { devOn = false; if (stop) { stop(); stop = null; } var p = document.getElementById('gfdev'); if (p) p.remove(); }
  }
  function activate() { devOn = true; panel(); }

  window.GFViews = { hit: hit, check: check, activate: activate, devButton: devButton, panel: panel, isDev: isDev, watch: watch };
})();
