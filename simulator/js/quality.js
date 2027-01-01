// quality.js — which graphics level runs, and the drawing size that keeps it smooth.
// A level is Low, Medium, High or Ultra. "Automatic" looks at the graphics chip. When pictures come too slowly the
// 3D view is drawn a little smaller, in small steps, and grows back later: no effect is switched off.
import { store } from './storage.js';

export const LEVELS = ['low', 'medium', 'high', 'ultra'], LEVEL_NAMES = { low: 'Low', medium: 'Medium', high: 'High', ultra: 'Ultra' };
const SOFT = /swiftshader|llvmpipe|softpipe|basic render|software/i;
let chip = null; // { name, soft }

const read = gl => { const x = gl.getExtension('WEBGL_debug_renderer_info'), name = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''); return { name, soft: SOFT.test(name) }; };
// the graphics chip: remembered from the last visit, or asked once with a tiny canvas
export function gpu() {
  if (chip) return chip;
  chip = store.get('gpu', null);
  if (!chip || typeof chip.name !== 'string') { try { const gl = document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' }); chip = read(gl); gl.getExtension('WEBGL_lose_context')?.loseContext(); store.set('gpu', chip); } catch { chip = { name: '', soft: false }; } }
  return chip;
}
// the chip that really draws now (the browser may use another one than last time)
export function learn(gl) { try { const c = read(gl); if (c.name !== gpu().name) { chip = c; store.set('gpu', c); } } catch { } }

function guess() {
  const { name: n, soft } = gpu();
  if (soft) return 'low';
  if (/geforce (gt |mx ?[1-3]|9\d\d)|quadro [kp]\d{3}\b/i.test(n)) return 'high';
  if (/nvidia|geforce|radeon (rx|pro)|apple m\d|arc.*\b[ab]\d{3}/i.test(n)) return 'ultra';
  if (/intel.*arc|radeon.*\b[6-9]\d{2}m\b/i.test(n)) return 'ultra';
  if (/intel.*\bu?hd graphics|mali|adreno|powervr|videocore/i.test(n)) return 'medium';
  return 'high';
}
// Automatic went one level down on this computer: kept for three days, then it tries again
const DAYS = 3 * 864e5;
export function auto() { const d = store.get('gfxDown', null), g = guess(); return d && d.gpu === gpu().name && Date.now() - d.at < DAYS && LEVELS.indexOf(d.level) >= 0 && LEVELS.indexOf(d.level) < LEVELS.indexOf(g) ? d.level : g; }
export function autoDown() { const i = LEVELS.indexOf(auto()); if (i < 1) return null; store.set('gfxDown', { gpu: gpu().name, level: LEVELS[i - 1], at: Date.now() }); return LEVELS[i - 1]; }
export const level = s => LEVELS.includes(s.graphics) ? s.graphics : auto();

/* ---------- what runs now, for the Settings screen ---------- */
export const running = { level: '', size: 1, perf: false };
export function report(now, game) { Object.assign(running, now); if (game) store.set('gfxGame', { ...running }); window.dispatchEvent(new CustomEvent('sim-quality')); }
export const SOFT_HELP = 'Your browser draws the 3D without the graphics chip, so it looks plain and runs slowly. In Chrome, open Settings, then System, turn on “Use graphics acceleration when available” and restart Chrome. On a school computer an admin may have to do it.';
export function runningText(s) {
  const r = running, size = k => k < 0.995 ? `drawn at ${Math.round(k * 100)}% size to stay smooth` : k > 1.005 ? 'extra sharp' : 'full size';
  if (!r.level) return '';
  if (r.perf) return 'Running now: Performance mode.';
  const g = store.get('gfxGame', null), auto = !LEVELS.includes(s.graphics), down = auto && guess() !== r.level;
  return `Running now: ${LEVEL_NAMES[r.level]}, ${size(r.size)}.${down ? ` Lowered from ${LEVEL_NAMES[guess()]}, because that was too slow on this computer.` : auto ? ' Chosen for this computer.' : ''}${g && g !== r && !g.perf && g.size < 0.995 && r.size >= 0.995 ? ` Your last game was ${size(g.size)}.` : ''}`;
}

/* ---------- the drawing size ---------- */
// gl: to ask the graphics chip how long a picture takes (not every browser tells). set(k): draw at k times the size.
export function createPacer(gl, set) {
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), asked = [];
  let k = 1, top = 1, low = 0.6, sum = 0, n = 0, best = 17, ms = 0, count = 0, open = false, clock = 0, changed = 0, good = 0, tired = 0, wait = 6, before = 0, rest = 0, fell = 0;
  const go = v => { k = Math.round(v * 100) / 100; changed = clock; sum = n = 0; good = 0; set(k); };
  return {
    get size() { return k; }, get ms() { return ms; }, get hz() { return 1000 / best; },
    get tired() { return tired > 8; }, calm() { tired = 0; },
    reset(max = 1) { top = ext ? max : 1; k = 1; sum = n = good = tired = before = ms = rest = 0; wait = 6; changed = clock; },
    // round the drawing of one picture
    begin() { if (ext && ++count % 8 === 0 && asked.length < 4) { const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); asked.push(q); open = true; } },
    end() { if (open) { gl.endQuery(ext.TIME_ELAPSED_EXT); open = false; } },
    // how fast this screen is: count its refreshes while the field loads and nothing is drawn yet
    probe() {
      const t = []; const f = now => { t.push(now); if (t.length < 24) return requestAnimationFrame(f); const g = t.slice(1).map((v, i) => v - t[i]).sort((a, b) => a - b)[7]; if (g > 3) best = Math.min(best, Math.max(g, 6)); };
      requestAnimationFrame(f);
    },
    // gap: milliseconds since the last picture
    tick(gap) {
      while (asked.length && !open && gl.getQueryParameter(asked[0], gl.QUERY_RESULT_AVAILABLE)) { const q = asked.shift(); if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) { const v = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; ms = ms ? ms + (v - ms) * 0.25 : v; } gl.deleteQuery(q); }
      if (gap > 400 || document.hidden) { sum = n = 0; return; }
      clock += gap / 1000; sum += gap; n++;
      if (sum < 700 || n < 12) return;
      const avg = sum / n, span = sum / 1000; sum = n = 0;
      best = Math.max(4, Math.min(best, Math.max(avg, 6))); // about one refresh of this screen
      const goal = Math.min(17, best), slow = avg > goal * 1.13 + 0.4, bad = avg > 18.9; // bad: under about 53 pictures a second
      tired = bad && avg > 22 && k <= low ? tired + span : 0;
      if (slow) {
        good = 0; if (fell && clock - fell < 10) { wait = Math.min(ms ? 24 : 90, wait * 2); fell = -1e9; }
        if (clock - changed < 1.2 || clock < rest || (ms && ms < goal * 0.85)) return; // the graphics chip is not what is slow
        // without a clock in the graphics chip: if a smaller picture did not help, the size is not the reason
        if (!ms && before && avg > before * 0.95) { before = 0; rest = clock + 40; return go(1); }
        if (k > (bad ? low : Math.min(0.85, top))) { before = avg; go(Math.max(low, k - (!ms && bad ? 0.3 : avg > goal * 1.6 ? 0.15 : 0.08))); }
        else if (!bad) { best = 17; rest = clock + 40; go(1); } // a fast screen it cannot fill: 60 pictures a second at full size is nicer
      } else {
        good += span; before = 0; if (good > 30 && k >= Math.min(1, top)) wait = 6; if (k >= top || good < (ms && wait === 6 ? 2 : wait)) return;
        const up = Math.min(top, k + 0.08); if (ms ? ms * (up / k) ** 2 > goal * (up > 1 ? 0.5 : 0.72) : up > 1) return; // larger than the screen only with a lot of time left
        go(up); fell = clock; // a slow spell soon after this makes the next try wait longer
      }
    },
  };
}
