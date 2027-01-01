/* G-FORCE #19013 · the countdown on the home page. Every number is built from POLLEN: when a digit changes, the balls
   fly to their new places, spare ones drop to the floor and new ones are thrown up. The date comes from assets/home/events.js. */
(function () {
  const sec = document.getElementById("next"), E = window.GFEvents; if (!sec || !E) return;
  const card = sec.querySelector(".cd"), cv = card.querySelector("canvas"), g = cv.getContext("2d"), cells = [...card.querySelectorAll(".cdc i")];
  const strip = card.querySelector(".cdf"), fact = strip.querySelector("p"), calm = matchMedia("(prefers-reduced-motion: reduce)");
  const F = { 0: "01110100011000110001100011000101110", 1: "00100011000010000100001000010001110", 2: "01110100010000100110010001000011111", 3: "01110100010000100110000011000101110", 4: "00010001100101010010111110001000010", 5: "11111100001111000001000011000101110", 6: "01110100001000011110100011000101110", 7: "11111000010001000100010000100001000", 8: "01110100011000101110100011000101110", 9: "01110100011000101111000010000101110",
    G: "01110100011000010111100011000101110", A: "01110100011000111111100011000110001", M: "10001110111010110101100011000110001", E: "11111100001000011110100001000011111", D: "11110100011000110001100011000111110", Y: "10001100010101000100001000010000100", "!": "00100001000010000100001000000000100" };
  /* the events on the buttons, in date order. Once one is over the next one takes its place, and the box hides after the last */
  const EV = [
    { id: "2026/INMUQ", road: "Road to Mumbai", name: "Mumbai <em>Qualifier</em>", say: "Mumbai Qualifier", facts: ["Last season, at this same school, we won the <b>1st place Inspire Award</b>", "We were also in the <b>Finalist Alliance</b> here last season", "<b>1st place Inspire Award</b> at the India Championship, 2025–26", "<b>Finalist Alliance Captain</b> in the Jackson Division at Worlds, 2025–26", "Team 19013, from Mumbai. <b>This one is at home</b>"] },
    { id: "2026/INCMP", road: "Road to nationals", name: "India <em>Championship</em>", say: "India Championship", facts: ["The national championship, <b>for teams that qualify</b>", "Last season we won the <b>1st place Inspire Award</b> at the India Championship", "We ranked <b>#2 of 45 teams</b> in qualification there last season", "<b>Winning Alliance</b> at the India Championship, 2023–24"] }
  ].filter(x => { const e = E.get(x.id); if (e) { x.T0 = E.begins(e); x.T1 = Date.parse(e.end + "T23:59:59" + e.tz); } return e; });
  const tabs = [...card.querySelectorAll(".cdt button")]; if (!EV.length) return;
  let cur = null, T0 = 0, T1 = 0;
  let W = 0, H = 0, R = 1, bg = null, n = 0, hold = false, balls = [], shown = [], floor = 0, pitch = 8, seen = false, last = 0, raf = 0, old = "", ptr = null, sp = {};

  /* one ball, drawn once and then copied: yellow POLLEN, red and blue NECTAR, all with holes */
  function sprite(d, c, dark) {
    const k = document.createElement("canvas"), n = k.width = k.height = Math.max(4, Math.ceil(d * R)), x = k.getContext("2d"), r = n / 2, s = x.createRadialGradient(r * .7, r * .6, r * .1, r, r, r);
    s.addColorStop(0, "#fff"); s.addColorStop(.22, c); s.addColorStop(1, dark); x.fillStyle = s; x.beginPath(); x.arc(r, r, r * .96, 0, 7); x.fill();
    x.fillStyle = "#0009"; [[1, 1, .17], [.52, .82, .13], [1.42, .72, .13], [1.5, 1.28, .12], [.62, 1.38, .13], [1.08, 1.64, .1], [.98, .4, .1]].forEach(([a, b, q]) => { x.beginPath(); x.arc(a * r, b * r, q * r, 0, 7); x.fill(); });
    return k;
  }
  const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

  /* Mumbai at night: towers, the sea and the Bandra-Worli Sea Link */
  function city() {
    bg = document.createElement("canvas"); bg.width = cv.width; bg.height = cv.height; const x = bg.getContext("2d"), q = rnd(19013); x.scale(R, R);
    const sea = floor - Math.min(74, H * .15); let s = x.createLinearGradient(0, 0, 0, sea); s.addColorStop(0, "#0b0b0b"); s.addColorStop(.55, "#1d210e"); s.addColorStop(1, "#5a6619"); x.fillStyle = s; x.fillRect(0, 0, W, sea);
    for (const [col, lit, hi, w0] of [["#1b1f10", "#d4ff1a40", .62, 34], ["#0e0f0a", "#ffd21a80", .4, 26]]) for (let a = -10; a < W;) {
      const w = w0 * (.6 + q() * .9), h = (H * hi) * (.25 + q() * q() * .95), top = sea - h; x.fillStyle = col; x.fillRect(a, top, w, h); const z = q(); if (z > .72) x.fillRect(a + w / 2 - 1, top - 18, 2, 18); else if (z < .2) { x.beginPath(); x.moveTo(a, top); x.lineTo(a + w / 2, top - w * .5); x.lineTo(a + w, top); x.fill(); }
      x.fillStyle = lit; for (let y = top + 8; y < sea - 6; y += 9) for (let b = a + 5; b < a + w - 5; b += 7) if (q() > .72) x.fillRect(b, y, 2.4, 3.4); a += w + q() * 8;
    }
    s = x.createLinearGradient(0, sea, 0, floor); s.addColorStop(0, "#1c2009"); s.addColorStop(1, "#0b0b0b"); x.fillStyle = s; x.fillRect(0, sea, W, H - sea);
    x.fillStyle = "#d4ff1a18"; for (let i = 0; i < W / 9; i++) x.fillRect(q() * W, sea + 6 + q() * (floor - sea - 8), 10 + q() * 34, 1.2);
    const deck = sea - 4, hp = Math.min(150, H * .34); x.fillStyle = "#6f7a35"; x.fillRect(0, deck, W, 3); for (let a = 12; a < W; a += 44) x.fillRect(a, deck, 3, 15);
    for (const c of W < 620 ? [W * .5] : [W * .3, W * .7]) {
      const span = Math.min(W * .19, 190); x.strokeStyle = "#d4ff1a55"; x.lineWidth = 1; for (let i = 1; i <= 11; i++) for (const d of [-1, 1]) { x.beginPath(); x.moveTo(c, deck - hp * (.5 + i * .043)); x.lineTo(c + d * span * i / 11, deck); x.stroke(); }
      x.strokeStyle = "#8d9a45"; x.lineWidth = 4; x.beginPath(); x.moveTo(c, deck - hp); x.lineTo(c, deck - hp * .55); x.lineTo(c - 15, deck + 15); x.moveTo(c, deck - hp * .55); x.lineTo(c + 15, deck + 15); x.stroke();
    }
    /* keep the numbers easy to read */
    s = x.createLinearGradient(0, 0, 0, H); s.addColorStop(0, "#0b0b0bb8"); s.addColorStop(.5, "#0b0b0b38"); s.addColorStop(1, "#0b0b0b00"); x.fillStyle = s; x.fillRect(0, 0, W, H);
    const d = Math.max(11, pitch * 1.1), kinds = [sp.y, sp.y, sp.y, sp.r, sp.y, sp.y, sp.b]; for (let i = 0; i < Math.min(16, W / 46); i++) { const left = i % 2, a = left ? q() * W * .2 : W - q() * W * .2; x.drawImage(kinds[i % 7], a - d / 2, floor - d, d, d); }
  }

  /* show one event: its name, date, link and facts. The balls then fly to the new number */
  function pick(x) {
    const was = cur, y = () => cells.map(c => { const b = c.getBoundingClientRect(), o = card.getBoundingClientRect(); return Math.round(b.top - o.top) + "," + Math.round(b.height); }).join(), at = was && y(); cur = x; T0 = x.T0; T1 = x.T1;
    card.querySelector(".cdh small").textContent = "G-FORCE 19013 · " + x.road; card.querySelector(".cdh h2").innerHTML = x.name; card.querySelector("[data-ev-when]").dataset.evWhen = x.id; E.fill();
    card.querySelector(".cde").href = "https://ftc-events.firstinspires.org/" + x.id; sec.setAttribute("aria-label", "Countdown to the " + x.say); n = 0; fact.innerHTML = x.facts[0];
    tabs.forEach(b => b.setAttribute("aria-pressed", b.dataset.ev === x.id)); if (!was) return;
    if (at !== y()) { W = 0; size(); } else { old = "-"; read(Date.now()); if (calm.matches) draw(); }
  }
  function digits(now) {
    if (now >= T0) return "GAMEDAY!"; const s = Math.max(0, Math.floor((T0 - now) / 1000)), p = n => String(Math.min(99, n)).padStart(2, "0");
    return p(Math.floor(s / 86400)) + p(Math.floor(s / 3600) % 24) + p(Math.floor(s / 60) % 60) + p(s % 60);
  }
  function spots(i, ch) {
    const c = cells[i >> 1].getBoundingClientRect(), o = card.getBoundingClientRect(), x0 = c.left - o.left + c.width / 2 + (i % 2 ? pitch * .5 : -pitch * 5.5) + pitch / 2, y0 = c.top - o.top + c.height / 2 - pitch * 3, a = [];
    [...F[ch]].forEach((b, k) => { if (b === "1") a.push([x0 + (k % 5) * pitch, y0 + Math.floor(k / 5) * pitch]); }); return a;
  }
  function set(str, snap) {
    [...str].forEach((ch, i) => {
      if (shown[i] === ch && !snap) return; shown[i] = ch; let want = spots(i, ch), have = balls.filter(b => b.d === i && !b.drop);
      if (snap) { balls = balls.filter(b => b.d !== i); have = []; want.forEach(([x, y]) => balls.push({ d: i, x, y, tx: x, ty: y, vx: 0, vy: 0, a: 1 })); return; }
      want = want.filter(([x, y]) => { const k = have.findIndex(b => Math.abs(b.tx - x) + Math.abs(b.ty - y) < 1); if (k < 0) return true; have.splice(k, 1); return false; });
      want.forEach(([x, y]) => {
        let k = -1, m = 1e9; have.forEach((b, j) => { const q = Math.hypot(b.tx - x, b.ty - y); if (q < m) { m = q; k = j; } });
        if (k >= 0) { const b = have.splice(k, 1)[0]; b.tx = x; b.ty = y; b.vy -= 60 + Math.random() * 60; }
        else balls.push({ d: i, x: x + (Math.random() - .5) * 90, y: floor - pitch / 2, tx: x, ty: y, vx: 0, vy: -240 - Math.random() * 120, a: 1 });
      });
      have.forEach(b => { b.drop = .001; b.vx = (Math.random() - .5) * 90; b.vy = -70 - Math.random() * 70; });
    });
  }
  function move(dt) {
    const near = Math.max(34, pitch * 5);
    for (const b of balls) {
      if (b.drop) { b.drop += dt; b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.y > floor - pitch / 2) { b.y = floor - pitch / 2; b.vy *= -.45; b.vx *= .8; } b.a = Math.min(1, (1.7 - b.drop) * 2); continue; }
      b.vx += ((b.tx - b.x) * 130 - b.vx * 15) * dt; b.vy += ((b.ty - b.y) * 130 - b.vy * 15) * dt;
      if (ptr) { const x = b.x - ptr[0], y = b.y - ptr[1], q = Math.hypot(x, y) || 1; if (q < near) { const f = (1 - q / near) * 5200 * dt; b.vx += x / q * f; b.vy += y / q * f; } }
      b.x += b.vx * dt; b.y += b.vy * dt;
    }
    balls = balls.filter(b => !b.drop || b.drop < 1.7);
  }
  function draw() {
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, 0, 0); g.setTransform(R, 0, 0, R, 0, 0); const d = pitch * .98;
    if (W >= 620 && shown[0] !== "G") for (let i = 0; i < 3; i++) { const a = cells[i].getBoundingClientRect(), b = cells[i + 1].getBoundingClientRect(), o = card.getBoundingClientRect(), x = (a.right + b.left) / 2 - o.left, y = a.top - o.top + a.height / 2; g.drawImage(sp.r, x - d * .6, y - pitch * 1.9, d * 1.2, d * 1.2); g.drawImage(sp.b, x - d * .6, y + pitch * .7, d * 1.2, d * 1.2); }
    for (const b of balls) { g.globalAlpha = Math.max(0, b.a); g.drawImage(sp.y, b.x - d / 2, b.y - d / 2, d, d); } g.globalAlpha = 1;
  }
  function read(now) {
    const left = EV.filter(x => now <= x.T1); if (!left.length) { sec.hidden = true; return; }
    tabs.forEach(b => { b.hidden = left.length < 2 || !left.some(x => x.id === b.dataset.ev); }); if (now > T1) return pick(left[0]);
    const s = digits(now); if (s === old) return; card.classList.toggle("on", now >= T0);
    if (s.slice(0, 6) !== old.slice(0, 6)) card.querySelector("[role=timer]").setAttribute("aria-label", now >= T0 ? "Game day" : +s.slice(0, 2) + " days, " + +s.slice(2, 4) + " hours and " + +s.slice(4, 6) + " minutes to go");
    set(s, !old || calm.matches); old = s;
  }
  function frame(t) { raf = 0; if (!seen || document.hidden || sec.hidden) return; const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; read(Date.now()); if (!calm.matches) { move(dt / 2); move(dt / 2); } draw(); go(); }
  function go() { if (!raf && W) raf = requestAnimationFrame(frame); }
  function size() {
    const b = card.getBoundingClientRect(); if (!b.width) return; if (Math.abs(b.width - W) < 1 && Math.abs(b.height - H) < 1) return; W = b.width; H = b.height; R = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * R); cv.height = Math.round(H * R); floor = strip.getBoundingClientRect().top - b.top; const c = cells[0].getBoundingClientRect(); pitch = Math.min(c.width / 11.6, c.height / 7.2);
    sp = { y: sprite(pitch * 1.2, "#ffd21a", "#a87700"), r: sprite(pitch * 1.4, "#e23b3b", "#6d1010"), b: sprite(pitch * 1.4, "#2f6bff", "#0c2a86") }; city(); shown = []; balls = []; old = ""; read(Date.now()); draw();
  }
  pick(EV.find(x => Date.now() <= x.T1) || EV[0]);
  new ResizeObserver(size).observe(card); new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) { size(); last = performance.now(); go(); } }).observe(card);
  document.addEventListener("visibilitychange", () => { last = performance.now(); go(); });
  const at = e => { const b = card.getBoundingClientRect(); ptr = [e.clientX - b.left, e.clientY - b.top]; };
  card.addEventListener("pointermove", at); card.addEventListener("pointerdown", at); ["pointerleave", "pointercancel"].forEach(k => card.addEventListener(k, () => { ptr = null; })); card.addEventListener("pointerup", e => { if (e.pointerType !== "mouse") ptr = null; });
  tabs.forEach(b => b.addEventListener("click", () => { const x = EV.find(q => q.id === b.dataset.ev); if (x && x !== cur) { pick(x); last = performance.now(); go(); } }));
  strip.addEventListener("pointerenter", () => { hold = true; }); strip.addEventListener("pointerleave", () => { hold = false; });
  setInterval(() => { if (!seen || hold || document.hidden || calm.matches) return; fact.classList.add("sw"); setTimeout(() => { fact.innerHTML = cur.facts[n = (n + 1) % cur.facts.length]; fact.classList.remove("sw"); }, 300); }, 6000);
})();
