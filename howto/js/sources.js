/* Sources, credits, licences and checks for the How To pages. Route: #sources and #sources/<tab>.
   Everything shown is worked out from the real records: the guides (src lines, pictures, links, code),
   content/pics.js, content/registry.js and content/linkcheck.js. Nothing is typed in by hand here. */
(function () {
  "use strict";
  const { esc } = HT, R = () => window.HOWTO_REG || {}, LC = () => window.HOWTO_LINKCHECK || null;
  const TABS = [["", "Overview"], ["credits", "Credits"], ["list", "Sources"], ["pictures", "Pictures and drawings"], ["code", "Code"], ["software", "Software"], ["licences", "Licences"], ["checks", "Checks"]];
  const TIER = { 1: "Tier 1 · primary", 2: "Tier 2 · checked reference", 3: "Tier 3 · community", 4: "Tier 4 · unknown" };
  const day = d => { const t = new Date(d + "T00:00:00"); return isNaN(t) ? esc(d) : t.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }); };

  function org(url) {
    const u = url.replace(/^https?:\/\//, "");
    const hit = (R().orgs || []).filter(o => u.startsWith(o[0])).sort((a, b) => b[0].length - a[0].length)[0];
    return hit ? { name: hit[1], cat: hit[2], tier: hit[3] } : { name: u.split("/")[0], cat: "Not classified", tier: 4 };
  }
  /* Build every record once from the guides. */
  let DB = null;
  function build(A) {
    if (DB) return DB;
    const guides = Object.values(A.G), src = {}, pics = {}, figs = {}, code = [];
    const use = (m, k, id) => { (m[k] = m[k] || new Set()).add(id); };
    guides.forEach(a => {
      (a.src || []).forEach(s => { const r = src[s[1]] || (src[s[1]] = { url: s[1], labels: new Set(), guides: new Set() }); r.labels.add(s[0]); r.guides.add(a.id); });
      (a.body.match(/\]\((https?:\/\/[^)\s]+)\)/g) || []).forEach(m => { const u = m.slice(2, -1); const r = src[u] || (src[u] = { url: u, labels: new Set(), guides: new Set(), inline: 1 }); r.guides.add(a.id); });
      (a.body.match(/\{\{(img|gallery):[^}]+\}\}/g) || []).forEach(m => { const v = m.replace(/^\{\{\w+:|\}\}$/g, ""); (m.startsWith("{{img:") ? [v.split("|")[0]] : v.split(",")).forEach(n => use(pics, n.trim(), a.id)); });
      (a.body.match(/\{\{fig:[\w-]+\}\}/g) || []).forEach(m => use(figs, m.slice(6, -2), a.id));
      (a.code || []).forEach(c => code.push({ file: c[0], info: c[1], guide: a.id }));
    });
    Object.entries(window.HOWTO_PIC || {}).forEach(([g, n]) => use(pics, n, "card:" + g));
    Object.entries(window.HOWTO_CARD || {}).forEach(([g, n]) => { if (!/^card-/.test(n)) use(pics, n, "card:" + g); });
    Object.entries(window.HOWTO_CATPIC || {}).forEach(([c, n]) => use(pics, n, "category:" + c));
    Object.values(src).forEach(r => { r.org = org(r.url); });
    return (DB = { guides, src: Object.values(src).sort((a, b) => a.org.tier - b.org.tier || a.url.localeCompare(b.url)), pics, figs, code });
  }
  const gLink = (A, id) => id.startsWith("card:") ? `<a href="#a/${esc(id.slice(5))}">${esc((A.G[id.slice(5)] || {}).title || id.slice(5))}</a> <small>(card picture)</small>` : id.startsWith("category:") ? `<a href="#c/${esc(id.slice(9))}">category ${esc(id.slice(9))}</a>` : `<a href="#a/${esc(id)}">${esc((A.G[id] || {}).title || id)}</a>`;
  const link = r => { const c = LC() && LC().results[r.url]; if (!c) return `<span class="sx-w">not checked yet</span>`; return c[0] >= 200 && c[0] < 400 ? `<span class="sx-ok">✓ answered ${c[0]}</span>${c[1] ? ` <small>moved to ${esc(c[1])}</small>` : ""}` : `<span class="sx-bad">✗ ${c[0] || "no answer"}</span>`; };
  const table = (head, rows) => `<div class="tw" tabindex="0"><table><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`;

  function overview(A, D) {
    const P = window.HOWTO_IMG || {}, n = Object.keys(P), own = n.filter(k => P[k][1] === "own").length, lc = LC();
    const noSrc = D.guides.filter(a => !(a.src || []).length && a.cat !== "fixes").length;
    const tiers = [1, 2, 3, 4].map(t => D.src.filter(r => r.org.tier === t).length);
    const bad = lc ? Object.values(lc.results).filter(c => !(c[0] >= 200 && c[0] < 400)).length : null;
    const box = (v, t) => `<li class="sx-n"><b>${v}</b><span>${t}</span></li>`;
    return `<ul class="sx-stats">${box(D.guides.length, "guides and fixes")}${box(D.src.length, "outside sources")}${box(tiers[0], "primary (tier 1)")}${box(tiers[2] + tiers[3], "community or unknown")}${box(n.length, "photos")}${box(own, "our own photos")}${box(Object.keys(window.HOWTO_FIGS || {}).length, "drawings made by us")}${box(D.code.length, "full code files")}${box(noSrc, "guides without sources")}${box(bad == null ? "–" : bad, "links that failed")}</ul>
      <p class="lead">Every number here is counted from the records when you open this page. ${lc ? `Links were last checked on ${day(lc.checked)} with a script (${esc(lc.tool)}). This is not live monitoring: run the script again to update it.` : "No link check has been run yet."}</p>
      <section><h2>How we work</h2><ul>
        <li><b>We write our own explanations.</b> We read the official sources, then explain in our words. We do not copy manuals, articles or courses. Each guide links to what it is based on.</li>
        <li><b>Primary sources first.</b> Ratings, ports, wiring and APIs come from FIRST, the maker, or the library's own docs. Community pages can point to a problem but never decide a specification.</li>
        <li><b>Pictures need a licence.</b> We only use outside pictures whose licence allows it, with credit next to the picture. Without a clear licence we draw our own or link instead.</li>
        <li><b>No fake checks.</b> "Compiles" means our script compiled it. Nothing here says a guide was reviewed or tested on a robot unless that really happened.</li></ul></section>`;
  }
  function credits(A, D) {
    const P = window.HOWTO_IMG || {}, S = R().picSources || {}, by = k => Object.keys(P).filter(n => P[n][1] === k);
    const off = D.src.filter(r => r.org.tier === 1 && /FIRST/.test(r.org.name)), man = D.src.filter(r => r.org.tier === 1 && /REV|goBILDA|Limelight/.test(r.org.name));
    const ul = rs => `<ul>${rs.map(r => `<li><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc([...r.labels][0] || r.url)}</a> <small>· used in ${r.guides.size} guide${r.guides.size > 1 ? "s" : ""}</small></li>`).join("")}</ul>`;
    const sw = (R().software || []), fonts = sw.filter(s => /font/i.test(s.name)), libs = sw.filter(s => !/font/i.test(s.name));
    let h = `<section><h2>Who made this</h2><p><b>Made by Claude and G-FORCE 19013.</b></p></section>`;
    if (off.length) h += `<section><h2>Official documentation</h2>${ul(off)}</section>`;
    if (man.length) h += `<section><h2>Manufacturer references</h2>${ul(man)}</section>`;
    h += `<section><h2>Third-party software</h2><p class="lead">Full list with versions on the <a href="#sources/software">Software</a> tab.</p><ul>${libs.map(s => `<li>${esc(s.name)}, ${esc(s.org)} · ${esc(s.licence)}</li>`).join("")}</ul></section>`;
    h += `<section><h2>Image credits</h2>${Object.keys(S).filter(k => k !== "own" && by(k).length).map(k => `<h3>${esc(S[k].name)} · ${esc(S[k].licence)}</h3><p>${by(k).length} pictures. ${esc(S[k].attribution)}. Changes: ${esc(S[k].changes)}. ${S[k].url ? `<a href="${esc(S[k].url)}" target="_blank" rel="noopener">Source</a> · ` : ""}${S[k].licenceUrl ? `<a href="${esc(S[k].licenceUrl)}" target="_blank" rel="noopener">Licence</a>` : ""}${S[k].restriction ? ` <b>${esc(S[k].restriction)}</b>` : ""}</p>`).join("")}<p>The full credit list with every team name and licence text is in <a href="img/CREDITS.txt">img/CREDITS.txt</a>. Each picture also shows its credit right under it.</p></section>`;
    h += `<section><h2>Diagram credits</h2><p>All ${Object.keys(window.HOWTO_FIGS || {}).length} drawings on these pages were made by G-Force for this site. They are simplified drawings, not copies of anyone's diagrams.</p></section>`;
    h += `<section><h2>Fonts</h2><ul>${fonts.map(s => `<li>${esc(s.name)} by ${esc(s.org)} · ${esc(s.licence)} (SIL Open Font License), loaded from Google Fonts</li>`).join("")}</ul></section>`;
    h += `<section><h2>Original G-Force content</h2><p>The guides, explanations, drawings, code examples, tools, our own photos (${by("own").length}) and this site are made by FTC Team G-Force #19013. We have not put a public licence on them. If you want to reuse something, ask us. FIRST, FIRST Tech Challenge and product names belong to their owners. This is a team site, not an official FIRST site, and no company has sponsored or approved it.</p></section>`;
    return h;
  }
  function list(A, D) {
    const orgs = [...new Set(D.src.map(r => r.org.name))].sort(), cats = [...new Set(D.src.map(r => r.org.cat))].sort();
    return `<div class="sx-f"><label>Search <input id="sq" type="search" placeholder="title, address, guide"></label>
      <label>Tier <select id="st"><option value="">All</option>${[1, 2, 3, 4].map(t => `<option value="${t}">${TIER[t]}</option>`).join("")}</select></label>
      <label>Organisation <select id="so"><option value="">All</option>${orgs.map(o => `<option>${esc(o)}</option>`).join("")}</select></label>
      <label>Category <select id="sc"><option value="">All</option>${cats.map(o => `<option>${esc(o)}</option>`).join("")}</select></label></div>
      <p class="lead" id="sn"></p><div id="sl"></div>
      <p class="lead">Tier says what kind of publisher it is. It does not mean a person has checked every page. Community and unknown sources should never be the only proof for a rating, wiring or software version.</p>`;
  }
  function listRows(A, D) {
    const q = (document.getElementById("sq").value || "").toLowerCase(), t = document.getElementById("st").value, o = document.getElementById("so").value, c = document.getElementById("sc").value;
    const F = D.src.filter(r => (!t || r.org.tier == t) && (!o || r.org.name === o) && (!c || r.org.cat === c) && (!q || (r.url + " " + [...r.labels].join(" ") + " " + [...r.guides].join(" ") + " " + r.org.name).toLowerCase().includes(q)));
    document.getElementById("sn").textContent = F.length + " of " + D.src.length + " sources";
    document.getElementById("sl").innerHTML = table(["Source", "Organisation", "Tier", "Last link check", "Used in"], F.slice(0, 300).map(r => `<tr><td><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc([...r.labels][0] || r.url)}</a><br><small>${esc(r.url)}</small></td><td>${esc(r.org.name)}<br><small>${esc(r.org.cat)}</small></td><td>${r.org.tier}${r.org.tier >= 3 ? ` <span class="sx-w">${r.org.tier === 4 ? "unknown" : "community"}</span>` : ""}</td><td>${link(r)}</td><td>${[...r.guides].map(g => gLink(A, g)).join("<br>")}</td></tr>`));
  }
  function pictures(A, D) {
    const P = window.HOWTO_IMG || {}, S = R().picSources || {};
    const rows = Object.keys(P).sort().map(n => { const p = P[n], s = S[p[1]] || {}, u = D.pics[n] ? [...D.pics[n]] : [];
      return `<tr id="pic-${esc(n)}"><td><img src="img/t/${esc(n)}.jpg" alt="${esc(p[2])}" loading="lazy" width="96" height="60" style="width:96px;height:60px;object-fit:cover;border-radius:6px"></td><td><b>${esc(n)}</b><br><small>img/${esc(n)}.jpg · ${p[3]}×${p[4]}</small><br>${esc(p[2])}</td><td>${p[1] === "own" ? "<b>G-Force</b> (original)" : esc(s.name || p[1]) + (p[0] ? "<br><small>" + esc(p[0]) + "</small>" : "")}</td><td>${esc(s.licence || "unknown")}<br><small>${esc(s.status || "Pending review")}</small></td><td>${u.length ? u.map(g => gLink(A, g)).join("<br>") : `<span class="sx-w">not used</span>`}</td></tr>`; });
    const F = window.HOWTO_FIGS || {};
    const frows = Object.keys(F).sort().map(k => `<tr><td><b>${esc(k)}</b></td><td>${esc((F[k].match(/aria-label="([^"]*)"/) || [])[1] || "")}</td><td>${D.figs[k] ? [...D.figs[k]].map(g => gLink(A, g)).join("<br>") : `<span class="sx-w">not used</span>`}</td></tr>`);
    return `<section style="margin-top:0"><h2>Photos (${rows.length})</h2><p class="lead">Every photo, who made it, its licence and every page that uses it.</p>${table(["", "Picture", "Made by", "Licence and status", "Used on"], rows)}</section>
      <section><h2>Drawings made by G-Force (${frows.length})</h2>${table(["Name", "What it shows", "Used on"], frows)}</section>`;
  }
  function code(A, D) {
    const kind = i => /\bpedro\b/.test(i) ? "Pedro Pathing" : /\brr\b/.test(i) ? "Road Runner 1.0" : /\bmeep\b/.test(i) ? "MeepMeep" : "FTC SDK";
    return `<p class="lead">Every full code file in the guides. Origin: written for this site by G-Force, following the official docs linked in each guide. Compile check: our script compiles every file with javac against the FTC SDK and the library jars. A robot test is only claimed where a guide says so.</p>
      ${table(["File", "Guide", "Library", "Version (from the guide)", "Robot test"], D.code.map(c => `<tr><td><code>${esc(c.file)}</code></td><td>${gLink(A, c.guide)}</td><td>${kind(c.info)}</td><td>${esc((A.G[c.guide] || {}).ver || "not stated")}</td><td><span class="sx-w">none recorded</span></td></tr>`))}`;
  }
  function software() {
    const S = R().software || [], W = { site: "Runs on this website", code: "Needed by our code examples", laptop: "Tool for your computer" };
    return `<p class="lead">Licences were read from each project's GitHub page on 15 December 2026. "unknown" means we could not find one: do not copy code from it until that is cleared up.</p>${table(["Name", "Version", "Licence", "Where", "Why we use it"], S.map(s => `<tr><td>${s.repo ? `<a href="${esc(s.repo)}" target="_blank" rel="noopener">${esc(s.name)}</a>` : esc(s.name)}<br><small>${esc(s.org)}</small></td><td>${esc(s.version)}</td><td>${s.licence === "unknown" ? `<span class="sx-w">unknown</span>` : esc(s.licence)}${s.flag ? `<br><small>⚠ ${esc(s.flag)}</small>` : ""}</td><td>${W[s.used] || esc(s.used)}</td><td>${esc(s.purpose)}</td></tr>`))}`;
  }
  function licences() {
    const L = [["MIT, BSD", "Permissive", "Use, change and share, also in closed projects. Keep the copyright and licence text. BSD-3 also says you may not use the authors' names to promote your work."], ["Apache 2.0", "Permissive", "Like MIT, plus you must say what you changed, keep NOTICE files, and it includes a patent grant."], ["GPL", "Copyleft", "If you share a program that includes GPL code, you must share your whole program's source under the GPL too."], ["LGPL", "Weak copyleft", "You can link to the library from other code, but changes to the library itself must stay LGPL."], ["Mozilla (MPL)", "File-level copyleft", "Changes to MPL files must stay MPL; your other files can use another licence."], ["CC BY", "Creative Commons", "Use and change, give credit."], ["CC BY-SA", "Creative Commons", "Give credit, and share your changed version under the same licence."], ["CC BY-NC", "Creative Commons", "Give credit, non-commercial use only. Game Manual 0 pictures use this."], ["CC BY-ND", "Creative Commons", "Give credit, share only unchanged copies."], ["Public domain / CC0", "No rights reserved", "Use freely. Crediting is still polite."], ["SIL Open Font License", "Fonts", "Use and embed the font freely; do not sell the font on its own."], ["No licence", "All rights reserved", "Being public on GitHub or Google does not mean you may copy it. Ask, or only link to it."]];
    return `<p class="lead">A short guide in our own words, to help you spot problems. It is not legal advice. Always read the exact licence and version.</p>${table(["Licence", "Type", "What it means for you"], L.map(l => `<tr><td><b>${l[0]}</b></td><td>${l[1]}</td><td>${l[2]}</td></tr>`))}
      <section><h2>Words to know</h2><ul><li><b>Copyright</b>: who owns the work. The creator, unless they gave it away.</li><li><b>Licence</b>: the permission the owner gives you, with conditions.</li><li><b>Attribution</b>: giving credit the way the licence asks.</li><li><b>Share-alike / copyleft</b>: your changed version must use the same licence.</li><li><b>Compatible</b>: two licences can be mixed in one project. Never assume it. Ask a mentor when in doubt.</li></ul></section>`;
  }
  function checks(A, D) {
    const out = [], P = window.HOWTO_IMG || {}, F = window.HOWTO_FIGS || {}, S = R().picSources || {}, add = (k, t, items) => out.push([k, t, items]);
    add("Guides without any source", "Every guide except fixes should link to what it is based on.", D.guides.filter(a => a.cat !== "fixes" && !(a.src || []).length).map(a => gLink(A, a.id)));
    add("Guides with code but no version", "Code needs the SDK or library version on the guide.", D.guides.filter(a => (a.code || []).length && !a.ver).map(a => gLink(A, a.id)));
    add("Links to guides that do not exist", "", D.guides.flatMap(a => [...a.body.matchAll(/\(#a\/([\w-]+)/g)].map(m => m[1]).concat(a.related || []).filter(id => !A.G[id]).map(id => `${gLink(A, a.id)} → <code>${esc(id)}</code>`)));
    add("Pictures named in a guide but missing from pics.js", "", Object.keys(D.pics).filter(n => !P[n]).map(n => `<code>${esc(n)}</code>: ${[...D.pics[n]].map(g => gLink(A, g)).join(", ")}`));
    add("Drawings named in a guide but missing", "", Object.keys(D.figs).filter(k => !F[k]).map(k => `<code>${esc(k)}</code>`));
    add("Pictures without a credit record", "Their source key has no entry in registry.js.", Object.keys(P).filter(n => !S[P[n][1]]).map(n => `<code>${esc(n)}</code>`));
    add("Pictures not used anywhere", "Not an error. Check before deleting: CREDITS.txt keeps the record.", Object.keys(P).filter(n => !D.pics[n]).map(n => `<code>${esc(n)}</code>`));
    const lc = LC();
    add("Links that failed at the last check", lc ? `Checked ${day(lc.checked)}.` : "No check has run.", lc ? Object.entries(lc.results).filter(([u, c]) => !(c[0] >= 200 && c[0] < 400)).map(([u, c]) => `${c[0] || "no answer"} <a href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a>`) : []);
    add("Sources not in the last link check", "Run the link check script again.", lc ? D.src.filter(r => !lc.results[r.url]).map(r => esc(r.url)) : []);
    if (lc && (Date.now() - new Date(lc.checked)) / 864e5 > 90) add("Link check is old", "More than 90 days ago. Run it again.", [day(lc.checked)]);
    add("Community or unknown sources", "Fine for tips. Make sure no rating, wiring or version depends only on these.", D.src.filter(r => r.org.tier >= 3).map(r => `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.url)}</a> <small>(${[...r.guides].length} guides)</small>`));
    return `<p class="lead">These checks run in your browser on the current records. They only report. Nothing is deleted or changed automatically.</p>
      <p><button class="btn" id="picck" type="button">Check that every picture file exists</button> <span id="picres" aria-live="polite"></span></p>
      ${out.map(([k, t, it]) => `<section class="sx-ck"><h2>${it.length ? "⚠" : "✓"} ${k} <small>(${it.length})</small></h2>${t ? `<p class="lead">${t}</p>` : ""}${it.length ? `<ul>${it.slice(0, 200).map(x => `<li>${x}</li>`).join("")}</ul>` : ""}</section>`).join("")}
      <section><h2>Change history</h2>${table(["Date", "Change", "Details", "Who", "Reviewed by"], (R().revisions || []).map(r => `<tr><td>${day(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td><td>${r[4] ? esc(r[4]) : `<span class="sx-w">not reviewed yet</span>`}</td></tr>`))}</section>`;
  }
  async function picCheck() {
    const el = document.getElementById("picres"), P = Object.keys(window.HOWTO_IMG || {}), bad = [];
    el.textContent = "Checking " + P.length * 2 + " files…";
    await Promise.all(P.flatMap(n => [`img/${n}.jpg`, `img/t/${n}.jpg`]).map(f => fetch(f, { method: "HEAD", cache: "no-store" }).then(r => { if (!r.ok) bad.push(f); }).catch(() => bad.push(f))));
    el.innerHTML = bad.length ? `<span class="sx-bad">${bad.length} missing:</span> ${bad.map(esc).join(", ")}` : `<span class="sx-ok">✓ all ${P.length * 2} files found</span>`;
  }

  const css = `.sx-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 24px}.sx-tabs a{border:1px solid var(--line);border-radius:99px;padding:8px 14px;color:var(--ink);text-decoration:none;font-weight:700;font-size:14px}.sx-tabs a[aria-current]{background:var(--lime);color:#000;border-color:var(--lime)}
.sx-stats{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.sx-n{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px}.sx-n b{display:block;font:400 38px/1 Anton,Impact,sans-serif;color:var(--lime)}.sx-n span{color:var(--muted);font-size:14px}
.sx-f{display:flex;flex-wrap:wrap;gap:12px;margin-bottom:10px}.sx-f label{display:flex;flex-direction:column;gap:4px;font-weight:700;font-size:13px}.sx-f input,.sx-f select{background:var(--card);color:var(--ink);border:1px solid #4a4a45;border-radius:10px;padding:9px 12px;font:500 15px "Space Grotesk",sans-serif;min-width:180px}
.sx-ok{color:var(--lime);font-weight:700}.sx-bad{color:#ff6b61;font-weight:700}.sx-w{color:#ffc247;font-weight:700}.sx-ck h2 small{color:var(--muted);font-size:.6em}`;
  window.HSRC = {
    has: k => k === "sources",
    open(A, p) {
      if (!document.getElementById("sx-css")) { const s = document.createElement("style"); s.id = "sx-css"; s.textContent = css; document.head.appendChild(s); }
      const tab = TABS.find(t => t[0] === (p[1] || "")) || TABS[0], D = build(A);
      const body = { "": overview, credits, list, pictures, code, software, licences, checks }[tab[0]](A, D);
      A.show(`${A.crumbs([["Sources and credits", "#sources"]].concat(tab[0] ? [[tab[1]]] : []))}<header class="ph"><h1>Sources, credits and checks</h1><p>Where everything on these pages comes from, who made it, and what may be wrong.</p></header>
        <nav class="sx-tabs" aria-label="Sources sections">${TABS.map(t => `<a href="#sources${t[0] ? "/" + t[0] : ""}"${t === tab ? ' aria-current="page"' : ""}>${t[1]}</a>`).join("")}</nav>${body}`, tab[1] === "Overview" ? "Sources and credits" : tab[1]);
      if (tab[0] === "list") { ["sq", "st", "so", "sc"].forEach(i => document.getElementById(i).addEventListener("input", () => listRows(A, D))); listRows(A, D); }
      if (tab[0] === "checks") document.getElementById("picck").onclick = picCheck;
      if (p[2]) { const el = document.getElementById("pic-" + p[2]); if (el) { el.scrollIntoView({ block: "center" }); el.style.outline = "2px solid var(--lime)"; } }
    }
  };
})();
