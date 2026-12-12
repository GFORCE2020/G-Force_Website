// app.js — G-FORCE Scout for BIOBUZZ (2026–27). Match scouting and pit scouting by questions,
// team summaries, an auto map, and live sync between all scouting devices.
import { MATCH, PIT, QUICK, allQs } from './questions.js';
import { createSync } from './sync.js';
import { fieldView, compare } from './field.js';

const LS = 'gforce-scout:';
const GF = '19013';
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
} else {
  $('#app').hidden = false;
  main();
}

function main() {
  /* ---------- data ---------- */
  const recs = load('recs', {});
  const me = load('me', { name: '', room: 'gforce' });
  const names = load('names', {});
  const live = kind => Object.values(recs).filter(r => r.kind === kind && !r.del);
  let saveT;
  const persist = () => { clearTimeout(saveT); saveT = setTimeout(() => save('recs', recs), 150); };
  let viewT;
  const later = () => { clearTimeout(viewT); viewT = setTimeout(() => { renderTeams(); renderSync(); renderUs(); }, 250); };

  function merge(rec) {
    const old = recs[rec.id];
    if (old && (old.upd || 0) >= rec.upd) return false;
    recs[rec.id] = rec; persist(); later();
    return true;
  }
  function commit(rec) {
    rec.upd = Date.now(); recs[rec.id] = rec; save('recs', recs);
    const sent = sync ? sync.put(rec) : 0;
    later();
    return sent;
  }

  /* ---------- sync ---------- */
  let sync = null, up = 0, peers = [];
  function connect() {
    if (sync) sync.close();
    sync = createSync({
      room: me.room, name: me.name, all: () => Object.values(recs),
      onRecord: merge,
      onStatus: (u, n) => { up = u; status(n); },
      onPeers: p => { peers = p; status(3); renderSync(); },
    });
  }
  function status(n) {
    const others = peers.filter(p => !p.me).length;
    $('#net').className = 'net' + (up ? ' on' : '');
    $('#net span').innerHTML = up ? `Live<b class="long"> · ${up}/${n} relays</b> · ${others + 1} device${others ? 's' : ''}` : 'Offline<b class="long"> · saved here</b>';
  }
  connect();
  addEventListener('beforeunload', () => sync && sync.close());

  /* ---------- tabs ---------- */
  function go(tab) {
    $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    $$('.view').forEach(v => v.hidden = v.id !== 'v-' + tab);
    sessionStorage.setItem(LS + 'tab', tab);
    if (tab === 'teams') renderTeams();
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
    if (quick) box.innerHTML = `<section class="card qs"><h3><i>Q</i>Quick pit interview <small>15 questions · 2–3 minutes</small></h3>${QUICK.map((q, k) => qHtml(q, a, `${k + 1}. ${q.quickT || q.t}`)).join('')}</section>`;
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
    $('#mScout').value = me.name;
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
  $('#mScout').oninput = e => { me.name = e.target.value.trim(); save('me', me); sync && sync.setName(me.name); };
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
  $('#mClear').onclick = () => { if (!confirm('Clear this form? Answers that are not saved will be lost.')) return; md = blankMatch(md); saveMDraft(); renderMatch(); };
  $('#mSave').onclick = () => {
    if (!me.name) { toast('Type your scout name first', true); $('#mScout').focus(); return; }
    if (!/^\d{1,6}$/.test(md.team)) { toast('Enter the team number', true); $('#mTeam').focus(); return; }
    if (!/^\d{1,4}$/.test(md.match)) { toast('Enter the match number', true); $('#mNum').focus(); return; }
    const old = md.id && recs[md.id];
    const rec = { id: md.id || newId('m'), kind: 'm', team: md.team, teamName: md.teamName || (names[md.team] || {}).name || '', match: +md.match, mtype: md.mtype, alliance: md.alliance, scout: old ? old.scout : me.name, a: { ...md.a }, at: old ? old.at : Date.now() };
    const sent = commit(rec);
    toast(`Saved · ${rec.team} in ${rec.mtype === 'p' ? 'P' : 'Q'}${rec.match}` + (sent ? ` · sent to ${sent} relay${sent > 1 ? 's' : ''}` : ' · will sync when online'));
    md = blankMatch(md); saveMDraft(); renderMatch(); scrollTo({ top: 0, behavior: 'smooth' });
  };
  function editMatch(id) {
    const r = recs[id]; if (!r) return;
    md = { id: r.id, team: r.team, teamName: r.teamName, match: String(r.match), mtype: r.mtype, alliance: r.alliance, a: { ...r.a } };
    saveMDraft(); closeSheet(); go('match'); renderMatch();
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
    if (!me.name) { toast('Type your scout name first (Match tab or Sync tab)', true); return; }
    if (!/^\d{1,6}$/.test(pd.team)) { toast('Enter the team number', true); $('#pTeam').focus(); return; }
    const rec = { id: 'p-' + pd.team, kind: 'p', team: pd.team, teamName: pd.teamName, loc: pd.loc, scout: me.name, a: { ...pd.a }, photo: pd.photo, autos: pd.autos };
    if (JSON.stringify(rec).length > 400000) { toast('Too big to sync: remove the photo or shorten the code', true); return; }
    const sent = commit(rec);
    toast(`Pit data saved for ${rec.team}` + (sent ? ` · sent to ${sent} relay${sent > 1 ? 's' : ''}` : ' · will sync when online'));
    renderPit();
  };

  /* ---------- auto map ---------- */
  pitView = fieldView($('#pField'), { editable: true });
  pitView.onChange = () => { savePDraft(); autoInfo(); };
  pitView.onTime = (t, d) => { $('#aTime').textContent = t == null ? timeText() : `${t.toFixed(1)} / ${d.toFixed(1)} s`; $('#aPlay').textContent = t == null ? '▶ Run auto' : '■ Stop'; };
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
  $('#aFile').onchange = async e => {
    const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return;
    const txt = (await Promise.all(fs.map(f => f.text()))).join('\n\n');
    $('#aSrc').value = ($('#aSrc').value ? $('#aSrc').value + '\n\n' : '') + txt; $('#aRead').click();
  };
  $('#aDel').onclick = () => { if (!confirm(`Delete "${cur().name}"?`)) return; pd.autos.splice(selAuto, 1); selAuto = Math.max(0, selAuto - 1); savePDraft(); renderAutos(); };
  $('#aPlay').onclick = () => { if (pitView.playing()) pitView.stop(); else if (!pitView.play()) toast('Add at least two points (or read some code) first', true); };
  $('#aSpeed').oninput = e => { pitView.speed = +e.target.value; $('#aSpeedT').textContent = e.target.value + ' in/s'; pitView.refresh(); autoInfo(); };
  renderPit();

  /* ================= TEAMS ================= */
  function stats() {
    const T = {};
    const get = (team, name) => T[team] || (T[team] = { team, name: name || (names[team] || {}).name || '', m: [] });
    for (const r of live('m')) { const t = get(r.team, r.teamName); t.m.push(r); if (r.teamName) t.name = r.teamName; }
    for (const p of live('p')) { const t = get(p.team, p.teamName); t.pit = p; if (!t.name) t.name = p.teamName; }
    const avg = (m, f) => { const v = m.map(f).filter(x => x != null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
    const pct = (m, k, yes = 'Yes') => { const v = m.map(r => r.a[k]).filter(x => x !== undefined); return v.length ? 100 * v.filter(x => x === yes).length / v.length : null; };
    return Object.values(T).map(t => {
      const m = t.m;
      const total = r => num(r.a.xContrib) ?? ((num(r.a.aPts) ?? num(r.a.tPts) ?? num(r.a.ePts)) == null ? null : (num(r.a.aPts) || 0) + (num(r.a.tPts) || 0) + (num(r.a.ePts) || 0));
      return {
        ...t, n: m.length,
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
  function renderTeams() {
    const box = $('#tList'); if ($('#v-teams').hidden) return;
    const k = $('#tSort').value, f = $('#tFind').value.trim().toLowerCase();
    let L = stats().filter(t => !f || t.team.includes(f) || (t.name || '').toLowerCase().includes(f));
    L.sort((a, b) => k === 'team' ? +a.team - +b.team : ((b[k] ?? -1) - (a[k] ?? -1)) || (+a.team - +b.team));
    const mc = live('m').length, pc = live('p').length;
    $('#tHead').innerHTML = [[stats().length, 'Teams'], [mc, 'Matches scouted'], [pc, 'Pit interviews'], [new Set([...live('m'), ...live('p')].map(r => r.scout)).size, 'Scouts']].map(([v, l]) => `<div class="tile"><b>${v}</b><span>${l}</span></div>`).join('');
    if (!L.length) { box.innerHTML = `<div class="empty"><div class="hex"></div><p>${f ? 'No team matches that search.' : 'No scouting data yet. Save a match or a pit interview and it shows up here on every device.'}</p></div>`; return; }
    box.innerHTML = L.map((t, i) => `<button class="team${t.team === GF ? ' us' : ''}" data-t="${esc(t.team)}">
      <div class="rk">${k === 'team' ? '' : i + 1}</div>
      <div class="tn"><b>${esc(t.team)}${t.team === GF ? ' <em>G-FORCE</em>' : ''}</b><span>${esc(t.name || '—')}</span>
        <div class="tags">${t.n ? `<i>${t.n} match${t.n > 1 ? 'es' : ''}</i>` : ''}${t.pit ? '<i class="g">Pit</i>' : ''}${t.pit && (t.pit.autos || []).length ? `<i class="y">${t.pit.autos.length} auto${t.pit.autos.length > 1 ? 's' : ''}</i>` : ''}${t.pit && t.pit.photo ? '<i>Photo</i>' : ''}</div></div>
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
    const n = names[team] || {}, p = t.pit;
    const ms = t.m.slice().sort((a, b) => (a.mtype === b.mtype ? a.match - b.match : a.mtype === 'q' ? -1 : 1));
    $('#sheetBody').innerHTML = `
      <div class="sh-head">${p && p.photo ? `<img src="${p.photo}" alt="Robot photo of ${esc(team)}">` : '<div class="nophoto"><img src="logo.png" alt=""></div>'}
        <div><div class="d big">${esc(team)}</div><div class="nm">${esc(t.name || '—')}</div><div class="mut">${esc((p && p.loc) || n.loc || '')}</div>
        <a class="link" href="https://ftcscout.org/teams/${esc(team)}" target="_blank" rel="noopener">FTCScout page ↗</a></div>
        <button class="x" data-x="close" aria-label="Close">×</button></div>
      <div class="tiles">${[[fmt(t.total), 'Avg contribution'], [fmt(t.auto), 'Avg AUTO'], [fmt(t.tele), 'Avg TeleOp'], [fmt(t.end), 'Avg Endgame'], [fmt(t.cycles), 'Avg cycles'], [fmt(t.fouls), 'Fouls / match'], [t.autoOk == null ? '–' : Math.round(t.autoOk) + '%', 'Auto done'], [t.partner == null ? '–' : Math.round(t.partner) + '%', 'Want as partner']].map(([v, l]) => `<div class="tile"><b>${v}</b><span>${l}</span></div>`).join('')}</div>
      ${p && (p.autos || []).length ? `<h3 class="d">Autos</h3><div class="chips wrap" id="shAutos">${p.autos.map((a, i) => `<button type="button" data-i="${i}" class="${i ? '' : 'on'}">${esc(a.name)}</button>`).join('')}</div>
        <div class="fieldwrap"><canvas id="shField"></canvas></div><div class="row"><button class="pri" id="shPlay">▶ Run auto</button><span class="mut" id="shTime"></span></div><p class="mut" id="shNote"></p>` : ''}
      <h3 class="d">Pit interview</h3>
      ${p ? `<p class="mut">By ${esc(p.scout || '?')} · ${esc(when(p.upd))}</p>${answersHtml(PIT, p.a)}<div class="row"><button class="ghost" data-act="pedit">Edit pit data</button><button class="ghost bad" data-act="pdel">Delete pit data</button></div>` : '<p class="mut">Not pit scouted yet.</p>'}
      <h3 class="d">Matches</h3>
      ${ms.length ? ms.map(r => `<details class="mrow"><summary><b>${r.mtype === 'p' ? 'P' : 'Q'}${r.match}</b><i class="al ${r.alliance}">${esc(r.alliance)}</i><span>${fmt(num(r.a.xContrib))} pts · ${esc(r.a.xResult || '')}</span><small>${esc(r.scout || '')}</small></summary>${answersHtml(MATCH, r.a)}<div class="row"><button class="ghost" data-act="medit" data-id="${r.id}">Edit</button><button class="ghost bad" data-act="mdel" data-id="${r.id}">Delete</button></div></details>`).join('') : '<p class="mut">No matches scouted yet.</p>'}`;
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
      if (act === 'mdel' && confirm('Delete this match entry on every synced device?')) { commit({ id: b.dataset.id, kind: 'm', del: 1 }); toast('Match entry deleted'); openTeam(team); }
      if (act === 'pedit') { closeSheet(); go('pit'); loadPitFor(team); }
      if (act === 'pdel' && confirm('Delete this pit interview (and its autos and photo) on every synced device?')) { commit({ id: 'p-' + team, kind: 'p', del: 1 }); toast('Pit data deleted'); if (stats().find(x => x.team === team)) openTeam(team); else closeSheet(); }
    };
  }

  /* ================= US (show other teams our autos and stats) ================= */
  const usView = fieldView($('#uField'));
  const cmpView = fieldView($('#cField'));
  let uSel = 0, ftcStats;
  const pitOf = t => { const p = recs['p-' + t]; return p && !p.del ? p : null; };
  const statOf = t => stats().find(x => x.team === t) || null;
  const unitOf = (q, v) => v == null || v === '' ? '–' : `${v}${q && q.type === 'pct' ? '%' : q && q.unit === 's' ? ' s' : ''}`;
  const PQ = Object.fromEntries(allQs(PIT).map(q => [q.id, q]));
  const UROWS = [
    ['pa1', 'Max AUTO'], ['pa2', 'Avg AUTO'], ['pt1', 'Max TeleOp'], ['pt2', 'Avg TeleOp'], ['pt5', 'Cycles / match'], ['pt4', 'Cycle time'],
    ['ptHeld', 'Elements held'], ['peRate', 'Endgame success'], ['ps7', 'Best match'],
  ];
  const UFACTS = [['pa3', 'Better AUTO side'], ['pt7', 'Better collecting side'], ['ps1', 'Preferred start'], ['pt9', 'Most reliable strategy'], ['pe1', 'Endgame strategy'], ['ps4', 'Offense / defense'], ['ps2', 'Partner that suits us'], ['ps5', 'Backup plan']];

  function renderUs() {
    if ($('#v-us').hidden) return;
    const p = pitOf(GF), st = statOf(GF), n = names[GF] || {};
    $('#uName').textContent = (p && p.teamName) || n.name || 'G-Force';
    $('#uLoc').textContent = (p && p.loc) || n.loc || 'Mumbai, India';
    $('#uPhoto').innerHTML = p && p.photo ? `<img src="${p.photo}" alt="Our robot">` : '<img src="logo.png" alt="G-Force logo" class="lg">';
    $('#uNone').hidden = !!p;
    const a = p ? p.a : {};
    const tiles = UROWS.filter(([k]) => a[k] !== undefined).map(([k, l]) => [unitOf(PQ[k], a[k]), l]);
    if (st && st.n) tiles.push([fmt(st.total), `Scouted avg (${st.n} match${st.n > 1 ? 'es' : ''})`]);
    if (ftcStats && ftcStats.tot) tiles.push([fmt(ftcStats.tot.value), `FTCScout OPR · rank ${ftcStats.tot.rank}`]);
    $('#uStats').innerHTML = tiles.map(([v, l]) => `<div class="tile"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('') || '';
    $('#uFacts').innerHTML = UFACTS.filter(([k]) => a[k]).map(([k, l]) => `<div class="ans"><span>${esc(l)}</span><b>${esc(a[k])}</b></div>`).join('') || '<p class="mut">Answer our own pit interview (team 19013) to show our strategy here.</p>';
    const autos = (p && p.autos) || [];
    if (uSel >= autos.length) uSel = 0;
    $('#uAutos').innerHTML = autos.map((x, i) => `<button type="button" data-i="${i}" class="${i === uSel ? 'on' : ''}">${esc(x.name)}</button>`).join('') || '<span class="mut">No autos saved for 19013 yet.</span>';
    usView.set(autos[uSel] || null);
    $('#uNote').textContent = autos[uSel] ? (autos[uSel].notes || '') : '';
    $('#uTime').textContent = usView.duration() ? `about ${usView.duration().toFixed(1)} s` : '';
    renderCompat();
  }
  $('#uAutos').onclick = e => { const b = e.target.closest('button'); if (!b) return; uSel = +b.dataset.i; renderUs(); };
  usView.onTime = (t, d) => { $('#uPlay').textContent = t == null ? '▶ Run our auto' : '■ Stop'; $('#uTime').textContent = t == null ? (d ? '' : `about ${usView.duration().toFixed(1)} s`) : `${t.toFixed(1)} / ${d.toFixed(1)} s`; };
  $('#uPlay').onclick = () => usView.playing() ? usView.stop() : (usView.play() || toast('No auto to run yet', true));
  $('#uEdit').onclick = () => { go('pit'); if (!loadPitFor(GF)) { pd = { ...blankPit(), team: GF, quick: false }; savePDraft(); renderPit(); lookup(GF).then(v => { if (v && pd.team === GF) { pd.teamName = v.name; pd.loc = v.loc; savePDraft(); renderPit(); } }); } };
  $('#uPresent').onclick = () => {
    const on = !document.body.classList.contains('present');
    document.body.classList.toggle('present', on);
    $('#uPresent').textContent = on ? 'Exit present' : 'Present full screen';
    if (on && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    scrollTo({ top: 0 }); usView.refresh(); cmpView.refresh();
  };
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('present')) $('#uPresent').click(); });
  fetch(`https://api.ftcscout.org/rest/v1/teams/${GF}/quick-stats?season=2026`).then(r => r.ok ? r.json() : null).then(j => { if (j && j.tot && j.count) { ftcStats = j; renderUs(); } }).catch(() => {});

  /* ---------- compatibility check ---------- */
  function partners() { return stats().filter(t => t.team !== GF).sort((a, b) => +a.team - +b.team); }
  function renderCompat() {
    const sel = $('#cTeam'), keep = sel.value;
    const L = partners();
    sel.innerHTML = '<option value="">Pick a scouted team…</option>' + L.map(t => `<option value="${esc(t.team)}">${esc(t.team)} · ${esc(t.name || '')}${t.pit && (t.pit.autos || []).length ? ` · ${t.pit.autos.length} auto${t.pit.autos.length > 1 ? 's' : ''}` : ''}</option>`).join('');
    sel.value = L.some(t => t.team === keep) ? keep : '';
    fillAutoSel($('#cOurs'), (pitOf(GF) || {}).autos || [], 'Our auto');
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
    const ours = ((pitOf(GF) || {}).autos || [])[+$('#cOurs').value];
    const tp = team ? pitOf(team) : null, theirs = tp ? (tp.autos || [])[+$('#cTheirs').value] : null;
    const flip = !!(ours && theirs && $('#cSame').checked && ours.alliance !== theirs.alliance);
    cmpView.setMany([ours && { auto: ours, label: GF, col: '#d4ff1a' }, theirs && { auto: theirs, flip, label: team, col: '#ffc61a', dash: 1 }]);
    $('#cTable').innerHTML = team ? compareTable(team) : '';
    if (!team) { out.innerHTML = '<p class="mut">Pick a team you have pit scouted. Their autos come from their pit interview, ours from our own (team 19013).</p>'; return; }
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
        for (const [who, d] of [[GF, dA], [team, dB]]) if (d > 30) msgs.push(['warn', `${who}'s auto takes about ${d.toFixed(1)} s at this speed, longer than the 30 s AUTO.`]);
      }
      if (flip) msgs.push(['info', `Their auto was drawn for ${theirs.alliance}; it is shown turned around for ${ours.alliance}, the same alliance as ours.`]);
    }
    const ua = (pitOf(GF) || { a: {} }).a, ta = tp ? tp.a : {};
    if (ua.pa3 && ua.pa3 === ta.pa3 && ua.pa3 !== 'Both') msgs.push(['warn', `Both teams prefer the ${ua.pa3} side in AUTO.`]);
    else if (ua.pa3 && ta.pa3 && ua.pa3 !== ta.pa3) msgs.push(['good', `AUTO sides fit: we prefer ${ua.pa3}, they prefer ${ta.pa3}.`]);
    out.innerHTML = msgs.map(([k, m]) => `<p class="cmp ${k}">${esc(m)}</p>`).join('') + '<p class="fine">Both robots are run at the same constant speed from the start of AUTO, as 18 in squares. Real robots speed up, slow down and wait, so use this as a first check and then talk it through.</p>';
  }
  function compareTable(team) {
    const us = pitOf(GF), them = pitOf(team), su = statOf(GF), sth = statOf(team);
    const rows = [...UROWS, ...UFACTS.slice(0, 3), ['ps4', 'Offense / defense']].map(([k, l]) => [l, unitOf(PQ[k], us && us.a[k]), unitOf(PQ[k], them && them.a[k])]);
    rows.push(['Scouted avg contribution', su ? fmt(su.total) : '–', sth ? fmt(sth.total) : '–']);
    rows.push(['Scouted matches', su ? su.n : 0, sth ? sth.n : 0]);
    return `<table class="cmpt"><thead><tr><th></th><th>${GF} · us</th><th>${esc(team)}</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</tbody></table>`;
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

  /* ================= SYNC & DATA ================= */
  $('#sName').oninput = e => { me.name = e.target.value.trim(); save('me', me); $('#mScout').value = me.name; sync && sync.setName(me.name); };
  $('#sRoomGo').onclick = () => {
    const r = $('#sRoom').value.trim().replace(/[^\w-]/g, '').slice(0, 24);
    if (!r) { toast('Type a room code', true); return; }
    if (r === me.room) { toast('Already in that room'); return; }
    me.room = r; save('me', me); peers = []; connect(); renderSync();
    toast('Switched to room ' + r + ' · entries on this device are shared into it');
  };
  function renderSync() {
    $('#sName').value = document.activeElement === $('#sName') ? $('#sName').value : me.name;
    if (document.activeElement !== $('#sRoom')) $('#sRoom').value = me.room;
    $('#sRelays').textContent = up ? `${up} of 3 relays connected` : 'Not connected — entries are saved here and sent when you are back online';
    $('#sPeers').innerHTML = peers.length ? peers.map(p => `<li class="${p.me ? 'me' : ''}"><span class="dot"></span>${esc(p.n)}${p.me ? ' (this device)' : ''}</li>`).join('') : '<li class="mut">Waiting for the relays…</li>';
    $('#sCounts').textContent = `${live('m').length} match entries · ${live('p').length} pit interviews on this device`;
  }
  const dl = (name, text, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  const csvCell = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const stamp = () => new Date().toISOString().slice(0, 10);
  $('#xMatch').onclick = () => {
    const qs = allQs(MATCH), L = live('m').sort((a, b) => a.match - b.match);
    if (!L.length) { toast('No match entries yet', true); return; }
    const rows = [['Team', 'Team name', 'Match', 'Type', 'Alliance', 'Scout', 'Saved', ...qs.map(q => q.t)], ...L.map(r => [r.team, r.teamName, r.match, r.mtype === 'p' ? 'Playoff' : 'Qual', r.alliance, r.scout, new Date(r.upd).toISOString(), ...qs.map(q => r.a[q.id] ?? '')])];
    dl(`gforce-biobuzz-matches-${stamp()}.csv`, rows.map(r => r.map(csvCell).join(',')).join('\n'), 'text/csv'); toast('Match CSV downloaded');
  };
  $('#xPit').onclick = () => {
    const qs = allQs(PIT), L = live('p').sort((a, b) => +a.team - +b.team);
    if (!L.length) { toast('No pit interviews yet', true); return; }
    const rows = [['Team', 'Team name', 'Location', 'Scout', 'Saved', 'Autos', ...qs.map(q => q.t)], ...L.map(r => [r.team, r.teamName, r.loc, r.scout, new Date(r.upd).toISOString(), (r.autos || []).map(a => a.name).join(' | '), ...qs.map(q => r.a[q.id] ?? '')])];
    dl(`gforce-biobuzz-pit-${stamp()}.csv`, rows.map(r => r.map(csvCell).join(',')).join('\n'), 'text/csv'); toast('Pit CSV downloaded');
  };
  $('#xJson').onclick = () => { dl(`gforce-biobuzz-scouting-${stamp()}.json`, JSON.stringify({ app: 'gforce-scout', season: 'biobuzz', saved: Date.now(), recs: Object.values(recs) }), 'application/json'); toast('Backup downloaded'); };
  $('#xImport').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const j = JSON.parse(await f.text()); let n = 0;
      for (const r of (j.recs || [])) if (r && r.id && r.upd && /^[mp]-/.test(r.id) && merge(r)) { sync && sync.put(r); n++; }
      save('recs', recs); toast(`${n} entr${n === 1 ? 'y' : 'ies'} added or updated`); renderSync(); renderTeams();
    } catch (err) { toast('That file is not a G-Force scouting backup', true); }
  };
  $('#xWipe').onclick = () => {
    if (!confirm('Remove all scouting data from THIS device only? Other devices and the relays keep their copies, and this device gets them back the next time it connects to the same room.')) return;
    for (const k of Object.keys(recs)) delete recs[k];
    save('recs', recs); renderSync(); renderTeams(); toast('This device\'s copy was cleared');
  };
  $('#xLock').onclick = () => { if (!confirm('Lock the scouter on this device? Type scout.active in the website contact form to open it again.')) return; localStorage.removeItem(LS + 'ok'); location.reload(); };

  const t0 = sessionStorage.getItem(LS + 'tab') || 'match';
  go(['match', 'pit', 'teams', 'us', 'sync'].includes(t0) ? t0 : 'match');
  window.scout = { recs, stats, sync: () => sync };
}
