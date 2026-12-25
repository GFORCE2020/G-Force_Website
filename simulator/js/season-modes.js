// season-modes.js — Career and Tournament (the menu side). Your own matches are really played on the field
// (versus.js); the other matches are worked out from each team's strength. Saved in this browser only.
// Teams, prices and weeks are made up for the simulator. They are not real FTC teams or real costs.
import { store } from './storage.js';
import { esc, el, modal, toast } from './ui.js';
import { DEFAULT_ROBOT, PRESETS } from './robot-config.js';
import { teamNames, US } from './names.js';
import { bump } from './awards.js';

const PLAY = 'seasons/biobuzz.html?mode=versus&play=1';
const LV = s => s < 35 ? 'easy' : s < 55 ? 'normal' : s < 76 ? 'hard' : 'expert';
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], shuffle = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
const sim = (a, b) => { const f = s => Math.max(0, Math.round(s * 1.5 + rnd(-28, 28))); let x = f(a), y = f(b); if (x === y) x++; return [x, y]; };
const rpOf = (us, them, tips = 0) => (us > them ? 3 : us === them ? 1 : 0) + (tips >= 4 ? 1 : 0) + (tips >= 7 ? 1 : 0);
// hands a match to the field, and reads its result when we come back
function send(m) { store.set('seasonResult', null); store.set('seasonMatch', m); location.href = PLAY; }
function result(id) { const r = store.get('seasonResult', null); if (!r || r.id !== id) return null; store.set('seasonResult', null); store.set('seasonMatch', null); return r; }
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ================= Career ================= */
// each part: levels, what one does, cost, weeks until it arrives
const PARTS = {
  drive: { name: 'Drive motors', what: ['Top speed 42 in/s', '50 in/s', '58 in/s', '66 in/s'], cost: [0, 300, 450, 700], wait: 1 },
  intake: { name: 'Intake', what: ['Carries 2', 'Carries 3', 'Carries 4'], cost: [0, 250, 400], wait: 1 },
  shooter: { name: 'Launcher', what: ['Launches from 50 in', 'From 65 in', 'From 80 in'], cost: [0, 300, 500], wait: 2 },
  turret: { name: 'Turret', what: ['None: turn the robot to aim', 'Aims by itself'], cost: [0, 800], wait: 2 },
};
const EVENTS = [
  { week: 3, name: 'League meet 1', q: 2, s: [15, 45] }, { week: 5, name: 'League meet 2', q: 2, s: [18, 52] }, { week: 7, name: 'League meet 3', q: 2, s: [22, 58] },
  { week: 10, name: 'League tournament', q: 2, s: [26, 64], po: true, next: 'Nationals' }, { week: 14, name: 'Nationals', q: 3, s: [40, 80], po: true, next: 'Worlds' }, { week: 18, name: 'Worlds', q: 3, s: [58, 96], po: true },
];
const QUIZ = [
  ['Your intake broke last week. What do you tell the judges?', ['What failed, how you found out and what you changed', 'Nothing, it works now', 'That it was the supplier’s fault'], 0],
  ['Judges ask who wrote the autonomous code.', ['Our mentor did', 'The student who wrote it explains it', 'We are not sure'], 1],
  ['What makes a strong portfolio page?', ['As much text as fits', 'Only photos', 'A problem, what you tried, and the result with numbers'], 2],
  ['How should outreach be shown?', ['With what you did and what came of it', 'As a list of logos', 'By saying it was a lot'], 0],
  ['A judge asks something you do not know.', ['Guess', 'Say so, and tell them how you would find out', 'Change the subject'], 1],
  ['Why did you choose a turret?', ['It looks good', 'Another team has one', 'We compared aiming times and it saved seconds on every cycle'], 2],
  ['Which robot test is most useful to show?', ['Several runs, with how often it worked', 'The one best run', 'None, judges will see it on the field'], 0],
];
const fresh = team => ({ v: 1, team, week: 1, acts: 2, money: 600, rep: 10, notes: 0, driver: 0, sponsors: 0, parts: { drive: 0, intake: 0, shooter: 0, turret: 0 }, orders: [], shelf: [], ev: null, log: [], done: false, best: '' });
const power = c => 14 + c.parts.drive * 9 + c.parts.intake * 8 + c.parts.shooter * 8 + c.parts.turret * 14 + c.driver * 2;
const robotOf = c => ({ ...DEFAULT_ROBOT, ...PRESETS[0], id: 'career', name: `${c.team} robot`, maxSpeed: [42, 50, 58, 66][c.parts.drive], accel: [120, 150, 180, 215][c.parts.drive], turnSpeed: [150, 175, 200, 220][c.parts.drive], turret: !!c.parts.turret });
const save = c => store.set('career', c);
const say = (c, t) => { c.log.unshift(`Week ${c.week}: ${t}`); c.log.splice(8); };

