/* sw.js: lets the tools (Scorer, Simulator, Scout, Scouter, Rule Finder, How To) open without internet.
   With internet the newest file is always used, and a copy is kept on this device. Without internet, or when the
   network does not answer for 5 seconds, the copy is used. The rest of the website is not touched.
   The list of files for each tool is in assets/app/offline.json; assets/app/offline.js sends it here. */
var CACHE = 'gf-offline-1', down = 0;
var MINE = /^\/(scorer(\.html|\.js)?|gf-link\.js|favicon\.(ico|png)|apple-touch-icon\.png|(scorer|simulator|scout|scouter|rules|howto|blog|assets)(\/.*)?)$/;
var FIXED = /^https:\/\/(fonts\.googleapis\.com\/css2|fonts\.gstatic\.com\/|cdn\.jsdelivr\.net\/npm\/three@)/; // these never change
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (l) { return Promise.all(l.map(function (k) { return /^gf-offline/.test(k) && k !== CACHE ? caches.delete(k) : 0; })); }).then(function () { return caches.open(CACHE); }).then(function (s) { return Promise.all(['/scorer', '/scorer.js'].map(function (p) { return s.delete(location.origin + p); })); /* the scorer moved to /scorer/ */ }).then(function () { return self.clients.claim(); }));
});
// one name for a page, however it is written: /scorer.html, /scorer and /scorer?x=1 are the same copy
function key(u) { u = new URL(u); if (u.origin !== location.origin) return u.href; return u.origin + u.pathname.replace(/\/index(\.html)?$/, '/').replace(/\.html$/, ''); }
function keep(k, res) {
  if (!res.ok || res.status !== 200 || res.type === 'opaqueredirect') return Promise.resolve();
  var c = res.clone();
  return c.blob().then(function (b) { return caches.open(CACHE).then(function (s) { return s.put(k, new Response(b, { status: 200, headers: c.headers })); }); }).catch(function () { });
}
function saved(k) { return caches.open(CACHE).then(function (s) { return s.match(k, { ignoreVary: true }); }); }
function none(req, k) {
  if (req.mode !== 'navigate') return Response.error();
  return saved(k + '/').then(function (r) {
    return r ? Response.redirect(k + '/') : new Response('<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><title>No internet</title><body style="background:#0b0b0a;color:#f4f4ee;font:18px/1.5 system-ui;padding:40px"><h1>No internet</h1><p>Open this page once with internet. After that it works without it.</p>', { status: 503, headers: { 'Content-Type': 'text/html' } });
  });
}
function newest(e) {
  var req = e.request, k = key(req.url);
  var net = fetch(req).then(function (res) { e.waitUntil(keep(k, res)); return res; });
  net.catch(function () { });
  return saved(k).then(function (hit) {
    if (!hit) return net.catch(function () { return none(req, k); });
    if (Date.now() < down) return hit;
    return new Promise(function (ok) {
      var t = setTimeout(function () { down = Date.now() + 30000; ok(hit); }, 5000); // bad venue Wi-Fi: use the copies for a while
      net.then(function (res) { clearTimeout(t); ok(res.status >= 500 ? hit : res); }, function () { clearTimeout(t); ok(hit); });
    });
  });
}
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || r.headers.has('range')) return;
  if (FIXED.test(r.url)) return e.respondWith(saved(r.url).then(function (hit) { return hit || fetch(r).then(function (res) { if (res.type !== 'opaque') e.waitUntil(keep(r.url, res)); return res; }); }));
  if (u.origin === location.origin && MINE.test(u.pathname)) e.respondWith(newest(e));
});
// a tool asks for all its files to be kept, also the ones it has not used yet
function getAll(list) {
  var i = 0, bad = 0;
  function next() {
    if (i >= list.length) return Promise.resolve();
    var u = new URL(list[i++], location.origin).href, fixed = FIXED.test(u);
    return (fixed ? saved(u) : Promise.resolve()).then(function (hit) {
      return hit || fetch(u).then(function (res) { if (!res.ok) { bad++; return; } return keep(fixed ? u : key(u), res.clone()).then(function () { return /css2/.test(u) ? res.text().then(fonts) : 0; }); });
    }).catch(function () { bad++; }).then(next);
  }
  return Promise.all([next(), next(), next(), next()]).then(function () { return bad; });
}
function fonts(css) { // the font files for the letters we use
  var l = [], m, re = /\/\* latin \*\/[^}]*?url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g; while ((m = re.exec(css))) l.push(m[1]);
  return Promise.all(l.map(function (u) { return saved(u).then(function (hit) { return hit || fetch(u).then(function (r) { return keep(u, r); }); }); }));
}
self.addEventListener('message', function (e) {
  if (!e.data || !Array.isArray(e.data.keep)) return;
  e.waitUntil(getAll(e.data.keep.filter(function (u) { u = new URL(u, location.origin); return FIXED.test(u.href) || (u.origin === location.origin && MINE.test(u.pathname)); }).slice(0, 400)).then(function (bad) { if (e.source) e.source.postMessage({ gfOffline: 1, bad: bad }); }));
});
