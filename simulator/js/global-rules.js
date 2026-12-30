// global-rules.js — what a real simulator run can and cannot contain.
// Every device that shows the global leaderboard runs these checks again on every score it receives,
// so a score that does not match its own run log and robot path is never shown.

import { countsToday } from './daily.js';

const no = (code, msg) => { throw Object.assign(new Error(msg), { code }); };

/* ---------- simulator rules: what a real run can and cannot contain ----------
   [label, points for one, most that can happen in one run, seconds between two, periods]
   Point values are the same as in simulator/js/seasons/*.js */
const ONCE = 1;
const SEASONS = {
  biobuzz: {
    rules: [["HIVE TIP", 20, 60, 1.5], ["LEAVE", 3, ONCE, 0, "AUTO"], ["PARK: LOADING ZONE", 5, ONCE], ["Elements left in upward CELL (#)", 2, 5], ["FLOWER # : owned", 2, 60], ["FLOWER # : bottom", 5, ONCE], ["GARDEN (#)", 1, 60]],
    check: [[-45, 45], [-45, -45], [0, -45], [45, -45], [45, 45], [0, 45]],
    park: { red: [-72, -59, -47, -24], blue: [59, 72, 24, 47] }
  },
  decode: {
    rules: [["CLASSIFIED ARTIFACT", 3, 200, 0], ["OVERFLOW ARTIFACT", 1, 200, 0], ["LEAVE", 3, ONCE, 0, "AUTO"], ["PATTERN (# match", 2, 9], ["DEPOT (#)", 1, 40], ["BASE: fully returned", 10, ONCE, 0, "TELEOP"], ["BASE: partially returned", 5, ONCE, 0, "TELEOP"]],
    check: [[-48, 50], [0, 20], [48, 50], [48, -30], [0, -40], [-48, -30]],
    park: { red: [-42.4, -24.4, 28.7, 46.7], blue: [24.4, 42.4, 28.7, 46.7] }
  },
  "into-the-deep": {
    rules: [["HIGH BASKET", 8, 60, 1], ["LOW BASKET", 4, 60, 1], ["HIGH CHAMBER SPECIMEN", 10, 40, 1], ["LOW CHAMBER SPECIMEN", 6, 40, 1], ["NET ZONE SAMPLES (#)", 2, 60], ["PARK: OBSERVATION ZONE", 3, ONCE], ["ASCENT level 1", 3, ONCE], ["ASCENT level 2", 15, ONCE, 0, "TELEOP"], ["ASCENT level 3", 30, ONCE, 0, "TELEOP"]],
    check: [[-40, -40], [0, -45], [40, -40], [45, 0], [40, 40], [0, 45], [-40, 40]],
    park: { red: [57, 72, -72, -34], blue: [-72, -57, 34, 72] }
  },
  centerstage: {
    rules: [["Navigating: parked Backstage", 5, ONCE, 0, "AUTO"], ["Backdrop Pixels (#)", { AUTO: 5, TELEOP: 3 }, 39], ["Backstage Pixels (#)", { AUTO: 3, TELEOP: 1 }, 60], ["Purple Pixel on the randomized Spike Mark", 10, ONCE, 0, "AUTO"], ["Yellow Pixel on the matching Backdrop spot", 10, ONCE, 0, "AUTO"], ["Set Bonus (#", 10, 3, 0, "TELEOP"], ["Suspended from the Rigging", 20, ONCE, 0, "TELEOP"], ["Parked Backstage", 5, ONCE, 0, "TELEOP"], ["Drone in Landing Zone #", { 1: 30, 2: 20, 3: 10 }, ONCE, 0, "TELEOP"]],
    check: [[-36, 36], [0, 30], [0, -6], [36, -36], [36, 36], [-36, -36]],
    park: null
  }
};
// Matches against the AI robots: ai<robots on each side>-<level>. The score is the whole alliance's.
const AI = {}; for (const n of [1, 2]) for (const l of ["easy", "normal", "hard", "expert"]) AI[`ai${n}-${l}`] = 158;
const EVENTS = { ...AI, match: 158, blitz: 60, auto: 30, sprint: 0, park: 0 };   // seconds of simulator time; 0 = fastest time wins
const TOP_SPEED = 100;   // inches per second. Ranked robots reach 94.5 with boost.

