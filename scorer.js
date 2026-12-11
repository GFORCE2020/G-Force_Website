/* G-FORCE 19013 · BIOBUZZ scorer · scorer.js (needs gf-link.js for linking devices) */
(function () {
  try {

(function () {
  'use strict';
  var KEY = 'gforce-biobuzz-scorer-v1';
  var IMG = { gforce: 'assets/scorer/31ba7a221b.png', lotus: 'assets/scorer/120d5a72ff.png', biobuzz: 'assets/scorer/47533dc516.png', robot: 'assets/scorer/0a62a2bf74.jpg' };
  /* detect the screen this is running on and adapt the layout to fill it */
  function isTV() {
    return /SMART-TV|SmartTV|Tizen|Web0S|WebOS|NetCast|BRAVIA|AFTT|AFTM|AFTB|Android TV|GoogleTV|CrKey|HbbTV|Roku|VIDAA|Viera/i.test(navigator.userAgent || '') || /[?&]mode=tv\b/.test(location.search);
  }
  function detectDevice() {
    var w = window.innerWidth || document.documentElement.clientWidth || 360;
    var d = isTV() ? 'tv' : w < 700 ? 'phone' : w < 1100 ? 'tablet' : 'desktop';
    document.documentElement.setAttribute('data-device', d);
  }
  detectDevice();
  window.addEventListener('resize', detectDevice);

  var app = { m: mkMatch(1), ui: { tab: 'auto', side: 'red', robot: 0, setup: false, theme: '' }, thr: { swarm: 16, p1: 4, p2: 7 }, hist: [] };
  var tmp = { copyText: '', confirmReset: false };

  try {
    var raw = localStorage.getItem(KEY);
    if (raw) {
      var p = JSON.parse(raw);
      if (p && p.m && p.m.red && p.m.blue && p.m.flowers && p.m.flowers.length === 4 && p.thr) {
        app.m = p.m; app.thr = p.thr; app.hist = Array.isArray(p.hist) ? p.hist : [];
        app.ui = Object.assign(app.ui, p.ui || {});
      }
    }
  } catch (e) {}
  function save() {
    syncPush();
    try { localStorage.setItem(KEY, JSON.stringify({ m: app.m, ui: app.ui, thr: app.thr, hist: app.hist })); } catch (e) {}
  }

  /* ---------- helpers ---------- */
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var cap = function (c) { return c === 'red' ? 'Red' : 'Blue'; };
  var other = function (c) { return c === 'red' ? 'blue' : 'red'; };
  function resolve(path) { var k = path.split('.'), o = app; for (var i = 0; i < k.length - 1; i++) o = o[k[i]]; return [o, k[k.length - 1]]; }
  function get(path) { var r = resolve(path); return r[0][r[1]]; }
  function set(path, v) { var r = resolve(path); r[0][r[1]] = v; }
  function svg(d) { return '<svg class="i" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  var ICON = {
    users: svg('<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'),
    zap: svg('<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>'),
    clock: svg('<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>'),
    alert: svg('<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>'),
    map: svg('<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/>'),
    trophy: svg('<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>'),
    sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>'),
    moon: svg('<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>'),
    plus: svg('<path d="M5 12h14"/><path d="M12 5v14"/>'),
    minus: svg('<path d="M5 12h14"/>'),
    undo: svg('<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>'),
    flower: svg('<circle cx="12" cy="12" r="2.6"/><circle cx="12" cy="5.6" r="2.6"/><circle cx="17.5" cy="8.8" r="2.6"/><circle cx="17.5" cy="15.2" r="2.6"/><circle cx="12" cy="18.4" r="2.6"/><circle cx="6.5" cy="15.2" r="2.6"/><circle cx="6.5" cy="8.8" r="2.6"/>')
  };

  var sync = { on: false, code: '', role: '', last: {}, msg: '' };
  var syncPush = function () {};
  var syncDialog = function () {};
  function syncLabel() { return sync.on ? (upCount() ? 'Linked' : 'Connecting') + ' \u00b7 code ' + sync.code + ' \u00b7 ' + (sync.role === 'tv' ? 'display' : sync.role.toUpperCase() + ' scorer') + ' \u00b7 ' + (sync.n || 0) + ' other device' + (sync.n === 1 ? '' : 's') : 'Link devices \u00b7 laptop + phones'; }
  /* ---------- timer sounds (cut from the FTC match timer video) ---------- */
  var CLIPS = {};
  var snd = { ctx: null, buf: {}, src: [] };
  function sndOn() { return app.ui.sound !== false; }
  function sndInit() {
    try {
      if (snd.ctx) { if (snd.ctx.state === 'suspended') snd.ctx.resume(); return; }
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      snd.ctx = new AC();
      Object.keys(CLIPS).forEach(function (k) {
        var bin = atob(CLIPS[k]), u = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        snd.ctx.decodeAudioData(u.buffer, function (b) { snd.buf[k] = b; }, function () {});
      });
    } catch (e) {}
  }
  function sndPlay(k) {
    if (!sndOn() || !snd.ctx) return;
    if (!snd.buf[k]) { synth(k); return; }
    try {
      var x = snd.ctx.createBufferSource(); x.buffer = snd.buf[k]; x.connect(snd.ctx.destination); x.start(0);
      snd.src.push(x); x.onended = function () { snd.src = snd.src.filter(function (y) { return y !== x; }); };
    } catch (e) {}
  }
  function sndStop() { snd.src.forEach(function (x) { try { x.stop(); } catch (e) {} }); snd.src = []; }
  /* ---------- match timer: full match, Auto only, TeleOp only, break ---------- */
  var MODES = { full: { from: 0, to: 158, t: 'Full match' }, auto: { from: 0, to: 30, t: 'Auto' }, tele: { from: 38, to: 158, t: 'TeleOp' }, brk: { t: 'Break' } };
  var A_END = 30, T_END = 38, M_END = 158;
  var CUES = [{ at: 0, k: 'start' }, { at: 29.9, k: 'autoend' }, { at: 38, k: 'start' }, { at: 138, k: 'endgame' }];
  var SYN = { cdown: [[520, .14]], start: [[880, .55]], autoend: [[440, 1]], endgame: [[660, .16, .1], [660, .16, .1], [660, .16]], matchend: [[330, 1.3]], brkwarn: [[660, .2, .15], [660, .2]] };
  function synth(k) {
    var seq = SYN[k], c = snd.ctx; if (!seq || !c) return;
    try {
      var t = c.currentTime + .02;
      seq.forEach(function (s) {
        var o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = s[0];
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .015); g.gain.setValueAtTime(.16, t + s[1] - .04); g.gain.exponentialRampToValueAtTime(.0001, t + s[1]);
        o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + s[1] + .03); t += s[1] + (s[2] || 0);
      });
    } catch (e) {}
  }
  function cmode() { return MODES[app.ui.cmode] ? app.ui.cmode : 'full'; }
  function brkLen() { return Math.max(1, Math.min(15, +app.ui.brk || 3)) * 60; }
  function cues(e) {
    if (cmode() === 'brk') { var L = brkLen(); if (!clock.done.w && L > 40 && e >= L - 30) { clock.done.w = 1; if (e < L - 27) sndPlay('brkwarn'); } return; }
    var M = MODES[cmode()];
    CUES.forEach(function (c, i) { if (c.at < M.from || c.at >= M.to) return; if (!clock.done[i] && e >= c.at) { clock.done[i] = 1; if (e < c.at + 3) sndPlay(c.k); } });
  }
  var clock = { run: false, t0: 0, base: 0, timer: null, cd: null, cdi: null, cdAt: 0, done: {} };
  function elapsedMs() { return clock.base + (clock.run ? performance.now() - clock.t0 : 0); }
  function mmss(s) { s = Math.max(0, Math.ceil(s - 1e-6)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function clk() {
    var md = cmode(), el = elapsedMs() / 1000, o;
    if (md === 'brk') {
      var L = brkLen(), rb = L - el;
      o = rb <= 0 ? { code: 'END', label: 'BREAK OVER', rem: 0, frac: 1, late: false } : { code: el === 0 && !clock.run ? 'READY' : 'BREAK', label: 'BREAK', rem: rb, frac: el / L, late: rb <= 30 };
      o.me = el;
    } else {
      var M = MODES[md], e = M.from + el;
      if (e >= M.to) o = { code: 'END', label: md === 'full' ? 'MATCH OVER' : md === 'auto' ? 'AUTO OVER' : 'TELEOP OVER', rem: 0, frac: 1, late: false };
      else if (e >= T_END) { var rem = M_END - e, open = rem <= 60; o = { code: 'TELEOP', label: open ? 'TELEOP \u00b7 FLOWERS OPEN' : 'TELEOP', rem: rem, frac: (e - T_END) / 120, late: rem <= 20, open: open }; }
      else if (e >= A_END) o = { code: 'WAIT', label: 'TRANSITION', rem: T_END - e, frac: (e - A_END) / 8, late: false };
      else o = { code: el === 0 && !clock.run ? 'READY' : 'AUTO', label: 'AUTONOMOUS', rem: A_END - e, frac: e / A_END, late: false };
      o.me = e;
    }
    o.e = el; o.md = md;
    if (clock.cd) { var ct = (performance.now() - clock.cdAt) / 1000; o.code = 'READY'; o.label = 'GET READY'; o.hint = 'Starting\u2026 tap to cancel'; o.cdn = ct < 1 ? 3 : ct < 2 ? 2 : 1; }
    else if (o.code === 'END') o.hint = 'Tap to reset';
    else if (clock.run) o.hint = o.code === 'WAIT' ? 'Hands off \u00b7 tap to pause' : 'Tap to pause';
    else o.hint = el === 0 ? 'Tap to start ' + (md === 'brk' ? 'the break' : MODES[md].t.toLowerCase() + ' timer') : 'Paused \u00b7 tap to resume';
    return o;
  }
  function paintClock() {
    var c = clk();
    var h = $('#hClock');
    if (h) { h.classList.toggle('live', clock.run); h.classList.toggle('late', !!c.late); h.querySelector('.ph').textContent = c.cdn ? 'READY' : c.code; h.querySelector('.tm').textContent = c.cdn ? c.cdn : mmss(c.rem); }
    document.querySelectorAll('.clock-card').forEach(function (el) {
      el.classList.toggle('late', !!c.late);
      el.querySelector('.ck-title').textContent = c.label;
      el.querySelector('.ck-hint').textContent = c.hint;
      el.querySelector('.ck-time').textContent = c.cdn ? c.cdn : mmss(c.rem);
      el.querySelector('.ck-bar').style.width = (c.frac * 100).toFixed(1) + '%';
      el.querySelector('.ck-reset').hidden = c.e === 0 && !clock.cd;
    });
    tvPaint();
  }
  function tick() {
    var c = clk(); cues(c.me);
    if (c.code === 'END' && clock.run) { clock.base = elapsedMs(); clock.run = false; clearInterval(clock.timer); clock.timer = null; sndPlay('matchend'); renderStatusOnly(); }
    paintClock();
  }
  function cdStop() { clearTimeout(clock.cd); clearInterval(clock.cdi); clock.cd = null; clock.cdi = null; }
  function startRun(remote) {
    cdStop();
    clock.t0 = performance.now(); clock.run = true; clearInterval(clock.timer); clock.timer = setInterval(tick, 100);
    if (!remote) clkSend();
    renderStatusOnly(); paintClock();
  }
  function cdStart(own, ago) {
    ago = Math.min(2900, ago || 0);
    cdStop(); clock.done = {}; clock.cdAt = performance.now() - ago; clock.cdn0 = Math.floor(ago / 1000); if (!ago) sndPlay('cdown');
    clock.cd = setTimeout(function () { startRun(!own); }, 3000 - ago);
    clock.cdi = setInterval(function () { var n = Math.floor((performance.now() - clock.cdAt) / 1000); if (n !== clock.cdn0 && n < 3) { clock.cdn0 = n; sndPlay('cdown'); } paintClock(); }, 100);
  }
  function clockToggle() {
    sndInit();
    if (clock.cd) { cdStop(); sndStop(); clkSend(); renderStatusOnly(); paintClock(); return; }
    var c = clk();
    if (c.code === 'END') return clockReset();
    if (clock.run) { clock.base = elapsedMs(); clock.run = false; clearInterval(clock.timer); clock.timer = null; sndStop(); clkSend(); }
    else if (c.e === 0 && cmode() !== 'brk') { cdStart(true); clkSend(true); }
    else { if (c.e === 0) clock.done = {}; startRun(); return; }
    renderStatusOnly(); paintClock();
  }
  function clockReset(remote) {
    tmp.resHide = false; cdStop(); sndStop(); clock.done = {};
    clock.run = false; clock.base = 0; clearInterval(clock.timer); clock.timer = null;
    if (!remote) clkSend();
    renderStatusOnly(); paintClock();
  }
  function clkState(cd) { return { md: cmode(), brk: app.ui.brk || 3, run: clock.run, el: Math.round(elapsedMs()), cd: cd ? 1 : 0 }; }
  function clkSend(cd) { if (sync && sync.on && typeof linkSend === 'function') linkSend({ t: 'clk', c: clkState(cd) }); }
  function clkApply(c, ago) {
    if (!c || typeof c !== 'object') return;
    ago = ago || 0;
    if (c.cd && ago >= 3000) c = { md: c.md, brk: c.brk, run: true, el: ago - 3000 };
    else if (c.run && ago) c = { md: c.md, brk: c.brk, run: true, el: (+c.el || 0) + ago };
    var md = MODES[c.md] ? c.md : 'full', changed = md !== cmode() || (c.brk || 3) !== (app.ui.brk || 3);
    app.ui.cmode = md; app.ui.brk = Math.max(1, Math.min(15, +c.brk || 3));
    if (c.cd) { if (!clock.cd) { clock.run = false; clock.base = 0; clearInterval(clock.timer); clock.timer = null; cdStart(false, ago); } }
    else {
      if (clock.cd) cdStop();
      var el = Math.max(0, +c.el || 0), run = !!c.run;
      if (run !== clock.run || !run || Math.abs(elapsedMs() - el) > 250) {
        if (run && !clock.run && el < 1500) clock.done = {};
        if (!run && el === 0) clock.done = {};
        clock.base = el; clock.t0 = performance.now(); clock.run = run;
        clearInterval(clock.timer); clock.timer = run ? setInterval(tick, 100) : null;
        if (!run) sndStop();
      }
    }
    if (changed) render(false); else { renderStatusOnly(); paintClock(); }
  }
  /* ---------- big screen: FTC-style timer and scores ---------- */
  document.body.insertAdjacentHTML('beforeend', '<div id="tv" data-act="clock">' +
    '<div class="tvtop"><div class="tvbrand"><img src="' + IMG.gforce + '" alt=""><span>G-FORCE 19013 \u00b7 BIOBUZZ</span><em id="tvMeta"></em></div>' +
    '<div class="tv-tools"><button data-act="sync" id="tvSync"></button><button data-act="snd" id="tvSnd"></button><button data-act="clockreset">Reset</button><button data-act="tvoff">Exit</button></div></div>' +
    '<div class="tvmain">' +
    '<div class="tvs red"><span class="al">RED ALLIANCE</span><span class="tn" id="tvRt"></span><b id="tvR">0</b><div class="bd" id="tvRb"></div><span class="rpx" id="tvRr"></span><span class="tvph" id="tvRph"></span></div>' +
    '<div class="tvc"><div class="tv-ph"></div><div class="tv-tm"></div><div class="tv-hint"></div><div class="tvmodes" id="tvModes" hidden></div></div>' +
    '<div class="tvs blue"><span class="al">BLUE ALLIANCE</span><span class="tn" id="tvBt"></span><b id="tvB">0</b><div class="bd" id="tvBb"></div><span class="rpx" id="tvBr"></span><span class="tvph" id="tvBph"></span></div></div>' +
    '<div class="tvfoot"><div class="tvbar"><i class="tv-bar"></i><s style="left:19%"></s><s style="left:24.05%"></s></div><button class="tvlink" id="tvLink" data-act="tvhost">Link 2 scorer phones</button><div class="tvjoin" id="tvJoin" data-act="noop" hidden></div></div>' +
    '<div class="tvban" id="tvBan" aria-live="polite"></div><div class="tvres" id="tvRes" data-act="resclose" hidden></div></div>');
  function tvBanner(msg) { var b = $('#tvBan'); if (!b) return; b.textContent = msg; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); }
  function tvPaint() {
    var el = document.getElementById('tv'); if (!el || !tmp.tv) return;
    var c = clk(), md = c.md;
    el.classList.toggle('late', !!c.late); el.classList.toggle('end', c.code === 'END'); el.setAttribute('data-phase', c.cdn ? 'READY' : c.code);
    el.querySelector('.tv-ph').textContent = c.label;
    el.querySelector('.tv-tm').textContent = c.cdn ? c.cdn : mmss(c.rem);
    el.querySelector('.tv-hint').textContent = c.cdn ? 'Starting\u2026' : c.code === 'END' ? 'Press Space to reset' : c.hint.replace(/^tap to/i, 'Press Space to').replace(/tap to/i, 'Space to');
    el.querySelector('.tv-bar').style.width = ((md === 'full' ? Math.min(1, c.me / M_END) : c.frac) * 100).toFixed(2) + '%';
    el.querySelector('.tvbar').classList.toggle('segs', md === 'full');
    var ev = evaluate(app.m, app.thr);
    ['red', 'blue'].forEach(function (s) {
      var r = ev[s], X = s === 'red' ? 'R' : 'B';
      $('#tv' + X).textContent = r.total;
      $('#tv' + X + 't').textContent = app.m.teams[s].filter(Boolean).join(' \u00b7 ') || '\u2014';
      $('#tv' + X + 'b').innerHTML = '<span>Auto</span><b>' + r.auto + '</b><span>TeleOp</span><b>' + r.tele + '</b><span>Penalty</span><b>' + r.fouls + '</b>';
      $('#tv' + X + 'r').textContent = app.m.type === 'qual' ? 'RP ' + r.rp : (r.dq ? 'DISQUALIFIED' : '');
      var pv = tmp.tvPrev ? tmp.tvPrev[s] : undefined;
      if (pv !== undefined && r.total > pv) { var pn = el.querySelector('.tvs.' + s); pn.insertAdjacentHTML('beforeend', '<em class="tvd">+' + (r.total - pv) + '</em>'); var em = pn.lastChild; setTimeout(function () { if (em.parentNode) em.parentNode.removeChild(em); }, 1300); }
      var phEl = $('#tv' + X + 'ph'), roles = sync.on ? Object.keys(sync.dev || {}).map(function (k) { return sync.dev[k]; }) : null;
      phEl.innerHTML = !roles ? '' : roles.indexOf(s) >= 0 ? '<i class="ok"></i>Scorer phone linked' : '<i></i>Waiting for ' + s + ' scorer phone';
    });
    tmp.tvPrev = { red: ev.red.total, blue: ev.blue.total };
    /* pick what to run, shown before the timer starts */
    var mp = $('#tvModes'), showModes = !clock.run && !clock.cd && c.e === 0, mk = md + (app.ui.brk || 3);
    mp.hidden = !showModes;
    if (showModes && mp.getAttribute('data-k') !== mk) {
      mp.setAttribute('data-k', mk);
      mp.innerHTML = ['full', 'auto', 'tele', 'brk'].map(function (k) { return '<button data-act="cmode" data-v="' + k + '" class="' + (md === k ? 'on' : '') + '">' + MODES[k].t + '</button>'; }).join('') +
        (md === 'brk' ? '<span class="tvbk"><button data-act="brk" data-d="-1" aria-label="Shorter break">\u2212</button><b>' + brkLen() / 60 + ' min</b><button data-act="brk" data-d="1" aria-label="Longer break">+</button></span>' : '');
    }
    /* FTC-style call-outs when the phase changes */
    var stage = c.code + (c.open ? 'o' : '') + (c.late ? 'l' : '');
    if (tmp.tvStage !== undefined && stage !== tmp.tvStage && clock.run) {
      var was = tmp.tvStage;
      tvBanner(c.code === 'AUTO' ? 'AUTONOMOUS' : c.code === 'WAIT' ? 'PICK UP CONTROLLERS' : c.code === 'BREAK' ? 'BREAK STARTED' :
        c.code === 'TELEOP' ? (c.late && was.indexOf('l') < 0 ? '20 SECONDS LEFT' : c.open && was.indexOf('o') < 0 && was.indexOf('TELEOP') === 0 ? 'FLOWERS OPEN' : was.indexOf('TELEOP') !== 0 ? 'TELEOP \u00b7 DRIVE!' : '') :
        c.code === 'END' && md === 'brk' ? 'BREAK OVER' : '');
    }
    tmp.tvStage = stage;
    $('#tvLink').hidden = sync.on;
    /* results screen when the match ends */
    var rs = $('#tvRes'), showRes = c.code === 'END' && md !== 'brk' && !tmp.resHide;
    rs.hidden = !showRes;
    if (showRes) {
      var w = ev.winner, rows = [['Auto', 'auto'], ['TeleOp', 'tele'], ['Penalty', 'fouls']].concat(app.m.type === 'qual' ? [['RP', 'rp']] : []);
      rs.className = 'tvres ' + (w === 'red' || w === 'blue' ? w : '');
      rs.innerHTML = '<div class="tvrc"><span class="k">' + (md === 'full' ? 'Match' : MODES[md].t) + ' result \u00b7 ' + (app.m.type === 'qual' ? 'Qualification ' : 'Playoff ') + app.m.matchNo + '</span>' +
        '<b class="w">' + (w === 'tie' ? 'TIE' : w === 'review' ? 'REFEREE REVIEW' : cap(w).toUpperCase() + ' WINS') + '</b>' +
        '<div class="rsc"><span class="r">' + ev.red.total + '</span><span class="b">' + ev.blue.total + '</span></div>' +
        '<div class="br">' + rows.map(function (x) { return '<b>' + ev.red[x[1]] + '</b><span>' + x[0] + '</span><b>' + ev.blue[x[1]] + '</b>'; }).join('') + '</div>' +
        '<small>Scores can still change until the scorers finish. Click anywhere to close.</small></div>';
    }
    $('#tvMeta').textContent = (app.m.type === 'qual' ? 'Qualification ' : 'Playoff ') + app.m.matchNo;
    $('#tvSync').textContent = sync.on ? 'Linked \u00b7 ' + sync.n + ' device' + (sync.n === 1 ? '' : 's') : 'Link phones';
    $('#tvSnd').textContent = 'Sound ' + (sndOn() ? 'on' : 'off');
    var j = $('#tvJoin'), show = sync.on;
    j.hidden = !show;
    if (show && j.getAttribute('data-c') !== sync.code) { j.setAttribute('data-c', sync.code); j.innerHTML = '<span>Join code</span><b>' + esc(sync.code) + '</b><span>On a phone: open the scorer \u2192 Link devices \u2192 type this code</span>'; }
  }
  function tvEnter() {
    tmp.tv = true; document.body.classList.add('tvmode'); sndInit(); tvPaint();
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(function () {}); } catch (e) {}
  }
  function tvExit() { tmp.tv = false; document.body.classList.remove('tvmode'); }
  document.addEventListener('keydown', function (ev) {
    var dl = document.getElementById('sdlg'); if (!tmp.tv || (dl && !dl.hidden)) return;
    var k = ev.key, c = ev.keyCode;
    if (k === 'Escape' || c === 27 || c === 10009 || c === 461) { tvExit(); ev.preventDefault(); }
    else if (k === 'Enter' || k === ' ' || c === 13 || c === 32) { clockToggle(); ev.preventDefault(); }
    else if (k === 'r' || k === 'R') { clockReset(); }
  });
  function statusText() {
    var c = clk();
    if (c.code === 'READY') return 'No match started';
    if (c.code === 'END') return 'Match over';
    if (c.code === 'WAIT') return 'Transition \u00b7 hands off';
    if (c.code === 'BREAK') return 'Break' + (clock.run ? '' : ' \u00b7 paused');
    return (c.code === 'AUTO' ? 'Autonomous' : (c.open ? 'TeleOp \u00b7 flowers open' : 'TeleOp')) + (clock.run ? '' : ' \u00b7 paused');
  }
  function renderStatusOnly() { var s = $('#statusLine'); if (s) s.textContent = statusText(); }

  /* ---------- building blocks ---------- */
  function fk(a, b) { return ' data-fk="' + esc(a + '|' + (b === undefined ? '' : b)) + '"'; }
  function sw(label, hint, path) {
    var on = !!get(path);
    return '<div class="row"><div class="t"><b>' + label + '</b>' + (hint ? '<small>' + hint + '</small>' : '') + '</div>' +
      '<button class="sw" role="switch" aria-checked="' + on + '" aria-label="' + esc(label) + '" data-act="tog" data-p="' + path + '"' + fk(path) + '><i></i></button></div>';
  }
  function swBoth(label, hint, c, key) {
    var rb = app.m[c].robots, n = (rb[0][key] ? 1 : 0) + (rb[1][key] ? 1 : 0);
    return '<div class="row"><div class="t"><b>' + label + '</b><small>' + (hint ? hint + ' \u00b7 ' : '') + (n === 1 ? 'only one robot set' : 'applies to both robots') + '</small></div>' +
      '<button class="sw" role="switch" aria-checked="' + (n === 2 ? 'true' : n === 1 ? 'mixed' : 'false') + '" aria-label="' + esc(label) + ' for both robots" data-act="togboth" data-c="' + c + '" data-k="' + key + '"' + fk('both', c + key) + '><i></i></button></div>';
  }
  function rname(c, r) { return r === 2 ? 'Both robots' : teamName(c, r); }
  function robSw(label, hint, c, r, key) { return r === 2 ? swBoth(label, hint, c, key) : sw(label, hint, 'm.' + c + '.robots.' + r + '.' + key); }
  function st(label, hint, path, o) {
    o = o || {}; var min = o.min === undefined ? 0 : o.min, max = o.max === undefined ? 99 : o.max, v = get(path);
    var plain = label.replace(/<[^>]+>/g, '');
    return '<div class="row"><div class="t"><b>' + label + '</b>' + (hint ? '<small>' + hint + '</small>' : '') + '</div>' +
      '<div class="stepper"><button data-act="step" data-p="' + path + '" data-d="-1" data-min="' + min + '" data-max="' + max + '" aria-label="Decrease ' + esc(plain) + '"' + (v <= min ? ' disabled' : '') + fk(path, -1) + '>' + ICON.minus + '</button>' +
      '<output aria-live="off">' + v + '</output>' +
      '<button data-act="step" data-p="' + path + '" data-d="1" data-min="' + min + '" data-max="' + max + '" aria-label="Increase ' + esc(plain) + '"' + (v >= max ? ' disabled' : '') + fk(path, 1) + '>' + ICON.plus + '</button></div></div>';
  }
  function seg(path, opts, cls) {
    var cur = get(path);
    return '<div class="seg ' + (cls || '') + '" role="group">' + opts.map(function (o) {
      return '<button class="' + (o.cls || '') + '" aria-pressed="' + (cur === o.v) + '" data-act="set" data-p="' + path + '" data-v="' + o.v + '"' + (typeof o.v === 'number' ? ' data-num="1"' : '') + fk(path, o.v) + '>' + o.t + '</button>';
    }).join('') + '</div>';
  }
  function teamName(c, i) { var t = app.m.teams[c][i]; return t ? 'Team ' + esc(t) : 'Robot ' + (i + 1); }
  function sideSeg() {
    return '<div class="seg" role="group" aria-label="Alliance being scored">' +
      ['red', 'blue'].map(function (c) { return '<button class="' + c + '" aria-pressed="' + (app.ui.side === c) + '" data-act="side" data-v="' + c + '"' + fk('side', c) + '>' + cap(c) + ' alliance</button>'; }).join('') + '</div>';
  }
  function head() {
    var m = app.m, c = app.ui.side;
    return '<div class="stack">' + sideSeg() +
      '<div><p class="eyebrow">Match ' + m.matchNo + ' \u00b7 ' + (m.type === 'qual' ? 'Qualification' : 'Playoff') + ' \u00b7 ' + cap(c) + ' alliance</p>' +
      '<p class="status" id="statusLine">' + statusText() + '</p></div></div>';
  }
  function robotSeg() {
    var c = app.ui.side;
    return '<div><div class="lab">Score robot</div><div class="seg" role="group">' + [0, 1, 2].map(function (i) {
      return '<button class="' + c + '" aria-pressed="' + (app.ui.robot === i) + '" data-act="robot" data-v="' + i + '"' + fk('robot', i) + '>' +
        (i === 2 ? 'Both' : '<span data-team="' + c + '.' + i + '">' + teamName(c, i) + '</span>') + '</button>';
    }).join('') + '</div></div>';
  }
  function clockCard() {
    var md = cmode();
    return clockCardOld() + '<div class="seg small cmodes" role="group" aria-label="Timer">' + ['full', 'auto', 'tele', 'brk'].map(function (k) { return '<button aria-pressed="' + (md === k) + '" data-act="cmode" data-v="' + k + '"' + fk('cmode', k) + '>' + MODES[k].t + '</button>'; }).join('') + '</div>' +
      (md === 'brk' ? '<div class="group" style="padding-block:0"><div class="row"><div class="t"><b>Break length</b><small>minutes \u00b7 a beep 30 seconds before the end</small></div><div class="stepper"><button data-act="brk" data-d="-1" aria-label="Shorter break"' + fk('brk', -1) + '>' + ICON.minus + '</button><output>' + brkLen() / 60 + '</output><button data-act="brk" data-d="1" aria-label="Longer break"' + fk('brk', 1) + '>' + ICON.plus + '</button></div></div></div>' : '') +
      '<button class="livebtn' + (sync.on && (sync.host || sync.n) ? ' on' : '') + '" data-act="sync"' + fk('livebtn') + '>' + syncLabel() + '</button>';
  }
  function clockCardOld() {
    var c = clk();
    return '<div class="clock-card' + (c.late ? ' late' : '') + '"><button class="ck-main" data-act="clock" aria-label="Start or pause match clock"' + fk('clock') + '>' +
      '<span><span class="ck-title">' + c.label + '</span><span class="ck-hint">' + c.hint + '</span></span><span class="ck-time">' + mmss(c.rem) + '</span></button>' +
      '<div class="ck-tools"><button data-act="snd" aria-pressed="' + sndOn() + '"' + fk('snd') + '>Sound ' + (sndOn() ? 'on' : 'off') + '</button><button data-act="tv"' + fk('tvbtn') + '>Full screen timer</button></div>' +
      '<button class="ck-reset" data-act="clockreset"' + (c.e === 0 ? ' hidden' : '') + fk('ckreset') + '>Reset</button>' +
      '<div class="ck-bar" style="width:' + (c.frac * 100).toFixed(1) + '%"></div></div>';
  }
  function sub(label, n) { return '<div class="sub"><span>' + label + '</span><b>' + n + '</b></div>'; }
  function foot() {
    return '<p class="foot">Scoring follows the BIOBUZZ&trade; presented by RTX Competition Manual V1. FIRST&reg; and BIOBUZZ are trademarks of FIRST. <button data-act="about"' + fk('about') + '>About and credits</button></p><p class="keys">Shortcuts: <kbd>1</kbd>–<kbd>6</kbd> tabs · <kbd>R</kbd> / <kbd>B</kbd> alliance · <kbd>Ctrl</kbd>+<kbd>Z</kbd> undo</p>';
  }

  /* ---------- views ---------- */
  function viewAuto() {
    var m = app.m, c = app.ui.side, r = app.ui.robot, ev = evaluate(m, app.thr)[c];
    var base = 'm.' + c + '.robots.' + r;
    var setup = '<details data-details="setup"' + (app.ui.setup ? ' open' : '') + '><summary>Match setup <span>Match ' + m.matchNo + ' \u00b7 ' + (m.type === 'qual' ? 'Qualification' : 'Playoff') + '</span></summary><div class="dbody">' +
      '<div class="group" style="padding-block:0">' + st('Match number', '', 'm.matchNo', { min: 1, max: 999 }) + '</div>' +
      seg('m.type', [{ v: 'qual', t: 'Qualification' }, { v: 'playoff', t: 'Playoff' }], '') +
      '<div class="teams">' + [['red', 0], ['red', 1], ['blue', 0], ['blue', 1]].map(function (x) {
        return '<label class="' + x[0] + '">' + cap(x[0]) + ' ' + (x[1] + 1) + '<input id="team-' + x[0] + x[1] + '" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="Team #" data-input="m.teams.' + x[0] + '.' + x[1] + '" value="' + esc(m.teams[x[0]][x[1]]) + '"></label>';
      }).join('') + '</div></div></details>';
    return setup + head() + robotSeg() + clockCard() +
      '<h3 class="gt">Autonomous points \u00b7 ' + rname(c, r) + '</h3><div class="group">' +
      robSw('Leave perimeter wall', '3 points each \u00b7 no longer touches the wall', c, r, 'leave') +
      robSw('Park in loading zone', '5 points each \u00b7 at least partly inside', c, r, 'autoPark') + '</div>' +
      '<h3 class="gt">Alliance \u00b7 ' + cap(c) + '</h3><div class="group">' +
      st('Hive tips', '20 points each \u00b7 every tip unlocks 1 staged NECTAR', 'm.' + c + '.autoTips', { max: 20 }) + '</div>' +
      '<p class="note">POLLEN and NECTAR left in a CELL are counted once, when everything stops at the end of the match (TeleOp tab).</p>' +
      sub('Auto total \u00b7 ' + cap(c), ev.auto) + rpBox(c) + foot();
  }
  function viewTele() {
    var m = app.m, c = app.ui.side, r = app.ui.robot, e = evaluate(m, app.thr), ev = e[c];
    var base = 'm.' + c + '.robots.' + r;
    return head() + robotSeg() + clockCard() +
      '<h3 class="gt">Endgame \u00b7 ' + rname(c, r) + '</h3><div class="group">' +
      robSw('Park in loading zone', '5 points each \u00b7 judged when everything stops', c, r, 'telePark') + '</div>' +
      '<h3 class="gt">Alliance \u00b7 ' + cap(c) + '</h3><div class="group">' +
      st('Hive tips', '20 points each \u00b7 TeleOp tips only', 'm.' + c + '.teleTips', { max: 20 }) +
      st('Left in upward CELL', '2 points each \u00b7 POLLEN or NECTAR', 'm.' + c + '.cell', { max: 30 }) +
      st('In ' + cap(c) + ' Garden', '1 point each \u00b7 either alliance can place them', 'm.garden.' + c, { max: 56 }) + '</div>' +
      '<h3 class="gt">Flowers \u00b7 set on the Field tab</h3><div class="group">' +
      '<div class="row"><div class="t"><b>Owned flowers</b><small>' + ev.ownedCount + ' owned \u00b7 ' + ev.ownedEls + ' elements \u00d7 2 points</small></div><span class="val">' + ev.flowerPts + '</span></div>' +
      '<div class="row"><div class="t"><b>Bottom NECTAR bonus</b><small>' + ev.bottomCount + ' flower' + (ev.bottomCount === 1 ? '' : 's') + ' \u00d7 5 points</small></div><span class="val">' + ev.bottomPts + '</span></div>' +
      '<div class="row"><button class="btn" style="width:100%" data-act="tab" data-v="field"' + fk('goField') + '>Edit flowers</button></div></div>' +
      sub('TeleOp total \u00b7 ' + cap(c), ev.tele) + rpBox(c) + foot();
  }
  var RULES = [
    ['G405', 'Deliberately ejects an element from the field (per element)', 'major'],
    ['G410', 'NECTAR into a FLOWER before 1:00 is left (per NECTAR)', 'major'],
    ['G421', 'Pins an opponent robot longer than 3 seconds', 'major'],
    ['G402', 'Disrupts the opponent during AUTO', 'major'],
    ['G417/18', 'Strategic meddling with the HIVE or a FLOWER', 'major'],
    ['G426', 'Human enters NECTAR early (per NECTAR)', 'minor'],
    ['G427', 'Human enters NECTAR outside the loading zone or with a tool (per NECTAR)', 'minor'],
    ['G428', 'Human removes an element from the field (per element)', 'minor']
  ];
  function viewFouls() {
    var m = app.m, c = app.ui.side, o = other(c), f = m[c].fouls;
    var cards = [0, 1].map(function (i) {
      return '<div class="row" style="display:grid;gap:8px;align-items:stretch"><div class="t"><b>' + teamName(c, i) + '</b></div>' +
        seg('m.' + c + '.robots.' + i + '.card', [{ v: 0, t: 'None', cls: 'none' }, { v: 1, t: 'Yellow', cls: 'yellow' }, { v: 2, t: 'Red', cls: 'rcard' }], 'small') + '</div>';
    }).join('');
    return head() +
      '<div class="banner ' + o + '"><small>Added to opponent</small><b>' + cap(o) + ' alliance</b></div>' +
      '<h3 class="gt">Opponent penalties</h3><div class="group">' +
      st('Minor foul', '+5 points to ' + cap(o), 'm.' + c + '.fouls.minor', { max: 40 }) +
      st('Major foul', '+20 points to ' + cap(o), 'm.' + c + '.fouls.major', { max: 40 }) + '</div>' +
      '<p class="note">Penalties committed by ' + cap(c) + ' are awarded to ' + cap(o) + '.</p>' +
      '<h3 class="gt">Cards \u00b7 ' + cap(c) + ' alliance</h3><div class="group">' + cards + '</div>' +
      '<p class="note">A second Yellow becomes a Red. A Red card disqualifies the team for the match: 0 match points and 0 ranking points in Qualifications, and 0 points for the whole alliance in Playoffs.</p>' +
      '<details data-details="rules"' + (app.ui.rules ? ' open' : '') + '><summary>Quick add by rule <span>tap to add 1</span></summary><div class="dbody" style="gap:0">' +
      RULES.map(function (r) {
        return '<div class="rule"><div><b>' + r[0] + '</b>' + r[1] + '</div><button class="' + (r[2] === 'major' ? 'maj' : '') + '" data-act="rule" data-k="' + r[2] + '" data-r="' + esc(r[0]) + '"' + fk('rule', r[0]) + '>+ ' + r[2] + '</button></div>';
      }).join('') + '<p class="note" style="padding-top:10px">Rules that start with a verbal warning in the manual are left out. The Head REFEREE makes the call.</p></div></details>' +
      '<button class="btn primary" data-act="tab" data-v="total"' + fk('review') + '>Review match</button>' + foot();
  }
  function viewField() {
    var m = app.m, c = clk();
    var own = [{ v: 'red', t: 'Red', cls: 'red' }, { v: 'blue', t: 'Blue', cls: 'blue' }];
    var cards = m.flowers.map(function (f, i) {
      var p = 'm.flowers.' + i;
      return '<div class="fcard"><div class="fhead">' + ICON.flower + '<b>Flower ' + (i + 1) + '</b>' +
        '<span class="chip ' + (f.owner || '') + '">' + (f.owner ? cap(f.owner) + ' owns' : 'Unclaimed') + '</span></div>' +
        '<div><div class="lab">Owner \u00b7 top-most NECTAR</div>' + seg(p + '.owner', own, '') + '</div>' +
        '<div class="group" style="padding-block:0;background:var(--surface-2)">' + st('Elements inside', '2 points each to the owner', p + '.count', { max: 30 }) + '</div>' +
        '<div><div class="lab">Bottom NECTAR bonus \u00b7 5 points</div>' + seg(p + '.bottom', own, '') + '</div></div>';
    }).join('');
    return '<div class="stack"><div><p class="eyebrow">Shared field</p><p class="status">Flowers and gardens</p></div>' +
      '<div><span class="chip ' + (c.open ? 'on' : '') + '">' + (c.open ? 'FLOWER scoring is open' : 'FLOWER scoring opens at 1:00 left') + '</span></div></div>' +
      cards +
      '<h3 class="gt">Gardens</h3><div class="group">' +
      st('Red Garden', '1 point each to Red, whoever placed them', 'm.garden.red', { max: 56 }) +
      st('Blue Garden', '1 point each to Blue, whoever placed them', 'm.garden.blue', { max: 56 }) + '</div>' +
      '<p class="note">The match has 40 POLLEN, 8 red NECTAR and 8 blue NECTAR. The FLOWER owner scores every POLLEN and NECTAR inside it, even ones the other alliance placed.</p>' + foot();
  }

  function viewAbout() {
    return '<div class="stack"><div><p class="eyebrow">Meet the team</p><p class="status">About Us</p></div>' +
      '<img src="assets/scorer/3603352724.jpg" alt="Team G-FORCE 19013 with their Inspire Award and Finalist Alliance banners at the C. V. Raman West India Regional QT" style="width:100%;border-radius:14px;display:block">' +
      '<div class="group" style="padding:14px 16px"><h3 class="gt" style="margin-top:0">G-FORCE \u00b7 FTC Team 19013</h3>' +
      '<p>We are G-FORCE, FIRST&reg; Tech Challenge team 19013 from Mumbai, India. We are a team of young students who design, build, program and drive a robot from scratch, and we love every messy, loud, exciting minute of it.</p>' +
      '<p>In the 2025-26 season we won the <b>Inspire Award (1st Place)</b> and were part of the <b>Finalist Alliance</b> at the C. V. Raman West India Regional Qualifying Tournament.</p>' +
      '<h3 class="gt">Our achievements</h3>' +
      '<p><b>World Championship</b><br>Competed in the Jackson Division.</p>' +
      '<p><b>Nationals</b><br>Finalist at the India FIRST Tech Challenge Championship.</p>' +
      '<p><b>Regionals</b><br>2 Inspire Awards.</p>' +
      '<p><b>Community</b><br>We have mentored Team Dharavi Dynamites for 5 years with coding and AI training, and raised funds to help set up STEM labs.</p>' +
      '<p>Behind every robot is a crowd of mentors, parents, volunteers and organisers, and we are grateful to all of them. This scorer is our small way of giving something back to the FTC community: quick, honest scoring for every match.</p>' +
      '<p>Gracious Professionalism&reg; is how we compete. See you on the field!</p>' +
      '<p><b>Made by Claude and G-FORCE 19013.</b></p></div>' +
      '<div class="group" style="padding:14px 16px"><h3 class="gt" style="margin-top:0">Credits</h3>' +
      '<p>Made by Claude and G-FORCE 19013.</p>' +
      '<p>FIRST&reg;, FIRST&reg; Tech Challenge and related names are trademarks of FIRST. This is an unofficial scoring aid and is not affiliated with or endorsed by FIRST.</p>' + '</div>' +
      '<div class="group" style="padding:14px 16px">' +
      '<details><summary><b>Privacy Policy</b></summary>' +
      '<p><b>What we collect:</b> nothing about you. There are no accounts, no sign-up, no ads and no tracking or analytics.</p>' +
      '<p><b>Match data:</b> the scores, notes and settings you enter are saved only in your own browser on your device (local storage) so your work is still there when you reopen the app. We do not receive this data. Clearing your browser data or using Reset removes it.</p>' +
      '<p><b>Third parties:</b> the page loads its fonts from Google Fonts, so Google may receive your IP address and browser details as with any web font. Links to FIRST websites are governed by their own policies.</p>' +
      '<p><b>Linking devices:</b> only when you use Link devices, scores, team numbers and the timer for that match are sent through three free public relay servers (EMQX, HiveMQ and shiftr.io) so the linked devices stay in sync. The relays keep the latest values for the match code, and anyone who knows the code can see them. G-FORCE does not receive or store them.</p>' +
      '<p><b>Contact:</b> questions about this policy can be sent to Team G-FORCE 19013.</p></details>' +
      '<details style="margin-top:10px"><summary><b>Terms of Use</b></summary>' +
      '<p>This tool is provided free, as is, with no warranty. Scores are a convenience for practice and scouting; the official scorekeeper and the FIRST Game Manual always decide official results. Please use it with Gracious Professionalism&reg;.</p></details>' +
      '<p style="margin:12px 0 0;opacity:.7;font-size:12px">&copy; 2026 Team G-FORCE 19013. All rights reserved.</p></div>' + foot();
  }

  function trow(label, rv, bv, cls, hint) {
    return '<div class="tr ' + (cls || '') + '"><span>' + label + (hint ? '<small>' + hint + '</small>' : '') + '</span><b class="r">' + rv + '</b><b class="b">' + bv + '</b></div>';
  }
  function csvEsc(s) { s = String(s); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function teamsOf(c) { return app.m.teams[c].filter(Boolean).join(' & '); }
  function summaryText(e) {
    var m = app.m, L = [];
    L.push('BIOBUZZ match ' + m.matchNo + ' (' + (m.type === 'qual' ? 'Qualification' : 'Playoff') + ')');
    ['red', 'blue'].forEach(function (c) {
      var r = e[c];
      L.push(cap(c) + (teamsOf(c) ? ' (' + teamsOf(c) + ')' : '') + ': ' + r.total + ' pts (auto ' + r.auto + ', teleop ' + r.tele + ', fouls received ' + r.fouls + '), tips ' + r.tips + (m.type === 'qual' ? ', RP ' + r.rp : ''));
    });
    L.push('Result: ' + (e.winner === 'tie' ? 'Tie' : e.winner === 'review' ? 'Needs review (both alliances disqualified)' : cap(e.winner) + ' wins'));
    return L.join('\n');
  }
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast.h); toast.h = setTimeout(function () { t.hidden = true; }, 2200);
  }
  function copyText(text, okMsg) {
    var done = function () { toast(okMsg); };
    var fail = function () { tmp.copyText = text; render(); var ta = $('#copybox'); if (ta) { ta.focus(); ta.select(); } toast('Select the text and copy it'); };
    try { navigator.clipboard.writeText(text).then(done, fail); } catch (e) { fail(); }
  }

  function viewTotal() {
    var m = app.m, e = evaluate(m, app.thr), R = e.red, B = e.blue, q = m.type === 'qual';
    var banner;
    if (e.winner === 'tie') banner = '<div class="banner" style="--c:var(--accent)"><small>Result</small><b>Tie ' + R.total + '\u2013' + B.total + '</b></div>';
    else if (e.winner === 'review') banner = '<div class="banner" style="--c:var(--warn)"><small>Result</small><b>Both alliances disqualified</b><small>See rule T705 and ask the Head REFEREE.</small></div>';
    else banner = '<div class="banner ' + e.winner + '"><small>Result' + (q ? ' \u00b7 +' + e[e.winner].win + ' RP for the win' : '') + '</small><b>' + cap(e.winner) + ' wins ' + Math.max(R.total, B.total) + '\u2013' + Math.min(R.total, B.total) + '</b></div>';
    var warns = [];
    if (e.elements > 56) warns.push('You counted ' + e.elements + ' elements but only 56 exist (40 POLLEN and 16 NECTAR). Check the Field tab.');
    m.flowers.forEach(function (f, i) { if (f.count > 0 && !f.owner) warns.push('Flower ' + (i + 1) + ' has elements but no owner, so nobody scores them yet.'); });
    ['red', 'blue'].forEach(function (c) { if (e[c].dq) warns.push(cap(c) + ' has a disqualified team. ' + (q ? 'That team gets 0 match points and 0 RP; the partner is not affected.' : 'In Playoffs the whole alliance scores 0 and loses.')); });
    var table = '<div class="tbl">' +
      trow('', 'RED', 'BLUE', 'th') +
      trow('Autonomous', '', '', 'h') +
      trow('Leave', R.leave, B.leave) + trow('Park', R.autoPark, B.autoPark) + trow('Hive tips', R.autoTips, B.autoTips) +
      trow('Auto total', R.auto, B.auto, 's') +
      trow('TeleOp', '', '', 'h') +
      trow('Park', R.telePark, B.telePark) + trow('Hive tips', R.teleTips, B.teleTips) + trow('Left in CELL', R.cellPts, B.cellPts) +
      trow('Owned flowers', R.flowerPts, B.flowerPts) + trow('Bottom NECTAR bonus', R.bottomPts, B.bottomPts) + trow('Garden', R.gardenPts, B.gardenPts) +
      trow('TeleOp total', R.tele, B.tele, 's') +
      trow('Fouls received', R.fouls, B.fouls) +
      trow('Match total', R.total, B.total, 's big') + '</div>';
    var rp = '';
    if (q) {
      var dot = function (v) { return v ? '1' : '<span class="mute">0</span>'; };
      rp = '<h3 class="gt">Ranking points</h3><div class="tbl">' +
        trow('', 'RED', 'BLUE', 'th') +
        trow('SWARM', dot(R.swarm), dot(B.swarm), '', 'Leave + park points: Red ' + R.swarmPts + ', Blue ' + B.swarmPts + ' (needs ' + app.thr.swarm + ')') +
        trow('POLLINATOR 1', dot(R.p1), dot(B.p1), '', 'Tips: Red ' + R.tips + ', Blue ' + B.tips + ' (needs ' + app.thr.p1 + ')') +
        trow('POLLINATOR 2', dot(R.p2), dot(B.p2), '', 'Needs ' + app.thr.p2 + ' tips') +
        trow(e.winner === 'tie' ? 'Tie' : 'Win', R.win, B.win, '', e.winner === 'tie' ? '1 RP each' : '3 RP to the winner') +
        trow('RP this match', R.rp, B.rp, 's big') + '</div>' +
        '<details data-details="thr"' + (app.ui.thr ? ' open' : '') + '><summary>RP thresholds <span>' + app.thr.swarm + ' / ' + app.thr.p1 + ' / ' + app.thr.p2 + '</span></summary><div class="dbody">' +
        '<div class="group" style="padding-block:0">' + st('SWARM points', 'Leave + park points', 'thr.swarm', { min: 0, max: 30 }) + st('POLLINATOR 1', 'Tips', 'thr.p1', { min: 1, max: 30 }) + st('POLLINATOR 2', 'Tips', 'thr.p2', { min: 1, max: 30 }) + '</div>' +
        '<p class="note">Regular events use 16 points and 4 / 7 tips. Regional and FIRST Championship values are announced in Team Updates.</p>' +
        '<button class="btn" data-act="preset"' + fk('preset') + '>Use standard values (16 / 4 / 7)</button></div></details>';
    } else rp = '<p class="note">Playoff matches do not award ranking points.</p>';
    var hist = app.hist.length ? '<h3 class="gt">Saved matches</h3><div class="group"><div class="hist">' + app.hist.map(function (h, i) {
      return '<div class="hrow"><div><b>M' + h.no + ' \u00b7 ' + (h.type === 'qual' ? 'Qual' : 'Playoff') + '</b><small>Red ' + h.red.total + (h.red.teams ? ' (' + esc(h.red.teams) + ')' : '') + ' \u00b7 Blue ' + h.blue.total + (h.blue.teams ? ' (' + esc(h.blue.teams) + ')' : '') + (h.type === 'qual' ? ' \u00b7 RP ' + h.red.rp + '/' + h.blue.rp : '') + '</small></div>' +
        '<button data-act="del" data-i="' + i + '" aria-label="Delete saved match ' + h.no + '"' + fk('del', i) + '>Delete</button></div>';
    }).join('') + '</div></div><div class="btns"><button class="btn" data-act="csv"' + fk('csv') + '>Copy as CSV</button><button class="btn" data-act="csvdl"' + fk('csvdl') + '>Download CSV file</button></div>' : '';
    var about = '<section class="about" id="about"><h3 class="gt">About and credits</h3>' +
      '<img class="banner-img" src="' + IMG.biobuzz + '" alt="BIOBUZZ presented by RTX, FIRST Tech Challenge, FIRST CANOPY" width="430" height="256">' +
      '<div class="marks"><img src="' + IMG.gforce + '" alt="G-FORCE team logo"><img src="' + IMG.lotus + '" alt="Lotus logo"><img class="robot" src="' + IMG.robot + '" alt="CAD render of the G-FORCE robot, number 19013"></div>' +
      '<p>This scorer is outreach for the <strong>FIRST&reg; Tech Challenge</strong> community, made by G-FORCE. Thank you to FIRST and to RTX, the 2026\u20132027 season presenting sponsor, for BIOBUZZ&trade; and the Competition Manual it follows.</p>' +
      '<p>Gracious Professionalism&reg; is the point: compete hard, score honestly, and celebrate the other alliance.</p>' +
      '<p class="note">FIRST&reg;, FIRST&reg; Tech Challenge, FIRST&reg; CANOPY&trade;, BIOBUZZ&trade; and Gracious Professionalism&reg; are trademarks of FIRST. This tool is an unofficial scoring aid and is not affiliated with or endorsed by FIRST. Scoring follows Competition Manual V1; the manual, Team Updates and the Head REFEREE are final.</p>' +
      '<p><a href="https://www.firstinspires.org/first-canopy" target="_blank" rel="noopener">FIRST CANOPY season</a> \u00b7 <a href="https://www.firstinspires.org" target="_blank" rel="noopener">firstinspires.org</a></p></section>';
    return '<div class="stack"><div><p class="eyebrow">Match ' + m.matchNo + ' \u00b7 ' + (q ? 'Qualification' : 'Playoff') + '</p><p class="status">Match score</p></div>' + banner + '</div>' +
      (warns.length ? '<div class="warnbox">' + warns.map(function (w) { return '<span>' + esc(w) + '</span>'; }).join('') + '</div>' : '') +
      table + rp +
      '<div class="btns"><button class="btn primary" data-act="save"' + fk('save') + '>Save and next match</button><button class="btn" data-act="copy"' + fk('copy') + '>Copy summary</button>' + (navigator.share ? '<button class="btn" data-act="share"' + fk('share') + '>Share result</button>' : '') + '</div>' +
      (tmp.copyText ? '<textarea class="copybox" id="copybox" readonly>' + esc(tmp.copyText) + '</textarea>' : '') +
      '<button class="btn danger" data-act="reset"' + fk('reset') + '>' + (tmp.confirmReset ? 'Tap again to clear this match' : 'Clear this match') + '</button>' +
      hist + teamStats() + about;
  }

  /* ---------- extras: undo, count-up, RP progress, team stats, shortcuts ---------- */
  function reduced() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function countUp(el, a, b) {
    if (reduced()) return;
    var t0 = performance.now(), d = 420;
    (function f(t) { var k = Math.min(1, (t - t0) / d); el.textContent = Math.round(a + (b - a) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); })(t0);
  }
  function pushUndo() {
    tmp.undo = tmp.undo || [];
    tmp.undo.push(JSON.stringify({ m: app.m, thr: app.thr, hist: app.hist }));
    if (tmp.undo.length > 60) tmp.undo.shift();
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
  }
  function doUndo() {
    if (!tmp.undo || !tmp.undo.length) { toast('Nothing to undo'); return; }
    var u = JSON.parse(tmp.undo.pop()); app.m = u.m; app.thr = u.thr; app.hist = u.hist;
    toast('Undone'); render();
  }
  function meter(label, v, goal, hint) {
    var k = goal ? Math.min(1, v / goal) : 1;
    return '<div class="mt' + (v >= goal ? ' ok' : '') + '"><div class="mtt"><b>' + label + '</b><span>' + v + ' / ' + goal + '</span></div><div class="mtb"><i style="width:' + (k * 100).toFixed(0) + '%"></i></div>' + (hint ? '<small>' + hint + '</small>' : '') + '</div>';
  }
  function rpBox(c) {
    if (app.m.type !== 'qual') return '';
    var r = evaluate(app.m, app.thr)[c];
    return '<div class="rpbox"><div class="lab">Ranking point progress \u00b7 ' + cap(c) + '</div>' +
      meter('SWARM', r.swarmPts, app.thr.swarm, 'Leave + park points (Auto and endgame)') +
      meter('POLLINATOR 1', r.tips, app.thr.p1, 'Hive tips, Auto + TeleOp') +
      meter('POLLINATOR 2', r.tips, app.thr.p2, 'Hive tips, Auto + TeleOp') + '</div>';
  }
  function teamStats() {
    var T = {};
    app.hist.forEach(function (h) {
      ['red', 'blue'].forEach(function (c) {
        (h[c].teams || '').split(' & ').filter(Boolean).forEach(function (t) {
          var o = T[t] || (T[t] = { n: 0, pts: 0, rp: 0, w: 0, best: 0 });
          o.n++; o.pts += h[c].total; o.best = Math.max(o.best, h[c].total);
          if (h.type === 'qual') o.rp += h[c].rp || 0;
          if (h.winner === c) o.w++;
        });
      });
    });
    var ks = Object.keys(T); if (!ks.length) return '';
    ks.sort(function (a, b) { return T[b].pts / T[b].n - T[a].pts / T[a].n; });
    return '<h3 class="gt">Team stats</h3><p class="note">From the matches saved on this device, best average first. Scores are alliance totals, so they include the partner robot.</p>' +
      '<div class="tbl ts"><div class="tr th"><span></span><b>AVG</b><b>BEST</b><b>WINS</b><b>RP</b></div>' +
      ks.slice(0, 40).map(function (t) { var o = T[t]; return '<div class="tr"><span>' + esc(t) + '<small>' + o.n + ' match' + (o.n === 1 ? '' : 'es') + '</small></span><b>' + (Math.round(o.pts / o.n * 10) / 10) + '</b><b>' + o.best + '</b><b>' + o.w + '</b><b>' + o.rp + '</b></div>'; }).join('') + '</div>';
  }
  function downloadCsv() {
    try {
      var u = URL.createObjectURL(new Blob([csv()], { type: 'text/csv' })), ln = document.createElement('a');
      ln.href = u; ln.download = 'biobuzz-matches.csv'; document.body.appendChild(ln); ln.click(); ln.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 3000); toast('CSV file downloaded');
    } catch (e) { copyText(csv(), 'CSV copied'); }
  }
  var KEYTABS = { '1': 'auto', '2': 'tele', '3': 'fouls', '4': 'field', '5': 'total', '6': 'about' };
  document.addEventListener('keydown', function (ev) {
    if (tmp.tv) return;
    var t = ev.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    var dl = document.getElementById('sdlg'); if (dl && !dl.hidden) return;
    if ((ev.ctrlKey || ev.metaKey) && !ev.shiftKey && (ev.key === 'z' || ev.key === 'Z')) { ev.preventDefault(); doUndo(); return; }
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    var k = ev.key.toLowerCase();
    if (KEYTABS[k]) { app.ui.tab = KEYTABS[k]; tmp.copyText = ''; render(true); }
    else if (k === 'r' || k === 'b') { var sd2 = k === 'r' ? 'red' : 'blue'; if (sync.on && (sync.role === 'red' || sync.role === 'blue') && sd2 !== sync.role) return; app.ui.side = sd2; render(); }
  });

  /* ---------- render ---------- */
  var TABS = [['auto', 'Auto', 'zap'], ['tele', 'TeleOp', 'clock'], ['fouls', 'Fouls', 'alert'], ['field', 'Field', 'flower'], ['total', 'Total', 'trophy'], ['about', 'About Us', 'users']];
  var VIEWS = { auto: viewAuto, tele: viewTele, fouls: viewFouls, field: viewField, about: viewAbout, total: viewTotal };
  function renderHeader() {
    var e = evaluate(app.m, app.thr), q = app.m.type === 'qual', c = clk();
    $('#board').innerHTML = ['red', 'blue'].map(function (s) {
      return '<button class="side ' + s + '" data-act="side" data-v="' + s + '" aria-pressed="' + (app.ui.side === s) + '" aria-label="Score ' + cap(s) + ' alliance, ' + e[s].total + ' points"' + fk('hside', s) + '>' +
        '<span class="lbl">' + cap(s).toUpperCase() + '</span><span class="pts">' + e[s].total + '</span><span class="rp">' + (q ? 'RP ' + e[s].rp : 'Playoff') + '</span></button>';
    }).join('').replace('</button><button class="side blue"', '</button><button class="hclock' + (clock.run ? ' live' : '') + '" id="hClock" data-act="clock" aria-label="Start or pause match clock"' + fk('hclock') + '><span class="ph">' + c.code + '</span><span class="tm">' + mmss(c.rem) + '</span></button><button class="side blue"');
    var R = e.red.total, B = e.blue.total, T = R + B, ld = $('#lead');
    if (ld) { ld.querySelector('i').style.width = (T ? R / T * 100 : 50).toFixed(1) + '%'; ld.querySelector('b').textContent = R === B ? (T ? 'Level \u00b7 ' + R + ' each' : 'No points yet') : (R > B ? 'Red' : 'Blue') + ' leads by ' + Math.abs(R - B); }
    ['red', 'blue'].forEach(function (s) {
      var p = tmp.prev ? tmp.prev[s] : undefined, el = $('#board .side.' + s + ' .pts'), d = e[s].total - p;
      if (p === undefined || !d || !el) return;
      el.parentNode.classList.add(d > 0 ? 'up' : 'down');
      el.parentNode.insertAdjacentHTML('beforeend', '<em class="dl">' + (d > 0 ? '+' : '') + d + '</em>');
      countUp(el, p, e[s].total);
    });
    tmp.prev = { red: R, blue: B };
    var ub = $('#undoBtn'); if (ub) { ub.innerHTML = ICON.undo; ub.disabled = !(tmp.undo && tmp.undo.length); }
    var eff = document.documentElement.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    $('#themeBtn').innerHTML = eff === 'dark' ? ICON.sun : ICON.moon;
  }
  function renderNav() {
    $('#nav').innerHTML = TABS.map(function (t) {
      return '<button data-act="tab" data-v="' + t[0] + '"' + (app.ui.tab === t[0] ? ' aria-current="page"' : '') + fk('nav', t[0]) + '>' + ICON[t[2]] + t[1] + '</button>';
    }).join('');
  }
  function render(toTop) {
    var y = window.scrollY, ae = document.activeElement, key = ae && ae.dataset ? ae.dataset.fk : null;
    $('#view').innerHTML = VIEWS[app.ui.tab]();
    renderHeader(); renderNav();
    var vw = $('#view'); if (toTop) { window.scrollTo(0, 0); vw.classList.remove('enter'); void vw.offsetWidth; vw.classList.add('enter'); } else { vw.classList.remove('enter'); window.scrollTo(0, y); }
    if (key) { var n = null; document.querySelectorAll('[data-fk]').forEach(function (x) { if (x.dataset.fk === key) n = x; }); if (n && !n.disabled) n.focus({ preventScroll: true }); }
    paintClock(); save();
  }

  /* ---------- actions ---------- */
  function saveMatch() {
    var m = app.m, e = evaluate(m, app.thr);
    var pack = function (c) { return { total: e[c].total, auto: e[c].auto, tips: e[c].tips, rp: e[c].rp, fouls: e[c].fouls, teams: teamsOf(c) }; };
    app.hist.unshift({ no: m.matchNo, type: m.type, red: pack('red'), blue: pack('blue'), winner: e.winner });
    app.hist = app.hist.slice(0, 80);
    app.m = mkMatch(m.matchNo + 1); app.m.type = m.type; app.ui.robot = 0;
    clockReset(); tmp.copyText = ''; toast('Saved. Match ' + app.m.matchNo + ' is ready.');
    app.ui.tab = 'auto'; render(true);
  }
  function csv() {
    var rows = [['match', 'type', 'red_teams', 'blue_teams', 'red_score', 'blue_score', 'red_auto', 'blue_auto', 'red_tips', 'blue_tips', 'red_rp', 'blue_rp', 'winner']];
    app.hist.slice().reverse().forEach(function (h) { rows.push([h.no, h.type, h.red.teams, h.blue.teams, h.red.total, h.blue.total, h.red.auto, h.blue.auto, h.red.tips, h.blue.tips, h.red.rp, h.blue.rp, h.winner]); });
    return rows.map(function (r) { return r.map(csvEsc).join(','); }).join('\n');
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act]'); if (!b) return;
    var a = b.dataset.act, p = b.dataset.p;
    if (/^(tog|togboth|step|set|rule|del|save|preset)$/.test(a) || (a === 'reset' && tmp.confirmReset)) pushUndo();
    if (a !== 'reset') tmp.confirmReset = false;
    switch (a) {
      case 'tab': app.ui.tab = b.dataset.v; tmp.copyText = ''; render(true); break;
      case 'side': if (sync.on && (sync.role === 'red' || sync.role === 'blue') && b.dataset.v !== sync.role) { toast('You are scoring ' + sync.role.toUpperCase() + ' on this match'); break; } app.ui.side = b.dataset.v; render(); break;
      case 'robot': app.ui.robot = +b.dataset.v; render(); break;
      case 'tog': set(p, !get(p)); render(); break;
      case 'togboth': var rbs = app.m[b.dataset.c].robots, kk = b.dataset.k, nv = !(rbs[0][kk] && rbs[1][kk]); rbs[0][kk] = nv; rbs[1][kk] = nv; render(); break;
      case 'step': var v = get(p) + (+b.dataset.d); v = Math.min(+b.dataset.max, Math.max(+b.dataset.min, v)); set(p, v); render(); break;
      case 'set': var val = b.dataset.v; if (b.dataset.num != null) val = +val; set(p, val); render(); break;
      case 'clock': clockToggle(); break;
      case 'clockreset': clockReset(); break;
      case 'snd': app.ui.sound = !sndOn(); if (!app.ui.sound) sndStop(); else sndInit(); save(); if (tmp.tv) tvPaint(); else render(); break;
      case 'tv': tvEnter(); try { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); } catch (e) {} break;
      case 'tvoff': tvExit(); try { document.fullscreenElement && document.exitFullscreen(); } catch (e) {} break;
      case 'preset': app.thr = { swarm: DEFAULT_THR.swarm, p1: DEFAULT_THR.p1, p2: DEFAULT_THR.p2 }; render(); break;
      case 'rule': app.m[app.ui.side].fouls[b.dataset.k] += 1; toast(b.dataset.r + ': +1 ' + b.dataset.k + ' foul on ' + cap(app.ui.side)); render(); break;
      case 'save': saveMatch(); break;
      case 'copy': copyText(summaryText(evaluate(app.m, app.thr)), 'Summary copied'); break;
      case 'csv': copyText(csv(), 'CSV copied'); break;
      case 'csvdl': downloadCsv(); break;
      case 'undo': doUndo(); break;
      case 'share': var st2 = summaryText(evaluate(app.m, app.thr)); try { navigator.share({ title: 'BIOBUZZ match ' + app.m.matchNo, text: st2 }).catch(function () {}); } catch (e) { copyText(st2, 'Summary copied'); } break;
      case 'del': app.hist.splice(+b.dataset.i, 1); render(); break;
      case 'reset':
        if (tmp.confirmReset) { tmp.confirmReset = false; var no = app.m.matchNo, ty = app.m.type; app.m = mkMatch(no); app.m.type = ty; clockReset(); toast('Match cleared'); }
        else { tmp.confirmReset = true; clearTimeout(tmp.rh); tmp.rh = setTimeout(function () { tmp.confirmReset = false; if (app.ui.tab === 'total') render(); }, 3500); }
        render(); break;
      case 'sync': syncDialog(); break;
      case 'noop': break;
      case 'resclose': tmp.resHide = true; tvPaint(); break;
      case 'tvhost': sndInit(); linkStart('tv', newCode(), true); break;
      case 'cmode': if (clock.run || clock.cd) { toast('Pause and reset the timer first'); break; } var MO = ['full', 'auto', 'tele', 'brk']; app.ui.cmode = b.dataset.v || MO[(MO.indexOf(cmode()) + 1) % 4]; clockReset(); render(); break;
      case 'brk': if (clock.run || clock.cd) { toast('Reset the timer first'); break; } app.ui.brk = Math.max(1, Math.min(15, (app.ui.brk || 3) + (+b.dataset.d))); clockReset(); render(); break;
      case 'about': app.ui.tab = 'total'; render(); var ab = document.getElementById('about'); if (ab) ab.scrollIntoView(); break;
      case 'theme':
        var eff = document.documentElement.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
        app.ui.theme = eff === 'dark' ? 'light' : 'dark'; document.documentElement.setAttribute('data-theme', app.ui.theme); renderHeader(); save(); break;
    }
  });
  document.addEventListener('input', function (ev) {
    var t = ev.target; if (!t.dataset || !t.dataset.input) return;
    var v = t.value.replace(/[^0-9A-Za-z]/g, '').slice(0, 5); if (v !== t.value) t.value = v;
    set(t.dataset.input, v);
    var parts = t.dataset.input.split('.'), key = parts[2] + '.' + parts[3];
    document.querySelectorAll('[data-team="' + key + '"]').forEach(function (n) { n.textContent = v ? 'Team ' + v : 'Robot ' + (+parts[3] + 1); });
    save();
  });
  document.addEventListener('toggle', function (ev) {
    var d = ev.target; if (!d.dataset || !d.dataset.details) return;
    app.ui[d.dataset.details] = d.open; save();
  }, true);

  if (app.ui.theme) document.documentElement.setAttribute('data-theme', app.ui.theme);

  /* ---------- link devices: the connection itself lives in gf-link.js (GFLink) ---------- */
  var LIVE = false, CFGK = KEY + '-link', ses = null, rtimer = null, upTimer = null;
  var BROKERS = (window.GFLink && GFLink.brokers) || [];
  sync.dev = {};
  function newCode() { return window.GFLink ? GFLink.newCode() : ''; }
  function pack() {
    var m = app.m;
    return {
      red: JSON.stringify({ a: m.red, t: m.teams.red, g: m.garden.red }),
      blue: JSON.stringify({ a: m.blue, t: m.teams.blue, g: m.garden.blue }),
      fl: JSON.stringify(m.flowers),
      meta: JSON.stringify({ n: m.matchNo, ty: m.type })
    };
  }
  function upCount() { return ses ? ses.up() : 0; }
  function linkSend(o) { if (sync.on && ses && o && o.t === 'clk') ses.send('clk', o.c); }
  syncPush = function () {
    if (!sync.on || !ses) return;
    clearTimeout(sync.pt);
    sync.pt = setTimeout(function () {
      if (!sync.ready || !ses) return;
      var f = pack();
      ['red', 'blue', 'fl', 'meta'].forEach(function (k) { if (f[k] !== sync.last[k]) { sync.last[k] = f[k]; ses.send('s/' + k, f[k]); } });
    }, 120);
  };
  function applyKey(k, v) {
    var m = app.m, J; try { J = JSON.parse(v); } catch (e) { return; }
    if (k === 'red' || k === 'blue') { if (!J || !J.a || !J.a.robots) return; m[k] = J.a; m.teams[k] = J.t || ['', '']; m.garden[k] = +J.g || 0; }
    else if (k === 'fl') { if (!Array.isArray(J) || J.length !== 4) return; m.flowers = J; }
    else if (k === 'meta') { if (!J) return; m.matchNo = J.n || 1; m.type = J.ty === 'playoff' ? 'playoff' : 'qual'; }
    else return;
    sync.last[k] = v;
    try { save(); } catch (e) {}
    clearTimeout(rtimer); rtimer = setTimeout(function () { render(false); }, 40);
  }
  function onData(key, v, age) {
    if (key.indexOf('s/') === 0) applyKey(key.slice(2), v);
    else if (key === 'clk') clkApply(v, age);
  }
  function paintLink() {
    var u = upCount();
    if (sync.on) {
      if (!window.GFLink) sync.msg = 'The link file (gf-link.js) did not load. Upload it next to scorer.html.';
      else if (u) sync.msg = (sync.host ? 'Code ' + sync.code + ' is live. Type it on the other devices.' : 'Linked to code ' + sync.code) + ' \u00b7 ' + u + ' of ' + BROKERS.length + ' relays';
      else sync.msg = sync.slow ? 'Can\u2019t reach the relays. Check the internet, or try mobile data: some school/event WiFi blocks them.' : 'Connecting to the relays\u2026 (needs internet)';
    }
    if (sync.on && ses) sync.msg += '  [' + ses.relays().map(function (r) { return (r.up ? '\u2713 ' : '\u2715 ') + r.name; }).join('  ') + ']';
    sdlgPaint(); tvPaint();
    document.querySelectorAll('.livebtn').forEach(function (b) { b.textContent = syncLabel(); b.classList.toggle('on', sync.on && u > 0); });
  }
  function linkStart(role, code, host) {
    linkStop(true);
    sync.on = true; sync.role = role; sync.code = code; sync.host = host; sync.last = {}; sync.dev = {}; sync.n = 0; sync.ready = false; sync.slow = false;
    if (role === 'red' || role === 'blue') app.ui.side = role;
    /* a device that joins takes the match that is already running; the one that makes the code shares its own */
    if (!host) sync.last = pack();
    try { localStorage.setItem(CFGK, JSON.stringify({ role: role, code: code, host: host })); } catch (e) {}
    clearTimeout(upTimer); upTimer = setTimeout(function () { if (sync.on && !upCount()) { sync.slow = true; paintLink(); } }, 9000);
    if (window.GFLink) {
      ses = GFLink.session(code, {
        role: role, wait: host ? 0 : 900,
        onData: onData,
        onDevices: function (d) { sync.dev = d; sync.n = Object.keys(d).length; paintLink(); },
        onStatus: function (u) { if (u) sync.slow = false; paintLink(); },
        onReady: function () { if (!sync.on) return; sync.ready = true; if (host) clkSend(); syncPush(); }
      });
    }
    if (role === 'tv') tvEnter(); else if (tmp.tv) tvExit();
    render(false); paintLink();
  }
  function linkStop(silent) {
    clearTimeout(sync.pt); clearTimeout(upTimer);
    if (ses) { ses.close(); ses = null; }
    var was = sync.role;
    sync.on = false; sync.role = ''; sync.host = false; sync.last = {}; sync.msg = ''; sync.n = 0; sync.dev = {}; sync.ready = false; sync.slow = false;
    if (!silent) { try { localStorage.removeItem(CFGK); } catch (e) {} if (was === 'tv') tvExit(); render(false); paintLink(); }
  }
  var sd = { role: 'tv' };
  function sdlgPaint() {
    var el = document.getElementById('sdlg'); if (!el) return;
    el.querySelectorAll('[data-r]').forEach(function (b) { b.classList.toggle('on', b.dataset.r === sd.role); });
    el.querySelector('#sMsg').textContent = sync.on ? sync.msg + ' \u00b7 ' + sync.n + ' other device' + (sync.n === 1 ? '' : 's') : (sync.msg || 'Not linked');
    el.querySelector('#sOff').hidden = !sync.on;
    var big = el.querySelector('#sBig'); big.hidden = !(sync.on && sync.host); big.querySelector('b').textContent = sync.code;
  }
  syncDialog = function () {
    var el = document.getElementById('sdlg');
    if (!el) {
      document.body.insertAdjacentHTML('beforeend', '<div class="ovl" id="sdlg" hidden><div class="ovc"><h3>Link devices</h3>' +
        '<p>Score one match on several devices. One device <b>makes a code</b>, the others <b>join</b> with it. Scores and the timer stay in sync on every device.</p>' +
        '<div class="lab">This device is</div><div class="rr"><button data-r="tv">Laptop / TV display</button><button data-r="red">Red scorer</button><button data-r="blue">Blue scorer</button></div>' +
        '<div class="ra"><button class="pri" id="sHost">Make a code</button></div>' +
        '<div class="sbig" id="sBig" hidden><span>Code</span><b></b></div>' +
        '<p style="margin-top:14px">Or join with the code from the other device:</p>' +
        '<div class="ra" style="flex-wrap:nowrap"><input id="sCode" placeholder="CODE" maxlength="8" autocapitalize="characters" autocomplete="off" spellcheck="false" style="margin:0"><button class="pri" id="sGo" style="flex:none">Join</button></div>' +
        '<p id="sMsg"></p><div class="ra"><button id="sOff">Unlink</button><button id="sClose">Close</button></div>' +
        '<p class="note" style="font-size:12px;margin-bottom:0">Needs internet (WiFi or mobile data). Devices talk through three free public relay servers at once, so if one is blocked the others carry on. Anyone with the code can see the match.</p></div></div>');
      el = document.getElementById('sdlg');
      el.querySelectorAll('[data-r]').forEach(function (b) { b.addEventListener('click', function () { sd.role = b.dataset.r; sdlgPaint(); }); });
      el.querySelector('#sHost').addEventListener('click', function () { sndInit(); linkStart(sd.role, newCode(), true); if (sd.role === 'tv') el.hidden = true; sdlgPaint(); });
      el.querySelector('#sGo').addEventListener('click', function () {
        var code = el.querySelector('#sCode').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (!/^[A-Z0-9]{4,8}$/.test(code)) { sync.msg = 'Type the code shown on the other device'; sdlgPaint(); return; }
        sndInit(); linkStart(sd.role, code, false); sdlgPaint();
      });
      el.querySelector('#sOff').addEventListener('click', function () { linkStop(false); sdlgPaint(); });
      el.querySelector('#sClose').addEventListener('click', function () { el.hidden = true; });
    }
    if (sync.on) { sd.role = sync.role; if (!sync.host) el.querySelector('#sCode').value = sync.code; }
    else if (sd.role === 'tv' && document.documentElement.getAttribute('data-device') === 'phone') sd.role = 'red';
    el.hidden = false; sdlgPaint();
  };
  function linkResume() {
    var c = null; try { c = JSON.parse(localStorage.getItem(CFGK) || 'null'); } catch (e) {}
    if (c && /^[A-Z0-9]{4,8}$/.test(c.code || '') && /^(red|blue|tv)$/.test(c.role)) linkStart(c.role, c.code, false);
    if (c && c.host) sync.host = true;
  }
  render(true);
  linkResume();
})();

    window.GF_SCORER_OK = true;
  } catch (e) { if (window.__gfBootFail) window.__gfBootFail(e); else throw e; }
})();
