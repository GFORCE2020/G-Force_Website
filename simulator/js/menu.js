// menu.js — the simulator's title screen and main menu (index.html). The 3D arena behind it (arena.js) loads on its
// own; the menu works without it. Every screen is a function in PANES and can be opened with ?pane=<name>.
import { store, loadBoard, clearBoard, loadProgress } from './storage.js';
import { CHALLENGES } from './challenges.js';
import { openSettings, toast, esc, modal, el, toggleFullscreen } from './ui.js';
import { Keyboard } from './keyboard.js';
import { GamepadManager } from './gamepad.js';
import { loadSettings } from './storage.js';
import { loadFields } from './custom/fields.js';
import { setRobotSeason, openRobotEditor, loadRobots, activeRobotId, setActiveRobot, presetInfo } from './robot-config.js';
import { settingsPane } from './settings-screen.js';
import { AWARDS, GROUPS, stats, has, count } from './awards.js';
import { okCode } from './net.js';
import { LEVELS } from './ai.js';
import { playIntro } from './intro.js';
import { sfx, setSound } from './sound.js';

import { SEASONS } from './season-list.js';
import { careerPane, cupPane } from './season-modes.js';
import { watch, removeMine, player, setPlayer, EVENT_NAMES, AI_NAMES, periodKey } from './global.js';
import { dailyTask, dayKey, dayName, msLeft, dailyBest, showResult } from './daily.js';
let live = null;   // the open connection of the global leaderboard
const seasonById = id => SEASONS.find(s => s.id === id);
let current = seasonById(store.get('season', 'biobuzz')) ? store.get('season', 'biobuzz') : 'biobuzz';

const pane = document.getElementById('pane');
const home = document.getElementById('home');
const href = (id, mode, extra = '') => `seasons/${id}.html?mode=${mode}${extra}`;
let arena = null; // the 3D arena behind the menu (a promise; null result when there is no 3D)
let open = null; // the pane on show, or null for the home screen

// one season picker for the whole menu
function setSeason(id) {
  current = id; store.set('season', id); setRobotSeason(id);
  if (arena) arena.then(a => a && a.setSeason(current)).catch(() => { });
  if (open) PANES[open](); else list();
}
// the season cards: the first choice in Play and in Practice
const PICS = { biobuzz: 'c9e149ec4944', decode: '2f891a3898c4', 'into-the-deep': '4297f321922d', centerstage: '338a864a2953' };
const seasonCards = () => `<h3>Season</h3><div class="ssn" role="group" aria-label="Season">${[...SEASONS].sort((a, b) => b.year.localeCompare(a.year)).map(s => `<button type="button" data-pick="${s.id}" class="${s.id === current ? 'on' : ''}" aria-pressed="${s.id === current}"><img src="../assets/img/${PICS[s.id]}.jpg" alt=""><span><b>${esc(s.name)}</b><small>${esc(s.year)}</small></span></button>`).join('')}</div>`;
const wireSeasons = () => each('[data-pick]', b => b.onclick = () => { setSeason(b.dataset.pick); pane.querySelector('[data-pick].on').focus({ preventScroll: true }); });
const BACK = '<button type="button" class="back" data-back>← Menu</button>';
const seg = (k, list, on) => `<div class="pills" role="group">${list.map(([v, t]) => `<button type="button" data-${k}="${v}" class="${v === on ? 'on' : ''}" aria-pressed="${v === on}">${t}</button>`).join('')}</div>`;
const each = (q, f) => pane.querySelectorAll(q).forEach(f);

