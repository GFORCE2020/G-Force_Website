// privacy.js — the password-gated dev mode on privacy.html.
// The password is checked in the browser against a salted PBKDF2 hash (dev-config.js). Because
// the website is public, this only keeps casual visitors out: it protects nothing secret. Dev mode
// is never remembered; it lasts while the panel is open (the debug overlay switch lasts for the tab).
import { DEV_PASS } from './dev-config.js';

const DEBUG_KEY = 'gforce-sim:debug';
const SITES = [['site', 'Website'], ['scorer', 'Scorer'], ['sim', 'Simulator']];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const unhex = h => new Uint8Array((h.match(/../g) || []).map(x => parseInt(x, 16)));

const box = document.getElementById('dev');
if (DEV_PASS.hash && DEV_PASS.salt && window.crypto && crypto.subtle) box.hidden = false;

async function passOk(pw) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: unhex(DEV_PASS.salt), iterations: DEV_PASS.iterations, hash: 'SHA-256' }, key, 256);
  return hex(bits) === DEV_PASS.hash;
}

let busy = false;
document.getElementById('devForm').addEventListener('submit', async e => {
  e.preventDefault();
  if (busy) return;
  const inp = document.getElementById('devPass'), msg = document.getElementById('devMsg');
  busy = true; msg.textContent = 'Checking…';
  const ok = await passOk(inp.value).catch(() => false);
  inp.value = '';
  if (ok) { msg.textContent = ''; busy = false; openPanel(); return; }
  // slow down guessing a little
  setTimeout(() => { busy = false; msg.textContent = 'Wrong password.'; }, 1200);
});

/* ---------- dev panel ---------- */

function day(d = new Date()) { try { return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }); } catch { return d.toISOString().slice(0, 10); } }

function card(label, d = {}) {
  const today = day(), days = [];
  let mx = 1, wk = 0, mo = 0;
  for (let i = 29; i >= 0; i--) {
    const dt = day(new Date(Date.now() - i * 864e5)), v = d['d/' + dt] || 0;
    days.push([dt, v]); mx = Math.max(mx, v); if (i < 7) wk += v; mo += v;
  }
  return `<div class="dv-card"><h3>${esc(label)}</h3>
    <div class="dv-nums"><div><b>${d.total || 0}</b><span>Total views</span></div><div><b>${d.uniq || 0}</b><span>Unique visitors</span></div><div><b>${d['d/' + today] || 0}</b><span>Today</span></div><div><b>${wk}</b><span>Last 7 days</span></div></div>
    <div class="dv-bars" aria-label="Views per day, last 30 days">${days.map(([dt, v]) => `<i class="${v ? '' : 'z'}" style="height:${Math.max(2, Math.round(v / mx * 100))}%" title="${dt}: ${v} view${v === 1 ? '' : 's'}"></i>`).join('')}</div>
    <div class="dv-ax"><span>${days[0][0].slice(5)}</span><span>30 days · ${mo} views</span><span>Today</span></div>
    <div class="dv-dev">${['phone', 'tablet', 'desktop'].map(k => `<span>${{ phone: 'Phones', tablet: 'Tablets', desktop: 'Computers' }[k]} <b>${d['dev/' + k] || 0}</b></span>`).join('')}</div></div>`;
}

function storageRows() {
  const keys = Object.keys(localStorage).filter(k => k.startsWith('gforce-sim:') || k === 'gf-seen-sim').sort();
  if (!keys.length) return '<p class="small">Nothing saved by the simulator in this browser.</p>';
  const size = k => ((localStorage.getItem(k) || '').length / 1024).toFixed(1);
  return `<table class="map doc-table"><tr><th>Key</th><th>Size</th><th></th></tr>${keys.map(k => `<tr><td><code>${esc(k)}</code></td><td>${size(k)} KB</td><td><button type="button" class="ghost sm" data-del="${esc(k)}">Delete</button></td></tr>`).join('')}</table>`;
}

let stopWatch = null;
function openPanel() {
  const el = document.createElement('div');
  el.className = 'dv-back'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Dev mode');
  el.innerHTML = `<div class="dv">
    <div class="dv-top"><h2>G-FORCE <b>dev mode</b></h2><span class="small" id="dvSt">Connecting to the relays…</span></div>
    <div class="dv-grid" id="dvGrid">${SITES.map(([, l]) => card(l)).join('')}</div>
    <p class="small">Anonymous, approximate counts from the public relays (EMQX, HiveMQ, shiftr.io); each tab session counts once; days are India time.</p>
    <div class="dv-card"><h3>Simulator tools</h3>
      <label class="chk"><input type="checkbox" id="dvDebug"> Show the debug overlay on season pages (FPS, robot pose in sim and Pedro coordinates, speed, path follower). Lasts until this tab closes.</label>
      <div class="row wrap"><a class="btn" href="seasons/decode.html?mode=drive">Open DECODE</a><a class="btn" href="seasons/biobuzz.html?mode=drive">Open BIOBUZZ</a><button type="button" id="dvBackup">Download a backup of the simulator storage</button></div>
      <h3 style="margin-top:14px">Simulator storage in this browser</h3>
      <div id="dvStore">${storageRows()}</div>
    </div>
    <div class="row"><button type="button" class="primary" id="dvClose">Close and exit dev mode</button></div>
  </div>`;
  document.body.appendChild(el);
  const dbg = el.querySelector('#dvDebug');
  dbg.checked = sessionStorage.getItem(DEBUG_KEY) === '1';
  dbg.onchange = () => { if (dbg.checked) sessionStorage.setItem(DEBUG_KEY, '1'); else sessionStorage.removeItem(DEBUG_KEY); };
  el.querySelector('#dvBackup').onclick = () => {
    const data = {};
    Object.keys(localStorage).filter(k => k.startsWith('gforce-sim:')).forEach(k => { data[k] = localStorage.getItem(k); });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    a.download = `gforce-sim-storage-${day()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  el.querySelector('#dvStore').addEventListener('click', e => {
    const k = e.target.dataset && e.target.dataset.del; if (!k) return;
    if (!confirm(`Delete "${k}" from this browser? This cannot be undone.`)) return;
    localStorage.removeItem(k);
    el.querySelector('#dvStore').innerHTML = storageRows();
  });
  const close = () => { if (stopWatch) { stopWatch(); stopWatch = null; } el.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  el.querySelector('#dvClose').onclick = close;
  el.addEventListener('click', e => { if (e.target === el) close(); });
  if (window.GFViews && GFViews.watch) {
    stopWatch = GFViews.watch((data, up, total) => {
      const g = el.querySelector('#dvGrid'); if (!g) return;
      g.innerHTML = SITES.map(([k, l]) => card(l, data[k])).join('');
      el.querySelector('#dvSt').textContent = up ? `Live · ${up} of ${total} relays` : 'Connecting to the relays…';
    });
  } else el.querySelector('#dvSt').textContent = 'View counter script did not load.';
}
