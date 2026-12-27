// app.js — BIOBUZZ Scouter by G-FORCE 19013, the public version: no login, works on one device by itself,
// and a team can share scouting between its devices with a room code.
// BIOBUZZ (2026–27). Match scouting and pit scouting by questions,
// team summaries, an auto map, and live sync between all scouting devices.
import { MATCH, PIT, QUICK, allQs } from '../scout/questions.js';
import { createSync } from './sync.js';
import { fieldView, compare, timelineOf } from '../scout/field.js';
import { official, label, fouls } from '../scout/official.js';
import { ftcTab } from '../scout/ftc.js';

const LS = 'gforce-scouter:'; // separate from the team's own scouter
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

/* ---------- rooms: a random code; the devices that type it share one set of entries ---------- */
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newRoom = () => [...crypto.getRandomValues(new Uint8Array(8))].map(b => ABC[b % ABC.length]).join('');
const cleanRoom = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
const okRoom = v => /^[A-Z0-9]{8}$/.test(v);
const RKEY = room => 'recs:' + (room || 'solo');

/* everything that arrives from a relay or a backup file is rebuilt field by field, so a bad entry can't break the page */
const QS = { m: Object.fromEntries(allQs(MATCH).map(q => [q.id, q])), p: Object.fromEntries(allQs(PIT).map(q => [q.id, q])) };
const txt = (v, n) => (typeof v === 'string' || typeof v === 'number') ? String(v).slice(0, n) : '';
function clean(r) {
  if (!r || typeof r !== 'object' || !/^[mp]-[\w-]{1,40}$/.test(r.id) || !(+r.upd > 0) || +r.upd > Date.now() + 864e5) return null;
  const kind = r.id[0];
  if (r.del) return { id: r.id, kind, del: 1, upd: +r.upd };
  const team = txt(r.team, 6); if (!/^\d{1,6}$/.test(team) || (kind === 'p' && r.id !== 'p-' + team)) return null;
  const a = {}; for (const [k, v] of Object.entries(r.a && typeof r.a === 'object' ? r.a : {})) if (Object.hasOwn(QS[kind], k)) { const q = QS[kind][k], t = q.type === 'num' || q.type === 'pct' ? (isFinite(+v) && v !== '' && v !== null ? Math.max(0, Math.min(99999, +v)) : '') : txt(v, 1500); if (t !== '') a[k] = t; }
  const o = { id: r.id, kind, team, teamName: txt(r.teamName, 80), scout: txt(r.scout, 40), by: txt(r.by, 6).replace(/\D/g, ''), region: txt(r.region, 40), dev: txt(r.dev, 40), a, upd: +r.upd };
  if (kind === 'm') { const n = Math.floor(+r.match); if (!(n > 0 && n < 10000)) return null; return { ...o, match: n, mtype: r.mtype === 'p' ? 'p' : 'q', alliance: r.alliance === 'blue' ? 'blue' : 'red', at: +r.at || +r.upd }; }
  o.loc = txt(r.loc, 120);
  o.photo = typeof r.photo === 'string' && r.photo.length < 400000 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(r.photo) ? r.photo : '';
  o.autos = (Array.isArray(r.autos) ? r.autos : []).slice(0, 12).filter(x => x && typeof x === 'object').map((x, i) => ({
    id: txt(x.id, 40).replace(/[^\w-]/g, '') || 'a-' + i, name: txt(x.name, 40), kind: x.kind === 'code' ? 'code' : 'draw', alliance: x.alliance === 'blue' ? 'blue' : 'red',
    pts: (Array.isArray(x.pts) ? x.pts : []).slice(0, 200).map(cleanPt).filter(Boolean), code: txt(x.code, 200000), rrRot: [0, 90, 180, 270].includes(+x.rrRot) ? +x.rrRot : 0, notes: txt(x.notes, 500),
    ...(/^(aud|back)-(red|blue)$/.test(x.slot) ? { slot: x.slot } : {}) }));
  return o;
}
function cleanPt(p) {
  if (Array.isArray(p)) { const q = p.slice(0, 4).map(Number); return q.length > 1 && q.every(isFinite) ? q : null; }
  if (!p || typeof p !== 'object') return null;
  const o = {}; for (const k of Object.keys(p).slice(0, 8)) if (/^[a-z]{1,8}$/i.test(k) && typeof p[k] === 'number' && isFinite(p[k])) o[k] = p[k];
  return isFinite(o.x) && isFinite(o.y) ? o : null;
}

