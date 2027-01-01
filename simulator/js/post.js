// post.js — the finishing pass on High and Ultra graphics: contact shadows (ambient occlusion), light glow
// (bloom), smooth edges and a film-like colour grade.
// Written for this simulator with plain three.js render targets, no extra library.
import * as THREE from 'three';

const VERT = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';

// clear = true keeps the empty parts of the picture see-through (the home page film has words behind it)
// fine = true (Ultra) looks closer: more samples for the contact shadows, and a light sharpening
export function createPost(renderer, clear = false, fine = false) {
  const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, flat = { ...opt, depthBuffer: false };
  const full = new THREE.WebGLRenderTarget(4, 4, { ...opt, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
  const rt = () => new THREE.WebGLRenderTarget(4, 4, flat), a = rt(), b = rt(), wa = rt(), wb = rt(), ao1 = rt(), ao2 = rt();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const mat = (uniforms, frag, toneMapped = false) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: `varying vec2 u; uniform sampler2D t; ${frag}`, uniforms: { t: { value: null }, ...uniforms }, toneMapped, depthTest: false, depthWrite: false });
  // dark creases where things touch: compare each point with its neighbours in the depth picture
  const occ = mat({ nf: { value: new THREE.Vector2() }, pr: { value: new THREE.Vector4() }, d: { value: new THREE.Vector2() } }, `uniform vec2 nf, d; uniform vec4 pr;
    float vz(vec2 q){ float z = texture2D(t, q).r; return nf.x * nf.y / ((nf.y - nf.x) * z - nf.y); }
    vec3 at(vec2 q){ float z = vz(q); return vec3((q * 2. - 1. + pr.zw) * -z / pr.xy, z); }
    void main(){
      vec3 p = at(u); if (-p.z > 420.) { gl_FragColor = vec4(1., p.z, 0., 1.); return; }
      vec3 l = p - at(u - vec2(d.x, 0.)), r = at(u + vec2(d.x, 0.)) - p, o = p - at(u - vec2(0., d.y)), q = at(u + vec2(0., d.y)) - p;
      vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(o.z) < abs(q.z) ? o : q));
      float R = ${fine ? '9.' : '8.'}, s = min(.12, R * pr.y * .5 / -p.z), w = fract(52.9829 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711, .005837)))) * 6.2832, sum = 0.;
      for (int i = 0; i < ${fine ? 20 : 12}; i++) {
        float k = ${fine ? 'pow((float(i) + .5) / 20., 1.4)' : '(float(i) + .5) / 12.'}, g = w + float(i) * 2.4;
        vec3 v = at(u + vec2(cos(g) * d.x / d.y, sin(g)) * s * k) - p; float e = dot(v, v);
        sum += max(0., dot(v, n) - .05 + p.z * .0012) / (e + .6) * smoothstep(R * R * 1.6, 0., e);
      }
      gl_FragColor = vec4(max(0., 1. - sum * ${fine ? '.235' : '.36'}), p.z, 0., 1.);
    }`);
  const soft = mat({ d: { value: new THREE.Vector2() } }, `uniform vec2 d; void main(){ vec2 m = texture2D(t, u).rg; float s = 0., w = 0.;
      for (int x = -2; x < 2; x++) for (int y = -2; y < 2; y++) { vec2 q = texture2D(t, u + (vec2(float(x), float(y)) + .5) * d).rg; float k = max(.001, 1. - abs(q.g - m.g) * .25); s += q.r * k; w += k; }
      gl_FragColor = vec4(s / w, m.g, 0., 1.); }`);
  // only light brighter than white glows, so tiles and labels stay crisp
  const bright = mat({}, 'void main(){ vec3 c = min(texture2D(t,u).rgb, vec3(6.)); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(1.02, 1.9, l), 1.); }');
  const copy = mat({}, 'void main(){ gl_FragColor = texture2D(t, u); }');
  const blur = mat({ d: { value: new THREE.Vector2() } }, `uniform vec2 d;
    void main(){ vec3 c = texture2D(t,u).rgb * .227;
      c += (texture2D(t,u+d*1.38).rgb + texture2D(t,u-d*1.38).rgb) * .316;
      c += (texture2D(t,u+d*3.23).rgb + texture2D(t,u-d*3.23).rgb) * .0703; gl_FragColor = vec4(c, 1.); }`);
  const mix = mat({ g: { value: null }, h: { value: null }, o: { value: null }, k: { value: 1 }, al: { value: clear ? 1 : 0 }, px: { value: new THREE.Vector2() } }, `uniform sampler2D g, h, o; uniform float k, al; uniform vec2 px;
    void main(){ vec4 s = texture2D(t,u); float A = mix(1., clamp(s.a, 0., 1.), al); vec3 c = s.rgb / max(A, .004);${fine ? ` vec3 n1 = texture2D(t, u + vec2(px.x, 0.)).rgb, n2 = texture2D(t, u - vec2(px.x, 0.)).rgb, n3 = texture2D(t, u + vec2(0., px.y)).rgb, n4 = texture2D(t, u - vec2(0., px.y)).rgb;
      c = clamp(c + (c * 4. - n1 - n2 - n3 - n4) * .11, min(c, min(min(n1, n2), min(n3, n4))), max(c, max(max(n1, n2), max(n3, n4))));` : ''} float l = max(c.r, max(c.g, c.b));
      c *= mix(1., texture2D(o,u).r, k * (1. - smoothstep(.8, 1.5, l)));
      vec3 w = texture2D(g,u).rgb * .5 + texture2D(h,u).rgb * .4; c += w; A = max(A, clamp(max(w.r, max(w.g, w.b)), 0., 1.) * al); vec2 q = u - .5; c *= 1. - dot(q,q) * .42 * (1. - al); gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      c = gl_FragColor.rgb; float y = dot(c, vec3(.2126, .7152, .0722));
      c = mix(vec3(y), c, 1.06); c = mix(c, c * c * (3. - 2. * c), .3);
      gl_FragColor = vec4(max(c, 0.), 1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
      gl_FragColor = vec4(max(gl_FragColor.rgb, 0.) * A, A);
    }`, true);
  const size = new THREE.Vector2();
  const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(scene, cam); };
  const smooth = (from, to, steps) => { for (const k of steps) { blur.uniforms.t.value = from.texture; blur.uniforms.d.value.set(k / from.width, 0); pass(blur, to); blur.uniforms.t.value = to.texture; blur.uniforms.d.value.set(0, k / from.height); pass(blur, from); } };
  // scale: draw the scene smaller or larger than the canvas
  function render(world, view, scale = 1) {
    renderer.getDrawingBufferSize(size);
    const w = Math.max(4, Math.round(size.x * scale)), h = Math.max(4, Math.round(size.y * scale)), part = (r, k) => r.setSize(Math.ceil(w / k), Math.ceil(h / k));
    if (full.width !== w || full.height !== h) { full.setSize(w, h); for (const [k, ...l] of [[4, a, b], [16, wa, wb], [2, ao1, ao2]]) l.forEach(r => part(r, k)); }
    renderer.setRenderTarget(full); renderer.render(world, view);
    const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
    const deep = !!view.isPerspectiveCamera; // the flat top-down view does not need it
    if (deep) {
      const e = view.projectionMatrix.elements, i = occ.uniforms;
      i.t.value = full.depthTexture; i.nf.value.set(view.near, view.far); i.pr.value.set(e[0], e[5], e[8], e[9]); i.d.value.set(1 / ao1.width, 1 / ao1.height); pass(occ, ao1);
      soft.uniforms.t.value = ao1.texture; soft.uniforms.d.value.copy(i.d.value); pass(soft, ao2);
    }
    bright.uniforms.t.value = full.texture; pass(bright, a);
    smooth(a, b, [1, 2.2]); copy.uniforms.t.value = a.texture; pass(copy, wa); smooth(wa, wb, [1, 2]); // a tight glow and a wide one
    const m = mix.uniforms; m.t.value = full.texture; m.g.value = a.texture; m.h.value = wa.texture; m.o.value = ao2.texture; m.k.value = deep ? 1 : 0; m.px.value.set(1 / w, 1 / h); pass(mix, null);
    renderer.shadowMap.autoUpdate = auto;
  }
  render.fine = fine;
  render.dispose = () => { full.depthTexture.dispose(); [full, a, b, wa, wb, ao1, ao2].forEach(r => r.dispose()); [occ, soft, bright, copy, blur, mix].forEach(m => m.dispose()); quad.geometry.dispose(); };
  return render;
}
