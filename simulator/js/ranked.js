// ranked.js — records a run so it can go on the global leaderboard (global.js).
// It notes what scored and where the robot was. Every device that shows the board counts the score
// again from that, so the number shown here is never trusted by itself.

import { LIMITS, send, player, setPlayer, EVENT_NAMES } from './global.js';

// Why this robot or field cannot be ranked, or '' when it can.
export function whyNot(robot, custom) {
  const c = robot.config;
  if (custom) return 'custom fields are not ranked';
  if (robot.maxSpeed > LIMITS.speed) return `the robot is faster than ${LIMITS.speed} in/s`;
  if (robot.accel > LIMITS.accel) return `the robot accelerates faster than ${LIMITS.accel} in/s²`;
  if ([c.width, c.length].some(v => v < LIMITS.min || v > LIMITS.max)) return `the robot must be ${LIMITS.min} to ${LIMITS.max} in wide and long`;
  return '';
}

export function createRanked({ season, robot, match, isCustom }) {
  let run = null;
  const sample = force => {
    const t = run.clock, last = run.trace[run.trace.length - 1];
    if (last && (force ? t - last[0] < 0.005 : t - last[0] < run.gap)) return;
    run.trace.push([+t.toFixed(3), +robot.x.toFixed(1), +robot.z.toFixed(1)]);
  };
  const readLog = () => { for (; run.seen < match.log.length; run.seen++) { const e = match.log[run.seen]; run.log.push([+run.clock.toFixed(2), e.period, e.label, e.pts]); } };

  return {
    start(event, alliance) {
      run = { event, alliance, clock: 0, gap: event === 'sprint' || event === 'park' ? 0.1 : 0.5, trace: [], log: [], seen: 0, began: performance.now(), why: whyNot(robot, isCustom()) };
    },
    stop() { run = null; },
    tick(dt) { if (!run || run.over || match.period === 'COUNTDOWN') return; run.clock += dt; sample(); readLog(); },
    finish(extra = {}) {
      if (!run || run.over) return;
      readLog(); sample(true); run.over = true; run.extra = extra; run.real = (performance.now() - run.began) / 1000;
      run.why = run.why || whyNot(robot, isCustom());
    },
    // The send button in the results window. score() gives the score the simulator counted.
    panel(score) {
      const box = document.createElement('div'); box.className = 'global-send';
      const r = run; if (!r || !r.over) return box;
      const say = (t, cls = '') => { const p = document.createElement('p'); p.className = 'small ' + cls; p.setAttribute('role', 'status'); p.textContent = t; box.replaceChildren(p); return p; };
      if (r.why) { say(`Not for the global leaderboard: ${r.why}.`); return box; }
      const p = player();
      box.innerHTML = `<p class="small"><b>Global leaderboard</b> · ${EVENT_NAMES[r.event]}. Everyone can see the name and team number.</p>
        <div class="row wrap" style="gap:8px;align-items:end"><label class="small">Name<br><input data-n maxlength="20" autocomplete="nickname" placeholder="Not your full real name"></label>
        <label class="small">Team number<br><input data-t maxlength="5" inputmode="numeric" style="width:7em"></label><button type="button" class="primary" data-go>Send to the global leaderboard</button></div><p class="small" role="status" data-s></p>`;
      box.querySelector('[data-n]').value = p.name; box.querySelector('[data-t]').value = p.team;
      const b = box.querySelector('[data-go]'), s = box.querySelector('[data-s]');
      b.onclick = async () => {
        try { setPlayer(box.querySelector('[data-n]').value, box.querySelector('[data-t]').value); } catch (e) { s.textContent = e.message; return; }
        b.disabled = true; b.textContent = 'Sending…';
        try {
          const x = await send({ season, event: r.event, alliance: r.alliance, score: score(), time: r.extra.time ?? null, penalties: r.extra.penalties || 0, log: r.log, trace: r.trace, real: +r.real.toFixed(1), robot: { speed: robot.maxSpeed, accel: robot.accel, w: robot.config.width, l: robot.config.length } });
          if (x.topics === undefined) say('Your best run on these boards is already better, so nothing was sent.');
          else if (!x.sent) { b.disabled = false; b.textContent = 'Try again'; s.textContent = 'No relay answered. Check your internet and try again.'; }
          else { const q = say(`Sent through ${x.sent} of 3 relays. `, 'ok'), a = document.createElement('a'); a.href = 'index.html?pane=board&global=1'; a.textContent = 'See the global leaderboard'; q.append(a); }
        } catch (e) { b.disabled = false; b.textContent = 'Send to the global leaderboard'; s.textContent = e.message; }
      };
      return box;
    },
  };
}
