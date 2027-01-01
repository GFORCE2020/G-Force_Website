/* "Which foul is it?" in the Scorer: search what happened, see warning, minor or major, and add it with one tap.
   Data: /rules/fouls.js (rules and penalties from manual TU16), search: /rules/search.js.
   Use: GFFoulHelp.open({ side, setSide, names, add, card, undo }) from scorer.js. */
window.GFFoulHelp = (function () {
  var G = window.GF_FOULS, R = window.GF_RESULT, W = window.GF_WORDS; if (!G || !W) return null;
  var GROUPS = [['Balls', 'G405 G407 G408 G409 G411 G428'], ['Hive and flowers', 'G410 G417 G418'], ['Nectar put in by people', 'G426 G427'], ['Robot against robot', 'G421 G419 G420 G204'], ['Robots', 'G412 G413 G414 G415 G416 G406'], ['Auto and end of match', 'G401 G402 G403 G404'], ['Drive team', 'G422 G423 G424 G425 G101 G102'], ['Before the match and behaviour', 'G203 G301 G302 G303 G304 G305 G201 G202 G205']];
  var TRY = ['ball thrown out', '5 balls', 'pinned', 'nectar too early', 'hit the hive', 'tipped a robot', 'hand in field'];
  var PTS = { m: 5, M: 20 }, el, api, q = '', openId = '', ask = null, msg = '', idx, voc, far = false;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function cap(s) { return s[0].toUpperCase() + s.slice(1); }
  function other(c) { return c === 'red' ? 'blue' : 'red'; }
  function set(s) { var o = {}; W.words(s).forEach(function (w) { o[w] = 1; }); return o; }
  function build() {
    if (idx) return; voc = Object.create(null);
    idx = Object.keys(G).map(function (id) {
      var g = G[id]; W.words(g.t + ' ' + g.k + ' ' + g.s).forEach(function (w) { voc[w] = (voc[w] || 0) + 1; });
      return { g: g, t: set(g.t), k: set(g.k), s: set(g.s + ' ' + g.o.map(function (o) { return o.when; }).join(' ')), p: g.k.split(',').map(function (x) { return W.words(x).join(' '); }) };
    });
  }
  // words for the full Rule Finder (robot parts, judging, ranking): no match rule is about them
  var OTHER = W.words('tie tiebreak tiebreaker breaker motor servo battery charger wifi password portfolio judge judging interview award replay rematch ranking rank advancement hub camera webcam fuse wire weight selection swerve');
  var DANGER = W.words('fire smoke smoking burning sparks');
  var SMALL = { robot: 1, team: 1, someone: 1, went: 1, go: 1, got: 1, get: 1, they: 1, them: 1, their: 1, he: 1, she: 1, was: 1, did: 1, has: 1, have: 1, up: 1, that: 1, thi: 1, other: 1, another: 1, one: 1, foul: 1, minor: 1, major: 1, penalty: 1 };
  function find(text) {
    build(); far = false;
    var m = text.trim().match(/^g\s?(\d{1,3})$/i); if (m) return Object.keys(G).filter(function (id) { return id.indexOf('G' + m[1]) === 0; }).map(function (id) { return G[id]; });
    var all = W.words(text).map(function (w) { return W.fix(w, voc); }), qs = all.filter(function (w) { return !W.STOP[w]; }), key = qs.filter(function (w) { return !SMALL[w]; }), flat = ' ' + all.join(' ') + ' ';
    if (!qs.length) return [];
    if (!W.words(text).some(function (w) { return DANGER.indexOf(w) >= 0; }) && W.words(text).some(function (w) { return OTHER.indexOf(w) >= 0 && !idx.some(function (x) { return x.k[w] || x.t[w]; }); })) { far = true; return []; }
    var L = idx.map(function (x) {
      var s = 0, hit = 0;
      qs.forEach(function (w) {
        var v = x.k[w] ? 3 : x.t[w] ? 3 : x.s[w] ? 1 : 0;
        if (v < 2) W.syn(w).forEach(function (y) { v = Math.max(v, x.k[y] || x.t[y] ? 1.3 : 0); });
        if (SMALL[w]) v *= 0.2; else if (v) hit++;
        s += v;
      });
      x.p.forEach(function (p) { if (p && flat.indexOf(' ' + p + ' ') >= 0) s += p.indexOf(' ') > 0 ? 5 : 2; });
      return [s * (key.length ? 0.4 + 0.6 * hit / key.length : 1), x.g, x];
    }).filter(function (x) { return x[0] >= 1; }).sort(function (a, b) { return b[0] - a[0]; });
    far = !!L.length && key.length > 0 && !key.some(function (w) { return L[0][2].k[w] || L[0][2].t[w] || L[0][2].s[w]; });
    return L.filter(function (x) { return x[0] >= L[0][0] * 0.4; }).slice(0, 6).map(function (x) { return x[1]; });
  }
  function name(r) { return r.split('').map(function (c, i) { return i ? R[c].toLowerCase() : R[c]; }).join(' + '); }
  function kind(r) { return /[RQ]/.test(r) ? 'R' : /M/.test(r) ? 'M' : /[YD]/.test(r) ? 'Y' : /m/.test(r) ? 'm' : /N/.test(r) ? 'N' : 'W'; }
  function brief(g) { // "Warning or major foul"
    var l = []; g.o.forEach(function (o) { var c = o.r.replace(/[MmRYDQ].*/, function (x) { return x[0]; }); if (o.r !== 'N') { c = R[o.r.replace('DW', 'D').replace('DY', 'D')[0]]; if (l.indexOf(c) < 0) l.push(c); } });
    return l.map(function (x, i) { return i ? x.toLowerCase() : x; }).join(l.length > 2 ? ', ' : ' or ');
  }
  function row(g, o, i) {
    var c = api.side(), k = /M/.test(o.r) ? 'M' : /m/.test(o.r) ? 'm' : '', cd = /R/.test(o.r) ? 2 : /Y/.test(o.r) ? 1 : 0, asking = ask && ask.id === g.id && ask.i === i, b = '';
    if (asking) b = '<div class="fha"><p>' + (cd === 2 ? 'Red' : 'Yellow') + ' card for which robot?</p>' + api.names(c).map(function (n, j) { return '<button type="button" data-fh="card" data-i="' + j + '">' + n + '</button>'; }).join('') + '<button type="button" data-fh="nocard">No card</button></div>';
    else if (k || cd) b = '<button type="button" class="fhb k' + kind(o.r) + '" data-fh="add" data-id="' + g.id + '" data-n="' + i + '">' + (k ? '+' + PTS[k] + ' to ' + cap(other(c)) : 'Give card') + '</button>';
    return '<div class="fho"><div><span>' + esc(o.when) + '</span><b class="k' + kind(o.r) + '">' + name(o.r) + '</b>' + (o.per ? '<i>' + esc(o.per) + '</i>' : '') + '</div>' + b + '</div>';
  }
  function item(g) {
    var on = openId === g.id;
    return '<div class="fhc' + (on ? ' on' : '') + '"><button type="button" class="fht" data-fh="open" data-id="' + g.id + '" aria-expanded="' + on + '"><span><b>' + esc(g.t) + '</b><small>' + g.id + ' \u00b7 ' + brief(g) + '</small></span></button>' +
      (on ? '<div class="fhd"><p>' + esc(g.s) + '</p><h4>How did it happen?</h4>' + g.o.map(function (o, i) { return row(g, o, i); }).join('') + '<a href="/rules/#rule-' + g.id + '" target="_blank" rel="noopener">Read rule ' + g.id + ' in the Rule Finder</a></div>' : '') + '</div>';
  }
  function paint() {
    var c = api.side();
    el.querySelectorAll('[data-fh="side"]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.c === c)); });
    var L = q.trim() ? find(q) : null, h;
    var more = '<a class="fhl" href="/rules/#rules?q=' + encodeURIComponent(q.trim()) + '" target="_blank" rel="noopener">Search \u201c' + esc(q.trim()) + '\u201d in the full Rule Finder</a>';
    if (L && L.length && !far) h = L.map(item).join('') + '<p class="fhn">Not here? This list has only the match rules.</p>' + more;
    else h = (L ? '<p class="fhn">Nothing found for \u201c' + esc(q) + '\u201d here. This list has only the match rules. Robot, event and ranking questions are in the full Rule Finder.</p>' + more : '<div class="fhx">' + TRY.map(function (t) { return '<button type="button" data-fh="try">' + t + '</button>'; }).join('') + '</div>') +
      GROUPS.map(function (g) { return '<h4 class="fhg">' + g[0] + '</h4>' + g[1].split(' ').map(function (id) { return item(G[id]); }).join(''); }).join('');
    el.querySelector('.fhr').innerHTML = h;
    el.querySelector('.fhm').innerHTML = msg ? '<span>' + esc(msg) + '</span><button type="button" data-fh="undo">Undo</button>' : '';
  }
  function make() {
    var st = document.createElement('style');
    st.textContent = '#fh .fhs{background:var(--surface);color:var(--fg);border:1px solid var(--line);border-radius:20px;width:100%;max-width:620px;height:min(860px,100%);display:flex;flex-direction:column;overflow:hidden}#fh .fhh{padding:18px 18px 12px;border-bottom:1px solid var(--line)}#fh .fhh>div:first-child{display:flex;align-items:center;justify-content:space-between;gap:12px}#fh h3{font:800 26px/1.1 var(--font-display)}#fh .fhq{font-size:14px;font-weight:700;margin:12px 0 6px}' +
      '#fh button{font:700 14px var(--font-body);min-height:44px;border-radius:12px;border:1px solid var(--line);background:var(--surface-2);color:var(--fg);padding:0 14px}#fh .fh2{display:grid;grid-template-columns:1fr 1fr;gap:8px}#fh [data-c=red][aria-pressed=true]{background:var(--red);color:var(--on-alliance);border-color:transparent}#fh [data-c=blue][aria-pressed=true]{background:var(--blue);color:var(--on-alliance);border-color:transparent}' +
      '#fh input{width:100%;font:500 17px var(--font-body);min-height:50px;border-radius:12px;border:1px solid var(--accent);background:var(--bg);color:var(--fg);padding:0 14px}#fh input::placeholder{color:var(--muted);opacity:1}#fh .fhr{flex:1;overflow:auto;padding:12px 18px 18px;overscroll-behavior:contain}#fh .fhx{display:flex;flex-wrap:wrap;gap:6px}#fh .fhx button{font-weight:500;border-radius:99px;min-height:40px}#fh .fhg{font:700 16px var(--font-body);margin:20px 0 4px}#fh .fhn{color:var(--muted)}#fh .fhl{display:inline-block;padding:11px 0;font-weight:700;color:var(--accent)}#fh .fhc+.fhn{margin-top:16px}' +
      '#fh .fhc{border-bottom:1px solid var(--line)}#fh .fhc.on{border:1px solid var(--accent);border-radius:16px;margin:8px 0;padding:0 14px 6px}#fh .fht{width:100%;background:none;border:0;border-radius:8px;text-align:left;padding:11px 0}#fh .fht b{display:block;font-size:16px;line-height:1.3}#fh .fht small{display:block;font-weight:500;font-size:13.5px;color:var(--muted);margin-top:2px}#fh .fhd p{font-size:16px;line-height:1.45}#fh .fhd h4{font:700 14px var(--font-body);margin:14px 0 2px}#fh .fhd a{display:inline-block;color:var(--muted);font-size:13.5px;padding:12px 0}' +
      '#fh .fho{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:space-between;padding:11px 0;border-top:1px solid var(--line)}#fh .fho>div:first-child{flex:1 1 190px;min-width:0}#fh .fho span{display:block;font-size:14.5px;line-height:1.35;margin-bottom:5px}#fh .fho b{display:inline-block;font-size:13px;border-radius:99px;padding:3px 10px;background:var(--surface-2)}#fh .fho i{display:inline-block;font-style:normal;font-size:13px;color:var(--muted);margin-left:8px}#fh b.kM,#fh b.kR{background:var(--redcard);color:#fff}#fh b.km,#fh b.kY{background:var(--yellow);color:var(--yellow-ink)}#fh b.kN{background:var(--accent);color:var(--accent-ink)}#fh .fhb{flex:none;min-width:112px;background:var(--fg);color:var(--bg);border-color:transparent}' +
      '#fh .fha{flex-basis:100%;display:flex;flex-wrap:wrap;gap:8px}#fh .fha p{flex-basis:100%;font-size:14.5px;font-weight:700}#fh .fhm:empty{display:none}#fh .fhm{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 18px;border-top:1px solid var(--line);font-size:14.5px;font-weight:700}#fh .fhf{padding:9px 18px calc(11px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--line);font-size:13px;line-height:1.4;color:var(--muted)}@media(max-width:560px){#fh{padding:0;align-items:stretch}#fh .fhs{border:0;border-radius:0;height:100%;padding-top:env(safe-area-inset-top,0px)}}';
    document.head.appendChild(st);
    document.body.insertAdjacentHTML('beforeend', '<div class="ovl" id="fh" role="dialog" aria-modal="true" aria-labelledby="fhT" hidden><div class="fhs"><div class="fhh"><div><h3 id="fhT">Which foul is it?</h3><button type="button" data-fh="close">Close</button></div><p class="fhq">Who broke the rule?</p><div class="fh2"><button type="button" data-fh="side" data-c="red">Red</button><button type="button" data-fh="side" data-c="blue">Blue</button></div><label class="fhq" for="fhI" style="display:block">What happened?</label><input id="fhI" type="search" autocomplete="off" placeholder="pinned, ball out, 5 balls"></div><div class="fhr" aria-live="polite"></div><div class="fhm" role="status"></div><div class="fhf">An accident with no gain is usually a warning. On purpose, or to gain something, is the bigger one. The Head Referee decides.</div></div></div>');
    el = document.getElementById('fh');
    var inp = el.querySelector('input');
    inp.addEventListener('input', function () { q = inp.value; ask = null; var L = q.trim() ? find(q) : []; openId = L.length ? L[0].id : ''; paint(); el.querySelector('.fhr').scrollTop = 0; });
    el.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Escape') close(); if (e.key !== 'Tab') return; var f = el.querySelectorAll('button,input,a'); if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } });
    el.addEventListener('click', function (e) {
      if (e.target === el) return close();
      var b = e.target.closest('[data-fh]'); if (!b) return; var a = b.dataset.fh, c = api.side(), g = G[b.dataset.id], o;
      if (a === 'close') return close();
      if (a === 'side') { api.setSide(b.dataset.c); ask = null; }
      if (a === 'open') { openId = openId === g.id ? '' : g.id; ask = null; }
      if (a === 'try') { inp.value = b.textContent; inp.dispatchEvent(new Event('input')); return; }
      if (a === 'add') {
        o = g.o[+b.dataset.n]; var k = /M/.test(o.r) ? 'major' : /m/.test(o.r) ? 'minor' : '', n;
        if (k) { n = api.add(k); msg = cap(k) + ' foul on ' + cap(c) + '. ' + cap(other(c)) + ' gets ' + (k === 'major' ? 20 : 5) + ' points. ' + cap(c) + ' now has ' + n + ' ' + k + '.'; }
        ask = /[YR]/.test(o.r) ? { id: g.id, i: +b.dataset.n, v: /R/.test(o.r) ? 2 : 1 } : null;
      }
      if (a === 'card' && ask) { var v = api.card(+b.dataset.i, ask.v); msg = (v === 2 ? (ask.v === 1 ? 'Second yellow, so a red card' : 'Red card') : 'Yellow card') + ' for ' + cap(c) + ', ' + b.textContent + '.'; ask = null; }
      if (a === 'nocard') ask = null;
      if (a === 'undo') { api.undo(); msg = ''; ask = null; }
      var key = a + '|' + (b.dataset.id || b.dataset.c || ''); paint();
      var f = ask ? el.querySelector('[data-fh="card"]') : [].filter.call(el.querySelectorAll('[data-fh]'), function (x) { return x.dataset.fh + '|' + (x.dataset.id || x.dataset.c || '') === key; })[0]; if (f) f.focus({ preventScroll: true }); else el.querySelector('[data-fh="close"]').focus({ preventScroll: true });
    });
  }
  var back;
  function close() { el.hidden = true; document.documentElement.style.overflow = ''; var b = document.querySelector('[data-act="fhelp"]'); (b || back || document.body).focus(); }
  function open(a) { api = a; if (!el) make(); q = ''; openId = ''; ask = null; msg = ''; back = document.activeElement; el.querySelector('input').value = ''; el.hidden = false; document.documentElement.style.overflow = 'hidden'; paint(); el.querySelector('.fhr').scrollTop = 0; el.querySelector('input').focus(); }
  return { open: open, find: find };
})();
