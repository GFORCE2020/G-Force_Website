// recording.js — records the real simulation canvas to WebM with MediaRecorder.
// Each frame the WebGL canvas is copied onto a 2D canvas with the branding overlay,
// and that 2D canvas is what gets recorded.
import { drawBranding, download, stamp } from './screenshot.js';

export function recordingSupport() {
  if (typeof MediaRecorder === 'undefined') return { ok: false, why: 'This browser has no MediaRecorder, so video recording is not available. Try a current Chrome or Edge.' };
  if (!HTMLCanvasElement.prototype.captureStream) return { ok: false, why: 'This browser cannot capture a canvas as video (no canvas.captureStream). Try a current Chrome or Edge.' };
  const types = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  const mime = types.find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t));
  if (!mime) return { ok: false, why: 'This browser cannot record WebM video. Try a current Chrome or Edge.' };
  return { ok: true, mime };
}

// The first video of a visit needs about 3 seconds until the encoder runs, and the picture stands still in the video for
// that long. So a short empty recording of the same size runs first and is thrown away.
let warmed = null;
export function warmRecorder(opts) {
  return warmed ||= new Promise(done => {
    const sup = recordingSupport(); if (!sup.ok) return done();
    const c = document.createElement('canvas'); [c.width, c.height] = videoSize(opts);
    const g = c.getContext('2d'); let n = 0, got = 0, timer = 0, end = 0;
    try {
      const stream = c.captureStream(30), rec = new MediaRecorder(stream, { mimeType: sup.mime, videoBitsPerSecond: opts.bits || 8_000_000 });
      const stop = () => { clearInterval(timer); clearTimeout(end); if (rec.state !== 'inactive') rec.stop(); stream.getTracks().forEach(t => t.stop()); done(); };
      const paint = () => { g.fillStyle = `hsl(${n * 40} 60% 40%)`; g.fillRect((n++ * 37) % c.width, 0, 200, c.height); };
      rec.ondataavailable = e => { if (e.data.size > 500 && ++got > 1) stop(); };
      rec.onerror = stop; paint(); rec.start(200); timer = setInterval(paint, 33); end = setTimeout(stop, 7000);
    } catch { clearInterval(timer); done(); }
  });
}
// a video is never small because the picture is drawn small just now (quality.js), and never wider than maxWidth
const videoSize = ({ source, shrunk = 1, maxWidth = 1920 }) => {
  const w = source.width / shrunk, h = source.height / shrunk, k = Math.min(1, maxWidth / w);
  return [Math.round(w * k / 2) * 2, Math.round(h * k / 2) * 2];
};

export class Recorder {
  constructor({ source, shrunk = 1, seasonTitle, fileBase, maxWidth = 1920, bits = 8_000_000 }) {
    this.source = source; this.shrunk = shrunk; this.maxWidth = maxWidth; this.bits = bits; this.seasonTitle = seasonTitle; this.fileBase = fileBase;
    this.active = false;
  }

  start() {
    const sup = recordingSupport();
    if (!sup.ok) throw new Error(sup.why);
    this.canvas = document.createElement('canvas');
    [this.canvas.width, this.canvas.height] = videoSize(this);
    this.ctx = this.canvas.getContext('2d');
    this.stream = this.canvas.captureStream(30);
    this.chunks = [];
    this.rec = new MediaRecorder(this.stream, { mimeType: sup.mime, videoBitsPerSecond: this.bits });
    this.rec.ondataavailable = e => { if (e.data && e.data.size) this.chunks.push(e.data); };
    this.done = new Promise(res => { this.rec.onstop = res; });
    this.rec.start(500);
    this.startedAt = performance.now(); this.pausedAt = 0;
    this.active = true;
    this.drawFrame('');
  }

  // The pause menu also pauses the video.
  pause(on) {
    if (!this.active || on === !!this.pausedAt) return;
    if (on) { this.pausedAt = performance.now(); this.rec.pause(); }
    else { this.startedAt += performance.now() - this.pausedAt; this.pausedAt = 0; this.rec.resume(); }
  }

  // Call right after each renderer.render() so the WebGL buffer still holds the frame.
  drawFrame(extra) {
    if (!this.active || this.pausedAt) return;
    const c = this.canvas;
    this.ctx.drawImage(this.source, 0, 0, c.width, c.height);
    drawBranding(this.ctx, c.width, c.height, this.seasonTitle, extra);
    // recording dot + time
    const t = (performance.now() - this.startedAt) / 1000;
    const s = c.height / 1080;
    this.ctx.fillStyle = '#ff3030';
    this.ctx.beginPath(); this.ctx.arc(c.width - 120 * s, 40 * s, 10 * s, 0, Math.PI * 2); this.ctx.fill();
    this.ctx.fillStyle = '#fff'; this.ctx.font = `600 ${22 * s}px "Space Grotesk", sans-serif`;
    this.ctx.fillText(`${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, c.width - 100 * s, 48 * s);
  }

  get seconds() { return this.active ? ((this.pausedAt || performance.now()) - this.startedAt) / 1000 : 0; }

  // save: false throws the video away
  async stop(save = true) {
    if (!this.active) return null;
    this.active = false;
    this.rec.stop();
    await this.done;
    this.stream.getTracks().forEach(t => t.stop());
    const blob = new Blob(this.chunks, { type: 'video/webm' });
    if (save) download(blob, `${this.fileBase}-${stamp()}.webm`);
    return blob;
  }
}
