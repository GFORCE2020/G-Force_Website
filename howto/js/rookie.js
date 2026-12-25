/* The rookie coding course: pages #rookie and #rookie/<lesson>. Content: content/rookie.js, engine: js/minijava.js */
(function () {
  "use strict";
  const { UNITS, LESSONS } = window.HOWTO_ROOKIE, esc = HT.esc, KEY = "gf-rookie", main = document.getElementById("main"), $ = s => main.querySelector(s), $$ = s => [...main.querySelectorAll(s)];
  let mem = { done: {}, code: {} }; try { const m = JSON.parse(localStorage.getItem(KEY)); if (m && m.done && m.code) mem = m; } catch (e) { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { } };
  const nDone = () => LESSONS.filter(l => mem.done[l.id]).length, next = () => LESSONS.find(l => !mem.done[l.id]);
  const KW = /\b(public|private|class|extends|void|int|double|float|boolean|String|return|new|if|else|while|for|true|false|null|static|final|this)\b/g;
  const paint = c => { const keep = []; const hold = (k, t) => { keep.push(`<i class="${k}">${t}</i>`); return `\u0001${keep.length - 1}\u0002`; }; return esc(c).replace(/\/\/.*|&quot;.*?&quot;|"[^"\n]*"/g, t => hold(t.startsWith("//") ? "c" : "s", t)).replace(/@\w+/g, t => hold("a", t)).replace(KW, t => hold("k", t)).replace(/\u0001(\d+)\u0002/g, (_, i) => keep[i]); };

  let run = null, raf = 0;
  const halt = () => { cancelAnimationFrame(raf); run = null; };

  function home(A) {
    halt(); const n = nDone(), go = next();
    A.show(`${A.crumbs([["Rookie coding course"]])}<header class="ph"><h1>Rookie coding course</h1><p>Learn to program an FTC robot from zero. ${LESSONS.length} short lessons. In each one you read one idea, answer one question, and then write code that a robot on the screen has to run.</p>
      <div class="ask"><a class="go" href="#rookie/${(go || LESSONS[0]).id}">${n ? go ? "Go on" : "Start again" : "Start"}</a><a href="#c/java">Java guides</a></div><p class="rk-p"><span><i style="width:${n / LESSONS.length * 100}%"></i></span>${n} of ${LESSONS.length} done</p></header>
      ${UNITS.map((u, i) => `<section><h2>${i + 1}. ${u[0]}</h2><p class="lead">${u[1]}</p><ul class="items">${LESSONS.filter(l => l.u === i).map(l => `<li><a class="it" href="#rookie/${l.id}"><span class="t">${esc(l.t)}</span><span class="m">${mem.done[l.id] ? `<span class="done">Done</span>` : ""}</span></a></li>`).join("")}</ul></section>`).join("")}
      <section><h2>Good to know</h2><p class="lead">The code box runs a small part of Java with the real FTC SDK names, on a simulated robot. It is made for learning and is not a full Java. In Android Studio you also need the import lines, which it adds for you. We have not run these lesson programs on a real robot.</p><p class="lead">First time on your own robot: put it on a stand so the wheels are off the ground, use low power, and keep a hand near Stop.</p><p class="lead">When you are done, go on with the <a href="#course/programming">Programming course</a> or <a href="../simulator/seasons/biobuzz.html?mode=code">run an autonomous in our simulator</a>.</p></section>`, "Rookie coding course");
  }

  function lesson(A, id) {
    const i = LESSONS.findIndex(l => l.id === id); if (i < 0) return home(A); halt();
    const l = LESSONS[i], pv = LESSONS[i - 1], ne = LESSONS[i + 1], bot = !!(l.w);
    A.show(`${A.crumbs([["Rookie coding course", "#rookie"], [UNITS[l.u][0]]])}
      <article class="rk"><div class="rk-a"><p class="rk-n">Lesson ${i + 1} of ${LESSONS.length}</p><h1>${esc(l.t)}</h1>${l.x.map(p => `<p>${p}</p>`).join("")}
        <pre tabindex="0"><code>${paint(l.e)}</code></pre>
        <h2>Piece by piece</h2><dl class="rk-l">${l.l.map(([c, m]) => `<div><dt><code>${esc(c)}</code></dt><dd>${esc(m)}</dd></div>`).join("")}</dl>
        <h2>Quick question</h2><div class="rk-q"><p id="rkq">${esc(l.q[0])}</p><div role="group" aria-labelledby="rkq">${l.q[1].map((o, k) => `<button type="button" data-o="${k}">${esc(o)}</button>`).join("")}</div><p class="rk-w" role="status"></p></div></div>
      <div class="rk-b"><h2>Your turn</h2><p>${l.k}</p>
        <div class="rk-e"><div class="rk-g" aria-hidden="true"></div><textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="Your code"></textarea></div>
        <p class="rk-t"><button type="button" class="btn solid" data-k="run">Run</button><button type="button" class="btn" data-k="hint">Hint</button><button type="button" class="btn" data-k="ans">Show an answer</button><button type="button" class="btn" data-k="reset">Start code</button></p>
        <div class="rk-r" role="status" aria-live="polite"></div>
        ${bot ? `<canvas width="640" height="${l.w.kind ? 640 : 300}" role="img" aria-label="The simulated robot"></canvas>` : ""}<div class="rk-o" hidden><b></b><pre></pre></div>
        <p class="rk-x">${pv ? `<a class="btn" href="#rookie/${pv.id}">Back</a>` : ""}${ne ? `<a class="btn" data-next href="#rookie/${ne.id}">Next lesson</a>` : `<a class="btn" data-next href="#rookie">To the overview</a>`}</p></div></article>`, l.t);
    const ta = $("textarea"), gut = $(".rk-g"), say = $(".rk-r"), box = $(".rk-o"), cv = $("canvas");
    const lines = () => { const n = ta.value.split("\n").length; gut.innerHTML = Array.from({ length: n }, (_, k) => `<span>${k + 1}</span>`).join(""); ta.style.height = Math.max(220, n * 22 + 26) + "px"; };
    ta.value = typeof mem.code[l.id] === "string" ? mem.code[l.id] : l.s; lines();
    ta.oninput = () => { mem.code[l.id] = ta.value.slice(0, 20000); save(); lines(); };
    ta.onkeydown = e => {
      const s = ta.selectionStart, b = ta.value.slice(0, s);
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); return go(); }
      if (e.key === "Escape") { ta.blur(); return; } // so Tab can leave the box
      if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); ta.setRangeText("    ", s, ta.selectionEnd, "end"); ta.oninput(); }
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); const ind = /[ \t]*/.exec(b.slice(b.lastIndexOf("\n") + 1))[0] + (/\{\s*$/.test(b) ? "    " : ""); ta.setRangeText("\n" + ind, s, ta.selectionEnd, "end"); ta.oninput(); }
    };
    $$("[data-o]").forEach(b => b.onclick = () => { const ok = +b.dataset.o === l.q[2]; $$("[data-o]").forEach(x => x.classList.remove("no")); b.classList.add(ok ? "yes" : "no"); if (ok) $$("[data-o]").forEach(x => { x.disabled = true; }); $(".rk-w").textContent = (ok ? "Right. " : "Not quite. ") + l.q[3]; });
    const tell = (c, h) => { say.className = "rk-r " + c; say.innerHTML = h; };
    const mark = n => { [...gut.children].forEach((s, k) => s.classList.toggle("bad", k + 1 === n)); };
    const oops = e => { if (!(e instanceof MiniJava.Oops)) { console.error(e); return tell("bad", "Something went wrong in the course itself. Try again, or tell us."); } mark(e.line); tell("bad", `<b>Line ${e.line}</b> ${esc(e.message)}`); };
    const output = r => { const t = r.op ? r.tel.map(([k, v]) => k ? `${k} : ${v}` : v).join("\n") : r.out.join("\n"); box.hidden = !t && !r.op; box.querySelector("b").textContent = r.op ? "Driver Hub" : "Output"; box.querySelector("pre").textContent = t || "(empty)"; };
    const btn = $('[data-k="run"]');
    function fin(r) {
      btn.textContent = "Run"; run = null; if (r.w.kind || cv) draw(cv, r, l); output(r);
      const m = l.ck(r) || (r.stuck ? "Your loop keeps going after Stop. Put opModeIsActive() in every while." : null);
      if (m) { const k = ta.value.split("\n").findIndex(x => /"[^"]*\/n[^"]*"/.test(x.replace(/^\s*\/\/.*/, ""))) + 1; mark(k); return tell("bad", esc(m) + (k ? ` <b>Line ${k}</b> A new line in text is \\n with a backslash, not /n.` : "")); }
      mem.done[l.id] = 1; save(); tell("ok", `<b>It works.</b> ${ne ? "On to the next one." : "You finished the course. Now try it on your own robot."}`); $("[data-next]").classList.add("solid");
    }
    function go() {
      if (run) { run.stopped = true; run.end(); return; } mark(0); tell("", ""); box.hidden = true; let r;
      try { r = new MiniJava.Runner(ta.value, { world: l.w, drive: l.d, limit: l.lim }); r.src = ta.value; } catch (e) { return oops(e); }
      if (!r.op) { try { r.all(); } catch (e) { output(r); return oops(e); } return fin(r); }
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) { try { r.all(); } catch (e) { return oops(e); } return fin(r); }
      run = r; btn.textContent = "Stop"; if (cv) cv.scrollIntoView({ block: "nearest" }); let last = performance.now(); const mine = r;
      const f = now => {
        if (run !== mine || !ta.isConnected) { if (run === mine) run = null; return; } let dt = Math.min(0.3, (now - last) / 1000) * 1.4; last = now;
        try { while (dt > 0 && !r.finished) { r.tick(0.01); dt -= 0.01; } } catch (e) { run = null; btn.textContent = "Run"; output(r); if (cv) draw(cv, r, l); return oops(e); }
        if (cv) draw(cv, r, l); output(r); tell("", r.done ? "" : r.started ? `Running, ${r.st.toFixed(1)} s` : "Init");
        if (r.finished) return fin(r); raf = requestAnimationFrame(f);
      }; raf = requestAnimationFrame(f);
    }
    const act = { run: go, hint: () => tell("", esc(l.h)), ans: () => { ta.value = l.a; ta.oninput(); mark(0); tell("", "This is one answer. Read it line by line, then run it."); }, reset: () => { ta.value = l.s; delete mem.code[l.id]; save(); lines(); mark(0); tell("", ""); } };
    $$("[data-k]").forEach(b => b.onclick = act[b.dataset.k]);
    if (cv) draw(cv, { w: new MiniJava.World(l.w) }, l);
  }

  /* the robot from above (field lessons) or from the side (arm and claw) */
  function draw(cv, r, l) {
    const g = cv.getContext("2d"), W = cv.width, H = cv.height, w = r.w; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#141413"; g.fillRect(0, 0, W, H);
    if (!w.kind) {
      const m = w.motors.arm, a = (m ? m.ticks / 1000 * 110 - 10 : 0) * Math.PI / 180, x = 230, y = 215; g.fillStyle = "#2a2a27"; g.fillRect(0, 262, W, 4);
      g.fillStyle = "#e9ecef"; g.fillRect(130, 222, 190, 22); g.fillStyle = "#d4ff1a"; for (const k of [158, 292]) { g.beginPath(); g.arc(k, 246, 17, 0, 7); g.fill(); } g.fillStyle = "#c62828"; g.fillRect(130, 230, 190, 14); g.fillStyle = "#fff"; g.font = "900 13px Arial"; g.fillText("19013", 203, 242);
      g.strokeStyle = "#e9ecef"; g.lineWidth = 14; g.lineCap = "round"; const ex = x + Math.cos(a) * 170, ey = y - Math.sin(a) * 170; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke(); g.fillStyle = "#d4ff1a"; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill();
      const c = w.servos.claw ? w.servos.claw.pos : 0; g.save(); g.translate(ex, ey); g.rotate(-a); g.lineWidth = 7; g.strokeStyle = "#d4ff1a"; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(18, s * (6 + c * 24)); g.lineTo(42, s * (3 + c * 20)); g.stroke(); } g.restore();
      g.fillStyle = "#f4f4ee"; g.font = "600 18px Space Grotesk, Arial"; g.fillText(`arm ${Math.round(m ? m.ticks : 0)} ticks`, 440, 40); g.fillText(`claw ${c.toFixed(1)}`, 440, 66); return;
    }
    const k = W / 144, X = x => (x + 72) * k, Y = y => (72 - y) * k; g.strokeStyle = "#2a2a27"; g.lineWidth = 2; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(i * W / 6, 0); g.lineTo(i * W / 6, H); g.moveTo(0, i * H / 6); g.lineTo(W, i * H / 6); g.stroke(); }
    g.strokeStyle = "#5a5a54"; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, H - 6);
    if (w.zone) { const [x, y, a, b] = w.zone; g.fillStyle = "#3ddc6b33"; g.strokeStyle = "#3ddc6b"; g.lineWidth = 3; g.fillRect(X(x - a / 2), Y(y + b / 2), a * k, b * k); g.strokeRect(X(x - a / 2), Y(y + b / 2), a * k, b * k); }
    g.strokeStyle = "#d4ff1a"; g.lineWidth = 4; g.setLineDash([10, 8]); g.beginPath(); w.path.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.stroke(); g.setLineDash([]);
    g.save(); g.translate(X(w.x), Y(w.y)); g.rotate(-w.h * Math.PI / 180); const s = 17 * k; g.fillStyle = "#101113"; for (const a of [-1, 1]) for (const b of [-1, 1]) g.fillRect(a * s * 0.46 - 7, b * s * 0.3 - 13, 14, 26);
    g.fillStyle = "#e9ecef"; g.fillRect(-s * 0.4, -s / 2, s * 0.8, s); g.fillStyle = "#d4ff1a"; g.fillRect(-s * 0.4, -s / 2, s * 0.8, 8); g.beginPath(); g.moveTo(0, -s * 0.32); g.lineTo(9, -s * 0.12); g.lineTo(-9, -s * 0.12); g.fill(); g.fillStyle = "#c62828"; g.fillRect(-s * 0.4, s / 2 - 20, s * 0.8, 20); g.fillStyle = "#fff"; g.font = "900 15px Arial"; g.textAlign = "center"; g.fillText("19013", 0, s / 2 - 5); g.restore();
  }

  window.HROOKIE = { home, open: (A, p) => p[1] ? lesson(A, p[1]) : home(A), card: () => { const n = nDone(); return `<section><h2>New to code? Start here</h2><a class="rk-c" href="#rookie"><span><b>Rookie coding course</b><span>From your first variable to your first autonomous, in ${LESSONS.length} short lessons. You write real FTC Java and a robot on the screen drives it.</span><em>${n ? `Go on, ${n} of ${LESSONS.length} done` : "Start lesson 1"}</em></span></a></section>`; } };
})();
