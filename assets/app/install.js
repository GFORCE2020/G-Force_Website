/* install.js: installs a G-FORCE tool (Scorer, Simulator, Scouter, How To, Rule Finder, blog) as its own app.
   Each tool's name, icon and address are in assets/app/<tool>.json.
   On a tool page it adds the "Install app" button, and shows any [data-install] button the page has. On the main website (data-app="home") the "Install as app" buttons
   install the tool of the section on screen, without leaving the website.
   Tap: the browser's own install box, or short steps where the browser has none. */
(function () {
  var me = document.currentScript.dataset, ask = null, waiting = 0, b, d, home = me.app === 'home';
  var app = home ? '' : me.app, NAME = { scorer: 'BIOBUZZ Scorer', simulator: 'G-FORCE FTC Simulator', scouter: 'BIOBUZZ Scouter', scout: 'G-FORCE Scout', howto: 'FTC How To', rules: 'BIOBUZZ Rule Finder', blog: 'FTC News' };
  var PLACE = { scorer: '#undoBtn', simulator: '#full', scouter: '#lay', scout: '#lay', howto: '#openSearch', rules: '#rAll', blog: '#bWeb' }; // the button goes just before this
  if (window.top !== window) return; // shown inside another page: nothing to install here
  if (matchMedia('(display-mode:standalone)').matches || navigator.standalone === true) { document.documentElement.classList.add('in-app'); return; } // already the app
  // Chrome sends this when the page's app file is ready to install
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); ask = e; seen(true); if (waiting) { clearTimeout(waiting); waiting = 0; box(); } else if (d && d.open) paint(); });
  addEventListener('appinstalled', function () { ask = null; seen(false); if (d && d.open) d.close(); });
  function seen(on) { if (b) b.hidden = !on; if (!home) document.querySelectorAll('[data-install]').forEach(function (x) { x.hidden = !on; }); }
  function file(name) { // tell the browser which app this page offers (none on the rest of the website)
    var l = document.querySelector('link[rel="manifest"]'); if (l) l.remove();
    ask = null; if (!name) return;
    l = document.createElement('link'); l.rel = 'manifest'; l.href = '/assets/app/' + name + '.json'; document.head.appendChild(l);
  }
  function go() { // one tap: open the install box now, or as soon as the browser is ready
    if (ask) return box();
    if (!('onbeforeinstallprompt' in window)) return show();
    clearTimeout(waiting); waiting = setTimeout(function () { waiting = 0; show(); }, 2000);
  }
  function show() { paint(); if (!d.open) d.showModal(); }
  function steps() {
    var u = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1);
    if (/Instagram|FBAN|FBAV/.test(u)) return ['Open this page in ' + (ios ? 'Safari' : 'Chrome') + ' first. Tap the menu at the top and pick the option to open it in your browser.', 'Then tap <b>Install app</b> again.'];
    if (ios) return ['Tap the <b>Share</b> button in Safari.', 'Scroll down and tap <b>Add to Home Screen</b>.', 'Tap <b>Add</b>.'];
    if (/Android/.test(u)) return ['Already installed it? Look for it with your other apps.', 'If not, tap the browser menu (<b>\u22ee</b>).', 'Tap <b>Add to Home screen</b> or <b>Install app</b>.', 'Tap <b>Install</b>.'];
    if (/Firefox/.test(u)) return ['Open this page in <b>Chrome</b> or <b>Edge</b>.', 'Click <b>Install app</b> there.'];
    if (/Macintosh/.test(u) && !/Chrome/.test(u)) return ['In Safari, open the <b>File</b> menu.', 'Click <b>Add to Dock</b>.'];
    return ['Already installed it? Look for it in your Start menu or apps.', 'If not, click the install icon at the right end of the address bar.', 'Click <b>Install</b>.'];
  }
  function box() {
    var e = ask, name = app; ask = null; if (d && d.open) d.close();
    Promise.resolve(e.prompt()).then(function () { return e.userChoice; }).then(function (c) { if (c && c.outcome === 'dismissed' && app === name) file(name); }).catch(show); // said no: get ready for the next tap
  }
  function paint() {
    d.querySelector('h3').textContent = 'Install ' + NAME[app]; d.querySelector('img').src = '/assets/app/' + app + '-192.png';
    d.querySelector('ol').innerHTML = steps().map(function (t) { return '<li>' + t + '</li>'; }).join('');
    d.querySelector('ol').hidden = !!ask; d.querySelector('.gi-now').hidden = !ask;
  }
  function start() {
    var at = home ? null : document.querySelector(PLACE[app]);
    if ((!home && !at) || !window.HTMLDialogElement) return;
    var wide = app === 'rules' || app === 'blog';
    var st = document.createElement('style');
    st.textContent = '#giB{display:inline-flex;align-items:center;justify-content:center;gap:7px;flex:none;min-height:40px;padding:0 15px;border:0;border-radius:99px;background:#d4ff1a;color:#000;font:700 13px "Space Grotesk",system-ui,sans-serif;letter-spacing:0;text-transform:none;white-space:nowrap;cursor:pointer}#giB:hover{background:#fff;color:#000}#giB[hidden],#giD [hidden]{display:none!important}#giB svg{width:18px;height:18px;flex:none}@media(max-width:620px){#giB{width:42px;min-height:42px;padding:0}#giB span{display:none}}' +
      (app === 'scorer' ? '@media(max-width:480px){#giB.row{display:flex;width:100%;margin:0 0 12px;background:none;color:inherit;border:1px solid #8a8a80}#giB.row span{display:inline}}' : '') +
      (wide ? '@media(max-width:620px){#giB.row{display:flex;width:calc(100% - 32px);margin:12px 16px 0}#giB.row span{display:inline}}' : '') +
      (app === 'howto' ? '@media(max-width:1400px){#giB{width:42px;min-height:42px;padding:0}#giB span{display:none}}@media(max-width:760px){#giB{margin-left:auto}#openSearch{margin-left:0!important}}' : '') +
      '#giD{width:min(440px,calc(100vw - 32px));max-height:calc(100dvh - 32px);overflow:auto;box-sizing:border-box;margin:auto;border:1px solid #252523;border-radius:24px;background:#141413;color:#f4f4ee;padding:24px;font:400 16px/1.5 "Space Grotesk",system-ui,sans-serif;text-align:left}#giD::backdrop{background:rgba(0,0,0,.72)}#giD .gi-h{display:flex;align-items:center;gap:14px}#giD img{width:60px;height:60px;border-radius:14px}#giD h3{font:400 27px/1.08 Anton,Impact,sans-serif;letter-spacing:0;text-transform:none;color:#f4f4ee;margin:0;flex:1}#giD ol{list-style:decimal;padding-left:22px;margin:18px 0 0;display:grid;gap:8px}#giD p{margin:14px 0 0;color:#b9b9b0;font-size:14px}#giD button{cursor:pointer}#giD .gi-x{flex:none;width:44px;height:44px;padding:0;border-radius:50%;border:1px solid #3a3a36;background:none;color:#f4f4ee;font-size:16px}#giD .gi-x:hover{background:#d4ff1a;color:#000}#giD .gi-now{display:block;width:100%;margin-top:18px;min-height:48px;border:0;border-radius:99px;background:#d4ff1a;color:#000;font:700 16px "Space Grotesk",system-ui,sans-serif}';
    document.head.appendChild(st);
    if (!home) {
      b = document.createElement('button'); b.type = 'button'; b.id = 'giB'; b.title = 'Install ' + NAME[app] + ' as an app'; b.setAttribute('aria-label', b.title); b.setAttribute('aria-haspopup', 'dialog');
      b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10.5l5 5 5-5M4 20.5h16"/></svg><span>Install app</span>';
      at.parentNode.insertBefore(b, at);
      if (app === 'scorer' || wide) { // on a phone the top bar is full: the button gets its own row under it, with words
        var small = matchMedia(wide ? '(max-width:620px)' : '(max-width:480px)'), top = document.querySelector(wide ? 'header' : 'header.top');
        var put = function () { b.classList.toggle('row', small.matches); if (small.matches) top.after(b); else { var u = document.querySelector(PLACE[app]); u.parentNode.insertBefore(b, u); } };
        put(); small.addEventListener('change', put);
      }
    }
    d = document.createElement('dialog'); d.id = 'giD'; d.setAttribute('aria-labelledby', 'giT');
    d.innerHTML = '<div class="gi-h"><img src="/assets/app/' + (app || 'scorer') + '-192.png" alt="" width="60" height="60"><h3 id="giT">Install</h3><button type="button" class="gi-x" aria-label="Close">\u2715</button></div><button type="button" class="gi-now" hidden>Install</button><ol></ol><p>It opens in its own window with its own icon. It needs internet and updates by itself.</p>';
    document.body.appendChild(d);
    if (home) {
      var pick = function () { // the section on screen decides which app this page offers
        var h = location.hash, n = h === '#scorer' ? 'scorer' : h === '#sim' ? 'simulator' : h === '#scouter' ? 'scouter' : /^#rule/.test(h) ? 'rules' : /^#(blog$|post-)/.test(h) ? 'blog' : '';
        if (n === app) return; app = n; clearTimeout(waiting); waiting = 0; if (d.open) d.close(); file(n);
      };
      pick(); addEventListener('hashchange', pick);
      document.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a.gi'); if (!a || !app || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
        if (/iPhone|iPad|iPod|Instagram|FBAN|FBAV/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) return; // iPhone: the tool's own page must be open to add it
        e.preventDefault(); go();
      });
    } else { b.onclick = go; document.querySelectorAll('[data-install]').forEach(function (x) { x.onclick = go; }); seen(true); }
    d.onclick = function (e) { if (e.target === d || e.target.closest('.gi-x')) d.close(); else if (e.target.closest('.gi-now') && ask) box(); };
    // keys pressed in the box must not reach the tool behind it (Escape still closes the box)
    d.addEventListener('keydown', function (e) { e.stopPropagation(); });
    var q = new URLSearchParams(location.search);
    if (q.get('install')) { // came from "Install as app" on the website
      q.delete('install'); var s = q.toString(); history.replaceState(history.state, '', location.pathname + (s ? '?' + s : '') + location.hash);
      show();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
