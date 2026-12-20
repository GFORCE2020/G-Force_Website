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

// a soft round spot, white in the middle
export function spotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, '#fff'); g.addColorStop(0.45, '#8a8a8a'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function buildVenue(logoUrl) {
  const uni = { uT: { value: 0 }, uCheer: { value: 0 } };
  // people bob a little, and jump when somebody scores
  const alive = (m, extra = '') => { m.onBeforeCompile = s => { Object.assign(s.uniforms, uni); s.vertexShader = 'uniform float uT, uCheer;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    float ph = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * .9; ${extra}
    transformed.y += abs(sin(uT * (2.6 + 2. * fract(ph)) + ph)) * (.35 + uCheer * 5.);`); }; m.customProgramCacheKey = () => 'crowd' + extra.length; return m; };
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
  const bodies = [], heads = [], sticks = [], twinkles = [], STICK = { l: 0xff2a22, r: 0x2468ff, f: 0xd4ff1a };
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
        if (rnd() < 0.34) sticks.push({ p: [x + 3.6, h + 13, z], c: along ? (rnd() < 0.6 ? STICK.f : 0xffffff) : x < 0 ? STICK.l : STICK.r });
        if (rnd() < 0.4) twinkles.push(x, h + 14, z + 3);
      }
    }
  };
  block(5, 420, (s, d) => [s, -212 - d], true);
  block(4, 260, (s, d) => [-232 - d, s - 25], false);
  block(4, 260, (s, d) => [232 + d, s - 25], false);
  inst(new THREE.CapsuleGeometry(3.3, 7, 3, 8), alive(new THREE.MeshStandardMaterial({ color: 0x4a4f5c, roughness: 0.9 })), bodies);
  inst(new THREE.SphereGeometry(2.6, 10, 8), alive(new THREE.MeshStandardMaterial({ color: 0x66666c, roughness: 0.8 })), heads);
  // light sticks, waving
  const wand = new THREE.CapsuleGeometry(0.42, 6, 2, 6); wand.translate(0, 4, 0);
  inst(wand, alive(new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.9, 1.9) }), 'transformed.x += sin(uT * 2.4 + ph * .2) * position.y * (.3 + uCheer * .5);'), sticks);
  // camera flashes in the crowd
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(twinkles, 3));
  const flashes = new THREE.Points(tg, new THREE.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'uniform float uT, uCheer; varying float b; void main(){ float s = fract(sin(dot(position.xz, vec2(12.9, 78.2))) * 43758.5), n = floor(uT * 1.4 + s * 9.), r = fract(sin(n * 91.7 + s * 413.) * 9631.); b = step(.985 - uCheer * .07, r) * pow(1. - fract(uT * 1.4 + s * 9.), 5.); vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = b > .01 ? 5200. / -p.z : 0.; }',
    fragmentShader: 'varying float b; void main(){ float d = max(0., 1. - length(gl_PointCoord - .5) * 2.); gl_FragColor = vec4(vec3(1.6, 1.7, 1.9) * d * d * d * b, 1.); }' }));
  flashes.frustumCulled = false; g.add(flashes);
  // barrier boards in front of the stands
  const board = new THREE.MeshStandardMaterial({ color: 0x101216, roughness: 0.5 }), strip = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xd4ff1a).multiplyScalar(1.7) });
  // scrolling LED boards with our own name
  const lc = document.createElement('canvas'); lc.width = 1024; lc.height = 96; const led = new THREE.CanvasTexture(lc); led.wrapS = THREE.RepeatWrapping; led.colorSpace = THREE.SRGBColorSpace; led.anisotropy = 8;
  const paintLed = () => {
    const q = lc.getContext('2d'); q.fillStyle = '#07090a'; q.fillRect(0, 0, 1024, 96); q.textBaseline = 'middle'; q.font = '400 70px Anton, Impact, sans-serif';
    q.fillStyle = '#d4ff1a'; q.fillText('G-FORCE', 40, 52); q.fillStyle = '#f4f4ee'; q.fillText('19013', 300, 52); q.fillText('MUMBAI', 600, 52);
    q.fillStyle = '#d4ff1a'; for (const s of [490, 830, 890]) for (let i = 0; i < 2; i++) { q.beginPath(); q.moveTo(s + i * 26, 78); q.lineTo(s + 12 + i * 26, 78); q.lineTo(s + 36 + i * 26, 18); q.lineTo(s + 24 + i * 26, 18); q.fill(); }
    q.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 0; y < 96; y += 4) q.fillRect(0, y, 1024, 1.4); // LED rows
    led.needsUpdate = true;
  };
  paintLed();
  const ledMat = new THREE.MeshBasicMaterial({ map: led, color: new THREE.Color(1.05, 1.05, 1.05) });
  const gc = document.createElement('canvas'); gc.width = 4; gc.height = 64; { const q = gc.getContext('2d'), e = q.createLinearGradient(0, 0, 0, 64); e.addColorStop(0, '#fff'); e.addColorStop(0.3, '#555'); e.addColorStop(1, '#000'); q.fillStyle = e; q.fillRect(0, 0, 4, 64); }
  const shine = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gc), color: 0x3c4a0c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const [x, z, w, d] of [[0, -196, 420, 2], [-216, -25, 2, 260], [216, -25, 2, 260]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 22, d), board); b.position.set(x, 10.5, z); g.add(b);
    const s = new THREE.Mesh(new THREE.BoxGeometry(Math.max(w, 2.6), 0.7, Math.max(d, 2.6)), strip); s.position.set(x, 21.8, z); g.add(s);
    const len = Math.max(w, d), turn = x ? -Math.sign(x) * Math.PI / 2 : 0, inX = x ? -Math.sign(x) : 0, inZ = x ? 0 : 1, pg = new THREE.PlaneGeometry(len, 17);
    pg.attributes.uv.array.forEach((_, i, l) => { if (i % 2 === 0) l[i] *= len / 180; });
    const face = new THREE.Mesh(pg, ledMat); face.position.set(x + inX * 1.2, 11, z + inZ * 1.2); face.rotation.y = turn; g.add(face);
    const pour = new THREE.Mesh(new THREE.PlaneGeometry(len, 46), shine); pour.rotation.set(-Math.PI / 2, 0, turn); pour.position.set(x + inX * 25, -0.5, z + inZ * 25); g.add(pour); // its light on the floor
  }

  /* ---- big screen over the far stand, with our own logo and name ---- */
  const c = document.createElement('canvas'); c.width = 1024; c.height = 384;
  const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const img = new Image(); let live = null;
  const paint = () => {
    const bg = x.createLinearGradient(0, 0, 1024, 384); bg.addColorStop(0, '#10130a'); bg.addColorStop(1, '#1c2410'); x.fillStyle = bg; x.fillRect(0, 0, 1024, 384);
    x.fillStyle = 'rgba(212,255,26,.10)';
    for (let i = -4; i < 14; i++) { x.beginPath(); x.moveTo(i * 110, 384); x.lineTo(i * 110 + 46, 384); x.lineTo(i * 110 + 206, 0); x.lineTo(i * 110 + 160, 0); x.fill(); }
    if (img.complete && img.naturalWidth) { const k = 260 / Math.max(img.naturalWidth, img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k; x.drawImage(img, 190 - w / 2, 192 - h / 2, w, h); }
    x.textBaseline = 'middle'; x.textAlign = 'left';
    if (live) {
      x.fillStyle = live.side === 'blue' ? '#1f5fe0' : '#d81e1e'; x.fillRect(372, 40, 300, 304);
      x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '400 190px Anton, Impact, sans-serif'; x.fillText(live.score, 522, 200, 280);
      x.font = '400 130px Anton, Impact, sans-serif'; x.fillStyle = '#f4f4ee'; x.fillText(live.clock, 848, 150, 320);
      x.font = '400 62px Anton, Impact, sans-serif'; x.fillStyle = '#d4ff1a'; x.fillText(live.period, 848, 278, 320);
    } else {
      x.fillStyle = '#f4f4ee'; x.font = '400 150px Anton, Impact, sans-serif'; x.fillText('G-FORCE', 372, 130);
      x.fillStyle = '#d4ff1a'; x.font = '400 120px Anton, Impact, sans-serif'; x.fillText('19013', 372, 278);
    }
    tex.needsUpdate = true;
  };
  paint(); img.onload = paint; img.src = logoUrl;
  if (document.fonts) document.fonts.load('400 150px Anton').then(() => { paint(); paintLed(); }).catch(() => { });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(190, 71), new THREE.MeshBasicMaterial({ map: tex, color: 0xe6e6e6 })); screen.position.set(0, 118, -316); g.add(screen);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(198, 79, 4), board); frame.position.set(0, 118, -319); g.add(frame);

  // tall light bars behind the stands
  const bar = new THREE.MeshBasicMaterial({ color: 0xd4ff1a }), tall = [];
  for (const sx of [-1, 1]) { for (let i = 0; i < 4; i++) tall.push({ p: [sx * (122 + i * 30), 100, -318] }); for (let i = 0; i < 5; i++) tall.push({ p: [sx * 322, 92, -150 + i * 55] }); }
  inst(new THREE.BoxGeometry(2.2, 120, 2.2), bar, tall);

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
  const heads2 = [], ONE = V(1, 1, 1), none = () => ({ m: new THREE.Matrix4() });
  for (const z of [-110, 110]) for (let i = -3; i <= 3; i++) heads2.push({ p: V(i * 44, Y - 8, z), aim: V(i * 15, 0, z * 0.25), n: heads2.length });
  const set = k => heads2.map(() => none());
  const cans = inst(new THREE.CylinderGeometry(3, 4, 10, 14), new THREE.MeshStandardMaterial({ color: 0x15171a, metalness: 0.5, roughness: 0.5 }), set(), over);
  const lenses = inst(new THREE.CylinderGeometry(3.4, 3.4, 0.4, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 3.4, 3.8) }), set(), over);
  // soft beams: brighter at the lamp, fading towards the floor
  const beams = inst(new THREE.CylinderGeometry(3.4, 22, 150, 24, 1, true), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: uni,
    vertexShader: 'varying float k; varying vec3 n; varying vec3 v; varying vec3 c; void main(){ k = uv.y; c = instanceColor; vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = -p.xyz; n = normalMatrix * mat3(instanceMatrix) * normal; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float uCheer; varying float k; varying vec3 n; varying vec3 v; varying vec3 c; void main(){ float e = abs(dot(normalize(n), normalize(v))); gl_FragColor = vec4(c * (k * k * .8 + .05 * k) * e * e * (.13 + min(1., uCheer) * .12), 1.); }',
  }), heads2.map(() => ({ ...none(), c: 0xffffff })), over);
  // the round pool each beam makes on the floor
  const pools = inst(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: spotTexture(), transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), heads2.map(() => ({ ...none(), c: 0xffffff })), over);
  pools.renderOrder = 1;
  const cool = new THREE.Color(0xc4dcff), lime = new THREE.Color(0xd4ff1a), tint = lime.clone(), dir = V(0, 0, 0), aim = V(0, 0, 0), q = new THREE.Quaternion(), at = V(0, 0, 0);
  let cheer = 0;
  // one step of the show: lamps sweep slowly; a score swings them to the middle in the alliance colour
  function tick(dt, calm) {
    if (!calm) uni.uT.value += dt;
    cheer = Math.max(0, cheer - dt * 0.55); const hot = Math.min(1, cheer), T = uni.uT.value; uni.uCheer.value += (Math.min(1.2, cheer) * (calm ? 0.3 : 1) - uni.uCheer.value) * Math.min(1, dt * 6);
    led.offset.x = (T * 0.045) % 1;
    bar.color.copy(lime).lerp(tint, hot).multiplyScalar(0.55 + hot * 1.6 + Math.sin(T * 0.8) * 0.12);
    for (const h of heads2) {
      const s = T * (0.35 + (h.n % 3) * 0.07) + h.n * 1.3;
      aim.copy(h.aim); aim.x += Math.sin(s) * 26; aim.z += Math.cos(s * 0.8) * 22; aim.multiplyScalar(1 - hot * 0.25);
      dir.copy(h.p).sub(aim).normalize(); q.setFromUnitVectors(UP, dir);
      const place = (mesh, d) => mesh.setMatrixAt(h.n, m4.compose(at.copy(h.p).addScaledVector(dir, -d), q, ONE));
      place(cans, 0); place(lenses, 5.2); place(beams, 79);
      pools.setMatrixAt(h.n, m4.compose(at.set(aim.x, 0.12, aim.z), q.identity(), V(62, 1, 62)));
      col.copy(h.n % 2 ? cool : lime).lerp(cool, h.n % 2 ? 0 : 0.35).lerp(tint, hot); beams.setColorAt(h.n, col); pools.setColorAt(h.n, col);
    }
    for (const m of [cans, lenses, beams, pools]) m.instanceMatrix.needsUpdate = true;
    beams.instanceColor.needsUpdate = pools.instanceColor.needsUpdate = true;
  }
  tick(0);
  g.userData.show = {
    tick,
    cheer(v, color) { cheer = Math.max(cheer, v); if (color) tint.copy(color); },
    board(b) { const k = b ? b.side + b.score + b.clock + b.period : ''; if (k === g.userData.key) return; g.userData.key = k; live = b; paint(); }, // redrawn only when the text changes
  };
  over.traverse(o => o.layers.set(OVERHEAD));
  g.add(over);
  return g;
}
