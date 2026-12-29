/* BIOBUZZ rule finder. Search the TU15 rules in plain words ("pollen out of the field")
   and get "What now?" answers and the matching rules, each explained.
   Data: blog/rules.js (window.GF_RULES) and blog/whatnow.js (window.GF_NOW).
   Routes: #rules, #rules?q=words, #rule-G405 */
(function () {
  const esc = t => String(t == null ? "" : t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const STOP = new Set("a an the of to in on at is are be can i we my our it its for and or with what when how do does from by if into out-of not no".split(" "));
  // Words that mean the same thing in FTC talk. Each group is searched together.
  const SYN = [
    ["pollen", "nectar", "ball", "element", "scoring", "artifact", "pixel", "sample"],
    ["out", "eject", "leave", "outside", "launch", "throw", "shoot", "bounds", "fly"],
    ["field", "arena", "tile", "floor"],
    ["touch", "contact", "reach", "grab", "hold"],
    ["size", "dimension", "big", "tall", "height", "wide", "extend", "expansion", "inch", "cube"],
    ["penalty", "foul", "card", "violation", "warning", "disqualified", "dq"],
    ["human", "player", "drive", "team", "coach", "driver"],
    ["auto", "autonomous"],
    ["teleop", "driver-controlled"],
    ["pin", "pinning", "trap", "block"],
    ["damage", "break", "broke", "ram"],
    ["wire", "wiring", "cable", "awg", "gauge"],
    ["battery", "power", "volt", "12v"],
    ["camera", "webcam", "vision", "limelight"],
    ["phone", "android", "hub", "controller"],
    ["award", "judge", "judging", "portfolio", "interview"],
    ["inspection", "inspect", "inspector", "legal"],
    ["many", "limit", "max", "maximum", "number"],
    ["endgame", "60", "minute", "last"],
    ["hive", "tip", "tipped", "cell"],
    ["flower", "garden"],
  ];
  const stem = w => w.length > 4 && w.endsWith("es") && !w.endsWith("ses") ? w.slice(0, -2) : w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w;
  const words = s => String(s).toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(" ").filter(Boolean).map(stem);
  const synOf = w => { const out = new Set(); SYN.forEach(g => { if (g.map(stem).includes(w)) g.forEach(x => out.add(stem(x))); }); out.delete(w); return out; };

  let IDX = null;
  function index() {
    if (IDX) return IDX;
    const D = window.GF_RULES;
    IDX = D.rules.map(r => ({
      id: r[0], page: r[1], title: r[2], text: r[3], kw: r[4], stmt: r[5] || "", sec: r[0][0],
      tW: new Set(words(r[2])), kW: new Set(words(r[4])), xW: new Set(words(r[3] + " " + (r[5] || ""))),
      kwPhr: r[4].toLowerCase().split(",").map(s => s.trim()),
    }));
    return IDX;
  }

  function search(q) {
    const raw = q.trim().toLowerCase();
    const R = index();
    const idm = raw.match(/^([iegartc])\s?(\d{1,3})$/i);
    if (idm) {
      const pre = (idm[1] + idm[2]).toUpperCase();
      const exact = R.filter(r => r.id === pre);
      return exact.length ? exact : R.filter(r => r.id.startsWith(pre));
    }
    const qs = words(raw).filter(w => !STOP.has(w));
    if (!qs.length) return [];
    const scored = R.map(r => {
      let s = 0, hit = 0;
      qs.forEach(w => {
        let best = 0;
        if (r.kW.has(w)) best = 4; else if (r.tW.has(w)) best = 3.5; else if (r.xW.has(w)) best = 1.2;
        if (best < 2) synOf(w).forEach(v => { const b = r.kW.has(v) ? 1.6 : r.tW.has(v) ? 1.4 : r.xW.has(v) ? 0.4 : 0; if (b > best) best = b; });
        if (best) hit++;
        s += best;
      });
      if (r.kwPhr.some(p => p && raw.includes(p) && p.length > 3)) s += 6;
      if (r.kwPhr.includes(raw)) s += 6;
      s *= 0.5 + 0.5 * hit / qs.length;
      return [s, r];
    }).filter(x => x[0] >= 2);
    scored.sort((a, b) => b[0] - a[0]);
    if (!scored.length) return [];
    const top = scored[0][0];
    return scored.filter(x => x[0] >= top * 0.3).slice(0, 25).map(x => x[1]);
  }

  // "What now?" answers: what happened, what to do next, the cost and the rules
  let NDX = null;
  const FILL = new Set("our us they them their was were went go got get has have had this that there out up off on another other someone something did does happened happen happens what now then he she you your me robot match came come here".split(" "));
  const BUILD = new Set("size servo motor wire gauge legal wiring camera weight cube battery sensor hub inspire".split(" ")); // building questions go straight to the rules
  function nowIndex() {
    return NDX || (NDX = (window.GF_NOW || []).map(n => ({ n, qW: new Set(words(n.q)), kW: new Set(words(n.kw)), aW: new Set(words(n.a)), ph: n.kw.toLowerCase().split(",").map(s => words(s).join(" ")) })));
  }
  function nowSearch(q) {
    const all = words(q), qs = all.filter(w => !STOP.has(w)), key = qs.filter(w => !FILL.has(w)), flat = " " + all.join(" ") + " ";
    if (!qs.length || (key.length && key.every(w => BUILD.has(w) || w === "limit"))) return [];
    const same = nowIndex().filter(x => words(x.n.q).join(" ") === all.join(" ")); // tapped on the list
    if (same.length) return same.map(x => x.n);
    const S = nowIndex().map(x => {
      let s = 0, hit = 0;
      qs.forEach(w => { const v = x.qW.has(w) ? 3 : x.kW.has(w) ? 2.5 : x.aW.has(w) ? 0.6 : 0, small = FILL.has(w); if (v >= 2.5 && !small) hit++; s += small ? v * 0.25 : v; });
      x.ph.forEach(p => { if (p && flat.includes(" " + p + " ")) s += p.includes(" ") ? 5 : 2; });
      return [key.length ? s * (0.4 + 0.6 * hit / key.length) : s, x.n, hit];
    }).filter(x => x[0] >= 2.4 && x[2]).sort((a, b) => b[0] - a[0]);
    return S.length ? S.filter(x => x[0] >= S[0][0] * 0.55).slice(0, 4).map(x => x[1]) : [];
  }
  const VERD = { ok: "No foul", dep: "It depends", foul: "Foul" };
  function nowCard(n, open) {
    const src = window.GF_RULES.source;
    return '<details class="nw nw-' + n.v + '"' + (open ? " open" : "") + '><summary><b>' + esc(n.q) + '</b><i>' + esc(n.b || VERD[n.v]) + '</i></summary>' +
      '<p class="nwa">' + esc(n.a) + '</p><h4>What now?</h4><ol>' + n.now.map(t => "<li>" + esc(t) + "</li>").join("") + '</ol>' +
      '<h4>The penalty</h4><p>' + esc(n.cost) + '</p><div class="nwr"><span>Rules</span>' + n.r.map(id => '<a class="rid" href="#rule-' + id + '">' + id + '</a>').join("") +
      (n.p || []).map(p => '<a class="rpg" href="' + esc(src) + '" target="_blank" rel="noopener">' + esc(p[0]) + ' · manual page ' + p[1] + ' ↗</a>').join("") + '</div></details>';
  }

  function mark(text, qs) {
    let h = esc(text);
    if (!qs.length) return h;
    const re = new RegExp("\\b(" + qs.map(w => w.replace(/[^a-z0-9]/g, "")).filter(w => w.length > 2).join("|") + ")[a-z]*", "gi");
    return re.source.includes("()") ? h : h.replace(re, "<mark>$&</mark>");
  }

  function card(r, qs, open) {
    const D = window.GF_RULES, sec = D.sections[r.sec];
    return '<article class="rcard" id="r-' + r.id + '"' + (open ? ' data-open="1"' : '') + '>' +
      '<div class="rtop"><a class="rid" href="#rule-' + r.id + '" title="Link to this rule">' + r.id + '</a>' +
      '<span class="rsec">' + esc(sec[0]) + '</span><span class="rpg">Manual ' + esc(D.version) + ' · page ' + r.page + '</span></div>' +
      (r.stmt ? '<div class="rstm"><small>Rule statement · from FIRST</small>' + mark(r.stmt, qs) + '</div>' : '') +
      '<div class="rours"><small>In our words</small><h3>' + mark(r.title, qs) + '</h3><p>' + mark(r.text, qs) + '</p></div>' +
      '<div class="rkw">' + r.kw.split(",").map(k => '<button type="button" data-q="' + esc(k.trim()) + '">' + esc(k.trim()) + '</button>').join("") + '</div></article>';
  }

  function terms(qs) {
    const T = window.GF_RULES.terms;
    if (!qs.length) return [];
    return T.filter(t => { const tw = words(t[0]); return tw.length && tw.every(w => qs.includes(w)); }).slice(0, 4);
  }

  let sec = "all";
  const EX = ["pollen out, what now?", "we are pinned", "robot tipped over", "holding 5 balls", "robot disconnected", "nectar too early", "robot size", "legal motors", "servo limits", "portfolio"];

  function render(V, hash) {
    const D = window.GF_RULES;
    if (!D) { V.innerHTML = '<div class="bempty"><b>The rules could not load.</b> The file blog/rules.js is missing.</div>'; return; }
    let q = "", focus = "";
    if (hash.startsWith("#rule-")) focus = hash.slice(6).toUpperCase();
    const m = hash.match(/^#rules\?q=(.*)$/); if (m) { try { q = decodeURIComponent(m[1]); } catch (_) { q = m[1]; } }
    const S = D.sections;
    const own = !!window.GF_RULES_PAGE; // true on /rules/, the page of the Rule Finder app
    let h = own ? '' : '<a class="bback" href="#blog">← All updates</a>';
    h += '<h2 class="d">The <em>rules</em></h2>';
    h += '<p class="note">Something happened in a match? Type it in your own words, or tap it below, and see what to do now, the penalty and the rule. All ' + D.rules.length + ' rules from the ' + esc(D.manual) + ', version ' + esc(D.version) + ' (' + esc(D.season) + ').</p>';
    if (!own) h += '<a class="gi" href="rules/?install=1" target="_blank" rel="noopener">Install as app</a>';
    h += '<div class="rwarn"><b>Only the rule statement is FIRST’s wording.</b> We wrote every answer, title and explanation ourselves to help you fast. Before a match or an argument, read the rule in the <a href="' + esc(D.source) + '" target="_blank" rel="noopener">official manual ↗</a> (the page number is on each rule) and check the <a href="' + esc(D.qa) + '" target="_blank" rel="noopener">official Q&amp;A ↗</a>. The Head Referee decides.</div>';
    h += '<div class="btools"><input id="rq" type="search" placeholder="What happened? e.g. pollen out, G417" aria-label="Type what happened or a rule number" value="' + esc(q) + '" autocomplete="off"></div>';
    h += '<div class="rex" aria-label="Example searches">Try: ' + EX.map(e => '<button type="button" data-q="' + esc(e) + '">' + esc(e) + '</button>').join("") + '</div>';
    h += '<div id="rout" aria-live="polite"></div>';
    V.innerHTML = h;
    document.title = "BIOBUZZ Rules · G-FORCE #19013";
    const out = V.querySelector("#rout"), inp = V.querySelector("#rq");

    function show(q) {
      const qs = words(q).filter(w => !STOP.has(w));
      let o = "";
      if (focus && !q) {
        const r = index().find(x => x.id === focus);
        o += r ? '<div class="bh"><h3>Rule ' + r.id + '</h3><small><a href="#rules" style="color:#d4ff1a">Show all rules</a></small></div>' + card(r, [], true)
          : '<div class="bempty">There is no rule ' + esc(focus) + ' in manual ' + esc(D.version) + '.</div>';
        if (r) { const about = (window.GF_NOW || []).filter(n => n.r.includes(r.id)); if (about.length) o += '<div class="bh"><h3>What now?</h3><small>When this rule comes up in a match</small></div>' + about.map(n => nowCard(n)).join(""); }
        if (r) { const near = index().filter(x => x.sec === r.sec && x.id !== r.id && x.id.slice(0, 2) === r.id.slice(0, 2)).slice(0, 6); if (near.length) o += '<div class="bh"><h3>Nearby rules</h3></div>' + near.map(x => card(x, [])).join(""); }
      } else if (q.trim()) {
        const nows = /^\s*[iegartc]\s?\d{1,3}\s*$/i.test(q) ? [] : nowSearch(q), own = nows.length ? index().filter(r => nows[0].r.includes(r.id)) : [], tm = terms(qs);
        const res = own.concat(search(q).filter(r => !own.includes(r))); // the answer's own rules first
        if (nows.length) o += nowCard(nows[0], true) + (nows.length > 1 ? '<div class="nwm">Or did you mean</div>' + nows.slice(1).map(n => nowCard(n)).join("") : "");
        if (tm.length) o += '<div class="rterms">' + tm.map(t => '<div><b>' + esc(t[0]) + '</b> ' + esc(t[1]) + '</div>').join("") + '</div>';
        o += '<div class="bh"><h3>Rules that match</h3><small>' + res.length + ' rule' + (res.length === 1 ? "" : "s") + ' · best match first</small></div>';
        o += res.length ? res.map(r => card(r, qs)).join("") : '<div class="bempty">No rule matched. Try other words (for example "ball" instead of "pollen"), or a rule number like G405.</div>';
      } else {
        const G = []; (window.GF_NOW || []).forEach(n => { let g = G.find(x => x[0] === n.g); if (!g) G.push(g = [n.g, []]); g[1].push(n); });
        if (G.length && sec === "all") o += '<div class="bh"><h3>What happened?</h3><small>' + GF_NOW.length + ' answers · tap one</small></div><div class="nwg">' + G.map(g => '<details><summary>' + esc(g[0]) + '<i>' + g[1].length + '</i></summary>' + g[1].map(n => '<button type="button" data-q="' + esc(n.q) + '">' + esc(n.q) + '</button>').join("") + '</details>').join("") + '</div><div class="bh"><h3>All the rules</h3></div>';
        const counts = {}; index().forEach(r => counts[r.sec] = (counts[r.sec] || 0) + 1);
        o += '<div class="bcats" role="group" aria-label="Filter by section"><button type="button" data-s="all" aria-pressed="' + (sec === "all") + '">All<i>' + index().length + '</i></button>' +
          Object.keys(S).map(k => '<button type="button" data-s="' + k + '" aria-pressed="' + (sec === k) + '">' + esc(S[k][0]) + ' (' + k + ')<i>' + (counts[k] || 0) + '</i></button>').join("") + '</div>';
        const L = index().filter(r => sec === "all" || r.sec === sec);
        let cur = "";
        L.forEach(r => { if (r.sec !== cur) { cur = r.sec; o += '<div class="bh"><h3>Section ' + S[cur][1] + ' · ' + esc(S[cur][0]) + '</h3><small>' + counts[cur] + ' rules</small></div>'; } o += card(r, []); });
        o += '<div class="bh"><h3>Words the manual uses</h3><small>' + D.terms.length + ' terms, in our words</small></div><div class="rterms all">' + D.terms.map(t => '<div><b>' + esc(t[0]) + '</b> ' + esc(t[1]) + '</div>').join("") + '</div>';
      }
      out.innerHTML = o;
      out.querySelectorAll(".bcats button").forEach(b => b.onclick = () => { sec = b.dataset.s; show(""); });
    }
    let tmr;
    inp.addEventListener("input", () => { clearTimeout(tmr); tmr = setTimeout(() => { focus = ""; const v = inp.value; history.replaceState(null, "", v.trim() ? "#rules?q=" + encodeURIComponent(v) : "#rules"); show(v); }, 120); });
    V.onclick = e => { const b = e.target.closest("button[data-q]"), inp = V.querySelector("#rq"); if (!b || !inp) return; inp.value = b.dataset.q; inp.dispatchEvent(new Event("input")); inp.focus(); scrollTo({ top: 0, behavior: "smooth" }); };
    show(q);
    if (!focus) inp.focus({ preventScroll: true });
  }

  const css = document.createElement("style");
  css.textContent =
    "#rq{flex:1 1 260px;background:#141413;color:#f4f4ee;border:1px solid #d4ff1a;border-radius:99px;padding:14px 20px;font:500 17px 'Space Grotesk',sans-serif}#rq:focus{outline:2px solid #d4ff1a;outline-offset:2px}" +
    ".rwarn{background:#1a1a12;border:1px solid #3a3a1a;border-left:4px solid #ffc247;border-radius:14px;padding:12px 16px;margin:10px 0 16px;font-size:14px;line-height:1.5}.rwarn b{display:block;color:#ffc247}.rwarn a{color:#d4ff1a}" +
    ".rex{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 20px;font-size:13px;color:#a3a39a}.rex button,.rkw button{cursor:pointer;background:#141413;color:#f4f4ee;border:1px solid #2a2a27;border-radius:99px;padding:5px 11px;font:500 12.5px 'Space Grotesk',sans-serif}.rex button:hover,.rkw button:hover{border-color:#d4ff1a}" +
    ".rcard{background:#141413;border:1px solid #252523;border-radius:20px;padding:18px 20px;margin-bottom:10px}.rcard[data-open]{border-color:#d4ff1a}.rcard h3{margin:8px 0 6px;font:700 19px 'Space Grotesk',sans-serif}.rcard p{margin:0;line-height:1.6;color:#e6e6df}.rstm{margin:12px 0 10px;padding:10px 14px;border-left:3px solid #d4ff1a;background:#151a08;border-radius:0 12px 12px 0;color:#eef5cf;font-weight:600;line-height:1.5}.rstm small,.rours small{display:block;font:700 10.5px 'Space Grotesk',sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#d4ff1a;margin-bottom:3px}.rours small{color:#9a9a92}.rours h3{margin-top:2px}" +
    ".rtop{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:.06em}.rid{background:#d4ff1a;color:#000;border-radius:8px;padding:3px 9px;text-decoration:none;font-size:13px}.rsec{border:1px solid #3a3a36;border-radius:99px;padding:3px 9px;color:#a3a39a}.rpg{color:#a3a39a}" +
    ".rkw{display:flex;flex-wrap:wrap;gap:5px;margin-top:10px}.rkw button{font-size:11.5px;padding:3px 9px;color:#a3a39a}" +
    ".rcard mark{background:rgba(212,255,26,.22);color:inherit;border-radius:3px;padding:0 2px}" +
    ".nw{background:#141413;border:1px solid #2f2f2b;border-radius:20px;margin:0 0 10px;padding:0 20px}.nw[open]{padding-bottom:18px}.nw summary{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:15px 0;cursor:pointer;list-style:none}.nw summary::-webkit-details-marker{display:none}.nw summary b{font:700 19px/1.3 'Space Grotesk',sans-serif}.nw summary i{flex:none;font:700 13px 'Space Grotesk',sans-serif;border-radius:99px;padding:5px 12px;color:#000;background:#ffc247}.nw-ok summary i{background:#d4ff1a}.nw-foul summary i{background:#ff7a70}.nw p{margin:0;line-height:1.55;color:#e6e6df;max-width:760px}.nw .nwa{font-size:18px;color:#f4f4ee}.nw h4{margin:16px 0 5px;font:700 15px 'Space Grotesk',sans-serif;color:#d4ff1a}.nw ol{margin:0;padding-left:22px;max-width:760px}.nw li{margin:0 0 6px;line-height:1.5}.nw li::marker{color:#d4ff1a;font-weight:700}.nwr{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:16px;font-size:13px;font-weight:700}.nwr span,.nwr .rpg{color:#a3a39a}.nwm{margin:16px 0 8px;color:#a3a39a;font-size:14px}" +
    ".nwg{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(330px,100%),1fr));gap:10px;align-items:start}.nwg details{background:#141413;border:1px solid #2f2f2b;border-radius:20px;padding:0 16px}.nwg details[open]{padding-bottom:10px}.nwg summary{display:flex;justify-content:space-between;align-items:center;cursor:pointer;list-style:none;padding:15px 0;font:700 18px 'Space Grotesk',sans-serif}.nwg summary::-webkit-details-marker{display:none}.nwg summary i{font-style:normal;color:#d4ff1a}.nwg button{display:block;width:100%;text-align:left;cursor:pointer;background:none;color:#e6e6df;border:0;border-top:1px solid #2a2a27;padding:12px 0;min-height:44px;font:500 16px/1.35 'Space Grotesk',sans-serif}.nwg button:hover{color:#d4ff1a}.nw summary:focus-visible,.nwg summary:focus-visible,.nwg button:focus-visible{outline:2px solid #d4ff1a;outline-offset:2px}" +
    ".rterms{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(320px,100%),1fr));gap:8px;margin:4px 0 16px}.rterms div{background:#10100f;border:1px dashed #2a2a27;border-radius:12px;padding:10px 12px;font-size:14px;line-height:1.5}.rterms b{color:#d4ff1a;margin-right:4px}" +
    ".rfind{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;background:#141413;border:1px solid #d4ff1a;border-radius:22px;padding:18px 22px;margin:0 0 18px;text-decoration:none;color:#f4f4ee}.rfind b{font:400 28px/1 Anton,Impact,sans-serif;text-transform:uppercase}.rfind span{color:#a3a39a;font-size:14px}.rfind i{font-style:normal;color:#d4ff1a;font-weight:700;text-transform:uppercase;font-size:13px}";
  document.head.appendChild(css);
  window.GF_FINDER = render;
})();
