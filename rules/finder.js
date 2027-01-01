/* BIOBUZZ rule finder. Search the TU16 rules in plain words ("pollen out of the field")
   and get "What now?" answers and the matching rules, each explained.
   Data: rules/rules.js (GF_RULES), rules/easy.js (GF_EASY: simple words, GF_FACTS: quick answers), rules/fouls.js (GF_FOULS:
   game rules in simple words with their penalties), rules/whatnow.js (GF_NOW). Search helpers: rules/search.js (GF_WORDS).
   Routes: #rules, #rules?q=words, #rule-G405, #rules-quiz (the quiz, rules/quiz.js, loaded when it is opened) */
(function () {
  const esc = t => String(t == null ? "" : t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const W = window.GF_WORDS, STOP = { has: w => W.STOP[w] === 1 }, words = W.words, synOf = W.syn; // rules/search.js
  const easyOf = id => (window.GF_FOULS || {})[id] || (window.GF_EASY || {})[id] || { s: "", k: "" }; // simple words and more search words

  let IDX = null;
  function index() {
    if (IDX) return IDX;
    const D = window.GF_RULES;
    IDX = D.rules.map(r => { const E = easyOf(r[0]), kw = r[4] + ", " + E.k; return {
      id: r[0], page: r[1], title: r[2], text: r[3], kw: r[4], stmt: r[5] || "", sec: r[0][0],
      tW: new Set(words(r[2])), kW: new Set(words(kw)), xW: new Set(words(r[3] + " " + (r[5] || "") + " " + E.s + " " + (E.t || ""))), easy: E.s, out: E.o || null,
      kwPhr: kw.split(",").map(s => words(s).join(" ")).filter(Boolean),
    }; });
    return IDX;
  }

  // every word the finder knows, so a misspelled one can be corrected ("polen" is searched as "pollen")
  let VOC = null;
  function vocab() {
    if (VOC) return VOC;
    VOC = Object.create(null);
    const add = (s, n) => words(s).forEach(w => VOC[w] = (VOC[w] || 0) + n);
    index().forEach(r => { add(r.title + " " + r.kwPhr.join(" "), 3); add(r.text + " " + r.stmt + " " + r.easy, 1); });
    (window.GF_NOW || []).forEach(n => add(n.q + " " + n.kw, 3)); (window.GF_FACTS || []).forEach(n => add(n.q + " " + n.k, 3));
    window.GF_RULES.terms.forEach(x => add(x[0], 3));
    return VOC;
  }
  const correct = q => /\d/.test(q) && q.trim().length < 6 ? q : String(q).replace(/\btele[ -]op\b/gi, "teleop").replace(/[a-z]+/gi, x => { const w = words(x)[0]; if (!w) return x; const f = W.fix(w, vocab()); return f === w ? x : f; });

  // "minor foul", "yellow cards": list every rule that can give it
  const CODE = [["minor", "m", "a minor foul"], ["major", "M", "a major foul"], ["yellow", "Y", "a yellow card"], ["red", "R", "a red card"], ["warning", "W", "a warning"], ["disabled", "D", "a disabled robot"]];
  function byPenalty(q) {
    const qs = words(q).filter(w => !STOP.has(w)), hit = CODE.filter(c => qs.includes(c[0]));
    if (hit.length !== 1 || !qs.every(w => /^(minor|major|yellow|red|warning|disabled|foul|card|list|all|which|get|give|for|robot)$/.test(w)) || (/yellow|red/.test(hit[0][0]) && !qs.includes("card"))) return null;
    return { name: hit[0][2], rules: index().filter(r => r.out && r.out.some(o => o.r.includes(hit[0][1]))) };
  }

  // "G405" or "r 5" is a rule number, but "c270" (a webcam) is not: no rule starts with it
  const isId = q => { const m = String(q).trim().match(/^([iegartc])\s?(\d{1,3})$/i); return m && index().some(r => r.id.startsWith((m[1] + m[2]).toUpperCase())) ? m : null; };
  function search(q) {
    const raw = q.trim().toLowerCase();
    const R = index();
    const idm = isId(raw);
    if (idm) {
      const pre = (idm[1] + idm[2]).toUpperCase();
      const exact = R.filter(r => r.id === pre);
      return exact.length ? exact : R.filter(r => r.id.startsWith(pre));
    }
    const qs = words(raw).filter(w => !STOP.has(w));
    if (!qs.length) return [];
    const flat = " " + words(raw).join(" ") + " ";
    const scored = R.map(r => {
      let s = 0, hit = 0;
      qs.forEach(w => {
        let best = 0;
        if (r.kW.has(w)) best = 4; else if (r.tW.has(w)) best = 3.5; else if (r.xW.has(w)) best = 1.2;
        if (best < 2) synOf(w).forEach(v => { const b = r.kW.has(v) ? 1.6 : r.tW.has(v) ? 1.4 : r.xW.has(v) ? 0.4 : 0; if (b > best) best = b; });
        if (best) hit++;
        s += best;
      });
      let ph = 0; r.kwPhr.forEach(p => { if (flat.includes(" " + p + " ")) ph = Math.max(ph, p.includes(" ") ? 6 : 2.5); });
      s += ph + (r.kwPhr.includes(flat.trim()) ? 6 : 0);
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
  const FILL = new Set("our us they them their was were went go got get has have had this that there out up off on another other someone something did does happened happen happens what now then he she you your me robot match came come here which allowed legal than".split(" "));
  const BUILD = new Set("size servo motor wire gauge legal wiring camera weight cube battery sensor hub inspire wireless allowed".split(" ")); // building questions: only the robot answers and the rules
  function nowIndex() {
    return NDX || (NDX = (window.GF_NOW || []).concat((window.GF_FACTS || []).map(f => ({ fact: 1, q: f.q, a: f.a, p: f.p, kw: f.k, r: f.r }))).map(n => ({ n, qW: new Set(words(n.q)), kW: new Set(words(n.kw)), aW: new Set(words(n.a)), ph: n.kw.toLowerCase().split(",").map(s => words(s).join(" ")) })));
  }
  // a robot answer (a quick answer with its own rules) shows only if it fits the whole question: "camera battery" is not "which battery"
  function fits(x, all, key, hit) {
    const a = all.join(" "), k = key.join(" ");
    if (x.ph.includes(a)) return true;
    if (!(k && x.ph.includes(k)) && (key.length < 2 || hit < (key.length > 2 ? key.length * 0.6 : 2))) return false;
    const exact = index().filter(r => r.kwPhr.includes(a)).map(r => r.id);
    return !exact.length || exact.includes(x.n.r[0]);
  }
  function nowSearch(q) {
    const all = words(q), qs = all.filter(w => !STOP.has(w)), key = qs.filter(w => !FILL.has(w)), flat = " " + all.join(" ") + " ";
    const build = key.length && key.every(w => BUILD.has(w) || w === "limit");
    const same = nowIndex().filter(x => words(x.n.q).join(" ") === all.join(" ")); // tapped on the list
    if (same.length) return same.map(x => x.n);
    if (!qs.length) return [];
    const S = nowIndex().filter(x => !build || (x.n.fact && x.n.r)).map(x => {
      let s = 0, hit = 0;
      qs.forEach(w => { const v = x.qW.has(w) ? 3 : x.kW.has(w) ? 2.5 : x.aW.has(w) ? 0.6 : 0, small = FILL.has(w); if (v >= 2.5 && !small) hit++; s += small ? v * 0.25 : v; });
      x.ph.forEach(p => { if (p && flat.includes(" " + p + " ")) s += p.includes(" ") ? 5 : 2; });
      if (x.n.fact && x.n.r) { if (!fits(x, all, key, hit)) return [0, x.n, 0]; if (x.ph.includes(all.join(" "))) s += 0.5; }
      return [key.length ? s * (0.4 + 0.6 * hit / key.length) : s, x.n, hit];
    }).filter(x => x[0] >= 2.4 && x[2]).sort((a, b) => b[0] - a[0]);
    return S.length ? S.filter(x => x[0] >= S[0][0] * 0.55).slice(0, 4).map(x => x[1]) : [];
  }
  const pdf = n => esc(window.GF_RULES.source) + "#page=" + n; // FIRST's own PDF, opened at that page (some phones open page 1)
  // how much of the question an answer or rule really talks about (0 to 1). Half or less we call it "closest", not the answer
  function cover(q, n, r) {
    const key = words(q).filter(w => !STOP.has(w) && !FILL.has(w) && !/^(two|three|many|much)$/.test(w)), x = n ? nowIndex().find(y => y.n === n || y.n.q === n.q) : r;
    if (!key.length || !x) return 1;
    return key.filter(w => n ? x.qW.has(w) || x.kW.has(w) || x.aW.has(w) : x.kW.has(w) || x.tW.has(w) || x.xW.has(w)).length / key.length;
  }
  // half of the words or more are not in the manual or in our answers
  const strange = q => { const key = words(q).filter(w => !STOP.has(w) && !FILL.has(w)), V = vocab(); return key.length > 0 && key.filter(w => !V[w] && !synOf(w).length).length >= key.length / 2; };
  // the rule fits the question better than the answer card: "sign language" is rule A209, not the card about a sign that fell off
  function ruleFirst(q, n, r) {
    if (!n || !r || (n.r || [])[0] === r.id || words(q).filter(w => !STOP.has(w)).length < 2) return false; // one word like "hive" keeps its answer card
    const a = words(q).join(" "), x = nowIndex().find(y => y.n === n || y.n.q === n.q);
    if (x.ph.includes(a) || words(n.q).join(" ") === a) return false;
    return r.kwPhr.includes(a) || (cover(q, n) <= 0.5 && cover(q, null, r) > cover(q, n));
  }
  // share one answer: a link to the Rule Finder page that opens this answer or rule
  const share = (hash, text) => '<span class="rsh"><button type="button" data-copy="' + esc(hash) + '">Copy link</button>' + (navigator.share ? '<button type="button" data-share="' + esc(hash) + '" data-t="' + esc(text) + '">Share</button>' : "") + "</span>";
  const link = hash => new URL(window.GF_RULES_PAGE ? "./" : window.GF_BLOG_PAGE ? "../rules/" : "rules/", location.href.split(/[?#]/)[0]).href + hash;
  const askLink = q => "#rules?q=" + encodeURIComponent(q);
  function copied(b, ok) { const t = "Copy link"; b.textContent = ok ? "Copied" : "Could not copy"; clearTimeout(b._t); b._t = setTimeout(() => b.textContent = t, 1800); }
  function copy(b) {
    const u = link(b.dataset.copy), old = () => { const a = document.createElement("textarea"); a.value = u; a.style.cssText = "position:fixed;top:0;opacity:0"; document.body.appendChild(a); a.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (_) {} a.remove(); copied(b, ok); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(() => copied(b, true), old); else old();
  }
  // the last searches, kept only in this browser
  const RK = "gf-rules-recent";
  const recent = () => { try { const a = JSON.parse(localStorage.getItem(RK)); return Array.isArray(a) ? a.filter(x => typeof x === "string").slice(0, 6) : []; } catch (_) { return []; } };
  function remember(q) {
    q = q.trim().replace(/\s+/g, " ").slice(0, 60); if (q.length < 3) return;
    const l = q.toLowerCase(), a = [q].concat(recent().filter(x => !l.startsWith(x.toLowerCase()) && !x.toLowerCase().startsWith(l))).slice(0, 6);
    try { localStorage.setItem(RK, JSON.stringify(a)); } catch (_) {}
  }

  const VERD = { ok: "No foul", dep: "It depends", foul: "Foul" };
  function nowCard(n, open) {
    if (n.fact) return '<details class="nw nw-fact"' + (open ? " open" : "") + '><summary><b>' + esc(n.q) + '</b><i>Quick answer</i></summary><p class="nwa">' + esc(n.a) + '</p><div class="nwr">' + (n.r && n.r.length ? "<span>Rules</span>" + n.r.map(id => '<a class="rid" href="#rule-' + id + '">' + id + "</a>").join("") : "") + '<a class="rpg" href="' + pdf(n.p) + '" target="_blank" rel="noopener">Manual page ' + n.p + ' ↗</a>' + share(askLink(n.q), n.q + " " + n.a) + '</div></details>';
    return '<details class="nw nw-' + n.v + '"' + (open ? " open" : "") + '><summary><b>' + esc(n.q) + '</b><i>' + esc(n.b || VERD[n.v]) + '</i></summary>' +
      '<p class="nwa">' + esc(n.a) + '</p><h4>What now?</h4><ol>' + n.now.map(t => "<li>" + esc(t) + "</li>").join("") + '</ol>' +
      '<h4>The penalty</h4><p>' + esc(n.cost) + '</p><div class="nwr"><span>Rules</span>' + n.r.map(id => '<a class="rid" href="#rule-' + id + '">' + id + '</a>').join("") +
      (n.p || []).map(p => '<a class="rpg" href="' + pdf(p[1]) + '" target="_blank" rel="noopener">' + esc(p[0]) + ' · manual page ' + p[1] + ' ↗</a>').join("") + share(askLink(n.q), n.q + " " + n.a) + '</div></details>';
  }

  function mark(text, qs) {
    let h = esc(text);
    if (!qs.length) return h;
    const re = new RegExp("\\b(" + qs.map(w => w.replace(/[^a-z0-9]/g, "")).filter(w => w.length > 2).join("|") + ")[a-z]*", "gi");
    return re.source.includes("()") ? h : h.replace(re, "<mark>$&</mark>");
  }

  const PTS = { m: "5 points to the other alliance", M: "20 points to the other alliance" };
  function outs(r) {
    if (!r.out) return "";
    return '<div class="rcost"><small>What you get for it</small>' + r.out.map(o => { const c = o.r.split(""), k = c.find(x => PTS[x]), top = ["R", "Q", "M", "Y", "D", "m", "W", "X", "N"].find(x => c.includes(x));
      return '<div><span>' + esc(o.when) + '</span><b class="o' + top + '">' + c.map((x, i) => i ? GF_RESULT[x].toLowerCase() : GF_RESULT[x]).join(" + ") + '</b>' + (k || o.per ? '<i>' + esc([k ? PTS[k] : "", o.per].filter(Boolean).join(", ")) + '</i>' : "") + '</div>'; }).join("") + '</div>';
  }
  function card(r, qs, open, sh) {
    const D = window.GF_RULES, sec = D.sections[r.sec];
    return '<article class="rcard" id="r-' + r.id + '"' + (open ? ' data-open="1"' : '') + '>' +
      '<div class="rtop"><a class="rid" href="#rule-' + r.id + '" title="Link to this rule">' + r.id + '</a>' +
      '<span class="rsec">' + esc(sec[0]) + '</span><a class="rpg" href="' + pdf(r.page) + '" target="_blank" rel="noopener" title="Open this page of the official manual">Manual ' + esc(D.version) + ' · page ' + r.page + ' ↗</a></div>' +
      '<h3 class="rt">' + mark(r.title, qs) + '</h3>' +
      (r.stmt ? '<div class="rstm"><small>What the rule says, in FIRST’s words</small>' + mark(r.stmt, qs) + '</div>' : '') +
      (r.easy ? '<div class="reasy"><small>In simple words</small><p>' + mark(r.easy, qs) + '</p></div>' : '') + outs(r) +
      '<details class="rmore"' + (open || !r.easy ? ' open' : '') + '><summary>All the details</summary><p>' + mark(r.text, qs) + '</p></details>' +
      '<div class="rkw">' + r.kw.split(",").map(k => '<button type="button" data-q="' + esc(k.trim()) + '">' + esc(k.trim()) + '</button>').join("") + (sh ? share("#rule-" + r.id, r.id + " " + r.title) : "") + '</div></article>';
  }

  function terms(qs) {
    const T = window.GF_RULES.terms;
    if (!qs.length) return [];
    return T.filter(t => { const tw = words(t[0]); return tw.length && tw.every(w => qs.includes(w)); }).slice(0, 4);
  }

  // the website lights up its menu item on scroll: ask it to look again, now that the page is drawn
  const lit = () => requestAnimationFrame(() => dispatchEvent(new Event("scroll")));
  function quiz(V) {
    if (window.GF_QUIZ) { window.GF_QUIZ(V); return lit(); }
    V.innerHTML = '<p class="note">Loading the quiz…</p>';
    const s = document.createElement("script"); s.src = (window.GF_RULES_PAGE || window.GF_BLOG_PAGE ? "../" : "") + "rules/quiz.js";
    s.onload = () => { if (location.hash === "#rules-quiz") { window.GF_QUIZ(V); lit(); } };
    s.onerror = () => { s.remove(); if (location.hash === "#rules-quiz") V.innerHTML = '<a class="bback" href="#rules">← All the rules</a><div class="bempty"><b>The quiz could not load.</b> Check your connection and open it again.</div>'; };
    document.body.appendChild(s);
  }

  function groups() {
    const G = []; (window.GF_NOW || []).forEach(n => { let g = G.find(x => x[0] === n.g); if (!g) G.push(g = [n.g, []]); g[1].push(n); });
    if (window.GF_FACTS) { const rb = f => !!f.r && /^R|^E511/.test(f.r[0]); G.push(["Robot size, parts and power", GF_FACTS.filter(rb)], ["Points, ranking and numbers", GF_FACTS.filter(f => !rb(f))]); }
    return G;
  }
  let sec = "all";
  const EX = ["pollen out, what now?", "we are pinned", "robot tipped over", "holding 5 balls", "robot disconnected", "nectar too early", "minor fouls", "how many points is a tip", "robot size", "how many servos", "portfolio pages"];

  function render(V, hash) {
    const D = window.GF_RULES;
    if (!D) { V.innerHTML = '<div class="bempty"><b>The rules could not load.</b> The file rules/rules.js is missing.</div>'; return; }
    if (hash === "#rules-quiz") { document.title = "Practise the rules · G-FORCE #19013"; return quiz(V); }
    let q = "", focus = "";
    if (hash.startsWith("#rule-")) focus = hash.slice(6).toUpperCase();
    const m = hash.match(/^#rules\?q=(.*)$/); if (m) { try { q = decodeURIComponent(m[1]); } catch (_) { q = m[1]; } }
    const S = D.sections;
    const own = !!window.GF_RULES_PAGE; // true on /rules/, the page of the Rule Finder app
    let h = own ? '' : '<a class="bback" href="#blog">← All updates</a>';
    h += '<h2 class="d">Rule <em>finder</em></h2>';
    h += '<p class="note">Something happened in a match? Type it in your own words, or tap it below, and see what to do now, the penalty and the rule. You can also ask about points, robot parts, judging and the event. All ' + D.rules.length + ' rules from the ' + esc(D.manual) + ', version ' + esc(D.version) + ' (' + esc(D.season) + ').</p>';
    if (!own && !window.GF_BLOG_PAGE) h += '<a class="gi" href="rules/?install=1" target="_blank" rel="noopener">Install as app</a>';
    h += '<div class="btools rbox"><input id="rq" type="search" placeholder="Ask anything: pollen out, motors, G417" aria-label="Type what happened, a question or a rule number" value="' + esc(q) + '" autocomplete="off"><button type="button" id="rclr" aria-label="Clear the search" hidden>×</button></div>';
    h += '<div class="rex" id="rsug" aria-label="Suggested searches"></div><div class="rex" id="rrec" aria-label="Your last searches" hidden></div><div id="rinfo">';
    h += '<div class="rwarn"><b>Only the rule statement is FIRST’s wording.</b> We wrote every answer, title, simple version and explanation ourselves to help you fast. Before a match or an argument, read the rule in the <a href="' + esc(D.source) + '" target="_blank" rel="noopener">official manual ↗</a> (the page number is on each rule) and check the <a href="' + esc(D.qa) + '" target="_blank" rel="noopener">official Q&amp;A ↗</a>. The Head Referee decides.</div>';
    if (!focus) h += '<a class="rfind" href="#rules-quiz"><div><b>Practise the rules</b><br><span>10 quick questions. No foul, minor foul or major foul?</span></div><i>Start the quiz →</i></a>';
    h += '</div><div id="rout" aria-live="polite"></div>';
    V.innerHTML = h;
    document.title = "BIOBUZZ Rule Finder · G-FORCE #19013"; lit();
    const out = V.querySelector("#rout"), inp = V.querySelector("#rq"), sug = V.querySelector("#rsug"), rec = V.querySelector("#rrec"), info = V.querySelector("#rinfo");

    // our own clear button, because not every browser puts one in a search box
    if (!document.getElementById("rclrcss")) { const c = document.createElement("style"); c.id = "rclrcss"; c.textContent = '.rbox{position:relative}.rbox #rq{padding-right:56px}.rbox #rq::-webkit-search-cancel-button{display:none}#rclr{position:absolute;right:6px;top:50%;transform:translateY(-50%);width:44px;height:44px;padding:0;border:0;border-radius:50%;background:none;color:inherit;font:700 26px/1 sans-serif;cursor:pointer}#rclr[hidden]{display:none}#rclr:hover,#rclr:focus-visible{color:#d4ff1a}'; document.head.appendChild(c); }
    const clr = V.querySelector("#rclr"), cross = () => { clr.hidden = !inp.value; };
    clr.onclick = () => { inp.value = ""; inp.dispatchEvent(new Event("input")); inp.focus(); };

    // under the box: examples, and while you type, questions and rules you may mean
    function suggest(q) {
      let L = EX, head = "Try:";
      if (q.trim().length > 1 && !/^\s*[iegartc]\s?\d/i.test(q)) {
        const same = words(q).join(" "), N = nowSearch(q), A = N.map(n => n.q), B = (N[0] && N[0].fact && N[0].r ? index().filter(r => N[0].r.includes(r.id)) : search(q)).slice(0, 6).map(r => r.id + " " + r.title);
        const M = A.slice(0, 3).concat(B).filter(x => words(x).join(" ") !== same).slice(0, 5);
        if (M.length) { L = M; head = "Do you mean:"; }
      }
      sug.classList.toggle("one", L !== EX); sug.scrollLeft = 0;
      sug.innerHTML = (L === EX ? head : "<span>" + head + "</span>") + " " + L.map(e => '<button type="button" data-q="' + esc(L === EX ? e : e.replace(/^([IEGARTC]\d+) .*/, "$1")) + '">' + esc(e) + '</button>').join("");
    }
    function last() { // the last searches, only while the box is empty
      const a = recent(); rec.hidden = !!inp.value.trim() || !!focus || !a.length;
      rec.innerHTML = rec.hidden ? "" : "Your last searches: " + a.map(e => '<button type="button" data-q="' + esc(e) + '">' + esc(e) + '</button>').join("") + '<button type="button" class="rcl" id="rforget">Clear list</button>';
    }
    // nothing fits well: say so, and offer the topics
    const topics = () => '<div class="rex">' + groups().map((g, i) => '<button type="button" data-g="' + i + '">' + esc(g[0]) + '</button>').join("") + '</div>';
    const miss = (q, near) => '<div class="bempty rmiss"><b>We have no exact answer for “' + esc(q) + '”.</b> ' + (near ? 'The closest ones are below. They may not be about your question.' : 'Nothing in manual ' + esc(D.version) + ' matched.') + ' Try fewer words or a rule number like G405, or pick a topic:' + topics() + '</div>';
    function show(typed) {
      cross(); last();
      if (/^\s*\S?\s*$/.test(typed) || !words(typed).some(w => !STOP.has(w))) typed = ""; // one letter, "the", "?": nothing to search for yet, so keep the full list
      if (typed) sec = "all"; // a search looks in every section, and clearing it brings back every rule
      let q = correct(typed);
      suggest(q);
      if (q.trim() || focus) out.after(info); else out.before(info); // the answer comes first, the notice and the quiz after it
      const qs = words(q).filter(w => !STOP.has(w)), fixed = q !== typed ? '<p class="rfix">Showing results for <b>' + esc(q) + '</b></p>' : "";
      let o = "";
      if (focus && !q) {
        const r = index().find(x => x.id === focus);
        o += r ? '<div class="bh"><h3>Rule ' + r.id + '</h3><small><a href="#rules" style="color:#d4ff1a">Show all rules</a></small></div>' + card(r, [], true, true)
          : '<div class="bempty">There is no rule ' + esc(focus) + ' in manual ' + esc(D.version) + '.</div>';
        if (r) { const about = (window.GF_NOW || []).filter(n => n.r.includes(r.id)); if (about.length) o += '<div class="bh"><h3>What now?</h3><small>When this rule comes up in a match</small></div>' + about.map(n => nowCard(n)).join(""); }
        if (r) { const near = index().filter(x => x.sec === r.sec && x.id !== r.id && x.id.slice(0, 2) === r.id.slice(0, 2)).slice(0, 6); if (near.length) o += '<div class="bh"><h3>Nearby rules</h3></div>' + near.map(x => card(x, [])).join(""); }
      } else if (q.trim() && byPenalty(q)) {
        const P = byPenalty(q), F = nowSearch(q).filter(n => n.fact);
        o += fixed + (F.length ? nowCard(F[0], true) : "") + '<div class="bh"><h3>Rules that can give ' + P.name + '</h3><small>' + P.rules.length + ' rules</small></div>' + P.rules.map(r => card(r, [])).join("");
      } else if (q.trim()) {
        o += fixed;
        const found = search(q), all = isId(q) ? [] : nowSearch(q), flip = ruleFirst(q, all[0], found[0]), nows = flip ? [] : all, own = nows.length && nows[0].r ? nows[0].r.map(id => index().find(r => r.id === id)).filter(Boolean) : [], tm = terms(qs);
        const res = own.concat(found.filter(r => !own.includes(r))).slice(0, nows.length && nows[0].fact ? (nows[0].r ? nows[0].r.length : 3) : 25); // the answer's own rules first
        const far = (nows.length || res.length) && !isId(q) && (strange(q) || Math.max(nows.length ? cover(q, nows[0]) : 0, cover(q, null, found[0] || res[0])) <= 0.5);
        if (far) { sug.innerHTML = ""; o += miss(typed, true) + nows.slice(0, 2).map(n => nowCard(n)).join("") + (nows.length ? "" : '<div class="bh"><h3>Closest rules</h3></div>' + res.slice(0, 3).map(r => card(r, qs)).join("")); out.innerHTML = o; return; }
        if (!nows.length && !res.length && !tm.length) { out.innerHTML = o + miss(typed); return; }
        if (nows.length) o += nowCard(nows[0], true) + (nows.length > 1 ? '<div class="nwm">Or did you mean</div>' + nows.slice(1).map(n => nowCard(n)).join("") : "");
        if (tm.length) o += '<div class="rterms">' + tm.map(t => '<div><b>' + esc(t[0]) + '</b> ' + esc(t[1]) + '</div>').join("") + '</div>';
        if (res.length || !nows.length) o += '<div class="bh"><h3>Rules that match</h3><small>' + res.length + ' rule' + (res.length === 1 ? "" : "s") + ' · best match first</small></div>';
        if (res.length || !nows.length) o += res.length ? res.map((r, i) => card(r, qs, i === 0 && !nows.length, true)).join("") : '<div class="bempty">No rule matched. Try fewer or other words, or a rule number like G405.</div>';
        if (flip) o += '<div class="nwm">Or did you mean</div>' + all.slice(0, 3).map(n => nowCard(n)).join("");
      } else {
        const G = groups();
        if (G.length && sec === "all") o += '<div class="bh"><h3>What happened?</h3><small>' + (GF_NOW.length + (window.GF_FACTS || []).length) + ' answers · tap one</small></div><div class="nwg">' + G.map(g => '<details><summary>' + esc(g[0]) + '<i>' + g[1].length + '</i></summary>' + g[1].map(n => '<button type="button" data-q="' + esc(n.q) + '">' + esc(n.q) + '</button>').join("") + '</details>').join("") + '</div><div class="bh"><h3>All the rules</h3></div>';
        if (G.length && sec === "all") o += '<div class="rex">By penalty: ' + ["minor fouls", "major fouls", "yellow cards", "red cards", "robot disabled"].map(e => '<button type="button" data-q="' + e + '">' + e[0].toUpperCase() + e.slice(1) + '</button>').join("") + '</div>';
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
    // on a phone, bring the search box to the top when a search starts, so the answer is on the screen
    function lift(smooth) {
      if (innerWidth > 700) return false;
      const bar = document.querySelector("nav,header"), y = scrollY + inp.getBoundingClientRect().top - (bar ? bar.getBoundingClientRect().height : 0) - 14;
      if (Math.abs(y - scrollY) > 4) scrollTo({ top: Math.max(0, y), behavior: smooth ? "smooth" : "instant" });
      return true;
    }
    const keep = () => { if (inp.value.trim() && !out.querySelector(".rmiss")) remember(inp.value); };
    let was = !!q, kt;
    inp.addEventListener("change", keep);
    let tmr;
    inp.addEventListener("input", () => { clearTimeout(tmr); tmr = setTimeout(() => { focus = ""; const v = inp.value; history.replaceState(null, "", v.trim() ? "#rules?q=" + encodeURIComponent(v) : "#rules"); show(v); if (v.trim() && !was) lift(); was = !!v.trim(); clearTimeout(kt); kt = setTimeout(keep, 3000); }, 120); });
    V.onclick = e => {
      const b = e.target.closest("button"), inp = V.querySelector("#rq"); if (!b || !inp) return;
      if (b.dataset.copy) { copy(b); return; }
      if (b.dataset.share) { navigator.share({ title: "G-FORCE Rule Finder", text: b.dataset.t + " (G-FORCE Rule Finder, manual " + D.version + ")", url: link(b.dataset.share) }).catch(() => {}); return; }
      if (b.id === "rforget") { try { localStorage.removeItem(RK); } catch (_) {} last(); return; }
      if (b.dataset.g) { const i = +b.dataset.g; clearTimeout(tmr); inp.value = ""; was = false; focus = ""; sec = "all"; history.replaceState(null, "", "#rules"); show(""); const d = out.querySelectorAll(".nwg details")[i]; if (d) { d.open = true; const s = d.querySelector("summary"); s.focus({ preventScroll: true }); d.scrollIntoView({ block: "center" }); } return; }
      if (!b.dataset.q) return;
      remember(b.dataset.q); was = true;
      inp.value = b.dataset.q; inp.dispatchEvent(new Event("input")); inp.focus({ preventScroll: true }); if (!lift(true)) scrollTo({ top: 0, behavior: "smooth" });
    };
    show(q);
    if (!focus) inp.focus({ preventScroll: true });
  }

  const css = document.createElement("style");
  css.textContent =
    "#rq{flex:1 1 260px;background:#141413;color:#f4f4ee;border:1px solid #d4ff1a;border-radius:99px;padding:14px 20px;font:500 17px 'Space Grotesk',sans-serif}#rq:focus{outline:2px solid #d4ff1a;outline-offset:2px}" +
    ".rwarn{background:#1a1a12;border:1px solid #3a3a1a;border-left:4px solid #ffc247;border-radius:14px;padding:12px 16px;margin:10px 0 16px;font-size:14px;line-height:1.5}.rwarn b{display:block;color:#ffc247}.rwarn a{color:#d4ff1a}" +
    ".rex{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 20px;font-size:13px;color:#a3a39a}.rex button,.rkw button{cursor:pointer;background:#141413;color:#f4f4ee;border:1px solid #2a2a27;border-radius:99px;padding:5px 11px;font:500 12.5px 'Space Grotesk',sans-serif}.rex button:hover,.rkw button:hover{border-color:#d4ff1a}" +
    ".rex.one{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-bottom:12px;padding:3px 0;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 36px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 36px),transparent)}.rex.one::-webkit-scrollbar{display:none}.rex.one>*{flex:none;white-space:nowrap}.rex.one button:last-child{margin-right:36px}.rex.one button{min-height:36px}#rrec{margin-top:-8px}#rrec[hidden]{display:none}.rex .rcl{background:none;color:#a3a39a;text-decoration:underline;text-underline-offset:3px;border-color:transparent}" +
    ".rsh{display:inline-flex;gap:8px;margin-left:auto}.nwr .rsh button,.rkw .rsh button{cursor:pointer;min-height:36px;padding:5px 13px;background:none;color:#f4f4ee;border:1px solid #4a4a45;border-radius:99px;font:700 13px 'Space Grotesk',sans-serif}.rsh button:hover,.rsh button:focus-visible{border-color:#d4ff1a!important;color:#d4ff1a!important}.rmiss{margin-bottom:14px}.rmiss b{display:block;color:#f4f4ee;font-size:18px}.rmiss .rex{margin:12px 0 0}.rmiss .rex button{min-height:40px;font-size:14px;padding:5px 14px}" +
    ".rcard{background:#141413;border:1px solid #252523;border-radius:20px;padding:18px 20px;margin-bottom:10px}.rcard[data-open]{border-color:#d4ff1a}.rcard h3{margin:8px 0 6px;font:700 19px 'Space Grotesk',sans-serif}.rcard p{margin:0;line-height:1.6;color:#e6e6df}.rcard h3.rt{margin:12px 0 10px;font-size:22px;line-height:1.25}.rcard small{display:block;font:700 13px 'Space Grotesk',sans-serif;color:#d4ff1a;margin-bottom:3px}.rstm{margin:0 0 14px;color:#d2d2ca;line-height:1.5;max-width:760px}.reasy{max-width:760px}.reasy p{font-size:18px;line-height:1.5;color:#fff}" +
    ".rcost{margin:16px 0 0;max-width:760px}.rcost div{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:center;padding:9px 0;border-top:1px solid #2a2a27}.rcost span{flex:1 1 240px;line-height:1.4}.rcost b{font:700 13px 'Space Grotesk',sans-serif;border-radius:99px;padding:4px 11px;color:#000;background:#ffc247}.rcost .oN{background:#d4ff1a}.rcost .oW,.rcost .oX{background:#d2d2ca}.rcost .oM,.rcost .oR,.rcost .oQ,.rcost .oD{background:#ff7a70}.rcost i{flex-basis:100%;font-style:normal;font-size:13.5px;color:#a3a39a}.rmore{margin-top:12px}.rmore summary{cursor:pointer;color:#a3a39a;font-size:14px;font-weight:700;padding:8px 0}.rmore summary:hover{color:#d4ff1a}.rmore p{max-width:760px}.rfix{margin:0 0 12px;color:#a3a39a}.rfix b{color:#f4f4ee}.nw-fact summary i{background:#f4f4ee}" +
    ".rtop{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:.06em}.rid{background:#d4ff1a;color:#000;border-radius:8px;padding:3px 9px;text-decoration:none;font-size:13px}.rsec{border:1px solid #3a3a36;border-radius:99px;padding:3px 9px;color:#a3a39a}.rpg{color:#a3a39a}.rtop a.rpg{padding:10px 0;margin:-10px 0;text-decoration:underline;text-underline-offset:3px}.rtop a.rpg:hover,.rtop a.rpg:focus-visible{color:#d4ff1a}" +
    ".rkw{display:flex;flex-wrap:wrap;gap:5px;margin-top:10px}.rkw button{font-size:11.5px;padding:3px 9px;color:#a3a39a}" +
    ".rcard mark{background:rgba(212,255,26,.22);color:inherit;border-radius:3px;padding:0 2px}" +
    ".nw{background:#141413;border:1px solid #2f2f2b;border-radius:20px;margin:0 0 10px;padding:0 20px}.nw[open]{padding-bottom:18px}.nw summary{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:15px 0;cursor:pointer;list-style:none}.nw summary::-webkit-details-marker{display:none}.nw summary b{font:700 19px/1.3 'Space Grotesk',sans-serif}.nw summary i{flex:none;font:700 13px 'Space Grotesk',sans-serif;border-radius:99px;padding:5px 12px;color:#000;background:#ffc247}.nw-ok summary i{background:#d4ff1a}.nw-foul summary i{background:#ff7a70}.nw p{margin:0;line-height:1.55;color:#e6e6df;max-width:760px}.nw .nwa{font-size:18px;color:#f4f4ee}.nw h4{margin:16px 0 5px;font:700 15px 'Space Grotesk',sans-serif;color:#d4ff1a}.nw ol{margin:0;padding-left:22px;max-width:760px}.nw li{margin:0 0 6px;line-height:1.5}.nw li::marker{color:#d4ff1a;font-weight:700}.nwr{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:16px;font-size:13px;font-weight:700}.nwr span,.nwr .rpg{color:#a3a39a}.nwm{margin:16px 0 8px;color:#a3a39a;font-size:14px}" +
    ".nwg{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(330px,100%),1fr));gap:10px;align-items:start}.nwg details{background:#141413;border:1px solid #2f2f2b;border-radius:20px;padding:0 16px}.nwg details[open]{padding-bottom:10px}.nwg summary{display:flex;justify-content:space-between;align-items:center;cursor:pointer;list-style:none;padding:15px 0;font:700 18px 'Space Grotesk',sans-serif}.nwg summary::-webkit-details-marker{display:none}.nwg summary i{font-style:normal;color:#d4ff1a}.nwg button{display:block;width:100%;text-align:left;cursor:pointer;background:none;color:#e6e6df;border:0;border-top:1px solid #2a2a27;padding:12px 0;min-height:44px;font:500 16px/1.35 'Space Grotesk',sans-serif}.nwg button:hover{color:#d4ff1a}.nw summary:focus-visible,.nwg summary:focus-visible,.nwg button:focus-visible{outline:2px solid #d4ff1a;outline-offset:2px}" +
    ".rterms{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(320px,100%),1fr));gap:8px;margin:4px 0 16px}.rterms div{background:#10100f;border:1px dashed #2a2a27;border-radius:12px;padding:10px 12px;font-size:14px;line-height:1.5}.rterms b{color:#d4ff1a;margin-right:4px}" +
    ".rfind{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;background:#141413;border:1px solid #d4ff1a;border-radius:22px;padding:18px 22px;margin:0 0 18px;text-decoration:none;color:#f4f4ee}.rfind b{font:400 28px/1 Anton,Impact,sans-serif;text-transform:uppercase}.rfind span{color:#a3a39a;font-size:14px}.rfind i{font-style:normal;color:#d4ff1a;font-weight:700;text-transform:uppercase;font-size:13px}";
  document.head.appendChild(css);
  window.GF_FINDER = render;
})();
