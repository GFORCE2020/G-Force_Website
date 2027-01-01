// scene.js — renderer, lights, the common FTC field base and a small "field kit"
// that season files use to place their own elements. Units: inches. Origin: field centre.
// +x = right and +z = toward the audience, as seen from the audience.
import * as THREE from 'three';
import { World, boxPoly, FIELD_HALF } from './physics.js';
import { buildVenue, floorTexture } from './venue.js';
import { createPost } from './post.js';
import { nice } from './text.js';
import { level, learn, report, createPacer } from './quality.js';
import { createFx, createWatcher, SIDE } from './fx.js';

export const COLORS = {
  red: 0xe02424, blue: 0x1f5fe0, white: 0xf2f2f2, yellow: 0xffd21a,
  orange: 0xff7a1a, lime: 0xd4ff1a, tile: 0x6f7377, gray: 0x8a8f96,
};

const TILE_TINT = 0xc3c7cf; // Medium and High have more light on the floor than Low

// Ultra: a lamp is not a point, so a shadow is sharp where things touch and softer further away. First look how far
// above this spot the thing is that blocks the light, then mix that wide. It takes the place of three's plain shadow type.
const PLAIN = 'shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );', softReady = THREE.ShaderChunk.shadowmap_pars_fragment.includes(PLAIN);
if (softReady) THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(PLAIN, 'shadow = lampShadow( shadowMap, shadowMapSize, shadowCoord.xyz );').replace('float getShadow( sampler2D', `float lampShadow( sampler2D m, vec2 size, vec3 c ) {
    float turn = 6.2832 * fract( 52.9829189 * fract( dot( floor( gl_FragCoord.xy ), vec2( .06711056, .00583715 ) ) ) ), far = 0., hits = 0.;
    for ( int i = 0; i < 10; i ++ ) { float a = turn + float( i ) * 2.39996, r = sqrt( ( float( i ) + .5 ) / 10. ) * .003, z = unpackRGBAToDepth( texture2D( m, c.xy + vec2( cos( a ), sin( a ) ) * r ) ); if ( z < c.z - r * .3 ) { far += z; hits += 1.; } }
    if ( hits < .5 ) return texture2DCompare( m, c.xy, c.z );
    float wide = clamp( ( c.z - far / hits ) * .026, 1.3 / size.x, .0035 ), s = 0.;
    for ( int i = 0; i < 20; i ++ ) { float a = turn + float( i ) * 2.39996, r = sqrt( ( float( i ) + .5 ) / 20. ) * wide; s += texture2DCompare( m, c.xy + vec2( cos( a ), sin( a ) ) * r, c.z - r * .3 ); }
    return s / 20.;
  }
  float getShadow( sampler2D`);

