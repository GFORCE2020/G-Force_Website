/* Original G-Force drawings for the CAD, making parts and hands-on electronics guides.
   These are simplified drawings made by us, not screenshots. Example sizes are examples. */
(function () {
  "use strict";
  const K = HTools.kit, L = K.L, INK = K.INK, MUT = "#a3a39a", BLUE = "#6ba6ff", BOX = "#23231f", LINE = "#6d6d65", RED = "#ff6b61", BG = "#0b0b0b";
  const tx = (x, y, t, o) => { o = o || {}; return `<text x="${x}" y="${y}" fill="${o.c || INK}" font-size="${o.s || 15}" font-weight="${o.b || 500}" text-anchor="${o.a || "start"}">${t}</text>`; };
  const mid = (x, y, t, o) => tx(x, y, t, Object.assign({ a: "middle" }, o));
  const arr = id => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>`;
  const ar = (id, d, c, both) => `<path d="${d}" fill="none" stroke="${c || L}" stroke-width="2.5"${both ? ` marker-start="url(#${id})"` : ""} marker-end="url(#${id})"/>`;
  const ci = (x, y, r, o) => { o = o || {}; return `<circle cx="${x}" cy="${y}" r="${r}" fill="${o.f || "none"}" stroke="${o.c || LINE}" stroke-width="${o.w || 2}"${o.d ? ' stroke-dasharray="6 5"' : ""}/>`; };
  const re = (x, y, w, h, o) => { o = o || {}; return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r == null ? 6 : o.r}" fill="${o.f || BOX}" stroke="${o.c || LINE}" stroke-width="${o.w || 2}"${o.d ? ' stroke-dasharray="7 6"' : ""}/>`; };
  const pa = (d, o) => { o = o || {}; return `<path d="${d}" fill="${o.f || "none"}" stroke="${o.c || INK}" stroke-width="${o.w || 2.5}" stroke-linecap="round" stroke-linejoin="round"${o.d ? ' stroke-dasharray="7 6"' : ""}/>`; };
  const fig = (w, h, label, svg, cap) => `<figure class="fig" style="margin:22px 0"><div style="overflow-x:auto" tabindex="0" role="group" aria-label="${label}"><svg viewBox="0 0 ${w} ${h}" style="min-width:520px" role="img" aria-label="${label}">${svg}</svg></div><figcaption>${cap}</figcaption></figure>`;

  window.HOWTO_FIGS = Object.assign(window.HOWTO_FIGS || {}, {

    /* ---------- CAD ---------- */
    "cad-sketch": fig(640, 250, "A sketch of a plate with two holes becomes a solid part", `${arr("cs")}
${re(40, 60, 240, 130, { f: BG, c: INK, r: 0 })}${ci(88, 125, 13, { c: INK })}${ci(232, 125, 13, { c: INK })}${pa("M88 125H232", { c: MUT, d: 1, w: 1.5 })}
${ar("cs", "M42 40H278", L, 1)}${mid(160, 32, "40 mm", { c: L })}${ar("cs", "M90 208H230", L, 1)}${mid(160, 228, "24 mm", { c: L })}${ar("cs", "M22 62V188", L, 1)}${mid(160, 95, "24 mm high", { c: L, s: 14 })}
${ar("cs", "M306 125H366")}${mid(336, 108, "extrude", { c: MUT, s: 14 })}
${pa("M400 80L430 58H616V160L586 182", { f: BOX, c: INK })}${pa("M586 80L616 58", { c: INK })}${re(400, 80, 186, 102, { c: INK, r: 0 })}${ci(438, 131, 11, { c: INK, f: BG })}${ci(548, 131, 11, { c: INK, f: BG })}${mid(493, 218, "3 mm thick", { c: L })}`,
      "A flat sketch with sizes becomes a solid part. The sizes are an example."),

    "cad-mates": fig(680, 210, "Four common mates: fastened, revolute, slider, cylindrical", `${arr("cm")}
${["Fastened", "Revolute", "Slider", "Cylindrical"].map((t, i) => { const x = 8 + i * 168; return re(x, 10, 160, 190, { r: 10, f: "#141413" }) + mid(x + 80, 160, t, { b: 700, s: 17 }) + mid(x + 80, 183, ["nothing moves", "turns", "slides", "turns and slides"][i], { c: MUT, s: 14 }); }).join("")}
${re(52, 74, 72, 20)}${re(52, 50, 72, 20, { c: L })}${ci(88, 72, 4, { f: L, c: L })}
${ci(256, 78, 30)}${re(248, 34, 16, 50, { c: L })}${ci(256, 78, 5, { f: L, c: L })}${ar("cm", "M214 56A48 48 0 0 1 298 56")}
${re(362, 80, 124, 14)}${re(400, 56, 46, 22, { c: L })}${ar("cm", "M380 116H468", L, 1)}
${re(576, 40, 34, 80, { c: L })}${re(586, 22, 14, 116, { f: BG })}${ar("cm", "M632 50V112", L, 1)}${ar("cm", "M562 92A34 12 0 0 0 622 94")}`,
      "Lime is the part that moves. One mate between two parts says how they may move."),

    "cad-pocket": fig(660, 270, "A plate with material left around every hole and struts between the holes", `
${re(30, 30, 600, 190, { r: 20, c: INK })}
${[[80, 78, 9], [80, 172, 9], [250, 125, 26], [420, 125, 26], [580, 78, 9], [580, 172, 9]].map(h => ci(h[0], h[1], h[2] + 18, { c: L, d: 1 }) + ci(h[0], h[1], h[2], { f: BG, c: INK })).join("")}
${[ "M122 60H384Q396 60 388 70L366 92Q362 97 356 97L308 97Q303 97 299 92Q280 70 246 72Q214 74 203 98L116 72Q108 62 122 60Z", "M122 190H384Q396 190 388 180L366 158Q362 153 356 153L308 153Q303 153 299 158Q280 180 246 178Q214 176 203 152L116 178Q108 188 122 190Z", "M88 116Q92 106 102 108L186 122Q192 125 186 128L102 142Q92 144 88 134Z", "M470 62H536Q546 62 544 72L540 92L478 104Q466 88 456 80Q450 62 470 62Z", "M470 188H536Q546 188 544 178L540 158L478 146Q466 162 456 170Q450 188 470 188Z"].map(d => pa(d, { f: BG, c: MUT, w: 2 })).join("")}
${mid(330, 250, "dashed lime: material you must keep around each hole", { c: L, s: 15 })}`,
      "Keep a ring around every hole, join the rings with straight struts, round every corner. Drawn by hand as an example, not a tested part."),

    "cad-centre": fig(680, 262, "Centre distance for gears and for a belt", `${arr("cc")}
${ci(110, 110, 46, { f: BOX, c: INK })}${ci(238, 110, 82, { f: BOX, c: INK })}${ci(110, 110, 4, { f: L, c: L })}${ci(238, 110, 4, { f: L, c: L })}${ar("cc", "M112 110H234", L, 1)}${mid(110, 90, "teeth A", { s: 13, c: MUT })}${mid(238, 90, "teeth B", { s: 13, c: MUT })}
${mid(180, 222, "gears: module × (A + B) ÷ 2", { b: 700 })}
${ci(430, 110, 40, { f: BOX, c: INK })}${ci(600, 110, 40, { f: BOX, c: INK })}${pa("M430 64H600A46 46 0 0 1 600 156H430A46 46 0 0 1 430 64Z", { c: BLUE, w: 5 })}${ci(430, 110, 4, { f: L, c: L })}${ci(600, 110, 4, { f: L, c: L })}${ar("cc", "M434 110H596", L, 1)}
${mid(515, 222, "same size pulleys:", { b: 700 })}${mid(515, 242, "pitch × (belt teeth − pulley teeth) ÷ 2", { b: 700 })}`,
      "Lime is the distance between the two shafts. This is the number you must get right in CAD."),

    "cad-base": fig(640, 380, "A four wheel drivetrain seen from above inside an 18 inch square", `${arr("cb")}
${re(130, 20, 330, 330, { f: "none", c: L, d: 1, r: 0 })}${tx(474, 40, "18 in limit (R102)", { c: L })}
${re(150, 40, 18, 290)}${re(200, 40, 18, 290)}${re(372, 40, 18, 290)}${re(422, 40, 18, 290)}
${[[171, 62], [171, 246], [393, 62], [393, 246]].map(p => re(p[0], p[1], 26, 62, { f: "#3b3b37", c: INK })).join("")}
${[[222, 78], [222, 262]].map(p => re(p[0], p[1], 62, 28, { c: BLUE })).join("")}${[[306, 78], [306, 262]].map(p => re(p[0], p[1], 62, 28, { c: BLUE })).join("")}
${re(220, 130, 150, 16)}${re(220, 226, 150, 16)}${re(238, 156, 114, 60, { c: L })}${mid(295, 192, "battery, hubs", { s: 14 })}
${tx(474, 98, "motors (blue)", { c: BLUE })}${tx(474, 144, "cross beams hold")}${tx(474, 162, "both sides square")}${tx(474, 274, "a plate on each")}${tx(474, 292, "side of the wheel")}
${ar("cb", "M116 94V276", L, 1)}${tx(12, 180, "wheelbase", { c: L })}${mid(295, 370, "front of the robot is up", { c: MUT, s: 14 })}`,
      "Seen from above. One side is drawn first, then mirrored. A simplified example, not our robot."),

    "cad-size": fig(660, 330, "Start size and the largest size when open", `${arr("cz")}
${re(90, 110, 160, 160, { f: BOX, c: L, r: 0 })}${mid(170, 186, "START", { b: 700 })}${mid(170, 208, "18 × 18 × 18 in", { s: 14, c: MUT })}
${re(380, 12, 213, 258, { f: "none", c: BLUE, d: 1, r: 0 })}${re(406, 110, 160, 160, { f: BOX, c: LINE, r: 0 })}${pa("M540 110L584 30", { c: L, w: 8 })}${mid(486, 186, "OPEN", { b: 700 })}
${ar("cz", "M382 290H591", BLUE, 1)}${mid(486, 314, "24 in one way, 18 in the other", { c: BLUE })}${ar("cz", "M612 14V268", BLUE, 1)}${tx(620, 146, "29 in", { c: BLUE, s: 14 })}
${pa("M30 270H650", { c: LINE })}${mid(170, 314, "every part inside (R102)", { c: L })}`,
      "R102 for the start, R105 for the rest of the match. Drawn by G-Force from manual TU15.")
  });
})();