/* ---------- start: straight in, no login ---------- */
const HASH = cleanRoom((/^#room=([\w-]+)$/.exec(location.hash) || [])[1]);
if (HASH) history.replaceState(null, '', location.pathname);
main({ name: '', team: '', region: '', ...load('me', {}) });

function main(me) {
  /* ---------- data ---------- */
  let room = load('room', ''); if (!okRoom(room)) room = '';
  const recs = {};
  for (const r of Object.values(load(RKEY(room), {}))) { const c = clean(r); if (c) recs[c.id] = c; }
  let devId = load('dev', '');
  if (!devId) { devId = 'd' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3); save('dev', devId); }
  try { if (window.GFViews) GFViews.hit('scouter'); } catch (e) {}
  const canEdit = r => !!r; // everyone in a room is on the same team, so anyone can fix an entry
  const who = () => me.name || 'Scout';
  let curTab = 'match';
  const sisName = n => (names[n] || {}).name || '';
  const logoHtml = (n, name) => `<div class="nologo"><b>${esc(n)}</b><span>${esc(name || '')}</span></div>`;
  const events = () => [...new Set([...live('m'), ...live('p')].map(r => r.region).filter(Boolean))].sort();
  const names = load('names', {});
  const live = kind => Object.values(recs).filter(r => r.kind === kind && !r.del);
  let saveT;
  const saveRecs = () => { for (const r of Object.values(load(RKEY(room), {}))) if (!recs[r.id] || (recs[r.id].upd || 0) < r.upd) recs[r.id] = r; return save(RKEY(room), recs); };
  const persist = () => { clearTimeout(saveT); saveT = setTimeout(saveRecs, 150); };
  let viewT;
  const later = () => { clearTimeout(viewT); viewT = setTimeout(() => { renderTeams(); renderMine(); renderSync(); renderUs(); }, 250); };

  function merge(raw) {
    const rec = clean(raw); if (!rec) return false;
    const old = recs[rec.id];
    if (!old && Object.keys(recs).length >= 4000) return false;
    if (old && (old.upd || 0) >= rec.upd) return false;
    recs[rec.id] = rec; persist(); later();
    return true;
  }
  function commit(rec) {
    rec.upd = Date.now(); recs[rec.id] = rec; saveRecs();
    const sent = sync ? sync.put(rec) : 0;
    later();
    return sent;
  }

  /* ---------- sync ---------- */
  let sync = null, up = 0, peers = [];
  function connect() {
    if (sync) { sync.close(); sync = null; }
    up = 0; peers = []; status(3);
    if (!room) return;
    const mine = room; // a late message from a room we just left must not land in the new one
    sync = createSync({
      secret: 'room|' + room, devId, all: () => Object.values(recs),
      info: () => ({ n: who(), team: me.team, dev: DEV }),
      onRecord: r => mine === room && merge(r),
      onStatus: (u, n) => { if (mine !== room) return; up = u; status(n); if (!$('#v-sync').hidden) renderSync(); },
      onPeers: p => { if (mine !== room) return; peers = p; status(3); renderSync(); },
    });
  }
  function status(n) {
    const others = peers.filter(p => !p.me).length;
    $('#net').className = 'net' + (up ? ' on' : '');
    $('#net span').innerHTML = !room ? 'This device only' : up ? `Room ${room}<b class="long"> · ${up}/${n} relays</b> · ${others + 1} device${others ? 's' : ''}` : 'Offline<b class="long"> · saved here</b>';
  }
  function setRoom(code, bring) {
    clearTimeout(saveT); saveRecs();
    const mine = Object.values(recs), was = room;
    if (sync) { sync.close(); sync = null; }
    for (const k of Object.keys(recs)) delete recs[k];
    room = code; save('room', room);
    for (const r of Object.values(load(RKEY(room), {}))) { const c = clean(r); if (c) recs[c.id] = c; }
    if (bring) for (const r of mine) if (!recs[r.id] || recs[r.id].upd < r.upd) recs[r.id] = r;
    md = blankMatch(md); saveMDraft(); renderMatch(); /* a form opened from the other set of entries must not be saved into this one */
    const kept = saveRecs(); if (bring && kept !== false && was !== room) try { localStorage.removeItem(LS + RKEY(was)); } catch (e) {} /* moved over, so no need for two copies in this browser */
    connect(); renderSync(); renderTeams(); renderMine(); renderUs();
  }
  function paintMe() { $('#heroKick').textContent = [me.team ? `Team ${me.team} ${sisName(me.team)}`.trim() : 'Free for every FTC team', me.region].filter(Boolean).join(' · '); }
  connect(); paintMe();
  addEventListener('beforeunload', () => sync && sync.close());
  $('#net').onclick = () => go('sync');

  /* ---------- tabs ---------- */
  function go(tab) {
    $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    $$('.view').forEach(v => v.hidden = v.id !== 'v-' + tab);
    sessionStorage.setItem(LS + 'tab', tab);
    curTab = tab; sync && sync.hello();
    const on = $('.tabs button.on'), bar = on && on.parentElement; if (bar) bar.scrollLeft = on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2; // on a phone the tabs scroll sideways
    if (tab === 'teams') renderTeams();
    if (tab === 'data') renderMine();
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
      const v = { name: t.name, loc: [t.city, t.stateProv, t.country].filter(Boolean).join(', ') };
      names[n] = v; save('names', names); return v;
    }).catch(() => null).finally(() => { delete looking[n]; });
    return looking[n];
  }
  function teamInput(input, out, onName) {
    let t;
    input.addEventListener('input', () => {
      clearTimeout(t); const n = input.value.trim();
      out.innerHTML = n.length > 1 ? '<span class="spin"></span> Looking up on FTCScout…' : '';
      if (n.length < 2) { onName(null); return; }
      t = setTimeout(async () => {
        const v = await lookup(n);
        if (input.value.trim() !== n) return;
        out.innerHTML = v ? `<b>${esc(v.name)}</b>${v.loc ? ' · ' + esc(v.loc) : ''}` : 'Not found on FTCScout — type the name below.';
        onName(v);
      }, 450);
    });
  }

  /* ---------- question forms ---------- */
  function qHtml(q, a, label) {
    const v = a[q.id];
    const chips = opts => `<div class="chips">${opts.map(o => `<button type="button" data-v="${esc(o)}" class="${v === o ? 'on' : ''} ${q.type === 'yn' ? (o === 'Yes' ? (q.bad ? 'neg' : 'pos') : (q.bad ? 'pos' : 'neg')) : ''}">${esc(o)}</button>`).join('')}</div>`;
    let w = '';
    if (q.type === 'num' || q.type === 'pct') w = `<div class="num"><button type="button" data-d="-1" aria-label="less">−</button><input type="number" inputmode="numeric" min="0" ${q.type === 'pct' ? 'max="100"' : ''} value="${esc(v ?? '')}" placeholder="–"><button type="button" data-d="1" aria-label="more">+</button><span>${q.type === 'pct' ? '%' : esc(q.unit || '')}</span></div>`;
    else if (q.type === 'yn') w = chips(['Yes', 'No']);
    else if (q.type === 'pick' || q.type === 'rate') w = chips(q.opts);
    else if (q.type === 'text') w = `<input class="in" value="${esc(v ?? '')}" maxlength="200" placeholder="Answer">`;
    else w = `<textarea class="in" rows="3" maxlength="1500" placeholder="Notes">${esc(v ?? '')}</textarea>`;
    return `<div class="q" data-q="${q.id}"><label>${esc(label || q.t)}</label>${w}</div>`;
  }
  // groups: question groups; a: answers object (changed in place); quick: show only the Quick list
  function qForm(box, groups, a, onChange, quick) {
    const qs = allQs(groups);
    if (quick) box.innerHTML = `<section class="card qs"><h3><i>Q</i>Quick pit interview <small>${QUICK.length} questions · about 3 minutes</small></h3>${QUICK.map((q, k) => qHtml(q, a, `${k + 1}. ${q.quickT || q.t}`)).join('')}</section>`;
    else box.innerHTML = groups.map(g => `<section class="card qs" id="sec-${g.id}"><h3><i>${g.icon}</i>${esc(g.title)}<small class="cnt"></small></h3>${g.qs.map(q => qHtml(q, a)).join('')}</section>`).join('');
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
  let md = load('mdraft', null) || blankMatch();
  function blankMatch(keep = {}) { return { id: null, team: '', teamName: '', match: '', mtype: keep.mtype || 'q', alliance: keep.alliance || 'red', a: {} }; }
  const mBox = $('#mForm');
  const saveMDraft = () => save('mdraft', md);
  function renderMatch() {
    $('#mTeam').value = md.team; $('#mName').value = md.teamName; $('#mNum').value = md.match;
    $('#mWho').innerHTML = md.teamName ? `<b>${esc(md.teamName)}</b>` : '';
    $$('#mType button').forEach(b => b.classList.toggle('on', b.dataset.v === md.mtype));
    $$('#mAll button').forEach(b => b.classList.toggle('on', b.dataset.v === md.alliance));
    $('#mEditing').hidden = !md.id;
    qForm(mBox, MATCH, md.a, () => { saveMDraft(); progress(); });
    progress();
  }
  function progress() {
    const qs = allQs(MATCH).filter(q => !q.show || q.show(md.a));
    const done = qs.filter(q => md.a[q.id] !== undefined).length;
    $('#mProg').style.width = (100 * done / qs.length) + '%';
    $('#mProgT').textContent = `${done} of ${qs.length} answered`;
  }
  $('#mNum').oninput = e => { md.match = e.target.value.trim(); saveMDraft(); };
  $('#mName').oninput = e => { md.teamName = e.target.value.trim(); saveMDraft(); };
  $('#mTeam').addEventListener('input', e => { md.team = e.target.value.trim(); saveMDraft(); });
  teamInput($('#mTeam'), $('#mWho'), v => { if (v) { md.teamName = v.name; $('#mName').value = v.name; saveMDraft(); } });
  $('#mType').onclick = e => { const b = e.target.closest('button'); if (!b) return; md.mtype = b.dataset.v; saveMDraft(); renderMatchTop(); };
  $('#mAll').onclick = e => { const b = e.target.closest('button'); if (!b) return; md.alliance = b.dataset.v; saveMDraft(); renderMatchTop(); };
  function renderMatchTop() {
    $$('#mType button').forEach(b => b.classList.toggle('on', b.dataset.v === md.mtype));
    $$('#mAll button').forEach(b => b.classList.toggle('on', b.dataset.v === md.alliance));
  }
  $('#mJump').onclick = e => { const b = e.target.closest('button'); if (b) $('#sec-' + b.dataset.s).scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  $('#mClear').onclick = () => { if (!confirm('Clear this form? Answers that are not saved will be lost.')) return; md = blankMatch(md); saveMDraft(); offClear(); renderMatch(); };
  $('#mSave').onclick = () => {
    if (!/^\d{1,6}$/.test(md.team)) { toast('Enter the team number', true); $('#mTeam').focus(); return; }
    if (!/^\d{1,4}$/.test(md.match)) { toast('Enter the match number', true); $('#mNum').focus(); return; }
    const old = md.id && recs[md.id];
    if (old && !old.del && !canEdit(old)) { toast('This form is editing another scout\'s entry. Press Clear to start your own.', true); return; }
    const rec = { id: md.id || newId('m'), kind: 'm', team: md.team, teamName: md.teamName || (names[md.team] || {}).name || '', match: +md.match, mtype: md.mtype, alliance: md.alliance, scout: old ? old.scout : who(), by: old ? old.by || '' : me.team, region: old ? old.region || me.region : me.region, dev: old ? old.dev || devId : devId, a: { ...md.a }, at: old ? old.at : Date.now() };
    const sent = commit(rec);
    toast(`Saved · ${rec.team} in ${rec.mtype === 'p' ? 'P' : 'Q'}${rec.match}` + (sent ? ` · sent to ${sent} relay${sent > 1 ? 's' : ''}` : (room ? ' · will sync when online' : ' on this device')));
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
    if (!canEdit(r)) { toast('This entry cannot be changed', true); return; }
    md = { id: r.id, team: r.team, teamName: r.teamName, match: String(r.match), mtype: r.mtype, alliance: r.alliance, a: { ...r.a } };
    saveMDraft(); closeSheet(); offClear(); go('match'); renderMatch();
    toast(`Editing ${r.team} · ${r.mtype === 'p' ? 'P' : 'Q'}${r.match}`);
  }
  renderMatch();

  /* ================= PIT ================= */
  let pd = load('pdraft', null) || blankPit();
  function blankPit() { return { team: '', teamName: '', loc: '', a: {}, photo: '', autos: [], quick: true }; }
  const savePDraft = () => save('pdraft', pd);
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
    const ex = recs['p-' + team];
    if (ex && !ex.del) { pd = { team, teamName: ex.teamName, loc: ex.loc || '', a: { ...ex.a }, photo: ex.photo || '', autos: JSON.parse(JSON.stringify(ex.autos || [])), quick: pd.quick }; selAuto = 0; savePDraft(); renderPit(); toast(`Loaded saved pit data for ${team}`); return true; }
    return false;
  }
  $('#pTeam').addEventListener('input', e => {
    const t = e.target.value.trim(); pd.team = t; savePDraft();
    if (/^\d{2,6}$/.test(t) && recs['p-' + t] && !recs['p-' + t].del) loadPitFor(t); else { $('#pSaved').hidden = true; }
  });
  teamInput($('#pTeam'), $('#pWho'), v => { if (v) { pd.teamName = v.name; pd.loc = v.loc; $('#pName').value = v.name; savePDraft(); } });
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
    if (!/^\d{1,6}$/.test(pd.team)) { toast('Enter the team number', true); $('#pTeam').focus(); return; }
    const oldP = recs['p-' + pd.team], rec = { id: 'p-' + pd.team, kind: 'p', team: pd.team, teamName: pd.teamName, loc: pd.loc, scout: who(), by: me.team, region: (oldP && !oldP.del && oldP.region) || me.region, dev: devId, a: { ...pd.a }, photo: pd.photo, autos: pd.autos };
    if (JSON.stringify(rec).length > 400000) { toast('Too big to sync: remove the photo or shorten the code', true); return; }
    const sent = commit(rec);
    toast(`Pit data saved for ${rec.team}` + (sent ? ` · sent to ${sent} relay${sent > 1 ? 's' : ''}` : (room ? ' · will sync when online' : ' on this device')));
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
    if (a.kind === 'draw') $('#aMsg').textContent = (a.pts || []).length ? `${a.pts.length} points` : 'Tap the field to place the start point, then each place the robot drives to.';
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

  /* ================= TEAMS ================= */
  function stats(reg = 'All', strict) {
    const T = {}, inR = r => reg === 'All' || r.region === reg;
    const get = (team, name) => T[team] || (T[team] = { team, name: name || (names[team] || {}).name || '', m: [] });
    for (const r of live('m').filter(inR)) { const t = get(r.team, r.teamName); t.m.push(r); if (r.teamName) t.name = r.teamName; }
    for (const p of live('p').filter(inR)) { const t = get(p.team, p.teamName); t.pit = p; if (!t.name) t.name = p.teamName; }
    const avg = (m, f) => { const v = m.map(f).filter(x => x != null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
    const pct = (m, k, yes = 'Yes') => { const v = m.map(r => r.a[k]).filter(x => x !== undefined); return v.length ? 100 * v.filter(x => x === yes).length / v.length : null; };
    return Object.values(T).map(t => {
      const m = t.m;
      const total = r => num(r.a.xContrib) ?? ((num(r.a.aPts) ?? num(r.a.tPts) ?? num(r.a.ePts)) == null ? null : (num(r.a.aPts) || 0) + (num(r.a.tPts) || 0) + (num(r.a.ePts) || 0));
      return {
        ...t, name: t.name, n: m.length,
        auto: avg(m, r => num(r.a.aPts)), tele: avg(m, r => num(r.a.tPts)), end: avg(m, r => num(r.a.ePts)), total: avg(m, total),
        best: m.length ? Math.max(...m.map(total).filter(x => x != null), -1) : null,
        cycles: avg(m, r => num(r.a.tCycles)),
        fouls: avg(m, r => r.a.fAny === 'No' ? 0 : (num(r.a.fMinor) == null && num(r.a.fMajor) == null ? null : (num(r.a.fMinor) || 0) + (num(r.a.fMajor) || 0))),
        autoOk: pct(m, 'aRoutine'), endOk: pct(m, 'eDone'), partner: pct(m, 'xPartner'),
        wins: m.filter(r => r.a.xResult === 'Win').length,
      };
    });
  }
  const SORTS = { total: 'Avg contribution', auto: 'Avg AUTO', tele: 'Avg TeleOp', end: 'Avg Endgame', cycles: 'Avg cycles', partner: 'Want as partner', n: 'Matches scouted', team: 'Team number' };
  $('#tSort').innerHTML = Object.entries(SORTS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  $('#tSort').value = load('sort', 'total');
  $('#tSort').onchange = () => { save('sort', $('#tSort').value); renderTeams(); };
  $('#tFind').oninput = renderTeams;
  let treg = 'All';
  $('#tReg').onclick = e => { const b = e.target.closest('button'); if (!b) return; treg = b.dataset.v; renderTeams(); };
  function renderTeams() {
    const box = $('#tList'); if ($('#v-teams').hidden) return;
    const k = $('#tSort').value, f = $('#tFind').value.trim().toLowerCase();
    const ev = events(); if (treg !== 'All' && !ev.includes(treg)) treg = 'All';
    $('#tReg').hidden = ev.length < 2;
    $('#tReg').innerHTML = ['All', ...ev].map(r => `<button type="button" data-v="${esc(r)}" class="${r === treg ? 'on' : ''}">${r === 'All' ? 'All events' : esc(r)}</button>`).join('');
    const all = stats(treg), inR = r => treg === 'All' || r.region === treg;
    let L = all.filter(t => !f || t.team.includes(f) || (t.name || '').toLowerCase().includes(f));
    L.sort((a, b) => k === 'team' ? +a.team - +b.team : ((b[k] ?? -1) - (a[k] ?? -1)) || (+a.team - +b.team));
    const lm = live('m').filter(inR), lp = live('p').filter(inR);
    $('#tHead').innerHTML = [[all.length, 'Teams'], [lm.length, 'Matches scouted'], [lp.length, 'Pit interviews'], [new Set([...lm, ...lp].map(r => r.scout)).size, 'Scouts']].map(([v, l]) => `<div class="tile"><b>${v}</b><span>${l}</span></div>`).join('');
    if (!L.length) { box.innerHTML = `<div class="empty"><div class="hex"></div><p>${f ? 'No team matches that search.' : 'No scouting data yet. Save a match or a pit interview and it shows up here on every device.'}</p></div>`; return; }
    box.innerHTML = L.map((t, i) => `<button class="team${t.team === me.team ? ' us' : ''}" data-t="${esc(t.team)}">
      <div class="rk">${k === 'team' ? '' : i + 1}</div>
      <div class="tn"><b>${esc(t.team)}${t.team === me.team ? ' <em>US</em>' : ''}</b><span>${esc(t.name || '—')}</span>
        <div class="tags">${t.n ? `<i>${t.n} match${t.n > 1 ? 'es' : ''}</i>` : ''}${events().filter(r => t.m.some(x => x.region === r)).map(r => `<i>${esc(r)}</i>`).join('')}${t.pit ? '<i class="g">Pit</i>' : ''}${t.pit && (t.pit.autos || []).length ? `<i class="y">${t.pit.autos.length} auto${t.pit.autos.length > 1 ? 's' : ''}</i>` : ''}${t.pit && t.pit.photo ? '<i>Photo</i>' : ''}</div></div>
      <div class="ts"><div><b>${fmt(t.total)}</b><span>avg</span></div><div><b>${fmt(t.auto)}</b><span>auto</span></div><div><b>${fmt(t.tele)}</b><span>tele</span></div><div><b>${fmt(t.end)}</b><span>end</span></div><div><b>${t.partner == null ? '–' : Math.round(t.partner) + '%'}</b><span>pick</span></div></div>
    </button>`).join('');
  }
  $('#tList').onclick = e => { const b = e.target.closest('.team'); if (b) openTeam(b.dataset.t); };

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
    const ms = t.m.slice().sort((a, b) => String(a.region || '').localeCompare(String(b.region || '')) || (a.mtype === b.mtype ? a.match - b.match : a.mtype === 'q' ? -1 : 1));
    const evs = events().map(r => [r, stats(r, true).find(x => x.team === team)]).filter(([, x]) => x && x.n);
    const byEvent = evs.length ? `<h3 class="d">By event</h3><div class="tablewrap"><table class="cmpt"><thead><tr><th>Event</th><th>Matches</th><th>Avg</th><th>Auto</th><th>Tele</th><th>End</th></tr></thead><tbody>${[...evs, ...(evs.length > 1 ? [['Combined', t]] : [])].map(([r, x]) => `<tr><td><b>${esc(r)}</b></td><td>${x.n}</td><td>${fmt(x.total)}</td><td>${fmt(x.auto)}</td><td>${fmt(x.tele)}</td><td>${fmt(x.end)}</td></tr>`).join('')}</tbody></table></div>` : '';
    $('#sheetBody').innerHTML = `
      <div class="sh-head">${p && p.photo ? `<img src="${p.photo}" alt="Robot photo of ${esc(team)}">` : `<div class="nophoto">${logoHtml(team, t.name)}</div>`}
        <div><div class="d big">${esc(team)}</div><div class="nm">${esc(t.name || '—')}</div><div class="mut">${esc((p && p.loc) || n.loc || '')}</div>
        <button class="ghost sm" data-act="off">Official results</button> <a class="link" href="https://ftcscout.org/teams/${esc(team)}" target="_blank" rel="noopener">FTCScout page ↗</a></div>
        <button class="x" data-x="close" aria-label="Close">×</button></div>
      <div class="tiles">${[[fmt(t.total), 'Avg contribution'], [fmt(t.auto), 'Avg AUTO'], [fmt(t.tele), 'Avg TeleOp'], [fmt(t.end), 'Avg Endgame'], [fmt(t.cycles), 'Avg cycles'], [fmt(t.fouls), 'Fouls / match'], [t.autoOk == null ? '–' : Math.round(t.autoOk) + '%', 'Auto done'], [t.partner == null ? '–' : Math.round(t.partner) + '%', 'Want as partner']].map(([v, l]) => `<div class="tile"><b>${v}</b><span>${l}</span></div>`).join('')}</div>
      ${byEvent}
      ${p && (p.autos || []).length ? `<h3 class="d">Autos</h3><div class="chips wrap" id="shAutos">${p.autos.map((a, i) => `<button type="button" data-i="${i}" class="${i ? '' : 'on'}">${esc(a.name)}</button>`).join('')}</div>
        <div class="fieldwrap"><canvas id="shField"></canvas></div><div class="row"><button class="pri" id="shPlay">▶ Run auto</button><span class="mut" id="shTime"></span></div><p class="mut" id="shNote"></p>` : ''}
      <h3 class="d">Pit interview</h3>
      ${p ? `<p class="mut">By ${esc(p.scout || '?')}${reg(p)} · ${esc(when(p.upd))}</p>${answersHtml(PIT, p.a)}<div class="row"><button class="ghost" data-act="pedit">Edit pit data</button>${canEdit(p) ? '<button class="ghost bad" data-act="pdel">Delete pit data</button>' : ''}</div>` : '<p class="mut">Not pit scouted yet.</p>'}
      <h3 class="d">Matches</h3>
      ${ms.length ? ms.map(r => `<details class="mrow"><summary><b>${r.mtype === 'p' ? 'P' : 'Q'}${r.match}</b><i class="al ${r.alliance}">${esc(r.alliance)}</i><span>${fmt(num(r.a.xContrib))} pts · ${esc(r.a.xResult || '')}</span><small>${esc(r.scout || '')}${reg(r)}</small></summary>${answersHtml(MATCH, r.a)}${canEdit(r) ? `<div class="row"><button class="ghost" data-act="medit" data-id="${r.id}">Edit</button><button class="ghost bad" data-act="mdel" data-id="${r.id}">Delete</button></div>` : ''}</details>`).join('') : '<p class="mut">No matches scouted yet.</p>'}`;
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
      if (act === 'off') { closeSheet(); go('official'); results.show(team); }
      if (act === 'medit') editMatch(b.dataset.id);
      if (act === 'mdel' && confirm('Delete this match entry on every device in the room?')) { commit({ id: b.dataset.id, kind: 'm', del: 1 }); toast('Match entry deleted'); if (stats().find(x => x.team === team)) openTeam(team); else closeSheet(); }
      if (act === 'pedit') { closeSheet(); go('pit'); loadPitFor(team); }
      if (act === 'pdel' && confirm('Delete this pit interview (and its autos and photo) on every device in the room?')) { commit({ id: 'p-' + team, kind: 'p', del: 1 }); toast('Pit data deleted'); if (stats().find(x => x.team === team)) openTeam(team); else closeSheet(); }
    };
  }

  /* ================= US (show other teams our autos and stats) ================= */
  const usView = fieldView($('#uField'));
  const cmpView = fieldView($('#cField'));
  let uSel = 0, ftcStats, usT = me.team;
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
    $('#uPick').hidden = !!usT; $('#uAll').hidden = !usT; if (!usT) return;
    const mine = true;
    $('#uKick').textContent = 'Team ' + usT;
    const uname = (p && p.teamName) || sisName(usT) || n.name || usT;
    $('#uName').textContent = uname;
    $('#uLoc').textContent = (p && p.loc) || n.loc || '';
    $('#uPhoto').innerHTML = logoHtml(usT, uname) + (p && p.photo ? `<img src="${p.photo}" alt="${esc(uname)} robot">` : '');
    $('#uNone').hidden = !!p || !mine;
    $('#uEdit').hidden = !mine;
    const a = p ? p.a : {};
    const tiles = UROWS.filter(([k]) => a[k] !== undefined).map(([k, l]) => [unitOf(PQ[k], a[k]), l]);
    if (st && st.n) tiles.push([fmt(st.total), `Scouted avg (${st.n} match${st.n > 1 ? 'es' : ''})`]);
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
    const code = $('#uSrc').value.trim(), rrRot = +$('#uRot').value;
    if (!remove) {
      if (!code) { toast('Paste the auto code first', true); return; }
      const t = timelineOf({ kind: 'code', code, rrRot });
      if (!t.parsed || !t.parsed.chains.length) { $('#uMsg').textContent = 'Could not read a path in this code. Check it is Pedro Pathing or Road Runner code.'; return; }
    } else if (!confirm(`Remove the ${it.slot.name} auto for ${usT}?`)) return;
    const p = pitOf(usT);
    const rec = p ? JSON.parse(JSON.stringify(p)) : { id: 'p-' + usT, kind: 'p', team: usT, teamName: sisName(usT), loc: '', scout: who(), by: me.team, region: me.region, dev: devId, a: {}, photo: '', autos: [] };
    rec.autos = (rec.autos || []).filter(x => x.slot !== it.slot.k);
    if (!remove) rec.autos.push({ ...(it.auto || { id: newId('a'), notes: '' }), slot: it.slot.k, name: it.slot.name, kind: 'code', alliance: it.slot.al, code, rrRot, pts: [] });
    if (JSON.stringify(rec).length > 400000) { toast('Too big to sync: shorten the code', true); return; }
    const sent = commit(rec);
    toast(`${it.slot.name} auto ${remove ? 'removed' : 'saved'} for ${usT}` + (sent ? ` · sent to ${sent} relay${sent > 1 ? 's' : ''}` : (room ? ' · will sync when online' : ' on this device')));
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

  usView.onTime = (t, d) => { $('#uPlay').textContent = t == null ? '▶ Run our auto' : '■ Stop'; $('#uTime').textContent = t == null ? (d ? '' : `about ${usView.duration().toFixed(1)} s`) : `${t.toFixed(1)} / ${d.toFixed(1)} s · ${usView.doing(t)}`; };
  $('#uPlay').onclick = () => usView.playing() ? usView.stop() : (usView.play() || toast('No auto to run yet', true));
  $('#uEdit').onclick = () => { go('pit'); if (!loadPitFor(usT)) { pd = { ...blankPit(), team: usT, quick: false }; savePDraft(); renderPit(); lookup(usT).then(v => { if (v && pd.team === usT) { pd.teamName = v.name; pd.loc = v.loc; savePDraft(); renderPit(); } }); } };
  $('#uPresent').onclick = () => {
    const on = !document.body.classList.contains('present');
    document.body.classList.toggle('present', on);
    $('#uPresent').textContent = on ? 'Exit present' : 'Present full screen';
    if (on && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    scrollTo({ top: 0 }); usView.refresh(); cmpView.refresh();
  };
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('present')) $('#uPresent').click(); });
  function loadFtc() { const t = usT; if (!t) return; fetch(`https://api.ftcscout.org/rest/v1/teams/${t}/quick-stats?season=2026`).then(r => r.ok ? r.json() : null).then(j => { if (j && j.tot && j.count && t === usT) { ftcStats = j; renderUs(); } }).catch(() => {}); }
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

  /* ================= DATA: everything scouted on this device or in the room, with every answer ================= */
  let yWho = 'all', yKind = 'all', yView = 'list', yReg = 'All'; const yOpened = new Set();
  const isMine = r => r.dev === devId;
  const yWHO = [['all', 'Everyone', () => true], ['me', 'This device', isMine]];
  const yIn = r => yReg === 'All' || evOf(r) === yReg;
  $('#yReg').onchange = () => { yReg = $('#yReg').value; renderMine(); };
  const yMatch = r => (r.mtype === 'p' ? 'P' : 'Q') + r.match;
  const yAll = () => Object.values(recs).filter(r => !r.del && (r.kind === 'm' || r.kind === 'p'));
  const evOf = r => r.region || 'No event name';
  function yShown(kind = yKind) {
    const f = $('#yFind').value.trim().toLowerCase(), own = yWHO.find(w => w[0] === yWho)[2];
    return yAll().filter(r => own(r) && yIn(r) && (kind === 'all' || r.kind === kind) && (!f || [r.team, r.teamName, r.scout, r.region, r.by, sisName(r.by), r.kind === 'm' ? yMatch(r) : 'pit'].some(x => String(x ?? '').toLowerCase().includes(f)))).sort((a, b) => b.upd - a.upd);
  }
  function renderMine() {
    if ($('#v-data').hidden) return;
    const evs = [...new Set(yAll().map(evOf))].sort(); if (yReg !== 'All' && !evs.includes(yReg)) yReg = 'All';
    $('#yReg').hidden = evs.length < 2; $('#yReg').innerHTML = ['All', ...evs].map(r => `<option value="${esc(r)}"${r === yReg ? ' selected' : ''}>${r === 'All' ? 'All events' : esc(r)}</option>`).join('');
    $('#yWho').hidden = !room && yAll().every(isMine); if ($('#yWho').hidden) yWho = 'all';
    const all = yAll().filter(yIn), L = yShown(), M = L.filter(r => r.kind === 'm'), P = L.filter(r => r.kind === 'p');
    $('#yWho').innerHTML = yWHO.map(([k, t, f]) => `<button type="button" data-v="${k}" class="${k === yWho ? 'on' : ''}">${t} · ${all.filter(f).length}</button>`).join('');
    $$('#yKind button').forEach(b => b.classList.toggle('on', b.dataset.v === yKind)); $$('#yView button').forEach(b => b.classList.toggle('on', b.dataset.v === yView));
    $('#yCount').textContent = `${L.length} entr${L.length === 1 ? 'y' : 'ies'}`;
    const pts = M.map(r => num((r.a || {}).xContrib)).filter(v => v != null);
    $('#yTiles').innerHTML = [[M.length, 'Matches'], [P.length, 'Pit interviews'], [new Set(L.map(r => String(r.team))).size, 'Teams'], [pts.length ? fmt(pts.reduce((a, b) => a + b, 0) / pts.length) : '–', 'Avg contribution']].map(([v, t]) => `<div class="tile"><b>${v}</b><span>${t}</span></div>`).join('');
    $('#yOpen').hidden = yView === 'table' || !L.length; $('#yMcsv').hidden = !M.length; $('#yPcsv').hidden = !P.length;
    $('#yOpen').textContent = L.length && L.every(r => yOpened.has(r.id)) ? 'Close all' : 'Open all';
    if (!L.length) { $('#yList').innerHTML = `<div class="empty"><div class="hex"></div><p>${!yAll().length ? 'Nothing scouted yet. Save a match or a pit interview and it shows up here.' : 'Nothing matches.'}</p></div>`; return; }
    const who = r => `${esc(r.scout || '?')}${r.by ? ' · ' + esc(sisName(r.by) || r.by) : ''}${r.region ? ' · ' + esc(r.region) : ''}`;
    if (yView === 'table') {
      const box = $('#yList'), at = $$('.tablewrap', box).map(t => t.scrollLeft);
      const tab = (title, R, groups, extra) => { if (!R.length) return ''; const qs = allQs(groups).filter(q => R.some(r => (r.a || {})[q.id] !== undefined && r.a[q.id] !== ''));
        return `<h3>${title}</h3><div class="tablewrap" tabindex="0"><table class="cmpt adt"><thead><tr><th>Team</th>${extra ? '<th>Match</th><th>Alliance</th>' : ''}<th>Scout</th><th>Saved</th>${qs.map(q => `<th>${esc(q.t)}</th>`).join('')}</tr></thead><tbody>${R.map(r => `<tr><td><b>${esc(r.team)}</b><br><small>${esc(r.teamName || '')}</small></td>${extra ? `<td>${esc(yMatch(r))}</td><td>${esc(r.alliance || '')}</td>` : ''}<td>${who(r)}</td><td>${esc(when(r.upd))}</td>${qs.map(q => `<td>${esc((r.a || {})[q.id] ?? '') || '–'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; };
      box.innerHTML = tab('Matches', M, MATCH, true) + tab('Pit interviews', P, PIT, false); $$('.tablewrap', box).forEach((t, i) => { t.scrollLeft = at[i] || 0; }); return;
    }
    $('#yList').innerHTML = L.map(r => { const m = r.kind === 'm', a = r.a || {}, n = Object.values(a).filter(v => v !== '').length;
      return `<details class="mrow yrow" data-id="${esc(r.id)}"${yOpened.has(r.id) ? ' open' : ''}><summary><b>${m ? esc(yMatch(r)) : 'Pit'}</b>${m ? `<i class="al ${r.alliance === 'blue' ? 'blue' : 'red'}">${esc(r.alliance)}</i>` : ''}<span><strong>${esc(r.team)}</strong> ${esc(r.teamName || '')}${m ? ` · ${fmt(num(a.xContrib))} pts${a.xResult ? ' · ' + esc(a.xResult) : ''}` : ` · ${n} answer${n === 1 ? '' : 's'}`}</span><small>${who(r)}<br>${esc(when(r.upd))}</small></summary>
        ${!m && r.photo ? `<img src="${r.photo}" alt="Robot of team ${esc(r.team)}" loading="lazy">` : ''}${answersHtml(m ? MATCH : PIT, a)}${!m && (r.autos || []).length ? `<h4>Autos</h4><p>${r.autos.map(x => esc(x.name)).join(' · ')}</p>` : ''}
        <div class="row wrap"><button class="ghost" type="button" data-y="team">Open team ${esc(r.team)}</button><button class="ghost" type="button" data-y="edit">Edit</button><button class="ghost bad" type="button" data-y="del">Delete</button></div></details>`; }).join('');
  }
  const yPick = (sel, set) => { $(sel).onclick = e => { const b = e.target.closest('button'); if (b) { set(b.dataset.v); renderMine(); } }; };
  yPick('#yWho', v => { yWho = v; }); yPick('#yKind', v => { yKind = v; }); yPick('#yView', v => { yView = v; });
  $('#yFind').oninput = () => renderMine();
  $('#yList').addEventListener('toggle', e => { const id = e.target.dataset && e.target.dataset.id; if (!id || !e.target.isConnected) return; yOpened[e.target.open ? 'add' : 'delete'](id); $('#yOpen').textContent = yShown().every(r => yOpened.has(r.id)) ? 'Close all' : 'Open all'; }, true);
  $('#yOpen').onclick = () => { const L = yShown(), shut = L.every(r => yOpened.has(r.id)); L.forEach(r => yOpened[shut ? 'delete' : 'add'](r.id)); renderMine(); };
  $('#yList').onclick = e => {
    const b = e.target.closest('[data-y]'), r = b && recs[b.closest('.yrow').dataset.id]; if (!r) return;
    if (b.dataset.y === 'team') openTeam(String(r.team));
    if (b.dataset.y === 'edit') { if (r.kind === 'm') editMatch(r.id); else { go('pit'); loadPitFor(r.team); } }
    if (b.dataset.y === 'del' && confirm(`Delete this ${r.kind === 'm' ? 'match entry' : 'pit interview'}${room ? ' on every device in the room' : ''}?`)) { commit({ id: r.id, kind: r.kind, del: 1 }); toast('Deleted'); renderMine(); }
  };
  $('#yMcsv').onclick = () => matchCsv(yShown('m')); $('#yPcsv').onclick = () => pitCsv(yShown('p'));

  /* ================= SYNC & DATA ================= */
  function renderSync() {
    $('#sSolo').hidden = !!room; $('#sRoom').hidden = !room;
    $('#sCode').textContent = room;
    $('#sRelays').textContent = !room ? '' : up ? `${up} of 3 relays connected` : 'Not connected. Entries are saved here and sent when you are back online.';
    $('#sPeers').innerHTML = peers.length ? peers.map(p => `<li class="${p.me ? 'me' : ''}"><span class="dot"></span>${esc(p.n || 'Scout')}${p.team ? ` <small>${esc(p.team)}</small>` : ''}${p.me ? ' <small>(this device)</small>' : ''}</li>`).join('') : '<li class="mut">Waiting for the relays…</li>';
    $('#sCounts').textContent = `${live('m').length} match entries · ${live('p').length} pit interviews on this device`;
  }
  /* who you are: all optional, only shown next to the entries you save */
  $('#iName').value = me.name; $('#iTeam').value = me.team; $('#iEvent').value = me.region;
  let infoT;
  function setTeam(v) { v = String(v).replace(/\D/g, '').slice(0, 6); if (v === me.team) return; me.team = v; usT = v; uSel = 0; ftcStats = null; $('#cOurs').value = ''; save('me', me); $('#iTeam').value = v; paintMe(); loadFtc(); renderUs(); renderTeams(); if (v.length > 1) lookup(v).then(() => { paintMe(); renderUs(); }); }
  const info = () => { me.name = $('#iName').value.trim().slice(0, 40); me.region = $('#iEvent').value.trim().slice(0, 40); save('me', me); paintMe(); clearTimeout(infoT); infoT = setTimeout(() => { setTeam($('#iTeam').value); sync && sync.hello(); }, 500); };
  ['#iName', '#iTeam', '#iEvent'].forEach(k => $(k).addEventListener('input', info));
  $('#uGo').onsubmit = e => { e.preventDefault(); const v = $('#uNum').value.trim(); if (/^\d{1,6}$/.test(v)) setTeam(v); else toast('Enter your team number', true); };
  $('#uChange').onclick = () => { setTeam(''); $('#uNum').focus(); };
  /* rooms */
  const bringQ = () => { const n = live('m').length + live('p').length; return !!n && confirm(`Add the ${n} entr${n === 1 ? 'y' : 'ies'} saved on this device to the room too?\n\nOK = add them. Cancel = keep them only on this device.`); };
  $('#rNew').onclick = () => { setRoom(newRoom(), true); toast('Room made. Everything on this device is in it too.'); };
  $('#rAgain').onclick = () => { if (!confirm('Make a new code? Everything here is copied to the new room. Then type the new code on your other devices. The old room still works for anyone who has the old code.')) return; setRoom(newRoom(), true); toast('New code made. Your entries are in the new room.'); };
  function join(code) { if (!okRoom(code)) { toast('A room code has 8 letters and numbers', true); return; } if (code === room) return; setRoom(code, !room && bringQ()); toast('Joined room ' + code); }
  $('#rJoin').onsubmit = e => { e.preventDefault(); const v = $('#rIn').value, m = /room=([a-z0-9]{8})/i.exec(v) || /code:\s*([a-z0-9]{8})/i.exec(v); join(cleanRoom(m ? m[1] : v)); /* the whole copied message or link works too */ $('#rIn').value = ''; };
  $('#rLeave').onclick = () => { if (!confirm('Leave this room? Its entries stay in the room, and a copy stays in this browser. To come back, type the code again.')) return; setRoom('', true); toast('You left the room. Your entries are still on this device.'); };
  $('#rLink').onclick = async () => { const u = `Room code: ${room}\nOpen the scouter: ${location.origin + location.pathname}#room=${room}`; try { await navigator.clipboard.writeText(u); toast(`Copied the code ${room} and the link. Send it only to your team.`); } catch (e) { prompt('Copy this:', u.replace('\n', ' · ')); } };
  const dl = (name, text, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  const csvCell = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const stamp = () => new Date().toISOString().slice(0, 10);
  function matchCsv(L) {
    const qs = allQs(MATCH); L.sort((a, b) => a.match - b.match);
    if (!L.length) { toast('No match entries yet', true); return; }
    const rows = [['Team', 'Team name', 'Match', 'Type', 'Alliance', 'Scout', 'Scout team', 'Region', 'Saved', ...qs.map(q => q.t)], ...L.map(r => [r.team, r.teamName, r.match, r.mtype === 'p' ? 'Playoff' : 'Qual', r.alliance, r.scout, r.by || '', r.region || '', new Date(r.upd).toISOString(), ...qs.map(q => r.a[q.id] ?? '')])];
    dl(`gforce-biobuzz-matches-${stamp()}.csv`, rows.map(r => r.map(csvCell).join(',')).join('\n'), 'text/csv'); toast('Match CSV downloaded');
  }
  function pitCsv(L) {
    const qs = allQs(PIT); L.sort((a, b) => +a.team - +b.team);
    if (!L.length) { toast('No pit interviews yet', true); return; }
    const rows = [['Team', 'Team name', 'Location', 'Scout', 'Scout team', 'Region', 'Saved', 'Autos', ...qs.map(q => q.t)], ...L.map(r => [r.team, r.teamName, r.loc, r.scout, r.by || '', r.region || '', new Date(r.upd).toISOString(), (r.autos || []).map(a => a.name).join(' | '), ...qs.map(q => r.a[q.id] ?? '')])];
    dl(`gforce-biobuzz-pit-${stamp()}.csv`, rows.map(r => r.map(csvCell).join(',')).join('\n'), 'text/csv'); toast('Pit CSV downloaded');
  }
  $('#xMatch').onclick = () => matchCsv(live('m')); $('#xPit').onclick = () => pitCsv(live('p'));
  $('#xJson').onclick = () => { dl(`gforce-biobuzz-scouting-${stamp()}.json`, JSON.stringify({ app: 'gforce-scouter', season: 'biobuzz', saved: Date.now(), recs: Object.values(recs) }), 'application/json'); toast('Backup downloaded'); };
  $('#xImport').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const j = JSON.parse(await f.text()); let n = 0;
      for (const r of (j.recs || [])) if (merge(r)) { sync && sync.put(recs[r.id]); n++; }
      save(RKEY(room), recs); toast(`${n} entr${n === 1 ? 'y' : 'ies'} added or updated`); renderSync(); renderTeams(); renderMine();
    } catch (err) { toast('That file is not a scouter backup', true); }
  };
  $('#xWipe').onclick = () => {
    if (!confirm(room ? 'Leave the room and remove its entries from THIS device? The other devices and the relays keep their copies.' : 'Remove all scouting data from this device? Download a backup first if you need it. This cannot be undone.')) return;
    for (const k of Object.keys(recs)) delete recs[k];
    clearTimeout(saveT); save(RKEY(room), recs); if (room) setRoom('', false);
    renderSync(); renderTeams(); renderMine(); renderUs(); toast('This device\'s copy was cleared');
  };
  const t0 = sessionStorage.getItem(LS + 'tab') || 'match';
  go(['match', 'pit', 'teams', 'data', 'official', 'us', 'sync'].includes(t0) ? t0 : 'match');
  if (okRoom(HASH) && HASH !== room && confirm(`Join scouting room ${HASH}?`)) { join(HASH); go('sync'); }
}
