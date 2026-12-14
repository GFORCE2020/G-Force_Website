/* Small working tools and simulators. To add one, call HTools.add({ id, title, sum, tags, why, init(el, ctx) }). */
(function () {
  "use strict";
  const list = []; let live = [];
  const stop = () => { live.forEach(f => f()); live = []; };
  let uid = 0;
  function mount(slot, id) {
    const t = list.find(x => x.id === id); if (!t) { slot.remove(); return; }
    slot.innerHTML = `<div class="tool"><h3>${t.title}</h3><p class="why">${t.why}</p><div class="in"></div></div>`;
    const el = slot.querySelector(".in");
    t.init(el, {
      $: s => el.querySelector(s), $$: s => [...el.querySelectorAll(s)],
      on: (s, f) => { el.querySelectorAll(s).forEach(x => x.addEventListener("input", f)); f(); },
      loop(fn) { let on = true, l = performance.now(); const go = n => { if (!on || !el.isConnected) return; fn(Math.min(.05, (n - l) / 1000)); l = n; requestAnimationFrame(go); }; requestAnimationFrame(go); live.push(() => on = false); },
      end: f => live.push(f)
    });
  }
  /* form pieces */
  const R = (k, label, min, max, step, v, unit) => `<label>${label}<output data-o="${k}" data-u="${unit || ""}">${v}${unit || ""}</output><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${v}"></label>`;
  const N = (k, label, v, step) => `<label>${label}<input type="number" data-k="${k}" value="${v}" step="${step || "any"}" inputmode="decimal"></label>`;
  const S = (k, label, o) => `<label>${label}<select data-k="${k}">${o.map(x => `<option value="${x[0]}">${x[1]}</option>`).join("")}</select></label>`;
  const C = (k, label, on) => `<label class="ck"><input type="checkbox" data-k="${k}"${on ? " checked" : ""}>${label}</label>`;
  const val = (c, k) => { const e = c.$(`[data-k="${k}"]`); if (e.type === "checkbox") return e.checked; if (e.tagName === "SELECT") return e.value; return +e.value || 0; };
  const sync = c => c.$$("input[type=range]").forEach(r => { const o = c.$(`[data-o="${r.dataset.k}"]`); if (o) o.textContent = r.value + o.dataset.u; });
  const O = a => `<dl class="out">${a.map(x => `<dt>${x[0]}</dt><dd data-r="${x[1]}"></dd>`).join("")}</dl>`;
  const put = (c, o) => Object.entries(o).forEach(([k, v]) => { const e = c.$(`[data-r="${k}"]`); if (e) e.textContent = v; });
  const f = (n, d) => isFinite(n) ? (+n.toFixed(d == null ? 2 : d)).toString() : "not possible";
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const L = "#d4ff1a", INK = "#f4f4ee", MUT = "#8d8d85", GRID = "#2a2a27";
  const add = t => list.push(t);

  /* ---------- 1. hub ports: facts from REV specifications and FTC docs ---------- */
  const PORTS = [
    ["bat", "Battery", 2, "XT30", "12 V battery in. The second one can pass power to an Expansion Hub.", "Normal range 8 to 15 V, 12 V typical.", "Never plug a charger in here.", ""],
    ["motor", "Motor", 4, "JST-VH, 2 pin", "Power for DC motors. Ports 0 to 3.", "10 A continuous, 20 A absolute maximum per port. The battery fuse also limits it.", "Motor power and the encoder cable are two separate plugs.", "DcMotorEx lift = hardwareMap.get(DcMotorEx.class, \"lift\");"],
    ["enc", "Encoder", 4, "JST-PH, 4 pin", "Counts from the encoder of the motor with the same port number, or from a dead wheel pod.", "3.3 V logic.", "Encoder 0 belongs to motor 0. If they are swapped, RUN_TO_POSITION will run away.", "int ticks = lift.getCurrentPosition();"],
    ["servo", "Servo", 6, "0.1 in header, 3 pin", "Signal and 5 V power for servos. Ports 0 to 5.", "5 V. 2 A for each pair of ports (0-1, 2-3, 4-5). 5 A total, shared with the +5V ports.", "Black wire (ground) must match the mark on the hub. A backwards plug will not work.", "Servo claw = hardwareMap.get(Servo.class, \"claw\");"],
    ["five", "+5V power", 2, "0.1 in header", "5 V power for extra devices.", "2 A for the pair. Shares the 5 A total with the servo ports.", "It only gives power. It carries no signal.", ""],
    ["ana", "Analog", 4, "JST-PH, 4 pin", "Reads a voltage, for example a potentiometer. 2 connectors, 2 channels each, so 4 channels: 0 to 3.", "Reads 0 to 5 V. The power pin gives 3.3 V.", "One connector holds two channels. Use a splitter cable to reach the second one.", "AnalogInput pot = hardwareMap.get(AnalogInput.class, \"pot\");"],
    ["dig", "Digital", 8, "JST-PH, 4 pin", "On or off signals: touch sensors, beam breaks, limit switches. 4 connectors, 2 channels each: 0 to 7.", "3.3 V logic. 1 A total.", "A REV Touch Sensor uses the second channel (1, 3, 5 or 7). Configure that number.", "DigitalChannel beam = hardwareMap.get(DigitalChannel.class, \"beam\");"],
    ["i2c", "I2C", 4, "JST-PH, 4 pin", "Smart sensors that send data: colour, distance, Pinpoint. 4 separate buses: 0 to 3.", "3.3 V logic. 100 or 400 kHz.", "The built-in IMU sits on bus 0. Put other fast sensors, like a Pinpoint, on bus 1, 2 or 3.", "DistanceSensor d = hardwareMap.get(DistanceSensor.class, \"dist\");"],
    ["rs", "RS485", 2, "JST-PH, 3 pin", "Links a Control Hub to one Expansion Hub.", "Data only. The Expansion Hub still needs its own XT30 power cable.", "Looks like the UART port. Read the label.", ""],
    ["uart", "UART", 2, "JST-PH, 3 pin", "For developers only.", "", "Teams do not need it.", ""],
    ["usb3", "USB 3.0", 1, "USB-A (blue)", "Webcam or Limelight 3A.", "", "Use this one for cameras. Static on the USB 2.0 port can drop the Wi-Fi.", "WebcamName cam = hardwareMap.get(WebcamName.class, \"Webcam 1\");"],
    ["usb2", "USB 2.0", 1, "USB-A", "A second USB device.", "", "Keep the camera on USB 3.0 if you only have one.", ""],
    ["usbc", "USB-C", 1, "USB-C", "Connect a laptop to load code or update.", "", "It does not power the hub. You still need the 12 V battery.", ""],
    ["hdmi", "HDMI", 1, "HDMI", "Connect a screen to see the hub's own display, including the camera preview.", "", "Not needed in a match.", ""]
  ];
  add({
    id: "ports", title: "Control Hub port explorer", sum: "Pick a port to see its plug, its limits and the Java that reads it", tags: "control hub ports connector wiring expansion hub usb i2c digital analog servo port encoder port",
    why: "Grouped by type, so it is not a picture of the real layout. Always read the labels printed on your hub.",
    init(el, c) {
      let s = "", y = 34, x = 12;
      PORTS.forEach((p, i) => {
        const n = p[0] === "ana" ? 2 : p[0] === "dig" ? 4 : p[2], w = n * 34 + 22 + (p[0].startsWith("usb") || p[0] === "hdmi" ? 24 : 12), W = Math.max(w, p[1].length * 7.5 + 12);
        if (x + W > 548) { x = 12; y += 92; }
        s += `<g role="button" tabindex="0" data-i="${i}" aria-label="${p[1]}" transform="translate(${x},${y})"><rect class="p" width="${W}" height="52" rx="9"/>`;
        for (let k = 0; k < n; k++) s += `<rect x="${W / 2 - n * 17 + k * 34 + 5}" y="10" width="24" height="18" rx="3" fill="#0b0b0b" stroke="#6d6d65"/>` + (n > 1 ? `<text x="${W / 2 - n * 17 + k * 34 + 17}" y="44">${p[0] === "ana" || p[0] === "dig" ? k * 2 + "-" + (k * 2 + 1) : p[0] === "bat" || p[0] === "five" || p[0] === "rs" || p[0] === "uart" ? "" : k}</text>` : "");
        s += `<text x="${W / 2}" y="70" style="fill:#f4f4ee">${p[1]}</text></g>`; x += W + 14;
      });
      el.innerHTML = `<div class="tg" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))"><svg class="v ports" viewBox="0 0 560 ${y + 90}" role="group" aria-label="Ports">${s}</svg><div class="d" aria-live="polite"></div></div>`;
      const pick = i => { const p = PORTS[i]; c.$$("g[data-i]").forEach(g => g.classList.toggle("on", +g.dataset.i === i));
        c.$(".d").innerHTML = `<p><b style="font-size:22px">${p[1]}</b></p><p>${p[4]}</p><dl class="out"><dt>Plug</dt><dd>${p[3]}</dd><dt>How many</dt><dd>${p[2]}${p[0] === "ana" || p[0] === "dig" ? " channels" : ""}</dd></dl>${p[5] ? `<p>${p[5]}</p>` : ""}<p><b>Watch out:</b> ${p[6]}</p>${p[7] ? `<figure class="code"><pre><code>${HT.paint(p[7], "java")}</code></pre></figure>` : ""}`; };
      c.$$("g[data-i]").forEach(g => { g.onclick = () => pick(+g.dataset.i); g.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(+g.dataset.i); } }; });
      pick(1);
    }
  });

  /* ---------- 2. motor ---------- */
  add({
    id: "motor-sim", title: "Motor simulator", sum: "Change power, direction and run mode, and watch the encoder", tags: "motor power direction reverse encoder run mode brake float velocity run to position",
    why: "A simple model of a 312 RPM motor with 537.7 ticks per turn. It shows the idea, not your exact motor.",
    init(el, c) {
      el.innerHTML = `<div class="tg"><div>${S("m", "Run mode", [["w", "RUN_WITHOUT_ENCODER"], ["v", "RUN_USING_ENCODER"], ["p", "RUN_TO_POSITION"]])}${R("p", "setPower", -1, 1, .05, .5)}${R("t", "setTargetPosition", -2000, 2000, 50, 1000)}${R("l", "Load on the motor", 0, 80, 5, 20, "%")}${C("r", "Direction.REVERSE")}${C("b", "ZeroPowerBehavior.BRAKE", 1)}<div class="row"><button type="button" data-z>STOP_AND_RESET_ENCODER</button></div></div>
        <div><svg class="v" viewBox="0 0 300 200" aria-hidden="true"><circle cx="150" cy="100" r="78" fill="#23231f" stroke="#6d6d65" stroke-width="3"/><g data-w><circle cx="150" cy="100" r="14" fill="${L}"/><rect x="145" y="28" width="10" height="72" rx="4" fill="${L}"/></g></svg>${O([["getCurrentPosition()", "e"], ["Speed", "s"], ["isBusy()", "b"]])}<p class="syn" data-n></p></div></div>`;
      let ang = 0, v = 0; const TPR = 537.7, MAX = 312 / 60 * TPR;
      c.$("[data-z]").onclick = () => ang = 0; el.addEventListener("input", () => sync(c));
      c.loop(dt => {
        const m = val(c, "m"), p = val(c, "p"), load = val(c, "l") / 100, rev = val(c, "r") ? -1 : 1, top = MAX * (1 - load);
        let want = 0, busy = "false", note = "";
        if (m === "w") { want = p * top; note = load ? "With load, the speed drops. Nothing corrects it." : "Power only. Speed depends on load and battery."; }
        else if (m === "v") { want = clamp(p * MAX, -top, top); note = Math.abs(p * MAX) > top ? "The motor is already at full power, so it cannot reach the speed you asked for." : "The hub adds power to keep the speed, even with load."; }
        else { const e = val(c, "t") - ang, cap = Math.min(Math.abs(p) * MAX, top); want = clamp(e * 6, -cap, cap); if (Math.abs(e) > 8) busy = "true"; note = p < 0 ? "The sign of the power is ignored in this mode. The target decides the direction." : p === 0 ? "Power is 0, so it can never reach the target." : "Power is the top speed on the way to the target."; }
        const tau = p === 0 && !val(c, "b") ? .9 : .09; v += (want - v) * Math.min(1, dt / tau); ang += v * dt;
        c.$("[data-w]").setAttribute("transform", `rotate(${ang / TPR * 360 * rev} 150 100)`);
        put(c, { e: Math.round(ang), s: Math.round(v) + " ticks/s", b: busy }); c.$("[data-n]").textContent = note;
      });
    }
  });

  /* ---------- 3. servo ---------- */
  add({
    id: "servo-sim", title: "Servo simulator", sum: "See what setPosition really means for your servo's range", tags: "servo position angle range scale direction setposition claw",
    why: "setPosition takes 0 to 1. The angle you get depends on the range of your servo.",
    init(el, c) {
      el.innerHTML = `<div class="tg"><div>${R("p", "setPosition", 0, 1, .01, .5)}${S("r", "Servo range", [[180, "180 degrees"], [270, "270 degrees"], [300, "300 degrees"], [90, "90 degrees"]])}${R("a", "scaleRange min", 0, 1, .01, 0)}${R("b", "scaleRange max", 0, 1, .01, 1)}${C("d", "Direction.REVERSE")}</div>
      <div><svg class="v" viewBox="0 0 300 220" aria-hidden="true"><path data-arc fill="#d4ff1a22"/><rect x="118" y="92" width="64" height="104" rx="8" fill="#23231f" stroke="#6d6d65"/><g data-h><rect x="143" y="24" width="14" height="98" rx="7" fill="${L}"/></g><circle cx="150" cy="115" r="7" fill="#0b0b0b"/></svg>${O([["Angle from the start", "a"], ["Sent to the servo", "s"], ["Pulse", "u"]])}</div></div>`;
      let now = 0;
      const want = () => { let p = val(c, "p"), a = val(c, "a"), b = val(c, "b"); if (b < a) b = a; if (val(c, "d")) p = 1 - p; return a + p * (b - a); };
      el.addEventListener("input", () => sync(c));
      c.loop(dt => {
        const r = +val(c, "r"), w = want(); now += clamp(w - now, -dt * 2.2, dt * 2.2);
        c.$("[data-h]").setAttribute("transform", `rotate(${(now - .5) * r} 150 115)`);
        const P = d => { const q = d * Math.PI / 180; return [150 + 96 * Math.sin(q), 115 - 96 * Math.cos(q)].map(x => x.toFixed(1)).join(" "); };
        c.$("[data-arc]").setAttribute("d", `M150 115L${P(-r / 2)}A96 96 0 ${r > 180 ? 1 : 0} 1 ${P(r / 2)}Z`);
        put(c, { a: f(w * r, 1) + "°", s: f(w, 3), u: f(500 + w * 2000, 0) + " µs at full PWM range" });
      });
    }
  });

  /* ---------- 4. gamepad ---------- */
  const PADS = [["a", 0], ["b", 1], ["x", 2], ["y", 3], ["left_bumper", 4], ["right_bumper", 5], ["left_trigger", 6], ["right_trigger", 7], ["back", 8], ["start", 9], ["left_stick_button", 10], ["right_stick_button", 11], ["dpad_up", 12], ["dpad_down", 13], ["dpad_left", 14], ["dpad_right", 15]];
  function stick(cv, on, cx) { // draggable stick on a canvas, returns {x,y}
    const s = { x: 0, y: 0 }; let d = false;
    const mv = e => { const r = cv.getBoundingClientRect(); s.x = clamp(((e.clientX - r.left) / r.width - .5) * 2.6, -1, 1); s.y = clamp(((e.clientY - r.top) / r.height - .5) * 2.6, -1, 1); on && on(); };
    cv.classList.add("drag"); cv.onpointerdown = e => { d = true; cv.setPointerCapture(e.pointerId); mv(e); }; cv.onpointermove = e => d && mv(e); cv.onpointerup = cv.onpointercancel = () => { d = false; if (!cx) s.x = s.y = 0; on && on(); };
    return s;
  }
  function drawStick(cv, x, y, lab) { const g = cv.getContext("2d"), n = cv.width; g.clearRect(0, 0, n, n); g.strokeStyle = "#6d6d65"; g.lineWidth = 3; g.beginPath(); g.arc(n / 2, n / 2, n * .385, 0, 7); g.stroke(); g.strokeStyle = GRID; g.beginPath(); g.moveTo(n / 2, n * .1); g.lineTo(n / 2, n * .9); g.moveTo(n * .1, n / 2); g.lineTo(n * .9, n / 2); g.stroke(); g.fillStyle = L; g.beginPath(); g.arc(n / 2 + x * n * .385, n / 2 + y * n * .385, n * .1, 0, 7); g.fill(); g.fillStyle = MUT; g.font = "600 15px Space Grotesk,sans-serif"; g.fillText(lab, 8, 20); }
  add({
    id: "gamepad", title: "Gamepad visualizer", sum: "Plug in a controller and see the exact names and values your code gets", tags: "gamepad controller joystick stick button trigger dpad names",
    why: "Plug a gamepad into this computer and press any button. No gamepad? Drag the sticks and tap the buttons.",
    init(el, c) {
      el.innerHTML = `<p data-n role="status"></p><div class="tg"><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><canvas width="240" height="240" data-a aria-label="Left stick"></canvas><canvas width="240" height="240" data-b aria-label="Right stick"></canvas></div>${O([["gamepad1.left_stick_x", "lx"], ["gamepad1.left_stick_y", "ly"], ["gamepad1.right_stick_x", "rx"], ["gamepad1.right_stick_y", "ry"], ["gamepad1.left_trigger", "lt"], ["gamepad1.right_trigger", "rt"]])}</div><div class="row">${PADS.map(p => `<button type="button" data-p="${p[0]}" aria-pressed="false">${p[0]}</button>`).join("")}</div><p class="syn">Push a stick up and its y value goes <b>negative</b>. That is why drive code says <code>-gamepad1.left_stick_y</code>. Browser button numbers can differ on some controllers.</p>`;
      const A = c.$("[data-a]"), B = c.$("[data-b]"), a = stick(A), b = stick(B), held = {};
      c.$$("[data-p]").forEach(x => { x.onpointerdown = () => held[x.dataset.p] = 1; x.onpointerup = x.onpointerleave = () => held[x.dataset.p] = 0; });
      c.loop(() => {
        const gp = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(x => x && x.connected), q = i => gp ? gp.axes[i] || 0 : 0, dz = v => Math.abs(v) < .05 ? 0 : v;
        const lx = a.x || dz(q(0)), ly = a.y || dz(q(1)), rx = b.x || dz(q(2)), ry = b.y || dz(q(3));
        drawStick(A, lx, ly, "left"); drawStick(B, rx, ry, "right");
        let lt = held.left_trigger ? 1 : 0, rt = held.right_trigger ? 1 : 0;
        c.$$("[data-p]").forEach((x, i) => { const gb = gp && gp.buttons[PADS[i][1]], on = !!held[x.dataset.p] || !!(gb && gb.value > .05); if (i === 6 && gb && gb.value) lt = gb.value; if (i === 7 && gb && gb.value) rt = gb.value; if ((x.getAttribute("aria-pressed") === "true") !== on) x.setAttribute("aria-pressed", on); });
        put(c, { lx: f(lx), ly: f(ly), rx: f(rx), ry: f(ry), lt: f(lt), rt: f(rt) });
        const m = gp ? "Connected: " + gp.id.slice(0, 50) : "No gamepad found yet."; if (c.$("[data-n]").textContent !== m) c.$("[data-n]").textContent = m;
      });
    }
  });

  /* ---------- 5. mecanum ---------- */
  add({
    id: "mecanum", title: "Mecanum drive visualizer", sum: "Drag the sticks and see the power of every wheel", tags: "mecanum strafe holonomic field centric robot centric wheel power drivetrain",
    why: "Left stick drives, right stick turns. The numbers are exactly what the code in our mecanum guide sends.",
    init(el, c) {
      el.innerHTML = `<div class="tg"><div><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><canvas width="240" height="240" data-a></canvas><canvas width="240" height="240" data-b></canvas></div><br>${C("f", "Field centric")}<div class="row"><button type="button" data-z>Put robot back</button></div>${O([["Front left", "fl"], ["Front right", "fr"], ["Back left", "bl"], ["Back right", "br"], ["Heading", "h"]])}</div><canvas width="520" height="520" data-f></canvas></div>`;
      const A = c.$("[data-a]"), B = c.$("[data-b]"), a = stick(A), b = stick(B), F = c.$("[data-f]"), g = F.getContext("2d"); let x = 260, y = 260, h = 0, sp = [0, 0, 0, 0];
      c.$("[data-z]").onclick = () => { x = y = 260; h = 0; };
      c.loop(dt => {
        drawStick(A, a.x, a.y, "left"); drawStick(B, b.x, b.y, "right");
        let fw = -a.y, rt = a.x; const tn = b.x;
        if (val(c, "f")) { const q = fw * Math.cos(h) + rt * -Math.sin(h), w = fw * Math.sin(h) + rt * Math.cos(h); fw = q; rt = w; }
        let p = [fw + rt + tn, fw - rt - tn, fw - rt + tn, fw + rt - tn]; const m = Math.max(1, ...p.map(Math.abs)); p = p.map(v => v / m);
        const f1 = (p[0] + p[1] + p[2] + p[3]) / 4, r1 = (p[0] - p[1] - p[2] + p[3]) / 4 * .85, t1 = (p[0] - p[1] + p[2] - p[3]) / 4;
        h -= t1 * 3 * dt; x += (f1 * -Math.sin(h) + r1 * Math.cos(h)) * 190 * dt; y += (-f1 * Math.cos(h) - r1 * Math.sin(h)) * 190 * dt; x = clamp(x, 60, 460); y = clamp(y, 60, 460);
        g.fillStyle = "#0b0b0b"; g.fillRect(0, 0, 520, 520); g.strokeStyle = GRID; g.lineWidth = 2; for (let i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(i * 86.6, 0); g.lineTo(i * 86.6, 520); g.moveTo(0, i * 86.6); g.lineTo(520, i * 86.6); g.stroke(); }
        g.save(); g.translate(x, y); g.rotate(-h); g.fillStyle = "#23231f"; g.strokeStyle = "#6d6d65"; g.fillRect(-42, -42, 84, 84); g.strokeRect(-42, -42, 84, 84); g.fillStyle = L; g.beginPath(); g.moveTo(0, -36); g.lineTo(14, -16); g.lineTo(-14, -16); g.fill();
        [[-58, -44, 1], [40, -44, -1], [-58, 12, -1], [40, 12, 1]].forEach((w, i) => { sp[i] += p[i] * 40 * dt; g.save(); g.beginPath(); g.rect(w[0], w[1], 18, 34); g.clip(); g.fillStyle = "#3b3b37"; g.fillRect(w[0], w[1], 18, 34); g.strokeStyle = "#a3a39a"; g.lineWidth = 2.5; const o = ((-sp[i] % 10) + 10) % 10; for (let k = -30; k < 60; k += 10) { g.beginPath(); g.moveTo(w[0], w[1] + k + o + (w[2] > 0 ? 18 : 0)); g.lineTo(w[0] + 18, w[1] + k + o + (w[2] > 0 ? 0 : 18)); g.stroke(); } g.restore(); if (Math.abs(p[i]) > .02) { g.strokeStyle = p[i] > 0 ? L : "#ff6b61"; g.lineWidth = 5; const X = w[0] + (w[0] < 0 ? -9 : 27); g.beginPath(); g.moveTo(X, w[1] + 17); g.lineTo(X, w[1] + 17 - p[i] * 34); g.stroke(); } });
        g.restore();
        put(c, { fl: f(p[0]), fr: f(p[1]), bl: f(p[2]), br: f(p[3]), h: f(((h * 180 / Math.PI + 180) % 360 + 360) % 360 - 180, 0) + "° (left turn is +)" });
      });
    }
  });

  /* ---------- 6-8. calculators ---------- */
  add({
    id: "encoder-calc", title: "Encoder calculator", sum: "Turn a distance into encoder ticks, and back", tags: "encoder ticks distance counts per inch calculate wheel",
    why: "Find your motor's ticks per turn on its product page. It is for the output shaft, after the gearbox.",
    init(el, c) {
      el.innerHTML = `<div class="tg"><div>${N("t", "Ticks per turn of the motor output shaft", 537.7)}${N("g", "Extra gearing (motor turns for one wheel turn)", 1)}${N("w", "Wheel diameter (inches)", 4.094)}${N("d", "Distance you want (inches)", 24)}${N("e", "Or: ticks you read", 1000)}</div><div>${O([["Ticks per inch", "a"], ["setTargetPosition for that distance", "b"], ["Distance for those ticks", "c"]])}<figure class="code"><pre><code data-j></code></pre></figure><p class="syn">Real wheels slip and wear. Drive 48 inches, measure it, then correct the number.</p></div></div>`;
      c.on("input", () => { const t = val(c, "t"), g = val(c, "g"), w = val(c, "w"), k = t * g / (Math.PI * w); put(c, { a: f(k, 3), b: f(Math.round(k * val(c, "d")), 0), c: f(val(c, "e") / k, 2) + " in" }); c.$("[data-j]").innerHTML = HT.paint(`static final double TICKS_PER_INCH =\n    ${t} * ${g} / (Math.PI * ${w});`, "java"); });
    }
  });
  add({
    id: "gear-calc", title: "Gear ratio calculator", sum: "Two stages of gears, belts or chain: speed and torque at the end", tags: "gear ratio torque speed sprocket belt reduction stage teeth",
    why: "More teeth on the driven gear means slower but stronger.",
    init(el, c) {
      el.innerHTML = `<div class="tg"><div>${N("a", "Stage 1: teeth on the motor side", 20)}${N("b", "Stage 1: teeth on the driven side", 60)}${N("c", "Stage 2: motor side (leave 1 if unused)", 1)}${N("d", "Stage 2: driven side (leave 1 if unused)", 1)}${N("r", "Motor speed (RPM)", 312)}${N("q", "Motor stall torque (kg·cm)", 24.3)}</div><div>${O([["Ratio", "x"], ["Output speed", "s"], ["Output stall torque", "t"]])}<p data-n></p><p class="syn">Ideal numbers, before friction. Never run a motor near stall: it gets hot and draws a lot of current.</p></div></div>`;
      c.on("input", () => { const x = val(c, "b") / val(c, "a") * val(c, "d") / val(c, "c"); put(c, { x: f(x, 3) + " : 1", s: f(val(c, "r") / x, 1) + " RPM", t: f(val(c, "q") * x, 1) + " kg·cm" }); c.$("[data-n]").textContent = x > 1 ? "Slower and stronger. Good for arms and lifts." : x < 1 ? "Faster and weaker. Good for launcher wheels." : "Same speed and strength."; });
    }
  });
  add({
    id: "rpm-calc", title: "RPM and wheel speed calculator", sum: "How fast will the robot drive, and how long to cross the field", tags: "rpm speed wheel drivetrain inches per second fast",
    why: "Uses free speed, then takes off a part for load.",
    init(el, c) {
      el.innerHTML = `<div class="tg"><div>${N("r", "Motor speed (RPM)", 312)}${N("g", "Extra gearing (motor turns for one wheel turn)", 1)}${N("w", "Wheel diameter (inches)", 4.094)}${R("l", "Real speed compared with free speed", 50, 100, 5, 80, "%")}</div><div>${O([["Wheel speed", "a"], ["Top speed, free", "b"], ["Top speed, realistic", "c"], ["Time to cross 12 feet at top speed", "d"], ["Encoder speed at 537.7 ticks per turn", "e"]])}<p class="syn">The time leaves out speeding up and braking.</p></div></div>`;
      c.on("input", () => { sync(c); const w = val(c, "r") / val(c, "g"), v = w / 60 * Math.PI * val(c, "w"), u = v * val(c, "l") / 100; put(c, { a: f(w, 1) + " RPM", b: f(v, 1) + " in/s", c: f(u, 1) + " in/s", d: f(144 / u, 2) + " s", e: f(val(c, "r") / 60 * 537.7, 0) + " ticks/s" }); });
    }
  });

  /* ---------- 9. PID ---------- */
  add({
    id: "pid-sim", title: "PID simulator", sum: "Tune a lift with gravity and watch it overshoot, shake or settle", tags: "pid kp ki kd feedforward gravity tuning overshoot oscillation lift",
    why: "A simple lift that gravity pulls down. Press a starting point, then change one number at a time.",
    init(el, c) {
      el.innerHTML = `<div class="row"><button type="button" data-q="0.06,0,0,0">P only</button><button type="button" data-q="0.4,0,0,0.18">Too much P</button><button type="button" data-q="0.14,0,0.018,0.18">Good tune</button></div><div class="tg"><div>${R("p", "kP", 0, .5, .005, .06)}${R("i", "kI", 0, .3, .005, 0)}${R("d", "kD", 0, .06, .001, 0)}${R("g", "kG (holds against gravity)", 0, .4, .01, 0)}${R("t", "Target (inches)", 2, 28, 1, 20)}${R("w", "Extra weight", 0, 100, 5, 0, "%")}</div><div><canvas width="640" height="380"></canvas><br>${O([["Goes past the target by", "o"], ["Settles (within 0.5 in)", "s"], ["Error at the end", "e"]])}<p data-n></p></div></div>`;
      const cv = c.$("canvas"), g = cv.getContext("2d");
      const run = () => {
        sync(c); const kp = val(c, "p"), ki = val(c, "i"), kd = val(c, "d"), kg = val(c, "g"), T = val(c, "t"), mass = 1 + val(c, "w") / 100, dt = .01; let y = 0, v = 0, I = 0, le = T, set = null; const P = [], U = [];
        for (let t = 0; t < 4; t += dt) { const e = T - y; I = clamp(I + e * dt, -20, 20); let u = clamp(kp * e + ki * I + kd * (e - le) / dt + kg, -1, 1); le = e; const acc = (u * 420 - v * 7.5) / mass - 75; v += acc * dt; y += v * dt; if (y < 0) { y = 0; v = Math.max(0, v); } if (y > 34) { y = 34; v = Math.min(0, v); } P.push(y); U.push(u); if (Math.abs(T - y) > .5) set = null; else if (set === null) set = t; }
        const W = 640, H = 380, X = i => 46 + i / P.length * (W - 60), Y = q => H - 34 - q / 36 * (H - 54);
        g.fillStyle = "#0b0b0b"; g.fillRect(0, 0, W, H); g.font = "15px Space Grotesk,sans-serif"; g.strokeStyle = GRID; g.fillStyle = MUT; for (let q = 0; q <= 30; q += 10) { g.beginPath(); g.moveTo(46, Y(q)); g.lineTo(W - 14, Y(q)); g.stroke(); g.fillText(q + " in", 4, Y(q) + 5); } for (let s = 0; s <= 4; s++) g.fillText(s + " s", X(s / 4 * P.length) - (s === 4 ? 24 : 6), H - 10);
        g.setLineDash([8, 7]); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(46, Y(T)); g.lineTo(W - 14, Y(T)); g.stroke(); g.setLineDash([]); g.fillStyle = INK; g.fillText("target", W - 66, Y(T) - 8);
        g.strokeStyle = L; g.lineWidth = 4; g.beginPath(); P.forEach((q, i) => i ? g.lineTo(X(i), Y(q)) : g.moveTo(X(i), Y(q))); g.stroke(); g.lineWidth = 1;
        const o = Math.max(0, Math.max(...P) - T), e = T - P[P.length - 1], late = P.slice(-150), wob = Math.max(...late) - Math.min(...late);
        put(c, { o: f(o, 1) + " in", s: set === null ? "never, in 4 s" : f(set, 2) + " s", e: f(Math.abs(e), 1) + " in" + (Math.abs(e) > .5 ? e > 0 ? " too low" : " too high" : "") });
        c.$("[data-n]").textContent = wob > 1 ? "It keeps shaking. Lower kP, or add a little kD." : e > .5 ? "It stops too low because gravity wins. Add kG until it holds." : e < -.5 ? "It rests too high. Lower kG." : o > 2 ? "It gets there but flies past. Add a little kD." : "Good. Now add extra weight and see if it still holds.";
      };
      c.$$("[data-q]").forEach(b => b.onclick = () => { b.dataset.q.split(",").forEach((x, i) => c.$(`[data-k="${"pidg"[i]}"]`).value = x); run(); });
      c.on("input", run);
    }
  });

  /* ---------- 10. odometry ---------- */
  add({
    id: "odometry", title: "Odometry calculator", sum: "Type what three dead wheels counted and get the new robot position", tags: "odometry dead wheel pods localization pose track width ticks three wheel",
    why: "x is forward, y is left, and a left turn is positive. Same maths as a real three-wheel localizer.",
    init(el, c) {
      el.innerHTML = `<div class="tg"><div>${N("l", "Left wheel moved (ticks)", 9000)}${N("r", "Right wheel moved (ticks)", 14000)}${N("s", "Side wheel moved (ticks, left is +)", -1500)}${N("k", "Inches per tick", .0019685)}${N("w", "Track width between left and right (inches)", 12)}${N("o", "Side wheel distance in front of centre (inches, behind is -)", -6)}<div class="row"><button type="button" data-a>Add this move</button><button type="button" data-z>Start again</button></div></div><div><canvas width="520" height="520"></canvas><br>${O([["x", "x"], ["y", "y"], ["Heading", "h"]])}</div></div><p class="syn">The default inches per tick fits a pod with 2000 ticks per turn and a wheel of about 1.25 inches. Use your own measured number.</p>`;
      const cv = c.$("canvas"), g = cv.getContext("2d"); let p = { x: 0, y: 0, h: 0 }, tr = [p];
      const step = (p, q) => { const k = val(c, "k") * q, L1 = val(c, "l") * k, R1 = val(c, "r") * k, S1 = val(c, "s") * k, th = (R1 - L1) / val(c, "w"), dx = (L1 + R1) / 2, dy = S1 - val(c, "o") * th; const A = Math.abs(th) < 1e-6 ? 1 : Math.sin(th) / th, B = Math.abs(th) < 1e-6 ? 0 : (1 - Math.cos(th)) / th, X = dx * A - dy * B, Y = dx * B + dy * A; return { x: p.x + X * Math.cos(p.h) - Y * Math.sin(p.h), y: p.y + X * Math.sin(p.h) + Y * Math.cos(p.h), h: p.h + th }; };
      const draw = () => {
        const next = step(p, 1); let m = 24; tr.concat(next).forEach(q => m = Math.max(m, Math.abs(q.x) + 12, Math.abs(q.y) + 12)); const s = 250 / m, X = q => 260 - q.y * s, Y = q => 260 - q.x * s;
        g.fillStyle = "#0b0b0b"; g.fillRect(0, 0, 520, 520); g.strokeStyle = GRID; for (let i = -240; i <= 240; i += 12) { g.beginPath(); g.moveTo(260 + i * s, 0); g.lineTo(260 + i * s, 520); g.moveTo(0, 260 + i * s); g.lineTo(520, 260 + i * s); g.stroke(); }
        const path = (a, col, dash) => { g.strokeStyle = col; g.lineWidth = 4; g.setLineDash(dash); g.beginPath(); a.forEach((q, i) => i ? g.lineTo(X(q), Y(q)) : g.moveTo(X(q), Y(q))); g.stroke(); g.setLineDash([]); g.lineWidth = 1; };
        path(tr, L, []); path([...Array(21)].map((_, i) => step(p, i / 20)), "#6ba6ff", [7, 7]);
        const bot = (q, col) => { g.save(); g.translate(X(q), Y(q)); g.rotate(-q.h); g.strokeStyle = col; g.lineWidth = 3; g.strokeRect(-9 * s, -9 * s, 18 * s, 18 * s); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -9 * s); g.stroke(); g.restore(); g.lineWidth = 1; }; bot(p, L); bot(next, "#6ba6ff");
        g.fillStyle = MUT; g.font = "15px Space Grotesk,sans-serif"; g.fillText("x forward is up, y left is left. Each square is 12 inches.", 10, 510);
        put(c, { x: f(next.x) + " in", y: f(next.y) + " in", h: f(next.h * 180 / Math.PI, 1) + "°" });
      };
      c.$("[data-a]").onclick = () => { for (let i = 1; i <= 20; i++) tr.push(step(p, i / 20)); p = step(p, 1); draw(); };
      c.$("[data-z]").onclick = () => { p = { x: 0, y: 0, h: 0 }; tr = [p]; draw(); };
      c.on("input", draw);
    }
  });

  /* ---------- 11. hardwareMap generator ---------- */
  const HW = { DcMotorEx: "com.qualcomm.robotcore.hardware.DcMotorEx", DcMotor: "com.qualcomm.robotcore.hardware.DcMotor", Servo: "com.qualcomm.robotcore.hardware.Servo", CRServo: "com.qualcomm.robotcore.hardware.CRServo", IMU: "com.qualcomm.robotcore.hardware.IMU", TouchSensor: "com.qualcomm.robotcore.hardware.TouchSensor", DigitalChannel: "com.qualcomm.robotcore.hardware.DigitalChannel", AnalogInput: "com.qualcomm.robotcore.hardware.AnalogInput", NormalizedColorSensor: "com.qualcomm.robotcore.hardware.NormalizedColorSensor", DistanceSensor: "com.qualcomm.robotcore.hardware.DistanceSensor", WebcamName: "org.firstinspires.ftc.robotcore.external.hardware.camera.WebcamName", Limelight3A: "com.qualcomm.hardware.limelightvision.Limelight3A", GoBildaPinpointDriver: "com.qualcomm.hardware.gobilda.GoBildaPinpointDriver" };
  const RES = "abstract boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static super switch synchronized this throw throws try void volatile while true false null".split(" ");
  function hwJava(rows, cls) {
    const used = {}, v = rows.map(r => { let n = r.name.trim().replace(/[^A-Za-z0-9]+(.)?/g, (_, x) => x ? x.toUpperCase() : ""); n = n.replace(/^[0-9]+/, ""); n = n ? n[0].toLowerCase() + n.slice(1) : "device"; if (RES.includes(n)) n += "Device"; const b = n; let k = 2; while (used[n]) n = b + k++; used[n] = 1; return n; });
    const motor = rows.some(r => r.rev && r.type.startsWith("DcMotor")), imp = new Set(rows.map(r => HW[r.type])); imp.add("com.qualcomm.robotcore.hardware.HardwareMap"); if (motor) imp.add("com.qualcomm.robotcore.hardware.DcMotorSimple");
    return `package org.firstinspires.ftc.teamcode;\n\n${[...imp].sort().map(x => `import ${x};`).join("\n")}\n\npublic class ${cls} {\n${rows.map((r, i) => `    public final ${r.type} ${v[i]};`).join("\n")}\n\n    public ${cls}(HardwareMap hardwareMap) {\n${rows.map((r, i) => `        ${v[i]} = hardwareMap.get(${r.type}.class, ${JSON.stringify(r.name)});` + (r.rev ? `\n        ${v[i]}.setDirection(${r.type.startsWith("DcMotor") ? "DcMotorSimple" : r.type}.Direction.REVERSE);` : "")).join("\n")}\n    }\n}`;
  }
  add({
    id: "hwmap", title: "HardwareMap generator", sum: "List your devices and copy a ready Java class", tags: "hardwaremap configuration generator java class robot names code",
    why: "Type the names exactly as they are in the robot configuration. Capitals and spaces count.",
    init(el, c) {
      let rows = [["front left", "DcMotorEx", 1], ["front right", "DcMotorEx", 0], ["back left", "DcMotorEx", 1], ["back right", "DcMotorEx", 0], ["claw", "Servo", 0], ["imu", "IMU", 0]].map(r => ({ name: r[0], type: r[1], rev: !!r[2] }));
      el.innerHTML = `<div data-l></div><div class="row"><button type="button" data-a>Add a device</button></div><figure class="code"><figcaption><span><b>RobotHardware.java</b><small>The generator is checked against FTC SDK 12.0</small></span><button type="button" class="copy">Copy</button></figcaption><pre tabindex="0"><code data-j></code></pre></figure>`;
      const out = () => { const bad = rows.find(r => !r.name.trim()); c.$("[data-j]").innerHTML = bad ? "Give every device a name." : HT.paint(hwJava(rows, "RobotHardware"), "java"); };
      const draw = () => { c.$("[data-l]").innerHTML = rows.map((r, i) => `<div data-i="${i}" style="display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr) auto auto;gap:8px;align-items:end;margin-bottom:8px"><input type="text" aria-label="Configuration name" value="${HT.esc(r.name)}" maxlength="40"><select aria-label="Type">${Object.keys(HW).map(t => `<option${t === r.type ? " selected" : ""}>${t}</option>`).join("")}</select><label class="ck" style="margin:0 0 10px;visibility:${/Motor|Servo/.test(r.type) ? "visible" : "hidden"}"><input type="checkbox"${r.rev ? " checked" : ""}>Reverse</label><button type="button" aria-label="Remove ${HT.esc(r.name)}">Remove</button></div>`).join(""); out(); };
      c.$("[data-l]").addEventListener("input", e => { const d = e.target.closest("[data-i]"), r = rows[+d.dataset.i]; r.name = d.querySelector("input[type=text]").value; r.type = d.querySelector("select").value; r.rev = /Motor|Servo/.test(r.type) && d.querySelector("input[type=checkbox]").checked; if (e.target.tagName === "SELECT") draw(); else out(); });
      c.$("[data-l]").addEventListener("click", e => { if (e.target.tagName === "BUTTON" && rows.length > 1) { rows.splice(+e.target.closest("[data-i]").dataset.i, 1); draw(); } });
      c.$("[data-a]").onclick = () => { rows.push({ name: "device " + (rows.length + 1), type: "Servo", rev: false }); draw(); };
      draw();
    }
  });

  window.HTools = { list, add, mount, stop, hwJava, HW, kit: { R, N, S, C, O, val, sync, put, f, clamp, L, INK, MUT, GRID } };
})();