/* the pictures: the season line, the way of a part, the reputation scale */
const timeline = week => `<ol class="cr-road" aria-label="The season">${EVENTS.map((e, i) => `<li class="${week === e.week ? 'now' : week > e.week ? 'done' : ''}" style="--i:${i}"><small>Week ${e.week}</small><b>${e.name}</b><span>${e.po ? 'Matches, judging, playoffs' : 'Two matches and judging'}${e.next ? `. The best go to ${e.next}` : ''}</span></li>`).join('')}</ol>`;
const STEPS = ['Ordered', 'Shipping', 'Arrived', 'Building in', 'Ready'];
const pipe = n => `<ol class="cr-pipe">${STEPS.map((t, i) => `<li class="${i < n ? 'on' : ''}" style="--i:${i}">${t}</li>`).join('')}</ol>`;
const RANKS = [[0, 'Rookie'], [25, 'Local team'], [50, 'Regional'], [80, 'National'], [120, 'Legend']];
const scale = rep => `<div class="cr-rep" role="img" aria-label="Reputation ${rep}: ${RANKS.filter(r => rep >= r[0]).pop()[1]}">${RANKS.map(([n, t], i) => { const to = RANKS[i + 1] ? RANKS[i + 1][0] : 160; return `<span class="${rep >= n ? 'on' : ''}"><i><u style="width:${Math.max(0, Math.min(1, (rep - n) / (to - n))) * 100}%"></u></i><b>${n}</b><small>${t}</small></span>`; }).join('')}</div>`;
let look = 'drive'; // the part on show in the workshop

