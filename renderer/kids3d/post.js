/**
 * Kids Zone 3D: a small bloom + film pass. The scene is rendered to a multisampled HDR target, bright
 * parts are blurred down and back up a mip chain, then everything is tone mapped with a soft vignette.
 */
(function (root) {
  'use strict';

  const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

  const DOWN = `
    uniform sampler2D tMap; uniform vec2 uTexel; uniform float uThreshold;
    varying vec2 vUv;
    vec3 tap(vec2 o) { return texture2D(tMap, vUv + o * uTexel).rgb; }
    void main() {
      vec3 c = tap(vec2(0.0)) * 0.5;
      c += (tap(vec2(-1.0, -1.0)) + tap(vec2(1.0, -1.0)) + tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, 1.0))) * 0.125;
      if (uThreshold > 0.0) {
        float l = max(c.r, max(c.g, c.b));
        c *= smoothstep(uThreshold * 0.75, uThreshold * 1.6, l);
        c = min(c, vec3(2.6)); // one hot pixel never floods the frame
      }
      gl_FragColor = vec4(c, 1.0);
    }`;

  const UP = `
    uniform sampler2D tMap; uniform vec2 uTexel;
    varying vec2 vUv;
    vec3 tap(vec2 o) { return texture2D(tMap, vUv + o * uTexel).rgb; }
    void main() {
      vec3 c = tap(vec2(0.0)) * 4.0;
      c += (tap(vec2(-1.0, 0.0)) + tap(vec2(1.0, 0.0)) + tap(vec2(0.0, -1.0)) + tap(vec2(0.0, 1.0))) * 2.0;
      c += tap(vec2(-1.0, -1.0)) + tap(vec2(1.0, -1.0)) + tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, 1.0));
      gl_FragColor = vec4(c / 16.0, 1.0);
    }`;

  const COMPOSITE = `
    uniform sampler2D tScene; uniform sampler2D tBloom; uniform float uBloom; uniform float uExposure;
    varying vec2 vUv;
    vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    vec3 toSrgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
    void main() {
      vec3 c = texture2D(tScene, vUv).rgb + texture2D(tBloom, vUv).rgb * uBloom;
      c = aces(c * uExposure);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = clamp(mix(vec3(l), c, 1.16), 0.0, 1.0);
      vec2 q = vUv - 0.5;
      c *= 1.0 - smoothstep(0.35, 0.95, length(q * vec2(1.05, 1.0))) * 0.42;
      c = toSrgb(c);
      c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
      gl_FragColor = vec4(c, 1.0);
    }`;

  function createPost(THREE, renderer) {
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    const quad = new THREE.Mesh(tri);
    quad.frustumCulled = false;
    const scene = new THREE.Scene();
    scene.add(quad);
    const make = (fragmentShader, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...extra });
    const down = make(DOWN, { tMap: { value: null }, uTexel: { value: new THREE.Vector2() }, uThreshold: { value: 0 } });
    const up = make(UP, { tMap: { value: null }, uTexel: { value: new THREE.Vector2() } }, { blending: THREE.AdditiveBlending, transparent: true });
    const out = make(COMPOSITE, { tScene: { value: null }, tBloom: { value: null }, uBloom: { value: 0.42 }, uExposure: { value: 1.08 } });
    const LEVELS = 5;
    let sceneTarget = null;
    let mips = [];
    let samples = 4;
    let size = [1, 1];

    const target = (w, h, opts = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...opts });

    function release() {
      sceneTarget?.dispose();
      mips.forEach((m) => m.dispose());
      sceneTarget = null;
      mips = [];
    }

    function setSize(w, h, msaa = samples) {
      samples = msaa;
      size = [Math.max(2, w | 0), Math.max(2, h | 0)];
      release();
      sceneTarget = target(size[0], size[1], { depthBuffer: true, samples });
      let mw = size[0]; let mh = size[1];
      for (let i = 0; i < LEVELS; i += 1) {
        mw = Math.max(1, mw >> 1); mh = Math.max(1, mh >> 1);
        mips.push(target(mw, mh));
      }
    }

    function pass(material, to) {
      quad.material = material;
      renderer.setRenderTarget(to);
      renderer.render(scene, camera);
    }

    function render(mainScene, mainCamera, toTarget = null) {
      renderer.setRenderTarget(sceneTarget);
      renderer.clear();
      renderer.render(mainScene, mainCamera);
      let src = sceneTarget;
      for (let i = 0; i < mips.length; i += 1) {
        down.uniforms.tMap.value = src.texture;
        down.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
        down.uniforms.uThreshold.value = i === 0 ? 0.95 : 0;
        pass(down, mips[i]);
        src = mips[i];
      }
      const auto = renderer.autoClear;
      renderer.autoClear = false;
      for (let i = mips.length - 1; i > 0; i -= 1) {
        up.uniforms.tMap.value = mips[i].texture;
        up.uniforms.uTexel.value.set(1 / mips[i].width, 1 / mips[i].height);
        pass(up, mips[i - 1]);
      }
      renderer.autoClear = auto;
      out.uniforms.tScene.value = sceneTarget.texture;
      out.uniforms.tBloom.value = mips[0].texture;
      pass(out, toTarget);
      renderer.setRenderTarget(null);
    }

    function dispose() {
      release();
      tri.dispose();
      [down, up, out].forEach((m) => m.dispose());
    }

    return { setSize, render, dispose, get samples() { return samples; }, uniforms: out.uniforms };
  }

  const api = { createPost };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ShotLabKids3DPost = api;
})(typeof window !== 'undefined' ? window : globalThis);
