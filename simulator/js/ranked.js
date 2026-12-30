// ranked.js — records a run so it can go on the global leaderboard (global.js).
// It notes what scored and where the robot was. Every device that shows the board counts the score
// again from that, so the number shown here is never trusted by itself.

import { LIMITS, send, player, setPlayer, EVENT_NAMES, AI_NAMES } from './global.js';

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
  const readLog = () => { for (; run.seen < match.log.length; run.seen++) { const e = match.log[run.seen]; run.log.push([+run.clock.toFixed(2), e.period, e.label, e.pts]); }
    if (run.opp) for (; run.seenOpp < match.opp.length; run.seenOpp++) { const e = match.opp[run.seenOpp]; run.opp.push([+run.clock.toFixed(2), e.period, e.label, e.pts]); } };

  return {
    // task: the Daily challenge's task (daily.js)
    start(event, alliance, task) {
      run = { event, alliance, task, clock: 0, gap: event === 'sprint' || event === 'park' || (task && task.points) ? 0.1 : 0.5, trace: [], log: [], seen: 0, opp: event in AI_NAMES ? [] : null, seenOpp: 0, began: performance.now(), why: whyNot(robot, isCustom()) };
    },
    stop() { run = null; },
    tick(dt) { if (!run || run.over || match.period === 'COUNTDOWN') return; run.clock += dt; sample(); readLog(); },
    finish(extra = {}) {
      if (!run || run.over) return;
      readLog(); sample(true); run.over = true; run.extra = extra; run.real = (performance.now() - run.began) / 1000;
      run.why = run.why || whyNot(robot, isCustom());
    },
    // The leaderboard question in the results window. score() gives the score the simulator counted;
    // saveLocal(name) keeps the run on this device's leaderboard too.
    panel(score, saveLocal) {
      const box = document.createElement('div'); box.className = 'global-send';
      const r = run, p = player(), day = r && r.task ? r.task.key : '', board = day ? 'today’s leaderboard' : 'the global leaderboard', kept = saveLocal ? ' (It was saved on this device.)' : '';
      if (!r || !r.over) {
        if (!saveLocal) return box;
        box.innerHTML = `<h3>Put this on the leaderboard?</h3><div class="row wrap" style="gap:8px;align-items:end"><label class="small">Name<br><input data-n maxlength="20" autocomplete="nickname"></label><button type="button" class="primary" data-local>Save on this device</button></div><p class="small" role="status" data-s></p>`;
      } else if (r.why) {
        box.innerHTML = `<h3>Put this on the leaderboard?</h3><p class="small">Not for ${board}: ${r.why}.</p>
          ${saveLocal ? '<div class="row wrap" style="gap:8px;align-items:end"><label class="small">Name<br><input data-n maxlength="20" autocomplete="nickname"></label><button type="button" class="primary" data-local>Save on this device</button></div>' : ''}<p class="small" role="status" data-s></p>`;
      } else {
        box.innerHTML = `<h3>Put this on ${board}?</h3>
          <p class="small">${day ? 'Daily challenge. Nothing is sent unless you press Send' : EVENT_NAMES[r.event] || AI_NAMES[r.event]}${r.opp ? ': your alliance’s points count, won or lost' : ''}. Everyone can see the name and team number.</p>
          <div class="row wrap" style="gap:8px;align-items:end"><label class="small">Name<br><input data-n maxlength="20" autocomplete="nickname" placeholder="Not your full real name"></label>
          <label class="small">Team number<br><input data-t maxlength="5" inputmode="numeric" style="width:7em"></label></div>
          <div class="row wrap" style="gap:8px;margin-top:8px"><button type="button" class="primary" data-go>Send to ${board}</button>${saveLocal ? '<button type="button" class="ghost" data-local>Only save on this device</button>' : ''}</div><p class="small" role="status" data-s></p>`;
      }
      const n = box.querySelector('[data-n]'), t = box.querySelector('[data-t]'), s = box.querySelector('[data-s]');
      if (n) n.value = p.name;
      if (t) t.value = p.team;
      const local = () => { if (!saveLocal) return; saveLocal((n && n.value.trim()) || 'Driver'); };
      const done = (msg, link) => {
        const q = document.createElement('p'); q.className = 'small ok'; q.setAttribute('role', 'status'); q.textContent = msg;
        if (link) { const a = document.createElement('a'); a.href = new URL(day ? '../index.html?pane=daily' : '../index.html?pane=board' + (link === 'global' ? '&global=1' + (r.opp ? '&event=' + r.event : '') : ''), import.meta.url).href; a.textContent = 'See the leaderboard'; q.append(' ', a); }
        box.querySelectorAll('.row').forEach(x => x.remove()); box.append(q); s.remove();
      };
      const lb = box.querySelector('[data-local]');
      if (lb) lb.onclick = () => { local(); try { if (n && n.value.trim()) setPlayer(n.value, t ? t.value : p.team); } catch { } done('Saved on this device.', 'local'); };
      const b = box.querySelector('[data-go]');
      if (b) b.onclick = async () => {
        try { setPlayer(n.value, t.value); } catch (e) { s.textContent = e.message; return; }
        b.disabled = true; b.textContent = 'Sending…'; if (lb) lb.hidden = true;
        local();
        try {
          const x = await send({ ...(day ? { day } : {}), season, event: r.event, alliance: r.alliance, score: score(), time: r.extra.time ?? null, penalties: r.extra.penalties || 0, log: r.log, ...(r.opp ? { opp: r.opp } : {}), trace: r.trace, real: +r.real.toFixed(1), robot: { speed: robot.maxSpeed, accel: robot.accel, w: robot.config.width, l: robot.config.length } });
          if (x.topics === undefined) done(`Your best run on ${board} is already as good or better, so it stays.${saveLocal ? ' This run was saved on this device.' : ''}`, 'global');
          else if (!x.sent) { b.disabled = false; b.textContent = 'Try again'; if (lb) lb.hidden = false; s.textContent = 'No relay answered. The leaderboard can’t be reached right now. Check your internet and try again.' + kept; }
          else done(`Sent to ${board} through ${x.sent} of 3 relays.`, 'global');
        } catch (e) { b.disabled = false; b.textContent = `Send to ${board}`; if (lb) lb.hidden = false; s.textContent = e.message + kept; }
      };
      return box;
    },
  };
}