const PANES = {
  career() { careerPane(pane, BACK); },
  cup() { cupPane(pane, BACK); },

  /* ---------- 01 Play: set up the match ---------- */
  play() {
    const bio = current === 'biobuzz', v = { fmt: '2v2', level: 'normal', side: 'red', ghost: true, ...store.get('versus', {}) }, free = store.get('playFree', false), other = store.get('playOther', 'match');
    const kind = bio ? (free ? 'free' : v.fmt) : other, list = loadRobots(), use = activeRobotId(), best = (store.get('versusBest', {}) || {})[v.fmt], keep = o => { store.set('versus', { ...v, ...o }); PANES.play(); };
    const bars = r => [['Speed', r.maxSpeed / 70], ['Acceleration', r.accel / 250], ['Turning', r.turnSpeed / 280], ['Aiming', r.turret ? 1 : 0.35 + r.turnSpeed / 1000]].map(([t, x]) => `<span class="pl-b"><small>${t}</small><i><u style="width:${Math.round(Math.min(1, x) * 100)}%"></u></i></span>`).join('');
    const line = kind === 'free' || kind === 'drive' ? 'No clock and no score to beat.' : !bio ? 'Auto, then teleop, with full scoring.' : best ? `Your best in ${v.fmt === '1v1' ? '1 v 1' : '2 v 2'}: <b>${best.best}</b> · ${best.n} played · ${best.w} won` : 'No matches in this format yet.';
    pane.innerHTML = `${BACK}<h2>Set up the match</h2>${seasonCards()}
      <div class="pl">
        <section class="pl-l"><h3>Your alliance</h3><div class="pl-al">${['red', 'blue'].map(a => `<button type="button" data-side="${a}" class="${a} ${a === v.side ? 'on' : ''}" aria-pressed="${a === v.side}"><b>${a === 'red' ? 'Red' : 'Blue'}</b><span>${a === 'red' ? 'Left side of the field' : 'Right side of the field'}</span></button>`).join('')}</div>
          <h3>Session</h3><div class="pl-se">${(bio ? [['1v1', '1 v 1', 'You against one AI robot'], ['2v2', '2 v 2 + AI', 'An AI partner, two AI rivals'], ['free', 'Free drive', 'Just you and the field']] : [['match', 'Match', 'Auto, then teleop'], ['practice', 'Practice match', 'With other robots driving'], ['drive', 'Free drive', 'No clock']]).map(([k, t, d]) => `<button type="button" data-kind="${k}" class="${k === kind ? 'on' : ''}" aria-pressed="${k === kind}"><b>${t}</b><span>${d}</span></button>`).join('')}</div>
          ${bio && !free ? `<h3>AI level</h3>${seg('lvl', Object.entries(LEVELS).map(([k, l]) => [k, l.name]), v.level)}<p class="hint">${esc(LEVELS[v.level].about)}</p>` : ''}</section>
        <section class="pl-r"><h3>Your robot</h3><div class="pl-bots">${list.map(r => `<button type="button" data-bot="${esc(r.id)}" class="${r.id === use ? 'on' : ''}" aria-pressed="${r.id === use}" style="--c:${esc(r.color)}"><b>${esc(r.name.replace(' (default)', ''))}</b><small>${esc(presetInfo(r.id)?.type || (r.id === 'default' ? 'Practice robot' : 'Your robot'))}</small>${bars(r)}</button>`).join('')}</div><button type="button" data-garage>Change it in My robot</button></section>
      </div>
      <div class="pl-go"><p>${line}</p>${bio && !free ? `<label class="chk"><input type="checkbox" data-ghost${v.ghost ? ' checked' : ''}> Ghost: race your best match</label>` : ''}<button type="button" class="big" data-enter>Enter the field →</button></div>`;
    wireSeasons(); each('[data-side]', b => b.onclick = () => keep({ side: b.dataset.side })); each('[data-lvl]', b => b.onclick = () => keep({ level: b.dataset.lvl }));
    each('[data-kind]', b => b.onclick = () => { const k = b.dataset.kind; if (!bio) { store.set('playOther', k); return PANES.play(); } store.set('playFree', k === 'free'); keep(k === 'free' ? {} : { fmt: k }); });
    each('[data-bot]', b => b.onclick = () => { const y = pane.querySelector('.pl-bots').scrollTop; setActiveRobot(b.dataset.bot); PANES.play(); pane.querySelector('.pl-bots').scrollTop = y; });
    each('[data-ghost]', b => b.onchange = () => store.set('versus', { ...store.get('versus', {}), ghost: b.checked }));
    pane.querySelector('[data-garage]').onclick = () => show('robot');
    pane.querySelector('[data-enter]').onclick = () => fade(!bio ? href(current, kind, '&alliance=' + v.side) : free ? href(current, 'drive', '&alliance=' + v.side) : href(current, 'versus', `&alliance=${v.side}&go=1`));
  },

  /* ---------- Daily challenge: today's task and today's leaderboard (daily.js, global.js) ---------- */
  daily() {
    const t = dailyTask(), best = dailyBest(t.key), me = player(), sent = Object.keys(store.get('globalMine', {})).some(k => k.includes('/daily/'));
    pane.innerHTML = `${BACK}<h2>Daily challenge</h2><p class="hint">One BIOBUZZ challenge a day, the same for everyone. Same robot, same side, same start.</p>
      <div class="dl"><section class="dl-t"><p class="dl-d"><span>${esc(dayName(t.key))}</span><span>New one in <b data-left></b></span></p>
        <h3>${esc(t.name)}</h3><p>${esc(t.text)}</p><p class="small">${esc(t.rule)}</p>
        <dl><div><dt>Alliance</dt><dd>${t.alliance === 'red' ? 'Red' : 'Blue'}</dd></div><div><dt>Robot</dt><dd>${esc(t.robot.name)}</dd></div><div><dt>Start</dt><dd>${esc(t.place[0].toUpperCase() + t.place.slice(1))}</dd></div><div><dt>Your best today</dt><dd class="b">${best == null ? 'Not played yet' : showResult(t, best)}</dd></div></dl>
        <a class="btn primary big" href="${href('biobuzz', 'challenge', '&challenge=daily')}">${best == null ? 'Start' : 'Play again'} →</a></section>
      <section class="dl-b"><h3>Today’s leaderboard</h3><p class="small" role="status" data-st>Connecting to the leaderboard…</p><div data-rows></div>
        <details><summary><b>How it works</b></summary><ul class="small">
          <li>A new challenge starts every day at midnight, Indian time. This board is for today only.</li>
          <li>Try as often as you like. Nothing is sent unless you press “Send to today’s leaderboard” after a run, and only your best run is kept.</li>
          <li>The board uses the same three free public relays, name rules and checks as the global leaderboard. Every device counts each run again and hides the ones that do not add up.</li>
          <li>Your name, team number, result and the robot's path are public. Use a nickname. These are practice scores, not real FTC results.</li>
          <li>Without internet the challenge still works. Only the board needs it.</li></ul>
        ${sent ? '<p><button type="button" data-rm>Remove my scores</button></p>' : ''}</details></section></div>`;
    pane.querySelector('a.big').onclick = e => { if (plain(e)) { e.preventDefault(); fade(e.currentTarget.href); } };
    const rm = pane.querySelector('[data-rm]'); if (rm) rm.onclick = askRemove;
    const left = pane.querySelector('[data-left]'), st = pane.querySelector('[data-st]'), box = pane.querySelector('[data-rows]'), began = Date.now();
    let rows = [];
    live && live.close();
    const link = live = watch(`biobuzz/daily/d${t.key}/+`, list => { rows = list.sort((a, b) => (t.timed ? a.time - b.time : b.score - a.score) || a.at - b.at); draw(); });
    const up = () => link.relays.filter(r => r.up).length;
    function draw() {
      const n = up(), late = Date.now() - began > 7000;
      const say = n ? `Live. Connected to ${n} of ${link.relays.length} relays.` : late ? 'The leaderboard can’t be reached right now. You can still play: the challenge works without it.' : 'Connecting to the leaderboard…';
      if (st.textContent !== say) st.textContent = say;
      const html = rows.length ? `<table class="lb-table"><tr><th>#</th><th>Name</th><th>Team</th><th>${t.timed ? 'Time' : 'Score'}</th></tr>${rows.slice(0, 50).map((e, i) => `<tr class="${e.pid === me.id ? 'me' : ''}"><td>${i + 1}</td><td>${esc(e.name)}</td><td>${esc(e.team || '—')}</td><td class="n">${t.timed ? e.time.toFixed(2) + ' s' : e.score}</td></tr>`).join('')}</table>` : n && Date.now() - began > 3500 ? '<p>No scores yet today. The first place is free.</p>' : '';
      if (box.dataset.h !== html) { box.dataset.h = html; box.innerHTML = html; }
    }
    const clock = () => { const s = Math.max(0, Math.ceil(msLeft() / 1000)); left.textContent = [s / 3600, s / 60 % 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':'); };
    clock();
    const timer = setInterval(() => { if (!left.isConnected) return clearInterval(timer); if (dayKey() !== t.key) { clearInterval(timer); return PANES.daily(); } clock(); draw(); }, 1000);
  },

  /* ---------- 04 Online: a room code, no account ---------- */
  online() {
    const p = player(), given = (new URLSearchParams(location.search).get('room') || '').toUpperCase(), tab = okCode(given) ? 'join' : store.get('onlineTab', 'random'), join = tab === 'join', rnd = tab === 'random', fmt = (store.get('versus', {}) || {}).rnd || '2v2';
    pane.innerHTML = `${BACK}<div class="ol"><h2>Play online</h2><p class="hint">BIOBUZZ, 1 v 1 or 2 v 2, live. No account. Play with anyone who is looking for a match, or with friends.</p>
      ${seg('otab', [['random', 'Random match'], ['join', 'Join with a code'], ['new', 'Open a room']], tab)}
      ${join ? `<label id="codeL">Room code</label><div class="on-code" role="group" aria-labelledby="codeL">${[0, 1, 2, 3, 4, 5].map(i => `<input maxlength="1" data-c="${i}" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Character ${i + 1} of 6" value="${esc(given[i] || '')}">`).join('')}</div>` : rnd ? `<p class="on-info">No code needed. We put you in a match with other people who are looking right now, on random teams. AI robots take the free places.</p>${seg('orf', [['1v1', '1 v 1'], ['2v2', '2 v 2']], fmt)}` : '<p class="on-info">You get a 6-character code. Send it to your friends. Play on the same team or against each other. Your computer runs the match, so keep its tab open. AI robots fill the empty places.</p>'}
      <div class="two"><label>Name<input data-n maxlength="20" autocomplete="nickname" placeholder="Not your full real name" value="${esc(p.name)}"></label><label>Team number<input data-t maxlength="5" inputmode="numeric" placeholder="19013" value="${esc(p.team || '')}"></label></div>
      <button type="button" class="big" data-enter>${join ? 'Join the room →' : rnd ? 'Find a match →' : 'Open the room →'}</button>
      <p class="small">Messages travel through three free public relays, so a room can be slow or drop out. ${rnd ? 'People you don’t know see your name and robot, not your team number. There is no chat.' : 'Anyone with the code can join and see your name, team number and robot.'} Nothing is kept after the match.</p></div>`;
    each('[data-otab]', b => b.onclick = () => { store.set('onlineTab', b.dataset.otab); history.replaceState(null, '', location.pathname); PANES.online(); });
    let want = fmt; each('[data-orf]', b => b.onclick = () => { want = b.dataset.orf; store.set('versus', { ...(store.get('versus', {}) || {}), rnd: want }); pane.querySelectorAll('[data-orf]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); });
    const box = [...pane.querySelectorAll('[data-c]')], n = pane.querySelector('[data-n]'), t = pane.querySelector('[data-t]');
    const fill = (i, txt) => { const l = [...txt.toUpperCase().replace(/[^A-Z0-9]/g, '')]; l.forEach((c, k) => { if (box[i + k]) box[i + k].value = c; }); box[Math.min(5, i + l.length)].focus(); };
    box.forEach((b, i) => { b.oninput = () => { const v = b.value; b.value = ''; fill(i, v); }; b.onpaste = e => { e.preventDefault(); fill(0, e.clipboardData.getData('text')); }; b.onkeydown = e => { if (e.key === 'Backspace' && !b.value && i) { box[i - 1].value = ''; box[i - 1].focus(); e.preventDefault(); } else if (e.key === 'ArrowLeft' && i) box[i - 1].focus(); else if (e.key === 'ArrowRight' && i < 5) box[i + 1].focus(); else if (e.key === 'Enter') enter(); }; b.onfocus = () => b.select(); });
    function enter() {
      const code = box.map(b => b.value).join(''); if (join && !okCode(code)) { toast('That is not a room code. It has 6 letters or numbers.', 'warn', 4000); return box[Math.min(5, code.length)].focus(); }
      try { setPlayer(n.value, t.value); } catch (e) { toast(e.message, 'warn', 4000); return n.focus(); }
      fade(href('biobuzz', 'online', join ? `&room=${code}&join=1` : rnd ? `&random=${want}` : '&new=1'));
    }
    pane.querySelector('[data-enter]').onclick = enter; (join ? box[0].value ? n : box[0] : n).focus({ preventScroll: true });
  },

  /* ---------- 06 My robot (garage.js needs three.js, so it loads when opened) ---------- */
  robot() {
    pane.innerHTML = `${BACK}<p class="hint">Opening the garage…</p>`;
    import('./garage.js').then(m => { if (open === 'robot') m.garagePane(pane, `${BACK}<h2>My robot</h2>`, { shooter: ['biobuzz', 'decode'].includes(current) }); }).catch(() => { show(null); openRobotEditor({ season: seasonById(current), onApply: () => { } }); });
  },

  /* ---------- 07 Practice ---------- */
  practice() {
    const L = [['drive', 'Free drive', 'No clock. Learn the robot and the field.'], ['match', 'Match', 'Auto, then teleop, with full scoring.'], ['practice', 'Practice match', 'Other robots on the field, start at any part.'], ['p:practise', 'Practise your bot', 'Pick a robot and a drill.'], ['path', 'Draw a path', 'Draw an auto route and watch it run.'], ['p:challenges', 'Challenges', 'Sprints, parking and timed scoring.'], ['p:build', 'Build a field', 'Your own zones, ramps, gates and goals.'], ['replay', 'Replays', 'Watch a saved BIOBUZZ match in 3D.']];
    pane.innerHTML = `${BACK}<h2>Practice</h2>${seasonCards()}<div class="pr">${L.map(([k, t, d], i) => { const p = k.startsWith('p:'); return `<${p ? 'button type="button"' : 'a'} class="pr-c" ${p ? `data-open="${k.slice(2)}"` : `href="${href(k === 'replay' ? 'biobuzz' : current, k)}"`} style="--i:${i}"><b>${t}</b><span>${d}</span></${p ? 'button' : 'a'}>`; }).join('')}</div>`;
    wireSeasons(); each('[data-open]', b => b.onclick = () => show(b.dataset.open)); each('a.pr-c', a => a.onclick = e => { if (plain(e)) { e.preventDefault(); fade(a.href); } });
  },

  /* ---------- 08 Achievements ---------- */
  awards() {
    const s = stats(), f = store.get('awardTab', 'All'), n = count(s), list = AWARDS.filter(a => f === 'All' || a.group === f).sort((a, b) => has(b, s) - has(a, s));
    pane.innerHTML = `${BACK}<h2>Achievements</h2><div class="aw-top"><b>${n}<small> / ${AWARDS.length}</small></b><i><u style="width:${n / AWARDS.length * 100}%"></u></i></div>${seg('aw', GROUPS.map(g => [g, g]), f)}
      <div class="aw">${list.map((a, i) => { const ok = has(a, s), hide = a.group === 'Secrets' && !ok, v = Math.min(a.goal, Math.floor((s[a.key] || 0) * 10) / 10); return `<div class="aw-c ${ok ? 'ok' : ''}" style="--i:${Math.min(i, 14)}"><span aria-hidden="true">${ok ? '✓' : hide ? '?' : ''}</span><b>${hide ? '???' : esc(a.name)}</b><p>${hide ? 'A secret. Keep playing.' : esc(a.text)}</p>${a.goal > 1 && !hide ? `<i><u style="width:${v / a.goal * 100}%"></u></i><small>${v} / ${a.goal}</small>` : ''}</div>`; }).join('')}</div><p class="small">Counted and saved in this browser only.</p>`;
    each('[data-aw]', b => b.onclick = () => { store.set('awardTab', b.dataset.aw); PANES.awards(); pane.querySelector('[data-aw].on').focus(); });
  },
  settings() { settingsPane(pane, `${BACK}<h2>Settings</h2>`, { keyboard, gamepads }); },

  challenges() {
    const prog = loadProgress();
    pane.innerHTML = `${BACK}<h2>Challenges</h2>
      ${CHALLENGES.map(c => {
        const p = prog[`${current}:${c.id}`];
        return `<div class="chal"><b>${esc(c.name)}</b>${p && p.done ? ' <span class="ok small">✓ completed</span>' : ''}
          <p class="small">${esc(c.desc)}</p>
          <a class="btn" href="${href(current, 'challenge', '&challenge=' + c.id)}">Start</a></div>`;
      }).join('')}`;
  },

  build() {
    const s = seasonById(current);
    const fields = loadFields(current);
    pane.innerHTML = `${BACK}<h2>Build a field</h2>
      <p class="hint">Make your own copy of the field, or start blank. Saved in this browser.</p>
      <div class="row wrap" style="gap:8px">
        <a class="btn primary" href="${href(current, 'build', '&field=new-official')}">Copy the official ${esc(s.name)} field</a>
        <a class="btn" href="${href(current, 'build', '&field=new-blank')}">Start a blank field</a>
      </div>
      <h3>Saved ${esc(s.name)} fields</h3>
      ${fields.length ? `<div class="chal-list">${fields.map(f => `<div class="chal"><b>${esc(f.name)}</b> <span class="small">${f.base === 'blank' ? 'Blank' : 'Official copy'} · ${f.objects.length} object${f.objects.length === 1 ? '' : 's'} · ${esc(f.updated.slice(0, 10))}</span>
        <div class="row" style="gap:6px"><a class="btn" href="${href(current, 'build', '&field=' + encodeURIComponent(f.id))}">Edit</a><a class="btn" href="${href(current, 'drive', '&field=' + encodeURIComponent(f.id))}">Drive</a></div></div>`).join('')}</div>`
        : '<p class="small">No saved fields for this season yet.</p>'}`;
  },

  board() {
    if (store.get('boardTab', 'global') === 'global') return globalBoard();
    const filter = store.get('boardFilter', 'all');
    const rows = loadBoard().filter(r => filter === 'all' || r.season === filter);
    const label = id => (seasonById(id) || { name: id }).name;
    pane.innerHTML = `${BACK}<h2>Leaderboard</h2>${TABS('local')}
      <p class="hint">Saved in this browser only. Time challenges score 1000 − 10 × seconds.</p>
      <label class="row" style="gap:10px;align-items:center;margin:10px 0">Show
        <select data-filter><option value="all">All seasons</option>${SEASONS.map(s => `<option value="${s.id}"${s.id === filter ? ' selected' : ''}>${s.name}</option>`).join('')}</select></label>
      ${rows.length ? `<div style="overflow-x:auto"><table class="lb-table">
        <tr><th>#</th><th>Name</th><th>Season</th><th>Event</th><th>Score</th><th>Time</th><th>Date</th></tr>
        ${rows.slice(0, 50).map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.name || '—')}</td><td>${esc(label(r.season))}</td><td>${esc(r.label || r.kind)}</td>
          <td class="n">${esc(r.score)}</td><td>${r.time != null ? esc(Number(r.time).toFixed(2)) + ' s' : '—'}</td><td>${esc((r.date || '').slice(0, 10))}</td></tr>`).join('')}
      </table></div>
      <div class="row" style="margin-top:14px"><button data-clear>Clear leaderboard…</button></div>`
      : '<p class="small">No scores yet. Finish a match or a challenge and choose “Save to leaderboard”.</p>'}`;
    tabs();
    pane.querySelector('[data-filter]').onchange = e => { store.set('boardFilter', e.target.value); PANES.board(); };
    const clr = pane.querySelector('[data-clear]');
    if (clr) clr.onclick = () => {
      const body = el('<div><p>This deletes every saved score in this browser. It cannot be undone.</p><div class="row" style="gap:8px"><button class="primary" data-yes>Delete all scores</button><button data-no>Cancel</button></div></div>');
      const m = modal('Clear leaderboard?', body);
      body.querySelector('[data-no]').onclick = () => m.close();
      body.querySelector('[data-yes]').onclick = () => { clearBoard(); m.close(); PANES.board(); toast('Leaderboard cleared.', 'ok'); };
    };
  },

};

/* ---------- global leaderboard (global.js): live from the three relays ---------- */
const TABS = on => `<div class="row" role="group" aria-label="Which leaderboard" style="gap:8px;margin:10px 0"><button data-tab="global" class="${on === 'global' ? 'primary' : ''}" aria-pressed="${on === 'global'}">Global</button><button data-tab="local" class="${on === 'local' ? 'primary' : ''}" aria-pressed="${on === 'local'}">This browser</button></div>`;
const tabs = () => pane.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { store.set('boardTab', b.dataset.tab); PANES.board(); });
function askRemove() { const body = el('<div><p>This takes all your scores off the global leaderboard and the Daily challenge on every relay that answers. It cannot be undone.</p><div class="row" style="gap:8px"><button class="primary" data-yes>Remove my scores</button><button data-no>Cancel</button></div></div>'), m = modal('Remove your scores?', body); body.querySelector('[data-no]').onclick = () => m.close(); body.querySelector('[data-yes]').onclick = async () => { m.close(); toast('Removing…'); await removeMine(); toast('Your scores were removed.', 'ok'); PANES[open === 'daily' ? 'daily' : 'board'](); }; }
function globalBoard() {
  const f = { season: 'overall', event: 'match', period: 'all', ...store.get('globalFilter', {}) }, me = player();
  if (f.event in AI_NAMES && f.season !== 'biobuzz') f.event = 'match';
  const timed = f.season !== 'overall' && (f.event === 'sprint' || f.event === 'park');
  pane.innerHTML = `${BACK}<h2>Leaderboard</h2>${TABS('global')}
    <p class="hint">The best drivers from every team. Scores travel through three free public relays, with no accounts. Every device counts each score again from its run log and robot path, and hides the ones that do not add up.</p>
    <div class="row wrap" style="gap:8px;margin:10px 0">
      <select data-f="season" aria-label="Season"><option value="overall">Overall: best full match of each season, added</option>${SEASONS.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}</select>
      <select data-f="event" aria-label="Event"${f.season === 'overall' ? ' hidden' : ''}>${Object.entries(EVENT_NAMES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}${f.season === 'biobuzz' ? `<optgroup label="Matches against the AI">${Object.entries(AI_NAMES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</optgroup>` : ''}</select>
      <select data-f="period" aria-label="Time"><option value="all">All time</option><option value="month">This month</option><option value="week">This week</option></select></div>
    <p class="small" role="status" data-st>Connecting to the relays…</p><div data-rows><p class="small">Loading…</p></div>
    <details style="margin-top:18px"><summary><b>How to get on it, and the limits</b></summary><ul class="small">
      <li>Finish a full match, a 60 s blitz, a 30 s autonomous, the checkpoint sprint, the precision park or a quick match against the AI (BIOBUZZ), then press “Send to the global leaderboard”.</li>
      <li>Matches against the AI have their own board for each level, for 1 v 1 and 2 v 2. Your alliance’s points decide the place, so in 2 v 2 your AI partner helps.</li>
      <li>Official fields only. Robot: at most 70 in/s, at most 250 in/s², 12 to 18 in wide and long.</li>
      <li>Only your best run on each board is kept. Timed events score 1000 − 10 × seconds.</li>
      <li>The relays are free public servers. They can forget old messages, and a skilled programmer could still fake a run. These are practice scores, not real FTC results, and have nothing to do with our Scorer or Scouter.</li>
      <li>Your name, team number, scores and the robot's path for each run are public. Nothing else is sent.</li></ul>
      ${me.name ? `<p><button data-rm>Remove my scores</button></p>` : ''}</details>`;
  tabs();
  pane.querySelectorAll('[data-f]').forEach(s => { s.value = f[s.dataset.f]; s.onchange = () => { store.set('globalFilter', { ...f, [s.dataset.f]: s.value }); PANES.board(); }; });
  const rm = pane.querySelector('[data-rm]');
  if (rm) rm.onclick = askRemove;
  const per = periodKey(f.period), filter = f.season === 'overall' ? `+/match/${per}/+` : `${f.season}/${f.event}/${per}/+`, box = pane.querySelector('[data-rows]'), st = pane.querySelector('[data-st]');
  live && live.close();
  live = watch(filter, list => {
    let rows;
    if (f.season === 'overall') { const by = {}; list.forEach(e => { const p = by[e.pid] = by[e.pid] || { ...e, score: 0, seasons: 0, at: 0 }; p.score += e.score; p.seasons++; p.at = Math.max(p.at, e.at); }); rows = Object.values(by).sort((a, b) => b.score - a.score || a.at - b.at); }
    else rows = list.sort((a, b) => timed ? a.time - b.time || a.at - b.at : b.score - a.score || a.at - b.at);
    box.innerHTML = rows.length ? `<div style="overflow-x:auto"><table class="lb-table"><tr><th>#</th><th>Name</th><th>Team</th><th>${timed ? 'Time' : 'Score'}</th>${f.event in AI_NAMES ? '<th>Result</th>' : ''}${f.season === 'overall' ? '<th>Seasons</th>' : ''}<th>Date</th></tr>
      ${rows.slice(0, 100).map((e, i) => `<tr${e.pid === me.id ? ' style="outline:2px solid currentColor"' : ''}><td>${i + 1}</td><td>${esc(e.name)}</td><td>${esc(e.team || '—')}</td><td class="n">${timed ? e.time.toFixed(2) + ' s' : e.score}</td>${f.event in AI_NAMES ? `<td>${e.score > e.opp ? 'Won' : e.score === e.opp ? 'Tie' : 'Lost'} ${e.score}–${e.opp}</td>` : ''}${f.season === 'overall' ? `<td>${e.seasons}</td>` : ''}<td>${new Date(e.at).toISOString().slice(0, 10)}</td></tr>`).join('')}</table></div>`
      : '<p class="small">No scores here yet. The first place is free.</p>';
  }, (up, all) => { st.textContent = up ? `Live. Connected to ${up} of ${all} relays.` : 'No relay answers yet. Check your internet.'; });
}

let settings = loadSettings();
window.addEventListener('sim-settings', () => { settings = loadSettings(); });
const keyboard = new Keyboard(() => settings.keys);
const gamepads = new GamepadManager(() => settings.pad);
gamepads.on('connect', () => toast('Controller connected.', 'ok'));
// The menu owns the polling loop so gamepad remapping and the test screen work here too.
gamepads.loopOwned = true;
(function pollLoop() { if (!document.getElementById('intro').hidden || !document.getElementById('title').hidden) return requestAnimationFrame(pollLoop); const top = [...document.querySelectorAll('.modal-back')].pop(); gamepads.poll({ menu: !(top && top.classList.contains('padtest-back')) }); requestAnimationFrame(pollLoop); })();

// a short fade, then the field
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const plain = e => !(e.ctrlKey || e.metaKey || e.shiftKey || e.button);
function fade(url) { if (calm()) { location.href = url; return; } sfx.click(); document.body.classList.add('leaving'); setTimeout(() => { location.href = url; }, 280); }
const leave = what => { const [mode, id] = what.split(':'); fade(href(current, mode, id ? '&challenge=' + id : '')); }; // a mode, or 'challenge:<id>'
const DIALOGS = {
  // pick a robot and what to practise, then go to the field with it (needs three.js, so it loads when opened)
  practise: () => import('./robot-select.js').then(m => m.openRobotSelect({ shooter: ['biobuzz', 'decode'].includes(current), practise: leave })).catch(() => leave('drive')),
  controls: () => openSettings({ keyboard, gamepads, section: 'controls' }),
};
const FROM = { challenges: 'practice', build: 'practice' }; // where Back goes; the rest go to the main menu
function show(name) {
  if (DIALOGS[name]) return DIALOGS[name]();
  if (live) { live.close(); live = null; }
  const was = open; open = PANES[name] ? name : null;
  home.hidden = !!open; pane.hidden = !open; document.body.classList.toggle('in-pane', !!open); delete pane.dataset.capturing;
  if (open) { pane.className = 'menu-pane p-' + open; PANES[open](); window.scrollTo(0, 0); if (!pane.contains(document.activeElement)) pane.querySelector('[data-back]')?.focus({ preventScroll: true }); }
  else { pane.innerHTML = ''; list(); const r = rows().find(x => x.dataset.row === was) || rows()[0]; r.focus({ preventScroll: true }); }
}
const back = () => show(FROM[open] || null);
pane.addEventListener('click', e => { if (e.target.closest('[data-back]')) back(); });

/* ---------- the numbered list ---------- */
const listBox = document.getElementById('mmList'), desc = document.getElementById('mmDesc');
const ROWS = [
  ['play', 'Play', 'Pick a season, your side, robot and level, then drive.'],
  ['daily', 'Daily challenge', 'One task a day, the same for everyone, with a leaderboard for today.'],
  ['career', 'Career mode', 'Run 19013 for a whole season: money, sponsors, parts and events, from the first meet to Worlds.'],
  ['cup', 'Tournament', 'Knockout or round robin against made-up teams.'],
  ['online', 'Online', 'Random match with real people, or a room with your friends. No account.'],
  ['code', 'Run your code', 'Paste Pedro Pathing or Road Runner code and watch the robot drive it.'],
  ['robot', 'My robot', 'Build your own, or drop in your CAD model.'],
  ['practice', 'Practice', 'Free drive, drills, challenges, paths, field builder and replays.'],
  ['board', 'Leaderboard', 'Your best scores, and the world board.'],
  ['awards', 'Achievements', 'What you have done so far, and a few secrets.'],
  ['settings', 'Settings', 'Keys, controller, graphics, gameplay and sound.'],
];
const rows = () => [...listBox.children];
function list() {
  listBox.innerHTML = ROWS.map(([k, t], i) => `<a class="mm-r" href="${k === 'code' ? href(current, 'code') : '?pane=' + k}" data-row="${k}" style="--i:${i}"><i>${String(i + 1).padStart(2, '0')}</i><b>${t}</b>${k === 'awards' ? `<small>${count()} / ${AWARDS.length}</small>` : k === 'daily' && dailyBest(dayKey()) != null ? `<small>${showResult(dailyTask(), dailyBest(dayKey()))}</small>` : ''}</a>`).join('');
  rows().forEach((a, i) => {
    const on = () => { rows().forEach(x => x.classList.toggle('on', x === a)); desc.textContent = ROWS[i][2]; };
    a.onfocus = on; a.onmouseenter = () => { if (document.activeElement !== a) a.focus({ preventScroll: true }); };
    a.onclick = e => { if (!plain(e)) return; e.preventDefault(); if (ROWS[i][0] === 'code') return fade(href(current, 'code')); sfx.click(); show(ROWS[i][0]); };
  });
  rows()[0].classList.add('on'); desc.textContent = ROWS[0][2];
}
addEventListener('keydown', e => {
  if (document.querySelector('.modal-back') || document.body.classList.contains('in-title') || document.body.classList.contains('in-intro') || e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target, typing = /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName);
  if (e.key === 'Escape' && open) { if (pane.dataset.capturing) return; e.preventDefault(); return back(); }
  if (open || typing) return;
  const r = rows(), i = r.indexOf(document.activeElement), step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (step) { e.preventDefault(); r[i < 0 ? r.findIndex(x => x.classList.contains('on')) : (i + step + r.length) % r.length].focus(); sfx.click(); }
  else if (e.key === 'Enter' && i < 0 && (t === document.body || t === document.documentElement)) r.find(x => x.classList.contains('on')).click();
});

setSeason(current);
document.getElementById('full').onclick = toggleFullscreen;
// links from other pages: ?pane=play, daily, career, cup, online, robot, practice, awards, settings, board, challenges, build, practise;
// drive, path and code go to the field
const want = new URLSearchParams(location.search).get('pane');
if (new URLSearchParams(location.search).get('global')) store.set('boardTab', 'global');
{ const e = new URLSearchParams(location.search).get('event'); if (e in AI_NAMES) store.set('globalFilter', { period: 'all', ...store.get('globalFilter', {}), season: 'biobuzz', event: e }); }
if (['drive', 'path', 'code', 'match', 'replay'].includes(want)) location.replace(href(want === 'replay' ? 'biobuzz' : current, want));
else if (want) show(want);

// The 3D arena: the menu and the intro go on without it when WebGL or three.js is missing.
let part = 0.12; // how much has really loaded: this file, the 3D code, the arena
arena = import('./arena.js').then(m => { part = 0.62; return m.createArena(document.getElementById('arena'), current); })
  .then(a => { document.body.classList.add('has-arena'); return a; }).catch(() => null).finally(() => { part = 1; });

setSound(settings.sound, settings.volume);
window.addEventListener('sim-settings', () => setSound(settings.sound, settings.volume));

/* ---------- title: once per browser tab, and not when a link opens one screen ---------- */
const TIPS = ['A HIVE TIP is 20 points in AUTO and in TELEOP.', 'Put NECTAR into a FLOWER only in the last 60 seconds. Each one before that is a MAJOR FOUL.', 'The top NECTAR owns the FLOWER.', 'Park in the LOADING ZONE at the end of AUTO and again at the end: 5 points each.', 'A robot can hold 4 balls at a time.', 'Every key can be changed in Settings.', 'The bottom NECTAR in a FLOWER is worth 5 extra points.'];
function title() {
  const box = document.getElementById('title'), word = document.getElementById('ttlWord'), fillBar = box.querySelector('.ttl-bar'), pct = document.getElementById('ttlPct'), tip = document.getElementById('ttlTip'), go = document.getElementById('ttlGo'), name = seasonById(current).name;
  word.setAttribute('aria-label', name); word.innerHTML = [...name].map((c, i) => `<span aria-hidden="true" style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</span>`).join(''); word.style.setProperty('--n', name.length);
  box.hidden = false; document.body.classList.add('in-title');
  const wait = 900; // the bar always takes a moment, so the screen can be read
  let p = 0, last = performance.now(), k = Math.floor(Math.random() * TIPS.length), done = false, held = false; const t0 = performance.now(), next = () => { tip.textContent = TIPS[k++ % TIPS.length]; }; next(); const turn = setInterval(next, 3400);
  function end() { if (!done) return; done = false; clearInterval(turn); removeEventListener('keydown', key, true); sfx.boom(); sessionStorage.setItem('gforce-sim:intro', '1'); box.classList.add('hide'); document.body.classList.remove('in-title'); arena.then(a => a && a.setShot('menu')); rows()[0].focus({ preventScroll: true }); setTimeout(() => { box.hidden = true; }, calm() ? 0 : 700); }
  const key = e => { if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab' || e.key === 'Shift') return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); end(); } };
  addEventListener('keydown', key, true); go.onclick = end; arena.then(a => a && a.setShot('title'));
  (function step() {
    if (box.classList.contains('hide')) return;
    const now = performance.now(), age = now - t0, want = age > 9000 ? 1 : Math.min(part, 0.25 + age / wait * 0.75); p += (want - p) * (1 - Math.exp((last - now) / 177)); last = now; /* by time, so a slow computer is not slower here */ if (want === 1 && p > 0.985) p = 1; // no 3D after 9 s: go on without it
    fillBar.style.setProperty('--p', p); fillBar.setAttribute('aria-valuenow', Math.round(p * 100)); pct.textContent = Math.round(p * 100) + '%';
    if (p === 1 && !done) { done = true; box.classList.add('ready'); go.hidden = false; go.focus({ preventScroll: true }); }
    const any = navigator.getGamepads ? [...navigator.getGamepads()].some(g => g && g.buttons.some(b => b.pressed)) : false; if (held && !any) end(); held = any && done;
    requestAnimationFrame(step);
  })();
}
const intro = document.getElementById('intro');
const heard = () => navigator.userActivation ? navigator.userActivation.hasBeenActive : false; // browsers allow sound only after the first press
const sound = { cut() { if (heard()) sfx.whoosh(); }, hit() { if (heard()) sfx.boom(); }, start() { sfx.boom(); } };
// the order is: intro film, loading screen, main menu
if (!sessionStorage.getItem('gforce-sim:intro') && !want) playIntro({ root: intro, arena, sound, onDone: title }); else if (!want) rows()[0].focus({ preventScroll: true });

window.addEventListener('pageshow', () => document.body.classList.remove('leaving'));
