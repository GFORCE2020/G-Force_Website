/* Original G-Force drawings for the "Competitions and FTC websites" guides.
   These are simplified drawings made by us, not screenshots. Numbers come from manual TU15. */
(function () {
  "use strict";
  const K = HTools.kit, L = K.L, INK = K.INK, MUT = "#a3a39a", BLUE = "#6ba6ff", BOX = "#23231f", LINE = "#6d6d65", RED = "#ff6b61";
  const tx = (x, y, t, o) => { o = o || {}; return `<text x="${x}" y="${y}" fill="${o.c || INK}" font-size="${o.s || 15}" font-weight="${o.b || 500}" text-anchor="${o.a || "start"}">${t}</text>`; };
  const arr = id => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${L}"/></marker></defs>`;
  const ar = (id, d, c, dash) => `<path d="${d}" fill="none" stroke="${c || L}" stroke-width="3"${dash ? ' stroke-dasharray="7 6"' : ""} marker-end="url(#${id})"/>`;
  const bx = (x, y, w, h, a, b, on) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${on ? L : BOX}" stroke="${on ? L : LINE}"/>${tx(x + w / 2, y + (b ? h / 2 - 3 : h / 2 + 6), a, { a: "middle", b: 700, s: 16, c: on ? "#000" : INK })}${b ? tx(x + w / 2, y + h / 2 + 17, b, { a: "middle", s: 13.5, c: on ? "#000" : MUT }) : ""}`;
  const num = (x, y, n) => `<circle cx="${x}" cy="${y}" r="13" fill="${L}"/>${tx(x, y + 5, n, { a: "middle", b: 700, c: "#000", s: 14 })}`;
  const fig = (svg, cap) => `<figure class="fig" style="margin:22px 0">${svg}<figcaption>${cap}</figcaption></figure>`;

  window.HOWTO_FIGS = Object.assign(window.HOWTO_FIGS || {}, {
    "scout-map": fig(`<svg viewBox="0 0 680 400" role="img" aria-label="Simplified map of an FTC Scout team page with four numbered parts">
<rect x="10" y="10" width="660" height="380" rx="14" fill="#141413" stroke="${LINE}"/>
<rect x="10" y="10" width="660" height="44" rx="14" fill="${BOX}"/>${tx(30, 38, "Home  Events  Teams  Season Records", { c: MUT, s: 14 })}<rect x="420" y="20" width="230" height="24" rx="12" fill="#0b0b0b" stroke="${L}"/>${tx(434, 37, "Search teams and events", { c: MUT, s: 13 })}${num(660, 18, 1)}
${tx(30, 90, "19013 - G-Force", { b: 700, s: 22 })}${tx(30, 112, "city, rookie year, website", { c: MUT, s: 13 })}
<rect x="440" y="72" width="210" height="30" rx="8" fill="${BOX}" stroke="${LINE}"/>${tx(454, 92, "2026 BioBuzz  ▾", { s: 14 })}${num(650, 72, 2)}
<rect x="30" y="128" width="620" height="78" rx="10" fill="${BOX}" stroke="${LINE}"/>${tx(46, 152, "Quick Stats", { b: 700 })}${["Total NP", "Auto", "Teleop", "Endgame"].map((t, i) => tx(170 + i * 120, 152, t, { c: MUT, s: 13 })).join("")}${tx(46, 188, "Best OPR / Rank", { c: MUT, s: 13 })}${num(650, 128, 3)}
<rect x="30" y="222" width="620" height="150" rx="10" fill="${BOX}" stroke="${LINE}"/>${tx(46, 246, "Event name, date, venue", { b: 700 })}${tx(46, 268, "rank · W-L-T · RP · npOPR · npAVG · awards", { c: MUT, s: 13 })}
${[0, 1, 2].map(i => `<rect x="46" y="${284 + i * 28}" width="588" height="22" rx="5" fill="#0b0b0b"/>${tx(56, 300 + i * 28, ["Q-1", "Q-2", "M-1"][i] + "   score - score    red teams   |   blue teams", { c: MUT, s: 12.5 })}`).join("")}${num(650, 222, 4)}
</svg>`, "Simplified drawing of a team page, made by G-Force (not a screenshot). 1 search, 2 season list, 3 the season's best numbers, 4 one card per event with every match."),

    "events-map": fig(`<svg viewBox="0 0 680 230" role="img" aria-label="The pages of one event on FTC Events">${arr("em")}
${bx(250, 14, 180, 56, "Event Information", "/2026/CODE", 1)}
${[["Schedule and scores", "qualifications"], ["Qualification Rankings", "/rankings"], ["Playoff Information", "/playoffs"], ["Advancement points", "/advancementpoints"], ["Awards", "/awards"]].map((r, i) => bx(8 + i * 134, 140, 128, 70, r[0].split(" ")[0] + (r[0].split(" ")[1] ? " " + r[0].split(" ")[1] : ""), r[1])).join("")}
${[0, 1, 2, 3, 4].map(i => ar("em", `M340 74L${72 + i * 134} 134`, LINE)).join("")}
</svg>`, "Every event page links to these pages. Simplified drawing by G-Force; the addresses follow the pattern season / event code."),

    "adv-ladder": fig(`<svg viewBox="0 0 680 330" role="img" aria-label="Advancement ladder from entry events to FIRST Championship">${arr("al")}
${bx(20, 250, 190, 62, "Qualifying Tournament", "QT, first 3 count")}${bx(240, 250, 190, 62, "League Tournament", "LT, one League only")}
${bx(130, 140, 200, 62, "Super Qualifying", "SQT, only some regions")}
${bx(380, 140, 220, 62, "Regional Championship", "RCMP")}
${bx(380, 28, 220, 62, "FIRST Championship", "and Premier Events", 1)}
${bx(20, 28, 220, 62, "Pilot event", "only some new regions")}
${ar("al", "M115 246L200 208")}${ar("al", "M335 246L260 208")}${ar("al", "M335 246L455 208", L, 1)}${ar("al", "M115 246C140 222 360 220 420 208", L, 1)}${ar("al", "M334 170H374")}${ar("al", "M490 136V96")}${ar("al", "M244 58H374", LINE, 1)}
${tx(640, 300, "dashed = can skip", { a: "end", c: MUT, s: 13 })}${tx(640, 320, "a level", { a: "end", c: MUT, s: 13 })}
</svg>`, "From TU15 section 4, drawn by G-Force. You can only advance from events in your home region."),

    "adv-points": fig(`<svg viewBox="0 0 680 300" role="img" aria-label="Most advancement points available from each source">
${[["Inspire 1st", 60, L], ["Playoff winner", 40, BLUE], ["Alliance 1 lead or 1st pick", 20, BLUE], ["Rank 1 in qualifications", 16, BLUE], ["Other award, 1st", 12, L], ["Other award, 2nd", 6, L]].map((r, i) => `${tx(220, 44 + i * 42, r[0], { a: "end", s: 14.5 })}<rect x="232" y="${26 + i * 42}" width="${r[1] * 6.8}" height="26" rx="6" fill="${r[2]}"/>${tx(240 + r[1] * 6.8, 45 + i * 42, r[1], { b: 700 })}`).join("")}
${tx(232, 290, "lime: judged awards   blue: robot performance", { c: MUT, s: 13 })}</svg>`, "The most points you can get from each source (TU15, Table 4-1). One Inspire win is worth more than winning the playoffs."),

    "rank-sort": fig(`<svg viewBox="0 0 680 120" role="img" aria-label="Order of qualification tie-breakers">${arr("rs")}
${[["1", "Ranking score"], ["2", "Avg points, no fouls"], ["3", "Avg HIVE TIPS"], ["4", "Avg AUTO points"], ["5", "Random"]].map((r, i) => `${bx(6 + i * 135, 28, 122, 64, "#" + r[0], r[1], i === 0)}`).join("")}
${[0, 1, 2, 3].map(i => ar("rs", `M${130 + i * 135} 60H${139 + i * 135}`)).join("")}</svg>`, "If the first is equal, look at the next one (TU15, Table 13-1)."),

    "bracket": fig(`<svg viewBox="0 0 680 300" role="img" aria-label="Double elimination: winners stay up, losers drop down, two losses and you are out">${arr("br")}
${tx(20, 30, "UPPER BRACKET", { b: 700, c: L, s: 14 })}${tx(20, 200, "LOWER BRACKET", { b: 700, c: BLUE, s: 14 })}
${bx(20, 44, 150, 52, "Match", "all start here")}${bx(250, 44, 150, 52, "Win: stay up")}${bx(500, 112, 160, 64, "Final", "", 1)}
${bx(20, 214, 150, 52, "Lose once", "drop down")}${bx(250, 214, 150, 52, "Win: keep going")}
${ar("br", "M174 70H244")}${ar("br", "M95 100V208", RED)}${ar("br", "M174 240H244", BLUE)}${ar("br", "M404 70C460 70 520 80 560 106")}${ar("br", "M404 240C460 240 520 220 560 182", BLUE)}
${tx(240, 290, "lose in the lower bracket = out (2 losses)", { c: RED, s: 14, b: 700 })}</svg>`, "Simplified. The real brackets for 2, 4, 6 and 8 alliances are in TU15, section 13.7.")
  });
})();
