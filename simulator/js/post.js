// post.js — the finishing pass on High graphics: light glow (bloom), smooth edges and a soft vignette.
// Written for this simulator with plain three.js render targets, no extra library.
import * as THREE from 'three';

const VERT = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';

export function createPost(renderer) {
  const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const full = new THREE.WebGLRenderTarget(4, 4, { ...opt, samples: 4 });
  const a = new THREE.WebGLRenderTarget(4, 4, { ...opt, depthBuffer: false }), b = new THREE.WebGLRenderTarget(4, 4, { ...opt, depthBuffer: false });
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const mat = (uniforms, frag, toneMapped = false) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: `varying vec2 u; uniform sampler2D t; ${frag}`, uniforms: { t: { value: null }, ...uniforms }, toneMapped, depthTest: false, depthWrite: false });
  // only light brighter than white glows, so tiles and labels stay crisp
  const bright = mat({}, 'void main(){ vec3 c = min(texture2D(t,u).rgb, vec3(6.)); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(1.02, 1.9, l), 1.); }');
  const blur = mat({ d: { value: new THREE.Vector2() } }, `uniform vec2 d;
    void main(){ vec3 c = texture2D(t,u).rgb * .227;
      c += (texture2D(t,u+d*1.38).rgb + texture2D(t,u-d*1.38).rgb) * .316;
      c += (texture2D(t,u+d*3.23).rgb + texture2D(t,u-d*3.23).rgb) * .0703; gl_FragColor = vec4(c, 1.); }`);
  const mix = mat({ g: { value: null } }, `uniform sampler2D g;
    void main(){ vec3 c = texture2D(t,u).rgb + texture2D(g,u).rgb * .5; vec2 q = u - .5; c *= 1. - dot(q,q) * .5; gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`, true);
  const size = new THREE.Vector2();
  const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(scene, cam); };
  return function render(world, view) {
    renderer.getDrawingBufferSize(size);
    const w = Math.max(4, size.x), h = Math.max(4, size.y);
    if (full.width !== w || full.height !== h) { full.setSize(w, h); a.setSize(Math.ceil(w / 4), Math.ceil(h / 4)); b.setSize(a.width, a.height); }
    renderer.setRenderTarget(full); renderer.render(world, view);
    const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
    bright.uniforms.t.value = full.texture; pass(bright, a);
    for (const k of [1, 2.2, 4]) {
      blur.uniforms.t.value = a.texture; blur.uniforms.d.value.set(k / a.width, 0); pass(blur, b);
      blur.uniforms.t.value = b.texture; blur.uniforms.d.value.set(0, k / a.height); pass(blur, a);
    }
    mix.uniforms.t.value = full.texture; mix.uniforms.g.value = a.texture; pass(mix, null);
    renderer.shadowMap.autoUpdate = auto;
  };
}
