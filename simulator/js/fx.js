// fx.js — the confetti at the end of a match, and what the crowd and camera should react to.
// Looks only: it watches the game and never changes it. Off on Low graphics.
// The graphics card moves every piece from its start values, so a frame costs almost nothing here.
import * as THREE from 'three';

const VERT = `attribute vec3 vel; attribute vec3 col; attribute vec4 life; attribute float grav; uniform float t, px;
  varying vec3 c; varying float k, s;
  void main(){
    float age = t - life.x; k = age / life.y; c = col; s = life.x * 37. + life.z * 11.;
    if (k < 0. || k > 1.) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
    vec3 p = position + vel * (1. - exp(-life.w * age)) / life.w; p.y -= grav * age * age * .5;
    if (grav > 0. && p.y < .25) p.y = .25;
    vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v;
    gl_PointSize = max(1., life.z * px * projectionMatrix[1][1] / (projectionMatrix[3][3] > .5 ? 1. : max(1., -v.z)));
  }`;
const PAPER = `uniform float t; varying vec3 c; varying float k, s; void main(){ vec2 q = gl_PointCoord - .5; float r = s + t * (2. + fract(s) * 3.), f = cos(t * (4. + fract(s * 3.) * 5.) + s);
  q = mat2(cos(r), -sin(r), sin(r), cos(r)) * q; if (abs(q.x) > .34 * abs(f) + .03 || abs(q.y) > .24) discard;
  gl_FragColor = vec4(c * (.45 + .55 * abs(f)), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`;

function pool(scene, max, fragmentShader, blending) {
  const g = new THREE.BufferGeometry(), at = {};
  for (const [name, n] of [['position', 3], ['vel', 3], ['col', 3], ['life', 4], ['grav', 1]]) { at[name] = new THREE.BufferAttribute(new Float32Array(max * n), n); at[name].setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, at[name]); }
  for (let i = 0; i < max; i++) at.life.setXYZW(i, -99, 0.01, 0, 1);
  const uniforms = { t: { value: 0 }, px: { value: 400 } };
  const mesh = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, transparent: blending === THREE.AdditiveBlending, depthWrite: blending !== THREE.AdditiveBlending, blending }));
  const size = new THREE.Vector2(); let next = 0;
  mesh.frustumCulled = false; mesh.renderOrder = 4;
  mesh.onBeforeRender = r => { r.getDrawingBufferSize(size); uniforms.px.value = size.y / 2; };
  scene.add(mesh);
  return {
    mesh, uniforms,
    emit(p, v, c, { life = 0.6, size: s = 1, drag = 2, grav = 0, delay = 0 } = {}) {
      const i = next; next = (next + 1) % max;
      at.position.setXYZ(i, ...p); at.vel.setXYZ(i, ...v); at.col.setXYZ(i, c.r, c.g, c.b);
      at.life.setXYZW(i, uniforms.t.value + delay, life, s, drag); at.grav.setX(i, grav);
      for (const k in at) at[k].needsUpdate = true;
    },
  };
}

const rand = (a, b) => a + Math.random() * (b - a);
const PARTY = [0xd4ff1a, 0xff3b3b, 0x2f7bff, 0xffffff, 0xffb21a, 0x35d07f].map(h => new THREE.Color(h));
export const SIDE = { red: new THREE.Color(0xff2a22), blue: new THREE.Color(0x2468ff), none: new THREE.Color(0xd4ff1a) };

export function createFx(scene) {
  const paper = pool(scene, 700, PAPER, THREE.NormalBlending);
  const api = {
    confetti(n = 400) {
      for (let i = 0; i < n; i++) { // cannons in the four corners of the field
        const sx = i & 1 ? 1 : -1, sz = i & 2 ? 1 : -1, v = rand(70, 190);
        paper.emit([sx * 76, 10, sz * 76], [-sx * v * rand(0.25, 0.95), v * rand(0.9, 1.5), -sz * v * rand(0.25, 0.95)], PARTY[i % PARTY.length], { life: rand(3, 5.5), size: rand(1.6, 2.6), drag: 1.5, grav: rand(9, 14), delay: rand(0, 0.5) });
      }
    },
    tick(dt) {
      paper.uniforms.t.value += dt;
    },
    set visible(v) { paper.mesh.visible = v; },
  };
  return api;
}

// Watches one game. Returns what the hall and the camera should do.
export function createWatcher(fx) {
  const v = new THREE.Vector3();
  let air = new Set(), log = null, count = 0, period = '', speed = 0;
  return function watch({ match, pieces, robot }) {
    const out = { hype: 0, kick: 0 };
    const now = new Set(pieces.flying);
    for (const f of now) if (!air.has(f) && v.copy(f.to).sub(f.from).length() > 24) out.kick = 0.35; // a shot
    air = now;
    if (match.log !== log) { log = match.log; count = log.length; }
    if (log.length > count) {
      const pts = log.slice(count).reduce((a, e) => a + e.pts, 0); count = log.length;
      out.hype = Math.min(1, 0.35 + pts / 25); out.kick = Math.max(out.kick, Math.min(1, pts / 20));
    } else count = log.length;
    if (match.period !== period) {
      if (match.period === 'END') { fx.confetti(600); out.hype = 1.6; }
      else if ((match.period === 'AUTO' || match.period === 'TELEOP') && match.kind === 'match') out.hype = 1;
      period = match.period;
    }
    const s = Math.hypot(robot.vx, robot.vz); if (speed - s > 28) out.kick = Math.max(out.kick, 0.6); speed = s; // ran into something
    return out;
  };
}
