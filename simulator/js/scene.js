// scene.js — renderer, lights, the common FTC field base and a small "field kit"
// that season files use to place their own elements. Units: inches. Origin: field centre.
// +x = right and +z = toward the audience, as seen from the audience.
import * as THREE from 'three';
import { World, boxPoly, FIELD_HALF } from './physics.js';
import { buildVenue, floorTexture } from './venue.js';
import { createPost } from './post.js';
import { nice } from './text.js';
import { createFx, createWatcher, SIDE } from './fx.js';

export const COLORS = {
  red: 0xe02424, blue: 0x1f5fe0, white: 0xf2f2f2, yellow: 0xffd21a,
  orange: 0xff7a1a, lime: 0xd4ff1a, tile: 0x6f7377, gray: 0x8a8f96,
};

export function createRenderer(container, settings) {
  const renderer = new THREE.WebGLRenderer({ antialias: settings.graphics !== 'low', preserveDrawingBuffer: false, alpha: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d0d0c);
  scene.fog = new THREE.Fog(0x0d0d0c, 420, 900);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x2a2a2a, 1.1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(60, 220, 120);
  sun.castShadow = true;
  sun.shadow.camera.left = -110; sun.shadow.camera.right = 110;
  sun.shadow.camera.top = 110; sun.shadow.camera.bottom = -110;
  sun.shadow.camera.near = 50; sun.shadow.camera.far = 500;
  sun.shadow.bias = -0.0005;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xffd7b0, 0.35);
  fill.position.set(-120, 90, -80);
  scene.add(fill);

  // coloured light from the two alliance sides, low, so it catches edges and not the floor
  const rims = [[0xff4a38, -160], [0x3f7dff, 160]].map(([c, x]) => { const l = new THREE.DirectionalLight(c, 1.1); l.position.set(x, 26, -50); scene.add(l); return l; });

  // soft venue reflections for metal parts (medium and high): a tiny made-up room, blurred by PMREM
  let envTex = null;
  function venueEnv() {
    if (envTex) return envTex;
    const room = new THREE.Scene();
    const geo = new THREE.SphereGeometry(100, 24, 12), col = [];
    for (let i = 0; i < geo.attributes.position.count; i++) { const y = geo.attributes.position.getY(i) / 100; const v = 0.03 + Math.max(0, y) * 0.22; col.push(v, v, v * 1.15); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    room.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    // a few ceiling light panels
    for (const [x, z] of [[-40, -30], [40, -30], [-40, 30], [40, 30], [0, 0]]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(26, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5, 5.2) }));
      p.position.set(x, 80, z); p.rotation.x = Math.PI / 2; room.add(p);
    }
    // the hall's coloured lights, so metal picks up red, blue and lime edges
    for (const [x, z, c] of [[-85, 0, 0xff3a2a], [85, 0, 0x2f6bff], [0, -85, 0xd4ff1a]]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(120, 9), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.2), side: THREE.DoubleSide }));
      p.position.set(x, 14, z); p.lookAt(0, 14, 0); room.add(p);
    }
    const pm = new THREE.PMREMGenerator(renderer);
    envTex = pm.fromScene(room, 0.04).texture; pm.dispose();
    return envTex;
  }

  // venue floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshStandardMaterial({ color: 0x1a1a19, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.62; floor.receiveShadow = true;
  scene.add(floor);

  // the hall (Medium and High) and the finishing pass (High), made when first needed
  let venue = null, post = null, glow = false, fx = null, watch = null, lively = true;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  function draw(camera) { if (glow) { post = post || createPost(renderer); post(scene, camera); } else renderer.render(scene, camera); }

  // the show round the game: crowd, stage lights, big screen, end confetti. Returns a camera kick (0 to 1).
  function show(dt, game) {
    if (!venue || !venue.visible) return 0;
    const hall = venue.userData.show, calm = still.matches;
    hall.board(game.board || null); hall.tick(dt, calm);
    if (!lively || calm) { if (fx) fx.visible = false; return 0; }
    if (!fx) { fx = createFx(scene); watch = createWatcher(fx); }
    fx.visible = true; fx.tick(dt);
    const r = watch(game);
    if (r.hype) hall.cheer(r.hype, SIDE[game.alliance]);
    return r.kick;
  }

  function applySettings(s) {
    const perf = s.performance;
    const pr = perf ? Math.min(1, window.devicePixelRatio) * 0.75
      : s.graphics === 'low' ? Math.min(1, window.devicePixelRatio)
      : s.graphics === 'medium' ? Math.min(1.5, window.devicePixelRatio) : Math.min(2, window.devicePixelRatio);
    renderer.setPixelRatio(pr);
    // Low: no shadows, no reflections, no tone mapping, so mid-range phones stay smooth.
    const low = perf || s.graphics === 'low';
    const shadows = s.shadows && !low;
    renderer.toneMapping = low ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    if (!low && !venue) { venue = buildVenue(new URL('../assets/gforce-logo.png', import.meta.url).href); scene.add(venue); floor.material.map = floorTexture(); }
    if (venue) venue.visible = !low;
    floor.material.color.setHex(low ? 0x1a1a19 : 0x3a3d43); floor.material.roughness = low ? 1 : 0.6;
    scene.background.setHex(low ? 0x0d0d0c : 0x0b0d12); scene.fog.color.copy(scene.background);
    glow = !low && s.graphics === 'high'; lively = s.effects !== false;
    rims.forEach(l => { l.visible = !low; }); if (low && fx) fx.visible = false;
    scene.userData.fine = !low; // small robot parts
    scene.traverse(o => { if (o.userData.fine) o.visible = !low; const t = o.userData.relief; if (t) { t.bumpMap = low ? null : t.map; t.color.setHex(low ? 0xffffff : 0xb4b9c4); } });
    scene.environment = low ? null : venueEnv();
    if ('environmentIntensity' in scene) scene.environmentIntensity = 0.75;
    fill.intensity = low ? 0.35 : 0.8; fill.position.set(low ? -120 : -40, 90, low ? -80 : 160);
    hemi.intensity = low ? 1.1 : 0.42; hemi.color.setHex(low ? 0xffffff : 0xc9d8ff);
    sun.intensity = low ? 1.6 : 2.5; sun.color.setHex(low ? 0xffffff : 0xfff2e0);
    renderer.shadowMap.type = s.graphics === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    sun.castShadow = shadows;
    renderer.shadowMap.enabled = shadows;
    const size = s.graphics === 'high' && !perf ? 2048 : 1024;
    if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
  }

  // build every shader in the background, so the first picture does not freeze the page (gives up waiting after 8 s)
  function warm(camera) {
    // High graphics draws into a picture first (post.js), and that needs its own set of shaders
    const t = glow ? new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }) : null;
    if (t) renderer.setRenderTarget(t);
    const ready = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null);
    return Promise.race([ready, new Promise(r => setTimeout(r, 8000))]).catch(() => { }).then(() => { if (t) t.dispose(); });
  }

  function resize() {
    const w = container.clientWidth || window.innerWidth, h = container.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + 'px';
    renderer.domElement.style.height = h + 'px';
    return [w, h];
  }

  applySettings(settings);
  return { renderer, scene, applySettings, resize, sun, draw, show, warm, get fancy() { return !!(venue && venue.visible); }, get glow() { return glow; }, set glow(v) { glow = v; } };
}

