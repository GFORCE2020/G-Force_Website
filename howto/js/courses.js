/* Courses (learning paths) and the season page. Content: content/courses.js and ../blog/posts.js */
(function () {
  "use strict";
  const C = window.HOWTO_COURSES, { esc } = HT, main = document.getElementById("main"), $ = s => main.querySelector(s);
  const READ = 90;
  const lessons = (A, c) => c.chapters.flatMap(x => x[1]).filter((id, i, a) => A.G[id] && a.indexOf(id) === i);
  const count = (A, c) => { const l = lessons(A, c), d = l.filter(id => (A.mem.prog[id] || 0) >= READ).length; return { l, d, next: l.find(id => (A.mem.prog[id] || 0) < READ) }; };
  const thumb = n => `<img src="img/t/${n}.jpg" alt="" loading="lazy" width="480" height="300">`;
  const card = (A, c) => { const n = count(A, c); return `<li><a class="card" href="#course/${c.id}">${thumb(c.pic)}<span class="b"><b>${c.name}</b><span class="s">${c.sum}</span><span class="m"><span class="lv ${c.level.toLowerCase()}">${c.level}</span><span>${n.l.length} lessons</span>${n.d ? `<span class="done">${n.d} done</span>` : ""}</span></span></a></li>`; };
  const grid = A => `<ul class="grid cats">${C.map(c => card(A, c)).join("")}</ul>`;

  const home = A => `${HROOKIE.card()}<section><h2>Courses</h2><p class="lead">Lessons in the right order, with a practice task after each chapter. <a href="#learn">See all courses</a></p>${grid(A)}</section>`;

  function learn(A) {
    const going = C.map(c => [c, count(A, c)]).filter(x => x[1].d && x[1].next);
    A.show(`${A.crumbs([["Courses"]])}<header class="ph"><h1>Courses</h1><p>Pick one and go from top to bottom. Your place is kept in this browser.</p></header>${HROOKIE.card()}
      ${going.length ? `<section style="margin-top:0"><h2>Go on</h2><ul class="items">${going.map(([c, n]) => `<li><a class="it" href="#a/${n.next}"><span class="t">${esc(A.G[n.next].title)}</span><span class="s">${c.name}, ${n.d} of ${n.l.length} done</span></a></li>`).join("")}</ul></section>` : ""}
      <section${going.length ? "" : ` style="margin-top:0"`}>${going.length ? "<h2>All courses</h2>" : ""}${grid(A)}</section>`, "Courses");
  }
  function course(A, id) {
    const c = C.find(x => x.id === id); if (!c) return learn(A);
    const n = count(A, c), num = {}; n.l.forEach((x, i) => { num[x] = i + 1; });
    const row = g => { const a = A.G[g], p = A.mem.prog[g] || 0; return a ? `<li><a class="it" href="#a/${g}"><span class="t">${a.cat === "fixes" ? "" : num[g] + ". "}${esc(a.title)}</span><span class="s">${esc(a.sum || "")}</span><span class="m"><span>${a.min} min</span>${p >= READ ? `<span class="done">Done</span>` : p > 4 ? `<span>${p}% read</span>` : ""}</span></a></li>` : ""; };
    A.show(`${A.crumbs([["Courses", "#learn"], [c.name]])}<header class="ph cover">${HT.photo(c.pic, "", 2)}<div><h1>${c.name}</h1><p>${c.sum}. ${n.l.length} lessons, ${n.d} done.</p>${n.next ? `<p><a class="btn solid" href="#a/${n.next}">${n.d ? "Go on" : "Start"}</a></p>` : "<p>You read every lesson. Now do the project.</p>"}</div></header>
      ${c.chapters.map((x, i) => `<section><h2>${i + 1}. ${x[0]}</h2><ul class="items">${x[1].map(row).join("")}</ul><p class="lead" style="margin:16px 0 0;max-width:780px"><b style="color:var(--ink)">Practice:</b> ${x[2]}</p></section>`).join("")}
      <section><h2>Final project</h2><p style="font-size:20px;max-width:700px">${c.project}</p></section>`, c.name);
  }

  /* ---------- this season: the rule changes come from the same checked list as the blog ---------- */
  let news = null;
  const loadNews = () => news || (news = window.GF_BLOG ? Promise.resolve(window.GF_BLOG) : new Promise((ok, bad) => { const s = document.createElement("script"); s.src = "../blog/posts.js"; s.onload = () => window.GF_BLOG ? ok(window.GF_BLOG) : bad(); s.onerror = () => { news = null; bad(); }; document.head.append(s); }));
  const day = d => { const t = new Date(d + "T00:00:00"); return isNaN(t) ? esc(d) : t.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }); };
  const G = (A, t, ids) => `<section><h2>${t}</h2>${A.list(A.pick(ids))}</section>`;
  function season(A) {
    A.show(`${A.crumbs([["This season"]])}<header class="ph"><h1>BIOBUZZ</h1><p>The 2026-27 FIRST Tech Challenge game: what to do, what it is worth, and which rules changed.</p>
      <div class="ask"><a class="go" href="https://ftc-resources.firstinspires.org/ftc/game/manual" target="_blank" rel="noopener">Official manual</a><a href="https://ftc-qa.firstinspires.org/" target="_blank" rel="noopener">Official Q&amp;A</a><a href="../index.html#scorer">Our Scorer</a><a href="../simulator/seasons/biobuzz.html">Drive the field</a></div></header>
      <section style="margin-top:20px"><h2>A match, start to end</h2><div class="tw" tabindex="0"><table><thead><tr><th scope="col">Part</th><th scope="col">Time</th><th scope="col">What scores</th></tr></thead><tbody>
        <tr><td><b>AUTO</b></td><td>30 seconds, no drivers</td><td>LEAVE 3, PARK 5 in your own LOADING ZONE, HIVE TIP 20</td></tr><tr><td><b>TELEOP</b></td><td>2 minutes</td><td>HIVE TIP 20. At the end: 2 for each ball in an upward CELL, 2 for each ball in a FLOWER you own, 5 for the bottom NECTAR, 1 for each ball in your GARDEN</td></tr><tr><td><b>Last 60 seconds</b></td><td>Part of TELEOP</td><td>NECTAR may go into the FLOWERS now (G410). PARK 5 at the end, in your own LOADING ZONE</td></tr></tbody></table></div>
        <p class="lead" style="margin-top:14px">Checked against manual version TU15. <a href="#a/biobuzz-game">Read the full game guide</a></p></section>
      <section><h2>Play the game first</h2><p class="lead">The fastest way to understand BIOBUZZ is to play it. <a href="../index.html#game">See the game step by step in 3D</a>, then try it in our simulator on a computer.</p><ul class="items">${[["versus", "Quick match", "1 v 1 or 2 v 2 against robots that score, from Easy to Expert"], ["online", "Play online", "Send a 6-letter code to a friend. Empty places are filled by AI robots"], ["career", "Career", "Run a team for a season: money, parts, judging and events"], ["cup", "Tournament", "Knockout or round robin"], ["replay", "Replays", "Watch your match again in 3D and see where the time went"]].map(([m, t, d]) => `<li><a class="it" href="../simulator/${m === "career" || m === "cup" ? "index.html?pane=" : "seasons/biobuzz.html?mode="}${m}"><span class="t">${t}</span><span class="s">${d}</span></a></li>`).join("")}</ul>
        <p class="lead" style="margin-top:14px">A good drill: play Normal until you win, watch the replay, and count how long one cycle takes (collect, drive, launch). Then try to make it two seconds shorter.</p></section>
      <section><h2>Rule update tracker</h2><div class="sbox"><label class="vh" for="rq">Search rule changes</label><input id="rq" type="search" placeholder="Try G411, intake, battery"></div><p class="cnt" role="status"></p><div id="rt"><p class="loading" role="status">Loading…</p></div></section>
      ${G(A, "Plan your robot", ["strategy-plan", "intake", "launcher", "transfer"])}${G(A, "AUTO and vision", ["auto-reliable", "apriltag-biobuzz", "pollen-overview", "pedro-codes", "rr-codes"])}${G(A, "Be ready", ["read-manual", "inspection", "match-structure", "event-day", "alliance-selection"])}`, "BIOBUZZ");
    loadNews().then(b => {
      const box = $("#rt"); if (!box) return;
      const ch = [], seen = new Set();
      b.POSTS.forEach(p => { const d = b.DOCS.find(x => x.id === p.sourceDoc), src = (p.sources || [])[0]; p.body.filter(x => x[0] === "changes").forEach(x => x[1].forEach(r => { const k = r.rule + r.latest; if (!seen.has(k)) { seen.add(k); ch.push({ ...r, post: p, ver: d ? p.manualVersion + " manual, file date " + day(d.fileDate) : "", src: src && src[1] }); } })); });
      const draw = () => {
        const v = $("#rq").value.trim().toLowerCase(), f = ch.filter(r => !v || [r.rule, r.prev, r.latest, r.what, r.impact, r.action].join(" ").toLowerCase().includes(v));
        $(".cnt").textContent = v ? (f.length ? `${f.length} found` : "No change matches.") : `${ch.length} changes between manual V1 and TU15, newest first. Last compared by our team on ${day("2026-12-25")}.`;
        box.innerHTML = f.map(r => `<details class="cd"><summary><b>${esc(r.rule)}</b><span>${esc(r.what || r.latest)}</span></summary><div><dl class="gl"><div><dt>Before</dt><dd>${esc(r.prev || "")}</dd></div><div><dt>Now</dt><dd>${esc(r.latest || "")}</dd></div><div><dt>Why it matters</dt><dd>${esc(r.impact || "")}</dd></div><div><dt>What to do</dt><dd>${esc(r.action || "")}</dd></div><div><dt>Source</dt><dd>${esc(r.ver)}. ${r.src ? `<a href="${esc(r.src)}" target="_blank" rel="noopener">Official page</a>, ` : ""}<a href="../index.html#post-${esc(r.post.slug)}">our article of ${day(r.post.published)}</a></dd></div></dl></div></details>`).join("");
      };
      $("#rq").oninput = draw; draw();
    }, () => { const b = $("#rt"); if (b) b.innerHTML = `<p>The list did not load. Read the <a href="https://ftc-resources.firstinspires.org/ftc/game/manual">official manual page</a>.</p>`; });
  }

  const P = { learn, course, season, rookie: null };
  window.HCOURSE = { home, has: k => k in P, open: (A, p) => p[0] === "rookie" ? HROOKIE.open(A, p) : P[p[0]](A, p[1]) };
})();
