/* G-Force 19013 · scroll films for About us (#about) and Outreach (#outreach).
   Everything here runs in the page: no libraries, no downloads from other sites. */
(function () {
'use strict';
var RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
var LIME = '#d4ff1a', INK = '#0b0b0b';
function cl(x, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return x < a ? a : x > b ? b : x; }
function mix(a, b, t) { return a + (b - a) * t; }
function sm(x) { x = cl(x); return x * x * (3 - 2 * x); }
function rg(t, a, b) { return sm((t - a) / (b - a)); }          /* smooth 0..1 between a and b */
function out(x) { x = cl(x); return 1 - Math.pow(1 - x, 3); }
function back(x) { x = cl(x); var c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }
function $(s, r) { return (r || document).querySelector(s); }
function all(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
function el(tag, cls, html, par) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; if (par) par.appendChild(e); return e; }
function comma(n) { return Math.round(n).toLocaleString('en-US'); }
function rnd(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

/* canvas that follows the size of the stage */
function board(c, max) {
  var g = c.getContext('2d'), w = 0, h = 0, r = 1;
  return function (W, H) { var d = Math.min(devicePixelRatio || 1, max || 1.5); if (w !== W || h !== H || r !== d) { w = W; h = H; r = d; c.width = Math.round(W * d); c.height = Math.round(H * d); } g.setTransform(d, 0, 0, d, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, W, H); return g; };
}

/* one film: scenes are {name, len (in screens), s (selector), make(node) -> draw(t, ctx)} */
function film(root, scenes) {
  var v = $('.sf-v', root), dots = $('.sf-dots', root), at = 0, cur = -1, run = 0, vis = false, last = 0, born = 0, on = -1, W = 0, H = 0, top = 0;
  if (RM) scenes = scenes.slice(0, 1);
  scenes.forEach(function (s, i) {
    s.a = at; at += s.len; s.node = $(s.s, v); s.draw = null;
    if (dots && !RM) { var b = el('button', '', '<span>' + s.name + '</span><i></i>', dots); b.type = 'button'; b.setAttribute('aria-label', s.name); b.onclick = function () { scrollTo({ top: root.getBoundingClientRect().top + scrollY - top + (s.a + (i ? s.len * .3 : 0)) * H, behavior: 'smooth' }); }; s.b = b; }
  });
  root.style.height = RM ? 'auto' : 'calc(' + (at + 1) + ' * (100svh - var(--navh,62px)))';
  function size() { W = v.clientWidth; H = v.clientHeight; top = parseFloat(getComputedStyle(v).top) || 0; }
  function frame(now) {
    run = 0; if (!vis) return;
    if (!W || W !== v.clientWidth || H !== v.clientHeight) size();
    if (!W) return;
    if (!born) born = now;
    var want = RM ? 0 : cl((top - root.getBoundingClientRect().top) / H, 0, at), dt = Math.min(60, now - last || 16); last = now;
    cur = cur < 0 || Math.abs(want - cur) > 2.5 ? want : cur + (want - cur) * (1 - Math.pow(.84, dt / 16.7));
    var act = 0;
    scenes.forEach(function (s, i) {
      if (cur >= s.a) act = i;
      var t = (cur - s.a) / s.len, lead = i ? .22 : 0, end = i === scenes.length - 1 ? 9 : 1 + .22 / s.len, show = t >= -lead / s.len && t < end;
      if (show !== s.shown) { s.shown = show; s.node.classList.toggle('on', show); }
      if (!show) return;
      if (!s.draw) s.draw = s.make(s.node);
      s.draw(t, { W: W, H: H, now: now, age: RM ? 9 : (now - born) / 1000, len: s.len, small: W < 761 });
    });
    if (act !== on) { on = act; scenes.forEach(function (s, i) { if (s.b) s.b.classList.toggle('on', i === act); }); }
    if (!RM) go();
  }
  function go() { if (!run && vis && !document.hidden) run = requestAnimationFrame(frame); }
  new IntersectionObserver(function (e) { vis = e[e.length - 1].isIntersecting; last = 0; if (!vis) { cur = -1; } go(); }).observe(root);
  document.addEventListener('visibilitychange', go);
  addEventListener('resize', function () { W = 0; go(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
}
/* standard fade in / out for a scene, in screens */
function fade(n, t, c, i, o) { var a = i === 0 ? 1 : rg(t * c.len, -.2, .12), b = o === 0 ? 1 : 1 - rg((t - 1) * c.len, -.06, .2); n.style.opacity = (a * b).toFixed(3); return a * b; }

/* ---------------------------------------------------------------- About us */
var SL = 9;
function opening(n) {
  var paint = board($('canvas', n), 2), sl = $('.sf-slats', n), i, k = [], sub = $('.sf-sub', n), hint = $('.sf-hint', n), words = $('.sf-words', n), shade = $('.sf-shade', n);
  for (i = 0; i < SL; i++) k.push(el('i', '', '', sl));
  words.innerHTML = words.textContent.trim().split(/\s+/).map(function (w) { return '<span>' + w + '</span>'; }).join(' ');
  var sp = all('span', words), key = '', T = null;
  function layout(W, H) {
    var F = Math.min(W * .27, H * .39), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), A = 'G-FORCE', B = '19013', font = function (s) { return '400 ' + s + 'px Anton, Impact, sans-serif'; };
    g.font = font(100); var wa = g.measureText(A).width / 100, wb = g.measureText(B).width / 100;
    F = Math.min(F, W * .92 / wa); var L = F * 1.08, y1 = H * .455 - L * .5 + F * .38, y2 = y1 + L, x1 = W / 2 - wa * F / 2, x2 = W / 2 - wb * F / 2;
    /* find the middle of the thickest part of the second "1": the camera flies through it */
    g.font = font(100); var ox = g.measureText('190').width, ow = Math.ceil(g.measureText('1').width); c.width = ow; c.height = 130; g = c.getContext('2d'); g.font = font(100); g.fillText('1', 0, 110);
    var d = g.getImageData(0, 0, ow, 130).data, x, y = 65, s = -1, e = -1; for (x = 0; x < ow; x++) if (d[(y * ow + x) * 4 + 3] > 200) { if (s < 0) s = x; e = x; }
    if (s < 0) { s = ow * .4; e = ow * .7; }
    var ch = [], row = function (str, x0, yy) { var q = 0; g.font = font(100); str.split('').forEach(function (l, j) { ch.push({ l: l, x: x0 + g.measureText(str.slice(0, j)).width / 100 * F, y: yy, i: q++ }); }); };
    row(A, x1, y1); row(B, x2, y2);
    return { F: F, font: font(F), ch: ch, fx: x2 + (ox + (s + e) / 2) / 100 * F, fy: y2 - .45 * F, stem: (e - s) / 100 * F };
  }
  return function (t, c) {
    var W = c.W, H = c.H, q = t * c.len, z = cl(q / 1.35);
    if (key !== W + 'x' + H + (document.fonts && document.fonts.check('400 20px Anton'))) { key = W + 'x' + H + (document.fonts && document.fonts.check('400 20px Anton')); T = layout(W, H);
      var iw = Math.max(W, H * 900 / 675), ih = iw * 675 / 900; k.forEach(function (s, j) { var w = W / SL; s.style.left = (j * w) + 'px'; s.style.width = (w + 1) + 'px'; s.style.backgroundSize = iw + 'px ' + ih + 'px'; s.style.backgroundPosition = (-(iw - W) / 2 - j * w) + 'px ' + (-(ih - H) * .42) + 'px'; }); }
    /* photo, then slats that turn away */
    var leave = q - 3.05;
    k.forEach(function (s, j) { var d = rg(leave, (j % 3) * .1 + j * .03, (j % 3) * .1 + j * .03 + .55); s.style.transform = 'translate3d(0,' + (j % 2 ? 1 : -1) * d * H * .55 + 'px,' + (-d * 300) + 'px) rotateY(' + (d * 92) + 'deg)'; });
    sl.style.transform = 'scale(' + (1.35 - .35 * out(z)).toFixed(4) + ')';
    /* wordmark window */
    var g = paint(W, H);
    if (z < 1) {
      var e = Math.pow(z, 1.5), S = Math.exp(Math.log(Math.max(W, H) * 1.7 / T.stem) * e), m = sm(z * 1.5), px = mix(T.fx, W / 2, m), py = mix(T.fy, H / 2, m);
      g.fillStyle = INK; g.fillRect(0, 0, W, H);
      var draw = function () { g.save(); g.translate(px, py); g.scale(S, S); g.translate(-T.fx, -T.fy); g.font = T.font; T.ch.forEach(function (h, j) { var u = out((c.age - .1 - j * .055) / .8); if (u <= 0) return; var bob = Math.sin(c.now / 900 + j * .7) * 3 * (1 - m); g.save(); g.beginPath(); g.rect(h.x - T.F * .1, h.y - T.F * 1.05, T.F, T.F * 1.2); if (u < 1) g.clip(); g.fillText(h.l, h.x, h.y + (1 - u) * T.F * 1.2 + (RM ? 0 : bob)); g.restore(); }); g.restore(); };
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; draw();
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1 - rg(z, .08, .5); if (g.globalAlpha > 0) { g.fillStyle = LIME; draw(); }
      g.globalAlpha = 1;
    }
    sub.style.opacity = 1 - rg(z, 0, .2); hint.style.opacity = (c.age > 1.4 ? 1 : 0) * (1 - rg(z, 0, .12));
    /* sentence lights up word by word */
    var r = rg(q, 1.35, 1.6), gone = rg(leave, -.05, .25); shade.style.opacity = r * (1 - rg(leave, .2, .6)); words.style.opacity = r * (1 - gone); words.style.transform = 'translateY(' + ((1 - r) * 60 - gone * 120) + 'px)';
    sp.forEach(function (s, j) { s.style.opacity = mix(.16, 1, cl((q - 1.5) / 1.3 * (sp.length + 4) - j)).toFixed(2); });
  };
}

function road(n) {
  var tr = $('.sf-track', n), st = all('.sf-stop', n), bot = $('.sf-bot', n), wh = all('.wh', n), line = $('.sf-roadl', n), lastX = null, tilt = 0;
  return function (t, c) {
    var o = fade(n, t, c), w = c.small ? c.W * .96 : c.W * .72, len = w * st.length - c.W + c.W * .06, x = mix(0, len, cl(t));
    st.forEach(function (s) { s.style.width = w + 'px'; });
    tr.style.transform = 'translate3d(' + (-x) + 'px,0,0)'; line.style.backgroundPositionX = -(x % 96) + 'px';
    st.forEach(function (s, i) {
      var rel = (i * w - x) / c.W;                       /* 0 = at the left edge */
      s.children[0].style.transform = 'translate3d(' + (rel * c.W * .25) + 'px,0,0)';
      var k = out((1 - rel) / .55); s.children[1].style.transform = 'translate3d(0,' + (1 - k) * 90 + 'px,0)'; s.children[1].style.opacity = k;
      if (s.children[2]) s.children[2].style.transform = 'perspective(900px) rotateX(' + mix(62, 18, cl(1 - rel)) + 'deg) rotateZ(' + (rel * 60 + 8) + 'deg) scale(' + mix(.7, 1, cl(1.2 - rel)) + ')';
    });
    var dx = lastX === null ? 0 : x - lastX; lastX = x; tilt += (cl(dx * .35, -7, 7) - tilt) * .12;
    wh.forEach(function (q) { q.setAttribute('transform', q.getAttribute('data-at') + ' rotate(' + (x * 1.1 % 360).toFixed(1) + ')'); });
    bot.style.transform = 'translate3d(' + ((1 - rg(t, -.05, .06)) * -c.W * .5 + rg(t, .94, 1.04) * c.W * 1.1) + 'px,' + (Math.sin(x / 38) * 1.6) + 'px,0) rotate(' + (-tilt) + 'deg)';
    return o;
  };
}

function trophies(n) {
  var ring = $('.sf-ring', n), cards = all('.sf-aw', n), bk = $('.sf-back', n), hd = $('.sf-orh', n), N = cards.length;
  return function (t, c) {
    fade(n, t, c); var pos = mix(-.9, N - 1 + .3, cl(t)), R = c.small ? c.W * .95 : Math.min(c.W * .42, 640), st = 360 / N, dy = c.small ? 74 : 92;
    cards.forEach(function (k, i) { var d = i - pos, a = d * st, cs = Math.cos(a * Math.PI / 180); k.style.transform = 'translateZ(' + (-R) + 'px) rotateY(' + a + 'deg) translateZ(' + R + 'px) translateY(' + (d * dy) + 'px)'; k.style.opacity = cl(1.6 - Math.abs(d) * .3).toFixed(2); k.style.filter = 'brightness(' + mix(.35, 1, cl(cs * 1.2)).toFixed(2) + ')'; });
    ring.style.transform = 'rotateX(' + (-5 + Math.sin(c.now / 2600) * 2) + 'deg)';
    bk.style.transform = 'translateY(-50%) translateX(' + mix(18, -18, cl(t)) + '%)';
  };
}

function robots(n) {
  var rb = all('.sf-rb', n), st = all('.sf-st div', n), paint = board($('canvas', n), 1), R = rnd(7), ln = []; for (var i = 0; i < 70; i++) ln.push([R(), R(), R()]);
  return function (t, c) {
    fade(n, t, c); var a = out((t + .05) / .34), g = paint(c.W, c.H), sp = 1 - rg(t, .2, .5);
    ln.forEach(function (l) { var x = ((l[0] * 1.4 + c.now * .0009 * (.4 + l[2])) % 1.4 - .2) * c.W, w = (40 + 260 * l[2]) * (.3 + sp); g.globalAlpha = (.1 + .5 * sp) * (.3 + l[2] * .7); g.fillStyle = l[2] > .7 ? LIME : '#55554f'; g.fillRect(l[1] > .5 ? x : c.W - x, l[1] * c.H, w, 2 + l[2] * 2); }); g.globalAlpha = 1;
    var f = Math.sin(c.now / 700) * 8;
    rb[0].style.left = c.small ? '6vw' : '4%'; rb[1].style.left = 'auto'; rb[1].style.right = c.small ? '10vw' : '6%';
    rb[0].style.transform = 'translate3d(' + (-(1 - a) * c.W * .9) + 'px,' + f + 'px,0) rotate(' + ((1 - a) * -20) + 'deg)';
    var b = out((t - .1) / .34); rb[1].style.transform = 'translate3d(' + ((1 - b) * c.W * .9) + 'px,' + (-f) + 'px,0) rotate(' + ((1 - b) * 20) + 'deg)';
    st.forEach(function (s, i) { var k = cl((t - .38 - i * .07) / .22), h = s.firstElementChild, to = s.getAttribute('data-n').split('|'); s.style.opacity = sm(k * 2); s.style.transform = 'translateY(' + (1 - out(k)) * 70 + 'px)'; var tx = to[0] + to[1].split('–').map(function (q) { return Math.round(q * out(k)); }).join('–'); if (h.textContent !== tx) h.textContent = tx; });
  };
}

function people(n) {
  var nm = all('.sf-nm', n), mid = $('.sf-mid', n), paint = board($('canvas', n), 1), R = rnd(11), star = []; for (var i = 0; i < 260; i++) star.push([R() * 2 - 1, R() * 2 - 1, R()]);
  return function (t, c) {
    fade(n, t, c, 1, 0); var N = nm.length, far = 2600, step = 430, cam = mix(-300, N * step + 900, cl(t / .86)), P = 900;
    var g = paint(c.W, c.H); star.forEach(function (s) { var z = ((s[2] * 2000 - cam * .9) % 2000 + 2000) % 2000 + 30, k = P / z, x = c.W / 2 + s[0] * c.W * .8 * k, y = c.H / 2 + s[1] * c.H * .8 * k; if (x < 0 || y < 0 || x > c.W || y > c.H) return; g.globalAlpha = cl(1 - z / 2000); g.fillStyle = LIME; var r = cl(k * 1.4, 1, 5); g.fillRect(x, y, r, r * (1 + k * 1.5)); }); g.globalAlpha = 1;
    nm.forEach(function (e, i) { var z = i * step + 700 - cam; if (z < 90 || z > far) { e.style.opacity = 0; return; } var k = P / z * .85, an = i * 2.4, x = Math.cos(an) * c.W * (c.small ? .2 : .3), y = Math.sin(an) * c.H * .27; e.style.opacity = (cl((far - z) / 900) * cl((z - 90) / 220)).toFixed(2); e.style.zIndex = 100 - i; e.style.transform = 'translate(-50%,-50%) translate(' + (x * k) + 'px,' + (y * k) + 'px) scale(' + k.toFixed(3) + ')'; });
    var m = rg(t, .84, .96); mid.style.opacity = m; mid.style.transform = 'scale(' + mix(.5, 1, back(m)) + ')'; mid.style.visibility = m ? '' : 'hidden';
  };
}

/* ---------------------------------------------------- Community & Outreach */
function wall(n) {
  var w = $('.sf-wl', n), src = $('.sf-wl', n).getAttribute('data-p').split(','), cols = [], m = $('.sf-mid', n), dim = $('.sf-dim', n), i, j, hint = $('.sf-hint', n);
  for (i = 0; i < 6; i++) { var d = el('div', '', '', w); cols.push(d); for (j = 0; j < 6; j++) { var im = el('img', '', '', d); im.alt = ''; im.decoding = 'async'; im.src = 'assets/img/' + src[(i * 5 + j * 3) % src.length] + '.jpg'; } }
  return function (t, c) {
    fade(n, t, c, 0); var a = out(c.age / 1.4), z = Math.pow(cl(t), 1.6);
    w.style.transform = 'translateZ(' + (mix(-900, -120, a) + z * 760) + 'px) rotateX(' + mix(38, 14, z) + 'deg) rotateZ(' + mix(-18, -4, z) + 'deg)';
    cols.forEach(function (d, i) { var s = i % 2 ? 1 : -1; d.style.transform = 'translate3d(0,' + (-160 + s * (90 - t * 420) + Math.sin(c.now / 3000 + i) * 26) + 'px,0)'; });
    var o = rg(t, .5, .85); m.style.opacity = 1 - o; m.style.transform = 'scale(' + (1 + o * 1.6) + ')'; dim.style.opacity = 1 - o * .8; hint.style.opacity = 1 - rg(t, 0, .1);
  };
}

function crowd(n) {
  var N = 1530, paint = board($('canvas', n), 1.5), cap = all('.sf-cap', n), sh = cap.map(function (c) { return c.getAttribute('data-n'); }), R = rnd(23), pts = null, key = '', i, seed = [];
  for (i = 0; i < N; i++) seed.push([R(), R(), R(), R()]);
  function text(s, W, H) {
    var c = document.createElement('canvas'), w = 700, h = 300; c.width = w; c.height = h; var g = c.getContext('2d', { willReadFrequently: true }); g.font = '400 240px Anton, Impact, sans-serif'; var m = g.measureText(s).width, f = Math.min(240, 240 * 680 / m); g.font = '400 ' + f + 'px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.fillText(s, w / 2, 150 + f * .37);
    var d = g.getImageData(0, 0, w, h).data, L = [], x, y; for (y = 0; y < h; y += 2) for (x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3] > 128) L.push([x - w / 2, y - h / 2]);
    var k = Math.min(W * .92 / 700, H * .62 / 260), o = [], st = L.length / N, q = rnd(5); for (x = 0; x < N; x++) { var p = L[Math.floor(x * st)] || [0, 0]; o.push([W / 2 + (p[0] + q() * 2) * k, H * .42 + (p[1] + q() * 2) * k]); }
    /* mix the order so every person travels a different way */
    for (x = N - 1; x > 0; x--) { var j = Math.floor(q() * (x + 1)), tt = o[x]; o[x] = o[j]; o[j] = tt; } return o;
  }
  return function (t, c) {
    fade(n, t, c); var W = c.W, H = c.H, K = W + 'x' + H + (document.fonts && document.fonts.check('400 20px Anton')); if (K !== key) { key = K; pts = sh.map(function (s) { return text(s, W, H); }); pts.unshift(seed.map(function (s) { return [s[0] * W * 1.3 - W * .15, s[1] * H * 1.3 - H * .15]; })); }
    var M = sh.length, u = cl(t * 1.02 + .03) * M, a = Math.min(M - 1, Math.floor(u)), f = u - a, g = paint(W, H), r = c.small ? 2.4 : Math.max(4, W / 290), i, s, A = pts[a], B = pts[a + 1];
    for (i = 0; i < N; i++) { s = seed[i]; var e = sm((f - s[2] * .16) / .36), arc = Math.sin(e * Math.PI), x = mix(A[i][0], B[i][0], e), y = mix(A[i][1], B[i][1], e), an = s[3] * 6.28 + e * 5, w = arc * (60 + 190 * s[0]);
      x += Math.cos(an) * w + Math.sin(c.now / 900 + i) * 1.1; y += Math.sin(an) * w * .7 + Math.cos(c.now / 800 + i * 1.3) * 1.1; g.fillStyle = s[3] < .12 ? '#ffffff' : s[3] < .24 ? '#8fb300' : LIME; var q = r * (1 + arc * .7 * s[1]); g.fillRect(x - q / 2, y - q / 2, q, q); }
    cap.forEach(function (k, i) { var d = u - i, o = rg(d, .3, .5) * (i === M - 1 ? 1 : 1 - rg(d, .92, 1.08)); k.style.opacity = o; k.style.transform = 'translate(-50%,' + ((1 - rg(d, .3, .5)) * 40) + 'px)'; });
  };
}

/* hand-drawn, simplified outlines of the continents (longitude, latitude) */
var LAND = [
 [-166,66,-156,71,-128,70,-110,68,-95,69,-82,68,-82,63,-94,59,-92,57,-82,55,-79,52,-77,56,-78,62,-70,61,-64,58,-56,52,-65,49,-61,46,-70,43,-74,40,-76,35,-81,31,-80,25,-82,28,-85,30,-94,29,-97,26,-97,21,-94,18,-90,21,-87,21,-88,16,-83,15,-83,10,-79,9,-82,8,-87,13,-94,16,-105,20,-106,23,-112,30,-114,31,-110,23,-117,32,-122,37,-124,43,-124,48,-132,56,-141,60,-152,59,-164,55,-158,58,-165,62],
 [-78,8,-72,12,-61,10,-51,4,-44,-2,-35,-6,-39,-14,-41,-22,-48,-26,-54,-34,-58,-38,-65,-42,-69,-51,-72,-54,-75,-50,-73,-40,-71,-30,-70,-18,-76,-14,-81,-5,-79,2],
 [-55,60,-43,60,-22,70,-20,76,-30,83,-60,82,-72,78,-58,75,-53,68],
 [-17,15,-16,21,-10,30,-6,36,10,37,11,33,20,31,32,31,35,28,38,20,43,12,51,12,47,4,40,-3,41,-15,35,-20,35,-25,32,-29,27,-34,18,-34,12,-18,14,-10,9,-1,9,4,4,6,-8,4,-13,9],
 [44,-25,47,-25,50,-15,49,-12,44,-17],
 [-9,37,-9,43,-1,44,-4,48,3,51,8,54,9,57,12,56,11,54,20,55,24,59,30,60,22,60,25,65,20,64,17,61,18,59,14,55,11,59,5,59,5,62,14,68,25,71,40,67,44,68,68,69,73,72,81,73,104,78,113,74,140,73,160,70,180,69,179,65,170,60,163,59,161,53,156,51,156,57,163,61,155,59,142,59,135,54,141,52,140,47,130,42,129,36,126,34,126,38,122,40,118,39,122,37,119,35,122,30,117,23,110,21,106,19,109,12,105,9,100,13,103,2,98,9,98,16,94,16,91,22,87,21,80,15,80,10,77,8,73,17,72,21,67,25,57,26,56,27,50,30,48,30,52,24,56,26,59,22,55,17,44,13,43,16,35,28,34,31,36,36,27,37,26,40,29,41,41,41,37,45,39,47,33,46,30,46,28,41,23,40,24,38,22,37,19,42,13,45,18,40,16,38,12,42,8,44,3,43,-1,37],
 [-5,50,1,51,0,53,-3,58,-5,58,-3,54,-5,52], [-10,52,-6,52,-6,55,-9,54], [-24,65,-14,65,-19,63], 
 [130,31,136,34,141,36,142,41,140,41,137,36,131,34], [140,42,145,43,142,45],
 [80,9,82,7,80,6], [95,5,104,-2,106,-6,101,-2], [105,-6,115,-8,114,-9,106,-7], [109,1,117,7,119,1,116,-4,110,-2], [119,1,125,1,121,-2,123,-5,120,-5], [131,-1,141,-3,148,-6,150,-10,143,-8,138,-8,134,-4], [120,18,122,18,124,12,126,7,122,7,121,13],
 [114,-22,122,-18,130,-12,136,-12,135,-15,140,-17,142,-11,146,-19,153,-26,150,-37,144,-39,138,-35,131,-31,115,-34], [145,-41,148,-41,147,-43], [173,-35,178,-38,175,-41,173,-39], [172,-41,174,-42,168,-46,167,-45],
 [-84,22,-75,20,-77,20], [-74,20,-69,19,-72,18]
];
function globe(n) {
  var paint = board($('canvas', n), 1.5), pl = all('.sf-pl', n), pts = [], D = Math.PI / 180;
  var C = pl.map(function (p) { return p.getAttribute('data-c').split(',').map(Number); });         /* lon, lat, zoom, 1 = arc from Mumbai */
  function hit(x, y) { return LAND.some(function (P) { var c = false, i, j; for (i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > y) !== (P[j + 1] > y) && x < (P[j] - P[i]) * (y - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; }); }
  function vec(lo, la) { lo *= D; la *= D; return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)]; }
  var la, lo; for (la = -56; la < 84; la += 2.1) for (lo = -180; lo < 180; lo += 2.1 / Math.cos(la * D)) { var ind = lo > 67 && lo < 98 && la > 6 && la < 36; if (!ind && hit(lo, la)) pts.push(vec(lo, la)); }
  for (la = 6; la < 36; la += 1) for (lo = 67; lo < 98; lo += 1 / Math.cos(la * D)) if (hit(lo, la)) pts.push(vec(lo, la));
  var V = C.map(function (c) { return vec(c[0], c[1]); });
  return function (t, c) {
    fade(n, t, c); var N = C.length, u = cl(t) * (N - .3), a = Math.min(N - 1, Math.floor(u)), b = Math.min(N - 1, a + 1), f = u - a, e = rg(f, .62, 1), W = c.W, H = c.H;
    var lon = mix(C[a][0], C[b][0], e), lat = mix(C[a][1], C[b][1], e) - 4, hop = Math.abs(C[a][0] - C[b][0]) > 30 ? Math.sin(e * Math.PI) : 0, z = mix(C[a][2], C[b][2], e) * (1 - hop * .42), intro = rg(t, -.06, .07);
    lon -= (1 - intro) * 150; z *= mix(.35, 1, intro);
    var last = a === N - 1; if (last) { lon += (c.now / 90) % 360; }
    var R0 = Math.min(W, H) * (c.small ? .4 : .42), R = R0 * z, cx = W * (c.small ? .5 : .67), cy = H * (c.small ? .36 : .5), sl = Math.sin(lon * D), kl = Math.cos(lon * D), sp = Math.sin(lat * D), cp = Math.cos(lat * D);
    function pr(p, k) { var x = p[0] * kl - p[2] * sl, w = p[0] * sl + p[2] * kl, y = p[1] * cp - w * sp, d = p[1] * sp + w * cp; k = k || 1; return [cx + x * R * k, cy - y * R * k, d]; }
    var g = paint(W, H), gr = g.createRadialGradient(cx - R * .3, cy - R * .35, R * .1, cx, cy, R); gr.addColorStop(0, '#20240f'); gr.addColorStop(1, '#10110c'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.lineWidth = 2; g.strokeStyle = '#4b5716'; g.stroke();
    var dot = Math.max(1.3, R * .0085 / Math.sqrt(z)); pts.forEach(function (p) { var q = pr(p); if (q[2] < 0 || q[0] < -9 || q[0] > W + 9 || q[1] < -9 || q[1] > H + 9) return; g.globalAlpha = .25 + .6 * q[2]; g.fillStyle = '#b9b9ae'; g.fillRect(q[0] - dot / 2, q[1] - dot / 2, dot, dot); }); g.globalAlpha = 1;
    V.forEach(function (p, i) {
      if (i >= N - 1 && C[i][3] !== 1) return; var k = i < a ? 1 : i === a ? (i ? rg(f, 0, .3) : 1) : 0; if (i === a + 1) k = rg(f, .72, 1) * .5; if (!k) return;
      if (i) { var m = V[0], dt = Math.acos(cl(m[0] * p[0] + m[1] * p[1] + m[2] * p[2], -1, 1)), s, lift = Math.min(.45, dt * .5), pen = false; g.strokeStyle = LIME; g.lineWidth = i === a ? 4 : 2; g.globalAlpha = i === a ? 1 : .55; g.beginPath(); for (s = 0; s <= 48; s++) { var h = s / 48; if (h > k) break; var A = Math.sin((1 - h) * dt) / Math.sin(dt), B = Math.sin(h * dt) / Math.sin(dt), q = pr([m[0] * A + p[0] * B, m[1] * A + p[1] * B, m[2] * A + p[2] * B], 1 + Math.sin(h * Math.PI) * lift); if (q[2] < -.12) { pen = false; continue; } if (pen) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); pen = true; } g.stroke(); g.globalAlpha = 1; }
      var o = pr(p); if (o[2] < 0) return; if (i === a && !last) { var pu = (c.now / 1100) % 1; g.strokeStyle = LIME; g.globalAlpha = 1 - pu; g.lineWidth = 3; g.beginPath(); g.arc(o[0], o[1], 8 + pu * 46, 0, 7); g.stroke(); g.globalAlpha = 1; }
      g.fillStyle = i === a ? '#fff' : LIME; g.beginPath(); g.arc(o[0], o[1], i === a ? 9 : 6, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
      if (i === a || (z > 2 && i < a)) { g.font = '700 ' + (i === a ? 19 : 15) + 'px "Space Grotesk", sans-serif'; g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 5; var nm = pl[i].getAttribute('data-l'), lx = o[0] + 15, ly = o[1] + (i === 1 ? 24 : -8); if (nm) { g.strokeText(nm, lx, ly); g.fillText(nm, lx, ly); } }
    });
    var sh = c.small ? g.createLinearGradient(0, H * .55, 0, H * .8) : g.createLinearGradient(W * .3, 0, W * .52, 0); sh.addColorStop(0, c.small ? '#0b0b0b00' : '#0b0b0bf0'); sh.addColorStop(1, c.small ? '#0b0b0bf0' : '#0b0b0b00'); g.fillStyle = sh; g.fillRect(0, 0, W, H);
    pl.forEach(function (p, i) { var d = u - i, s = i ? rg(d, -.08, .12) : 1, x = i === N - 1 ? 0 : rg(d, .72, .9), o = s * (1 - x); p.style.opacity = o; p.style.transform = 'translateY(' + (c.small ? 0 : -50) + '%) translateY(' + ((1 - s) * 80 - x * 80) + 'px)'; });
  };
}

function orbits(n) {
  var it = all('.sf-or', n), paint = board($('canvas', n), 1.5), G = { a: [], b: [], d: [], e: [] }, mid = null;
  it.forEach(function (e) { var k = e.getAttribute('data-r'); if (k === 'c') mid = e; else G[k].push(e); });
  if (innerWidth < 761) ['d', 'e'].forEach(function (k) { G[k] = G[k].filter(function (e, i) { if (i % 2) e.remove(); return !(i % 2); }); });
  return function (t, c) {
    fade(n, t, c); var W = c.W, H = c.H, cx = W / 2, cy = H * .57, tl = c.small ? mix(1.7, 1.35, cl(t)) : mix(.62, .36, cl(t)), g = paint(W, H), B = c.small ? W * .44 : Math.min(W * .47, H * .95);
    var RR = { a: [c.small ? .5 : .4, 1, .0], b: [c.small ? .72 : .62, -1.3, .12], d: [.82, .8, .2], e: [1, -.65, .28] };
    Object.keys(G).forEach(function (k) {
      var q = RR[k], open = back((t + .05 - q[2]) / .3), R = B * q[0] * open; if (open <= 0) { G[k].forEach(function (e) { e.style.opacity = 0; }); return; }
      g.strokeStyle = k === 'a' ? LIME : '#4a4a44'; g.lineWidth = k === 'a' ? 2.5 : 1.5; g.globalAlpha = cl(open); g.beginPath(); g.ellipse(cx, cy, Math.max(0, R), Math.max(0, R * tl), 0, 0, 7); g.stroke(); g.globalAlpha = 1;
      G[k].forEach(function (e, i) { var an = i / G[k].length * 6.283 + q[1] * (c.now / 14000 + t * 1.6), s = Math.sin(an), dp = (s + 1) / 2, sc = mix(.62, 1.08, dp); e.style.transform = 'translate(' + (cx + Math.cos(an) * R).toFixed(1) + 'px,' + (cy + s * R * tl).toFixed(1) + 'px) translate(-50%,-50%) scale(' + sc.toFixed(3) + ')'; e.style.opacity = (cl(open) * mix(.35, 1, dp)).toFixed(2); e.style.zIndex = Math.round(dp * 60) + 10; });
    });
    var p = back((t + .1) / .2); mid.style.transform = 'translate(' + cx + 'px,' + cy + 'px) translate(-50%,-50%) scale(' + Math.max(0, p) + ')'; mid.style.zIndex = 40;
  };
}

function labs(n) {
  var host = $('.sf-iso', n), i, s = '', P = [[2, 0], [1, 0], [2, 1], [0, 0], [1, 1], [0, 1], [2, 2]], num = $('.sf-ln', n), rows = all('[data-in]', n);
  var pos = [[330, 90], [210, 160], [450, 160], [90, 230], [330, 230], [210, 300], [450, 300]];
  for (i = 0; i < 7; i++) { var x = pos[i][0], y = pos[i][1] + 120; s += '<g transform="translate(' + x + ' ' + y + ')"><path d="M0 -62 L108 0 L0 62 L-108 0Z" fill="#1a1d0e" stroke="#4b5716" stroke-width="2"/><g class="lb"><path d="M-84 0 L0 48 L0 -62 L-84 -110Z" fill="#d4ff1a"/><path d="M84 0 L0 48 L0 -62 L84 -110Z" fill="#93b30d"/><path d="M0 -62 L84 -110 L0 -158 L-84 -110Z" fill="#f2ffb0"/><path d="M-66 -40 L-44 -27 L-44 -57 L-66 -70Z M-34 -21 L-12 -8 L-12 -38 L-34 -51Z" fill="#0b0b0b"/><path d="M26 33 L26 -20 L52 -35 L52 18Z" fill="#0b0b0b"/><text transform="matrix(.87 -.5 0 1 14 -30)" font-family="Anton,Impact,sans-serif" font-size="26" fill="#0b0b0b">Lab ' + (i + 1) + '</text></g></g>'; }
  host.innerHTML = '<svg viewBox="-30 -80 720 590" aria-hidden="true">' + s + '</svg>'; var g = all('.lb', host);
  return function (t, c) {
    fade(n, t, c); var k = 0; g.forEach(function (e, i) { var d = (t - .28 - i * .075) / .13, u = back(d); if (d >= .5) k++; e.setAttribute('transform', 'translate(0 ' + (-(1 - out(d)) * 260).toFixed(1) + ') scale(' + Math.max(.001, mix(.4, 1, u)).toFixed(3) + ' ' + Math.max(.001, u).toFixed(3) + ')'); e.setAttribute('opacity', cl(d * 3)); });
    if (num.textContent !== String(k)) num.textContent = k;
    rows.forEach(function (r) { var a = +r.getAttribute('data-in'), q = rg(t, a, a + .12); r.style.opacity = q; r.style.transform = 'translateX(' + ((1 - q) * -80) + 'px)'; });
  };
}
function ending(n) { var m = $('.sf-mid', n), paint = board($('canvas', n), 1), R = rnd(3), S = []; for (var i = 0; i < 90; i++) S.push([R(), R(), R()]); return function (t, c) { fade(n, t, c, 1, 0); var k = back((t + .15) / .6), g = paint(c.W, c.H); m.style.transform = 'scale(' + mix(.7, 1, k) + ')'; S.forEach(function (s) { var y = c.H * (1.1 - ((s[1] + c.now * .00006 * (1 + s[2] * 2)) % 1.2)), r = 3 + s[2] * 7; g.globalAlpha = .15 + s[2] * .5; g.fillStyle = LIME; g.fillRect(s[0] * c.W, y, r, r); }); }; }

function start() {
  var a = document.getElementById('about'), b = document.getElementById('outreach');
  if (a && a.classList.contains('sf')) film(a, [
    { name: 'G-Force 19013', len: 3.6, s: '#sf-open', make: opening }, { name: 'Our road', len: 4.6, s: '#sf-road', make: road }, { name: 'Trophies', len: 3.4, s: '#sf-tro', make: trophies },
    { name: 'Our robots', len: 1.9, s: '#sf-rob', make: robots }, { name: 'The people', len: 3.6, s: '#sf-ppl', make: people }]);
  if (b) film(b, [
    { name: 'Community and outreach', len: 1.5, s: '#sf-wall', make: wall }, { name: 'In numbers', len: 4.4, s: '#sf-num', make: crowd }, { name: 'Where we reached', len: 4.6, s: '#sf-glo', make: globe },
    { name: 'Teams around us', len: 2.2, s: '#sf-orb', make: orbits }, { name: 'Dharavi', len: 2.2, s: '#sf-lab', make: labs }, { name: 'Join in', len: .7, s: '#sf-end', make: ending }]);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
