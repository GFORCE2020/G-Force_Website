/* offline.js: keeps this tool on the device, so it opens without internet after one visit (see /sw.js).
   Use: <script src="/assets/app/offline.js" data-app="scorer"></script>. The files are listed in offline.json. */
(function () {
  var app = document.currentScript.dataset.app, sw = navigator.serviceWorker, K = 'gf-offline:' + app, last = 0;
  if (!sw || !/^https?:$/.test(location.protocol)) return;
  try { last = +localStorage.getItem(K) || 0; } catch (e) { }
  addEventListener('load', function () {
    setTimeout(function () {
      sw.register('/sw.js').then(function () { return sw.ready; }).then(function (r) {
        if (Date.now() - last < 36e5) return; // all files are checked at most once an hour
        return fetch('/assets/app/offline.json').then(function (x) { return x.json(); }).then(function (l) {
          var used = performance.getEntriesByType('resource').map(function (x) { return x.name; }), css = [].map.call(document.querySelectorAll('link[rel=stylesheet][href*="fonts.googleapis"]'), function (x) { return x.href; });
          var all = [location.href.split(/[?#]/)[0]].concat(l.all, l[app] || [], css, used);
          sw.addEventListener('message', function (e) { if (e.data && e.data.gfOffline && !e.data.bad) try { localStorage.setItem(K, Date.now()); } catch (x) { } });
          sw.startMessages && sw.startMessages();
          r.active.postMessage({ keep: all.filter(function (u, i) { return u && all.indexOf(u) === i; }) });
        });
      }).catch(function () { });
    }, 1500);
  });
})();