export function careerPane(pane, BACK) {
  let c = store.get('career', null);
  const draw = () => careerPane(pane, BACK), on = (k, f) => pane.querySelectorAll(`[data-${k}]`).forEach(b => b.onclick = () => f(b.dataset[k]));
  if (!c || c.v !== 1) {
    pane.innerHTML = `${BACK}<h2>From rookie to Worlds</h2><p class="hint">Run a team for one BIOBUZZ season. Play your own matches on the field, earn money, find sponsors, order parts and build them in, week by week.</p>
      ${timeline(0)}
      <div class="cr-3"><div><i>01</i><b>Earn</b><p>Every event pays. Sponsors pay each week, and they like teams with a good reputation.</p><span class="cr-sp"><em>Signed</em>Your sponsor<b>+45 a week</b></span></div><div><i>02</i><b>Build</b><p>Parts take weeks to arrive, and then a team session to build in.</p>${pipe(5)}</div><div><i>03</i><b>Grow</b><p>Outreach, good results and the judges bring reputation.</p>${scale(18)}</div></div>
      <div class="cr-new"><label>Team name <input data-n maxlength="20" value="${US}"></label><button type="button" class="big" data-new="1">Start the season →</button></div>
      <p class="small">Saved in this browser. The other teams are random made-up names. The prices and weeks are made up too, and the league is simplified.</p>`;
    return on('new', () => { c = fresh(pane.querySelector('[data-n]').value.trim().slice(0, 20) || US); save(c); bump('careers'); draw(); });
  }
  const E = EVENTS.find(e => e.week === c.week);
  if (c.ev && c.ev.pending) { const r = result(c.ev.pending.id); if (r) { settle(c, r); save(c); } }
  const road = timeline(c.week);
  const stats = `<div class="sm-stats"><div><b>${c.week}</b><small>week</small></div><div><b>${c.money}</b><small>money</small></div><div><b>${c.sponsors}</b><small>sponsors</small></div><div><b>${power(c)}</b><small>robot strength</small></div><div><b>${c.notes}</b><small>portfolio pages</small></div></div><h3>Reputation: ${c.rep}</h3>${scale(c.rep)}`;
  const foot = `${c.log.length ? `<h3>Team log</h3><ul class="small">${c.log.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}<p><button data-quit="1">Start a new career…</button></p>`;
  const quit = () => on('quit', () => { const b = el('<div><p>This deletes your career in this browser. It cannot be undone.</p><div class="row" style="gap:8px"><button class="primary" data-y>Delete and start again</button><button data-x>Keep it</button></div></div>'), m = modal('Start again?', b); b.querySelector('[data-y]').onclick = () => { store.set('career', null); m.close(); draw(); }; b.querySelector('[data-x]').onclick = () => m.close(); });

  if (c.done) { pane.innerHTML = `${BACK}<h2>${esc(c.team)}: season over</h2><p class="hint">${esc(c.done)}</p>${stats}${foot}`; return quit(); }

  /* --- event week --- */
  if (E) {
    if (!c.ev) { c.ev = { name: E.name, teams: teamNames(11).map(n => ({ n, s: Math.round(rnd(...E.s)), rp: 0, pts: 0 })).concat({ n: c.team, me: 1, rp: 0, pts: 0 }), played: 0, stage: 'judge', q: shuffle(QUIZ.map((_, i) => i)).slice(0, 3), ans: 0 }; save(c); }
    const v = c.ev, table = [...v.teams].sort((a, b) => b.rp - a.rp || b.pts - a.pts), rank = table.findIndex(t => t.me) + 1;
    let main = '';
    if (v.stage === 'judge') {
      const [q, opts] = QUIZ[v.q[v.ans]];
      main = `<section class="sm-card"><h4>Judging, question ${v.ans + 1} of 3</h4><p>${esc(q)}</p>${opts.map((o, i) => `<p><button data-a="${i}">${esc(o)}</button></p>`).join('')}</section>`;
    } else if (v.stage === 'qual') {
      main = `<section class="sm-card"><h4>Match ${v.played + 1} of ${E.q}</h4><p class="small">2 v 2 with a partner. You drive.</p><div class="row wrap" style="gap:8px"><button class="primary" data-play="1">Play the match</button><button data-skip="1">Let the computer play it</button></div></section>`;
    } else if (v.stage === 'po') {
      main = `<section class="sm-card"><h4>${v.round === 1 ? 'Semifinal' : 'Final'}</h4><p class="small">Lose and you are out.</p><div class="row wrap" style="gap:8px"><button class="primary" data-play="1">Play the match</button><button data-skip="1">Let the computer play it</button></div></section>`;
    } else main = `<section class="sm-card"><h4>${esc(v.end)}</h4><p>${esc(v.why)}</p><button class="primary" data-next="1">Go to the next week</button></section>`;
    pane.innerHTML = `${BACK}<h2>${esc(E.name)}</h2>${road}${stats}${v.last ? `<p class="hint">Last match: ${v.last[0]} : ${v.last[1]}, ${v.last[0] > v.last[1] ? 'won' : v.last[0] === v.last[1] ? 'tied' : 'lost'}.</p>` : ''}${main}
      <h3>Ranking</h3><div style="overflow-x:auto"><table class="lb-table"><tr><th>#</th><th>Team</th><th>Ranking points</th><th>Match points</th></tr>${table.map((t, i) => `<tr class="${t.me ? 'me' : ''}"><td>${i + 1}</td><td>${esc(t.n)}</td><td class="n">${t.rp}</td><td class="n">${t.pts}</td></tr>`).join('')}</table></div>${foot}`;
    quit();
    on('a', i => { const ok = +i === QUIZ[v.q[v.ans]][2]; toast(ok ? 'Good answer.' : `Better: ${QUIZ[v.q[v.ans]][1][QUIZ[v.q[v.ans]][2]]}`, ok ? 'ok' : 'warn', 4500); v.judge = (v.judge || 0) + (ok ? 1 : 0); if (++v.ans >= 3) v.stage = 'qual'; save(c); draw(); });
    const setup = () => { const o = shuffle(v.teams.filter(t => !t.me)), top = table.filter(t => !t.me).slice(0, 5); return v.stage === 'po' ? { mate: top[4], foes: v.round === 1 ? [top[2], top[3]] : [top[0], top[1]] } : { mate: o[0], foes: [o[1], o[2]] }; };
    const avg = f => (f[0].s + f[1].s) / 2;
    on('play', () => { const g = setup(), id = newId(); v.pending = { id, foes: g.foes.map(t => t.n), mate: g.mate.n }; save(c);
      send({ id, back: 'career', fmt: '2v2', side: Math.random() < 0.5 ? 'red' : 'blue', level: LV(avg(g.foes)), mateLevel: LV(g.mate.s), me: c.team, mate: g.mate.n, foes: g.foes.map(t => t.n), title: E.name, note: v.stage === 'po' ? 'A playoff match: win to go on.' : 'A league match. Win for 3 ranking points; HIVE TIPS give more.', cfg: robotOf(c), perk: { range: [50, 65, 80][c.parts.shooter], cap: 2 + c.parts.intake } }); });
    on('skip', () => { const g = setup(), [us, them] = sim((power(c) + g.mate.s) / 2, avg(g.foes)); settle(c, { us, them, rp: rpOf(us, them, us / 25), tips: 0 }, g); save(c); draw(); });
    on('next', () => { const over = v.out; c.ev = null; if (over) { c.done = over; save(c); return draw(); } nextWeek(c); save(c); draw(); });
    return;
  }

  /* --- workshop week --- */
  const left = c.acts, P = PARTS[look], n = c.parts[look], ord = c.orders.find(x => x.k === look), here = c.shelf.includes(look), max = n >= P.what.length - 1, nx = EVENTS.find(e => e.week > c.week), ready = ord ? ord.at : c.week + P.wait, hit = EVENTS.find(e => e.week > ready);
  const stage = max ? 5 : here ? 3 : ord ? 2 : 0, wk = Math.min(18, ready), line = `<div class="cr-line" aria-hidden="true"><i style="left:${(c.week - 1) / 17 * 100}%;width:${(wk - c.week) / 17 * 100}%"></i>${EVENTS.map(e => `<span style="left:${(e.week - 1) / 17 * 100}%"></span>`).join('')}</div>`;
  const shop = `<section class="cr-shop"><div><p class="cr-k">The workshop</p><h3>${max ? 'Fully upgraded' : here ? 'Build it in' : ord ? 'On its way' : 'Order a part'}</h3>
      <div class="cr-chips" role="group" aria-label="Part">${Object.entries(PARTS).map(([k, p]) => `<button type="button" data-look="${k}" class="${k === look ? 'on' : ''}" aria-pressed="${k === look}">${p.name}${c.shelf.includes(k) ? ' ●' : ''}</button>`).join('')}</div>
      <p class="cr-now"><small>On the robot</small>${P.what[n]}</p>${max ? '' : `<p class="cr-now next"><small>Next</small>${P.what[n + 1]}</p>`}</div>
    <div><dl><div><dt>Price</dt><dd>${max ? '–' : P.cost[n + 1]}</dd></div><div><dt>You have</dt><dd class="${!max && !ord && !here && c.money < P.cost[n + 1] ? 'no' : ''}">${c.money}</dd></div><div><dt>Shipping</dt><dd>${P.wait} week${P.wait > 1 ? 's' : ''}</dd></div><div><dt>Building in</dt><dd>1 session</dd></div></dl>
      ${pipe(stage)}${max ? '' : line}<p class="cr-when">${max ? 'Nothing left to order here.' : here ? 'It is on the shelf.' : `${ord ? 'Arrives' : 'Would arrive'} in week ${ready}.${hit ? ` In time for ${hit.name}.` : ''}`}</p>
      ${max ? '' : here ? `<button type="button" data-fit="${look}" ${left ? '' : 'disabled'}>Build it in (1 session)</button>` : ord ? '' : `<button type="button" data-buy="${look}" ${c.money < P.cost[n + 1] ? 'disabled' : ''}>${c.money < P.cost[n + 1] ? 'Not enough money yet' : `Order it for ${P.cost[n + 1]}`}</button>`}</div></section>`;
  const act = (k, t, d) => `<div class="sm-card"><h4>${t}</h4><p class="small">${d}</p><button data-act="${k}" ${left ? '' : 'disabled'}>Do it (1 session)</button></div>`;
  pane.innerHTML = `${BACK}<h2>${esc(c.team)}: week ${c.week}</h2>${road}${stats}<p class="hint">${left} team session${left === 1 ? '' : 's'} left this week. ${nx ? `Next: ${nx.name} in week ${nx.week}.` : ''}</p>
    ${shop}
    <h3>Team sessions</h3><div class="sm-grid">${act('out', 'Outreach', 'Teach a class or show the robot. Reputation goes up, and sponsors notice.')}${act('sponsor', 'Ask a sponsor', `Chance now: ${Math.min(90, 25 + c.rep)}%. A sponsor pays every week.`)}${act('note', 'Work on the portfolio', 'Helps with the judges at every event.')}${act('drive', 'Drive practice', 'Makes your robot a little stronger in matches the computer plays.')}</div>
    <p class="row wrap" style="gap:8px"><button class="primary" data-week="1">Go to week ${c.week + 1}</button><a class="btn" href="seasons/biobuzz.html?mode=drive">Free drive</a></p>${foot}`;
  quit();
  on('look', k => { look = k; draw(); pane.querySelector('[data-look].on').focus(); });
  on('buy', k => { const p = PARTS[k], cost = p.cost[c.parts[k] + 1]; if (c.money < cost || c.orders.some(o => o.k === k)) return; c.money -= cost; c.orders.push({ k, at: c.week + p.wait }); say(c, `ordered ${p.name.toLowerCase()}.`); save(c); draw(); });
  on('fit', k => { if (!c.acts) return; c.acts--; c.parts[k]++; bump('parts'); if (Object.entries(PARTS).every(([p, d]) => c.parts[p] >= d.what.length - 1)) bump('maxed'); c.shelf.splice(c.shelf.indexOf(k), 1); say(c, `built in ${PARTS[k].name.toLowerCase()}: ${PARTS[k].what[c.parts[k]].toLowerCase()}.`); save(c); draw(); });
  on('act', k => { if (!c.acts) return; c.acts--;
    if (k === 'out') { c.rep += 8; c.money += 60; say(c, 'outreach day, +8 reputation.'); } else if (k === 'note') { c.notes += 1; say(c, 'worked on the portfolio.'); } else if (k === 'drive') { c.driver = Math.min(8, c.driver + 1); say(c, 'drive practice.'); }
    else if (Math.random() * 100 < Math.min(90, 25 + c.rep) && c.sponsors < 6) { c.sponsors++; bump('sponsors'); c.money += 150; say(c, 'a sponsor said yes: +150 now and more every week.'); toast('The sponsor said yes.', 'ok'); } else { say(c, 'the sponsor said no this time.'); toast('Not this time. More reputation helps.', 'warn'); }
    save(c); draw(); });
  on('week', () => { nextWeek(c); save(c); draw(); });
}
function nextWeek(c) {
  c.week++; c.acts = 2; c.money += 60 + c.sponsors * 45;
  c.orders = c.orders.filter(o => { if (o.at > c.week) return true; c.shelf.push(o.k); say(c, `${PARTS[o.k].name.toLowerCase()} arrived. Build it in.`); return false; });
}
// books a match, plays the other teams' matches, and ends the event when it is over
function settle(c, r) {
  const v = c.ev, E = EVENTS.find(e => e.week === c.week), me = v.teams.find(t => t.me); v.pending = null; v.last = [r.us, r.them];
  if (v.stage === 'qual') {
    me.rp += r.rp; me.pts += r.us; v.played++;
    for (const t of v.teams) if (!t.me) { const [a, b] = sim(t.s, rnd(...E.s)); t.rp += rpOf(a, b, a / 25); t.pts += a; }
    if (v.played < E.q) return;
    const rank = [...v.teams].sort((a, b) => b.rp - a.rp || b.pts - a.pts).indexOf(me) + 1, judged = (v.judge || 0) + Math.min(4, c.notes) >= (E.po ? 5 : 4);
    v.rank = rank; v.award = judged; if (judged) bump('judged'); c.rep += Math.max(2, 14 - rank) + (judged ? 6 : 0); c.money += 80 + (judged ? 150 : 0);
    if (E.po && rank <= 6) { v.stage = 'po'; v.round = 1; return; }
    if (E.po) return finish(c, v, E, false, `Rank ${rank}. The top 6 go to the playoffs.`);
    v.stage = 'end'; v.end = `Rank ${rank} of 12`; v.why = judged ? 'The judges gave you an award: +150 money.' : 'Answer the judges well and work on the portfolio to win an award.'; say(c, `${E.name}: rank ${rank}${judged ? ' and a judged award' : ''}.`); return;
  }
  if (r.us > r.them) { if (v.round === 1) { v.round = 2; return; } return finish(c, v, E, true, 'You won the final.'); }
  finish(c, v, E, v.round === 2, v.round === 2 ? 'You lost the final.' : 'You lost the semifinal.', v.round === 2);
}
function finish(c, v, E, through, why, second) {
  const won = through && !second, ok = through || v.award; v.stage = 'end'; c.money += won ? 500 : through ? 300 : 100;
  if (!E.next && won) bump('champion'); if (E.next && ok) bump(E.next === 'Worlds' ? 'worlds' : 'nationals');
  if (!E.next) { v.end = won ? 'World champions' : 'Your season ends at Worlds'; v.why = why; v.out = won ? `${c.team} won Worlds in the simulator.` : `${c.team} played at Worlds. ${why}`; }
  else if (ok) { v.end = `You go to ${E.next}`; v.why = `${why} ${won ? 'Winners advance.' : through ? 'Finalists advance in this career.' : 'Your judged award takes you through.'}`; }
  else { v.end = 'Your season ends here'; v.why = `${why} Only winners, finalists and judged awards go on to ${E.next}.`; v.out = `${c.team} finished at the ${E.name}, rank ${v.rank}.`; }
  say(c, `${E.name}: ${v.end.toLowerCase()}.`);
}

