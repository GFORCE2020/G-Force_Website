/* Shared search helpers for the Rule Finder and the Scorer's foul helper: same-meaning words and spelling fixes. */
window.GF_WORDS = (function () {
  var STOP = {}; "a an the of to in on at is are be can i we my our it its for and or with what when how do does from by if into out-of not no please about tell me rule rules kitna kitne kitni kya hai hain kaise kab ka ki ke ko mein sakta sakte chahiye".split(" ").forEach(function (w) { STOP[w] = 1; });
  // Words that mean the same thing in FTC talk. Each group is searched together.
  var SYN = [
    ["pollen", "nectar", "ball", "element", "scoring", "artifact", "pixel", "sample", "specimen"],
    ["out", "eject", "leave", "outside", "launch", "throw", "threw", "shoot", "shot", "bounds", "fly", "flew"],
    ["field", "arena", "tile", "floor", "mat"],
    ["touch", "contact", "reach", "grab", "hold", "held", "hand"],
    ["size", "dimension", "big", "tall", "height", "wide", "extend", "expansion", "extension", "inch", "cube", "cm", "large"],
    ["penalty", "foul", "card", "violation", "warning", "disqualified", "dq", "punishment"],
    ["human", "player", "drive", "team", "coach", "driver", "student", "people", "person"],
    ["auto", "autonomous"],
    ["teleop", "driver-controlled", "tele"],
    ["pin", "pinning", "pinned", "trap", "trapped", "block", "stuck"],
    ["damage", "break", "broke", "broken", "ram", "smash", "crash", "destroy"],
    ["hit", "bump", "collide", "collision", "crash", "ram", "contact"],
    ["tip", "tipped", "flip", "flipped", "fell", "fall"],
    ["wire", "wiring", "cable", "awg", "gauge"],
    ["battery", "power", "volt", "12v", "charger", "charge", "powerbank"],
    ["camera", "webcam", "vision", "limelight", "gopro", "record", "video"],
    ["phone", "android", "hub", "controller", "tablet"],
    ["gamepad", "controller", "joystick", "ps4", "ps5", "xbox", "remote"],
    ["award", "judge", "judging", "portfolio", "interview", "prize"],
    ["inspection", "inspect", "inspector", "legal", "allowed", "check"],
    ["many", "limit", "max", "maximum", "number", "count"],
    ["endgame", "60", "minute", "last"],
    ["hive", "tip", "tipped", "cell", "seesaw"],
    ["flower", "garden"],
    ["wifi", "wi-fi", "wireless", "bluetooth", "hotspot", "internet", "network"],
    ["referee", "ref", "official"],
    ["replay", "rematch", "redo"],
    ["late", "delay", "slow", "time"],
    ["point", "score", "worth"],
    ["glasses", "goggles", "safety", "shoes"],
    ["3d", "printed", "print", "custom", "homemade"],
    ["buy", "bought", "cots", "kit", "ready-made"],
    ["weight", "heavy", "kg", "mass"],
    ["money", "sell", "fee", "pay"],
    ["alliance", "partner", "pick", "selection", "captain"]
  ];
  function stem(w) { return w.length > 4 && /es$/.test(w) && !/ses$/.test(w) ? w.slice(0, -2) : w.length > 3 && /s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w; }
  function words(s) { return String(s).toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(" ").filter(Boolean).map(stem); }
  var S2 = SYN.map(function (g) { return g.reduce(function (a, x) { return a.concat(words(x)); }, []); }), memo = {};
  function syn(w) { if (memo[w]) return memo[w]; var o = {}; S2.forEach(function (g) { if (g.indexOf(w) >= 0) g.forEach(function (x) { o[x] = 1; }); }); delete o[w]; return memo[w] = Object.keys(o); }
  // how many letters differ (a swap of two neighbours counts as one)
  function dist(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return 9;
    var p2, p = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) {
      var c = [i];
      for (j = 1; j <= b.length; j++) {
        c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1);
      }
      p2 = p; p = c;
    }
    return p[b.length];
  }
  // "polen" -> "pollen": only for words nobody uses, and only to a close word that is used (vocab: word -> how often)
  function fix(w, vocab) {
    if (vocab[w] || STOP[w] || w.length < 3 || /\d/.test(w)) return w;
    var best = w, bs = 99, max = w.length > 6 ? 2 : 1;
    for (var v in vocab) {
      if (v.length < 3) continue;
      if (v.indexOf(w) === 0) { if (bs > 0.5 || (bs === 0.5 && vocab[v] > vocab[best])) { bs = 0.5; best = v; } continue; } // still typing the word
      var d = dist(w, v, max); if (d > max) continue;
      if (w.length === 3 && (v[0] !== w[0] || v.length < 4)) continue; // short words: only a missing letter
      if (v[0] !== w[0]) { if (d > 1) continue; d += 0.6; } // "weather" is not "teacher"
      if (d < bs || (d === bs && vocab[v] > vocab[best])) { bs = d; best = v; }
    }
    return bs <= max + 0.6 ? best : w;
  }
  return { STOP: STOP, stem: stem, words: words, syn: syn, fix: fix };
})();
