/* charts.js — small graphs for the scorer and the scouters. No library, no network.
   Colours come from the page (CSS variables), so light and dark both work. Hover or tap a graph for exact numbers. */
window.GFCharts = (function () {
  'use strict';
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmt = function (v) { return v == null || isNaN(v) ? '\u2013' : String(Math.round(v * 10) / 10); };
  var css = '.gfc{--c1:#00a888;--c2:#d28e05;--c3:#9887ef;--t1:#338ced;--t2:#e76624;--t3:#00a888;--t4:#d28e05;--t5:#e24d8b;--t6:#0aac23;--gink:var(--fg,var(--ink,#eee));--gmut:var(--muted,var(--mut,#999));--gline:var(--line,#333);--gbg:var(--surface,var(--card,#141413));min-width:0}' +
    ':root[data-theme="light"] .gfc{--c1:#00977a;--c2:#c47f00;--c3:#6a4ce2}@media (prefers-color-scheme:light){:root:not([data-theme="dark"]):not([data-gfdark]) .gfc{--c1:#00977a;--c2:#c47f00;--c3:#6a4ce2}}' +
    '.gfc svg{display:block;width:100%;height:auto;overflow:visible}.gfc text{fill:var(--gmut);font:500 11px "Space Grotesk",system-ui,sans-serif;font-variant-numeric:tabular-nums}' +
    '.gfc .gl{stroke:var(--gline);stroke-width:1}.gfc .hit{fill:transparent}.gfc .gx .on{opacity:0}.gfc .gx:hover .on{opacity:1}.gfc .cross{stroke:var(--gmut);stroke-width:1}' +
    '.gfc .gx:hover .seg{filter:brightness(1.18)}.gfl{display:flex;flex-wrap:wrap;gap:6px 14px;margin:0 0 10px;font-size:13px;color:var(--gink)}.gfl span{display:inline-flex;align-items:center;gap:6px}.gfl i{width:10px;height:10px;border-radius:3px;flex:none}' +
    '.gfb{display:grid;gap:12px}.gfb .rw{display:grid;grid-template-columns:minmax(84px,30%) minmax(0,1fr);gap:10px;align-items:center;font-size:13.5px;color:var(--gink)}.gfb .bs{display:grid;gap:2px}.gfb .b{display:flex;align-items:center;gap:7px;height:15px}.gfb .b i{display:block;height:11px;min-width:2px;border-radius:0 4px 4px 0;flex:none}.gfb .b em{font:600 12px "Space Grotesk",system-ui,sans-serif;font-variant-numeric:tabular-nums;color:var(--gink)}.gfb .b:hover i{filter:brightness(1.18)}' +
    '#gftip{position:fixed;z-index:9999;pointer-events:none;max-width:240px;background:#0b0d0c;color:#f4f4ee;border:1px solid #3a3f3b;border-radius:10px;padding:8px 11px;font:500 12.5px/1.5 "Space Grotesk",system-ui,sans-serif;white-space:pre-line;box-shadow:0 8px 24px rgba(0,0,0,.35)}#gftip[hidden]{display:none}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* one tip for the page; the text is set as text, never as HTML */
  var tip;
  function hide() { if (tip) tip.hidden = true; }
  function show(ev) {
    var el = ev.target.closest ? ev.target.closest('.gfc [data-tip]') : null;
    if (!el) return hide();
    if (!tip) { tip = document.createElement('div'); tip.id = 'gftip'; tip.setAttribute('role', 'status'); document.body.appendChild(tip); }
    tip.textContent = el.getAttribute('data-tip'); tip.hidden = false;
    var w = tip.offsetWidth, h = tip.offsetHeight, x = ev.clientX + 14, y = ev.clientY - h - 12;
    if (x + w > innerWidth - 8) x = ev.clientX - w - 14;
    tip.style.left = Math.max(8, x) + 'px'; tip.style.top = (y < 8 ? ev.clientY + 18 : y) + 'px';
  }
  document.addEventListener('pointermove', show, { passive: true }); document.addEventListener('pointerdown', show, { passive: true });
  addEventListener('scroll', hide, { passive: true, capture: true });

  // a round top for the axis, and four steps or fewer
  function axis(max) {
    var raw = Math.max(max, 4) / 4, p = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), k = raw / p, step = Math.max(1, (k <= 1 ? 1 : k <= 2 ? 2 : k <= 2.5 ? 2.5 : k <= 5 ? 5 : 10) * p);
    if (step !== Math.round(step)) step = Math.ceil(step);
    var top = Math.ceil(Math.max(max, 1) / step) * step, t = []; for (var v = 0; v <= top; v += step) t.push(v);
    return { top: top, ticks: t };
  }
  function frame(W, H, n, max, labels, body, name) {
    var L = 34, R = 10, T = 8, B = 22, ax = axis(max), iw = W - L - R, ih = H - T - B, cw = iw / Math.max(1, n);
    var X = function (i) { return L + cw * (i + 0.5); }, Y = function (v) { return T + ih * (1 - v / ax.top); };
    var out = ax.ticks.map(function (v) { return '<line class="gl" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text x="' + (L - 7) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + v + '</text>'; }).join('');
    var wide = labels.reduce(function (a, s) { return Math.max(a, String(s).length); }, 0) * 6.6 + 8, every = Math.max(1, Math.ceil(wide / cw));
    out += labels.map(function (s, i) { return i % every ? '' : '<text x="' + X(i) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(s) + '</text>'; }).join('');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(name) + '">' + out + body(X, Y, cw, T, ih) + '</svg>';
  }
  function legend(list) { return list.length < 2 ? '' : '<div class="gfl">' + list.map(function (s) { return '<span><i style="background:' + s.color + '"></i>' + esc(s.name) + '</span>'; }).join('') + '</div>'; }
  var top0 = function (all) { return Math.max.apply(null, all.filter(function (v) { return v != null; }).concat([0])); };

  /* lines: o = { w, h, name, labels, tips, series: [{ name, color, dash, pts }] }. A match with no number leaves a gap. */
  function line(o) {
    var n = o.labels.length, all = []; o.series.forEach(function (s) { all = all.concat(s.pts); });
    return '<div class="gfc">' + legend(o.series) + frame(o.w, o.h || 190, n, top0(all), o.labels, function (X, Y, cw, T, ih) {
      var out = o.series.map(function (s) {
        var d = '', pen = false; s.pts.forEach(function (v, i) { if (v == null) { pen = false; return; } d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); pen = true; });
        return '<path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"' + (s.dash ? ' stroke-dasharray="5 5"' : '') + '/>' +
          (s.dash || n > 24 ? '' : s.pts.map(function (v, i) { return v == null ? '' : '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(v).toFixed(1) + '" r="4" fill="' + s.color + '" stroke="var(--gbg)" stroke-width="2"/>'; }).join(''));
      }).join('');
      for (var i = 0; i < n; i++) {
        var t = (o.tips && o.tips[i] || o.labels[i]) + o.series.map(function (s) { return s.pts[i] == null ? '' : '\n' + s.name + ': ' + fmt(s.pts[i]); }).join('');
        out += '<g class="gx" data-tip="' + esc(t) + '"><line class="cross on" x1="' + X(i) + '" x2="' + X(i) + '" y1="' + T + '" y2="' + (T + ih) + '"/>' +
          o.series.map(function (s) { return s.pts[i] == null ? '' : '<circle class="on" cx="' + X(i).toFixed(1) + '" cy="' + Y(s.pts[i]).toFixed(1) + '" r="5" fill="' + s.color + '" stroke="var(--gbg)" stroke-width="2"/>'; }).join('') +
          '<rect class="hit" x="' + (X(i) - cw / 2) + '" y="' + T + '" width="' + cw + '" height="' + (ih + 20) + '"/></g>';
      }
      return out;
    }, o.name) + '</div>';
  }
  /* stacked columns: o = { w, h, name, parts: [{ name, color }], cols: [{ label, tip, vals }] } */
  function stack(o) {
    var sum = function (c) { return c.vals.reduce(function (a, v) { return a + (v || 0); }, 0); };
    return '<div class="gfc">' + legend(o.parts) + frame(o.w, o.h || 190, o.cols.length, Math.max(o.max || 0, top0(o.cols.map(sum))), o.cols.map(function (c) { return c.label; }), function (X, Y, cw, T, ih) {
      var bw = Math.min(26, Math.max(2, cw * 0.62)), gap = bw > 6 ? 2 : 0;
      return o.cols.map(function (c, i) {
        var at = 0, last = -1; c.vals.forEach(function (v, k) { if (v) last = k; });
        var body = c.vals.map(function (v, k) {
          if (!v) return ''; var y1 = Y(at), y0 = Y(at + v); at += v; var h = Math.max(1, y1 - y0 - (k === last ? 0 : gap)), x = X(i) - bw / 2, y = y1 - h, r = k === last ? Math.min(4, bw / 2, h) : 0;
          return '<path class="seg" fill="' + o.parts[k].color + '" d="M' + x + ' ' + (y + h) + 'V' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'H' + (x + bw - r) + 'Q' + (x + bw) + ' ' + y + ' ' + (x + bw) + ' ' + (y + r) + 'V' + (y + h) + 'Z"/>';
        }).join('');
        var t = (c.tip || c.label) + c.vals.map(function (v, k) { return v == null ? '' : '\n' + o.parts[k].name + ': ' + fmt(v); }).join('');
        return '<g class="gx" data-tip="' + esc(t) + '"><rect class="hit" x="' + (X(i) - cw / 2) + '" y="' + T + '" width="' + cw + '" height="' + (ih + 20) + '"/>' + body + '</g>';
      }).join('');
    }, o.name) + '</div>';
  }
  /* bars side by side: o = { series: [{ name, color }], rows: [{ label, vals }], max, unit } */
  function bars(o) {
    var all = []; o.rows.forEach(function (r) { all = all.concat(r.vals); }); var max = o.max || top0(all) || 1, u = o.unit || '';
    return '<div class="gfc">' + legend(o.series) + '<div class="gfb">' + o.rows.map(function (r) {
      return '<div class="rw"><span>' + esc(r.label) + '</span><div class="bs">' + r.vals.map(function (v, i) {
        return '<div class="b" data-tip="' + esc(o.series[i].name + '\n' + r.label + ': ' + (v == null ? 'not enough data' : fmt(v) + u)) + '">' + (v == null ? '' : '<i style="width:calc((100% - 46px)*' + (v / max).toFixed(4) + ');background:' + o.series[i].color + '"></i>') + '<em>' + (v == null ? '\u2013' : fmt(v) + u) + '</em></div>';
      }).join('') + '</div></div>';
    }).join('') + '</div></div>';
  }
  return { line: line, stack: stack, bars: bars, fmt: fmt, esc: esc };
})();
