// net.js — online rooms. Messages travel through the same three free public relays as the leaderboard and the
// scorer (EMQX, HiveMQ, shiftr.io); there is no server of ours and no account. The person who opened the room
// runs the match on their computer and sends the field to everyone about 10 times a second; the others send
// where their robot is and what they press. Nothing is kept on the relays (no retained messages).
import { relay, BROKERS } from './global.js';

const ROOT = 'gforce19013/sim/live/v1/', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => ABC[b % 32]).join('');
export const okCode = c => /^[A-HJ-NP-Z2-9]{6}$/.test(c);

export function joinRoom({ code, host, pid, onMsg, onStatus }) {
  const base = ROOT + code + '/', session = Math.random().toString(36).slice(2, 8), seen = new Map(); let n = 0;
  const up = () => onStatus && onStatus(relays.filter(r => r.up).length, relays.length);
  const relays = BROKERS.map(b => relay({ ...b, sub: base + (host ? 'p/+' : 'h'), onUp: up, onMsg: (topic, text) => {
    if (!text || text.length > 40000) return;
    let m; try { m = JSON.parse(text); } catch { return; }
    if (!m || typeof m !== 'object' || !Number.isFinite(m.n)) return;
    const from = host ? topic.slice(base.length + 2) : 'h', old = seen.get(from); // three relays bring the same message: use the first
    if (old && old.k === m.k && m.n <= old.n) return;
    seen.set(from, { k: m.k, n: m.n }); onMsg(from, m);
  } }));
  const t = setInterval(up, 2000);
  return {
    send(o) { const text = JSON.stringify({ ...o, k: session, n: ++n }), topic = base + (host ? 'h' : 'p/' + pid); let k = 0; for (const r of relays) if (r.pub(topic, text, false)) k++; return k; },
    close() { clearInterval(t); relays.forEach(r => r.close()); },
  };
}