export function createRenderer(container, settings) {
  const renderer = new THREE.WebGLRenderer({ antialias: level(settings) !== 'low', preserveDrawingBuffer: false, alpha: false, powerPreference: 'high-performance' });
  learn(renderer.getContext());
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
  sun.shadow.camera.left = -104; sun.shadow.camera.right = 104;
  sun.shadow.camera.top = 104; sun.shadow.camera.bottom = -104;
  sun.shadow.camera.near = 50; sun.shadow.camera.far = 500;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.12;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xffd7b0, 0.35);
  fill.position.set(-120, 90, -80);
  scene.add(fill);

  // coloured light from the two alliance sides, low, so it catches edges and not the floor
  const rims = [[0xff4a38, -160], [0x3f7dff, 160]].map(([c, x]) => { const l = new THREE.DirectionalLight(c, 0.4); l.position.set(x, 18, -50); scene.add(l); return l; });

  // soft venue reflections for metal parts (medium and high): a tiny made-up room, blurred by PMREM
  // Ultra has its own, with sharper and brighter lamps, so edges and metal shine more clearly
  const envs = {};
  function venueEnv(fine) {
    if (envs[fine]) return envs[fine];
    const room = new THREE.Scene();
    const geo = new THREE.SphereGeometry(100, 24, 12), col = [];
    for (let i = 0; i < geo.attributes.position.count; i++) { const y = geo.attributes.position.getY(i) / 100; const v = y < -0.15 ? 0.1 : fine ? 0.24 + Math.max(0, y) * 0.12 : 0.34 + Math.max(0, y) * 0.2; col.push(v, v, v * 1.05); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    room.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    // a few ceiling light panels
    for (const [x, z] of [[-40, -30], [40, -30], [-40, 30], [40, 30], [0, 0]]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(fine ? 34 : 26, fine ? 12 : 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5, 5.2).multiplyScalar(fine ? 1.9 : 1) }));
      p.position.set(x, 80, z); p.rotation.x = Math.PI / 2; room.add(p);
    }
    // the hall's coloured lights, so metal picks up red, blue and lime edges
    for (const [x, z, c] of [[-85, 0, 0xff3a2a], [85, 0, 0x2f6bff], [0, -85, 0xd4ff1a]]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(120, 9), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(fine ? 3.4 : 2.2), side: THREE.DoubleSide }));
      p.position.set(x, 14, z); p.lookAt(0, 14, 0); room.add(p);
    }
    const pm = new THREE.PMREMGenerator(renderer);
    envs[fine] = pm.fromScene(room, fine ? 0.012 : 0.04).texture; pm.dispose();
    return envs[fine];
  }

  // venue floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshStandardMaterial({ color: 0x1a1a19, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.62; floor.receiveShadow = true;
  scene.add(floor);

  // the hall (Medium and High) and the finishing pass (High), made when first needed
  let venue = null, post = null, fine = false, base = 1, glow = false, fx = null, watch = null, lively = true;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  // with the finishing pass the scene is drawn smaller inside it and the canvas keeps its size; without it the canvas itself changes
  const pacer = createPacer(renderer.getContext(), k => { if (!glow) { renderer.setPixelRatio(base * k); } report({ size: k }, view.game); });
  function draw(camera) {
    if (fine && ++seen % 60 === 0) polish();
    pacer.begin();
    if (glow) { if (!post || post.fine !== fine) { if (post) post.dispose(); post = createPost(renderer, false, fine); } post(scene, camera, pacer.size); } else renderer.render(scene, camera);
    pacer.end();
  }
  // textures stay sharp at low angles: how much the graphics chip allows on Ultra
  // and painted parts get a cleaner, slightly glossier finish there (robots that come later too: draw calls this now and then)
  let seen = 0;
  function polish() {
    scene.traverse(o => { for (const m of [].concat(o.material || [])) { if (!m.isMeshStandardMaterial || m.bumpMap || m.roughness > 0.84 && !m.userData.rough) continue; if (m.userData.rough === undefined) m.userData.rough = m.roughness; m.roughness = m.userData.rough * (fine && m.metalness < 0.4 ? 0.8 : 1); } });
  }
  function sharpen() {
    polish();
    const a = Math.min(fine ? 16 : 8, renderer.capabilities.getMaxAnisotropy());
    scene.traverse(o => { for (const m of [].concat(o.material || [])) for (const t of [m.map, m.bumpMap]) if (t && t.anisotropy > 1 && t.anisotropy !== a && !(t.anisotropy > a)) { t.anisotropy = a; if (t.version) t.needsUpdate = true; } });
  }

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
    const perf = s.performance, lv = level(s), rich = lv === 'high' || lv === 'ultra';
    const pr = perf ? Math.min(1, window.devicePixelRatio) * 0.75
      : lv === 'low' ? Math.min(1, window.devicePixelRatio)
      : lv === 'medium' ? Math.min(1.5, window.devicePixelRatio) : Math.min(2, window.devicePixelRatio);
    base = pr; fine = lv === 'ultra' && !perf; renderer.setPixelRatio(pr);
    pacer.reset(fine && pr < 1.5 ? 1.4 : 1); // Ultra draws extra sharp when the graphics chip has time left
    // Low: no shadows, no reflections, no tone mapping, so mid-range phones stay smooth.
    const low = perf || lv === 'low';
    const shadows = s.shadows && !low;
    renderer.toneMapping = low ? THREE.NoToneMapping : THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.06;
    if (!low && !venue) { venue = buildVenue(new URL('../assets/gforce-logo.png', import.meta.url).href); scene.add(venue); floor.material.map = floorTexture(); }
    if (venue) venue.visible = !low;
    floor.material.color.setHex(low ? 0x1a1a19 : 0x3a3d43); floor.material.roughness = low ? 1 : 0.6;
    scene.background.setHex(low ? 0x0d0d0c : 0x12151c); scene.fog.color.copy(scene.background);
    glow = !low && rich; lively = s.effects !== false;
    rims.forEach(l => { l.visible = !low; }); if (low && fx) fx.visible = false;
    scene.userData.fine = !low; // small robot parts
    scene.traverse(o => { if (o.userData.fine) o.visible = !low; const t = o.userData.relief; if (t) { t.bumpMap = low ? null : t.userData.bump; t.color.setHex(low ? 0xffffff : TILE_TINT); } });
    scene.environment = low ? null : venueEnv(fine);
    if ('environmentIntensity' in scene) scene.environmentIntensity = fine ? 0.95 : 1.15;
    fill.intensity = low ? 0.35 : fine ? 0.5 : 0.7; fill.position.set(low ? -120 : -40, 90, low ? -80 : 160);
    hemi.intensity = low ? 1.1 : fine ? 0.72 : 1.0; hemi.color.setHex(low ? 0xffffff : 0xf1f4ff); hemi.groundColor.setHex(low ? 0x2a2a2a : 0x4a4c50);
    sun.intensity = low ? 1.6 : fine ? 3.5 : 2.7; sun.color.setHex(low ? 0xffffff : 0xfff6ea);
    renderer.shadowMap.type = fine && softReady ? THREE.BasicShadowMap : rich ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    sun.castShadow = shadows;
    renderer.shadowMap.enabled = shadows;
    const size = rich && !perf ? Math.min(4096, renderer.capabilities.maxTextureSize) : 1024;
    if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    sharpen();
    scene.traverse(o => { for (const m of [].concat(o.material || [])) m.needsUpdate = true; });
    report({ level: lv, size: 1, perf: !!perf }, view.game);
  }

  // build every shader in the background, so the first picture does not freeze the page (gives up waiting after 8 s)
  function warm(camera) {
    pacer.probe(); sharpen();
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

  const view = { game: false, get shrunk() { return glow ? 1 : pacer.size; }, pace: gap => pacer.tick(gap), pacer, renderer, scene, applySettings, resize, sun, draw, show, warm, get fancy() { return !!(venue && venue.visible); }, get glow() { return glow; }, set glow(v) { glow = v; } };
  applySettings(settings);
  return view;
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

// The foam floor: 6 x 6 grey mats that lock together with square teeth. Returns the colour picture and a
// height picture (pebbled foam, dipped seams) for the light to catch on Medium and High.
function tileTextures() {
  const N = 2048, t = N / 6, mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return [c, c.getContext('2d')]; };
  const [c, x] = mk(), [hc, h] = mk();
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  x.fillStyle = '#74787c'; x.fillRect(0, 0, N, N); h.fillStyle = '#b4b4b4'; h.fillRect(0, 0, N, N);
  // every mat a slightly different shade
  for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) { const v = rnd() - 0.5; x.fillStyle = v < 0 ? `rgba(0,0,0,${-v * 0.09})` : `rgba(255,255,255,${v * 0.07})`; x.fillRect(i * t, k * t, t, t); }
  // foam grain: one small patch, repeated
  const g = document.createElement('canvas'); g.width = g.height = 256; const q = g.getContext('2d'), gh = document.createElement('canvas'); gh.width = gh.height = 256; const w = gh.getContext('2d');
  for (let i = 0; i < 5200; i++) { const a = rnd() * 256, b = rnd() * 256, dark = rnd() < 0.5; q.fillStyle = dark ? `rgba(0,0,0,${rnd() * 0.07})` : `rgba(255,255,255,${rnd() * 0.06})`; q.fillRect(a, b, 2, 2); w.fillStyle = dark ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.2)'; w.beginPath(); w.arc(a, b, 1.7, 0, 7); w.fill(); }
  x.fillStyle = x.createPattern(g, 'repeat'); x.fillRect(0, 0, N, N); h.fillStyle = h.createPattern(gh, 'repeat'); h.fillRect(0, 0, N, N);
  // light scuffs from wheels
  x.lineCap = 'round';
  for (let i = 0; i < 46; i++) { const a = rnd() * N, b = rnd() * N, d = rnd() * 6.3, l = 40 + rnd() * 170; x.strokeStyle = `rgba(${rnd() < 0.6 ? '25,25,28' : '225,228,232'},${0.02 + rnd() * 0.035})`; x.lineWidth = 5 + rnd() * 11; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + Math.cos(d + 0.5) * l * 0.5, b + Math.sin(d + 0.5) * l * 0.5, a + Math.cos(d) * l, b + Math.sin(d) * l); x.stroke(); }
  // the locking teeth, 1.5 in wide
  const step = N / 96, deep = 7;
  for (let i = 1; i < 6; i++) for (const up of [true, false]) {
    const path = new Path2D();
    for (let k = 0; k <= 96; k++) {
      const off = i * t + (k % 2 ? deep : -deep), a = k * step, b = Math.min(N, a + step), P = (u, v) => up ? [u, v] : [v, u];
      if (k) path.lineTo(...P(off, a)); else path.moveTo(...P(off, a)); path.lineTo(...P(off, b));
    }
    x.lineJoin = 'round'; x.strokeStyle = 'rgba(20,21,24,.16)'; x.lineWidth = 7; x.stroke(path); x.strokeStyle = 'rgba(20,21,24,.55)'; x.lineWidth = 2.2; x.stroke(path);
    h.strokeStyle = 'rgba(0,0,0,.35)'; h.lineWidth = 7; h.stroke(path); h.strokeStyle = '#000'; h.lineWidth = 3; h.stroke(path);
  }
  // soft shade along the walls
  for (const [x0, y0, x1, y1] of [[0, 0, 60, 0], [N, 0, N - 60, 0], [0, 0, 0, 60], [0, N, 0, N - 60]]) { const e = x.createLinearGradient(x0, y0, x1, y1); e.addColorStop(0, 'rgba(0,0,0,.34)'); e.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = e; x.fillRect(0, 0, N, N); }
  const map = new THREE.CanvasTexture(c), bump = new THREE.CanvasTexture(hc); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = bump.anisotropy = 8;
  return { map, bump };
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
    const foam = tileTextures(), top = new THREE.MeshStandardMaterial({ map: foam.map, roughness: 0.82, bumpScale: 1.4 });
    top.userData.bump = foam.bump; if (this.scene.userData.fine) { top.bumpMap = foam.bump; top.color.setHex(TILE_TINT); }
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
// The balls are hollow shells with real holes. The texture says where the holes are: they are spread evenly
// over the ball, and see-through is really cut away, so you look at the inside of the far side.
const holeTex = new Map();
function holeTexture(n) {
  if (holeTex.has(n)) return holeTex.get(n);
  const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), img = x.createImageData(W, H), size = 1.02 / Math.sqrt(n), spots = [];
  for (let i = 0; i < n; i++) { const y = 1 - (2 * i + 1) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; spots.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
  for (let j = 0; j < H; j++) {
    const t = (j + 0.5) / H * Math.PI, y = Math.cos(t), r = Math.sin(t), seam = Math.abs(j - H / 2) < 1.2 ? 0.86 : 1;
    for (let i = 0; i < W; i++) {
      const u = (i + 0.5) / W * Math.PI * 2, px = -Math.cos(u) * r, pz = Math.sin(u) * r; let best = -1;
      for (const s of spots) { const d = px * s[0] + y * s[1] + pz * s[2]; if (d > best) best = d; }
      const edge = Math.acos(Math.min(1, best)) - size, k = (j * W + i) * 4; // how far from the edge of the nearest hole
      const g = 255 * Math.min(seam, edge < 0.05 ? 0.72 + Math.max(0, edge) * 5.6 : 1); // the rounded rim is darker
      img.data[k] = img.data[k + 1] = img.data[k + 2] = g; img.data[k + 3] = Math.max(1, Math.min(255, 128 + edge * 2200));
    }
  }
  x.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.anisotropy = 4; holeTex.set(n, tex);
  return tex;
}
function shellMaterial(color, holes) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.34, metalness: 0, map: holeTexture(holes), alphaTest: 0.5, side: THREE.DoubleSide, shadowSide: THREE.FrontSide });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n if (!gl_FrontFacing) diffuseColor.rgb *= 0.38;'); }; // little light gets inside
  m.customProgramCacheKey = () => 'shell';
  return m;
}
export function pieceMesh(kind, color) {
  let geo;
  const key = kind;
  if (!pieceGeoCache.has(key)) {
    if (kind === 'hex') geo = new THREE.CylinderGeometry(1.5 / Math.cos(Math.PI / 6), 1.5 / Math.cos(Math.PI / 6), 0.5, 6);
    else if (kind === 'sample') geo = new THREE.BoxGeometry(1.5, 1.5, 3.5);
    else if (kind.startsWith('ball')) geo = new THREE.SphereGeometry(parseFloat(kind.slice(4)) / 2, 28, 18);
    pieceGeoCache.set(key, geo);
  }
  geo = pieceGeoCache.get(key);
  const mk = kind + ':' + color;
  if (!pieceMatCache.has(mk)) pieceMatCache.set(mk, kind.startsWith('ball')
    ? shellMaterial(color, parseFloat(kind.slice(4)) > 4 ? 38 : 26)
    : new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.05 }));
  const m = new THREE.Mesh(geo, pieceMatCache.get(mk));
  m.castShadow = true;
  return m;
}
