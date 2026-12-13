// vault.js — keeps a room private on the public relays.
// The room's address and its AES-256 key are worked out from a secret (the team code and password, or a
// room code) with PBKDF2. The secret never leaves the device, and the relays only ever see scrambled text.
const te = new TextEncoder(), td = new TextDecoder();
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

export async function vault(secret) {
  const raw = await crypto.subtle.importKey('raw', te.encode(secret), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('gforce19013/room/v2'), iterations: 310000 }, raw, 384));
  const key = await crypto.subtle.importKey('raw', bits.slice(16), 'AES-GCM', false, ['encrypt', 'decrypt']);
  return {
    room: 'v2-' + [...bits.slice(0, 16)].map(x => x.toString(16).padStart(2, '0')).join(''),
    // `at` (the topic) is checked too, so a message can't be copied onto another entry
    async lock(at, text) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: te.encode(at) }, key, te.encode(text)));
      const out = new Uint8Array(12 + c.length); out.set(iv); out.set(c, 12);
      return b64(out);
    },
    async open(at, text) {
      const u = un64(text);
      return td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12), additionalData: te.encode(at) }, key, u.subarray(12)));
    },
  };
}
