/* install.js: the "Install app" button on each tool page (scorer, simulator, scouter, How To).
   Each tool is its own app: its name, icon and address are in assets/app/<tool>.json.
   Tap: the browser's own install box if it has one, else short steps for this device. */
(function () {
  var me = document.currentScript.dataset, ask = null, b, d;
  var PLACE = { scorer: '#undoBtn', simulator: '#full', scouter: '#lay', howto: '#openSearch' }; // the button goes just before this
  if (window.top !== window) return; // shown inside another page: nothing to install here
  if (matchMedia('(display-mode:standalone)').matches || navigator.standalone === true) return; // already the app
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); ask = e; if (b) b.hidden = false; if (d && d.open) paint(); });
  addEventListener('appinstalled', function () { ask = null; if (b) b.hidden = true; if (d && d.open) d.close(); });
  function steps() {
    var u = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1);
    if (/Instagram|FBAN|FBAV/.test(u)) return ['Open this page in ' + (ios ? 'Safari' : 'Chrome') + ' first. Tap the menu at the top and pick the option to open it in your browser.', 'Then tap <b>Install app</b> again.'];
    if (ios) return ['Tap the <b>Share</b> button in Safari.', 'Scroll down and tap <b>Add to Home Screen</b>.', 'Tap <b>Add</b>.'];
    if (/Android/.test(u)) return ['Tap the browser menu (<b>\u22ee</b>).', 'Tap <b>Add to Home screen</b> or <b>Install app</b>.', 'Tap <b>Install</b>.'];
    if (/Firefox/.test(u)) return ['Open this page in <b>Chrome</b> or <b>Edge</b>.', 'Click <b>Install app</b> there.'];
    if (/Macintosh/.test(u) && !/Chrome/.test(u)) return ['In Safari, open the <b>File</b> menu.', 'Click <b>Add to Dock</b>.'];
    return ['Click the install icon at the right end of the address bar.', 'Click <b>Install</b>.', 'No icon? Open the browser menu and look for <b>Install</b>. If you see <b>Open in app</b>, you already have it.'];
  }
  function box() { var e = ask; ask = null; if (d.open) d.close(); e.prompt(); }
  function paint() {
    d.querySelector('ol').innerHTML = steps().map(function (t) { return '<li>' + t + '</li>'; }).join('');
    d.querySelector('ol').hidden = !!ask; d.querySelector('.gi-now').hidden = !ask;
  }
  function start() {
    var at = document.querySelector(PLACE[me.app]);
    if (!at || !window.HTMLDialogElement) return;
    var st = document.createElement('style');
    st.textContent = '#giB{display:inline-flex;align-items:center;justify-content:center;gap:7px;flex:none;min-height:40px;padding:0 15px;border:0;border-radius:99px;background:#d4ff1a;color:#000;font:700 13px "Space Grotesk",system-ui,sans-serif;letter-spacing:0;text-transform:none;white-space:nowrap;cursor:pointer}#giB:hover{background:#fff;color:#000}#giB[hidden],#giD [hidden]{display:none!important}#giB svg{width:18px;height:18px;flex:none}@media(max-width:620px){#giB{width:42px;min-height:42px;padding:0}#giB span{display:none}}' +
      (me.app === 'scorer' ? '@media(max-width:480px){#giB.row{display:flex;width:100%;margin:0 0 12px;background:none;color:inherit;border:1px solid #8a8a80}#giB.row span{display:inline}}' : '') +
      (me.app === 'howto' ? '@media(max-width:1400px){#giB{width:42px;min-height:42px;padding:0}#giB span{display:none}}@media(max-width:760px){#giB{margin-left:auto}#openSearch{margin-left:0!important}}' : '') +
      '#giD{width:min(440px,calc(100vw - 32px));max-height:calc(100dvh - 32px);overflow:auto;box-sizing:border-box;margin:auto;border:1px solid #252523;border-radius:24px;background:#141413;color:#f4f4ee;padding:24px;font:400 16px/1.5 "Space Grotesk",system-ui,sans-serif;text-align:left}#giD::backdrop{background:rgba(0,0,0,.72)}#giD .gi-h{display:flex;align-items:center;gap:14px}#giD img{width:60px;height:60px;border-radius:14px}#giD h3{font:400 27px/1.08 Anton,Impact,sans-serif;letter-spacing:0;text-transform:none;color:#f4f4ee;margin:0;flex:1}#giD ol{list-style:decimal;padding-left:22px;margin:18px 0 0;display:grid;gap:8px}#giD p{margin:14px 0 0;color:#b9b9b0;font-size:14px}#giD button{cursor:pointer}#giD .gi-x{flex:none;width:44px;height:44px;padding:0;border-radius:50%;border:1px solid #3a3a36;background:none;color:#f4f4ee;font-size:16px}#giD .gi-x:hover{background:#d4ff1a;color:#000}#giD .gi-now{display:block;width:100%;margin-top:18px;min-height:48px;border:0;border-radius:99px;background:#d4ff1a;color:#000;font:700 16px "Space Grotesk",system-ui,sans-serif}';
    document.head.appendChild(st);
    b = document.createElement('button'); b.type = 'button'; b.id = 'giB'; b.title = 'Install ' + me.name + ' as an app'; b.setAttribute('aria-label', b.title); b.setAttribute('aria-haspopup', 'dialog');
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10.5l5 5 5-5M4 20.5h16"/></svg><span>Install app</span>';
    at.parentNode.insertBefore(b, at);
    if (me.app === 'scorer') { // on a phone the scorer's top bar is full: the button gets its own row under it
      var small = matchMedia('(max-width:480px)'), top = document.querySelector('header.top');
      var put = function () { b.classList.toggle('row', small.matches); if (small.matches) top.after(b); else { var u = document.querySelector(PLACE.scorer); u.parentNode.insertBefore(b, u); } };
      put(); small.addEventListener('change', put);
    }
    d = document.createElement('dialog'); d.id = 'giD'; d.setAttribute('aria-labelledby', 'giT');
    d.innerHTML = '<div class="gi-h"><img src="/assets/app/' + me.app + '-192.png" alt="" width="60" height="60"><h3 id="giT">Install ' + me.name + '</h3><button type="button" class="gi-x" aria-label="Close">\u2715</button></div><button type="button" class="gi-now" hidden>Install</button><ol></ol><p>It opens in its own window with its own icon. It needs internet and updates by itself.</p>';
    document.body.appendChild(d);
    b.onclick = function () { if (ask) box(); else { paint(); d.showModal(); } };
    d.onclick = function (e) { if (e.target === d || e.target.closest('.gi-x')) d.close(); else if (e.target.closest('.gi-now') && ask) box(); };
    // keys pressed in the box must not reach the tool behind it (Escape still closes the box)
    d.addEventListener('keydown', function (e) { e.stopPropagation(); });
    var q = new URLSearchParams(location.search);
    if (q.get('install')) { // came from "Install as app" on the website
      q.delete('install'); var s = q.toString(); history.replaceState(history.state, '', location.pathname + (s ? '?' + s : '') + location.hash);
      paint(); d.showModal();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
