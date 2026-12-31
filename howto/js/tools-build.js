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
      "The thin lines show how the plastic was laid down. Turn the part so that the load goes along them.", [[0, 0, 330, 236], [330, 0, 330, 236]]),
    /* ---------- Hands-on electronics ---------- */
    "el-crimp": fig(680, 250, "A good crimp holds the coat and the bare wire. A bad one holds only one of them", `
${[0, 340].map((o, i) => { const good = !i; const cx = good ? 118 : 84; return mid(o + 170, 28, good ? "Good" : "Bad", { b: 700, s: 18, c: good ? L : RED })
  + re(o + 14, 92, cx, 34, { r: 4, f: "#8f2f2a", c: "#c4534b" }) + [98, 105, 112, 119].map(y => pa(`M${o + 14 + cx} ${y}H${o + (good ? 206 : 184)}`, { c: "#e6a35a", w: 4 })).join("")
  + pa(`M${o + 100} 134H${o + 306}V84H${o + 226}V134`, { f: BOX, c: INK }) + re(o + 100, 86, 32, 46, { r: 3, f: "#55554f", c: L }) + re(o + 156, 86, 36, 46, { r: 3, f: "#55554f", c: BLUE })
  + mid(o + 116, 160, "back wings", { c: L, s: 14 }) + mid(o + 210, 160, "front wings", { c: BLUE, s: 14 })
  + mid(o + 170, 200, good ? "back wings hold the coat," : "back wings hold bare wire,", { s: 14 }) + mid(o + 170, 220, good ? "front wings hold bare wire" : "so every pull bends the threads", { s: 14 }); }).join("")}`,
      "The contact seen from above. The back wings take the pull. The front wings carry the current.", [[0, 0, 340, 240], [340, 0, 340, 240]]),

    "el-solder": fig(680, 250, "Join two wires: tube on first, heat the wire from below, then shrink the tube over the joint", `${arr("es")}
${mid(170, 28, "Heat the wire", { b: 700 })}${re(20, 96, 100, 24, { r: 4, f: "#8f2f2a", c: "#c4534b" })}${re(222, 96, 100, 24, { r: 4, f: "#8f2f2a", c: "#c4534b" })}${pa("M120 104H206M136 112H222M120 116H200", { c: "#e6a35a", w: 5 })}
${re(28, 90, 46, 36, { r: 4, f: "none", c: L })}${mid(52, 80, "tube", { c: L, s: 14 })}${pa("M171 122L196 176L212 170L182 120Z", { f: "#55554f", c: INK })}${tx(216, 180, "iron, below", { s: 14 })}${pa("M172 100L214 58", { c: "#d8d8d2", w: 5 })}${tx(220, 62, "solder, on the wire", { s: 13 })}
${mid(170, 222, "the wire melts the solder, not the iron", { c: MUT, s: 14 })}
${mid(510, 28, "Then cover it", { b: 700 })}${re(360, 96, 100, 24, { r: 4, f: "#8f2f2a", c: "#c4534b" })}${re(560, 96, 100, 24, { r: 4, f: "#8f2f2a", c: "#c4534b" })}${re(440, 90, 140, 36, { r: 8, f: "#2d330d", c: L })}${mid(510, 113, "heat shrink", { c: L, s: 14 })}${ar("es", "M510 176V134", RED)}${mid(510, 194, "warm air, all around", { c: RED, s: 14 })}
${mid(510, 222, "the tube covers the coat on both sides", { c: MUT, s: 14 })}`,
      "Slide the tube on before you solder, and keep it far away from the heat.", [[0, 0, 340, 240], [340, 0, 340, 240]]),

    "el-meter": fig(680, 270, "A multimeter: black lead in COM, red lead in V, and the three settings to use", `
${mid(170, 28, "The leads", { b: 700 })}${re(40, 44, 260, 190, { r: 16 })}${[[90, "10A", RED], [170, "COM", INK], [250, "V Ω", L]].map(h => ci(h[0], 110, 18, { f: BG, c: h[2], w: 4 }) + mid(h[0], 82, h[1], { b: 700, c: h[2] })).join("")}
${pa("M78 98L102 122M102 98L78 122", { c: RED, w: 5 })}${pa("M170 110V214", { c: "#8c8c86", w: 7 })}${pa("M250 110V214", { c: "#d2453c", w: 7 })}${tx(180, 176, "black", { s: 14 })}${tx(204, 206, "red", { s: 14, c: "#ff8b83" })}${mid(170, 256, "never use the 10A hole here", { c: RED, s: 14 })}
${mid(510, 28, "Three settings", { b: 700 })}${[["V ⎓", "volts: power on", L], ["•)))", "beep: power off", BLUE], ["Ω", "ohms: power off", BLUE]].map((r, i) => re(366, 48 + i * 64, 74, 50, { c: r[2] }) + mid(403, 80 + i * 64, r[0], { b: 700, s: 18 }) + tx(454, 79 + i * 64, r[1], { s: 16 })).join("")}`,
      "The places of the holes and signs differ from meter to meter. Read the words, not the position.", [[0, 0, 340, 266], [340, 0, 340, 250]]),

    "el-swap": fig(680, 250, "Swap test: change the cables between two motors and see where the fault goes", `
${[0, 340].map((o, i) => mid(o + 170, 28, i ? "After: cables swapped" : "Before", { b: 700 })
  + re(o + 20, 60, 70, 130, {}) + mid(o + 55, 130, "hub", {}) + ci(o + 270, 86, 26, { f: BOX, c: i ? RED : L }) + mid(o + 270, 91, "A", { b: 700 }) + ci(o + 270, 164, 26, { f: BOX, c: i ? L : RED }) + mid(o + 270, 169, "B", { b: 700 })
  + pa(`M${o + 90} 86H${o + 244}`, { c: i ? BLUE : INK, w: 6 }) + pa(`M${o + 90} 164H${o + 244}`, { c: i ? INK : BLUE, w: 6 })
  + mid(o + 166, 74, i ? "blue cable" : "white cable", { s: 14, c: i ? BLUE : INK }) + mid(o + 166, 152, i ? "white cable" : "blue cable", { s: 14, c: i ? INK : BLUE })
  + mid(o + 170, 222, i ? "now A stops: the blue cable is bad" : "B does not turn", { c: RED, s: 15 })).join("")}`,
      "The fault went with the blue cable, so both motors and both ports are fine.", [[0, 0, 340, 240], [340, 0, 340, 240]]),

    "el-plan": fig(640, 340, "Example wiring plan: battery, switch and two hubs in red, motors in lime, servo and sensor in blue", `
${re(70, 20, 340, 300, { f: "none", c: LINE, r: 10 })}
${re(90, 240, 80, 56, { c: RED })}${mid(130, 273, "battery", { s: 14 })}${re(196, 250, 66, 36, { c: RED })}${mid(229, 273, "switch", { s: 14 })}
${re(196, 160, 100, 60, {})}${mid(246, 186, "Control", { s: 14 })}${mid(246, 204, "Hub", { s: 14 })}${re(196, 66, 100, 60, {})}${mid(246, 92, "Expansion", { s: 14 })}${mid(246, 110, "Hub", { s: 14 })}
${pa("M170 268H196M229 250V220M229 160V126", { c: RED, w: 4 })}
${[[82, 40, "LF"], [354, 40, "RF"], [82, 176, "LB"], [354, 176, "RB"]].map(p => re(p[0], p[1], 44, 34, { c: L }) + mid(p[0] + 22, p[1] + 22, p[2], { b: 700, s: 14 })).join("")}
${pa("M126 193H196M296 193H354M126 57H150V176H196M354 57H330V176H296", { c: L, w: 3 })}
${re(346, 104, 58, 30, { c: BLUE })}${mid(375, 124, "STOP", { s: 13 })}${re(330, 250, 66, 32, { c: BLUE })}${mid(363, 271, "CLAW", { s: 13 })}${pa("M296 108H346", { c: BLUE, w: 3 })}${pa("M280 220V266H330", { c: BLUE, w: 3 })}
${tx(430, 60, "red: power", { c: RED })}${tx(430, 86, "lime: motors", { c: L })}${tx(430, 112, "blue: servo, sensor", { c: BLUE })}${tx(430, 160, "battery, switch, hub,", {})}${tx(430, 180, "second hub:", {})}${tx(430, 200, "one line, no way around", {})}`,
      "A simplified example, not our robot. Port numbers belong in the table next to it. The data cable between the hubs is not drawn.", [[62, 12, 356, 316]], "Red: power, from the battery through the switch to the hub and the second hub. Lime: motors. Blue: a servo and a sensor."),

    "el-relief": fig(680, 220, "A tie 1 to 2 inches from the plug takes the pull. Without it the plug takes the pull", `${arr("er")}
${[0, 340].map((o, i) => mid(o + 170, 28, i ? "No strain relief" : "Strain relief", { b: 700, c: i ? RED : L }) + re(o + 20, 60, 60, 90, {}) + mid(o + 50, 110, "hub", { s: 14 }) + re(o + 80, 92, 28, 26, { f: "#55554f", c: INK, r: 3 })).join("")}
${pa("M108 105C130 132 150 132 176 106H290", { c: BLUE, w: 6 })}${re(170, 88, 12, 36, { r: 2, f: L, c: L })}${re(120, 128, 170, 14, { r: 0 })}${mid(214, 160, "frame", { c: MUT, s: 14 })}${ar("er", "M110 72H174", L, 1)}${mid(150, 62, "1 to 2 in", { c: L, s: 14 })}${ar("er", "M262 84H314", MUT)}${tx(272, 74, "pull", { c: MUT, s: 14 })}${mid(170, 200, "the tie takes the pull", { c: L, s: 14 })}
${pa("M448 105H630", { c: BLUE, w: 6 })}${ar("er", "M602 84H654", MUT)}${tx(612, 74, "pull", { c: MUT, s: 14 })}${pa("M434 78L444 88M456 78L450 88", { c: RED, w: 4 })}${mid(510, 200, "the plug takes the pull", { c: RED, s: 14 })}`,
      "Leave a little slack between the tie and the plug, so that you can still unplug it.", [[0, 0, 340, 214], [340, 0, 340, 214]]),

    "el-static": fig(680, 270, "A hub on plastic, more than 10 millimetres from the frame, with an approved resistive strap", `${arr("et")}
${mid(170, 28, "Risky", { b: 700, c: RED, s: 18 })}${re(30, 190, 280, 26, { r: 0, f: "#55554f", c: INK })}${mid(170, 209, "metal frame", { s: 14 })}${re(90, 128, 120, 60, {})}${mid(150, 163, "hub", {})}${re(210, 150, 28, 20, { r: 3, f: "#3b3b37", c: INK })}${pa("M242 166L252 172L246 178L258 188", { c: RED, w: 4 })}${tx(260, 166, "spark", { c: RED, s: 14 })}${mid(170, 248, "right on the metal, plug close to it", { c: MUT, s: 14 })}
${mid(510, 28, "Better", { b: 700, c: L, s: 18 })}${re(370, 190, 280, 26, { r: 0, f: "#55554f", c: INK })}${mid(560, 209, "metal frame", { s: 14 })}${re(400, 146, 180, 14, { r: 2, f: "#2d330d", c: L })}${re(416, 160, 14, 30, { r: 0, f: "#2d330d", c: L })}${re(550, 160, 14, 30, { r: 0, f: "#2d330d", c: L })}${re(430, 84, 110, 60, {})}${mid(485, 119, "hub", {})}${tx(588, 140, "plastic", { c: L, s: 14 })}
${ar("et", "M488 164V186", BLUE, 1)}${tx(498, 180, "gap", { c: BLUE, s: 13 })}${pa("M430 100H384V190", { c: BLUE, w: 4 })}${re(375, 126, 18, 34, { r: 3, f: BG, c: BLUE })}${tx(352, 74, "approved strap", { c: BLUE, s: 14 })}${mid(510, 248, "plastic below, gap over 10 mm, strap", { c: MUT, s: 14 })}`,
      "The box in the strap is its resistor. Only the three straps in the table are legal (R605).", [[0, 0, 340, 260], [340, 0, 340, 260]]),

    "el-sag": fig(660, 260, "Example of voltage during a hard drive: a healthy battery drops a little, a tired one a lot", `
${pa("M70 30V210H640", { c: LINE })}${[[13, 48], [11, 108], [9, 168]].map(v => pa(`M70 ${v[1]}H640`, { c: "#33332f", w: 1 }) + tx(20, v[1] + 5, v[0] + " V", { s: 14, c: MUT })).join("")}
${pa("M70 44H190C204 46 206 92 220 94L300 90C340 98 380 94 430 98C444 96 448 54 462 52H630", { c: L, w: 4 })}${pa("M70 48H190C204 52 206 146 220 150L300 140C340 156 380 148 430 156C444 152 448 70 470 64H630", { c: RED, w: 4 })}
${tx(310, 80, "healthy battery", { c: L })}${tx(310, 184, "tired battery", { c: RED })}${mid(130, 232, "rest", { c: MUT })}${mid(325, 232, "hard driving", { c: MUT })}${mid(550, 232, "rest", { c: MUT })}`,
      "Both look the same at rest. An example drawn by us, not a measurement.", [[10, 20, 424, 226]]),

    "el-i2c": fig(680, 250, "Two sensors with the same address clash on one bus and work on two buses", `
${mid(170, 28, "One port: they clash", { b: 700, c: RED })}${re(16, 80, 70, 100, {})}${mid(51, 135, "hub", {})}${pa("M86 130H170M170 94V166M170 94H200M170 166H200", { c: BLUE, w: 4 })}${mid(126, 120, "bus 1", { c: BLUE, s: 14 })}
${mid(510, 28, "Two ports: both work", { b: 700, c: L })}${re(356, 80, 70, 100, {})}${mid(391, 135, "hub", {})}${pa("M426 94H540M426 166H540", { c: BLUE, w: 4 })}${mid(482, 84, "bus 1", { c: BLUE, s: 14 })}${mid(482, 156, "bus 2", { c: BLUE, s: 14 })}
${[[200, 0], [540, 1]].map(p => [70, 142].map(y => re(p[0], y, 122, 48, { c: p[1] ? L : RED }) + mid(p[0] + 61, y + 21, "colour sensor", { s: 14 }) + mid(p[0] + 61, y + 39, "address 5", { s: 14, c: MUT })).join("")).join("")}
${mid(170, 224, "both answer at the same time", { c: RED, s: 14 })}${mid(510, 224, "each one has its own street", { c: L, s: 14 })}`,
      "Address 5 is only an example number. The real one is in the sensor's data sheet.", [[0, 0, 340, 240], [340, 0, 340, 240]]),
    /* ---------- Motors and servos ---------- */
    "mo-curve": fig(680, 300, "Motor curve: speed falls and current rises with load. Power is highest at about half of the stall torque", `
${pa("M50 40V230H350", { c: LINE })}${pa("M50 60L340 230", { c: L, w: 4 })}${pa("M50 226L340 70", { c: RED, w: 4 })}${pa("M50 230Q195 10 340 230", { c: BLUE, w: 4 })}${pa("M195 34V230", { c: MUT, w: 1, d: "5 5" })}
${tx(60, 52, "speed", { c: L })}${tx(278, 66, "current", { c: RED })}${mid(195, 26, "half load: most power", { c: BLUE, s: 14 })}${tx(50, 252, "no load", { c: MUT, s: 14 })}${tx(296, 252, "stall", { c: MUT, s: 14 })}${mid(195, 276, "more load to this side", { c: MUT, s: 14 })}
${tx(390, 60, "Where to work", { b: 700 })}${re(390, 80, 270, 44, { c: L })}${tx(404, 107, "up to 1/4: cool and quick", { c: L })}${re(390, 136, 270, 44, { c: BLUE })}${tx(404, 163, "about 1/2: only for a moment", { c: BLUE })}${re(390, 192, 270, 44, { c: RED })}${tx(404, 219, "near stall: heat, no movement", { c: RED, s: 15 })}`,
      "Simplified, with straight lines. The maker's test curves bend a little.", [[30, 6, 340, 280], [380, 36, 290, 214]]),

    "mo-current": fig(660, 260, "Example of motor current: a short peak at the start is normal, a high current that stays is a jam", `
${pa("M50 30V210H640", { c: LINE })}${pa("M50 206H90C96 60 104 60 116 90C130 150 140 164 170 166H360C376 160 380 74 396 70H560", { c: L, w: 4 })}${pa("M50 110H640", { c: RED, w: 2, d: "7 6" })}
${tx(540, 102, "your limit", { c: RED, s: 14 })}${mid(112, 46, "start: normal", { c: MUT, s: 14 })}${mid(250, 152, "running", { s: 14 })}${mid(470, 56, "stays high: jam", { c: L, s: 14 })}${tx(56, 24, "amps", { c: MUT, s: 14 })}${mid(200, 236, "time", { c: MUT, s: 14 })}${mid(500, 236, "time", { c: MUT, s: 14 })}`,
      "An example drawn by us, not a measurement.", [[40, 6, 290, 240], [330, 6, 320, 240]]),

    "sv-range": fig(680, 220, "The Servo type sends 600 to 2400 microseconds. The Full Range type sends 500 to 2500", `
${[[0, "Servo", 600, 2400, "about 270 degrees", BLUE], [340, "Full Range Servo", 500, 2500, "300 degrees", L]].map(q => { const o = q[0], X = u => o + 30 + (u - 500) * 0.14; return mid(o + 170, 30, q[1], { b: 700, c: q[5] })
  + re(o + 30, 70, 280, 34, { r: 4 }) + re(X(q[2]), 70, X(q[3]) - X(q[2]), 34, { r: 4, f: "#2d330d", c: q[5], w: 3 }) + mid(o + 170, 93, q[4], { b: 700 })
  + tx(o + 24, 60, q[2] + " µs", { s: 14, c: MUT }) + tx(o + 262, 60, q[3] + " µs", { s: 14, c: MUT }) + tx(o + 30, 130, "position 0", { s: 14 }) + tx(o + 240, 130, "position 1", { s: 14 }) + mid(o + 170, 170, o ? "the whole angle" : "both ends are cut off", { c: MUT, s: 14 }); }).join("")}`,
      "For a servo that turns 300 degrees from 500 to 2500 microseconds. The grey box is everything it can do.", [[0, 6, 340, 184], [340, 6, 340, 184]]),

    "sv-power": fig(680, 260, "Two servos that stall at 2.5 amps on one pair ask for too much. On two pairs and two hubs it is better", `
${[[0, "One pair: too much", RED], [340, "Spread out: better", L]].map(q => { const o = q[0]; return mid(o + 170, 28, q[1], { b: 700, c: q[2] })
  + [0, 1].map(i => re(o + 20, 50 + i * 88, 96, 72, {}) + mid(o + 68, 82 + i * 88, i ? "Expansion" : "Control", { s: 14 }) + mid(o + 68, 102 + i * 88, "Hub", { s: 14 })).join(""); }).join("")}
${[60, 100].map(y => pa(`M116 ${y + 10}H200`, { c: RED, w: 4 }) + re(200, y - 8, 120, 34, { c: RED }) + mid(260, y + 14, "servo, 2.5 A", { s: 14 })).join("")}${mid(206, 176, "nothing here", { c: MUT, s: 14 })}
${[70, 160].map(y => pa(`M456 ${y + 10}H540`, { c: L, w: 4 }) + re(540, y - 8, 120, 34, { c: L }) + mid(600, y + 14, "servo, 2.5 A", { s: 14 })).join("")}
${mid(170, 244, "5 A on a pair made for 2 A", { c: RED, s: 14 })}${mid(510, 244, "half the load for each hub", { c: L, s: 14 })}`,
      "If both stall. One servo that stalls at 2.5 A is still above the 2 A of its pair, so do not let it push for long.", [[0, 6, 340, 248], [340, 6, 340, 248]]),

    "sv-link": fig(680, 270, "An arm screwed on the servo breaks it. An arm with its own pivot, pushed by a link, protects it", `
${mid(170, 28, "Arm on the horn", { b: 700, c: RED })}${re(50, 120, 90, 60, {})}${mid(95, 156, "servo", {})}${pa("M95 118L300 70", { c: INK, w: 12 })}${ci(95, 118, 10, { f: BG, c: RED, w: 4 })}${pa("M300 128V92", { c: RED, w: 4 })}${pa("M292 100L300 88L308 100", { c: RED, w: 4 })}${tx(250, 148, "a hit", { c: RED, s: 14 })}${mid(170, 226, "every hit goes into the teeth", { c: RED, s: 14 })}
${mid(510, 28, "Own pivot and a link", { b: 700, c: L })}${re(364, 150, 90, 56, {})}${mid(409, 190, "servo", {})}${pa("M410 158L440 118", { c: L, w: 8 })}${ci(410, 158, 7, { f: BG, c: L, w: 3 })}${pa("M440 118L548 129", { c: BLUE, w: 6 })}${ci(440, 118, 5, { f: BG, c: BLUE, w: 3 })}${pa("M500 170L640 50", { c: INK, w: 12 })}${ci(548, 129, 5, { f: BG, c: BLUE, w: 3 })}${ci(500, 170, 10, { f: BG, c: L, w: 4 })}
${tx(516, 184, "pivot on a bearing", { c: L, s: 14 })}${tx(480, 108, "link", { c: BLUE, s: 14 })}${mid(510, 236, "the bearing carries the arm", { c: L, s: 14 })}`,
      "Simplified. Add a spring in the link and it is also a servo saver.", [[0, 6, 340, 236], [340, 6, 340, 244]]),
    /* ---------- Sensors ---------- */
    "se-home": fig(680, 270, "Mount the switch next to a hard stop, then go fast to the switch, back off and come back slowly", `${arr("sh")}
${mid(170, 28, "Where it sits", { b: 700 })}${re(40, 50, 26, 170, { r: 0, f: "#55554f", c: INK })}${re(66, 84, 130, 36, { r: 3, c: L })}${mid(131, 107, "moving part", { s: 14 })}${ar("sh", "M131 126V158", L)}${re(66, 196, 70, 24, { r: 0, f: "#55554f", c: INK })}${mid(101, 213, "stop", { s: 14 })}${re(152, 184, 60, 36, { r: 3, c: BLUE })}${re(172, 174, 20, 10, { r: 2, f: BLUE, c: BLUE })}${tx(220, 206, "switch", { c: BLUE, s: 14 })}${pa("M152 220H212M66 220H40", { c: INK })}${mid(170, 250, "switch first, then the metal stop", { c: MUT, s: 14 })}
${mid(510, 28, "Touch it twice", { b: 700 })}${pa("M360 206H660", { c: BLUE, w: 3 })}${tx(590, 226, "switch", { c: BLUE, s: 14 })}${ar("sh", "M410 66V196", RED)}${mid(410, 54, "1 fast", { c: RED })}${ar("sh", "M500 200V130", INK)}${mid(500, 116, "2 back", {})}${ar("sh", "M590 130V196", L)}${mid(590, 116, "3 slow", { c: L })}${mid(510, 250, "only touch 3 sets zero", { c: L, s: 14 })}`,
      "Not to scale. The switch changes a few millimetres before the part reaches the stop.", [[0, 6, 340, 256], [340, 6, 340, 256]]),

    "se-wall": fig(680, 270, "Two distance sensors: the same distance means straight, different distances mean the robot is turned", `
${[0, 340].map((o, i) => mid(o + 170, 28, i ? "Turned to the right" : "Straight", { b: 700, c: i ? RED : L }) + pa(`M${o + 40} 50H${o + 300}`, { c: INK, w: 6 }) + tx(o + 304, 55, "", {})).join("")}
${re(110, 150, 120, 80, {})}${mid(170, 196, "robot", {})}${ci(122, 150, 6, { f: L, c: L })}${ci(218, 150, 6, { f: L, c: L })}${pa("M122 142V56M218 142V56", { c: L, w: 3, d: "7 6" })}${tx(76, 106, "20", { c: L })}${tx(230, 106, "20", { c: L })}
<g transform="rotate(12 510 190)">${re(450, 150, 120, 80, {})}${mid(510, 196, "robot", {})}${ci(462, 150, 6, { f: L, c: L })}${ci(558, 150, 6, { f: L, c: L })}</g>${pa("M471 134L488 56M565 154L586 56", { c: RED, w: 3, d: "7 6" })}${tx(444, 100, "20", { c: RED })}${tx(588, 112, "24", { c: RED })}
${mid(170, 256, "both the same", { c: MUT, s: 14 })}${mid(510, 262, "right is further: turn left", { c: MUT, s: 14 })}`,
      "Seen from above, numbers in cm. The white line is the wall. Example numbers.", [[0, 6, 340, 262], [340, 6, 340, 262]]),

    "se-count": fig(680, 230, "A beam through the middle of two touching balls sees no gap. Near the edge it sees the gap", `
${[0, 340].map((o, i) => mid(o + 170, 28, i ? "Near the edge: two balls" : "Middle: one long ball", { b: 700, c: i ? L : RED }) + ci(o + 120, 110, 50, { f: "#2d330d", c: L }) + ci(o + 220, 110, 50, { f: "#2d330d", c: L }) + pa(`M${o + 30} ${i ? 76 : 110}H${o + 310}`, { c: i ? BLUE : RED, w: 3, d: "8 6" })).join("")}
${re(504, 68, 12, 16, { r: 2, f: "none", c: INK })}${mid(510, 50, "gap", { s: 14 })}${pa("M510 54V66", { w: 2 })}${ci(170, 110, 7, { f: "none", c: RED })}${mid(170, 190, "they touch here: no gap", { c: RED, s: 14 })}${mid(510, 190, "the beam gets through", { c: L, s: 14 })}`,
      "The dashed line is the place where the beam crosses the path, drawn along the way the balls move.", [[0, 6, 340, 204], [340, 6, 340, 204]]),
    /* ---------- Build projects ---------- */
    "pr-height": fig(340, 300, "Heights to scale: 18 inch start size, 29 inch limit, FLOWER top at 21.5 inches, CELL opening at 53.5 inches", `
${pa("M14 262H326", { c: INK, w: 3 })}${mid(170, 288, "top of the tiles", { c: MUT, s: 14 })}
${re(20, 146, 96, 116, { f: "none", c: RED, d: "7 6" })}${re(26, 190, 72, 72, { c: L })}${mid(62, 232, "robot", { c: L })}${tx(20, 138, "29 in limit", { c: RED, s: 14 })}
${pa("M150 262V176.0 M170 262V176.0", { c: BLUE, w: 3 })}${pa("M146 176.0H174", { c: BLUE, w: 4 })}${tx(136, 168.0, "21.5 in", { c: BLUE, s: 14 })}
${tx(178, 236, "FLOWER", { c: BLUE, s: 14 })}
${pa("M236 48.0H316", { c: L, w: 4 })}${pa("M276 48.0V262", { c: L, w: 2, d: "4 6" })}${mid(276, 38.0, "53.5 in", { c: L, b: 700 })}${tx(236, 100, "CELL", { c: L, s: 14 })}`,
      "To scale. The CELL line is the bottom edge of the opening when the CELL is up. Launch only: it is far above the size limit.", [[0, 6, 340, 288]]),

    "pr-arm": fig(680, 270, "An arm is heaviest straight out and lightest straight up. Hard stops end its turn", `${arr("pa")}
${mid(170, 28, "Same arm, other load", { b: 700 })}${ci(110, 200, 9, { f: INK, c: INK })}${pa("M110 200H250", { c: RED, w: 7 })}${ci(256, 200, 12, { f: RED, c: RED })}${ar("pa", "M256 214V246", RED)}${tx(172, 188, "full load", { c: RED, s: 14 })}${pa("M110 200L209 101", { c: BLUE, w: 7 })}${ci(213, 97, 12, { f: BLUE, c: BLUE })}${tx(232, 102, "70 %", { c: BLUE, s: 14 })}${pa("M110 200V66", { c: L, w: 7 })}${ci(110, 60, 12, { f: L, c: L })}${tx(20, 66, "almost 0", { c: L, s: 14 })}
${mid(510, 28, "Metal ends the turn", { b: 700 })}${pa("M560 158A92 92 0 0 0 440 118", { c: MUT, d: "6 6" })}${re(400, 210, 220, 26, { r: 3 })}${mid(510, 228, "robot", { s: 14 })}${ci(490, 196, 9, { f: INK, c: INK })}${pa("M490 196L570 164", { c: BLUE, w: 7 })}${pa("M490 196L440 124", { c: BLUE, w: 7 })}${re(584, 160, 16, 50, { r: 2, f: "#55554f", c: L })}${re(404, 120, 16, 90, { r: 2, f: "#55554f", c: L })}${mid(592, 150, "stop", { c: L, s: 14 })}${mid(412, 110, "stop", { c: L, s: 14 })}${mid(510, 258, "R105: not only in the code", { c: MUT, s: 14 })}`,
      "The load follows the cosine of the angle. The code for holding uses the same rule.", [[0, 6, 340, 256], [340, 6, 340, 260]]),

    "pr-shot": fig(340, 290, "Example shot: 60 inches away, 60 degrees up, into the CELL opening above 53.5 inches", `
${pa("M14 232H326", { c: INK, w: 3 })}${re(24, 190, 46, 42, { c: L })}${mid(47, 217, "robot", { c: L, s: 14 })}
${pa("M60.0 190.0L67.5 177.3L75.0 165.2L82.5 153.7L90.0 142.9L97.5 132.6L105.0 122.9L112.5 113.9L120.0 105.4L127.5 97.5L135.0 90.3L142.5 83.6L150.0 77.6L157.5 72.1L165.0 67.3L172.5 63.0L180.0 59.4L187.5 56.4L195.0 53.9L202.5 52.1L210.0 50.9L217.5 50.3L225.0 50.2L232.5 50.8L240.0 52.0", { c: L, w: 3, d: "7 6" })}${ci(60, 190, 5, { f: L, c: L })}${tx(88, 184, "60°", { c: L })}
${pa("M218 71.5L262 71.5L262 34", { c: BLUE, w: 4 })}${tx(272, 58, "CELL", { c: BLUE, s: 14 })}${pa("M262 78V232", { c: BLUE, w: 2, d: "4 6" })}${tx(270, 150, "53.5 in", { c: BLUE, s: 14 })}${pa("M60 244V256M240 244V256M60 250H240", { c: MUT, w: 2 })}${mid(150, 274, "60 in", { c: MUT, s: 14 })}`,
      "Heights and distance to scale, without air. The CELL is only shown as two lines.", [[0, 6, 340, 280]]),

    "pr-index": fig(680, 260, "The sensor sits before the wheel, more than the stopping distance and less than one ball away", `${arr("pi")}
${[0, 340].map((o, i) => mid(o + 170, 28, i ? "Feed: the wheel has it" : "Wait: ball 1 is ready", { b: 700, c: i ? L : INK }) + pa(`M${o + 16} 170H${o + 324}`, { c: MUT, w: 3 }) + ci(o + 286, 92, 40, { c: BLUE, f: "none", w: 3 }) + mid(o + 286, 97, "wheel", { c: BLUE, s: 14 }) + pa(`M${o + 190} 84V170`, { c: RED, w: 3, d: "7 5" }) + mid(o + 190, 76, "beam", { c: RED, s: 14 })).join("")}
${ci(161, 139, 30, { f: "#2d330d", c: L })}${mid(161, 144, "1", { c: L })}${ci(97, 139, 30, { f: "#2d330d", c: L })}${mid(97, 144, "2", { c: L })}
${ci(564, 139, 30, { f: "#2d330d", c: L })}${mid(564, 144, "1", { c: L })}${ci(486, 139, 30, { f: "#2d330d", c: L })}${mid(486, 144, "2", { c: L })}
${pa("M190 178V194M256 178V194M190 186H256", { c: INK, w: 2 })}${mid(223, 214, "this distance", { s: 14 })}${mid(170, 244, "it does not touch the wheel", { c: MUT, s: 14 })}${mid(510, 214, "beam is free again: belt stops", { s: 14 })}${mid(510, 244, "ball 2 waits", { c: MUT, s: 14 })}`,
      "Seen from the side, not to scale. Balls move toward the wheel.", [[0, 6, 340, 250], [340, 6, 340, 250]]),

    "pr-field": fig(340, 330, "An idea for a quarter field of nine tiles with a target at one corner", `
${[0, 1, 2].map(a => [0, 1, 2].map(b => re(50 + a * 80, 44 + b * 80, 80, 80, { r: 0, c: LINE })).join("")).join("")}
${pa("M50 44V284H290", { c: INK, w: 6 })}${mid(170, 30, "72 in (3 tiles)", { c: MUT, s: 14 })}
${pa("M250 44L290 84", { c: L, w: 7 })}${tx(196, 78, "target", { c: L, b: 700 })}
${ci(62, 164, 10, { c: BLUE, w: 4 })}${tx(80, 169, "FLOWER", { c: BLUE, s: 14 })}
${re(108, 196, 60, 60, { c: INK })}${mid(138, 231, "robot", { s: 14 })}${pa("M160 192L250 82", { c: L, w: 3, d: "7 6" })}
${mid(170, 312, "boards on two sides", { c: MUT, s: 14 })}`,
      "One idea, not an official layout. The target stands where the middle of the full field would be. Exact places are in the official setup guide.", [[0, 10, 340, 312]]),

    /* ---------- autonomous and driving ---------- */
    "bb-turn": fig(340, 350, "BIOBUZZ field from above: the red things on the left are in the opposite place of the blue things on the right, turned by 180 degrees", `${arr("bt")}
${re(50, 50, 240, 240, { r: 0, c: INK, w: 3 })}${[1, 2, 3, 4, 5].map(i => pa(`M${50 + i * 40} 50V290M50 ${50 + i * 40}H290`, { c: LINE, w: 1 })).join("")}
${re(50, 90, 20, 40, { r: 0, c: RED, f: "#3a1414" })}${re(270, 210, 20, 40, { r: 0, c: BLUE, f: "#12264a" })}
${pa("M52 288H88", { c: RED, w: 7 })}${pa("M252 52H288", { c: BLUE, w: 7 })}
${[[130, 54], [286, 130], [54, 210], [210, 286]].map(p => ci(p[0], p[1], 6, { c: INK, f: "#000", w: 3 })).join("")}
${re(131, 132, 36, 74, { c: RED, f: BG })}${re(173, 134, 36, 74, { c: BLUE, f: BG })}
${re(92, 252, 34, 34, { c: RED, f: BG })}${ar("bt", "M109 268V228", RED)}${re(214, 54, 34, 34, { c: BLUE, f: BG })}${ar("bt", "M231 72V112", BLUE)}
${mid(170, 28, "blue GARDEN is at the top", { c: BLUE, s: 14 })}${mid(170, 318, "red GARDEN is at the bottom", { c: RED, s: 14 })}
${tx(76, 115, "red zone", { c: RED, s: 14 })}${tx(264, 235, "blue zone", { c: BLUE, s: 14, a: "end" })}${mid(170, 342, "Turn the page: red and blue swap", { c: L, s: 14, b: 700 })}`,
      "Seen from above, after figure 9-2 of manual TU15. Zones are the LOADING ZONES, small circles are the FLOWERS, the long boxes in the middle are the HIVES. The two robots are only an example of a turned start.", [[0, 8, 340, 342]]),

    "goto-vec": fig(340, 330, "The arrow from the robot to the point is split into a part forward and a part left of the robot", `${arr("gv")}
${ar("gv", "M40 292V232", MUT)}${ar("gv", "M40 292H100", MUT)}${mid(40, 222, "x", { c: MUT })}${tx(106, 297, "to the right is minus y", { c: MUT, s: 14 })}
<g transform="rotate(-35 120 215)">${re(92, 187, 56, 56, { c: INK })}${pa("M112 197L120 187L128 197", { c: L, w: 3 })}</g>
${ar("gv", "M120 215L59 128", BLUE)}${ar("gv", "M120 215L224 142", BLUE)}${pa("M57 125L163 50L227 140", { c: LINE, w: 2, d: "6 5" })}${ar("gv", "M120 215L161 58", L)}${ci(163, 50, 8, { f: L, c: L })}${tx(178, 48, "the point", { c: L, b: 700 })}
${tx(10, 116, "forward", { c: BLUE, s: 14 })}${tx(236, 146, "right", { c: BLUE, s: 14 })}`,
      "Green: where to go, as the field sees it. Blue: the same way, as the robot sees it. The code finds the two blue arrows.", [[0, 8, 340, 300]]),

    "auto-budget": fig(340, 300, "Example time budget for 30 seconds: launch place 2.5, launch 4, first trip 9, second trip 9, park 3, left over 2.5 seconds", `
${[["Drive", 2.5, BLUE], ["Launch 4", 4, L], ["Trip 1", 9, BLUE], ["Trip 2", 9, BLUE], ["PARK", 3, L], ["Free", 2.5, MUT]].reduce((a, s, i) => { a.o += tx(12, 47 + i * 40, s[0], { s: 15 }) + re(90 + a.t * 7.6, 30 + i * 40, s[1] * 7.6, 24, { r: 3, c: s[2], f: "#26261f" }) + (s[1] > 5 ? mid(90 + (a.t + s[1] / 2) * 7.6, 47 + i * 40, s[1] + " s", { s: 14 }) : a.t > 15 ? tx(84 + a.t * 7.6, 47 + i * 40, s[1] + " s", { s: 14, a: "end" }) : tx(96 + (a.t + s[1]) * 7.6, 47 + i * 40, s[1] + " s", { s: 14 })); a.t += s[1]; return a; }, { t: 0, o: "" }).o}
${pa("M90 268H318M90 262V274M204 262V274M318 262V274", { c: MUT, w: 2 })}${mid(90, 291, "0", { s: 14, c: MUT })}${mid(204, 291, "15 s", { s: 14, c: MUT })}${mid(316, 291, "30 s", { s: 14, c: MUT })}`,
      "Example times, not measured on a robot. Put in your own.", [[0, 18, 340, 280]]),

    "drive-area": fig(340, 300, "The red alliance area beside the field with the loading zone on the wall", `${arr("da")}
${re(20, 40, 124, 220, { r: 0, c: RED, f: BG })}${mid(82, 30, "ALLIANCE AREA", { c: RED, s: 14 })}
${pa("M160 14V286", { c: INK, w: 6 })}${mid(246, 30, "FIELD", { c: MUT, s: 14 })}
${re(164, 50, 44, 72, { r: 0, c: RED, f: "#3a1414" })}${tx(216, 82, "LOADING", { c: RED, s: 14 })}${tx(216, 100, "ZONE", { c: RED, s: 14 })}
${ci(118, 86, 13, { f: L, c: L })}${tx(98, 91, "human", { a: "end", s: 14 })}
${ci(118, 150, 13, { c: L })}${tx(98, 155, "driver 1", { a: "end", s: 14 })}
${ci(118, 194, 13, { c: L })}${tx(98, 199, "driver 2", { a: "end", s: 14 })}
${ci(66, 230, 13, { c: BLUE })}${tx(86, 235, "coach", { s: 14 })}
${re(226, 160, 56, 56, { c: INK })}${mid(254, 193, "robot", { s: 14 })}${ar("da", "M242 156L212 126", L)}`,
      "One idea for red, seen from above and not to scale. Everybody stays inside the ALLIANCE AREA. Find the places that suit your team.", [[0, 8, 340, 286]]),

    "pin-rule": fig(680, 210, "Pinned against the wall: count to three. Then go back two feet for more than three seconds", `${arr("pr")}
${[0, 340].map((o, i) => mid(o + 170, 26, i ? "Clear: go back" : "PIN: 3 seconds at most", { b: 700, c: i ? L : RED }) + pa(`M${o + 40} 44V160`, { c: INK, w: 6 }) + re(o + 46, 72, 60, 60, { c: BLUE, f: BG }) + mid(o + 76, 107, "them", { s: 14 })).join("")}
${re(108, 72, 60, 60, { c: RED, f: BG })}${mid(138, 107, "you", { s: 14 })}${ar("pr", "M226 102H176", RED)}${mid(170, 190, "coach counts: one, two, clear", { s: 14 })}
${re(568, 72, 60, 60, { c: RED, f: BG })}${mid(598, 107, "you", { s: 14 })}${ar("pr", "M450 102H564", L, 1)}${mid(507, 90, "2 ft or more", { s: 14, c: L })}${mid(510, 190, "stay away longer than 3 seconds", { s: 14 })}`,
      "Seen from above, not to scale. The rule is G421 in manual TU15.", [[0, 6, 340, 200], [340, 6, 340, 200]]),

    /* ---------- events and awards ---------- */
    "pit-layout": fig(340, 330, "A pit from above: robot table in the middle, batteries and laptop at the back, tools at the side, visitors in front", `${arr("pt")}
${re(30, 34, 280, 240, { r: 0, c: INK, f: BG, d: 1 })}${mid(170, 24, "about 10 ft, sometimes less", { c: MUT, s: 14 })}
${re(42, 46, 92, 44, { c: BLUE })}${mid(88, 73, "Batteries", { c: BLUE, s: 14 })}${re(206, 46, 92, 44, { c: INK })}${mid(252, 73, "Laptop", { s: 14 })}
${re(42, 110, 54, 96, { c: INK })}${mid(69, 162, "Tools", { s: 14 })}
${re(126, 118, 90, 74, { c: L, w: 3 })}${mid(171, 160, "Robot", { c: L, b: 700 })}
${ci(111, 155, 9, { c: MUT })}${ci(230, 155, 9, { c: MUT })}${re(246, 110, 56, 96, { c: MUT })}${mid(274, 162, "Spares", { c: MUT, s: 14 })}
${re(60, 226, 110, 34, { c: INK })}${mid(115, 248, "Things to show", { s: 14 })}${ci(200, 243, 9, { f: L, c: L })}${tx(214, 248, "host", { c: L, s: 14 })}
${ar("pt", "M170 312V280", L)}${tx(182, 304, "visitors and judges", { c: MUT, s: 14 })}`,
      "One idea, not to scale. Grey circles are the two people who repair. The way in front stays free (E503).", [[0, 8, 340, 312]]),

    "award-map": fig(340, 270, "Inspire stands on three legs: the robot awards, the team awards and Think", `${arr("am")}
${re(110, 14, 120, 44, { c: L, w: 3 })}${mid(170, 42, "Inspire", { c: L, b: 700, s: 17 })}
${ar("am", "M66 112L128 62", MUT)}${ar("am", "M170 112V62", MUT)}${ar("am", "M274 112L212 62", MUT)}
${re(8, 116, 104, 140, { c: BLUE })}${mid(60, 138, "Robot", { c: BLUE, b: 700 })}${mid(60, 172, "Innovate", { s: 14 })}${mid(60, 200, "Control", { s: 14 })}${mid(60, 228, "Design", { s: 14 })}
${re(118, 116, 104, 140, { c: INK })}${mid(170, 138, "Paper", { b: 700 })}${mid(170, 172, "Think", { s: 14 })}
${re(228, 116, 104, 140, { c: RED })}${mid(280, 138, "Team", { c: RED, b: 700 })}${mid(280, 172, "Connect", { s: 14 })}${mid(280, 200, "Reach", { s: 14 })}${mid(280, 228, "Sustain", { s: 14 })}`,
      "Inspire needs one strong award from each side, and Think (table 6-2 in manual TU15).", [[0, 6, 340, 258]])
  });
})();
