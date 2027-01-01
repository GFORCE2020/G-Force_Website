// app.js — G-FORCE Scout for BIOBUZZ (2026–27). Match scouting and pit scouting by questions,
// team summaries, an auto map, and live sync between all scouting devices.
import { MATCH, MQUICK, PIT, QUICK, allQs } from './questions.js';
import { createSync, moveOld } from './sync.js';
import { vault } from './vault.js';
import { official, label, fouls } from './official.js';
import { ftcTab } from './ftc.js';
import { fieldView, compare, timelineOf } from './field.js';
import { steady, scoreLine, createCompare, pc, tipAvg, tipText } from './analytics.js';
import { scoutFile } from './report.js';
import { createChecklist, join as joinList, clean as cleanList } from './checklist.js';
import { createPredict } from './predict.js';

const LS = 'gforce-scout:';
const GF = '19013';
// G-Force and our sister teams: anyone scouting picks one of these as their team
const SISTERS = [
  { n: '19013', name: 'G-Force' }, { n: '25100', name: 'Mad Engineers' }, { n: '28298', name: '2EZ' },
  { n: '38719', name: 'MTR – MadTown Robotics' }, { n: '37031', name: 'Glitch Griffins' },
];
// G-Force scouts pick their name from this list, so one person is always spelled the same way. Other teams type theirs.
const NAMES = {
  '19013': { Students: ['Aanya', 'Arhaan G', 'Arhaan S', 'Arnav N', 'Arnav S', 'Deyaan', 'Eva', 'Kiyara', 'Krisha', 'Krishang', 'Manay', 'Medhansh', 'Neev', 'Rithvik', 'Vedant', 'Vihaan', 'Yash', 'Yashica'],
    Coaches: ['Aditya Sir', 'Avneet Sir', 'Gaurav Sir', 'Harsh Sir'] },
};
// two names used to be spelled differently: entries saved with the old spelling still belong to the same person
const OLD_NAMES = { 'aarnav s': 'Arnav S', deeyan: 'Deyaan' };
const nameNow = v => { const s = String(v || '').trim(); return OLD_NAMES[s.toLowerCase()] || s; };
const samePerson = (x, y) => nameNow(x).toLowerCase() === nameNow(y).toLowerCase();
// picking one of these names shows the dev word box; the word is still needed
const DEV_NAMES = new Set(['Neev', 'Yash', 'Aditya Sir', 'Avneet Sir', 'Gaurav Sir', 'Harsh Sir']);
const SIS = new Set(SISTERS.map(t => t.n));
const sisName = n => (SISTERS.find(t => t.n === n) || {}).name || '';
const REGIONS = ['Delhi', 'Mumbai', 'Pune', 'Nationals']; // where the scouting happened; after the qualifiers, Nationals in Teams shows all of it together
// one-way fingerprints of the team code and of each dev's own word (the words themselves are not in this file)
const OPEN_FP = '16e795eb808a6ff64689c17cd692c3d4e32b2671448e6673fcf2198b77b6a2bc';
const CODE_FP = '8e51793e72b83aaf7cd0d492909ae5852d7a93f421a859a49d82baa581bd9729';
const PASS_FP = 'b15786582ce441179d5bf3f05f8b4ba7633ad76e99071fb51bc5f42614195bfe';
const DEV_FPS = new Set([
  '8c84815f6dac7d81d30ccecb647b69d0c5263d2d2e079e0fe9ad520ccdbd5e8f',
  '069f69ee310c7abcefcfa0a23921cac9adc53a353e147747db78767b78ae04f0',
  '3c99b9427e2f0d218cbc830e0e735fe7bdaf695e7c3cd9e04acf8b6a99401acf',
  '1eb450077dfa0b8a0238928cf9f0ed7bfcc1ff3c5703d38d168adeb33bd6deda',
  '61a8025d0b183f1d2238c20ac1ac9dec44ba6b6e6d1f9f53bf297b0ceec622e3',
  '3556285ce436748c32e505343ea7c9d606f0d0e4f0d06f141d8f84be02002a8f',
]);
async function fp(w) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('gforce-scout|' + String(w).trim().toLowerCase()));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
const UA = navigator.userAgent, iPadOS = navigator.maxTouchPoints > 1 && /Macintosh/.test(UA);
const DEV = /iPad|Tablet/i.test(UA) || iPadOS || (/Android/i.test(UA) && !/Mobile/i.test(UA)) ? 'tablet' : /Mobi|iPhone|Android/i.test(UA) ? 'phone' : 'computer';
const OS = [/Android/.test(UA) ? 'Android' : /iPhone|iPad|iPod/.test(UA) || iPadOS ? 'iOS' : /Windows/.test(UA) ? 'Windows' : /CrOS/.test(UA) ? 'ChromeOS' : /Mac/.test(UA) ? 'Mac' : /Linux/.test(UA) ? 'Linux' : '',
  /Edg\//.test(UA) ? 'Edge' : /OPR\//.test(UA) ? 'Opera' : /SamsungBrowser/.test(UA) ? 'Samsung' : /Chrome\//.test(UA) ? 'Chrome' : /Firefox\//.test(UA) ? 'Firefox' : /Safari\//.test(UA) ? 'Safari' : ''].filter(Boolean).join(' · ');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(LS + k)); return v ?? d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem(LS + k, JSON.stringify(v)); return true; } catch (e) { toast('This device is out of storage space', true); return false; } };
const newId = p => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const num = v => (v === '' || v == null || isNaN(+v)) ? null : +v;
const fmt = v => v == null ? '–' : (Math.round(v * 10) / 10).toString();
const when = t => t ? new Date(t).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';

let toastT;
function toast(msg, bad) {
  const t = $('#toast'); t.textContent = msg; t.className = 'show' + (bad ? ' bad' : '');
  clearTimeout(toastT); toastT = setTimeout(() => t.className = '', 2800);
}

/* ---------- access ---------- */
if (localStorage.getItem(LS + 'ok') !== '1') {
  $('#lock').hidden = false;
  // an installed app on an iPhone has its own storage, so the website can't open it: type the word here instead
  if (matchMedia('(display-mode:standalone)').matches || navigator.standalone === true) {
    $('#kForm').hidden = false;
    $('#kForm').onsubmit = async e => { e.preventDefault(); if ((await fp($('#kWord').value)) === OPEN_FP) { localStorage.setItem(LS + 'ok', '1'); location.reload(); } else { $('#kWord').value = ''; $('#kMsg').textContent = 'That word is not right.'; } };
  }
} else {
  login(); // every time the page opens or reloads; saved entries and half-filled forms stay on the device
}

/* ---------- login: scout name, team code, team, region ---------- */
function login() {
  const box = $('#login'); box.hidden = false;
  const msg = sessionStorage.getItem(LS + 'msg'); sessionStorage.removeItem(LS + 'msg');
  if (msg) $('#lMsg').textContent = msg;
  /* nothing about the last person is filled in, because devices are shared; only people who chose quick sign in are listed */
  ['last', 'codeok', 'passok'].forEach(k => localStorage.removeItem(LS + k));
  $('#lTeam').innerHTML = '<option value="">Pick your team</option>' + SISTERS.map(t => `<option value="${t.n}">${t.n} · ${esc(t.name)}</option>`).join('');
  let reg = '';
  const paint = () => $$('#lReg button').forEach(b => b.classList.toggle('on', b.dataset.v === reg));
  $('#lReg').innerHTML = REGIONS.map(r => `<button type="button" data-v="${r}">${r}</button>`).join('');
  $('#lReg').onclick = e => { const b = e.target.closest('button'); if (b) { reg = b.dataset.v; paint(); } };
  paint();
  const devRow = on => { $('#lDevRow').hidden = !on; $('#lDevShow').hidden = on; if (!on) $('#lDev').value = ''; };
  $('#lDevShow').onclick = () => { devRow(true); $('#lDev').focus(); };
  const listed = () => NAMES[$('#lTeam').value];
  const setTeam = () => {
    const g = listed();
    $('#lNameRow').hidden = !!g; $('#lName').required = !g; $('#lPickRow').hidden = !g; $('#lPick').required = !!g;
    $('#lPick').innerHTML = g ? '<option value="">Pick your name</option>' + Object.entries(g).map(([k, v]) => `<optgroup label="${k}">${v.map(n => `<option>${esc(n)}</option>`).join('')}</optgroup>`).join('') : '';
    devRow(false);
  };
  $('#lTeam').onchange = setTeam;
  $('#lPick').onchange = () => devRow(DEV_NAMES.has($('#lPick').value));
  setTeam();
  let busy = false;
  const start = (me, code, pass) => { if (busy) return; busy = true; save('me', me); $('#lForm').reset(); $('#qForm').reset(); box.hidden = true; $('#app').hidden = false; main(me, 'team|' + (code + '|' + pass).toLowerCase()); };

  /* quick sign in: the login is kept on this device only, encrypted. Everyone opens it with the team code. The dev word is never saved:
     devs type it when they want dev mode, because every scout knows the team code. Five wrong tries remove it. */
  const TRIES = 5, quick = () => { const q = load('quick', []); return Array.isArray(q) ? q.filter(x => x && x.id && x.box && (x.v === 3 || (x.v === 2 && !x.dev))) : []; };
  const saveQuick = L => save('quick', L), dropQuick = id => saveQuick(quick().filter(x => x.id !== id));
  const quickKey = (id, w) => vault(`quick|${id}|${w.trim().toLowerCase()}`);
  let qSel = null, qRegion = '', qBusy = false;
  const qMsg = t => { $('#qMsg').textContent = t; };
  function showQuick(on) {
    const L = quick(); on = on && L.length > 0; $('#qForm').hidden = !on; $('#lForm').hidden = on; $('#lBackQ').hidden = !L.length;
    if (!on) { $('#lTeam').focus(); return; }
    qSel = null; qMsg(''); $('#qRest').hidden = $('#qGo').hidden = $('#qDel').hidden = true;
    $('#qWho').innerHTML = L.map(x => `<button type="button" data-id="${esc(x.id)}">${esc(x.name)}<small>${esc(x.team)} ${esc((SISTERS.find(t => t.n === x.team) || {}).name || '')}</small></button>`).join('');
    if (L.length === 1) pickQuick(L[0].id);
  }
  const paintQ = () => $$('#qReg button').forEach(b => b.classList.toggle('on', b.dataset.v === qRegion));
  function pickQuick(id) {
    qSel = quick().find(x => x.id === id); if (!qSel) return;
    $$('#qWho button').forEach(b => b.classList.toggle('on', b.dataset.id === id)); qRegion = REGIONS.includes(qSel.region) ? qSel.region : ''; paintQ();
    $('#qDevRow').hidden = !qSel.dev; $('#qPin').value = $('#qDev').value = ''; qMsg('');
    $('#qRest').hidden = $('#qGo').hidden = $('#qDel').hidden = false; $('#qPin').focus();
  }
  $('#qReg').innerHTML = REGIONS.map(r => `<button type="button" data-v="${r}">${r}</button>`).join('');
  $('#qReg').onclick = e => { const b = e.target.closest('button'); if (b) { qRegion = b.dataset.v; paintQ(); } };
  $('#qWho').onclick = e => { const b = e.target.closest('button'); if (b && !qBusy) pickQuick(b.dataset.id); };
  $('#qFull').onclick = () => { if (!qBusy) showQuick(false); }; $('#lBackQ').onclick = () => showQuick(true);
  $('#qDel').onclick = () => { if (qSel && !qBusy && confirm(`Remove ${qSel.name}'s quick sign in from this device? Scouted entries stay.`)) { dropQuick(qSel.id); showQuick(true); } };
  const fullAgain = (id, why) => { dropQuick(id); showQuick(false); $('#lMsg').textContent = why; };
  $('#qForm').onsubmit = async e => {
    e.preventDefault(); if (qBusy || busy || !qSel) return;
    const pin = $('#qPin').value.trim(), x = quick().find(y => y.id === qSel.id); if (!x) return showQuick(true);
    if (!pin) return qMsg('Type the team code.');
    if (!qRegion) return qMsg('Pick your region.');
    const keep = () => saveQuick(quick().map(y => y.id === x.id ? x : y));
    qBusy = true; qMsg('Checking…');
    try {
      x.bad = (x.bad || 0) + 1; keep(); // counted first, so reloading the page gives no extra tries
      let d = null; try { d = JSON.parse(await (await quickKey(x.id, pin)).open(x.id, x.box)); } catch (er) { /* wrong word */ }
      if (!d) {
        $('#qPin').value = ''; const left = TRIES - x.bad;
        return left > 0 ? qMsg(`That team code is not right. ${left} ${left === 1 ? 'try' : 'tries'} left.`) : fullAgain(x.id, 'Too many wrong tries. Do the full login again.');
      }
      if ((await fp(d.code)) !== CODE_FP || (await fp(d.pass)) !== PASS_FP) return fullAgain(x.id, 'The team login has changed. Do the full login once, then you can use quick sign in again.');
      const word = x.dev ? $('#qDev').value.trim() : '', dev = !!word && DEV_FPS.has(await fp(word));
      if (word && !dev) {
        $('#qDev').value = ''; const left = TRIES - x.bad;
        return left > 0 ? qMsg('That dev word is not right. Leave it empty to go in as a scout.') : fullAgain(x.id, 'Too many wrong tries. Do the full login again.');
      }
      x.bad = 0; x.region = qRegion; keep();
      start({ name: d.name, team: d.team, region: qRegion, admin: dev, loginAt: Date.now() }, d.code, d.pass);
    } finally { qBusy = false; }
  };
  showQuick(true); if (msg) qMsg(msg);
  $('#lForm').onsubmit = async e => {
    e.preventDefault();
    if (busy) return;
    const name = (listed() ? $('#lPick') : $('#lName')).value.trim(), code = $('#lCode').value.trim(), pass = $('#lPass').value.trim(), word = $('#lDev').value.trim();
    const err = t => { $('#lMsg').textContent = t; };
    if (!$('#lTeam').value) return err('Pick your team.');
    if (!name) return err(listed() ? 'Pick your name.' : 'Type your name first.');
    if (!window.crypto || !crypto.subtle) return err('This browser is too old for the scouter.');
    if ((await fp(code)) !== CODE_FP) { $('#lCode').value = ''; return err('That team code is not right.'); }
    if ((await fp($('#lPass').value)) !== PASS_FP) { $('#lPass').value = ''; return err('That password is not right.'); }
    if (DEV_FPS.has(await fp(name))) { $('#lName').value = ''; $('#lDevRow').hidden = false; return err('Type your own name in Your name, and the dev word in Dev word.'); }
    const lead = !!word && DEV_FPS.has(await fp(word));
    if (word && !lead) { $('#lDev').value = ''; return err('That dev word is not right. Leave it empty if you are a scout.'); }
    if (!reg) return err('Pick your region: Delhi, Mumbai, Pune or Nationals.');
    const me = { name: name.slice(0, 40), team: $('#lTeam').value, region: reg, admin: lead, loginAt: Date.now() };
    if ($('#lQuick').checked) {
      if (qBusy) return; qBusy = true; err('Signing in…');
      try {
        const id = [...crypto.getRandomValues(new Uint8Array(16))].map(v => v.toString(16).padStart(2, '0')).join('');
        const b = await (await quickKey(id, code)).lock(id, JSON.stringify({ name: me.name, team: me.team, code, pass }));
        saveQuick([{ id, name: me.name, team: me.team, region: reg, v: 3, dev: lead, box: b, bad: 0 }, ...quick().filter(x => !(x.name.toLowerCase() === me.name.toLowerCase() && x.team === me.team))].slice(0, 12));
      } finally { qBusy = false; err(''); }
    }
    start(me, code, pass);
  };
}

function main(me, secret) { // secret: only in memory, it locks everything sent to the relays
  me.name = nameNow(me.name);
  /* ---------- data ---------- */
  const recs = load('recs', {});
  let devId = load('dev', '');
  if (!devId) { devId = 'd' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3); save('dev', devId); }
  let blocked = load('blocked', { ids: {}, upd: 0 });
  const onSince = Date.now();
  try { if (window.GFViews) { sessionStorage.removeItem('gf-v-scout'); GFViews.hit('scout'); } /* shared devices: every login counts as one view */ } catch (e) {}
  const isBlocked = () => !me.admin && !!(blocked.ids || {})[devId];
  const canEdit = r => !!r && (me.admin || ((!r.dev || r.dev === devId) && samePerson(r.scout, me.name)));
  function logout(msg) { if (msg) sessionStorage.setItem(LS + 'msg', msg); save('me', {}); sessionStorage.setItem(LS + 'tab', 'match'); location.reload(); }
  let curTab = 'match';
  /* name, place and logo of the five teams, set by devs (records t-<team>) */
  const IMG = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
  const tInfo = n => { const t = recs['t-' + n]; return t && !t.del ? t : {}; };
  const sisName = n => tInfo(n).name || (SISTERS.find(t => t.n === n) || {}).name || '';
  const LOGOS = { 19013: 'logo.png', 25100: 'logos/25100.png', 28298: 'logos/28298.png' }; // files the teams gave us; a logo uploaded by a dev wins
  const logoOf = n => tInfo(n).logo || LOGOS[n] || '';
  const logoHtml = (n, name) => logoOf(n) ? `<img src="${logoOf(n)}" alt="${esc(name || n)} logo" class="lg">` : `<div class="nologo"><b>${esc(n)}</b><span>${esc(name || '')}</span></div>`;
  /* the five teams' own data: changed by that team or by a dev */
  const canTeam = t => me.admin || !SIS.has(t) || t === me.team;
  const myTeam = SIS.has(me.team) ? me.team : GF; // the checklist and Us show only this team
  const notYours = t => { toast(`Only ${t} or a dev can change ${t}'s data`, true); };
  const names = load('names', {});
  const live = kind => Object.values(recs).filter(r => r.kind === kind && !r.del);
  let saveT;
  const saveRecs = () => { for (const r of Object.values(load('recs', {}))) if (r.kind === 'c') { const c = cleanList(r); if (c) recs[r.id] = joinList(recs[r.id], c); } else if (!recs[r.id] || (recs[r.id].upd || 0) < r.upd) recs[r.id] = r; return save('recs', recs); };
  const persist = () => { clearTimeout(saveT); saveT = setTimeout(saveRecs, 150); };
  let viewT;
  const later = () => { clearTimeout(viewT); viewT = setTimeout(() => { renderSync(); renderUs(); renderMine(); if (curTab === 'check') checks.render(); }, 250); };

  /* a pit checklist is put together line by line. Once it settles, relays that hold another copy get ours */
  const listT = {};
  function mergeList(raw) {
    const came = cleanList(raw); if (!came) return false;
    const old = recs[came.id], now = joinList(old, came);
    clearTimeout(listT[now.id]); listT[now.id] = setTimeout(() => { const r = recs[now.id]; if (r && sync && !isBlocked() && sync.behind(r)) sync.put(r); }, 500 + Math.random() * 700);
    if (old && old.upd === now.upd) return false;
    recs[now.id] = now; persist(); later(); return true;
  }
  function saveList(rec) {
    if (isBlocked()) { toast('This device is blocked', true); return; }
    recs[rec.id] = recs[rec.id] ? joinList(recs[rec.id], rec) : rec; saveRecs(); if (sync) sync.put(recs[rec.id]);
  }

  function merge(rec) {
    if (String(rec.id).startsWith('c-')) return mergeList(rec);
    const old = recs[rec.id];
    if (old && (old.upd || 0) >= rec.upd) return false;
    for (const k of ['photo', 'logo']) if (rec[k] && !IMG.test(rec[k])) rec[k] = '';
    recs[rec.id] = rec; persist(); later();
    return true;
  }
  function commit(rec) {
    if (isBlocked()) { toast('This device is blocked', true); return 0; }
    rec.upd = Date.now(); recs[rec.id] = rec; saveRecs();
    const sent = sync ? sync.put(rec) : 0;
    later();
    return sent;
  }

  /* ---------- sync ---------- */
  let sync = null, up = 0, peers = [];
  function connect() {
    if (sync) sync.close();
    sync = createSync({
      secret, devId, all: () => Object.values(recs),
      info: () => ({ n: me.name, team: me.team, reg: me.region, dev: DEV, os: OS, tab: curTab, admin: me.admin ? 1 : '', on: onSince }),
      onRecord: merge,
      onStatus: (u, n) => { up = u; status(n); },
      onPeers: p => { peers = p; status(3); renderSync(); renderAdmin(); },
      onCtl: c => { if (me.admin || !(c.at > (me.loginAt || 0))) return; if (c.cmd === 'logout') { sync.clearCtl(); logout('You were logged out by a dev.'); } },
      onBlocked: b => { if (!b || (b.upd || 0) <= (blocked.upd || 0)) return; blocked = { ids: b.ids || {}, upd: b.upd }; save('blocked', blocked); blockScreen(); renderAdmin(); },
    });
  }
  function status(n) {
    const others = peers.filter(p => !p.me).length;
    $('#net').className = 'net' + (up ? ' on' : '');
    $('#net span').innerHTML = up ? `Live<b class="long"> · ${up}/${n} relays</b> · ${others + 1} device${others ? 's' : ''}` : 'Offline<b class="long"> · saved here</b>';
  }
  function blockScreen() { $('#blockedScr').hidden = !isBlocked(); }
  connect();
  if (!load('moved', 0) && Date.now() < Date.UTC(2027, 0, 1)) moveOld({
    room: 'o' + CODE_FP.slice(0, 16),
    onRecord: r => { merge(r); const c = recs[r.id]; if (c) sync.put(c); },
    onBlocked: b => { if (b.upd > (blocked.upd || 0)) { blocked = b; save('blocked', blocked); blockScreen(); } sync.setBlocked(blocked); },
    has: r => sync.has(r), done: () => save('moved', 1),
  });
  blockScreen();
  addEventListener('beforeunload', () => sync && sync.close());
  $('#whoName').textContent = me.name;
  $('#heroKick').textContent = `Team ${me.team} ${sisName(me.team)} · ${me.region} · ${me.admin ? 'dev' : 'scouting'}`;
  $('#whoMeta').textContent = (me.admin ? 'Dev · ' : '') + `${me.team} · ${me.region}`;
  $('#whoOut').onclick = () => { if (confirm('Log out of the scouter on this device? Saved entries stay.')) logout(); };
  if (me.admin) $$('.admin-only').forEach(el => el.hidden = false);

  /* ---------- tabs ---------- */
  function go(tab) {
    $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    $$('.view').forEach(v => v.hidden = v.id !== 'v-' + tab);
    sessionStorage.setItem(LS + 'tab', tab);
    curTab = tab; sync && sync.hello();
    if (tab === 'admin') renderAdmin();
    watchViews(tab === 'admin');
    const on = $('.tabs button.on'), bar = on && on.parentElement; if (bar) bar.scrollLeft = on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2; // on a phone the tabs scroll sideways
    if (tab === 'data') renderMine();
    if (tab === 'check') checks.open();
    if (tab === 'guess') predict.open();
    if (tab === 'official') results.open();
    if (tab === 'sync') renderSync();
    if (tab === 'us') renderUs();
    if (tab === 'pit') pitView && pitView.refresh();
    scrollTo({ top: 0 });
  }
  $$('.tabs button').forEach(b => b.onclick = () => go(b.dataset.tab));

  /* ---------- FTCScout team names ---------- */
  const looking = {};
  function lookup(n) {
    n = String(n || '').trim();
    if (!/^\d{1,6}$/.test(n)) return Promise.resolve(null);
    if (names[n]) return Promise.resolve(names[n]);
    if (!looking[n]) looking[n] = fetch(`https://api.ftcscout.org/rest/v1/teams/${n}`).then(r => r.ok ? r.json() : null).then(t => {
      if (!t || !t.name) return null;
      const v = { name: t.name, loc: [t.city, t.state || t.stateProv, t.country].filter(Boolean).join(', ') };
      names[n] = v; save('names', names); return v;
    }).catch(() => null).finally(() => { delete looking[n]; });
    return looking[n];
  }
  // the name in a form: one the scout typed always stays; one that FTCScout filled in changes with the team number.
  // d: the draft. d.ftc: what FTCScout last said, and for which team (kept on this device only, never saved in an entry)
  const ftcOf = (team, name) => { const n = names[team]; return { team, name: n && n.name === name ? name : '' }; };
  function fillName(d, v) {
    const f = d.ftc || ftcOf(d.team, d.teamName), auto = !d.teamName || d.teamName === f.name;
    if (v) { if (auto) d.teamName = v.name; d.ftc = { team: d.team, name: v.name }; if ('loc' in d) d.loc = v.loc; }
    else if (f.team !== d.team) { if (auto) d.teamName = ''; d.ftc = null; if ('loc' in d) d.loc = ''; } // FTCScout doesn't know this number: drop the last team's name
  }
  // an entry opened for editing may come from another phone: ask FTCScout if its name was filled in or typed.
  // If the answer comes after the number was changed, the filled-in name still makes way for the new team's
  function learnName(d, keep) {
    const t = d.team, was = d.teamName; if (!was || d.ftc.name) return;
    lookup(t).then(v => {
      if (!v || v.name !== was || d.teamName !== was) return;
      if (d.ftc && d.ftc.team === t) d.ftc.name = was; else d.teamName = d.ftc ? d.ftc.name : '';
      keep();
    });
  }
  // a box is still empty: put it, with its label, in the middle of the screen, clear of the bar at the top
  function need(input, msg) { toast(msg, true); input.focus({ preventScroll: true }); input.closest('label').scrollIntoView({ block: 'center' }); }
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  function teamInput(input, out, onName) {
    let t;
    input.addEventListener('input', () => {
      clearTimeout(t); const n = input.value.trim();
      out.innerHTML = n.length > 1 ? '<span class="spin"></span> Looking up on FTCScout…' : '';
      if (n.length < 2) { onName(null); return; }
      t = setTimeout(async () => {
        const v = await lookup(n);
        if (input.value.trim() !== n) return;
        out.innerHTML = v ? `<b>${esc(v.name)}</b>${v.loc ? ' · ' + esc(v.loc) : ''}` : 'Not found on FTCScout — type the name above.';
        onName(v);
      }, 450);
    });
  }

  /* ---------- question forms ---------- */
  function qHtml(q, a, label) {
    const v = a[q.id];
    const chips = opts => `<div class="chips">${opts.map(o => `<button type="button" data-v="${esc(o)}" class="${v === o ? 'on' : ''} ${q.type === 'yn' ? (o === 'Yes' ? (q.bad ? 'neg' : 'pos') : (q.bad ? 'pos' : 'neg')) : ''}">${esc(o)}</button>`).join('')}</div>`;
    let w = '';
    if (q.type === 'num' || q.type === 'pct') w = `<div class="num${q.big ? ' big' : ''}"><button type="button" data-d="-1" aria-label="less">−</button><input type="number" inputmode="numeric" min="0" ${q.type === 'pct' ? 'max="100"' : ''} value="${esc(v ?? '')}" placeholder="–"><button type="button" data-d="1" aria-label="more">+</button><span>${q.type === 'pct' ? '%' : esc(q.unit || '')}</span></div>`;
    else if (q.type === 'yn') w = chips(['Yes', 'No']);
    else if (q.type === 'pick' || q.type === 'rate') w = chips(q.opts);
    else if (q.type === 'text') w = `<input class="in" value="${esc(v ?? '')}" maxlength="200" placeholder="Answer">`;
    else w = `<textarea class="in" rows="3" maxlength="1500" placeholder="Notes">${esc(v ?? '')}</textarea>`;
    return `<div class="q t-${q.type}" data-q="${q.id}"><label>${esc(label || q.t)}</label>${w}</div>`;
  }
  // groups: question groups; a: answers object (changed in place); quick: show only the Quick list
  function qForm(box, groups, a, onChange, quick) {
    const qs = allQs(groups);
    if (quick) box.innerHTML = `<section class="card qs"><h3><i>Q</i>Quick pit interview <small>${QUICK.length} questions · about 3 minutes</small></h3>${QUICK.map((q, k) => qHtml(q, a, `${k + 1}. ${q.quickT || q.t}`)).join('')}</section>`;
    else box.innerHTML = groups.map(g => `<section class="card qs${g.cls || ''}" id="sec-${g.id}"><h3><i>${g.icon}</i>${esc(g.title)}<small class="cnt"></small></h3>${g.id === 'qnow' ? '<p class="fine hint">None? Press − so it counts as 0. A skipped question is left out, not counted as 0.</p>' : ''}${g.qs.map(q => qHtml(q, a)).join('')}</section>`).join('');
    const vis = () => {
      $$('.q', box).forEach(el => { const q = qs.find(x => x.id === el.dataset.q); el.hidden = !!(q.show && !q.show(a)); });
      $$('section', box).forEach(sec => {
        const els = $$('.q:not([hidden])', sec), done = els.filter(el => a[el.dataset.q] !== undefined && a[el.dataset.q] !== '').length;
        const c = $('.cnt', sec); if (c) c.textContent = `${done}/${els.length}`;
      });
    };
    const set = (id, v) => { if (v === '' || v == null) delete a[id]; else a[id] = v; vis(); onChange(); };
    box.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const qel = b.closest('.q'); if (!qel) return;
      const id = qel.dataset.q;
      if (b.dataset.v !== undefined) {
        const nv = a[id] === b.dataset.v ? '' : b.dataset.v;
        $$('.chips button', qel).forEach(x => x.classList.toggle('on', x.dataset.v === nv));
        set(id, nv);
      } else if (b.dataset.d) {
        const inp = $('input', qel), max = inp.max ? +inp.max : 1e6, stepv = inp.max ? 10 : 1;
        const nv = Math.max(0, Math.min(max, (num(inp.value) ?? 0) + (+b.dataset.d) * stepv));
        inp.value = nv; set(id, nv);
        if (navigator.vibrate) navigator.vibrate(8);
      }
    };
    box.oninput = e => {
      const qel = e.target.closest('.q'); if (!qel) return;
      const v = e.target.type === 'number' ? (e.target.value === '' ? '' : Math.max(0, +e.target.value)) : e.target.value;
      set(qel.dataset.q, v);
    };
    vis();
    return vis;
  }

  /* ================= MATCH ================= */
  let md = load('mdraft', null) || blankMatch(); if (!md.ftc) md.ftc = ftcOf(md.team, md.teamName);
  function blankMatch(keep = {}) { return { id: null, team: '', teamName: '', match: '', mtype: keep.mtype || 'q', alliance: keep.alliance || 'red', a: {} }; }
  const mBox = $('#mForm');
  const saveMDraft = () => save('mdraft', md), keepM = () => { $('#mName').value = md.teamName; saveMDraft(); };
  learnName(md, keepM);
  let mQuick = load('mmode', 'full') === 'quick'; // Quick or All questions, remembered on this device
  $('#mMode').onclick = e => { const b = e.target.closest('button'); if (!b) return; mQuick = b.dataset.v === 'quick'; save('mmode', b.dataset.v); renderMatch(); };
  function renderMatch() {
    $('#mTeam').value = md.team; $('#mName').value = md.teamName; $('#mNum').value = md.match;
    $('#mWho').innerHTML = md.teamName ? `<b>${esc(md.teamName)}</b>` : '';
    $$('#mType button').forEach(b => b.classList.toggle('on', b.dataset.v === md.mtype));
    $$('#mAll button').forEach(b => b.classList.toggle('on', b.dataset.v === md.alliance));
    $('#mEditing').hidden = !md.id;
    $$('#mMode button').forEach(b => b.classList.toggle('on', (b.dataset.v === 'quick') === mQuick)); $('#mJump').style.display = mQuick ? 'none' : '';
    qForm(mBox, mQuick ? MQUICK : MATCH, md.a, () => { saveMDraft(); progress(); });
    progress();
  }
  function progress() {
    const qs = allQs(mQuick ? MQUICK : MATCH).filter(q => !q.show || q.show(md.a));
    const done = qs.filter(q => md.a[q.id] !== undefined).length;
    $('#mProg').style.width = (100 * done / qs.length) + '%';
    $('#mProgT').textContent = `${done} of ${qs.length} answered`;
    const more = mQuick ? Object.keys(md.a).filter(k => md.a[k] !== '' && !qs.some(q => q.id === k)).length : 0;
    $('#mMore').textContent = more ? `${more} more answer${more === 1 ? '' : 's'} on this form. See ${more === 1 ? 'it' : 'them'} under All questions.` : '';
  }
  $('#mNum').oninput = e => { md.match = e.target.value.trim(); saveMDraft(); };
  $('#mName').oninput = e => { md.teamName = e.target.value.trim(); saveMDraft(); };
  $('#mTeam').addEventListener('input', e => { md.team = e.target.value.trim(); saveMDraft(); });
  teamInput($('#mTeam'), $('#mWho'), v => { fillName(md, v); $('#mName').value = md.teamName; saveMDraft(); });
  $('#mType').onclick = e => { const b = e.target.closest('button'); if (!b) return; md.mtype = b.dataset.v; saveMDraft(); renderMatchTop(); };
  $('#mAll').onclick = e => { const b = e.target.closest('button'); if (!b) return; md.alliance = b.dataset.v; saveMDraft(); renderMatchTop(); };
  function renderMatchTop() {
    $$('#mType button').forEach(b => b.classList.toggle('on', b.dataset.v === md.mtype));
    $$('#mAll button').forEach(b => b.classList.toggle('on', b.dataset.v === md.alliance));
  }
  $('#mJump').onclick = e => { const b = e.target.closest('button'); if (b) $('#sec-' + b.dataset.s).scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  $('#mClear').onclick = () => { if (!confirm('Clear this form? Answers that are not saved will be lost.')) return; md = blankMatch(md); saveMDraft(); offClear(); renderMatch(); };
  $('#mSave').onclick = () => {
    if (!/^\d{1,6}$/.test(md.team)) { need($('#mTeam'), 'Enter the team number'); return; }
    if (!/^\d{1,4}$/.test(md.match)) { need($('#mNum'), 'Enter the match number'); return; }
    const old = md.id && recs[md.id];
    if (old && !old.del && !canEdit(old)) { toast('This form is editing another scout\'s entry. Press Clear to start your own.', true); return; }
    const rec = { id: md.id || newId('m'), kind: 'm', team: md.team, teamName: md.teamName || (names[md.team] || {}).name || '', match: +md.match, mtype: md.mtype, alliance: md.alliance, scout: old ? old.scout : me.name, by: old ? old.by || '' : me.team, region: old ? old.region || me.region : me.region, dev: old ? old.dev || devId : devId, a: { ...md.a }, at: old ? old.at : Date.now() };
    const sent = commit(rec);
    toast(`Saved · ${rec.team} in ${rec.mtype === 'p' ? 'P' : 'Q'}${rec.match}` + (sent ? ` · sent to ${sent} relay${sent > 1 ? 's' : ''}` : ' · will sync when online'));
    md = blankMatch(md); saveMDraft(); offClear(); renderMatch(); scrollTo({ top: 0, behavior: 'smooth' });
  };
  /* official score of this match, from FTCScout; only filled in when the scout taps it */
  let offAsk = 0;
  const offClear = t => { offAsk++; $('#mOffOut').innerHTML = ''; $('#mOffMsg').textContent = t || ''; };
  ['#mNum', '#mTeam'].forEach(k => $(k).addEventListener('input', () => offClear())); $('#mType').addEventListener('click', () => offClear());
  let offL = [];
  $('#mOffGo').onclick = async () => {
    if (!/^\d{1,6}$/.test(md.team) || !/^\d{1,4}$/.test(md.match)) return offClear('Enter the match number and team number first.');
    offClear('Looking on FTCScout…'); const id = offAsk, no = +md.match, q = md.mtype !== 'p', tag = (q ? 'Q' : 'P') + no;
    try {
      const t = await official(md.team, true); if (id !== offAsk) return;
      if (!t) return offClear(`FTCScout has no team ${md.team}.`);
      const all = t.matches.filter(m => m.quals === q && m.no === no); offL = t.events.flatMap(e => all.filter(m => m.event === e.code && m.us).map(m => ({ m, name: e.name || e.code })));
      if (!offL.length) return offClear(all.length ? `The ${tag} score is not out yet. Try again in a few minutes.` : `FTCScout has no ${tag} for ${md.team} yet.`);
      $('#mOffMsg').textContent = offL.length > 1 ? 'Pick the right event:' : '';
      $('#mOffOut').innerHTML = offL.map(({ m, name }, i) => `<div class="ans"><span>${esc(name)} · ${esc(label(m))}<br><b>${m.result === 'Win' ? 'Won' : m.result === 'Loss' ? 'Lost' : 'Tie'} ${m.us.totalPoints} – ${m.them.totalPoints}</b> · ${m.side} · penalties: ${esc(fouls(m.us))}</span><button type="button" class="ghost sm" data-i="${i}">Fill in</button></div>`).join('');
    } catch (e) { if (id === offAsk) offClear('Could not reach FTCScout. Try again.'); }
  };
  $('#mOffOut').onclick = e => { const b = e.target.closest('button'), x = b && offL[b.dataset.i]; if (!x) return; md.alliance = x.m.side; md.a.xAlliance = x.m.us.totalPoints; md.a.xResult = x.m.result; saveMDraft(); renderMatch(); toast('Alliance, final score and result filled in'); };
  function editMatch(id) {
    const r = recs[id]; if (!r) return;
    if (!canEdit(r)) { toast('Only the scout who saved this (or the scouting lead) can change it', true); return; }
    md = { id: r.id, team: r.team, teamName: r.teamName, ftc: ftcOf(r.team, r.teamName), match: String(r.match), mtype: r.mtype, alliance: r.alliance, a: { ...r.a } }; learnName(md, keepM);
    saveMDraft(); closeSheet(); go('match'); offClear(); renderMatch();
    toast(`Editing ${r.team} · ${r.mtype === 'p' ? 'P' : 'Q'}${r.match}`);
  }
  renderMatch();

  /* ================= PIT ================= */
  let pd = load('pdraft', null) || blankPit(); if (!pd.ftc) pd.ftc = ftcOf(pd.team, pd.teamName);
  function blankPit() { return { team: '', teamName: '', loc: '', a: {}, photo: '', autos: [], quick: true }; }
  const savePDraft = () => save('pdraft', pd), keepP = () => { $('#pName').value = pd.teamName; savePDraft(); };
  learnName(pd, keepP);
  let pitView = null, selAuto = 0;
  function renderPit() {
    $('#pTeam').value = pd.team; $('#pName').value = pd.teamName;
    $('#pWho').innerHTML = pd.teamName ? `<b>${esc(pd.teamName)}</b>${pd.loc ? ' · ' + esc(pd.loc) : ''}` : '';
    $$('#pMode button').forEach(b => b.classList.toggle('on', (b.dataset.v === 'quick') === !!pd.quick));
    const ex = pd.team && recs['p-' + pd.team];
    $('#pSaved').innerHTML = ex && !ex.del ? `Saved pit data for ${esc(pd.team)} by ${esc(ex.scout || 'a scout')}, ${esc(when(ex.upd))}. Saving again replaces it.` : '';
    $('#pSaved').hidden = !(ex && !ex.del);
    renderPhoto();
    qForm($('#pForm'), PIT, pd.a, savePDraft, pd.quick);
    renderAutos();
  }
  function renderPhoto() {
    $('#pPhoto').innerHTML = pd.photo ? `<img src="${pd.photo}" alt="Robot photo"><button type="button" class="ghost sm" id="pPhotoX">Remove photo</button>` : '';
    const x = $('#pPhotoX'); if (x) x.onclick = () => { pd.photo = ''; savePDraft(); renderPhoto(); };
  }
  function loadPitFor(team) {
    if (!canTeam(team)) { notYours(team); return false; }
    const ex = recs['p-' + team];
    if (ex && !ex.del) { pd = { team, teamName: ex.teamName, ftc: ftcOf(team, ex.teamName), loc: ex.loc || '', a: { ...ex.a }, photo: ex.photo || '', autos: JSON.parse(JSON.stringify(ex.autos || [])), quick: pd.quick }; learnName(pd, keepP); selAuto = 0; savePDraft(); renderPit(); toast(`Loaded saved pit data for ${team}`); return true; }
    return false;
  }
  $('#pTeam').addEventListener('input', e => {
    const t = e.target.value.trim(); pd.team = t; savePDraft();
    if (/^\d{2,6}$/.test(t) && recs['p-' + t] && !recs['p-' + t].del && canTeam(t)) loadPitFor(t); else { $('#pSaved').hidden = true; }
  });
  teamInput($('#pTeam'), $('#pWho'), v => { fillName(pd, v); $('#pName').value = pd.teamName; savePDraft(); });
  $('#pName').oninput = e => { pd.teamName = e.target.value.trim(); savePDraft(); };
  $('#pMode').onclick = e => { const b = e.target.closest('button'); if (!b) return; pd.quick = b.dataset.v === 'quick'; savePDraft(); renderPit(); };
  $('#pPhotoIn').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { pd.photo = await shrink(f); savePDraft(); renderPhoto(); } catch (err) { toast('Could not read that photo', true); }
  };
  function shrink(file) {
    return new Promise((res, rej) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        let out = '';
        for (const [max, q] of [[720, 0.62], [560, 0.55], [420, 0.5]]) {
          const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          out = c.toDataURL('image/jpeg', q);
          if (out.length < 110000) break;
        }
        URL.revokeObjectURL(url); res(out);
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(); };
      img.src = url;
    });
  }
  $('#pClear').onclick = () => { if (!confirm('Clear this pit form? Unsaved answers will be lost.')) return; pd = { ...blankPit(), quick: pd.quick }; selAuto = 0; savePDraft(); renderPit(); };
  $('#pSave').onclick = () => {
    if (!/^\d{1,6}$/.test(pd.team)) { need($('#pTeam'), 'Enter the team number'); return; }
    if (!canTeam(pd.team)) { notYours(pd.team); return; }
    const oldP = recs['p-' + pd.team], rec = { id: 'p-' + pd.team, kind: 'p', team: pd.team, teamName: pd.teamName, loc: pd.loc, scout: me.name, by: me.team, region: (oldP && !oldP.del && oldP.region) || me.region, dev: devId, a: { ...pd.a }, photo: pd.photo, autos: pd.autos };
    if (JSON.stringify(rec).length > 400000) { toast('Too big to sync: remove the photo or shorten the code', true); return; }
    const sent = commit(rec);
    toast(`Pit data saved for ${rec.team}` + (sent ? ` · sent to ${sent} relay${sent > 1 ? 's' : ''}` : ' · will sync when online'));
    pd = { ...blankPit(), quick: pd.quick }; selAuto = 0; savePDraft(); renderPit(); scrollTo({ top: 0, behavior: 'smooth' });
  };

  /* Run any auto code in the 3D simulator: it opens BIOBUZZ "Run my code" with this code.
     The simulator keeps one code box per season on this device, so it asks before replacing it. */
  function runInSim(code, rrRot, alliance) {
    code = String(code || '').trim();
    if (!code) { toast('Paste the auto code first', true); return; }
    const K = 'gforce-sim:pathcode:biobuzz';
    let old = ''; try { old = JSON.parse(localStorage.getItem(K) || '""') || ''; } catch { }
    if (old.trim() && old.trim() !== code && !confirm('This replaces the code in the simulator\'s Run my code box on this device. Go on?')) return;
    try { localStorage.setItem(K, JSON.stringify(code)); localStorage.setItem('gforce-sim:rrrot:biobuzz', JSON.stringify(rrRot || 0)); }
    catch { toast('Could not hand the code to the simulator (storage is full or blocked)', true); return; }
    const url = `../simulator/seasons/biobuzz.html?mode=code&run=1&alliance=${alliance === 'blue' ? 'blue' : 'red'}`;
    // the simulator opens right here, on top of the scout, and drives the code straight away
    $('#simFrame').src = url; $('#simNew').href = url; $('#simBox').hidden = false; document.body.classList.add('noscroll');
  }
  function closeSim() { $('#simBox').hidden = true; $('#simFrame').src = 'about:blank'; document.body.classList.remove('noscroll'); }
  $('#simClose').onclick = closeSim;
  $('#simNew').onclick = () => closeSim();
  addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#simBox').hidden) closeSim(); });

  /* ---------- auto map ---------- */
  pitView = fieldView($('#pField'), { editable: true });
  pitView.onChange = () => { savePDraft(); autoInfo(); };
  pitView.onTime = (t, d) => { $('#aTime').textContent = t == null ? timeText() : `${t.toFixed(1)} / ${d.toFixed(1)} s · ${pitView.doing(t)}`; $('#aPlay').textContent = t == null ? '▶ Run auto' : '■ Stop'; };
  const timeText = () => { const d = pitView.duration(); return d ? `about ${d.toFixed(1)} s at ${pitView.speed} in/s` : ''; };
  function cur() { return pd.autos[selAuto]; }
  function renderAutos() {
    if (selAuto >= pd.autos.length) selAuto = Math.max(0, pd.autos.length - 1);
    $('#aList').innerHTML = pd.autos.map((x, i) => `<button type="button" data-i="${i}" class="${i === selAuto ? 'on' : ''}">${esc(x.name || 'Auto ' + (i + 1))}<small>${x.kind === 'code' ? 'code' : 'drawn'}</small></button>`).join('');
    const a = cur();
    $('#aEdit').hidden = !a;
    $('#aEmpty').hidden = !!a;
    if (!a) { pitView.set(null); return; }
    $('#aName').value = a.name || '';
    $$('#aAll button').forEach(b => b.classList.toggle('on', b.dataset.v === a.alliance));
    $('#aDraw').hidden = a.kind !== 'draw';
    $('#aCode').hidden = a.kind !== 'code';
    if (a.kind === 'code') { $('#aSrc').value = a.code || ''; $('#aRot').value = String(a.rrRot || 0); }
    $('#aNotes').value = a.notes || '';
    pitView.set(a); autoInfo();
  }
  function autoInfo() {
    const a = cur(); if (!a) return;
    $('#aTime').textContent = timeText();
    $('#aWarn').innerHTML = pitView.notes().map(n => `<span class="cmp warn">${esc(n)}</span>`).join('');
    if (a.kind === 'draw') $('#aMsg').textContent = (a.pts || []).length ? plural(a.pts.length, 'point', 'points') : 'Tap the field to place the start point, then each place the robot drives to.';
    else {
      const p = pitView.parsed();
      if (!a.code) $('#aMsg').textContent = 'Paste Pedro Pathing or Road Runner code, then press Read code.';
      else if (!p) $('#aMsg').textContent = 'Could not read this code.';
      else {
        const r = p.r;
        $('#aMsg').innerHTML = r.errors.length && !p.chains.length ? esc(r.errors[0]) : `${p.chains.length} path${p.chains.length === 1 ? '' : 's'} read (${r.kind === 'rr' ? 'Road Runner' : 'Pedro Pathing'})${r.skipped.length ? ` · skipped: ${esc(r.skipped.slice(0, 6).join(', '))}${r.skipped.length > 6 ? '…' : ''}` : ''}`;
        $('#aRotRow').hidden = r.kind === 'pedro';
      }
    }
  }
  $('#aList').onclick = e => { const b = e.target.closest('button'); if (!b) return; selAuto = +b.dataset.i; renderAutos(); };
  const addAuto = kind => {
    const alliance = (cur() || {}).alliance || 'red';
    pd.autos.push({ id: newId('a'), name: `${kind === 'code' ? 'Code' : 'Auto'} ${pd.autos.length + 1}`, kind, alliance, pts: [], code: '', rrRot: 0, notes: '' });
    selAuto = pd.autos.length - 1; savePDraft(); renderAutos();
  };
  $('#aNewDraw').onclick = () => addAuto('draw');
  $('#aNewCode').onclick = () => addAuto('code');
  $('#aName').oninput = e => { cur().name = e.target.value; savePDraft(); $$('#aList button')[selAuto].firstChild.textContent = e.target.value || 'Auto ' + (selAuto + 1); };
  $('#aNotes').oninput = e => { cur().notes = e.target.value; savePDraft(); };
  $('#aAll').onclick = e => { const b = e.target.closest('button'); if (!b) return; cur().alliance = b.dataset.v; savePDraft(); renderAutos(); };
  $('#aUndo').onclick = () => { const a = cur(); if (a.pts && a.pts.length) { a.pts.pop(); savePDraft(); pitView.refresh(); autoInfo(); } };
  $('#aWipe').onclick = () => { const a = cur(); if (a.pts && a.pts.length && confirm('Remove all points of this auto?')) { a.pts = []; savePDraft(); pitView.refresh(); autoInfo(); } };
  $('#aRead').onclick = () => { const a = cur(); a.code = $('#aSrc').value; a.rrRot = +$('#aRot').value; savePDraft(); pitView.refresh(); autoInfo(); };
  $('#aRot').onchange = () => $('#aRead').click();
  $('#aSim').onclick = () => runInSim($('#aSrc').value, +$('#aRot').value, cur().alliance);
  $('#aFile').onchange = async e => {
    const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return;
    const txt = (await Promise.all(fs.map(f => f.text()))).join('\n\n');
    $('#aSrc').value = ($('#aSrc').value ? $('#aSrc').value + '\n\n' : '') + txt; $('#aRead').click();
  };
  $('#aDel').onclick = () => { if (!confirm(`Delete "${cur().name}"?`)) return; pd.autos.splice(selAuto, 1); selAuto = Math.max(0, selAuto - 1); savePDraft(); renderAutos(); };
  $('#aPlay').onclick = () => { if (pitView.playing()) pitView.stop(); else if (!pitView.play()) toast('Add at least two points (or read some code) first', true); };
  $('#aSpeed').oninput = e => { pitView.speed = +e.target.value; $('#aSpeedT').textContent = e.target.value + ' in/s'; pitView.refresh(); autoInfo(); };
  renderPit();

  /* ================= OFFICIAL RESULTS (FTCScout) ================= */
  const results = ftcTab({ form: $('#oForm'), input: $('#oTeam'), quick: $('#eQuick'), team: $('#oOut'), event: $('#eOut'), esc, fmt });

  /* ================= TEAM NUMBERS ================= */
  function stats(reg = 'All', strict) {
    const T = {}, inR = r => reg === 'All' || (!strict && !r.region) || r.region === reg;
    const get = (team, name) => T[team] || (T[team] = { team, name: name || (names[team] || {}).name || '', m: [] });
    for (const r of live('m').filter(inR)) { const t = get(r.team, r.teamName); t.m.push(r); if (r.teamName) t.name = r.teamName; }
    for (const p of live('p').filter(inR)) { const t = get(p.team, p.teamName); t.pit = p; if (!t.name) t.name = p.teamName; }
    const avg = (m, f) => { const v = m.map(f).filter(x => x != null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
    const pct = (m, k, yes = 'Yes') => { const v = m.map(r => r.a[k]).filter(x => x !== undefined); return v.length ? 100 * v.filter(x => x === yes).length / v.length : null; };
    return Object.values(T).map(t => {
      const m = t.m;
      const total = r => num(r.a.xContrib) ?? ((num(r.a.aPts) ?? num(r.a.tPts) ?? num(r.a.ePts)) == null ? null : (num(r.a.aPts) || 0) + (num(r.a.tPts) || 0) + (num(r.a.ePts) || 0));
      return {
        ...t, name: tInfo(t.team).name || t.name, n: m.length,
        auto: avg(m, r => num(r.a.aPts)), tele: avg(m, r => num(r.a.tPts)), end: avg(m, r => num(r.a.ePts)), total: avg(m, total),
        best: m.length ? Math.max(...m.map(total).filter(x => x != null), -1) : null,
        cycles: avg(m, r => num(r.a.tCycles)),
        fouls: avg(m, r => r.a.fAny === 'No' ? 0 : (num(r.a.fMinor) == null && num(r.a.fMajor) == null ? null : (num(r.a.fMinor) || 0) + (num(r.a.fMajor) || 0))),
        autoOk: pct(m, 'aRoutine'), endOk: pct(m, 'eDone'), partner: pct(m, 'xPartner'), ...steady(m, total),
        wins: m.filter(r => r.a.xResult === 'Win').length,
      };
    });
  }
  /* ---------- pit checklist and score prediction ---------- */
  const checks = createChecklist($('#v-check'), { teams: SISTERS.filter(t => t.n === myTeam), sis: sisName, me, get: t => recs['c-' + t], store: saveList, may: t => SIS.has(t) && canTeam(t), esc });
  const predict = createPredict($('#v-guess'), { stat: t => statOf(t), name: lookup, me, esc, fmt, load, save });
  /* ---------- team sheet ---------- */
  let sheetView = null;
  function closeSheet() { $('#sheet').hidden = true; document.body.classList.remove('noscroll'); if (sheetView) sheetView.stop(); }
  $('#sheet').onclick = e => { if (e.target.id === 'sheet' || e.target.closest('[data-x="close"]')) closeSheet(); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });
  function answersHtml(groups, a) {
    return groups.map(g => {
      const rows = g.qs.filter(q => a[q.id] !== undefined && a[q.id] !== '').map(q => `<div class="ans"><span>${esc(q.t)}</span><b>${esc(a[q.id])}${q.type === 'pct' ? '%' : q.unit ? ' ' + esc(q.unit) : ''}</b></div>`).join('');
      return rows ? `<h4>${esc(g.title)}</h4>${rows}` : '';
    }).join('') || '<p class="mut">No answers.</p>';
  }
  function openTeam(team) {
    const t = stats().find(x => x.team === team); if (!t) return;
    const reg = r => (r.by ? ` · ${esc(r.by)} ${esc(sisName(r.by))}` : '') + (r.region ? ` · ${esc(r.region)}` : '');
    const n = names[team] || {}, p = t.pit;
    const ms = t.m.slice().sort((a, b) => REGIONS.indexOf(a.region) - REGIONS.indexOf(b.region) || (a.mtype === b.mtype ? a.match - b.match : a.mtype === 'q' ? -1 : 1));
    const evs = REGIONS.map(r => [r, stats(r, true).find(x => x.team === team)]).filter(([, x]) => x && x.n);
    const byEvent = evs.length ? `<h3 class="d">By event</h3><div class="tablewrap"><table class="cmpt"><thead><tr><th>Event</th><th>Matches</th><th>Avg</th><th>Auto</th><th>Tele</th><th>End</th><th>Tips</th></tr></thead><tbody>${[...evs, ...(evs.length > 1 ? [['Combined', t]] : [])].map(([r, x]) => `<tr><td><b>${esc(r)}</b></td><td>${x.n}</td><td>${fmt(x.total)}</td><td>${fmt(x.auto)}</td><td>${fmt(x.tele)}</td><td>${fmt(x.end)}</td><td>${fmt(x.tips)}</td></tr>`).join('')}</tbody></table></div>` : '';
    $('#sheetBody').innerHTML = `
      <div class="sh-head">${p && p.photo ? `<img src="${p.photo}" alt="Robot photo of ${esc(team)}">` : `<div class="nophoto">${logoHtml(team, t.name)}</div>`}
        <div><div class="d big">${esc(team)}</div><div class="nm">${esc(t.name || '—')}</div><div class="mut">${esc((p && p.loc) || n.loc || '')}</div>
        <button class="ghost sm" data-act="off">Official results</button> <a class="link" href="https://ftcscout.org/teams/${esc(team)}" target="_blank" rel="noopener">FTCScout page ↗</a></div>
        <button class="x" data-x="close" aria-label="Close">×</button></div>
      <div class="tiles">${[[fmt(t.total), 'Avg contribution'], [fmt(t.auto), 'Avg AUTO'], [fmt(t.tele), 'Avg TeleOp'], [fmt(t.end), 'Avg Endgame'], [fmt(t.tips), 'HIVE TIPS / match'], [fmt(t.tipsA), 'AUTO tips'], [fmt(t.tipsT), 'TeleOp tips'], [fmt(t.cycles), 'Avg cycles'], [fmt(t.fouls), 'Fouls / match'], [pc(t.autoOk), 'Auto success'], [pc(t.cons), 'Consistency'], [pc(t.rel), 'Reliability'], [t.best == null || t.best < 0 ? '–' : fmt(t.best), 'Best match'], [t.n, t.n === 1 ? 'Match' : 'Matches'], [t.partner == null ? '–' : Math.round(t.partner) + '%', 'Want as partner']].map(([v, l]) => `<div class="tile"><b>${v}</b><span>${l}</span></div>`).join('')}</div>
      ${scoreLine(t, Math.max(280, Math.min(720, innerWidth - 40)))}
      ${byEvent}
      ${p && (p.autos || []).length ? `<h3 class="d">Autos</h3><div class="chips wrap" id="shAutos">${p.autos.map((a, i) => `<button type="button" data-i="${i}" class="${i ? '' : 'on'}">${esc(a.name)}</button>`).join('')}</div>
        <div class="fieldwrap"><canvas id="shField"></canvas></div><div class="row"><button class="pri" id="shPlay">▶ Run auto</button><span class="mut" id="shTime"></span></div><p class="mut" id="shNote"></p>` : ''}
      <h3 class="d">Pit interview</h3>
      ${p ? `<p class="mut">By ${esc(p.scout || '?')}${reg(p)} · ${esc(when(p.upd))}</p>${answersHtml(PIT, p.a)}<div class="row">${canTeam(team) ? '<button class="ghost" data-act="pedit">Edit pit data</button>' : ''}${canEdit(p) ? '<button class="ghost bad" data-act="pdel">Delete pit data</button>' : ''}</div>` : '<p class="mut">Not pit scouted yet.</p>'}
      <h3 class="d">Matches</h3>
      ${ms.length ? ms.map(r => `<details class="mrow"><summary><b>${r.mtype === 'p' ? 'P' : 'Q'}${r.match}</b><i class="al ${r.alliance}">${esc(r.alliance)}</i><span>${fmt(num(r.a.xContrib))} pts${tipText(r.a) ? ' · ' + tipText(r.a) : ''} · ${esc(r.a.xResult || '')}</span><small>${esc(r.scout || '')}${reg(r)}</small></summary>${answersHtml(MATCH, r.a)}${canEdit(r) ? `<div class="row"><button class="ghost" data-act="medit" data-id="${r.id}">Edit</button><button class="ghost bad" data-act="mdel" data-id="${r.id}">Delete</button></div>` : ''}</details>`).join('') : '<p class="mut">No matches scouted yet.</p>'}`;
    $('#sheet').hidden = false; document.body.classList.add('noscroll');
    $('#sheetBody').scrollTop = 0;
    if (p && (p.autos || []).length) {
      sheetView = fieldView($('#shField'));
      const show = i => { const a = p.autos[i]; sheetView.set(a); $('#shTime').textContent = sheetView.duration() ? `about ${sheetView.duration().toFixed(1)} s` : ''; $('#shNote').textContent = a.notes || ''; };
      sheetView.onTime = (x, d) => { $('#shPlay').textContent = x == null ? '▶ Run auto' : '■ Stop'; $('#shTime').textContent = x == null ? '' : `${x.toFixed(1)} / ${d.toFixed(1)} s`; };
      $('#shAutos').onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('#shAutos button').forEach(x => x.classList.toggle('on', x === b)); show(+b.dataset.i); };
      $('#shPlay').onclick = () => sheetView.playing() ? sheetView.stop() : sheetView.play();
      show(0);
    }
    $('#sheetBody').onclick = e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const act = b.dataset.act;
      if (act === 'medit') editMatch(b.dataset.id);
      if (act === 'off') { closeSheet(); go('official'); results.show(team); }
      if (act === 'mdel' && confirm('Delete this match entry on every synced device?')) { commit({ id: b.dataset.id, kind: 'm', del: 1 }); toast('Match entry deleted'); if (stats().find(x => x.team === team)) openTeam(team); else closeSheet(); }
      if (act === 'pedit') { closeSheet(); go('pit'); loadPitFor(team); }
      if (act === 'pdel' && confirm('Delete this pit interview (and its autos and photo) on every synced device?')) { commit({ id: 'p-' + team, kind: 'p', del: 1 }); toast('Pit data deleted'); if (stats().find(x => x.team === team)) openTeam(team); else closeSheet(); }
    };
  }

  /* ================= US (show other teams our autos and stats) ================= */
  const usView = fieldView($('#uField'));
  const cmpView = fieldView($('#cField'));
  let uSel = 0, ftcStats, usT = myTeam; // only the team you signed in with
  const pitOf = t => { const p = recs['p-' + t]; return p && !p.del ? p : null; };
  const statOf = t => stats().find(x => x.team === t) || null;
  const unitOf = (q, v) => v == null || v === '' ? '–' : `${v}${q && q.type === 'pct' ? '%' : q && q.unit === 's' ? ' s' : ''}`;
  const PQ = Object.fromEntries(allQs(PIT).map(q => [q.id, q]));
  const SLOTS = [{ k: 'aud-red', name: 'Audience · Red', al: 'red' }, { k: 'aud-blue', name: 'Audience · Blue', al: 'blue' }, { k: 'back-red', name: 'Back · Red', al: 'red' }, { k: 'back-blue', name: 'Back · Blue', al: 'blue' }];
  let uItems = [];
  $('#uRot').innerHTML = $('#aRot').innerHTML;
  const UROWS = [
    ['pa1', 'Max AUTO'], ['pa2', 'Avg AUTO'], ['pt1', 'Max TeleOp'], ['pt2', 'Avg TeleOp'], ['pt5', 'Cycles / match'], ['pt4', 'Cycle time'],
    ['ptHeld', 'Elements held'], ['peRate', 'Endgame success'], ['ps7', 'Best match'],
  ];
  const UFACTS = [['paSide', 'Better AUTO side'], ['ptSide', 'Better side to play'], ['ps1', 'Preferred start'], ['ptNectar', 'Scores NECTAR'], ['ptFlower', 'Scores in a FLOWER'], ['pt9', 'Most reliable strategy'], ['pe1', 'Endgame strategy'], ['ps4', 'Offense / defense'], ['ps2', 'Partner that suits us'], ['ps5', 'Backup plan']];

  function renderUs() {
    if ($('#v-us').hidden) return;
    const p = pitOf(usT), st = statOf(usT), n = names[usT] || {};
    const mine = canTeam(usT);
    $('#uKick').textContent = 'Team ' + usT;
    const uname = tInfo(usT).name || (p && p.teamName) || sisName(usT) || n.name || usT;
    $('#uName').textContent = uname;
    $('#uLoc').textContent = tInfo(usT).loc || (p && p.loc) || n.loc || '';
    $('#uPhoto').innerHTML = logoHtml(usT, uname) + (p && p.photo ? `<img src="${p.photo}" alt="${esc(uname)} robot">` : '');
    $('#uNone').hidden = !!p || !mine;
    $('#uEdit').hidden = !mine;
    renderTeamEdit();
    const a = p ? p.a : {};
    const tiles = UROWS.filter(([k]) => a[k] !== undefined).map(([k, l]) => [unitOf(PQ[k], a[k]), l]);
    if (st && st.n) tiles.push([fmt(st.total), `Scouted avg (${st.n} match${st.n > 1 ? 'es' : ''})`]);
    if (st && st.tips != null) tiles.push([fmt(st.tips), 'Scouted HIVE TIPS / match']);
    if (ftcStats && ftcStats.tot) tiles.push([fmt(ftcStats.tot.value), `FTCScout OPR · rank ${ftcStats.tot.rank}`]);
    $('#uStats').innerHTML = tiles.map(([v, l]) => `<div class="tile"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('') || '';
    $('#uFacts').innerHTML = UFACTS.filter(([k]) => a[k]).map(([k, l]) => `<div class="ans"><span>${esc(l)}</span><b>${esc(a[k])}</b></div>`).join('') || `<p class="mut">No pit interview saved for ${esc(usT)} yet. Its strategy shows here once it is answered.</p>`;
    const autos = (p && p.autos) || [];
    uItems = SLOTS.map(sl => ({ slot: sl, auto: autos.find(x => x.slot === sl.k) || null })).concat(autos.filter(x => !x.slot).map(x => ({ auto: x })));
    if (uSel >= uItems.length) uSel = 0;
    $('#uAutos').innerHTML = uItems.map((it, i) => `<button type="button" data-i="${i}" class="${i === uSel ? 'on' : ''}${it.auto ? '' : ' miss'}">${esc(it.slot ? it.slot.name : it.auto.name)}${it.slot ? `<small>${it.auto ? 'code added' : mine ? 'add code' : 'no code'}</small>` : ''}</button>`).join('');
    const it = uItems[uSel];
    usView.set(it.auto);
    $('#uNote').textContent = it.auto ? (it.auto.notes || '') : it.slot ? `No ${it.slot.name} auto yet.${mine ? ' Paste its code below.' : ''}` : '';
    $('#uSlot').hidden = !it.slot || !mine;
    if (it.slot && mine && document.activeElement !== $('#uSrc')) { $('#uSlotName').textContent = it.slot.name; $('#uSrc').value = cdraft[ckey()] ?? (it.auto ? it.auto.code || '' : ''); $('#uRot').value = String((it.auto && it.auto.rrRot) || 0); $('#uSlotDel').hidden = !it.auto; $('#uMsg').textContent = ''; }
    $('#uWarn').innerHTML = usView.notes().map(n => `<span class="cmp warn">${esc(n)}</span>`).join('');
    $('#uTime').textContent = usView.duration() ? `about ${usView.duration().toFixed(1)} s` : '';
    renderCompat();
  }
  $('#uAutos').onclick = e => { const b = e.target.closest('button'); if (!b) return; uSel = +b.dataset.i; renderUs(); };
  /* half-pasted code is kept on the device, per team and auto */
  const cdraft = load('cdraft', {});
  const ckey = () => usT + '|' + ((uItems[uSel] || {}).slot || {}).k;
  $('#uSrc').oninput = () => { cdraft[ckey()] = $('#uSrc').value; save('cdraft', cdraft); };
  function saveSlot(remove) {
    const it = uItems[uSel]; if (!it || !it.slot) return;
    if (!canTeam(usT)) { notYours(usT); return; }
    const code = $('#uSrc').value.trim(), rrRot = +$('#uRot').value;
    if (!remove) {
      if (!code) { toast('Paste the auto code first', true); return; }
      const t = timelineOf({ kind: 'code', code, rrRot });
      if (!t.parsed || !t.parsed.chains.length) { $('#uMsg').textContent = 'Could not read a path in this code. Check it is Pedro Pathing or Road Runner code.'; return; }
    } else if (!confirm(`Remove the ${it.slot.name} auto for ${usT}?`)) return;
    const p = pitOf(usT);
    const rec = p ? JSON.parse(JSON.stringify(p)) : { id: 'p-' + usT, kind: 'p', team: usT, teamName: sisName(usT), loc: '', scout: me.name, by: me.team, region: me.region, dev: devId, a: {}, photo: '', autos: [] };
    rec.autos = (rec.autos || []).filter(x => x.slot !== it.slot.k);
    if (!remove) rec.autos.push({ ...(it.auto || { id: newId('a'), notes: '' }), slot: it.slot.k, name: it.slot.name, kind: 'code', alliance: it.slot.al, code, rrRot, pts: [] });
    if (JSON.stringify(rec).length > 400000) { toast('Too big to sync: shorten the code', true); return; }
    const sent = commit(rec);
    toast(`${it.slot.name} auto ${remove ? 'removed' : 'saved'} for ${usT}` + (sent ? ` · sent to ${sent} relay${sent > 1 ? 's' : ''}` : ' · will sync when online'));
    delete cdraft[ckey()]; save('cdraft', cdraft);
    $('#uSrc').blur(); renderUs();
  }
  $('#uSlotSave').onclick = () => saveSlot(false);
  $('#uSim').onclick = () => {
    const it = uItems[uSel] || {}, typed = !$('#uSlot').hidden && $('#uSrc').value.trim();
    const code = typed || (it.auto && it.auto.kind === 'code' ? it.auto.code : '');
    if (!code) { toast(it.auto ? 'This auto was drawn, not pasted as code' : 'Paste the auto code first', true); return; }
    runInSim(code, typed ? +$('#uRot').value : it.auto.rrRot || 0, (it.slot && it.slot.al) || (it.auto && it.auto.alliance) || 'red');
  };
  $('#uSlotDel').onclick = () => saveSlot(true);
  $('#uFile').onchange = async e => { const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return; $('#uSrc').value = (await Promise.all(fs.map(f => f.text()))).join('\n\n'); $('#uSrc').oninput(); };

  /* ---------- team info (devs only) ---------- */
  let te = null; // what the dev is editing: { t, upd, dirty, logo }
  function renderTeamEdit() {
    $('#uDev').hidden = !me.admin; if (!me.admin) return;
    const i = tInfo(usT);
    if (te && te.t === usT && (te.dirty || te.upd === (i.upd || 0))) return;
    te = { t: usT, upd: i.upd || 0, dirty: false, logo: i.logo || '' };
    $('#tdWho').textContent = usT;
    $('#tdName').value = $('#uName').textContent; $('#tdLoc').value = $('#uLoc').textContent;
    paintLogo();
  }
  function paintLogo() { $('#tdPrev').innerHTML = te.logo ? `<img src="${te.logo}" alt="Logo preview">` : LOGOS[usT] ? `<img src="${LOGOS[usT]}" alt="Current logo">` : '<span class="mut">No logo yet</span>'; $('#tdLogoX').hidden = !te.logo; }
  ['#tdName', '#tdLoc'].forEach(k => $(k).oninput = () => { te.dirty = true; });
  $('#tdLogo').onchange = async e => {
    const f = e.target.files[0], mineNow = te; e.target.value = ''; if (!f) return;
    try {
      const url = URL.createObjectURL(f), img = new Image(); img.src = url; await img.decode();
      let out = '';
      for (const max of [320, 240, 160, 110]) { // PNG keeps a see-through background
        const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); out = c.toDataURL('image/png');
        if (out.length < 110000) break;
      }
      URL.revokeObjectURL(url);
      if (te !== mineNow) return;
      te.logo = out; te.dirty = true; paintLogo();
    } catch (err) { toast('Could not read that picture', true); }
  };
  $('#tdLogoX').onclick = () => { te.logo = ''; te.dirty = true; paintLogo(); };
  $('#tdSave').onclick = () => {
    if (!me.admin) return;
    const name = $('#tdName').value.trim().slice(0, 60);
    if (!name) { toast('Type the team name', true); return; }
    const sent = commit({ id: 't-' + usT, kind: 't', team: usT, name, loc: $('#tdLoc').value.trim().slice(0, 80), logo: te.logo, scout: me.name, dev: devId });
    if (!isBlocked()) toast(`Team info saved for ${usT}` + (sent ? ` · sent to ${sent} relay${sent > 1 ? 's' : ''}` : ' · will sync when online'));
    te = null; renderUs();
  };
  usView.onTime = (t, d) => { $('#uPlay').textContent = t == null ? '▶ Run our auto' : '■ Stop'; $('#uTime').textContent = t == null ? (d ? '' : `about ${usView.duration().toFixed(1)} s`) : `${t.toFixed(1)} / ${d.toFixed(1)} s · ${usView.doing(t)}`; };
  $('#uPlay').onclick = () => usView.playing() ? usView.stop() : (usView.play() || toast('No auto to run yet', true));
  $('#uEdit').onclick = () => { go('pit'); if (!loadPitFor(usT)) { pd = { ...blankPit(), team: usT, quick: false }; savePDraft(); renderPit(); lookup(usT).then(v => { if (v && pd.team === usT) { fillName(pd, v); savePDraft(); renderPit(); } }); } };
  $('#uPresent').onclick = () => {
    const on = !document.body.classList.contains('present');
    document.body.classList.toggle('present', on);
    $('#uPresent').textContent = on ? 'Exit present' : 'Present full screen';
    if (on && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    scrollTo({ top: 0 }); usView.refresh(); cmpView.refresh();
  };
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('present')) $('#uPresent').click(); });
  function loadFtc() { const t = usT; fetch(`https://api.ftcscout.org/rest/v1/teams/${t}/quick-stats?season=2026`).then(r => r.ok ? r.json() : null).then(j => { if (j && j.tot && j.count && t === usT) { ftcStats = j; renderUs(); } }).catch(() => {}); }
  loadFtc();

  /* ---------- compatibility check ---------- */
  function partners() { return stats().filter(t => t.team !== usT).sort((a, b) => +a.team - +b.team); }
  function renderCompat() {
    const sel = $('#cTeam'), keep = sel.value;
    const L = partners();
    sel.innerHTML = '<option value="">Pick a scouted team…</option>' + L.map(t => `<option value="${esc(t.team)}">${esc(t.team)} · ${esc(t.name || '')}${t.pit && (t.pit.autos || []).length ? ` · ${t.pit.autos.length} auto${t.pit.autos.length > 1 ? 's' : ''}` : ''}</option>`).join('');
    sel.value = L.some(t => t.team === keep) ? keep : '';
    fillAutoSel($('#cOurs'), (pitOf(usT) || {}).autos || [], 'Our auto');
    fillAutoSel($('#cTheirs'), sel.value ? ((pitOf(sel.value) || {}).autos || []) : [], 'Their auto');
    runCompare();
  }
  function fillAutoSel(el, autos, what) {
    const keep = el.value;
    el.innerHTML = autos.length ? autos.map((a, i) => `<option value="${i}">${esc(a.name)} (${esc(a.alliance)})</option>`).join('') : `<option value="">${what}: none saved</option>`;
    if (keep && +keep < autos.length) el.value = keep;
  }
  function runCompare() {
    const team = $('#cTeam').value, out = $('#cOut');
    const ours = ((pitOf(usT) || {}).autos || [])[+$('#cOurs').value];
    const tp = team ? pitOf(team) : null, theirs = tp ? (tp.autos || [])[+$('#cTheirs').value] : null;
    const flip = !!(ours && theirs && $('#cSame').checked && ours.alliance !== theirs.alliance);
    cmpView.setMany([ours && { auto: ours, label: usT, col: '#d4ff1a' }, theirs && { auto: theirs, flip, label: team, col: '#ffc61a', dash: 1 }]);
    $('#cTable').innerHTML = team ? compareTable(team) : '';
    if (!team) { out.innerHTML = '<p class="mut">Pick a team you have pit scouted. Their autos come from their pit interview, ours from the team picked at the top.</p>'; return; }
    const msgs = [];
    const [A, B] = cmpView.timelines();
    if (!ours) msgs.push(['warn', 'We have no auto saved yet: add one in our pit data.']);
    if (!theirs) msgs.push(['warn', `${team} has no auto saved: draw it or paste their code in their pit data.`]);
    if (ours && theirs) {
      const r = A && B ? compare(A, B) : null;
      if (!r) msgs.push(['warn', 'One of the autos has no path to run.']);
      else {
        if (r.hitT != null) msgs.push(['bad', `The robots run into each other at about ${r.hitT.toFixed(1)} s.`]);
        else if (r.closeT != null) msgs.push(['warn', `Tight: the robots come within ${Math.round(r.minD)} in (centre to centre) at about ${r.minT.toFixed(1)} s.`]);
        else msgs.push(['good', `No collision: the closest they get is ${Math.round(r.minD)} in apart, at ${r.minT.toFixed(1)} s.`]);
        if (r.hitT == null && r.pathMin < 18) msgs.push(['warn', 'The paths cross, but at different times. A small delay on either side could make them collide.']);
        const dA = A[A.length - 1].t, dB = B[B.length - 1].t;
        for (const [who, d] of [[usT, dA], [team, dB]]) if (d > 30) msgs.push(['warn', `${who}'s auto takes about ${d.toFixed(1)} s at this speed, longer than the 30 s AUTO.`]);
      }
      if (flip) msgs.push(['info', `Their auto was drawn for ${theirs.alliance}; it is shown turned around for ${ours.alliance}, the same alliance as ours.`]);
    }
    const ua = (pitOf(usT) || { a: {} }).a, ta = tp ? tp.a : {};
    if (ua.paSide && ua.paSide === ta.paSide && ua.paSide !== 'Both') msgs.push(['warn', `Both teams prefer the ${ua.paSide.toLowerCase()} in AUTO.`]);
    else if (ua.paSide && ta.paSide && ua.paSide !== ta.paSide && ua.paSide !== 'Both' && ta.paSide !== 'Both') msgs.push(['good', `AUTO sides fit: we prefer the ${ua.paSide.toLowerCase()}, they prefer the ${ta.paSide.toLowerCase()}.`]);
    out.innerHTML = msgs.map(([k, m]) => `<p class="cmp ${k}">${esc(m)}</p>`).join('') + '<p class="fine">Both robots start together and run by our simulator’s rules, at the same top speed and as 18 in squares. Your real robot moves differently, so use this as a first check and then talk it through.</p>';
  }
  function compareTable(team) {
    const us = pitOf(usT), them = pitOf(team), su = statOf(usT), sth = statOf(team);
    const rows = [...UROWS, ...UFACTS.slice(0, 5), ['ps4', 'Offense / defense']].map(([k, l]) => [l, unitOf(PQ[k], us && us.a[k]), unitOf(PQ[k], them && them.a[k])]);
    rows.push(['Scouted avg contribution', su ? fmt(su.total) : '–', sth ? fmt(sth.total) : '–']);
    rows.push(['Scouted HIVE TIPS / match', su ? fmt(su.tips) : '–', sth ? fmt(sth.tips) : '–']);
    rows.push(['Scouted matches', su ? su.n : 0, sth ? sth.n : 0]);
    return `<table class="cmpt"><thead><tr><th></th><th>${usT} · us</th><th>${esc(team)}</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</tbody></table>`;
  }
  $('#cTeam').onchange = () => { $('#cTheirs').value = ''; renderCompat(); };
  $('#cOurs').onchange = runCompare; $('#cTheirs').onchange = runCompare; $('#cSame').onchange = runCompare;
  cmpView.onTime = (t, d) => { $('#cPlay').textContent = t == null ? '▶ Run both autos' : '■ Stop'; $('#cTime').textContent = t == null ? '' : `${t.toFixed(1)} / ${d.toFixed(1)} s`; };
  $('#cPlay').onclick = () => cmpView.playing() ? cmpView.stop() : (cmpView.play() || toast('Pick two autos first', true));

  /* ---------- tablet layout ---------- */
  function applyLayout() {
    const want = me.layout || 'auto';
    const tab = want === 'tablet' || (want === 'auto' && innerWidth >= 900);
    document.body.classList.toggle('tab', tab);
    $('#lay').classList.toggle('on', tab);
    $$('#sLayout button').forEach(b => b.classList.toggle('on', b.dataset.v === want));
  }
  $('#lay').onclick = () => { me.layout = document.body.classList.contains('tab') ? 'phone' : 'tablet'; save('me', me); applyLayout(); toast(me.layout === 'tablet' ? 'Tablet mode on' : 'Phone layout'); };
  $('#sLayout').onclick = e => { const b = e.target.closest('button'); if (!b) return; me.layout = b.dataset.v; save('me', me); applyLayout(); };
  addEventListener('resize', applyLayout);
  applyLayout();

  /* ================= ADMIN (scouting lead only) ================= */
  /* view counter: the same shared counters the website's dev mode reads, only connected while the Dev tab is open */
  let stopViews = null;
  function watchViews(on) {
    if (!on || !me.admin || !window.GFViews) { if (stopViews) { stopViews(); stopViews = null; } return; }
    if (stopViews) return;
    stopViews = GFViews.watch((data, upN) => {
      const d = data.scout || {}, day = t => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
      let wk = 0; for (let i = 0; i < 7; i++) wk += d['d/' + day(Date.now() - i * 864e5)] || 0;
      const time = s => { const m = Math.round((s || 0) / 60); return m < 60 ? m + ' min' : (m / 60).toFixed(1) + ' h'; };
      const today = day(Date.now());
      $('#adViews').innerHTML = [[d.total || 0, 'All-time views'], [d['d/' + today] || 0, 'Today'], [wk, 'Last 7 days'], [d.uniq || 0, 'Devices'], [time(d.secs), 'Time used · all time'], [time(d['s/' + today]), 'Time used · today']]
        .map(([v, l]) => `<div class="tile"><b>${upN ? esc(v) : '–'}</b><span>${l}</span></div>`).join('');
      $('#adViewDev').textContent = upN ? `Phones ${d['dev/phone'] || 0} · Tablets ${d['dev/tablet'] || 0} · Computers ${d['dev/desktop'] || 0}` : 'Connecting to the relays…';
    });
  }
  const dur = t => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; };
  const ago = t => { const s = Math.max(0, Math.round((Date.now() - t) / 1000)); return s < 60 ? s + ' s ago' : Math.round(s / 60) + ' min ago'; };
  function renderAdmin() {
    if (!me.admin || $('#v-admin').hidden) return;
    const others = peers.slice().sort((a, b) => (b.me ? 1 : 0) - (a.me ? 1 : 0));
    $('#adCountOn').textContent = `${others.length} online`;
    $('#adOnline').innerHTML = others.length ? `<table class="cmpt adt"><thead><tr><th>Scout</th><th>Team · region</th><th>Device</th><th>Tab</th><th>Online for</th><th></th></tr></thead><tbody>${others.map(p => `<tr>
      <td><b>${esc(p.n || 'Scout')}</b>${p.me ? ' <small>(you)</small>' : ''}${p.admin ? ' <em class="badge">dev</em>' : ''}${(blocked.ids || {})[p.id] ? ' <em class="badge bad">blocked</em>' : ''}</td>
      <td>${esc(p.team || '–')} ${esc(sisName(p.team) || '')}${p.reg ? ' · ' + esc(p.reg) : ''}</td>
      <td>${esc(p.dev || '?')}${p.os ? `<br><small>${esc(p.os)}</small>` : ''}</td>
      <td>${esc(p.tab || '')}</td><td>${p.on ? esc(dur(p.on)) : '–'}<br><small>seen ${esc(ago(p.at))}</small></td>
      <td class="acts">${p.admin || p.me ? '' : `<button class="ghost sm" data-ad="out" data-id="${esc(p.id)}" data-n="${esc(p.n || '')}">Log out</button>${(blocked.ids || {})[p.id] ? `<button class="ghost sm" data-ad="unblock" data-id="${esc(p.id)}">Unblock</button>` : `<button class="ghost bad sm" data-ad="block" data-id="${esc(p.id)}" data-n="${esc(p.n || '')}">Block</button>`}`}</td></tr>`).join('')}</tbody></table>`
      : '<p class="mut">Waiting for the relays…</p>';
    const bl = Object.entries(blocked.ids || {});
    $('#adBlocked').innerHTML = bl.length ? bl.map(([id, b]) => `<div class="ans"><span><b>${esc(b.n || 'Scout')}</b> · blocked ${esc(when(b.at))}</span><button class="ghost sm" data-ad="unblock" data-id="${esc(id)}">Unblock</button></div>`).join('') : '<p class="mut">No devices are blocked.</p>';
    renderAdData();
  }
  function setBlock(id, name, on) {
    const ids = { ...(blocked.ids || {}) };
    if (on) ids[id] = { n: name, at: Date.now() }; else delete ids[id];
    blocked = { ids, upd: Date.now() }; save('blocked', blocked);
    const n = sync ? sync.setBlocked(blocked) : 0;
    renderAdmin();
    return n;
  }
  $('#v-admin').addEventListener('click', e => {
    const b = e.target.closest('[data-ad]'); if (!b) return;
    const id = b.dataset.id, n = b.dataset.n || 'this scout';
    if (b.dataset.ad === 'out' && confirm(`Log out ${n}? Their saved entries stay.`)) toast(sync && sync.ctl(id, 'logout') ? `${n} is being logged out` : 'Not connected', !sync);
    if (b.dataset.ad === 'block' && confirm(`Block ${n}'s device? It can't save or see scouting data until you unblock it.`)) { setBlock(id, n, true); toast(`${n} blocked`); }
    if (b.dataset.ad === 'unblock') { setBlock(id, '', false); toast('Unblocked'); }
    if (b.dataset.ad === 'edit') { const r = recs[id]; if (!r) return; if (r.kind === 'm') editMatch(id); else { go('pit'); loadPitFor(r.team); } }
    if (b.dataset.ad === 'del') { const r = recs[id]; if (r && confirm(`Delete this ${r.kind === 'm' ? 'match entry' : 'pit interview'} on every synced device?`)) { commit({ id, kind: r.kind, del: 1 }); toast('Deleted'); renderAdmin(); } }
  });
  ['#adKind', '#adReg', '#adFind'].forEach(k => $(k).addEventListener('input', () => renderAdData()));
  $('#adReg').innerHTML = '<option value="All">All regions</option>' + REGIONS.map(r => `<option>${r}</option>`).join('');
  function renderAdData() {
    const kind = $('#adKind').value, reg = $('#adReg').value, f = $('#adFind').value.trim().toLowerCase();
    const L = Object.values(recs).filter(r => !r.del && (r.kind === 'm' || r.kind === 'p') && (kind === 'all' || r.kind === kind) && (reg === 'All' || r.region === reg)
      && (!f || [r.team, r.teamName, r.scout, r.by, r.match].some(x => String(x ?? '').toLowerCase().includes(f)))).sort((a, b) => b.upd - a.upd);
    $('#adCount').textContent = `${L.length} entr${L.length === 1 ? 'y' : 'ies'}`;
    $('#adData').innerHTML = L.length ? `<table class="cmpt adt"><thead><tr><th>Type</th><th>Team</th><th>Match</th><th>Scout</th><th>Region</th><th>Saved</th><th></th></tr></thead><tbody>${L.slice(0, 300).map(r => `<tr>
      <td>${r.kind === 'm' ? 'Match' : 'Pit'}</td><td><b>${esc(r.team)}</b> <small>${esc(r.teamName || '')}</small></td>
      <td>${r.kind === 'm' ? (r.mtype === 'p' ? 'P' : 'Q') + esc(r.match) : '–'}</td><td>${esc(r.scout || '')}${r.by ? `<br><small>${esc(r.by)} ${esc(sisName(r.by))}</small>` : ''}</td><td>${esc(r.region || '–')}</td><td>${esc(when(r.upd))}</td>
      <td class="acts"><button class="ghost sm" data-ad="edit" data-id="${esc(r.id)}">Edit</button><button class="ghost bad sm" data-ad="del" data-id="${esc(r.id)}">Delete</button></td></tr>`).join('')}</tbody></table>` : '<p class="mut">No entries match.</p>';
  }
  if (me.admin) setInterval(renderAdmin, 10000);

  /* ================= TEAMS: everything scouted, team by team, with every answer. All our teams share it ================= */
  // the three qualifiers our teams scout (dates from FTCScout, checked 27 December 2026); once the last one is over, Nationals shows all of it together
  const QUALS = { Pune: '2027-01-10', Delhi: '2027-01-24', Mumbai: '2027-01-31' };
  const natsOpen = () => Date.now() > Math.max(...Object.values(QUALS).map(d => Date.parse(d + 'T23:59:59+05:30')));
  const yREG = ['Mumbai', 'Delhi', 'Pune', 'Nationals'];
  let yKind = 'all', yView = 'list', yReg = natsOpen() || !yREG.includes(me.region) ? 'Nationals' : me.region; const yOpened = new Set();
  const yInR = (r, reg) => !r.region || r.region === reg || (reg === 'Nationals' && natsOpen());
  const yMatch = r => (r.mtype === 'p' ? 'P' : 'Q') + r.match;
  const yAll = () => Object.values(recs).filter(r => !r.del && (r.kind === 'm' || r.kind === 'p'));
  const SORTS = { total: 'Avg contribution', auto: 'Avg AUTO', tele: 'Avg TeleOp', end: 'Avg Endgame', tips: 'Avg HIVE TIPS', cycles: 'Avg cycles', autoOk: 'Auto success', cons: 'Consistency', rel: 'Reliability', partner: 'Want as partner', n: 'Matches scouted', team: 'Team number' };
  $('#ySort').innerHTML = Object.entries(SORTS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  $('#ySort').value = load('sort', 'total'); if (!$('#ySort').value) $('#ySort').value = 'total';
  $('#ySort').onchange = () => { save('sort', $('#ySort').value); renderMine(); };
  const yStats = () => stats(yReg === 'Nationals' && natsOpen() ? 'All' : yReg);
  const yCmp = createCompare($('#yCmp'), { list: yStats, load, save, open: t => openTeam(t) });
  function yShown(kind = yKind) {
    const f = $('#yFind').value.trim().toLowerCase();
    return yAll().filter(r => yInR(r, yReg) && (kind === 'all' || r.kind === kind) && (!f || [r.team, r.teamName, r.scout, r.region, r.by, sisName(r.by), r.kind === 'm' ? yMatch(r) : 'pit'].some(x => String(x ?? '').toLowerCase().includes(f)))).sort((a, b) => b.upd - a.upd);
  }
  const yIds = L => [...L.map(r => r.id), ...new Set(L.map(r => 't-' + r.team))];
  function yRow(r) {
    const m = r.kind === 'm', a = r.a || {}, ed = m ? canEdit(r) : canTeam(r.team), n = Object.values(a).filter(v => v !== '').length;
    return `<details class="mrow yrow" data-id="${esc(r.id)}"${yOpened.has(r.id) ? ' open' : ''}><summary><b>${m ? esc(yMatch(r)) : 'Pit'}</b>${m ? `<i class="al ${r.alliance === 'blue' ? 'blue' : 'red'}">${esc(r.alliance)}</i>` : ''}<span>${m ? `${fmt(num(a.xContrib))} pts${tipText(a) ? ' · ' + tipText(a) : ''}${a.xResult ? ' · ' + esc(a.xResult) : ''}` : `${n} answer${n === 1 ? '' : 's'}`}</span><small>${yWhoOf(r)}<br>${esc(when(r.upd))}</small></summary>
      ${!m && r.photo ? `<img src="${r.photo}" alt="Robot of team ${esc(r.team)}" loading="lazy">` : ''}${answersHtml(m ? MATCH : PIT, a)}${!m && (r.autos || []).length ? `<h4>Autos</h4><p>${r.autos.map(x => esc(x.name)).join(' · ')}</p>` : ''}
      ${ed || canEdit(r) ? `<div class="row wrap">${ed ? '<button class="ghost" type="button" data-y="edit">Edit</button>' : ''}${canEdit(r) ? '<button class="ghost bad" type="button" data-y="del">Delete</button>' : ''}</div>` : ''}</details>`;
  }
  const yWhoOf = r => `${esc(r.scout || '?')}${r.by ? ' · ' + esc(sisName(r.by) || r.by) : ''}${r.region ? ' · ' + esc(r.region) : ''}`;
  function renderMine() {
    if ($('#v-data').hidden) return;
    const all = yAll(), L = yShown(), M = L.filter(r => r.kind === 'm'), P = L.filter(r => r.kind === 'p'), k = $('#ySort').value;
    $('#yReg').innerHTML = yREG.map(r => `<button type="button" data-v="${r}" class="${r === yReg ? 'on' : ''}">${r} · ${all.filter(x => yInR(x, r)).length}</button>`).join('');
    $$('#yKind button').forEach(b => b.classList.toggle('on', b.dataset.v === yKind)); $$('#yView button').forEach(b => b.classList.toggle('on', b.dataset.v === yView));
    $('#yNats').hidden = yReg !== 'Nationals' || natsOpen();
    const byT = {}; for (const r of L) (byT[r.team] = byT[r.team] || []).push(r);
    const st = Object.fromEntries(yStats().map(t => [t.team, t]));
    const T = Object.keys(byT).map(n => st[n]).filter(Boolean).sort((a, b) => k === 'team' ? +a.team - +b.team : ((b[k] ?? -1) - (a[k] ?? -1)) || (+a.team - +b.team));
    $('#yCount').textContent = `${T.length} team${T.length === 1 ? '' : 's'}`;
    $('#yTiles').innerHTML = [[T.length, 'Team', 'Teams'], [M.length, 'Match', 'Matches'], [P.length, 'Pit interview', 'Pit interviews'], [new Set(L.map(r => nameNow(r.scout))).size, 'Scout', 'Scouts']].map(([v, one, many]) => `<div class="tile"><b>${v}</b><span>${v === 1 ? one : many}</span></div>`).join('');
    const some = all.some(r => r.kind === 'm' && yInR(r, yReg)); $('#yView [data-v=compare]').hidden = !some; const side = some && yView === 'compare'; $('#yCmp').hidden = !side; $('#yList').hidden = $('#yKind').hidden = $('#yFind').hidden = $('#ySort').parentElement.hidden = side;
    $('#yOpen').hidden = side || yView === 'table' || !L.length; $('#yXls').hidden = !yShown('all').length; $('#yMcsv').hidden = !M.length; $('#yPcsv').hidden = !P.length;
    $('#yOpen').textContent = L.length && yIds(L).every(i => yOpened.has(i)) ? 'Close all' : 'Open all';
    if (side) { yCmp.render(); return; }
    if (!L.length) { $('#yList').innerHTML = `<div class="empty"><div class="hex"></div><p>${all.some(r => yInR(r, yReg)) ? 'Nothing matches.' : `Nothing scouted ${yReg === 'Nationals' ? 'at Nationals' : 'in ' + yReg} yet. Save a match or a pit interview and it shows up here on every device.`}</p></div>`; return; }
    if (yView === 'table') {
      const box = $('#yList'), at = $$('.tablewrap', box).map(t => t.scrollLeft), pos = Object.fromEntries(T.map((t, i) => [t.team, i])), ord = R => R.slice().sort((a, b) => pos[a.team] - pos[b.team] || (a.match || 0) - (b.match || 0));
      const tab = (title, R, groups, extra) => { if (!R.length) return ''; const qs = allQs(groups).filter(q => R.some(r => (r.a || {})[q.id] !== undefined && r.a[q.id] !== ''));
        return `<h3>${title}</h3><div class="tablewrap" tabindex="0"><table class="cmpt adt"><thead><tr><th>Team</th>${extra ? '<th>Match</th><th>Alliance</th>' : ''}<th>Scout</th><th>Saved</th>${qs.map(q => `<th>${esc(q.t)}</th>`).join('')}</tr></thead><tbody>${ord(R).map(r => `<tr><td><b>${esc(r.team)}</b><br><small>${esc(r.teamName || '')}</small></td>${extra ? `<td>${esc(yMatch(r))}</td><td>${esc(r.alliance || '')}</td>` : ''}<td>${yWhoOf(r)}</td><td>${esc(when(r.upd))}</td>${qs.map(q => `<td>${esc((r.a || {})[q.id] ?? '') || '–'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; };
      box.innerHTML = tab('Matches', M, MATCH, true) + tab('Pit interviews', P, PIT, false); $$('.tablewrap', box).forEach((t, i) => { t.scrollLeft = at[i] || 0; }); return;
    }
    $('#yList').innerHTML = T.map((t, i) => { const R = byT[t.team], ms = R.filter(r => r.kind === 'm').sort((a, b) => a.mtype === b.mtype ? a.match - b.match : a.mtype === 'q' ? -1 : 1), ps = R.filter(r => r.kind === 'p');
      return `<details class="mrow ytm" data-id="t-${esc(t.team)}"${yOpened.has('t-' + t.team) ? ' open' : ''}><summary>${k === 'team' ? '' : `<i class="yrk">${i + 1}</i>`}<b>${esc(t.team)}</b><span>${esc(t.name || '')}<small>${[ms.length && `${ms.length} match${ms.length > 1 ? 'es' : ''}`, k !== 'tips' && t.tips != null && `${fmt(t.tips)} tips`, ps.length && 'Pit done'].filter(Boolean).join(' · ')}</small></span><em>${k === 'team' || k === 'n' ? fmt(t.total) : ['partner', 'autoOk', 'cons', 'rel'].includes(k) ? pc(t[k]) : fmt(t[k])}<small>${{ auto: 'auto', tele: 'teleop', end: 'endgame', cycles: 'cycles', tips: 'tips', partner: 'pick', autoOk: 'auto ok', cons: 'steady', rel: 'reliable' }[k] || 'avg'}</small></em></summary>
        <div class="row wrap"><button class="ghost" type="button" data-y="team" data-t="${esc(t.team)}">Open team ${esc(t.team)}</button></div>${[...ps, ...ms].map(yRow).join('')}</details>`; }).join('');
  }
  const yPick = (sel, set) => { $(sel).onclick = e => { const b = e.target.closest('button'); if (b) { set(b.dataset.v); renderMine(); } }; };
  yPick('#yReg', v => { yReg = v; }); yPick('#yKind', v => { yKind = v; }); yPick('#yView', v => { yView = v; });
  $('#yFind').oninput = () => renderMine();
  $('#yList').addEventListener('toggle', e => { const id = e.target.dataset && e.target.dataset.id; if (!id || !e.target.isConnected) return; yOpened[e.target.open ? 'add' : 'delete'](id); $('#yOpen').textContent = yIds(yShown()).every(i => yOpened.has(i)) ? 'Close all' : 'Open all'; }, true);
  $('#yOpen').onclick = () => { const L = yIds(yShown()), shut = L.every(i => yOpened.has(i)); L.forEach(i => yOpened[shut ? 'delete' : 'add'](i)); renderMine(); };
  $('#yList').onclick = e => {
    const b = e.target.closest('[data-y]'); if (!b) return;
    if (b.dataset.y === 'team') return openTeam(b.dataset.t);
    const r = recs[b.closest('.yrow').dataset.id]; if (!r) return;
    if (b.dataset.y === 'edit') { if (r.kind === 'm') editMatch(r.id); else { go('pit'); loadPitFor(r.team); } }
    if (b.dataset.y === 'del' && canEdit(r) && confirm(`Delete this ${r.kind === 'm' ? 'match entry' : 'pit interview'} on every synced device?`)) { commit({ id: r.id, kind: r.kind, del: 1 }); toast('Deleted'); renderMine(); }
  };
  $('#yXls').onclick = () => { const L = yShown('all'), on = new Set(L.map(r => String(r.team))); teamXlsx(yStats().filter(t => on.has(String(t.team))), L, yReg); };
  $('#yMcsv').onclick = () => matchCsv(yShown('m')); $('#yPcsv').onclick = () => pitCsv(yShown('p'));

  /* ================= SYNC & DATA ================= */
  function renderSync() {
    $('#sMe').innerHTML = `<b>${esc(me.name)}</b>${me.admin ? ' · Dev' : ''} · ${esc(me.team)} ${esc(sisName(me.team))} · ${esc(me.region)} · ${esc(DEV)}${OS ? ' · ' + esc(OS) : ''}`;
    $('#sRelays').textContent = up ? `${up} of 3 relays connected` : 'Not connected — entries are saved here and sent when you are back online';
    $('#sPeers').innerHTML = peers.length ? peers.map(p => `<li class="${p.me ? 'me' : ''}"><span class="dot"></span>${esc(p.n || 'Scout')}${p.team ? ` <small>${esc(p.team)}${p.reg ? ' · ' + esc(p.reg) : ''}</small>` : ''}${p.me ? ' <small>(this device)</small>' : ''}</li>`).join('') : '<li class="mut">Waiting for the relays…</li>';
    $('#sCounts').textContent = `${plural(live('m').length, 'match entry', 'match entries')} · ${plural(live('p').length, 'pit interview', 'pit interviews')} on this device`;
  }
  const dl = (name, text, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  const csvCell = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const stamp = () => new Date().toISOString().slice(0, 10);
  function matchCsv(L) {
    const qs = allQs(MATCH); L.sort((a, b) => a.match - b.match);
    if (!L.length) { toast('No match entries yet', true); return; }
    const T = {}; L.forEach(r => (T[r.team] = T[r.team] || []).push(r)); for (const k in T) T[k] = tipAvg(T[k]); const r2 = v => v == null ? '' : Math.round(v * 100) / 100;
    const rows = [['Team', 'Team name', 'Match', 'Type', 'Alliance', 'Scout', 'Scout team', 'Region', 'Saved', ...qs.map(q => q.t), 'Team average HIVE TIPS per match', 'Team average in AUTO', 'Team average in TeleOp'], ...L.map(r => [r.team, r.teamName, r.match, r.mtype === 'p' ? 'Playoff' : 'Qual', r.alliance, r.scout, r.by || '', r.region || '', new Date(r.upd).toISOString(), ...qs.map(q => r.a[q.id] ?? ''), r2(T[r.team].tips), r2(T[r.team].tipsA), r2(T[r.team].tipsT)])];
    dl(`gforce-biobuzz-matches-${stamp()}.csv`, rows.map(r => r.map(csvCell).join(',')).join('\n'), 'text/csv'); toast('Match CSV downloaded');
  }
  function pitCsv(L) {
    const qs = allQs(PIT); L.sort((a, b) => +a.team - +b.team);
    if (!L.length) { toast('No pit interviews yet', true); return; }
    const rows = [['Team', 'Team name', 'Location', 'Scout', 'Scout team', 'Region', 'Saved', 'Autos', ...qs.map(q => q.t)], ...L.map(r => [r.team, r.teamName, r.loc, r.scout, r.by || '', r.region || '', new Date(r.upd).toISOString(), (r.autos || []).map(a => a.name).join(' | '), ...qs.map(q => r.a[q.id] ?? '')])];
    dl(`gforce-biobuzz-pit-${stamp()}.csv`, rows.map(r => r.map(csvCell).join(',')).join('\n'), 'text/csv'); toast('Pit CSV downloaded');
  }
  // an Excel file with graphs: all teams, the drivers, a sheet for each team, and every answer
  function teamXlsx(teams, L, where) {
    if (!L.length) { toast('Nothing scouted yet', true); return; }
    try { dl(`gforce-biobuzz-scouting-${stamp()}.xlsx`, scoutFile({ teams, M: L.filter(r => r.kind === 'm'), P: L.filter(r => r.kind === 'p'), where }), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); toast('Excel file with graphs downloaded'); } catch (e) { toast('The Excel file could not be made. Use the CSV buttons.', true); }
  }
  $('#xXls').onclick = () => teamXlsx(stats(), [...live('m'), ...live('p')], 'All regions');
  $('#xMatch').onclick = () => matchCsv(live('m')); $('#xPit').onclick = () => pitCsv(live('p'));
  $('#xJson').onclick = () => { dl(`gforce-biobuzz-scouting-${stamp()}.json`, JSON.stringify({ app: 'gforce-scout', season: 'biobuzz', saved: Date.now(), recs: Object.values(recs) }), 'application/json'); toast('Backup downloaded'); };
  $('#xImport').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const j = JSON.parse(await f.text()); let n = 0;
      for (const r of (j.recs || [])) if (r && r.id && r.upd && /^[mptc]-/.test(r.id) && merge(r)) { sync && sync.put(recs[r.id]); n++; }
      save('recs', recs); toast(`${n} entr${n === 1 ? 'y' : 'ies'} added or updated`); renderSync(); renderMine();
    } catch (err) { toast('That file is not a G-Force scouting backup', true); }
  };
  $('#xWipe').onclick = () => {
    if (!confirm('Remove all scouting data from THIS device only? Other devices and the relays keep their copies, and this device gets them back the next time it connects to the same room.')) return;
    for (const k of Object.keys(recs)) delete recs[k];
    save('recs', recs); renderSync(); renderMine(); toast('This device\'s copy was cleared');
  };
  $('#xOut').onclick = () => { if (confirm('Log out of the scouter on this device? Saved entries stay.')) logout(); };
  $('#xLock').onclick = () => { if (!confirm('Lock the scouter on this device? Type scout.active in the website contact form to open it again.')) return; localStorage.removeItem(LS + 'ok'); location.reload(); };

  const t0 = sessionStorage.getItem(LS + 'tab') || 'match';
  go(t0 === 'teams' ? 'data' : ['match', 'pit', 'check', 'data', 'guess', 'official', 'us', 'sync', ...(me.admin ? ['admin'] : [])].includes(t0) ? t0 : 'match');
  window.scout = { recs, stats, sync: () => sync };
}
