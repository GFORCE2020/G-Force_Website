/* The How To hub: loads the guides, shows pages, remembers bookmarks and progress. */
(function () {
  "use strict";
  const CATS = window.HOWTO_CATS, { esc, md, inline } = HT;
  const main = document.getElementById("main");
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const catName = id => (CATS.find(c => c[0] === id) || [])[1] || id;

  /* ---------- saved in this browser only ---------- */
  const KEY = "gf-howto";
  let mem = { saved: [], recent: [], prog: {}, checks: {} };
  try { mem = Object.assign(mem, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} };
  let toastT;
  function toast(t) { const e = $("#toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove("on"), 1800); }

  /* ---------- load the guide files ---------- */
  const G = {}, byCat = {}; let terms = [], failed = 0;
  const load = f => fetch("content/" + f + ".md").then(r => { if (!r.ok) throw r.status; return r.text(); });
  const files = {};
  CATS.forEach(c => {
    files[c[0]] = load(c[0]).then(t => { byCat[c[0]] = HT.parse(t, c[0]); byCat[c[0]].forEach(a => { G[a.id] = a; HS.addGuide(a, c[1]); }); })
      .catch(() => { failed++; byCat[c[0]] = []; });
  });
  files.glossary = load("glossary").then(t => {
    terms = t.replace(/\r/g, "").split("\n").filter(l => l.includes(" :: ")).map(l => { const p = l.split(" :: "); return { t: p[0].trim(), d: p[1].trim() }; }).sort((a, b) => a.t.localeCompare(b.t));
    terms.forEach(x => HS.add({ type: "Word", title: x.t, sub: x.d, href: "#glossary/" + HT.slug(x.t), f: [HS.field(x.t, 8), HS.field(x.d, .8)] }));
  }).catch(() => { failed++; });
  HTools.list.forEach(t => HS.add({ type: "Tool", title: t.title, sub: t.sum, href: "#t/" + t.id, f: [HS.field(t.title, 9), HS.field(t.tags, 6), HS.field(t.sum, 2)] }));
  const all = Promise.all(Object.values(files));
  const order = () => CATS.flatMap(c => byCat[c[0]] || []);

  /* ---------- small pieces ---------- */
  const lv = l => `<span class="lv ${l.toLowerCase()}">${l}</span>`;
  const isFix = a => a.cat === "fixes";
  const badge = a => isFix(a) ? `<span class="lv fix">${esc(a.area || "Fix")}</span>` : lv(a.level);
  function item(a) {
    const p = mem.prog[a.id] || 0;
    return `<li><a class="it" href="#a/${a.id}"><span class="t">${esc(a.title)}</span><span class="s">${esc(a.sum || "")}</span><span class="m">${badge(a)}<span>${a.min} min</span>${p > 94 ? `<span class="done">Read</span>` : p > 4 ? `<span>${p}% read</span>` : ""}</span></a></li>`;
  }
  const rows = a => `<ul class="items">${a.map(item).join("")}</ul>`;
  const IMG = window.HOWTO_IMG, PIC = window.HOWTO_PIC, CATPIC = window.HOWTO_CATPIC, CARD = window.HOWTO_CARD || {};
  const thumb = n => IMG[n] || /^card-/.test(n) ? `<img src="img/t/${n}.jpg" alt="" loading="lazy" width="480" height="300">` : "";
  function card(a) {
    const p = mem.prog[a.id] || 0, m = `<span class="m">${badge(a)}<span>${a.min} min</span>${p > 94 ? `<span class="done">Read</span>` : p > 4 ? `<span>${p}% read</span>` : ""}</span>`;
    return `<li><a class="card${isFix(a) ? " fx" : ""}" href="#a/${a.id}">${isFix(a) ? "" : thumb(CARD[a.id] || PIC[a.id] || CATPIC[a.cat])}<span class="b"><b>${esc(a.title)}</b><span class="s">${esc(a.sum || "")}</span>${m}</span></a></li>`;
  }
  const list = a => `<ul class="grid">${a.map(card).join("")}</ul>`;
  const pick = ids => ids.map(i => G[i]).filter(Boolean);
  function searchBox(big) {
    return `<div class="sbox${big ? " big" : ""}"><label class="vh" for="q">Search the guides</label>
      <input id="q" type="search" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="qs" aria-autocomplete="list"
      placeholder="What do you want to learn?"><ul id="qs" role="listbox" aria-label="Suggestions" hidden></ul></div>`;
  }
  const resRow = (r, i) => `<li role="option" id="o${i}"><a href="${r.href}" tabindex="-1"><b>${esc(r.title)}</b><span>${esc(r.sub)}</span><i>${r.type}</i></a></li>`;
  function wireSearch() {
    const q = $("#q"), ul = $("#qs"); if (!q) return; let cur = -1;
    const close = () => { ul.hidden = true; q.setAttribute("aria-expanded", "false"); q.removeAttribute("aria-activedescendant"); cur = -1; };
    const mark = () => $$("li", ul).forEach((l, i) => { l.setAttribute("aria-selected", i === cur); if (i === cur) { q.setAttribute("aria-activedescendant", l.id); l.scrollIntoView({ block: "nearest" }); } });
    function run() {
      const v = q.value.trim(); if (!v) return close();
      const res = HS.query(v, 8); cur = -1;
      ul.innerHTML = res.length ? res.map(resRow).join("") + `<li role="option" id="o${res.length}"><a href="#s/${encodeURIComponent(v)}" tabindex="-1"><b>See all results</b></a></li>` : `<li class="none">Nothing found. Try one simple word, like “servo”.</li>`;
      ul.hidden = false; q.setAttribute("aria-expanded", "true");
    }
    q.addEventListener("input", run); q.addEventListener("focus", () => q.value && run());
    q.addEventListener("keydown", e => {
      const n = $$("li a", ul).length;
      if (e.key === "ArrowDown" && n) { e.preventDefault(); cur = (cur + 1) % n; mark(); }
      else if (e.key === "ArrowUp" && n) { e.preventDefault(); cur = (cur - 1 + n) % n; mark(); }
      else if (e.key === "Escape") close();
      else if (e.key === "Enter" && q.value.trim()) { const a = $$("li a", ul)[cur]; location.hash = a ? a.getAttribute("href") : "#s/" + encodeURIComponent(q.value.trim()); close(); }
    });
    q.addEventListener("blur", () => setTimeout(close, 180));
  }
  function show(html, title) {
    HTools.stop(); main.innerHTML = html; document.title = title ? title + " · How To · G-FORCE #19013" : "How To: free FTC guides and coding courses · G-FORCE #19013";
    $$(".tool-slot", main).forEach(s => HTools.mount(s, s.dataset.tool));
  }
  const crumbs = a => `<nav class="crumbs" aria-label="You are here"><a href="#/">How to</a>${a.map(x => x[1] ? `<a href="${x[1]}">${esc(x[0])}</a>` : `<span aria-current="page">${esc(x[0])}</span>`).join("")}</nav>`;
  const TPIC = window.HOWTO_TOOLPIC;
  const toolList = () => `<ul class="grid small">${HTools.list.map(t => `<li><a class="card" href="#t/${t.id}">${thumb(TPIC[t.id])}<span class="b"><b>${t.title}</b><span class="s">${t.sum}</span></span></a></li>`).join("")}</ul>`;

  /* ---------- our robot: tap a part ---------- */
  const PARTS = window.HOWTO_TOUR;
  const tour = () => `<div class="tour"><div class="pic"><img src="img/our-robot.jpg" width="710" height="710" alt="Our robot on the workbench. Pick a part to learn how it works.">
      ${PARTS.map((p, i) => `<button type="button" class="dot" style="left:${p.x}%;top:${p.y}%" data-i="${i}" aria-pressed="false" aria-label="${p.name}"></button>`).join("")}</div>
      <div class="tip" role="status"></div></div>`;
  function wireTour() {
    const t = $(".tour"), tip = $(".tip", t);
    const pick1 = i => { const p = PARTS[i]; $$(".dot", t).forEach((d, n) => d.setAttribute("aria-pressed", n === i)); tip.innerHTML = `<div><b>${p.name}</b><span>${p.text}</span></div><a href="#a/${p.go}">Learn it</a>`; };
    t.onclick = e => { const d = e.target.closest(".dot"); if (d) pick1(+d.dataset.i); };
    tip.innerHTML = `<div><b>This is our robot</b><span>Tap a dot to see what the part does.</span></div>`;
  }

  /* ---------- pages ---------- */
  function home() {
    const ask = ["How do I reverse a motor?", "Why is my encoder not working?", "Which port does a servo use?", "Field centric drive", "How do I detect POLLEN?"];
    const rec = pick(mem.recent).slice(0, 5), sav = pick(mem.saved).slice(0, 5), fx = byCat.fixes || [];
    show(`<header class="hero"><div><h1>How to <em>The FTC knowledge hub</em></h1>
      <p>Everything you need to understand, build, program, test, and compete in FIRST Tech Challenge.</p>${searchBox(true)}
      <div class="ask">${ask.map(x => `<a href="#s/${encodeURIComponent(x)}">${x}</a>`).join("")}</div></div>${tour()}</header>
      ${rec.length || sav.length ? `<section class="two">${rec.length ? `<div><h2>Keep reading</h2>${rows(rec)}</div>` : ""}${sav.length ? `<div><h2>Saved</h2>${rows(sav)}</div>` : ""}</section>` : ""}
      <section><a class="big-guide" href="#a/pollen-overview"><h2>Build an FTC POLLEN detection system</h2><p>From zero to robot: camera, dataset, model, coordinates and intake, in 20 checked stages.</p>
        <ol aria-hidden="true">${["Camera", "Detect", "Filter", "Locate", "Align", "Collect"].map(x => `<li>${x}</li>`).join("")}</ol></a></section>
      <section><h2>Start at your level</h2><div class="lvls">
        <a href="#s/level:beginner"><b>Beginner</b><span>New to FTC or to code</span></a><a href="#s/level:intermediate"><b>Intermediate</b><span>You have a robot that drives</span></a><a href="#s/level:advanced"><b>Advanced</b><span>Paths, vision and tuning</span></a></div></section>
      ${HCOURSE.home(APP)}
      <section><h2>Browse by category</h2><ol class="grid cats">${CATS.map(c => `<li><a class="card" href="#c/${c[0]}">${thumb(CATPIC[c[0]])}<span class="b"><b>${c[1]}</b><span class="s">${c[2]}</span><span class="m">${(byCat[c[0]] || []).length} ${c[0] === "fixes" ? "fixes" : "guides"}</span></span></a></li>`).join("")}
        <li><a class="card" href="#glossary">${thumb(CATPIC.glossary)}<span class="b"><b>FTC Glossary</b><span class="s">Every word we use, in plain language</span><span class="m">${terms.length} words</span></span></a></li></ol></section>
      <section><h2>Featured guides</h2>${list(pick(HOWTO_FEATURED))}</section>
      <section><h2>Popular tutorials</h2>${list(pick(HOWTO_POPULAR))}</section>
      <section><h2>Something is broken</h2><p class="lead">${fx.length} problems, each with the cause, the check and the fix.</p>
        <div class="ask">${fx.slice(0, 12).map(a => `<a href="#a/${a.id}">${esc(a.title)}</a>`).join("")}<a class="go" href="#fixes">See every fix</a></div></section>
      <section><h2>Try it here</h2><p class="lead">Working tools. Move things and see what happens.</p>${toolList()}</section>
      <section><h2>Our other tools</h2><div class="ask"><a href="../rules/">Rule Finder</a><a href="../scorer.html">Scorer</a><a href="../scouter/">Scouting app</a><a href="../simulator/">Simulator</a><a href="../blog/">Blog</a></div></section>
      <p class="end">${order().length} guides and fixes. Built and maintained by FTC Team G-Force #19013.</p>`);
    wireSearch(); wireTour();
  }
  function category(id) {
    const c = CATS.find(x => x[0] === id); if (!c) return missing();
    const a = byCat[id] || [], l = [...new Set(a.map(x => x.level))];
    show(`${crumbs([[c[1]]])}<header class="ph cover">${HT.photo(CATPIC[id], "", 2)}<div><h1>${c[1]}</h1><p>${c[2]}.</p></div></header>${l.length > 1 ? `<div class="fl" role="group" aria-label="Filter by level"><button aria-pressed="true" data-l="">All</button>${["Beginner", "Intermediate", "Advanced"].filter(x => l.includes(x)).map(x => `<button aria-pressed="false" data-l="${x}">${x}</button>`).join("")}</div>` : ""}<div id="lst">${list(a)}</div>`, c[1]);
    $$(".fl button").forEach(b => b.onclick = () => { $$(".fl button").forEach(x => x.setAttribute("aria-pressed", x === b)); $("#lst").innerHTML = list(a.filter(x => !b.dataset.l || x.level === b.dataset.l)); });
  }

  function article(id, sec) {
    const a = G[id]; if (!a) return missing();
    const r = md(a.body, { id }), sibs = byCat[a.cat], i = sibs.indexOf(a), rel = pick(a.related);
    const toc = r.heads.filter(h => h.n === 2 || (h.n === 3 && r.heads.length < 16));
    const tocL = toc.map(h => `<li class="n${h.n}"><a href="#a/${id}/${h.id}">${esc(h.text)}</a></li>`).join("");
    const on = mem.saved.includes(id);
    show(`<div class="bar" aria-hidden="true"><i></i></div>${crumbs([[catName(a.cat), a.cat === "fixes" ? "#fixes" : "#c/" + a.cat], [a.title]])}
      <div class="art"><article><header class="ph"><h1>${esc(a.title)}</h1><p>${esc(a.sum || "")}</p>
      <div class="meta">${badge(a)}<span>${a.min} min read</span>${a.ver ? `<span>${esc(a.ver)}</span>` : ""}<button type="button" id="save" aria-pressed="${on}">${on ? "Saved" : "Save"}</button></div></header>
      ${toc.length > 2 ? `<details class="tocm"><summary>On this page</summary><ol>${tocL}</ol></details>` : ""}
      ${PIC[id] && !r.html.includes(`/${PIC[id]}.jpg`) && !isFix(a) ? `<div class="lead-pic">${HT.photo(PIC[id], "", 2)}</div>` : ""}<div class="body">${r.html}</div>
      ${a.src.length ? `<section><h2>Official docs and sources</h2><ul>${a.src.map(s => `<li><a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a></li>`).join("")}</ul></section>` : ""}
      ${a.tags.length ? `<p class="tags">${a.tags.map(t => `<a href="#s/${encodeURIComponent(t)}">${esc(t)}</a>`).join("")}</p>` : ""}
      ${rel.length ? `<section><h2>Related guides</h2><ul class="grid small">${rel.map(card).join("")}</ul></section>` : ""}
      <nav class="pn" aria-label="More in ${esc(catName(a.cat))}">${i > 0 ? `<a href="#a/${sibs[i - 1].id}"><span>Previous</span><b>${esc(sibs[i - 1].title)}</b></a>` : "<span></span>"}${sibs[i + 1] ? `<a class="nx" href="#a/${sibs[i + 1].id}"><span>Next</span><b>${esc(sibs[i + 1].title)}</b></a>` : ""}</nav></article>
      ${toc.length > 2 ? `<aside class="toc" aria-label="On this page"><b>On this page</b><ol>${tocL}</ol></aside>` : ""}</div>`, a.title);
    mem.recent = [id].concat(mem.recent.filter(x => x !== id)).slice(0, 12); keep();
    $("#save").onclick = e => {
      const y = !mem.saved.includes(id); mem.saved = y ? [id].concat(mem.saved) : mem.saved.filter(x => x !== id); keep();
      e.target.textContent = y ? "Saved" : "Save"; e.target.setAttribute("aria-pressed", y); toast(y ? "Saved in this browser" : "Removed from Saved");
    };
    $$("[data-check]").forEach(c => { c.checked = !!mem.checks[c.dataset.check]; c.onchange = () => { if (c.checked) mem.checks[c.dataset.check] = 1; else delete mem.checks[c.dataset.check]; keep(); }; });
    jump(sec); onScroll();
  }
  function jump(sec) { const h = sec && document.getElementById("h-" + sec); if (h) h.scrollIntoView(); else window.scrollTo({ top: 0, behavior: "instant" }); }
  let scT = 0;
  function onScroll() {
    const b = $(".body"), id = (location.hash.match(/^#a\/([\w-]+)/) || [])[1]; if (!b || !G[id]) return;
    const r = b.getBoundingClientRect(), p = Math.max(0, Math.min(100, Math.round((innerHeight - r.top) / r.height * 100)));
    $(".bar i").style.transform = `scaleX(${p / 100})`;
    if (p > (mem.prog[id] || 0)) { mem.prog[id] = p; clearTimeout(scT); scT = setTimeout(keep, 300); }
    let cur = ""; $$(".body h2[id], .body h3[id]").forEach(h => { if (h.getBoundingClientRect().top < 140) cur = h.id.slice(2); });
    $$(".toc a").forEach(x => x.classList.toggle("on", !!cur && x.getAttribute("href").endsWith("/" + cur)));
  }
  addEventListener("scroll", () => requestAnimationFrame(onScroll), { passive: true });

  function results(q) {
    const m = q.match(/^level:(\w+)$/i);
    if (m) {
      const L = m[1][0].toUpperCase() + m[1].slice(1).toLowerCase(), by = CATS.map(c => [c, (byCat[c[0]] || []).filter(a => a.level === L && !isFix(a))]).filter(x => x[1].length);
      show(`${crumbs([[L + " guides"]])}<header class="ph"><h1>${esc(L)}</h1><p>${by.reduce((s, x) => s + x[1].length, 0)} guides at this level.</p></header>${by.map(x => `<section><h2>${x[0][1]}</h2>${list(x[1])}</section>`).join("")}`, L); return;
    }
    const r = HS.query(q, 60), types = ["Guide", "Section", "Fix", "Tool", "Word"].filter(t => r.some(x => x.type === t));
    const sel = `<select id="lvf" aria-label="Level"><option value="">Any level</option><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select>
      <select id="ctf" aria-label="Category"><option value="">Any category</option>${CATS.filter(c => r.some(x => x.a && x.a.cat === c[0])).map(c => `<option value="${c[0]}">${c[1]}</option>`).join("")}</select>`;
    show(`${crumbs([["Search"]])}<header class="ph"><h1>Search</h1></header>${searchBox()}<div class="fl" role="group" aria-label="Filter results"><button aria-pressed="true" data-t="">All</button>${types.map(t => `<button aria-pressed="false" data-t="${t}">${t === "Fix" ? "Fixes" : t + "s"}</button>`).join("")}${sel}</div><p class="cnt" role="status"></p><div id="rl"></div>`, "Search");
    $("#q").value = q; wireSearch(); let ty = "";
    const draw = () => {
      const l = $("#lvf").value, c = $("#ctf").value, f = r.filter(x => (!ty || x.type === ty) && (!l || (x.a && x.a.level === l && !isFix(x.a))) && (!c || (x.a && x.a.cat === c)));
      $(".cnt").textContent = f.length ? `${f.length} result${f.length > 1 ? "s" : ""} for “${q}”` : `Nothing found for “${q}”. Try one simple word, or pick a category on the How to page.`;
      $("#rl").innerHTML = `<ul class="res">${f.map(x => `<li><a href="${x.href}"><b>${esc(x.title)}</b><span>${esc(x.sub)}</span><i>${x.type}</i></a></li>`).join("")}</ul>`;
    };
    $$(".fl button").forEach(b => b.onclick = () => { ty = b.dataset.t; $$(".fl button").forEach(x => x.setAttribute("aria-pressed", x === b)); draw(); });
    $("#lvf").onchange = $("#ctf").onchange = draw; draw();
  }
  function tools() { show(`${crumbs([["Tools"]])}<header class="ph"><h1>Tools</h1><p>They all run in your browser. Simulators show the idea. Your real robot will behave a little differently.</p></header>${toolList()}`, "Tools"); }
  function tool(id) {
    const t = HTools.list.find(x => x.id === id); if (!t) return missing();
    const used = order().filter(a => a.body.includes("{{tool:" + id + "}}"));
    show(`${crumbs([["Tools", "#tools"], [t.title]])}<header class="ph"><h1>${t.title}</h1><p>${t.sum}</p></header><div class="tool-slot" data-tool="${id}"></div>${used.length ? `<section><h2>Guides that use it</h2>${list(used)}</section>` : ""}`, t.title);
  }
  function fixes() {
    const a = byCat.fixes || [], areas = [...new Set(a.map(x => x.area))];
    show(`${crumbs([["Troubleshooting"]])}<header class="ph"><h1>Fix a problem</h1><p>Type what you see, or pick an area.</p></header>
      <div class="sbox"><label class="vh" for="fq">Describe the problem</label><input id="fq" type="search" placeholder="Try: motor will not move, black screen, low FPS"></div><p class="cnt" role="status"></p><div id="fl"></div>`, "Fix a problem");
    const draw = () => {
      const v = $("#fq").value.trim();
      if (!v) { $(".cnt").textContent = ""; $("#fl").innerHTML = areas.map(x => `<section><h2>${esc(x)}</h2>${list(a.filter(y => y.area === x))}</section>`).join(""); return; }
      const ids = [...new Set(HS.query(v, 200).filter(x => x.type === "Fix").map(x => x.a))];
      $(".cnt").textContent = ids.length ? ids.length + " found" : "No match. Try fewer words."; $("#fl").innerHTML = list(ids);
    };
    $("#fq").oninput = draw; draw();
  }
  function glossary(sec) {
    show(`${crumbs([["Glossary"]])}<header class="ph"><h1>Glossary</h1><p>${terms.length} words, in plain language.</p></header><div class="sbox"><label class="vh" for="gq">Search words</label><input id="gq" type="search" placeholder="Search a word"></div><p class="cnt" role="status"></p><dl class="gl"></dl>`, "Glossary");
    const draw = () => {
      const v = $("#gq").value.trim().toLowerCase(), has = x => x.t.toLowerCase().includes(v);
      const f = terms.filter(x => !v || has(x) || x.d.toLowerCase().includes(v)).sort((a, b) => v ? has(b) - has(a) : 0);
      $(".cnt").textContent = v ? (f.length ? f.length + " found" : "No word matches.") : "";
      $(".gl").innerHTML = f.map(x => `<div id="h-${HT.slug(x.t)}"><dt>${esc(x.t)}</dt><dd>${inline(x.d)}</dd></div>`).join("");
    };
    $("#gq").oninput = draw; draw(); jump(sec); const e = sec && document.getElementById("h-" + sec); if (e) e.classList.add("hit");
  }
  function code(file) {
    const a = order().filter(x => x.code.length);
    show(`${crumbs([["Code"]])}<header class="ph"><h1>Code</h1><p>Every full program in the guides, ready to copy. Change the configuration names to match your robot.</p></header>${a.map(x => `<details class="cd"><summary><b>${x.code.map(c => esc(c[0])).join(", ")}</b><span>${esc(x.title)}</span></summary><div data-id="${x.id}"></div></details>`).join("")}`, "Code");
    $$(".cd").forEach(d => d.ontoggle = () => {
      const b = $("div", d); if (!d.open || b.innerHTML) return;
      const g = G[b.dataset.id], want = g.code.map(c => c[0]), t = document.createElement("div"); t.innerHTML = md(g.body).html;
      $$("figure.code", t).forEach(f => { if (want.includes($("figcaption b", f).textContent)) b.append(f); });
      b.insertAdjacentHTML("beforeend", `<p><a href="#a/${g.id}">Read the guide</a></p>`);
    });
    const at = file ? a.findIndex(x => x.code.some(c => c[0] === file)) : -1, d = $$(".cd")[at];
    if (d) { d.open = true; setTimeout(() => d.scrollIntoView({ block: "start" }), 60); }
  }
  function saved() {
    const s = pick(mem.saved), r = pick(mem.recent);
    show(`${crumbs([["Saved"]])}<header class="ph"><h1>Saved</h1><p>Kept in this browser only. No account needed.</p></header><section><h2>Bookmarks</h2>${s.length ? list(s) : "<p>Nothing saved yet. Open a guide and press Save.</p>"}</section><section><h2>Recently viewed</h2>${r.length ? list(r) : "<p>Guides you open will show here.</p>"}</section>${r.length ? `<p><button type="button" class="btn" id="clr">Clear history and progress</button></p>` : ""}`, "Saved");
    const c = $("#clr"); if (c) c.onclick = () => { mem.recent = []; mem.prog = {}; mem.checks = {}; keep(); saved(); toast("Cleared. Bookmarks are kept."); };
  }
  function missing() { show(`<header class="ph"><h1>Not found</h1><p>That guide is not here. It may have a new name.</p></header>${searchBox()}<p><a class="btn" href="#/">Back to How to</a></p>`, "Not found"); wireSearch(); }

  /* Courses and the season page live in courses.js. */
  const APP = { show, crumbs, toast, list, rows, pick, mem, keep, byCat, G, terms: () => terms };

  let last = "";
  function route() {
    const raw = location.hash.slice(1), p = raw.split("/"), k = p[0];
    if (k === "main") return;
    const same = k === "a" && last.split("/").slice(0, 2).join("/") === p.slice(0, 2).join("/");
    last = raw;
    if (same) return jump(p[2]);
    if (k === "a") article(p[1], p[2]);
    else if (k === "c") p[1] === "fixes" ? fixes() : category(p[1]);
    else if (k === "t") tool(p[1]);
    else if (HCOURSE.has(k)) HCOURSE.open(APP, p);
    else if (window.HSRC && HSRC.has(k)) HSRC.open(APP, p);
    else if (k === "s") { let q = p.slice(1).join("/"); try { q = decodeURIComponent(q); } catch (e) {} results(q); }
    else ({ tools, fixes, code: () => code(p[1]), saved, glossary: () => glossary(p[1]) }[k] || home)();
    if (k !== "a" && !((k === "glossary" || k === "code") && p[1])) window.scrollTo({ top: 0, behavior: "instant" });
    $$("nav .links a").forEach(a => a.getAttribute("href") === "#" + raw || a.getAttribute("href") === "#" + k ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  }
  addEventListener("hashchange", route);
  document.addEventListener("click", e => {
    const b = e.target.closest(".copy"); if (!b) return;
    const t = b.closest("figure").querySelector("pre").textContent;
    const ok = () => { b.textContent = "Copied"; toast("Code copied"); setTimeout(() => b.textContent = "Copy", 1500); };
    const old = () => { const x = document.createElement("textarea"); x.value = t; document.body.append(x); x.select(); let y = false; try { y = document.execCommand("copy"); } catch (_) {} x.remove(); y ? ok() : toast("Copy did not work. Select the code and copy it."); };
    navigator.clipboard ? navigator.clipboard.writeText(t).then(ok, old) : old();
  });
  /* ---------- bigger photo ---------- */
  document.addEventListener("click", e => {
    const b = e.target.closest(".zoom"); if (!b) return;
    const f = b.closest("figure"), d = document.createElement("dialog"), i = $("img", b); d.className = "big";
    d.innerHTML = `<img src="${i.dataset.full}" alt="${esc(i.alt)}"><p>${$("figcaption", f).innerHTML}</p><button type="button" class="btn">Close</button>`;
    document.body.append(d); d.onclick = x => { if (x.target === d || x.target.closest("button")) d.close(); }; d.onclose = () => d.remove(); d.showModal();
  });
  $("#openSearch").onclick = () => { if ($("#q")) { $("#q").focus(); $("#q").scrollIntoView({ block: "center" }); } else { location.hash = "#/"; setTimeout(() => $("#q") && $("#q").focus(), 60); } };
  addEventListener("keydown", e => { if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); $("#openSearch").click(); } });
  all.then(() => {
    if (failed > CATS.length / 2) {
      main.innerHTML = location.protocol === "file:" ? `<header class="ph"><h1>One more step</h1><p>Browsers block guides opened straight from a folder. Open a terminal in the website folder, run <code>python -m http.server 8000</code>, then go to <a href="http://localhost:8000/howto/">localhost:8000/howto</a>.</p></header>` : `<header class="ph"><h1>No connection</h1><p>The guides did not load. Check your internet and reload the page.</p></header>`;
      return;
    }
    route(); if (failed) toast("Some guides did not load. Reload to try again.");
  });
  window.HAPP = { G, byCat, toast, terms: () => terms };
})();
