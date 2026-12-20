// sound.js — small synthesized cues, plus the match timer sounds the G-Force scorer uses
// (match-sounds.js, loaded when a match starts). Until those are ready the tones play instead.

let ctx = null;
let enabled = true, volume = 0.6;

export function setSound(on, vol) { enabled = on; volume = vol; }

function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, { type = 'square', gain = 0.15, at = 0, slide = 0 } = {}) {
  if (!enabled) return;
  const a = ac(); if (!a) return;
  const t0 = a.currentTime + at;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.linearRampToValueAtTime(freq + slide, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain * volume, t0 + 0.01);
  g.gain.linearRampToValueAtTime(0, t0 + dur);
  o.connect(g).connect(a.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

const clips = {};
let loading = null;
// Loads and decodes the timer sounds. Call it when a match is about to start.
export function loadMatchSounds() {
  if (loading) return loading;
  const a = ac(); if (!a) return Promise.resolve();
  loading = import('./match-sounds.js').then(m => Promise.all(Object.entries(m.default).map(([k, b64]) => {
    const bin = atob(b64), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new Promise(ok => a.decodeAudioData(u.buffer, buf => { clips[k] = buf; ok(); }, () => ok()));
  }))).catch(() => { });
  return loading;
}
const playing = new Set();
// Plays a timer sound by name; plays the fallback tone if it is not loaded yet.
export function clip(name, fallback) {
  if (!enabled) return;
  const a = ac(); if (!a) return;
  if (!clips[name]) { fallback && fallback(); return; }
  const x = a.createBufferSource(), g = a.createGain();
  x.buffer = clips[name]; g.gain.value = Math.min(1, volume * 1.4);
  x.connect(g).connect(a.destination); x.start();
  playing.add(x); x.onended = () => playing.delete(x);
}
export function stopClips() { for (const x of playing) { try { x.stop(); } catch { } } playing.clear(); }

export const sfx = {
  start() { tone(660, 0.18); tone(880, 0.3, { at: 0.2 }); },
  end() { tone(220, 0.9, { type: 'sawtooth', gain: 0.12 }); },
  periodEnd() { for (let i = 0; i < 3; i++) tone(330, 0.15, { at: i * 0.22, type: 'sawtooth', gain: 0.1 }); },
  teleop() { for (let i = 0; i < 3; i++) tone(1320, 0.12, { at: i * 0.18, type: 'triangle', gain: 0.12 }); },
  warn() { tone(990, 0.1, { type: 'triangle' }); tone(990, 0.1, { at: 0.15, type: 'triangle' }); },
  score() { tone(740, 0.07, { type: 'triangle', gain: 0.1 }); tone(1110, 0.1, { at: 0.07, type: 'triangle', gain: 0.1 }); },
  pick() { tone(520, 0.05, { type: 'triangle', gain: 0.08, slide: 200 }); },
  bump() { tone(110, 0.08, { type: 'sine', gain: 0.2 }); },
  whoosh() { tone(160, 0.35, { type: 'sine', gain: 0.12, slide: 380 }); },
  boom() { tone(92, 0.7, { type: 'sine', gain: 0.4, slide: -48 }); tone(392, 0.5, { type: 'triangle', gain: 0.07, at: 0.04 }); tone(587, 0.7, { type: 'triangle', gain: 0.06, at: 0.12 }); },
  click() { tone(1200, 0.03, { type: 'triangle', gain: 0.05 }); },
  countdown() { tone(880, 0.08, { type: 'triangle', gain: 0.1 }); },
  unlock() { tone(1046, 0.25, { type: 'sine', gain: 0.15 }); tone(1318, 0.3, { at: 0.12, type: 'sine', gain: 0.12 }); },
};
