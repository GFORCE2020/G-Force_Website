/* G-FORCE #19013 · makes an Excel file (.xlsx) with real graphs from the matches saved in the scorer.
   It runs in the browser: no library, no server, and it works without internet.
   GFReport.build({ matches: [...], drivers: [...] }) returns the scorer's file as bytes; GFReport.file(sheets) makes one from any sheets. */
window.GFReport = (function () {
  var NS = 'http://schemas.openxmlformats.org/', HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', enc = new TextEncoder();
  var x = function (s) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var col = function (i) { return i < 26 ? String.fromCharCode(65 + i) : col(Math.floor(i / 26) - 1) + col(i % 26); };
  var S = { title: 1, head: 2, note: 3, dec: 4, pct: 5, big: 6, bigpct: 7, small: 8, h2: 9, bigint: 10 };
  var C = { score: '7FA800', avg: '6B6B63', auto: 'F2B705', tele: '2F9E8F', fouls: 'B65FCF', red: 'D93636', blue: '2F66E0' };

  /* a zip file without compression */
  var TAB = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; TAB[n] = c >>> 0; }
  function crc(b) { var v = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) v = TAB[(v ^ b[i]) & 255] ^ (v >>> 8); return (v ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var parts = [], dir = [], at = 0, le = function (v, n) { var a = []; for (var i = 0; i < n; i++) { a.push(v & 255); v = Math.floor(v / 256); } return a; };
    files.forEach(function (f) {
      var name = enc.encode(f[0]), d = enc.encode(f[1]), h = [].concat(le(20, 2), le(0x800, 2), le(0, 2), le(0, 2), le(33, 2), le(crc(d), 4), le(d.length, 4), le(d.length, 4), le(name.length, 2), le(0, 2));
      parts.push(new Uint8Array([80, 75, 3, 4].concat(h)), name, d); dir.push(new Uint8Array([80, 75, 1, 2, 20, 0].concat(h, le(0, 2), le(0, 2), le(0, 2), le(0, 4), le(at, 4))), name); at += 30 + name.length + d.length;
    });
    var size = dir.reduce(function (a, b) { return a + b.length; }, 0), all = parts.concat(dir, [new Uint8Array([80, 75, 5, 6].concat(le(0, 4), le(files.length, 2), le(files.length, 2), le(size, 4), le(at, 4), le(0, 2)))]);
    var out = new Uint8Array(at + size + 22), p = 0; all.forEach(function (b) { out.set(b, p); p += b.length; }); return out;
  }

  /* sheets: rows are arrays, a cell is a value or [value, style] */
  function sheetXml(s) {
    var rows = s.rows.map(function (r, i) {
      if (!r || !r.length) return ''; return '<row r="' + (i + 1) + '">' + r.map(function (v, j) {
        var st = 0; if (Array.isArray(v)) { st = v[1]; v = v[0]; } if (v == null || v === '') return st ? '<c r="' + col(j) + (i + 1) + '" s="' + st + '"/>' : '';
        var a = '<c r="' + col(j) + (i + 1) + '"' + (st ? ' s="' + st + '"' : ''); return typeof v === 'number' ? a + '><v>' + v + '</v></c>' : a + ' t="inlineStr"><is><t xml:space="preserve">' + x(v) + '</t></is></c>';
      }).join('') + '</row>';
    }).join('');
    return HEAD + '<worksheet xmlns="' + NS + 'spreadsheetml/2006/main" xmlns:r="' + NS + 'officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0"/></sheetViews><cols>' +
      s.widths.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' + rows + '</sheetData><pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/>' + (s.charts.length ? '<drawing r:id="rId1"/>' : '') + '</worksheet>';
  }
  /* a chart reads its numbers from the cells: { type, title, cat: column, ser: [{ name, col, color, line }], from, to, at: [c0, r0, c1, r1] } */
  function chartXml(s, h) {
    var q = "'" + s.name.replace(/'/g, "''") + "'!", ref = function (c) { return x(q + '$' + col(c) + '$' + h.from + ':$' + col(c) + '$' + h.to); }, N = h.to - h.from + 1;
    var val = function (r, c) { var v = (s.rows[r - 1] || [])[c]; return Array.isArray(v) ? v[0] : v; }, txt = function (z, b, clr) { return '<a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="' + z + '" b="' + b + '"><a:solidFill><a:srgbClr val="' + clr + '"/></a:solidFill></a:defRPr></a:pPr>'; };
    var fill = function (c) { return '<a:solidFill><a:srgbClr val="' + c + '"/></a:solidFill>'; };
    var ser = function (e, i) {
      var cat = '', num = ''; for (var r = 0; r < N; r++) { cat += '<c:pt idx="' + r + '"><c:v>' + x(val(h.from + r, h.cat)) + '</c:v></c:pt>'; var v = val(h.from + r, e.col); if (typeof v === 'number') num += '<c:pt idx="' + r + '"><c:v>' + v + '</c:v></c:pt>'; }
      var line = h.type === 'line', labels = '<c:dLbls>' + (e.labels ? '<c:numFmt formatCode="0" sourceLinked="0"/><c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr><c:txPr>' + txt(900, 1, '33332E') + '<a:endParaRPr lang="en-US"/></a:p></c:txPr>' + (line ? '<c:dLblPos val="t"/>' : '') : '') + '<c:showLegendKey val="0"/><c:showVal val="' + (e.labels ? 1 : 0) + '"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/></c:dLbls>';
      return '<c:ser><c:idx val="' + i + '"/><c:order val="' + i + '"/><c:tx><c:strRef><c:f>' + x(q + '$' + col(e.col) + '$' + (h.from - 1)) + '</c:f><c:strCache><c:ptCount val="1"/><c:pt idx="0"><c:v>' + x(e.name) + '</c:v></c:pt></c:strCache></c:strRef></c:tx>' +
        (line ? '<c:spPr><a:ln w="' + (e.dash ? 22225 : 34925) + '" cap="rnd">' + fill(e.color) + (e.dash ? '<a:prstDash val="dash"/>' : '') + '<a:round/></a:ln></c:spPr><c:marker>' + (e.dash ? '<c:symbol val="none"/>' : '<c:symbol val="circle"/><c:size val="7"/><c:spPr>' + fill(e.color) + '</c:spPr>') + '</c:marker>' : '<c:spPr>' + fill(e.color) + '</c:spPr><c:invertIfNegative val="0"/>') + labels +
        '<c:cat><c:strRef><c:f>' + ref(h.cat) + '</c:f><c:strCache><c:ptCount val="' + N + '"/>' + cat + '</c:strCache></c:strRef></c:cat><c:val><c:numRef><c:f>' + ref(e.col) + '</c:f><c:numCache><c:formatCode>General</c:formatCode><c:ptCount val="' + N + '"/>' + num + '</c:numCache></c:numRef></c:val>' + (line ? '<c:smooth val="0"/>' : '') + '</c:ser>';
    };
    var all = h.ser.map(ser).join(''), ax = '<c:axId val="111"/><c:axId val="112"/>', flat = h.type === 'bar', small = '<c:txPr>' + txt(900, 0, '55554E') + '<a:endParaRPr lang="en-US"/></a:p></c:txPr>';
    var plot = h.type === 'line' ? '<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>' + all + '<c:marker val="1"/>' + ax + '</c:lineChart>'
      : '<c:barChart><c:barDir val="' + (flat ? 'bar' : 'col') + '"/><c:grouping val="' + (h.type === 'stack' ? 'stacked' : 'clustered') + '"/><c:varyColors val="0"/>' + all + '<c:gapWidth val="60"/>' + (h.type === 'stack' ? '<c:overlap val="100"/>' : '') + ax + '</c:barChart>';
    return HEAD + '<c:chartSpace xmlns:c="' + NS + 'drawingml/2006/chart" xmlns:a="' + NS + 'drawingml/2006/main" xmlns:r="' + NS + 'officeDocument/2006/relationships"><c:roundedCorners val="0"/><c:chart><c:title><c:tx><c:rich>' + txt(1300, 1, '0B0B0B') + '<a:r><a:rPr lang="en-US" sz="1300" b="1">' + fill('0B0B0B') + '</a:rPr><a:t>' + x(h.title) + '</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/><c:plotArea><c:layout/>' + plot +
      '<c:catAx><c:axId val="111"/><c:scaling><c:orientation val="' + (flat ? 'maxMin' : 'minMax') + '"/></c:scaling><c:delete val="0"/><c:axPos val="' + (flat ? 'l' : 'b') + '"/><c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="low"/>' + small + '<c:crossAx val="112"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>' +
      '<c:valAx><c:axId val="112"/><c:scaling><c:orientation val="minMax"/><c:min val="0"/></c:scaling><c:delete val="0"/><c:axPos val="' + (flat ? 't' : 'l') + '"/><c:majorGridlines><c:spPr><a:ln w="6350">' + fill('E3E3DC') + '</a:ln></c:spPr></c:majorGridlines><c:numFmt formatCode="0" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/>' + small + '<c:crossAx val="111"/><c:crosses val="' + (flat ? 'max' : 'autoZero') + '"/><c:crossBetween val="between"/></c:valAx></c:plotArea>' +
      (h.ser.length > 1 ? '<c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend>' : '') + '<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart></c:chartSpace>';
  }
  function drawXml(s) {
    return HEAD + '<xdr:wsDr xmlns:xdr="' + NS + 'drawingml/2006/spreadsheetDrawing" xmlns:a="' + NS + 'drawingml/2006/main">' + s.charts.map(function (h, i) {
      var p = function (t, c, r) { return '<xdr:' + t + '><xdr:col>' + c + '</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>' + r + '</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:' + t + '>'; };
      return '<xdr:twoCellAnchor>' + p('from', h.at[0], h.at[1]) + p('to', h.at[2], h.at[3]) + '<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="' + (i + 2) + '" name="Graph ' + (i + 1) + '" descr="' + x(h.title) + '"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="' + NS + 'drawingml/2006/chart"><c:chart xmlns:c="' + NS + 'drawingml/2006/chart" xmlns:r="' + NS + 'officeDocument/2006/relationships" r:id="rId' + (i + 1) + '"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>';
    }).join('') + '</xdr:wsDr>';
  }
  function styles() {
    var font = function (z, b, c) { return '<font>' + (b ? '<b/>' : '') + '<sz val="' + z + '"/><color rgb="FF' + c + '"/><name val="Calibri"/><family val="2"/></font>'; };
    var xf = function (nf, f, fi, al) { return '<xf numFmtId="' + nf + '" fontId="' + f + '" fillId="' + fi + '" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1"' + (al ? ' applyAlignment="1"><alignment ' + al + '/></xf>' : '/>'); };
    var L = 'horizontal="left"'; return HEAD + '<styleSheet xmlns="' + NS + 'spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="0.0"/></numFmts><fonts count="6">' + font(11, 0, '1A1A17') + font(20, 1, '0B0B0B') + font(11, 1, 'D4FF1A') + font(10, 0, '6B6B63') + font(16, 1, '0B0B0B') + font(13, 1, '0B0B0B') + '</fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0B0B0B"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF1F6DC"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="11">' +
      xf(0, 0, 0, L) + xf(0, 1, 0) + xf(0, 2, 2, 'vertical="center" wrapText="1"') + xf(0, 3, 0) + xf(164, 0, 0, L) + xf(9, 0, 0, L) + xf(164, 4, 3, 'horizontal="left"') + xf(9, 4, 3, 'horizontal="left"') + xf(0, 3, 3, 'wrapText="1" vertical="center"') + xf(0, 5, 0) + xf(1, 4, 3, L) + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  }

  var d1 = function (v) { return v == null ? null : [Math.round(v * 10) / 10, S.dec]; }, heads = function (a) { return a.map(function (t) { return [t, S.head]; }); };
  var ALL = 'Scores are for the whole alliance, so they include the partner robot. Unofficial, from our scorer.';
  function driverSheet(d) {
    var R = [[[d.name, S.title]], [[(d.team ? 'Team ' + d.team + ' \u00b7 ' : '') + d.n + ' match' + (d.n === 1 ? '' : 'es') + '. ' + ALL, S.note]], []], K = [['Average score', d.avg], ['Highest', d.best], ['Lowest', d.low], ['Last 3 average', d.last3], ['Average Auto', d.auto], ['Average TeleOp', d.tele], ['Average hive tips', d.tips], ['Fouls received', d.fouls], ['Wins', d.wins], ['Win rate', d.wins / d.n], ['Average RP', d.rp], ['Matches', d.n]];
    R.push(K.map(function (k) { return [k[0], S.small]; }), K.map(function (k) { var v = k[1]; return [v == null ? '\u2013' : typeof v === 'number' && k[0] !== 'Win rate' ? Math.round(v * 10) / 10 : v, k[0] === 'Win rate' ? S.bigpct : typeof v === 'number' && /^(Highest|Lowest|Wins|Matches)$/.test(k[0]) ? S.bigint : S.big]; }));
    while (R.length < 25) R.push([]);
    R.push([['Every match', S.h2]], heads(['Match', 'Type', 'Alliance', 'Partner', 'Opponents', 'Score', 'Average so far', 'Opponents\u2019 score', 'Result', 'Auto', 'TeleOp', 'Fouls received', 'Hive tips', 'RP'])); var a = R.length + 1, run = 0;
    d.rows.forEach(function (r, i) { run += r.score; R.push(['M' + r.no, r.type, r.side, r.partner, r.against, r.score, d1(run / (i + 1)), r.opp, r.result, r.auto, r.tele, r.fouls, r.tips, r.rp]); }); var b = R.length, ch = [
      { type: 'line', title: 'Score in every match', cat: 0, from: a, to: b, at: [0, 6, 5, 24], ser: [{ name: 'Score', col: 5, color: C.score, labels: 1 }, { name: 'Average so far', col: 6, color: C.avg, dash: 1 }] },
      { type: 'stack', title: 'Where the points came from', cat: 0, from: a, to: b, at: [5, 6, 10, 24], ser: [{ name: 'Auto', col: 9, color: C.auto }, { name: 'TeleOp', col: 10, color: C.tele }, { name: 'Fouls received', col: 11, color: C.fouls }] }];
    if (d.src.length) { R.push([], [['Average points per match', S.h2]], [null, null, null].concat(heads(['From', 'Points']))); var s0 = R.length + 1; d.src.forEach(function (s) { R.push([null, null, null, s[0], d1(s[1])]); }); ch.push({ type: 'bar', title: 'Average points per match', cat: 3, from: s0, to: R.length, at: [10, 6, 15, 24], ser: [{ name: 'Points', col: 4, color: C.score, labels: 1 }] }); }
    return { name: d.name + (d.team ? ' ' + d.team : ''), rows: R, widths: [13, 13, 12, 17, 17, 11, 12, 12, 12, 12, 12, 12, 11, 9, 14], charts: ch };
  }
  /* the scorer's file */
  function build(o) {
    var sheets = [], D = o.drivers || [];
    if (D.length) {
      var R = [[['Driver analytics', S.title]], [['Best average first. ' + ALL + ' Each driver has a sheet with more graphs.', S.note]]]; while (R.length < 21) R.push([]);
      R.push(heads(['Driver', 'Team', 'Matches', 'Average score', 'Highest', 'Lowest', 'Last 3 average', 'Average Auto', 'Average TeleOp', 'Average hive tips', 'Wins', 'Win rate', 'Average RP'])); D.forEach(function (d) { R.push([d.name, d.team, d.n, d1(d.avg), d.best, d.low, d1(d.last3), d1(d.auto), d1(d.tele), d1(d.tips), d.wins, [d.wins / d.n, S.pct], d1(d.rp)]); });
      sheets.push({ name: 'Drivers', rows: R, widths: [20, 11, 10, 11, 10, 10, 11, 11, 11, 11, 9, 9, 11], charts: [{ type: 'col', title: 'Average and highest score', cat: 0, from: 23, to: R.length, at: [0, 2, 6, 20], ser: [{ name: 'Average score', col: 3, color: C.score, labels: 1 }, { name: 'Highest', col: 4, color: C.avg, labels: 1 }] }, { type: 'stack', title: 'Average Auto and TeleOp', cat: 0, from: 23, to: R.length, at: [6, 2, 13, 20], ser: [{ name: 'Average Auto', col: 7, color: C.auto }, { name: 'Average TeleOp', col: 8, color: C.tele }] }] });
    }
    D.slice(0, 40).forEach(function (d) { sheets.push(driverSheet(d)); });
    var M = [[['All saved matches', S.title]], [['From the scorer on this device. Unofficial.', S.note]]]; while (M.length < 21) M.push([]);
    M.push(heads(['Match', 'Type', 'Red teams', 'Blue teams', 'Red score', 'Blue score', 'Winner', 'Red Auto', 'Blue Auto', 'Red hive tips', 'Blue hive tips', 'Red RP', 'Blue RP', 'Red drivers', 'Blue drivers']));
    (o.matches || []).forEach(function (r) { M.push(r); }); sheets.push({ name: 'Matches', rows: M, widths: [9, 13, 18, 18, 10, 10, 10, 10, 10, 10, 10, 8, 8, 24, 24], charts: M.length > 22 ? [{ type: 'line', title: 'Red and Blue scores', cat: 0, from: 23, to: M.length, at: [0, 2, 9, 20], ser: [{ name: 'Red score', col: 4, color: C.red, labels: 1 }, { name: 'Blue score', col: 5, color: C.blue, labels: 1 }] }] : [] });
    return file(sheets);
  }
  /* any list of sheets: { name, rows, widths, charts } */
  function file(sheets) {
    var used = {}; sheets.forEach(function (s) { var b = s.name.replace(/[\[\]:*?\/\\]/g, ' ').replace(/^'+|'+$/g, '').trim() || 'Driver', t = b.slice(0, 31), i = 2; while (used[t.toLowerCase()] || t.toLowerCase() === 'history') t = b.slice(0, 27) + ' ' + i++; used[t.toLowerCase()] = 1; s.name = t; });
    var F = [], types = '', rel = function (id, t, to) { return '<Relationship Id="' + id + '" Type="' + NS + 'officeDocument/2006/relationships/' + t + '" Target="' + to + '"/>'; }, rels = function (b) { return HEAD + '<Relationships xmlns="' + NS + 'package/2006/relationships">' + b + '</Relationships>'; }, cn = 0, over = function (p, t) { types += '<Override PartName="/' + p + '" ContentType="application/vnd.openxmlformats-officedocument.' + t + '+xml"/>'; };
    over('xl/workbook.xml', 'spreadsheetml.sheet.main'); over('xl/styles.xml', 'spreadsheetml.styles');
    sheets.forEach(function (s, i) {
      var k = i + 1; F.push(['xl/worksheets/sheet' + k + '.xml', sheetXml(s)]); over('xl/worksheets/sheet' + k + '.xml', 'spreadsheetml.worksheet'); if (!s.charts.length) return;
      F.push(['xl/worksheets/_rels/sheet' + k + '.xml.rels', rels(rel('rId1', 'drawing', '../drawings/drawing' + k + '.xml'))], ['xl/drawings/drawing' + k + '.xml', drawXml(s)]); over('xl/drawings/drawing' + k + '.xml', 'drawing');
      F.push(['xl/drawings/_rels/drawing' + k + '.xml.rels', rels(s.charts.map(function (h, j) { cn++; F.push(['xl/charts/chart' + cn + '.xml', chartXml(s, h)]); over('xl/charts/chart' + cn + '.xml', 'drawingml.chart'); return rel('rId' + (j + 1), 'chart', '../charts/chart' + cn + '.xml'); }).join(''))]);
    });
    var wb = HEAD + '<workbook xmlns="' + NS + 'spreadsheetml/2006/main" xmlns:r="' + NS + 'officeDocument/2006/relationships"><sheets>' + sheets.map(function (s, i) { return '<sheet name="' + x(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>';
    return zip([['[Content_Types].xml', HEAD + '<Types xmlns="' + NS + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' + types + '</Types>'], ['_rels/.rels', rels(rel('rId1', 'officeDocument', 'xl/workbook.xml'))], ['xl/workbook.xml', wb],
      ['xl/_rels/workbook.xml.rels', rels(sheets.map(function (s, i) { return rel('rId' + (i + 1), 'worksheet', 'worksheets/sheet' + (i + 1) + '.xml'); }).join('') + rel('rId' + (sheets.length + 1), 'styles', 'styles.xml'))], ['xl/styles.xml', styles()]].concat(F));
  }
  return { build: build, file: file, S: S, C: C, heads: heads, d1: d1 };
})();
