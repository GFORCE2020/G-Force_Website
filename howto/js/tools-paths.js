/* Pictures and the step by step autonomous for the Road Runner and Pedro code guides. */
(function () {
  "use strict";
  const K = HTools.kit, L = K.L, INK = K.INK, MUT = "#a3a39a", BLUE = "#6ba6ff", BOX = "#23231f", LINE = "#6d6d65";
  const tx = (x, y, t, o) => { o = o || {}; return `<text x="${x}" y="${y}" fill="${o.c || INK}" font-size="${o.s || 15}" font-weight="${o.b || 500}" text-anchor="${o.a || "start"}">${t}</text>`; };
  const arr = id => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${L}"/></marker></defs>`;
  const ar = (id, d, c) => `<path d="${d}" fill="none" stroke="${c || L}" stroke-width="3" marker-end="url(#${id})"/>`;
  const bx = (x, y, w, h, a, b, on) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${on ? L : BOX}" stroke="${on ? L : LINE}"/>${tx(x + w / 2, y + (b ? h / 2 - 3 : h / 2 + 6), a, { a: "middle", b: 700, s: 16, c: on ? "#000" : INK })}${b ? tx(x + w / 2, y + h / 2 + 17, b, { a: "middle", s: 13.5, c: on ? "#000" : MUT }) : ""}`;
  const fig = (svg, cap) => `<figure class="fig" style="margin:22px 0">${svg}<figcaption>${cap}</figcaption></figure>`;

  /* launcher speed: it drops after each ball, and comes back */
  const wave = (() => {
    const X = t => 60 + t * 100, Y = v => 210 - v * 140; let d = `M${X(0)} ${Y(0)}`, v = 0;
    for (let t = 0; t <= 5.4; t += .02) { for (const s of [1.7, 2.9, 4.1]) if (Math.abs(t - s) < .01) v -= .26; v += (1 - v) * .02 * 2.6; d += `L${X(t).toFixed(1)} ${Y(v).toFixed(1)}`; }
    return `<rect x="60" y="${Y(1.06)}" width="540" height="${Y(.94) - Y(1.06)}" fill="${L}" opacity=".2"/>${[1.7, 2.9, 4.1].map((s, i) => `<line x1="${X(s)}" x2="${X(s)}" y1="48" y2="210" stroke="${LINE}" stroke-dasharray="5 5"/>${tx(X(s), 40, "ball " + (i + 1), { a: "middle", c: BLUE, b: 700 })}`).join("")}<path d="${d}" fill="none" stroke="${L}" stroke-width="3.5"/><path d="M60 40V210H606" fill="none" stroke="${LINE}" stroke-width="2"/>${tx(64, 232, "start", { c: MUT })}${tx(596, 232, "time", { c: MUT, a: "end" })}${tx(66, 62, "speed", { c: MUT })}${tx(594, Y(1) - 14, "fast enough", { c: L, a: "end", b: 700 })}`;
  })();

  window.HOWTO_FIGS = Object.assign(window.HOWTO_FIGS || {}, {
    shotwait: fig(`<svg viewBox="0 0 640 246" role="img" aria-label="Launcher speed drops after each ball and recovers">${wave}</svg>`, "The wheel slows down each time a ball takes energy from it. If you feed the next ball too early, that shot falls short. So the code waits until the speed is back in the green band. Drawing, not measured data."),
    linetest: fig(`<svg viewBox="0 0 640 210" role="img" aria-label="Drive 48 inches and back">${arr("pl")}<rect x="40" y="62" width="64" height="64" rx="9" fill="${BOX}" stroke="${INK}"/>${tx(72, 100, "start", { a: "middle", b: 700 })}<rect x="500" y="62" width="64" height="64" rx="9" fill="none" stroke="${LINE}" stroke-dasharray="6 5"/>${ar("pl", "M112 80H492")}${ar("pl", "M492 108H118", BLUE)}${tx(302, 68, "1. go 48 inches", { a: "middle", b: 700 })}${tx(302, 134, "2. come back", { a: "middle", b: 700 })}<rect x="52" y="70" width="64" height="64" rx="9" fill="none" stroke="#ff6b61" stroke-width="2.5"/><path d="M72 150V166M84 150V166M72 158H84" stroke="#ff6b61" stroke-width="2.5"/>${tx(96, 178, "3. this gap is the error", { c: "#ff6b61", b: 700 })}</svg>`, "Out and back. A perfect robot stops exactly where it began."),
    together: fig(`<svg viewBox="0 0 640 230" role="img" aria-label="One after the other compared with at the same time">${tx(20, 28, "One after the other", { b: 700, s: 17 })}${bx(20, 40, 250, 44, "drive")}${bx(276, 40, 170, 44, "speed up")}${bx(452, 40, 130, 44, "shoot", "", 1)}${tx(20, 128, "At the same time", { b: 700, s: 17 })}${bx(20, 140, 250, 34, "drive")}${bx(20, 180, 170, 34, "speed up")}${bx(276, 140, 130, 74, "shoot", "", 1)}${tx(426, 183, "time you win back", { c: L, b: 700 })}</svg>`, "The wheel can get fast while the robot drives. That is free time, in every cycle."),
    takeover: fig(`<svg viewBox="0 0 640 220" role="img" aria-label="Two modes: driver and automatic">${arr("pt")}${bx(20, 70, 200, 80, "Driver mode", "sticks move the robot", 1)}${bx(420, 70, 200, 80, "Automatic mode", "the path moves the robot")}${ar("pt", "M226 92H412")}${ar("pt", "M414 130H228", BLUE)}${tx(320, 80, "press A or X", { a: "middle", b: 700 })}${tx(320, 154, "finished, or", { a: "middle", b: 700 })}${tx(320, 174, "a stick is touched", { a: "middle", b: 700 })}</svg>`, "The robot is always in exactly one of these two modes. One variable remembers which."),
    actionrun: fig(`<svg viewBox="0 0 640 190" role="img" aria-label="How an action is called">${arr("pa")}${bx(20, 60, 170, 64, "Road Runner", "calls run()")}${bx(250, 60, 170, 64, "Your action", "does a tiny bit", 1)}${bx(490, 60, 130, 64, "Next action")}${ar("pa", "M194 92H244")}${ar("pa", "M424 92H484")}${ar("pa", "M335 56V22H105V54", BLUE)}${tx(220, 16, "true: call me again", { a: "middle", b: 700, c: BLUE })}${tx(455, 144, "false: I am done", { a: "middle", b: 700, c: L })}</svg>`, "An action never waits. It does a little, then says if it needs another turn. That is how two actions can run together."),
    commandrun: fig(`<svg viewBox="0 0 640 190" role="img" aria-label="How a command runs">${arr("pc")}${bx(20, 60, 150, 64, "setStart", "once")}${bx(236, 60, 170, 64, "setDone", "asked every loop", 1)}${bx(472, 60, 150, 64, "Next command")}${ar("pc", "M174 92H230")}${ar("pc", "M410 92H466")}${ar("pc", "M365 56V24H277V54", BLUE)}${tx(321, 18, "no: ask again", { a: "middle", b: 700, c: BLUE })}${tx(438, 144, "yes: finished", { a: "middle", b: 700, c: L })}</svg>`, "A command never waits. It starts once, then Ivy asks in every loop: are you done? That is how two commands can run together.")
  });

  /* ---------- walk through the match autonomous ---------- */
  const SPOT = { start: [36, 132, -90], score: [48, 96, -45], balls: [24, 72, 180], park: [60, 84, -90] };   // Pedro numbers, red
  const STEPS = [
    ["INIT", "start", 0, 0, "The robot stands still. You choose red or blue. The code tells the robot where it stands.", "drive.localizer.setPose(startSpot());", "follower.setPose(start);"],
    ["Drive and speed up", "score", 1, 0, "Two jobs at once: drive to the score spot, and get the launcher wheel fast.", ".afterTime(0, scorer.spinUp())\n.strafeToLinearHeading(scoreSpot().position, scoreSpot().heading)", "scorer.spinUp(),\ndrive(start, score),"],
    ["Shoot 3", "score", 1, 0, "Wait for the speed, push one ball, wait for the speed again. Three times.", ".stopAndAdd(scorer.shoot(3))", "scorer.shoot(3),"],
    ["Look at the clock", "score", 1, 0, "Is there time for one more trip? If not, skip it and go to park.", "if (!opModeIsActive() || timer.seconds() > LAST_CYCLE_START) break;", "conditional(() -> timer.seconds() < LAST_CYCLE_START, cycle(), instant(() -> { }))"],
    ["Collect", "balls", 1, 1, "Turn the intake on first, then drive to the balls. Wait a moment so they come in.", ".afterTime(0, scorer.intakeOn())\n.strafeToLinearHeading(ballsSpot().position, ballsSpot().heading)\n.waitSeconds(0.3)", "scorer.intakeOn(),\ndrive(score, balls),\nwaitMs(300),"],
    ["Bring them back", "score", 1, 0, "Drive back. The intake runs half a second longer, so the last ball cannot fall out.", ".afterTime(0.5, scorer.intakeOff())\n.strafeToLinearHeading(scoreSpot().position, scoreSpot().heading)", "parallel(\n    drive(balls, score),\n    sequential(waitMs(500), scorer.intakeOff())),"],
    ["Shoot again", "score", 1, 0, "Three more balls. The code can repeat the last four steps up to three times.", ".stopAndAdd(scorer.shoot(3))", "scorer.shoot(3)"],
    ["Park and stop", "park", 0, 0, "Drive to the park spot. Then turn the launcher and the intake off.", "Actions.runBlocking(toPark);\nscorer.stop();", "drive(score, park),\ninstant(scorer::stop)"]
  ];
  HTools.add({
    id: "auto-steps", title: "Walk through an autonomous", sum: "Press Next and see where the robot goes and which line of code does it", tags: "autonomous road runner pedro pathing step by step path red blue coordinates cycle code",
    why: "Press Next. Watch the robot, then read the line of code that did it. The spots are examples, not real BIOBUZZ spots.",
    init(el, c) {
      let lib = /pedro/.test(location.hash) ? 1 : 0, blue = 0, n = 0, p = null;
      el.innerHTML = `<div class="row"><button type="button" data-lib="0">Road Runner</button><button type="button" data-lib="1">Pedro</button><button type="button" data-al="0">Red</button><button type="button" data-al="1">Blue</button></div>
        <div class="tg"><div><canvas width="560" height="560" role="img" aria-label="Field with the robot path"></canvas></div><div aria-live="polite"><p><b data-h style="font-size:20px"></b><br><span data-t></span></p><p data-w style="color:${L};font-weight:700"></p><figure class="code"><figcaption><span><b>The code for this step</b></span></figcaption><pre tabindex="0"><code data-j></code></pre></figure></div></div>
        <div class="row" style="margin:14px 0 0"><button type="button" data-prev>Back</button><button type="button" data-next>Next</button></div>`;
      const cv = c.$("canvas"), g = cv.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      /* place on the floor, in Pedro numbers */
      const at = k => { const [x, y, h] = SPOT[k]; return blue ? [144 - x, 144 - y, norm(h + 180)] : [x, y, h]; };   // the BIOBUZZ field is turned by 180 degrees
      const norm = a => { a = ((a + 180) % 360 + 360) % 360 - 180; return a === -180 ? 180 : a; };
      const show = (x, y, h) => lib ? [x, y, h] : [72 - y, x - 72, h + 90];                                   // what the library calls it
      const scr = (x, y) => { const q = show(x, y, 0); return lib ? [30 + q[0] / 144 * 500, 530 - q[1] / 144 * 500] : [280 + q[0] / 144 * 500, 280 - q[1] / 144 * 500]; };
      const ang = h => -(show(0, 0, h)[2]) * Math.PI / 180;
      const line = (a, b, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); };
      function draw() {
        g.fillStyle = "#0b0b0b"; g.fillRect(0, 0, 560, 560); for (let i = 0; i <= 6; i++) { line([30 + i * 83.33, 30], [30 + i * 83.33, 530], "#33332f", 2); line([30, 30 + i * 83.33], [530, 30 + i * 83.33], "#33332f", 2); }
        const o = lib ? [30, 530] : [280, 280]; line(o, [o[0] + 62, o[1]], BLUE, 4); line(o, [o[0], o[1] - 62], BLUE, 4); g.fillStyle = BLUE; g.beginPath(); g.arc(o[0], o[1], 6, 0, 7); g.fill(); g.font = "700 17px Space Grotesk,sans-serif"; g.textAlign = "left"; g.fillText("x", o[0] + 68, o[1] + (lib ? -6 : 6)); g.fillText("y", o[0] + 8, o[1] - 58); g.fillText("0, 0", o[0] + 8, o[1] + 19);
        const S = {}; for (const k in SPOT) { const a = at(k); S[k] = scr(a[0], a[1]); }
        g.setLineDash([9, 8]); for (const [a, b] of [["start", "score"], ["score", "balls"], ["score", "park"]]) line(S[a], S[b], "#8d8d85", 2.5); g.setLineDash([]);
        const r = scr(p[0], p[1]); g.save(); g.translate(...r); g.rotate(ang(p[2])); g.fillStyle = "#3b3b37"; g.strokeStyle = INK; g.lineWidth = 2; g.fillRect(-31, -31, 62, 62); g.strokeRect(-31, -31, 62, 62); g.fillStyle = L; g.beginPath(); g.moveTo(27, 0); g.lineTo(9, -11); g.lineTo(9, 11); g.fill(); g.restore();
        g.font = "700 16px Space Grotesk,sans-serif"; g.textAlign = "center"; for (const k in S) { const q = at(k), v = show(...q), t = `${k} (${v[0]}, ${v[1]})`, w = g.measureText(t).width, side = blue ? { score: 1, park: -1 }[k] || 0 : !lib && (k === "score" || k === "park") ? -1 : 0, x = K.clamp(S[k][0] + side * (w / 2 + 38), w / 2 + 8, 552 - w / 2), y = S[k][1] + (side ? 5 : blue ? -42 : k === "balls" || (lib ? k === "park" : k === "start") ? 52 : -42); g.fillStyle = "rgba(11,11,11,.85)"; g.fillRect(x - w / 2 - 5, y - 16, w + 10, 22); g.fillStyle = INK; g.fillText(t, x, y); g.beginPath(); g.arc(...S[k], 5, 0, 7); g.fill(); }
      }
      const text = () => {
        const s = STEPS[n]; c.$("[data-h]").textContent = `${n + 1}. ${s[0]}`; c.$("[data-t]").textContent = s[4]; c.$("[data-w]").textContent = `Launcher ${s[2] ? "ON" : "off"}, intake ${s[3] ? "ON" : "off"}`; c.$("[data-j]").innerHTML = HT.paint(s[5 + lib], "java");
        c.$("[data-prev]").disabled = !n; c.$("[data-next]").textContent = n === STEPS.length - 1 ? "Start again" : "Next";
        c.$$("[data-lib]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.lib === lib)); c.$$("[data-al]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.al === blue)); dirty = true;
      };
      let dirty = true; const jump = () => { p = at(STEPS[n][1]).slice(); text(); };
      c.$("[data-next]").onclick = () => { if (n === STEPS.length - 1) { n = 0; jump(); } else { n++; text(); } };
      c.$("[data-prev]").onclick = () => { if (n) n--; jump(); };
      c.$$("[data-lib]").forEach(b => b.onclick = () => { lib = +b.dataset.lib; jump(); }); c.$$("[data-al]").forEach(b => b.onclick = () => { blue = +b.dataset.al; jump(); });
      jump();
      c.loop(dt => {
        const t = at(STEPS[n][1]), k = still ? 1 : Math.min(1, dt * 3.2), dh = norm(t[2] - p[2]), far = Math.abs(t[0] - p[0]) + Math.abs(t[1] - p[1]) + Math.abs(dh);
        if (far > .05) { p = far < .4 ? t.slice() : [p[0] + (t[0] - p[0]) * k, p[1] + (t[1] - p[1]) * k, p[2] + dh * k]; dirty = true; }
        if (dirty) { dirty = false; draw(); }
      });
    }
  });
})();