/* Counts the score again from the list of things that happened. Returns the points or refuses. */
function countScore(season, event, log, len = EVENTS[event]) {
  const S = SEASONS[season], seen = {}, full = len === 158, pair = event.startsWith("ai2");
  if (!Array.isArray(log) || log.length > 500) no(422, "The run log is not valid.");
  let total = 0, prev = 0;
  for (const e of log) {
    if (!Array.isArray(e) || e.length !== 4) no(422, "The run log is not valid.");
    const [t, period, label, pts] = e;
    if (!Number.isFinite(t) || t < prev - .01 || t > len + 1 || typeof label !== "string" || label.length > 90) no(422, "The run log is not valid.");
    prev = t;
    const want = event === "blitz" ? ["TELEOP"] : event === "auto" ? ["AUTO"] : ["AUTO", "TELEOP"];
    if (!want.includes(period) || (full && period === "AUTO" && t > 39) || (full && period === "TELEOP" && t < 29)) no(422, "Points were logged in the wrong period.");
    const n = +(label.match(/\((\d+)/) || [])[1];
    const r = S.rules.find(x => label.startsWith(x[0].split("#")[0].trimEnd()) && (!x[0].startsWith("FLOWER") || label.includes(x[0].split(": ")[1])));
    if (!r || (r[4] && r[4] !== period)) no(422, "This run has points that the season does not have.");
    const many = r[0].includes("(#") || r[0] === "FLOWER # : owned", id = period + "|" + (r[0].startsWith("FLOWER") ? label.replace(/\d+ elements/, "") : r[0]);
    let each = r[1], count = 1;
    if (typeof each === "object") each = each[period] ?? each[label.slice(-1)];
    if (many) { count = r[0].startsWith("FLOWER") ? +(label.match(/(\d+) elements/) || [])[1] : n; if (!(count >= 1 && count <= r[2])) no(422, "This run has more points than is possible."); }
    const s = seen[id] = seen[id] || { n: 0, t: -99 }; s.n++;
    if (s.n > (many ? 1 : pair && /^(LEAVE|PARK)/.test(r[0]) ? 2 : r[2]) || (r[3] && s.n > 1 && t - s.t < r[3] - .05)) no(422, "This run has more points than is possible.");
    s.t = t;
    if (pts !== each * count) no(422, "The points do not match the season's rules.");
    total += pts;
  }
  return total;
}
/* The robot's positions: [seconds, x, z]. Checks the speed, the walls, and that the whole run is there. */
function checkTrace(tr, end, gap, jumps) {
  if (!Array.isArray(tr) || tr.length < 2 || tr.length > 4000) no(422, "The robot's path is missing.");
  let p = null, far = 0;
  for (const s of tr) {
    if (!Array.isArray(s) || s.length !== 3 || !s.every(Number.isFinite) || Math.abs(s[1]) > 72 || Math.abs(s[2]) > 72) no(422, "The robot's path is not valid.");
    if (p) {
      const dt = s[0] - p[0]; if (dt <= 0 || dt > gap * 3 + .2) no(422, "The robot's path has a hole in it.");
      const d = Math.hypot(s[1] - p[1], s[2] - p[2]); if (d > TOP_SPEED * dt + 2 && --jumps < 0) no(422, "The robot moved faster than a ranked robot can.");
      far += d;
    } else if (s[0] > gap * 3 + .2) no(422, "The start of the run is missing.");
    p = s;
  }
  if (Math.abs(p[0] - end) > gap * 3 + .2) no(422, "The end of the run is missing.");
  return far;
}
function judge(season, event, alliance, b) {
  const S = SEASONS[season], len = EVENTS[event];
  if (len) { checkTrace(b.trace, len, .5, len === 158 ? 4 : 2); const ai = event in AI; if (ai && season !== "biobuzz") no(422, "There are no AI matches in this season."); return { score: countScore(season, event, b.log), opp: ai ? countScore(season, event, b.opp) : null, time: null, real: len }; }
  const time = Math.round(Number(b.time) * 100) / 100, extra = Number(b.penalties || 0); // rounded first, so the sender and every viewer count the same score
  if (!(time > .5 && time < 300) || !Number.isInteger(extra) || extra < 0 || extra > 200) no(422, "That time is not possible.");
  const drive = time - extra; checkTrace(b.trace, drive, .1, 0);
  if (event === "sprint") {
    let i = 0; for (const [, x, z] of b.trace) if (i < S.check.length && Math.hypot(x - S.check[i][0], z - S.check[i][1]) < 21) i++;
    if (i < S.check.length) no(422, "Not every checkpoint was reached.");
  } else {
    if (time > 20.5) no(422, "That time is not possible.");
    const z = S.park && S.park[alliance], q = b.trace[b.trace.length - 1];
    if (z && (q[1] < z[0] - 9 || q[1] > z[1] + 9 || q[2] < z[2] - 9 || q[2] > z[3] + 9)) no(422, "The robot did not stop in the zone.");
  }
  return { score: Math.max(0, Math.round(1000 - time * 10)), time, real: drive };
}

/* The Daily challenge (daily.js): the day's own task, robot and start position. */
function judgeDaily(task, b) {
  const r = b.robot || {}, bot = task.robot, first = (b.trace || [])[0] || [];
  if (b.alliance !== task.alliance || r.speed !== bot.maxSpeed || r.accel !== bot.accel || r.w !== bot.width || r.l !== bot.length) no(422, "This is not the robot or alliance of that day.");
  if (!(Math.hypot(first[1] - task.x, first[2] - task.z) < 4)) no(422, "The run did not start at the start position of that day.");
  if (!task.timed) {
    checkTrace(b.trace, task.secs, .5, 2); countScore("biobuzz", "blitz", b.log, task.secs);
    return { score: b.log.reduce((a, e) => a + (countsToday(task, e[2]) ? e[3] : 0), 0), time: null, real: task.secs };
  }
  const time = Math.round(Number(b.time) * 100) / 100, extra = Number(b.penalties || 0);
  if (!(time > .5 && time < 300) || !Number.isInteger(extra) || extra < 0 || extra > 200) no(422, "That time is not possible.");
  if (task.kind === "tips") {
    if (extra || time > task.secs + .1) no(422, "That time is not possible.");
    countScore("biobuzz", "blitz", b.log, task.secs); checkTrace(b.trace, time, .5, 2);
    const tip = b.log.filter(e => e[2] === "HIVE TIP")[task.n - 1];
    if (!tip || Math.abs(tip[0] - time) > .15) no(422, "The HIVE TIPS do not match the time.");
  } else {
    checkTrace(b.trace, time - extra, .1, 0);
    let i = 0; for (const [, x, z] of b.trace) if (i < task.points.length && Math.hypot(x - task.points[i][0], z - task.points[i][1]) < 13) i++;
    if (i < task.points.length) no(422, "Not every ring was reached.");
    const z = SEASONS.biobuzz.park[task.alliance], q = b.trace[b.trace.length - 1];
    if (task.kind === "home" && (q[1] < z[0] - 9 || q[1] > z[1] + 9 || q[2] < z[2] - 9 || q[2] > z[3] + 9)) no(422, "The robot did not stop in the zone.");
  }
  return { score: Math.max(0, Math.round(1000 - time * 10)), time, real: time - extra };
}

export { SEASONS, EVENTS, countScore, checkTrace, judge, judgeDaily };
