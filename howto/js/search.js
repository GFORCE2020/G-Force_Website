/* Search over guides, their sections, tools and glossary terms. Runs fully in the browser. */
(function () {
  "use strict";
  const STOP = new Set("a an the to of in on for is are my our your i do does how what why when where which with and or it its this that not can be use using get make from at as into me we".split(" "));
  const SYN = {
    rr: "road runner", roadrunner: "road runner", odo: "odometry", ll: "limelight", ll3a: "limelight", ds: "driver hub", rc: "control hub", hub: "hub",
    dt: "drivetrain", joystick: "stick", controller: "gamepad", webcam: "camera", ball: "pollen", balls: "pollen", yellow: "pollen", neural: "model", ai: "machine learning",
    ml: "machine learning", auton: "autonomous", auto: "autonomous", gyro: "imu", broken: "problem", backwards: "reverse", backward: "reverse", opposite: "reverse", wrong: "wrong",
    strafing: "strafe", shooter: "launcher", flywheel: "flywheel", gun: "launcher", colour: "color", colours: "color", print: "3d printing", wifi: "wi-fi"
  };
  const stem = w => w.length > 4 ? w.replace(/(ings?|ers?|ed|es|s)$/, "") : w.replace(/s$/, "");
  const words = s => (s.toLowerCase().match(/[a-z0-9]+(?:[-.][a-z0-9]+)*/g) || []);
  const toks = s => { const r = []; words(s).forEach(w => { r.push(stem(w)); if (w.includes("-")) w.split("-").forEach(x => r.push(stem(x))); }); return r; };

  function near(a, b) { // one typo apart
    if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
    let i = 0, j = 0, e = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (e++) return false;
      if (a[i] === b[j + 1] && a[i + 1] === b[j]) { i += 2; j += 2; }
      else if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
    }
    return e + (a.length - i) + (b.length - j) <= 1;
  }
  const docs = [];
  function field(s, w) { return { t: toks(s), w }; }
  function add(d) { docs.push(d); }
  function addGuide(a, catName) {
    const fix = a.cat === "fixes";
    add({ type: fix ? "Fix" : "Guide", title: a.title, sub: catName, href: "#a/" + a.id, a, f: [field(a.title, 10), field(a.find.join(" "), 9), field(a.tags.join(" "), 6), field(catName, 4), field(a.sum || "", 3), field(a.text, .8)] });
    a.find.forEach(q => add({ type: fix ? "Fix" : "Guide", title: a.title, sub: "“" + q + "”", href: "#a/" + a.id, a, q: 1, f: [field(q, 10), field(a.title, 2)] }));
    if (!fix) a.heads.forEach(h => add({ type: "Section", title: h.text, sub: a.title, href: "#a/" + a.id + "/" + h.id, a, h: 1, f: [field(h.text, 7), field(a.title, 3), field(a.tags.join(" "), 1.5)] }));
  }
  function score(d, q) {
    let sum = 0, hit = 0;
    for (const w of q) {
      let best = 0;
      for (const f of d.f) {
        let m = 0;
        for (const t of f.t) {
          if (t === w) { m = 1; break; }
          if (w.length > 1 && t.startsWith(w)) m = Math.max(m, .75);
          else if (w.length > 4 && near(w, t)) m = Math.max(m, .5);
        }
        if (m) best = Math.max(best, m * f.w);
      }
      if (best) hit++;
      sum += best;
    }
    if (!hit || hit < Math.ceil(q.length * .6)) return 0;
    const extra = d.f[0].t.filter(t => !STOP.has(t)).length;
    return sum * (hit / q.length) * (1 + .35 / (1 + Math.max(0, extra - q.length))) * (d.h ? .8 : 1);
  }
  function query(s, n) {
    const raw = words(s); let q = raw.filter(w => !STOP.has(w)); if (!q.length) q = raw;
    q = [...new Set(q.flatMap(w => (SYN[w] ? SYN[w].split(" ") : [w])).map(stem))];
    if (!q.length) return [];
    // Words that tell us something is broken: show the fixes first.
    const bad = /\b(not|wont|won't|doesn't|doesnt|cannot|can't|cant|no|fix|problems?|errors?|fails?|failed|wrong|broken|stuck|crash\w*|slow|drifts?|jumps?|lost|missing|black|blurry|hot|low)\b/i.test(s);
    const seen = {}, r = [];
    docs.map(d => [score(d, q) * (bad && d.type === "Fix" ? 1.6 : 1), d]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).forEach(([v, d]) => {
      const key = d.h ? d.href : d.href.split("/").slice(0, 2).join("/");
      if (seen[key]) return; seen[key] = 1;
      r.push(Object.assign({ v }, d));
    });
    return r.slice(0, n || 8);
  }
  window.HS = { add, addGuide, field, query, docs };
})();
