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
  /* Phones get the same drawing cut into parts that stand under each other, so the labels stay readable.
     n = list of [x, y, width, height] crops. notes = labels that only fit as text on a phone. */
  const fig = (w, h, label, svg, cap, n, notes) => {
    const part = (v, k) => `<svg viewBox="${v.join(" ")}" aria-hidden="true">${svg.replace(/id="(\w+)"/g, `id="$1-${k}"`).replace(/url\(#(\w+)\)/g, `url(#$1-${k})`)}</svg>`;
    return `<figure class="fig" style="margin:22px 0"><div role="img" aria-label="${label}"><div class="figwide"><svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${svg}</svg></div><div class="figparts">${n.map(part).join("")}</div></div>${notes ? `<p class="fignotes">${notes}</p>` : ""}<figcaption>${cap}</figcaption></figure>`;
  };

  window.HOWTO_FIGS = Object.assign(window.HOWTO_FIGS || {}, {

    /* ---------- CAD ---------- */
    "cad-sketch": fig(640, 250, "A sketch of a plate with two holes becomes a solid part", `${arr("cs")}
${re(40, 60, 240, 130, { f: BG, c: INK, r: 0 })}${ci(88, 125, 13, { c: INK })}${ci(232, 125, 13, { c: INK })}${pa("M88 125H232", { c: MUT, d: 1, w: 1.5 })}
${ar("cs", "M42 40H278", L, 1)}${mid(160, 32, "40 mm", { c: L })}${ar("cs", "M90 208H230", L, 1)}${mid(160, 228, "24 mm", { c: L })}${ar("cs", "M22 62V188", L, 1)}${mid(160, 95, "24 mm high", { c: L, s: 14 })}
${ar("cs", "M306 125H366")}${mid(336, 108, "extrude", { c: MUT, s: 14 })}
${pa("M400 80L430 58H616V160L586 182", { f: BOX, c: INK })}${pa("M586 80L616 58", { c: INK })}${re(400, 80, 186, 102, { c: INK, r: 0 })}${ci(438, 131, 11, { c: INK, f: BG })}${ci(548, 131, 11, { c: INK, f: BG })}${mid(493, 218, "3 mm thick", { c: L })}`,
      "A flat sketch with sizes becomes a solid part. The sizes are an example.", [[0, 10, 300, 230], [296, 30, 344, 200]]),

    "cad-mates": fig(680, 210, "Four common mates: fastened, revolute, slider, cylindrical", `${arr("cm")}
${["Fastened", "Revolute", "Slider", "Cylindrical"].map((t, i) => { const x = 8 + i * 168; return re(x, 10, 160, 190, { r: 10, f: "#141413" }) + mid(x + 80, 160, t, { b: 700, s: 17 }) + mid(x + 80, 183, ["nothing moves", "turns", "slides", "turns and slides"][i], { c: MUT, s: 14 }); }).join("")}
${re(52, 74, 72, 20)}${re(52, 50, 72, 20, { c: L })}${ci(88, 72, 4, { f: L, c: L })}
${ci(256, 78, 30)}${re(248, 34, 16, 50, { c: L })}${ci(256, 78, 5, { f: L, c: L })}${ar("cm", "M214 56A48 48 0 0 1 298 56")}
${re(362, 80, 124, 14)}${re(400, 56, 46, 22, { c: L })}${ar("cm", "M380 116H468", L, 1)}
${re(576, 40, 34, 80, { c: L })}${re(586, 22, 14, 116, { f: BG })}${ar("cm", "M632 50V112", L, 1)}${ar("cm", "M562 92A34 12 0 0 0 622 94")}`,
      "Lime is the part that moves. One mate between two parts says how they may move.", [[0, 0, 340, 210], [340, 0, 340, 210]]),

    "cad-pocket": fig(660, 270, "A plate with material left around every hole and struts between the holes", `
${re(30, 30, 600, 190, { r: 20, c: INK })}
${[[80, 78, 9], [80, 172, 9], [250, 125, 26], [420, 125, 26], [580, 78, 9], [580, 172, 9]].map(h => ci(h[0], h[1], h[2] + 18, { c: L, d: 1 }) + ci(h[0], h[1], h[2], { f: BG, c: INK })).join("")}
${[ "M122 60H384Q396 60 388 70L366 92Q362 97 356 97L308 97Q303 97 299 92Q280 70 246 72Q214 74 203 98L116 72Q108 62 122 60Z", "M122 190H384Q396 190 388 180L366 158Q362 153 356 153L308 153Q303 153 299 158Q280 180 246 178Q214 176 203 152L116 178Q108 188 122 190Z", "M88 116Q92 106 102 108L186 122Q192 125 186 128L102 142Q92 144 88 134Z", "M470 62H536Q546 62 544 72L540 92L478 104Q466 88 456 80Q450 62 470 62Z", "M470 188H536Q546 188 544 178L540 158L478 146Q466 162 456 170Q450 188 470 188Z"].map(d => pa(d, { f: BG, c: MUT, w: 2 })).join("")}
${mid(330, 250, "dashed lime: material you must keep around each hole", { c: L, s: 15 })}`,
      "Dashed lime is the material you must keep around each hole. Join the rings with straight struts, round every corner. Drawn by hand as an example, not a tested part.", [[20, 20, 620, 212]]),

    "cad-centre": fig(680, 262, "Centre distance for gears and for a belt", `${arr("cc")}
${ci(110, 110, 46, { f: BOX, c: INK })}${ci(238, 110, 82, { f: BOX, c: INK })}${ci(110, 110, 4, { f: L, c: L })}${ci(238, 110, 4, { f: L, c: L })}${ar("cc", "M112 110H234", L, 1)}${mid(110, 90, "teeth A", { s: 13, c: MUT })}${mid(238, 90, "teeth B", { s: 13, c: MUT })}
${mid(180, 222, "gears: module × (A + B) ÷ 2", { b: 700 })}
${ci(430, 110, 40, { f: BOX, c: INK })}${ci(600, 110, 40, { f: BOX, c: INK })}${pa("M430 64H600A46 46 0 0 1 600 156H430A46 46 0 0 1 430 64Z", { c: BLUE, w: 5 })}${ci(430, 110, 4, { f: L, c: L })}${ci(600, 110, 4, { f: L, c: L })}${ar("cc", "M434 110H596", L, 1)}
${mid(515, 222, "same size pulleys:", { b: 700 })}${mid(515, 242, "pitch × (belt teeth − pulley teeth) ÷ 2", { b: 700 })}`,
      "Lime is the distance between the two shafts. This is the number you must get right in CAD.", [[0, 14, 350, 222], [345, 40, 335, 212]]),

    "cad-base": fig(640, 380, "A four wheel drivetrain seen from above inside an 18 inch square", `${arr("cb")}
${re(130, 20, 330, 330, { f: "none", c: L, d: 1, r: 0 })}${tx(474, 40, "18 in limit (R102)", { c: L })}
${re(150, 40, 18, 290)}${re(200, 40, 18, 290)}${re(372, 40, 18, 290)}${re(422, 40, 18, 290)}
${[[171, 62], [171, 246], [393, 62], [393, 246]].map(p => re(p[0], p[1], 26, 62, { f: "#3b3b37", c: INK })).join("")}
${[[222, 78], [222, 262]].map(p => re(p[0], p[1], 62, 28, { c: BLUE })).join("")}${[[306, 78], [306, 262]].map(p => re(p[0], p[1], 62, 28, { c: BLUE })).join("")}
${re(220, 130, 150, 16)}${re(220, 226, 150, 16)}${re(238, 156, 114, 60, { c: L })}${mid(295, 192, "battery, hubs", { s: 14 })}
${tx(474, 98, "motors (blue)", { c: BLUE })}${tx(474, 144, "cross beams hold")}${tx(474, 162, "both sides square")}${tx(474, 274, "a plate on each")}${tx(474, 292, "side of the wheel")}
${ar("cb", "M116 94V276", L, 1)}${tx(12, 180, "wheelbase", { c: L })}${mid(295, 370, "front of the robot is up", { c: MUT, s: 14 })}`,
      "Seen from above. One side is drawn first, then mirrored. A simplified example, not our robot.", [[104, 12, 368, 366]], "Dashed lime: the 18 inch limit (R102). Lime arrow: the wheelbase. Blue: the motors. The cross beams hold both sides square, and there is a plate on each side of every wheel."),

    "cad-size": fig(660, 330, "Start size and the largest size when open", `${arr("cz")}
${re(90, 110, 160, 160, { f: BOX, c: L, r: 0 })}${mid(170, 186, "START", { b: 700 })}${mid(170, 208, "18 × 18 × 18 in", { s: 14, c: MUT })}
${re(380, 12, 213, 258, { f: "none", c: BLUE, d: 1, r: 0 })}${re(406, 110, 160, 160, { f: BOX, c: LINE, r: 0 })}${pa("M540 110L584 30", { c: L, w: 8 })}${mid(486, 186, "OPEN", { b: 700 })}
${ar("cz", "M382 290H591", BLUE, 1)}${mid(486, 314, "24 in one way, 18 in the other", { c: BLUE })}${ar("cz", "M612 14V268", BLUE, 1)}${tx(620, 146, "29 in", { c: BLUE, s: 14 })}
${pa("M30 270H650", { c: LINE })}${mid(170, 314, "every part inside (R102)", { c: L })}`,
      "R102 for the start, R105 for the rest of the match. Drawn by G-Force from manual TU15.", [[10, 90, 320, 236], [340, 0, 320, 326]]),
    /* ---------- Making parts ---------- */
    "make-kerf": fig(660, 250, "Kerf makes a hole bigger and a part smaller. Taper makes the wall lean", `${arr("mk")}
${mid(165, 28, "Kerf, seen from above", { b: 700 })}${re(40, 50, 250, 140, { r: 0, c: INK })}${ci(165, 120, 44, { c: L, w: 10 })}${ci(165, 120, 44, { c: BG, w: 6 })}${ci(165, 120, 41, { f: BG, c: BG })}${ci(165, 120, 44, { c: MUT, d: 1, w: 1.5 })}
${mid(165, 216, "dashed: your line", { c: MUT, s: 14 })}${mid(165, 236, "lime: what the hole becomes", { c: L, s: 14 })}
${mid(495, 28, "Taper, seen from the side", { b: 700 })}${pa("M360 70H458L450 160H360Z", { f: BOX, c: INK })}${pa("M532 70H630V160H540Z", { f: BOX, c: INK })}${ar("mk", "M462 56H528", L, 1)}${ar("mk", "M454 176H536", L, 1)}
${mid(495, 118, "hole", { c: MUT })}${mid(495, 210, "one side of the hole is wider", { c: MUT, s: 14 })}${mid(495, 230, "than the other (drawn too big)", { c: MUT, s: 14 })}`,
      "The beam has a width, and its wall leans a little. Both are drawn much bigger than they are.", [[0, 0, 330, 250], [330, 0, 330, 250]]),

    "make-bend": fig(680, 270, "A flat pattern with a bend line and the part after bending", `${arr("mb")}
${mid(165, 26, "Flat pattern, from above", { b: 700 })}${re(30, 50, 270, 130, { r: 0, c: INK })}${pa("M200 50V180", { c: L, d: 1 })}${tx(208, 70, "bend line", { c: L, s: 14 })}${ci(100, 115, 16, { f: BG, c: INK })}
${ar("mb", "M118 115H196", BLUE, 1)}${mid(158, 142, "2 × t", { c: BLUE, s: 14 })}${mid(158, 160, "or more", { c: BLUE, s: 14 })}${mid(165, 208, "keep the hole away from the bend", { c: MUT, s: 14 })}
${mid(505, 26, "After bending, from the side", { b: 700 })}${pa("M370 190H540A20 20 0 0 0 560 170V70H576V170A36 36 0 0 1 540 206H370Z", { f: BOX, c: INK })}
${ci(540, 170, 3, { f: L, c: L })}${ar("mb", "M540 170L553 183", L)}${tx(470, 158, "radius", { c: L, s: 14 })}
${ar("mb", "M600 72V204", BLUE, 1)}${tx(608, 134, "flange", { c: BLUE, s: 14 })}${tx(608, 152, "4 × t", { c: BLUE, s: 14 })}${tx(608, 170, "or more", { c: BLUE, s: 14 })}${mid(420, 230, "t = thickness", { c: MUT, s: 14 })}`,
      "The flat pattern is what the machine cuts. Bending turns it into the finished part. Rules of thumb: your workshop's numbers win.", [[0, 0, 340, 240], [340, 0, 340, 240]]),

    "make-hole": fig(680, 260, "Centre punch, small hole, real hole, then remove the sharp ring", `
${["1. Punch", "2. Small hole", "3. Real hole", "4. Smooth it"].map((t, i) => { const x = 8 + i * 168; return re(x, 10, 160, 240, { r: 10, f: "#141413" }) + mid(x + 80, 38, t, { b: 700, s: 17 }) + mid(x + 80, 234, ["a dent for the drill", "2 to 3 mm", "press less at the end", "both sides"][i], { c: MUT, s: 14 }); }).join("")}
${pa("M22 160H82L88 168L94 160H154V200H22Z", { f: BOX })}${pa("M80 70H96V138L88 156L80 138Z", { f: "#3b3b37", c: L })}
${pa("M190 160H250V200H190Z", { f: BOX })}${pa("M262 160H322V200H262Z", { f: BOX })}${pa("M250 70H262V178L256 186L250 178Z", { f: "#3b3b37", c: L })}
${pa("M358 160H408V200H358Z", { f: BOX })}${pa("M440 160H490V200H440Z", { f: BOX })}${pa("M409 70H439V176L424 190L409 176Z", { f: "#3b3b37", c: L })}
${pa("M526 160H570L576 166V194L570 200H526Z", { f: BOX })}${pa("M614 160H658V200H614L608 194V166Z", { f: BOX })}${pa("M570 160L576 166M614 160L608 166M570 200L576 194M614 200L608 194", { c: L, w: 5 })}`,
      "A cut through the metal at each step. Clamp the part the whole time.", [[0, 0, 340, 260], [340, 0, 340, 260]]),

    "make-rivet": fig(660, 260, "A blind rivet before and after setting", `${arr("mr")}
${[0, 330].map(o => re(o + 40, 110, 88, 22, { r: 0, c: INK }) + re(o + 172, 110, 88, 22, { r: 0, c: INK }) + re(o + 40, 134, 88, 22, { r: 0, c: INK, f: "#3b3b37" }) + re(o + 172, 134, 88, 22, { r: 0, c: INK, f: "#3b3b37" })).join("")}
${mid(150, 26, "Before", { b: 700, s: 17 })}${pa("M112 98H188V108H168V190H132V108H112Z", { f: BOX, c: L })}${pa("M150 44V190", { c: BLUE, w: 5 })}${ci(150, 200, 12, { f: BLUE, c: BLUE })}${ar("mr", "M196 86V46", BLUE)}${tx(206, 64, "tool pulls", { c: BLUE, s: 14 })}${tx(206, 82, "the pin", { c: BLUE, s: 14 })}
${mid(480, 26, "After", { b: 700, s: 17 })}${pa("M442 98H518V108H498V158Q524 172 508 184H452Q436 172 462 158V108H442Z", { f: BOX, c: L })}${ci(480, 172, 11, { f: BLUE, c: BLUE })}${pa("M480 160V112", { c: BLUE, w: 5 })}
${ar("mr", "M612 110V156", L, 1)}${tx(620, 138, "grip", { c: L, s: 14 })}${mid(150, 246, "you only need to reach the top", { c: MUT, s: 14 })}${mid(480, 246, "the back swells and the pin snaps off", { c: MUT, s: 14 })}`,
      "The tool pulls the pin. Its ball squashes the back of the rivet and clamps both sheets.", [[0, 0, 330, 260], [330, 0, 330, 260]]),

    "make-insert": fig(660, 264, "The screw should pull the insert deeper into the plastic", `${arr("mi")}
${[0, 330].map((o, i) => { const good = i === 0; const iy = good ? 178 : 110; return mid(o + 160, 28, good ? "Good" : "Weak", { b: 700, s: 18, c: good ? L : RED })
  + re(o + 50, 76, 220, 30, { r: 0, c: INK, f: "#3b3b37" }) + re(o + 50, 110, 220, 110, { r: 0, c: INK }) + re(o + 146, 74, 28, 148, { r: 0, f: BG, c: BG })
  + re(o + 134, iy, 52, 42, { r: 2, f: "#8a7430", c: "#e6c25a" }) + re(o + 150, 74, 20, good ? 140 : 96, { r: 0, f: "#55554f", c: INK, w: 1.5 }) + re(o + 134, 54, 52, 20, { r: 3, f: "#55554f", c: INK })
  + ar("mi", good ? `M${o + 210} 208V150` : `M${o + 210} 150V96`, good ? L : RED); }).join("")}
${mid(160, 250, "the insert is pulled into the plastic", { c: L, s: 14 })}${mid(490, 250, "the insert is pulled out", { c: RED, s: 14 })}`,
      "The same screw and the same insert, put in from different sides. Gold is the brass insert. The arrow shows which way the screw pulls it.", [[0, 0, 330, 262], [330, 0, 330, 262]]),

    "make-layers": fig(660, 250, "A hook printed flat is strong. Printed standing up it splits between layers", `${arr("ml")}
${mid(165, 28, "Printed lying down: strong", { b: 700, c: L })}${pa("M60 70H270V100H90V170H60Z", { f: BOX })}${[0, 1, 2].map(i => pa(`M${67 + i * 8} 168V${78 + i * 7}H268`, { c: MUT, w: 1.2 })).join("")}${ar("ml", "M250 106V160", BLUE)}${tx(208, 182, "load", { c: BLUE })}
${mid(495, 28, "Printed standing up: weak", { b: 700, c: RED })}${pa("M390 70H600V100H420V170H390Z", { f: BOX })}${[80, 90].map(y => pa(`M392 ${y}H598`, { c: MUT, w: 1.2 })).join("")}${[100, 110, 120, 130, 140, 150, 160].map(y => pa(`M392 ${y}H418`, { c: MUT, w: 1.2 })).join("")}${pa("M382 112L396 108L406 114L428 108", { c: RED, w: 4 })}${ar("ml", "M580 106V160", BLUE)}${tx(538, 182, "load", { c: BLUE })}
${mid(165, 222, "the lines run around the corner", { c: MUT, s: 14 })}${mid(495, 222, "a crack runs between two layers", { c: MUT, s: 14 })}`,
      "The thin lines show how the plastic was laid down. Turn the part so that the load goes along them.", [[0, 0, 330, 236], [330, 0, 330, 236]])
  });
})();