/* ================= Tournament ================= */
/* the bracket of a knockout */
const bracket = t => `<div class="cu">${t.rounds.map((R, i) => `<div><h4>${['Final', 'Semifinals', 'Quarterfinals'][Math.log2(R.length)]}</h4>${R.map(m => `<p>${[[m.a, 0], [m.b, 1]].map(([x, k]) => `<span class="${t.teams[x].me ? 'me ' : ''}${m.s ? (m.s[k] > m.s[1 - k] ? 'w' : 'l') : ''}">${esc(t.teams[x].n)}<b>${m.s ? m.s[k] : ''}</b></span>`).join('')}</p>`).join('')}</div>`).join('')}${Array.from({ length: Math.log2(t.rounds[0].length) + 1 - t.rounds.length }, (_, i, L = Math.log2(t.rounds[0].length) - t.rounds.length - i) => `<div><h4>${['Final', 'Semifinals'][L]}</h4>${'<p><span>…</span><span>…</span></p>'.repeat(2 ** L)}</div>`).join('')}</div>`;

export function cupPane(pane, BACK) {
  let t = store.get('cup', null);
  const draw = () => cupPane(pane, BACK), on = (k, f) => pane.querySelectorAll(`[data-${k}]`).forEach(b => b.onclick = () => f(b.dataset[k])), keep = () => store.set('cup', t);
  if (!t) {
    const sel = (k, o) => `<select data-${k}>${o.map(([v, x]) => `<option value="${v}">${x}</option>`).join('')}</select>`;
    pane.innerHTML = `${BACK}<h2>Tournament</h2><p class="hint">Your alliance against AI alliances. You play your own matches; the rest are worked out for you.</p>
      <label>Kind ${sel('kind', [['ko', 'Knockout: lose and you are out'], ['rr', 'Round robin: play everyone once']])}</label><label>Alliances ${sel('size', [[4, '4'], [8, '8']])}</label>
      <label>Robots ${sel('fmt', [['2v2', '2 v 2'], ['1v1', '1 v 1']])}</label><label>AI level ${sel('lvl', [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard'], ['expert', 'Expert']])}</label>
      <p><button class="primary" data-new="1">Start the tournament</button></p><p class="small">You drive the robot you picked under Robot. Saved in this browser.</p>`;
    pane.querySelector('[data-lvl]').value = 'normal';
    return on('new', () => { const v = k => pane.querySelector(`[data-${k}]`).value, n = +v('size'), base = { easy: 25, normal: 45, hard: 65, expert: 85 }[v('lvl')];
      const teams = shuffle([{ n: US, me: 1, s: base }, ...teamNames(n - 1).map(x => ({ n: x, s: base + rnd(-14, 14) }))]).map(x => ({ ...x, w: 0, l: 0, pts: 0 }));
      t = { kind: v('kind'), fmt: v('fmt'), lvl: v('lvl'), teams, rounds: [] };
      if (t.kind === 'ko') t.rounds = [pairs(teams.map((_, i) => i))]; else { const a = teams.map((_, i) => i); for (let r = 0; r < n - 1; r++) { t.rounds.push(a.slice(0, n / 2).map((x, i) => ({ a: x, b: a[n - 1 - i] }))); a.splice(1, 0, a.pop()); } }
      t.r = 0; keep(); draw(); });
  }
  const R = t.rounds[t.r], mine = R && R.find(m => (t.teams[m.a].me || t.teams[m.b].me));
  const book = (us, them) => { const youA = !!t.teams[mine.a].me; mine.s = youA ? [us, them] : [them, us]; closeRound(t); keep(); };
  if (t.pending) { const r = result(t.pending); if (r) { t.pending = null; book(r.us, r.them); return draw(); } }
  const nm = i => esc(t.teams[i].n), roundName = i => t.kind === 'rr' ? `Round ${i + 1}` : ['Final', 'Semifinals', 'Quarterfinals'][Math.log2(t.rounds[i].length)];
  const table = [...t.teams].sort((a, b) => b.w - a.w || b.pts - a.pts);
  const foe = mine && !mine.s ? t.teams[t.teams[mine.a].me ? mine.b : mine.a] : null;
  pane.innerHTML = `${BACK}<h2>Tournament</h2>${t.win != null ? `<p class="hint"><b>${t.teams[t.win].me ? 'You won the tournament.' : `${nm(t.win)} won the tournament.`}</b></p>`
    : foe ? `<section class="sm-card"><h4>${roundName(t.r)}: 19013 against ${esc(foe.n)}</h4>${t.tie ? '<p class="small">That was a tie. In a knockout you play it again.</p>' : ''}<div class="row wrap" style="gap:8px"><button class="primary" data-play="1">Play the match</button><button data-skip="1">Let the computer play it</button></div></section>` : '<p><button class="primary" data-on="1">Show the rest of the tournament</button></p>'}
    ${t.kind === 'rr' ? `<h3>Table</h3><table class="lb-table"><tr><th>#</th><th>Alliance</th><th>Wins</th><th>Points</th></tr>${table.map((x, i) => `<tr class="${x.me ? 'me' : ''}"><td>${i + 1}</td><td>${esc(x.n)}</td><td class="n">${x.w}</td><td class="n">${x.pts}</td></tr>`).join('')}</table>` : ''}
    ${t.kind === 'ko' ? bracket(t) : `<div class="sm-grid">${t.rounds.slice(0, t.r + 1).map((r, i) => `<div class="sm-card"><h4>${roundName(i)}</h4>${r.map(m => `<p class="small">${nm(m.a)} <b>${m.s ? `${m.s[0]} : ${m.s[1]}` : 'v'}</b> ${nm(m.b)}</p>`).join('')}</div>`).join('')}</div>`}
    <p><button data-end="1">${t.win != null ? 'New tournament' : 'Give up and start again'}</button></p>`;
  on('end', () => { store.set('cup', null); draw(); });
  on('play', () => { t.pending = newId(); t.tie = false; keep(); send({ id: t.pending, back: 'cup', fmt: t.fmt, side: 'red', level: LV(foe.s), mateLevel: t.lvl, me: US, mate: 'Your partner', foes: t.fmt === '2v2' ? [foe.n, foe.n + ' 2'] : [foe.n], title: `Tournament: ${roundName(t.r)}`, note: `Against ${foe.n}.` }); });
  on('skip', () => { const [a, b] = sim(t.teams.find(x => x.me).s, foe.s); book(a, b); draw(); });
  on('on', () => { while (t.win == null) closeRound(t); keep(); draw(); });
}
const pairs = a => a.reduce((o, x, i) => (i % 2 ? o[o.length - 1].b = x : o.push({ a: x }), o), []);
function closeRound(t) {
  const R = t.rounds[t.r]; t.tie = false;
  for (const m of R) {
    if (!m.s) { if ((t.teams[m.a].me || t.teams[m.b].me)) return; m.s = sim(t.teams[m.a].s, t.teams[m.b].s); }
    if (t.kind === 'ko' && m.s[0] === m.s[1]) { delete m.s; t.tie = true; return; }
  }
  for (const m of R) { const A = t.teams[m.a], B = t.teams[m.b]; A.pts += m.s[0]; B.pts += m.s[1]; if (m.s[0] > m.s[1]) A.w++; else if (m.s[1] > m.s[0]) B.w++; }
  if (t.kind === 'ko') { const w = R.map(m => m.s[0] > m.s[1] ? m.a : m.b); if (w.length === 1) { t.win = w[0]; if (t.teams[t.win].me) bump('cups'); return; } t.rounds.push(pairs(w)); t.r++; return; }
  if (t.r === t.rounds.length - 1) { t.win = t.teams.indexOf([...t.teams].sort((a, b) => b.w - a.w || b.pts - a.pts)[0]); if (t.teams[t.win].me) bump('cups'); } else t.r++;
}
