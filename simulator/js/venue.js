// venue.js — the event hall round the field: overhead truss with stage lights, stands with a crowd,
// and a big screen. Looks only, nothing here touches the game. Hidden on Low graphics.
// The overhead parts are on layer 1, which the top-down camera does not see.
import * as THREE from 'three';

export const OVERHEAD = 1;

// polished dark concrete: soft patches and fine grain
export function floorTexture() {
  const rnd = random(3), c = document.createElement('canvas'); c.width = c.height = 512;
  const x = c.getContext('2d'); x.fillStyle = '#8c8d90'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) {
    const r = 40 + rnd() * 90, px = rnd() * 512, py = rnd() * 512, g = x.createRadialGradient(px, py, 0, px, py, r), a = rnd() < 0.5 ? '0,0,0' : '255,255,255';
    g.addColorStop(0, `rgba(${a},.07)`); g.addColorStop(1, `rgba(${a},0)`); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  }
  for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(0,0,0,${rnd() * 0.08})`; x.fillRect(rnd() * 512, rnd() * 512, 1.5, 1.5); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 7); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
// the same "random" crowd every time
function random(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

export function buildVenue(logoUrl) {
  const rnd = random(7), g = new THREE.Group(), over = new THREE.Group(), m4 = new THREE.Matrix4(), col = new THREE.Color();
  const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
  // many copies of one shape in one draw call. list items: {m: matrix} or {p: [x,y,z]}, with an optional colour c
  const inst = (geo, mat, list, parent = g) => {
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((q, i) => { mesh.setMatrixAt(i, q.m || m4.makeTranslation(...q.p)); if (q.c != null) mesh.setColorAt(i, col.setHex(q.c)); });
    mesh.frustumCulled = false; parent.add(mesh); return mesh;
  };

  /* ---- stands on the far, left and right sides (the audience side stays open for the cameras) ---- */
  const stand = new THREE.MeshStandardMaterial({ color: 0x23262d, roughness: 0.85 });
  const bodies = [], heads = [];
  const shirts = [0xd4ff1a, 0x2f6fe4, 0xd83a3a, 0xf2f2ee, 0x3a3f4a, 0xff8a2a, 0x27a35a, 0x6b4fc9, 0x222831, 0x8f99a8];
  const skin = [0x8d5a3b, 0xa86f4a, 0xc68d63, 0x6f452c, 0xe0ac82];
  const any = list => list[Math.floor(rnd() * list.length)];
  const block = (n, len, place, along) => {
    for (let r = 0; r < n; r++) {
      const h = 12 + r * 12, step = new THREE.Mesh(new THREE.BoxGeometry(along ? len : 20, h, along ? 20 : len), stand), [sx, sz] = place(0, r * 20);
      step.position.set(sx, h / 2 - 0.6, sz); g.add(step);
      for (let s = -len / 2 + 8; s <= len / 2 - 8; s += 11) {
        if (rnd() < 0.22) continue;
        const [x, z] = place(s + rnd() * 3, r * 20);
        bodies.push({ p: [x, h + 6, z], c: any(shirts) }); heads.push({ p: [x, h + 15.5, z], c: any(skin) });
      }
    }
  };
  block(5, 420, (s, d) => [s, -212 - d], true);
  block(4, 260, (s, d) => [-232 - d, s - 25], false);
  block(4, 260, (s, d) => [232 + d, s - 25], false);
  inst(new THREE.CapsuleGeometry(3.3, 7, 3, 8), new THREE.MeshStandardMaterial({ color: 0x8a8f9c, roughness: 0.9 }), bodies);
  inst(new THREE.SphereGeometry(2.6, 10, 8), new THREE.MeshStandardMaterial({ color: 0x9a9aa0, roughness: 0.8 }), heads);
  // barrier boards in front of the stands
  const board = new THREE.MeshStandardMaterial({ color: 0x101216, roughness: 0.5 }), strip = new THREE.MeshBasicMaterial({ color: 0xd4ff1a });
  for (const [x, z, w, d] of [[0, -196, 420, 2], [-216, -25, 2, 260], [216, -25, 2, 260]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 22, d), board); b.position.set(x, 10.5, z); g.add(b);
    const s = new THREE.Mesh(new THREE.BoxGeometry(Math.max(w, 2.6), 0.7, Math.max(d, 2.6)), strip); s.position.set(x, 21.8, z); g.add(s);
  }

  /* ---- big screen over the far stand, with our own logo and name ---- */
  const c = document.createElement('canvas'); c.width = 1024; c.height = 384;
  const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const img = new Image();
  const paint = () => {
    const bg = x.createLinearGradient(0, 0, 1024, 384); bg.addColorStop(0, '#10130a'); bg.addColorStop(1, '#1c2410'); x.fillStyle = bg; x.fillRect(0, 0, 1024, 384);
    x.fillStyle = 'rgba(212,255,26,.10)';
    for (let i = -4; i < 14; i++) { x.beginPath(); x.moveTo(i * 110, 384); x.lineTo(i * 110 + 46, 384); x.lineTo(i * 110 + 206, 0); x.lineTo(i * 110 + 160, 0); x.fill(); }
    if (img.complete && img.naturalWidth) { const k = 260 / Math.max(img.naturalWidth, img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k; x.drawImage(img, 190 - w / 2, 192 - h / 2, w, h); }
    x.textBaseline = 'middle'; x.fillStyle = '#f4f4ee'; x.font = '400 150px Anton, Impact, sans-serif'; x.fillText('G-FORCE', 372, 130);
    x.fillStyle = '#d4ff1a'; x.font = '400 120px Anton, Impact, sans-serif'; x.fillText('19013', 372, 278);
    tex.needsUpdate = true;
  };
  paint(); img.onload = paint; img.src = logoUrl;
  if (document.fonts) document.fonts.load('400 150px Anton').then(paint).catch(() => { });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(190, 71), new THREE.MeshBasicMaterial({ map: tex, color: 0xb8b8b8 })); screen.position.set(0, 118, -316); g.add(screen);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(198, 79, 4), board); frame.position.set(0, 118, -319); g.add(frame);

  /* ---- truss and stage lights ---- */
  const bars = [], Y = 150;
  const tube = (a, b, r = 0.8) => { const p = V(...a), d = V(...b).sub(p); bars.push({ m: new THREE.Matrix4().compose(p.addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()), V(r, d.length(), r)) }); };
  const truss = (at, len) => { // at(along, across, up)
    for (const [o, y] of [[-4, 0], [4, 0], [0, 7]]) tube(at(-len / 2, o, y), at(len / 2, o, y));
    for (let s = -len / 2, k = 1; s < len / 2; s += 14, k = -k) { tube(at(s, 4 * k, 0), at(s + 14, -4 * k, 0), 0.45); tube(at(s, 4 * k, 0), at(s + 7, 0, 7), 0.45); }
  };
  for (const z of [-110, 110]) truss((s, o, y) => [s, Y + y, z + o], 364);
  for (const tx of [-150, 150]) truss((s, o, y) => [tx + o, Y + y, s], 252);
  inst(new THREE.CylinderGeometry(1, 1, 1, 6), new THREE.MeshStandardMaterial({ color: 0x6d727a, metalness: 0.85, roughness: 0.4 }), bars, over);
  const cans = [], lenses = [], beams = [], ONE = V(1, 1, 1);
  for (const z of [-110, 110]) for (let i = -3; i <= 3; i++) {
    const p = V(i * 44, Y - 8, z), dir = p.clone().sub(V(i * 15, 0, z * 0.25)).normalize(), q = new THREE.Quaternion().setFromUnitVectors(UP, dir);
    const at = k => ({ m: new THREE.Matrix4().compose(p.clone().addScaledVector(dir, -k), q, ONE) });
    cans.push(at(0)); lenses.push(at(5.2)); beams.push(at(60));
  }
  inst(new THREE.CylinderGeometry(3, 4, 10, 14), new THREE.MeshStandardMaterial({ color: 0x15171a, metalness: 0.5, roughness: 0.5 }), cans, over);
  inst(new THREE.CylinderGeometry(3.4, 3.4, 0.4, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 3.4, 3.8) }), lenses, over);
  // soft beams: brighter at the lamp, gone before the floor
  inst(new THREE.CylinderGeometry(3.4, 24, 112, 20, 1, true), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying float k; varying vec3 n; varying vec3 v; void main(){ k = uv.y; vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = -p.xyz; n = normalMatrix * mat3(instanceMatrix) * normal; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying float k; varying vec3 n; varying vec3 v; void main(){ float e = abs(dot(normalize(n), normalize(v))); gl_FragColor = vec4(vec3(.75, .86, 1.) * k * k * e * e * .075, 1.); }',
  }), beams, over);
  over.traverse(o => o.layers.set(OVERHEAD));
  g.add(over);
  return g;
}