/* ---------------- Text + texture helpers ---------------- */

export function textSprite(text, { size = 5, color = '#ffffff', bg = 'rgba(0,0,0,0.55)', font = '600 44px "Space Grotesk", system-ui, sans-serif' } = {}) {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + 28;
  c.width = w; c.height = 64;
  ctx.font = font;
  ctx.fillStyle = bg;
  const r = 14;
  ctx.beginPath(); ctx.roundRect(0, 0, w, 64, r); ctx.fill();
  ctx.fillStyle = color; ctx.textBaseline = 'middle';
  ctx.fillText(text, 14, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  s.scale.set(size * w / 64, size, 1);
  s.renderOrder = 10;
  return s;
}

function tileTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6c7074';
  ctx.fillRect(0, 0, 1024, 1024);
  // subtle foam speckle
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.05})`;
    ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2);
  }
  // tile seams with interlocking tabs (6 x 6 tiles)
  ctx.strokeStyle = 'rgba(25,25,25,0.75)';
  ctx.lineWidth = 3;
  const t = 1024 / 6;
  for (let i = 1; i < 6; i++) {
    for (const vertical of [true, false]) {
      ctx.beginPath();
      for (let k = 0; k <= 48; k++) {
        const along = (k / 48) * 1024;
        const off = (k % 2 === 0 ? -1 : 1) * 4;
        const x = vertical ? i * t + off : along, y = vertical ? along : i * t + off;
        k === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  // every tile a slightly different shade, like used mats
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { ctx.fillStyle = `rgba(${(i * 7 + j * 5) % 3 ? '0,0,0' : '255,255,255'},${0.015 + ((i * 5 + j * 3) % 4) * 0.012})`; ctx.fillRect(i * t, j * t, t, t); }
  // pool of stage light in the middle, and soft shade along the walls
  const pool = ctx.createRadialGradient(512, 512, 120, 512, 512, 720); pool.addColorStop(0, 'rgba(255,255,255,.10)'); pool.addColorStop(0.55, 'rgba(255,255,255,0)'); pool.addColorStop(1, 'rgba(0,0,0,.28)');
  ctx.fillStyle = pool; ctx.fillRect(0, 0, 1024, 1024);
  for (const [x0, y0, x1, y1] of [[0, 0, 34, 0], [1024, 0, 990, 0], [0, 0, 0, 34], [0, 1024, 0, 990]]) { const e = ctx.createLinearGradient(x0, y0, x1, y1); e.addColorStop(0, 'rgba(0,0,0,.42)'); e.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = e; ctx.fillRect(0, 0, 1024, 1024); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------------- Field kit ---------------- */

export class FieldKit {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    scene.add(this.root);
    this.labels = new THREE.Group();
    this.root.add(this.labels);
    this.world = new World();
    this.zones = {};
    this.targets = [];
    this.mats = new Map();
  }

  mat(color, opts = {}) {
    const key = color + JSON.stringify(opts);
    if (!this.mats.has(key)) this.mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1, ...opts }));
    return this.mats.get(key);
  }

  // Common base: 6x6 tiles, 12 in walls, alliance areas.
  base({ left = 'red', right = 'blue', allianceArea = { w: 96, d: 54 }, allianceZ = 0 } = {}) {
    const H = FIELD_HALF;
    const top = new THREE.MeshStandardMaterial({ map: tileTexture(), roughness: 0.9, bumpScale: 1.8 });
    if (this.scene.userData.fine) { top.bumpMap = top.map; top.color.setHex(0xb4b9c4); }
    const tiles = new THREE.Mesh(new THREE.BoxGeometry(2 * H, 0.6, 2 * H),
      [this.mat(0x5f6366), this.mat(0x5f6366), top,
        this.mat(0x5f6366), this.mat(0x5f6366), this.mat(0x5f6366)]);
    tiles.userData.relief = top; tiles.position.y = -0.3; tiles.receiveShadow = true;
    this.root.add(tiles);
    // walls: clear panels on an aluminium frame, ~12 in tall, with a post every 24 in.
    // Each wall has its own materials, so the one between the camera and the robot can fade (fadeWalls).
    const T = 1.2, mtx = new THREE.Matrix4();
    this.walls = [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([nx, nz]) => {
      const panelMat = new THREE.MeshPhysicalMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.18, roughness: 0.1, metalness: 0, depthWrite: false });
      const railMat = new THREE.MeshStandardMaterial({ color: 0xb9bec4, metalness: 0.8, roughness: 0.35 });
      const x = nx * (H + T / 2), z = nz * (H + T / 2), w = nz ? 2 * H + 2 * T : T, d = nz ? T : 2 * H;
      const box = (bw, bh, bd, y, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat); m.position.set(x, y, z); this.root.add(m); return m; };
      box(w, 11, d, 5.5, panelMat); box(w + 0.4, 1, d + 0.6, 11.5, railMat).castShadow = true; box(w + 0.4, 1, d + 0.6, 0.2, railMat);
      const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 12, 1.4), railMat, 7);
      for (let i = 0; i < 7; i++) posts.setMatrixAt(i, mtx.makeTranslation(nz ? (i - 3) * 24 : x, 6, nz ? z : (i - 3) * 24));
      posts.castShadow = true; posts.frustumCulled = false; this.root.add(posts);
      return { nx, nz, panelMat, railMat, faded: false };
    });
    const mat = new THREE.Mesh(new THREE.RingGeometry(H * 1.45, H * 2.1, 4, 1), new THREE.MeshStandardMaterial({ color: 0x151516, roughness: 1 }));
    mat.rotation.x = -Math.PI / 2; mat.rotation.z = Math.PI / 4; mat.position.y = -0.58; mat.receiveShadow = true; this.root.add(mat);
    // alliance areas outside the left/right walls
    const area = (side, color) => {
      const sx = side === 'left' ? -1 : 1;
      const cx = sx * (H + 4 + allianceArea.d / 2);
      const pts = boxPoly(cx, allianceZ, allianceArea.d, allianceArea.w);
      this.tape([...pts, pts[0]], COLORS[color], 2, -0.55);
      const fill = new THREE.Mesh(new THREE.PlaneGeometry(allianceArea.d, allianceArea.w),
        new THREE.MeshBasicMaterial({ color: COLORS[color], transparent: true, opacity: 0.12, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
      fill.rotation.x = -Math.PI / 2; fill.position.set(cx, -0.5, allianceZ); this.root.add(fill);
      this.label(`${color.toUpperCase()} ALLIANCE AREA`, cx, 4, allianceZ, { size: 4 });
    };
    area('left', left); area('right', right);
    this.label('AUDIENCE', 0, 3, H + 22, { size: 5, bg: 'rgba(212,255,26,0.85)', color: '#000' });
  }

  // Flat tape polyline on the tiles.
  tape(points, color, width = 1, y = 0.03) {
    const mat = new THREE.MeshBasicMaterial({ color, polygonOffset: true, polygonOffsetFactor: -2 });
    for (let i = 0; i < points.length - 1; i++) {
      const [ax, az] = points[i], [bx, bz] = points[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 1e-3) continue;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(len + width * 0.5, width), mat);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = -Math.atan2(bz - az, bx - ax);
      m.position.set((ax + bx) / 2, y, (az + bz) / 2);
      m.receiveShadow = true;
      this.root.add(m);
    }
  }

  // A named zone (polygon in x/z). Drawn as a translucent fill; optional tape border.
  zone(id, pts, { color = COLORS.white, opacity = 0.16, border = true, borderWidth = 1, label = null } = {}) {
    this.zones[id] = pts;
    const shape = new THREE.Shape();
    // Shape lives in x/y; we map y = -z then rotate -90deg about x so it lands on the floor.
    pts.forEach(([x, z], i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)));
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.02;
    this.root.add(m);
    if (border) this.tape([...pts, pts[0]], color, borderWidth);
    if (label) {
      const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cz = pts.reduce((a, p) => a + p[1], 0) / pts.length;
      this.label(label, cx, 2.5, cz, { size: 2.6 });
    }
    return m;
  }

  box({ x = 0, y = 0, z = 0, w, h, d, rot = 0, color = COLORS.gray, collide = false, name = 'structure', mat = null, cast = true, opacity }) {
    const material = mat || (opacity != null ? new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.5 }) : this.mat(color));
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y + h / 2, z); m.rotation.y = rot;
    m.castShadow = cast; m.receiveShadow = true;
    this.root.add(m);
    if (collide) this.world.addPoly(boxPoly(x, z, w, d, rot), name);
    return m;
  }

  // Cylinder/pipe between two 3D points.
  pipe(a, b, r = 0.6, color = COLORS.gray, opts = {}) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const len = va.distanceTo(vb);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 12), opts.mat || this.mat(color, { metalness: 0.6, roughness: 0.35 }));
    m.position.copy(va).add(vb).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
    m.castShadow = true;
    this.root.add(m);
    return m;
  }

  post(x, z, r, h, color = COLORS.gray, name = 'structure', collide = true) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 12), this.mat(color, { metalness: 0.6, roughness: 0.35 }));
    m.position.set(x, h / 2, z); m.castShadow = true;
    this.root.add(m);
    if (collide) this.world.addCircle(x, z, r, name);
    return m;
  }

  collidePoly(pts, name) { this.world.addPoly(pts, name); }

  label(text, x, y, z, opts) {
    const s = textSprite(nice(text), opts);
    s.position.set(x, y, z);
    this.labels.add(s);
    return s;
  }

  // A flat panel with a visual AprilTag-style marker + its official ID number.
  tagPanel(id, x, y, z, rotY, size = 6) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#000'; ctx.fillRect(12, 12, 104, 104);
    ctx.fillStyle = '#fff'; ctx.fillRect(28, 28, 72, 72);
    ctx.fillStyle = '#000'; ctx.font = 'bold 40px Orbitron, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(id), 64, 66);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.rotation.y = rotY;
    this.root.add(m);
    return m;
  }

  // see through the wall the camera is standing behind
  fadeWalls(cam, on) {
    for (const w of this.walls || []) {
      const hide = on && cam.position.x * w.nx + cam.position.z * w.nz > FIELD_HALF - 3;
      if (hide === w.faded) continue;
      w.faded = hide; w.panelMat.opacity = hide ? 0.04 : 0.18;
      w.railMat.transparent = hide; w.railMat.opacity = hide ? 0.14 : 1; w.railMat.depthWrite = !hide; w.railMat.needsUpdate = true;
    }
  }

  // Field labels: one readable size on the screen, never cut off, never on top of each other,
  // the scoreboard or the robot. The nearest label wins.
  layoutLabels(cam, view, robot, dt) {
    if (!this.labels.visible || !view || !view.h) return;
    const { w, h, list } = view, v = this.tmpV || (this.tmpV = new THREE.Vector3()), flat = !!cam.isOrthographicCamera, taken = list.slice();
    cam.updateMatrixWorld();
    const unit = flat ? (cam.top - cam.bottom) / cam.zoom / h : 2 * Math.tan(cam.fov * Math.PI / 360) / h; // world size of a pixel (at distance 1)
    const place = (x, y, z) => { v.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); const d = -v.z; v.applyMatrix4(cam.projectionMatrix); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h, d]; };
    if (robot && !flat) { const [x, y, d] = place(robot.x, 7, robot.z); if (d > 1) { const r = 10 / (unit * d); taken.push([x - r, y - r, x + r, y + r]); } }
    const small = w < 600, all = this.labels.children.map(s => ({ s, p: place(s.position.x, s.position.y, s.position.z) })).sort((a, b) => a.p[2] - b.p[2]);
    for (const { s, p: [x, y, d] } of all) {
      const tall = flat ? (small ? 15 : 18) : Math.max(small ? 17 : 20, Math.min(small ? 21 : 26, 2600 / Math.max(1, d))), wide = tall * (s.userData.ratio || (s.userData.ratio = s.scale.x / s.scale.y));
      const box = [x - wide / 2, y - tall / 2, x + wide / 2, y + tall / 2];
      const ok = d > 1 && box[0] > 4 && box[1] > 4 && box[2] < w - 4 && box[3] < h - 4 && !taken.some(t => box[0] < t[2] + 4 && box[2] > t[0] - 4 && box[1] < t[3] + 3 && box[3] > t[1] - 3);
      if (ok) taken.push(box);
      const size = tall * unit * (flat ? 1 : Math.max(1, d)); s.scale.set(size * s.userData.ratio, size, 1);
      // gone at once when it would clash, back with a short fade once there has been room for a moment
      const u = s.userData, first = u.free === undefined; u.free = ok ? (first ? 1 : u.free + (dt || 1)) : 0;
      s.material.opacity = Math.max(0, Math.min(1, (u.free - 0.2) * 6));
      s.visible = s.material.opacity > 0.01;
    }
  }

  target(t) { this.targets.push(t); return t; }

  setLabelsVisible(v) { this.labels.visible = v; }
}

/* ---------------- Game piece meshes ---------------- */

const pieceGeoCache = new Map();
const pieceMatCache = new Map();
let seamTex = null;
// a light ball texture: a moulding seam and a few dimples, tinted by the material colour
function seamTexture() {
  if (seamTex) return seamTex;
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 64);
  x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(0, 30, 128, 4);
  for (let i = 0; i < 90; i++) { x.fillStyle = 'rgba(0,0,0,0.07)'; x.beginPath(); x.arc((i * 37) % 128, 6 + ((i * 53) % 52), 2.2, 0, Math.PI * 2); x.fill(); }
  seamTex = new THREE.CanvasTexture(c); seamTex.colorSpace = THREE.SRGBColorSpace;
  return seamTex;
}
export function pieceMesh(kind, color) {
  let geo;
  const key = kind;
  if (!pieceGeoCache.has(key)) {
    if (kind === 'hex') geo = new THREE.CylinderGeometry(1.5 / Math.cos(Math.PI / 6), 1.5 / Math.cos(Math.PI / 6), 0.5, 6);
    else if (kind === 'sample') geo = new THREE.BoxGeometry(1.5, 1.5, 3.5);
    else if (kind.startsWith('ball')) geo = new THREE.SphereGeometry(parseFloat(kind.slice(4)) / 2, 20, 14);
    pieceGeoCache.set(key, geo);
  }
  geo = pieceGeoCache.get(key);
  const mk = kind + ':' + color;
  if (!pieceMatCache.has(mk)) pieceMatCache.set(mk, kind.startsWith('ball')
    ? new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.02, map: seamTexture() })
    : new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.05 }));
  const m = new THREE.Mesh(geo, pieceMatCache.get(mk));
  m.castShadow = true;
  return m;
}
