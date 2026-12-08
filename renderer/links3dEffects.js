/**
 * ShotLab — Next-Gen 3D Broadcast Shaders, Atmosphere, Floodlights & Particle FX (UMD).
 * Pure Three.js helpers for links3d.js with strict VRAM disposal and Node.js test safety.
 * Exposes `window.ShotLabLinks3DEffects` in Electron renderer and `module.exports` in Node.js.
 */
(function (root) {
  'use strict';

  const ATMOSPHERE_PRESETS = Object.freeze({
    daylight: {
      id: 'daylight',
      label: 'Daylight Broadcast',
      zenithHex: 0x0b2a56,
      midHex: 0x2663a4,
      horizonHex: 0x7cb5df,
      sunHex: 0xfff5d8,
      cloudHex: 0xf8fbff,
      cloudOpacity: 0.42,
      starIntensity: 0.0,
      fogHex: 0x6296c2,
      fogNearMin: 210,
      fogFarBonus: 540,
      sunColorHex: 0xfff2d4,
      sunIntensity: 2.05,
      sunDir: [0.58, 0.56, 0.59],
      hemiSkyHex: 0xa6daff,
      hemiGroundHex: 0x255132,
      hemiIntensity: 0.98,
      ambientHex: 0xdbeafe,
      ambientIntensity: 0.34,
      exposure: 1.15,
      waterDeepHex: 0x0b4c6e,
      waterShallowHex: 0x1e8ba6,
      waterSkyHex: 0x6faed9,
      waterOpacity: 0.88,
      isNight: false,
    },
    golden: {
      id: 'golden',
      label: 'Golden Hour',
      zenithHex: 0x162147,
      midHex: 0x5c3c6b,
      horizonHex: 0xe88d5a,
      sunHex: 0xffc66e,
      cloudHex: 0xffcfa3,
      cloudOpacity: 0.46,
      starIntensity: 0.06,
      fogHex: 0xb97a63,
      fogNearMin: 185,
      fogFarBonus: 490,
      sunColorHex: 0xffb86b,
      sunIntensity: 2.15,
      sunDir: [0.74, 0.24, 0.63],
      hemiSkyHex: 0xffb685,
      hemiGroundHex: 0x2a3322,
      hemiIntensity: 0.86,
      ambientHex: 0xfde2c4,
      ambientIntensity: 0.30,
      exposure: 1.18,
      waterDeepHex: 0x113654,
      waterShallowHex: 0x2d687d,
      waterSkyHex: 0xe69567,
      waterOpacity: 0.88,
      isNight: false,
    },
    morning: {
      id: 'morning',
      label: 'Morning Dew',
      zenithHex: 0x183d68,
      midHex: 0x4b87b8,
      horizonHex: 0xb5d6e8,
      sunHex: 0xfff8ea,
      cloudHex: 0xf1f7fc,
      cloudOpacity: 0.36,
      starIntensity: 0.0,
      fogHex: 0x9bc0d6,
      fogNearMin: 155,
      fogFarBonus: 440,
      sunColorHex: 0xfff5e4,
      sunIntensity: 1.85,
      sunDir: [0.66, 0.38, 0.65],
      hemiSkyHex: 0xcbe8ff,
      hemiGroundHex: 0x2f5a3e,
      hemiIntensity: 1.05,
      ambientHex: 0xe2f1ff,
      ambientIntensity: 0.42,
      exposure: 1.12,
      waterDeepHex: 0x125470,
      waterShallowHex: 0x2b91a8,
      waterSkyHex: 0x9bc6df,
      waterOpacity: 0.87,
      isNight: false,
    },
    night: {
      id: 'night',
      label: 'Night Stadium',
      zenithHex: 0x020612,
      midHex: 0x08152b,
      horizonHex: 0x102749,
      sunHex: 0xbae6fd,
      cloudHex: 0x1e3a5f,
      cloudOpacity: 0.24,
      starIntensity: 0.92,
      fogHex: 0x09162b,
      fogNearMin: 195,
      fogFarBonus: 500,
      sunColorHex: 0xd8f0ff,
      sunIntensity: 1.48,
      sunDir: [-0.42, 0.72, 0.55],
      hemiSkyHex: 0x5da9e9,
      hemiGroundHex: 0x132b22,
      hemiIntensity: 0.88,
      ambientHex: 0x6ea8e0,
      ambientIntensity: 0.44,
      exposure: 1.24,
      waterDeepHex: 0x051f36,
      waterShallowHex: 0x0f4c6e,
      waterSkyHex: 0x1a3f66,
      waterOpacity: 0.90,
      isNight: true,
    },
  });

  function resolvePreset(presetOrId) {
    if (presetOrId && typeof presetOrId === 'object' && presetOrId.id && ATMOSPHERE_PRESETS[presetOrId.id]) {
      return ATMOSPHERE_PRESETS[presetOrId.id];
    }
    const key = String(presetOrId || 'daylight').toLowerCase();
    return ATMOSPHERE_PRESETS[key] || ATMOSPHERE_PRESETS.daylight;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function safeDisposeMat(mat, seen) {
    if (!mat || (seen && seen.has(mat))) return;
    if (seen) seen.add(mat);
    const texKeys = [
      'map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap',
      'alphaMap', 'aoMap', 'bumpMap', 'displacementMap', 'envMap',
      'lightMap', 'specularMap',
    ];
    for (const k of texKeys) {
      const tex = mat[k];
      if (tex && typeof tex.dispose === 'function' && (!seen || !seen.has(tex))) {
        if (seen) seen.add(tex);
        tex.dispose();
      }
    }
    if (typeof mat.dispose === 'function') mat.dispose();
  }

  function disposeTree(node, seen = new Set()) {
    if (!node) return;
    if (typeof node.traverse === 'function') {
      node.traverse((obj) => {
        if (!obj.isSprite && obj.geometry && typeof obj.geometry.dispose === 'function' && !seen.has(obj.geometry)) {
          seen.add(obj.geometry);
          obj.geometry.dispose();
        }
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            for (const m of obj.material) safeDisposeMat(m, seen);
          } else {
            safeDisposeMat(obj.material, seen);
          }
        }
      });
    } else {
      if (!node.isSprite && node.geometry && typeof node.geometry.dispose === 'function' && !seen.has(node.geometry)) {
        seen.add(node.geometry);
        node.geometry.dispose();
      }
      if (node.material) safeDisposeMat(node.material, seen);
    }
    if (typeof node.clear === 'function') node.clear();
  }

  function makeVec3(THREE, arr) {
    const x = arr[0] || 0;
    const y = arr[1] || 1;
    const z = arr[2] || 0;
    const len = Math.max(1e-4, Math.hypot(x, y, z));
    if (typeof THREE.Vector3 === 'function') {
      return new THREE.Vector3(x / len, y / len, z / len);
    }
    return { x: x / len, y: y / len, z: z / len };
  }

  function makeColor(THREE, hex) {
    if (typeof THREE.Color === 'function') return new THREE.Color(hex);
    return { r: ((hex >> 16) & 255) / 255, g: ((hex >> 8) & 255) / 255, b: (hex & 255) / 255 };
  }

  // ==================== SKY DOME SHADER ====================

  const SKY_VERTEX_SHADER = `
    varying vec3 vLocalDir;
    void main() {
      vLocalDir = normalize(position);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;

  const SKY_FRAGMENT_SHADER = `
    uniform float uTime;
    uniform vec3 uSunDir;
    uniform vec3 uZenithColor;
    uniform vec3 uMidColor;
    uniform vec3 uHorizonColor;
    uniform vec3 uSunColor;
    uniform vec3 uCloudColor;
    uniform float uCloudOpacity;
    uniform float uStarIntensity;
    varying vec3 vLocalDir;

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float noise2(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float amp = 0.5;
      for (int i = 0; i < 4; i++) {
        v += amp * noise2(p);
        p = p * 2.03 + vec2(17.1, 31.7);
        amp *= 0.5;
      }
      return v;
    }

    void main() {
      vec3 dir = normalize(vLocalDir);
      float h = clamp(dir.y, 0.0, 1.0);
      vec3 sky = h < 0.28
        ? mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h))
        : mix(uMidColor, uZenithColor, pow(clamp((h - 0.28) / 0.72, 0.0, 1.0), 0.78));

      if (dir.y < 0.0) {
        sky = mix(uHorizonColor, uHorizonColor * 0.45, clamp(-dir.y * 4.0, 0.0, 1.0));
      }

      // Solar disc & Mie scattering glow
      vec3 sDir = normalize(uSunDir);
      float sunDot = max(dot(dir, sDir), 0.0);
      float mieHalo = pow(sunDot, 6.0) * (1.0 - h * 0.45) * 0.42;
      float innerGlow = pow(sunDot, 42.0) * 0.55;
      float disc = smoothstep(0.9986, 0.9994, sunDot) * (1.0 - uStarIntensity * 0.75);
      sky = mix(sky, uSunColor, clamp(mieHalo + innerGlow, 0.0, 0.85));
      sky += uSunColor * disc * 0.95;

      // Drifting procedural volumetric clouds
      if (dir.y > 0.03 && uCloudOpacity > 0.01) {
        vec2 cloudUv = dir.xz / max(0.18, dir.y + 0.14);
        cloudUv = cloudUv * 0.65 + vec2(uTime * 0.0085, uTime * 0.0032);
        float cDensity = fbm(cloudUv);
        float cMask = smoothstep(0.49, 0.76, cDensity);
        float horizonFade = smoothstep(0.03, 0.20, dir.y) * (1.0 - smoothstep(0.75, 0.98, dir.y) * 0.45);
        vec3 litCloud = mix(uCloudColor, uSunColor, pow(sunDot, 4.0) * 0.45);
        sky = mix(sky, litCloud, cMask * horizonFade * uCloudOpacity);
      }

      // Twinkling starfield (Night Stadium)
      if (uStarIntensity > 0.01 && dir.y > 0.06) {
        vec2 starUv = dir.xz / max(0.25, dir.y + 0.35) * 92.0;
        vec2 cell = floor(starUv);
        vec2 f = fract(starUv) - 0.5;
        float rnd = hash21(cell);
        if (rnd > 0.972) {
          float dist = length(f);
          float twinkle = 0.68 + 0.32 * sin(uTime * 2.2 + rnd * 62.8);
          float star = smoothstep(0.18, 0.02, dist) * twinkle;
          float altMask = smoothstep(0.06, 0.32, dir.y);
          sky += vec3(0.86, 0.94, 1.0) * star * altMask * uStarIntensity;
        }
      }

      gl_FragColor = vec4(sky, 1.0);
    }
  `;

  function createSkyDome(THREE, presetInput = 'daylight') {
    const preset = resolvePreset(presetInput);
    const grp = new THREE.Group();
    grp.name = 'nextgen_sky_dome';

    if (!THREE.SphereGeometry) {
      return { group: grp, update: () => {}, setPreset: () => {} };
    }

    const geo = new THREE.SphereGeometry(940, 32, 20);
    let mat = null;
    let isShader = false;

    if (typeof THREE.ShaderMaterial === 'function') {
      isShader = true;
      mat = new THREE.ShaderMaterial({
        vertexShader: SKY_VERTEX_SHADER,
        fragmentShader: SKY_FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
          uSunDir: { value: makeVec3(THREE, preset.sunDir) },
          uZenithColor: { value: makeColor(THREE, preset.zenithHex) },
          uMidColor: { value: makeColor(THREE, preset.midHex) },
          uHorizonColor: { value: makeColor(THREE, preset.horizonHex) },
          uSunColor: { value: makeColor(THREE, preset.sunHex) },
          uCloudColor: { value: makeColor(THREE, preset.cloudHex) },
          uCloudOpacity: { value: preset.cloudOpacity },
          uStarIntensity: { value: preset.starIntensity },
        },
        side: THREE.BackSide || 1,
        fog: false,
        depthWrite: false,
      });
    } else {
      mat = new THREE.MeshBasicMaterial({
        color: preset.midHex,
        side: THREE.BackSide || 1,
        fog: false,
        depthWrite: false,
      });
    }

    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'sky_sphere';
    grp.add(mesh);

    const setPreset = (nextInput) => {
      const p = resolvePreset(nextInput);
      if (isShader && mat.uniforms) {
        mat.uniforms.uSunDir.value = makeVec3(THREE, p.sunDir);
        mat.uniforms.uZenithColor.value = makeColor(THREE, p.zenithHex);
        mat.uniforms.uMidColor.value = makeColor(THREE, p.midHex);
        mat.uniforms.uHorizonColor.value = makeColor(THREE, p.horizonHex);
        mat.uniforms.uSunColor.value = makeColor(THREE, p.sunHex);
        mat.uniforms.uCloudColor.value = makeColor(THREE, p.cloudHex);
        mat.uniforms.uCloudOpacity.value = p.cloudOpacity;
        mat.uniforms.uStarIntensity.value = p.starIntensity;
      } else if (mat.color && typeof mat.color.setHex === 'function') {
        mat.color.setHex(p.midHex);
      }
    };

    const update = (tSec) => {
      if (isShader && mat.uniforms && mat.uniforms.uTime) {
        mat.uniforms.uTime.value = Number(tSec) || 0;
      }
    };

    return { group: grp, update, setPreset };
  }

  // ==================== ANIMATED PBR WATER SHADER (onBeforeCompile) ====================

  function createAnimatedWaterMaterial(THREE, presetInput = 'daylight', isSonoma = false, bumpMap = null) {
    const p = resolvePreset(presetInput);
    const deepHex = isSonoma && !p.isNight ? 0x0e5469 : p.waterDeepHex;
    const shallowHex = isSonoma && !p.isNight ? 0x1e8ba6 : p.waterShallowHex;

    const waterUniforms = {
      uWaterTime: { value: 0 },
      uWaterSkyColor: { value: makeColor(THREE, p.waterSkyHex) },
    };

    const matOpts = {
      color: isSonoma && !p.isNight ? 0x1b7f96 : shallowHex,
      emissive: deepHex,
      emissiveIntensity: p.isNight ? 0.45 : 0.35,
      roughness: 0.14,
      metalness: 0.32,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
    };
    if (bumpMap) {
      matOpts.bumpMap = bumpMap;
      matOpts.bumpScale = 0.08;
    }

    const mat = new THREE.MeshStandardMaterial(matOpts);
    mat.userData = { isAnimatedWater: true, isSonoma, waterUniforms };
    mat.customProgramCacheKey = () => 'shotlab-water-pbr-v1';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWaterTime = waterUniforms.uWaterTime;
      shader.uniforms.uWaterSkyColor = waterUniforms.uWaterSkyColor;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWaterWorldPos;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 slWaterWp = modelMatrix * vec4(transformed, 1.0);\nvWaterWorldPos = slWaterWp.xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uWaterTime;\nuniform vec3 uWaterSkyColor;\nvarying vec3 vWaterWorldPos;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  vec2 wp = vWaterWorldPos.xz * 0.24;
  float wt = uWaterTime * 1.15;
  float wdx = 0.052 * cos(wp.x * 1.35 + wp.y * 0.85 + wt * 1.25) - 0.038 * sin(wp.x * 0.92 - wp.y * 1.55 + wt * 0.95) + 0.030 * cos(wp.x * 2.45 + wp.y * 1.90 - wt * 1.65);
  float wdz = 0.036 * cos(wp.x * 1.35 + wp.y * 0.85 + wt * 1.25) + 0.056 * sin(wp.x * 0.92 - wp.y * 1.55 + wt * 0.95) + 0.025 * cos(wp.x * 2.45 + wp.y * 1.90 - wt * 1.65);
  vec3 worldRipple = normalize(vec3(-wdx, 1.0, -wdz));
  vec3 viewRipple = normalize((viewMatrix * vec4(worldRipple, 0.0)).xyz);
  normal = normalize(mix(normal, viewRipple, 0.72));
}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
  vec3 Vw = normalize(vViewPosition);
  float fres = pow(1.0 - clamp(abs(dot(normal, Vw)), 0.0, 1.0), 3.0);
  totalEmissiveRadiance += uWaterSkyColor * fres * 0.45;
}`);
    };
    return mat;
  }

  function updateAnimatedWaterUniforms(THREE, mat, tSec, presetInput = null) {
    if (!mat) return;
    const wu = mat.userData && mat.userData.waterUniforms;
    if (wu && wu.uWaterTime) wu.uWaterTime.value = Number(tSec) || 0;
    if (presetInput) {
      const p = resolvePreset(presetInput);
      const isSonoma = Boolean(mat.userData && mat.userData.isSonoma);
      const deepHex = isSonoma && !p.isNight ? 0x0e5469 : p.waterDeepHex;
      const shallowHex = isSonoma && !p.isNight ? 0x1e8ba6 : p.waterShallowHex;
      mat.color?.setHex?.(isSonoma && !p.isNight ? 0x1b7f96 : shallowHex);
      mat.emissive?.setHex?.(deepHex);
      if (wu && wu.uWaterSkyColor && wu.uWaterSkyColor.value?.setHex) {
        wu.uWaterSkyColor.value.setHex(p.waterSkyHex);
      }
    }
  }

  // ==================== PROCEDURAL TURF MICRO-TEXTURES ====================

  function createTurfDetailTextures(THREE) {
    if (typeof THREE.DataTexture !== 'function' || typeof Uint8Array === 'undefined' || !THREE.RGBAFormat) {
      return null;
    }
    try {
      const size = 128;
      const bumpData = new Uint8Array(size * size * 4);
      const roughData = new Uint8Array(size * size * 4);

      let seed = 4291731;
      const rand = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      };

      for (let y = 0; y < size; y += 1) {
        const stripeBias = (y % 32 < 16) ? 10 : -10;
        for (let x = 0; x < size; x += 1) {
          const idx = (y * size + x) * 4;
          const fiber = Math.sin(x * 1.45 + Math.cos(y * 0.7)) * 18 + (rand() - 0.5) * 44;
          const bVal = clamp(Math.round(128 + fiber + stripeBias * 0.5), 24, 240);
          const rVal = clamp(Math.round(208 - stripeBias * 1.4 + (rand() - 0.5) * 28), 140, 248);
          bumpData[idx] = bVal;
          bumpData[idx + 1] = bVal;
          bumpData[idx + 2] = bVal;
          bumpData[idx + 3] = 255;

          roughData[idx] = rVal;
          roughData[idx + 1] = rVal;
          roughData[idx + 2] = rVal;
          roughData[idx + 3] = 255;
        }
      }

      const bumpMap = new THREE.DataTexture(bumpData, size, size, THREE.RGBAFormat);
      const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
      for (const tex of [bumpMap, roughnessMap]) {
        if (THREE.RepeatWrapping) {
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
        }
        tex.repeat?.set?.(34, 34);
        tex.needsUpdate = true;
      }
      return { bumpMap, roughnessMap };
    } catch (_) {
      return null;
    }
  }

  // ==================== WIND STREAM MOTES ====================

  function createWindParticles(THREE, bounds, windVecX = 0.5, windVecY = 0.5, windMph = 6, isNight = false) {
    if (!THREE.Points || !THREE.BufferGeometry || !THREE.PointsMaterial || !THREE.Float32BufferAttribute) {
      return null;
    }
    const count = 135;
    const positions = new Float32Array(count * 3);
    const spanX = Math.max(80, (bounds.maxX - bounds.minX) * 0.9);
    const spanZ = Math.max(100, (bounds.maxY - bounds.minY) * 0.95);
    const midZ = -((bounds.minY + bounds.maxY) * 0.5);

    let seed = 139721;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (rand() - 0.5) * spanX;
      positions[i * 3 + 1] = 1.2 + rand() * 18.0;
      positions[i * 3 + 2] = midZ + (rand() - 0.5) * spanZ;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.computeBoundingSphere?.();

    const matOpts = {
      color: isNight ? 0xbae6fd : 0xfef9c3,
      size: isNight ? 0.42 : 0.34,
      transparent: true,
      opacity: isNight ? 0.52 : 0.36,
      depthWrite: false,
    };
    if (THREE.AdditiveBlending !== undefined) matOpts.blending = THREE.AdditiveBlending;
    const mat = new THREE.PointsMaterial(matOpts);

    const pts = new THREE.Points(geo, mat);
    pts.name = 'wind_motes';

    const len = Math.max(1e-4, Math.hypot(windVecX, windVecY));
    const speedYps = Math.max(1.2, Math.abs(Number(windMph) || 5) * 0.45);
    const vx = (windVecX / len) * speedYps;
    const vz = -(windVecY / len) * speedYps; // +Y downrange is -Z in Three.js
    const halfX = spanX * 0.5;
    const halfZ = spanZ * 0.5;

    const update = (dtSec, tSec = 0) => {
      const dt = clamp(Number(dtSec) || 0, 0, 0.1);
      if (dt <= 0) return;
      const attr = geo.attributes && geo.attributes.position;
      if (!attr || !attr.array) return;
      const arr = attr.array;
      for (let i = 0; i < count; i += 1) {
        let px = arr[i * 3] + vx * dt;
        let py = arr[i * 3 + 1] + Math.sin(tSec * 1.4 + i) * 0.25 * dt;
        let pz = arr[i * 3 + 2] + vz * dt;
        if (px > halfX) px -= spanX;
        else if (px < -halfX) px += spanX;
        if (pz > midZ + halfZ) pz -= spanZ;
        else if (pz < midZ - halfZ) pz += spanZ;
        if (py < 0.8) py = 16.0;
        else if (py > 20.0) py = 1.2;
        arr[i * 3] = px;
        arr[i * 3 + 1] = py;
        arr[i * 3 + 2] = pz;
      }
      attr.needsUpdate = true;
    };

    return { mesh: pts, update };
  }

  // ==================== STADIUM FLOODLIGHT TOWERS ====================

  function createStadiumFloodlights(THREE, hole, bounds, sampleHeightFt, toThreeSceneCoords) {
    if (!THREE.Group || !THREE.CylinderGeometry || !THREE.BoxGeometry) return null;
    const grp = new THREE.Group();
    grp.name = 'stadium_floodlights';

    const holeYds = Math.max(90, Number(hole?.yds) || 260);
    const yStops = holeYds >= 250
      ? [28, holeYds * 0.36, holeYds * 0.68, holeYds * 0.96]
      : [20, holeYds * 0.52, holeYds * 0.96];
    const sideX = Math.min(48, Math.max(30, (bounds.maxX - bounds.minX) * 0.32));

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.72 });
    const housingMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.8 });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xe0f7ff });
    const beamMatOpts = {
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.065,
      depthWrite: false,
      side: THREE.DoubleSide,
    };
    if (THREE.AdditiveBlending !== undefined) beamMatOpts.blending = THREE.AdditiveBlending;
    const beamMat = new THREE.MeshBasicMaterial(beamMatOpts);

    const poleH = 26;
    const poleGeo = new THREE.CylinderGeometry(0.28, 0.56, poleH, 8);
    const barGeo = new THREE.BoxGeometry(4.4, 1.4, 0.55);
    const ledGeo = new THREE.BoxGeometry(3.9, 0.95, 0.22);
    const beamGeo = THREE.ConeGeometry ? new THREE.ConeGeometry(13.5, 32, 12, 1, true) : null;

    for (const wy of yStops) {
      for (const side of [-1, 1]) {
        const wx = side * sideX;
        const gFt = sampleHeightFt(hole, wx, wy);
        const bv = toThreeSceneCoords(wy, gFt, wx);

        const tower = new THREE.Group();
        tower.position?.set(bv.x, bv.y, bv.z);
        if (tower.rotation) tower.rotation.y = side < 0 ? Math.PI * 0.44 : -Math.PI * 0.44;

        const pole = new THREE.Mesh(poleGeo, poleMat);
        pole.position?.set(0, poleH * 0.5 - 0.5, 0);
        tower.add(pole);

        const head = new THREE.Mesh(barGeo, housingMat);
        head.position?.set(0, poleH - 0.5, 0);
        if (head.rotation) head.rotation.x = 0.42;
        tower.add(head);

        const leds = new THREE.Mesh(ledGeo, ledMat);
        leds.position?.set(0, poleH - 0.65, 0.28);
        if (leds.rotation) leds.rotation.x = 0.42;
        tower.add(leds);

        if (beamGeo) {
          const beam = new THREE.Mesh(beamGeo, beamMat);
          beam.position?.set(0, poleH - 12.2, 8.8);
          if (beam.rotation) beam.rotation.x = -0.62;
          tower.add(beam);
        }

        grp.add(tower);
      }
    }

    return grp;
  }

  // ==================== DYNAMIC PARTICLE FX MANAGER ====================

  function createParticleFxManager(THREE, parentGroup) {
    const activeEffects = [];

    function removeEffect(idx) {
      const fx = activeEffects[idx];
      if (!fx) return;
      if (parentGroup && typeof parentGroup.remove === 'function') {
        parentGroup.remove(fx.node);
      }
      disposeTree(fx.node);
      activeEffects.splice(idx, 1);
    }

    function clear() {
      while (activeEffects.length > 0) {
        removeEffect(activeEffects.length - 1);
      }
    }

    function spawnPointBurst({
      origin,
      count = 28,
      colors = [0x4ade80, 0x22c55e, 0x86efac],
      speed = 6.5,
      upBias = 4.2,
      gravity = 11.0,
      size = 0.28,
      maxAge = 0.95,
      opacity = 0.92,
      additive = false,
      seedBase = 101,
    }) {
      if (!THREE.Points || !THREE.BufferGeometry || !THREE.PointsMaterial || !THREE.Float32BufferAttribute || !parentGroup || !origin) {
        return;
      }
      const positions = new Float32Array(count * 3);
      const colArr = new Float32Array(count * 3);
      const velocities = new Float32Array(count * 3);
      const cObj = typeof THREE.Color === 'function' ? new THREE.Color() : { r: 1, g: 1, b: 1, setHex() {} };

      let s = (Math.floor(Math.abs(origin.x * 131 + origin.z * 73)) + seedBase) >>> 0;
      const rand = () => {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        return s / 4294967296;
      };

      for (let i = 0; i < count; i += 1) {
        positions[i * 3] = origin.x + (rand() - 0.5) * 0.28;
        positions[i * 3 + 1] = origin.y + 0.14;
        positions[i * 3 + 2] = origin.z + (rand() - 0.5) * 0.28;

        const theta = rand() * Math.PI * 2;
        const radial = (0.3 + rand() * 0.95) * speed;
        velocities[i * 3] = Math.cos(theta) * radial;
        velocities[i * 3 + 1] = (0.4 + rand() * 0.95) * upBias;
        velocities[i * 3 + 2] = Math.sin(theta) * radial;

        cObj.setHex(colors[i % colors.length]);
        colArr[i * 3] = cObj.r;
        colArr[i * 3 + 1] = cObj.g;
        colArr[i * 3 + 2] = cObj.b;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colArr, 3));
      geo.computeBoundingSphere?.();

      const ptMatOpts = {
        size,
        vertexColors: true,
        transparent: true,
        opacity,
        depthWrite: false,
      };
      if (additive && THREE.AdditiveBlending !== undefined) {
        ptMatOpts.blending = THREE.AdditiveBlending;
      }
      const mat = new THREE.PointsMaterial(ptMatOpts);

      const pts = new THREE.Points(geo, mat);
      parentGroup.add(pts);
      activeEffects.push({
        node: pts,
        age: 0,
        maxAge,
        update(dt) {
          const attr = geo.attributes && geo.attributes.position;
          if (!attr || !attr.array) return;
          const arr = attr.array;
          for (let i = 0; i < count; i += 1) {
            velocities[i * 3 + 1] -= gravity * dt;
            velocities[i * 3] *= Math.max(0, 1 - 1.2 * dt);
            velocities[i * 3 + 2] *= Math.max(0, 1 - 1.2 * dt);
            arr[i * 3] += velocities[i * 3] * dt;
            arr[i * 3 + 1] = Math.max(origin.y - 0.1, arr[i * 3 + 1] + velocities[i * 3 + 1] * dt);
            arr[i * 3 + 2] += velocities[i * 3 + 2] * dt;
          }
          attr.needsUpdate = true;
          mat.opacity = opacity * (1 - clamp(this.age / this.maxAge, 0, 1));
        },
      });
    }

    function emitDivot(origin, surface = 'fairway') {
      const isSand = surface === 'bunker';
      const isRough = surface === 'rough';
      spawnPointBurst({
        origin,
        count: 22,
        colors: isSand ? [0xe8d49c, 0xd4b978, 0xfaf0d2] : isRough ? [0x3d6e2e, 0x567d39, 0x4b3a28] : [0x2ea35c, 0x45c476, 0x5c4632],
        speed: isSand ? 3.2 : 2.8,
        upBias: isSand ? 4.4 : 3.6,
        gravity: 13.0,
        size: isSand ? 0.28 : 0.24,
        maxAge: 0.72,
        seedBase: 17,
      });
    }

    function emitSandBurst(origin) {
      spawnPointBurst({
        origin,
        count: 42,
        colors: [0xf3e4b8, 0xe5ca8e, 0xd4b26f],
        speed: 4.4,
        upBias: 5.8,
        gravity: 12.5,
        size: 0.34,
        maxAge: 0.92,
        seedBase: 89,
      });
    }

    function emitWaterPlume(origin, waterSurfaceY = 0) {
      const base = { x: origin.x, y: Math.max(waterSurfaceY, origin.y), z: origin.z };
      spawnPointBurst({
        origin: base,
        count: 48,
        colors: [0xe0f7ff, 0x7dd3fc, 0xbae6fd],
        speed: 4.0,
        upBias: 8.6,
        gravity: 14.0,
        size: 0.34,
        maxAge: 1.05,
        additive: true,
        seedBase: 211,
      });
      if (THREE.RingGeometry && THREE.Group) {
        const ringGrp = new THREE.Group();
        const rings = [];
        for (let i = 0; i < 2; i += 1) {
          const rGeo = new THREE.RingGeometry(0.32, 0.72, 24);
          rGeo.rotateX?.(-Math.PI / 2);
          const rMat = new THREE.MeshBasicMaterial({
            color: i === 0 ? 0xbae6fd : 0x7dd3fc,
            transparent: true,
            opacity: 0.85,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const rm = new THREE.Mesh(rGeo, rMat);
          rm.position?.set(base.x, base.y + 0.08, base.z);
          ringGrp.add(rm);
          rings.push({ mesh: rm, mat: rMat, delay: i * 0.16 });
        }
        parentGroup.add(ringGrp);
        activeEffects.push({
          node: ringGrp,
          age: 0,
          maxAge: 1.05,
          update() {
            for (const r of rings) {
              const p = clamp((this.age - r.delay) / (this.maxAge - r.delay), 0, 1);
              const sc = 0.8 + p * 4.4;
              r.mesh.scale?.set(sc, 1, sc);
              r.mat.opacity = p > 0 ? 0.82 * (1 - p) : 0;
            }
          },
        });
      }
    }

    function emitLeafBurst(origin, isTrunk = false) {
      spawnPointBurst({
        origin,
        count: isTrunk ? 26 : 44,
        colors: isTrunk ? [0x8c6239, 0x6b4728, 0x4ade80] : [0x22c55e, 0x4ade80, 0x86efac, 0x166534],
        speed: isTrunk ? 5.2 : 4.2,
        upBias: isTrunk ? 3.5 : 2.6,
        gravity: isTrunk ? 11.0 : 5.2,
        size: isTrunk ? 0.30 : 0.36,
        maxAge: 1.15,
        seedBase: 307,
      });
    }

    function emitGlassShatter(origin, tintHex = 0x67e8f9) {
      if (!parentGroup || !origin) return;
      spawnPointBurst({
        origin,
        count: 36,
        colors: [0xffffff, tintHex, 0xa5f3fc],
        speed: 8.5,
        upBias: 5.5,
        gravity: 9.8,
        size: 0.40,
        maxAge: 1.1,
        additive: true,
        seedBase: 521,
      });

      if (THREE.BoxGeometry && THREE.Group) {
        const shardGrp = new THREE.Group();
        const shards = [];
        const shardGeo = new THREE.BoxGeometry(0.45, 0.55, 0.08);
        const shardMat = new THREE.MeshBasicMaterial({
          color: tintHex,
          transparent: true,
          opacity: 0.86,
        });
        let s = 918273;
        const rand = () => {
          s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
          return s / 4294967296;
        };
        for (let i = 0; i < 16; i += 1) {
          const m = new THREE.Mesh(shardGeo, shardMat);
          m.position?.set(origin.x + (rand() - 0.5) * 1.6, origin.y + (rand() - 0.5) * 1.4, origin.z);
          if (m.rotation) {
            m.rotation.set(rand() * 3, rand() * 3, rand() * 3);
          }
          shardGrp.add(m);
          shards.push({
            mesh: m,
            vx: (rand() - 0.5) * 10,
            vy: (rand() - 0.15) * 8,
            vz: (rand() - 0.5) * 10,
            rx: (rand() - 0.5) * 8,
            ry: (rand() - 0.5) * 8,
          });
        }
        parentGroup.add(shardGrp);
        activeEffects.push({
          node: shardGrp,
          age: 0,
          maxAge: 1.15,
          update(dt) {
            const p = clamp(this.age / this.maxAge, 0, 1);
            shardMat.opacity = 0.86 * (1 - p);
            for (const sh of shards) {
              sh.vy -= 11.5 * dt;
              if (sh.mesh.position) {
                sh.mesh.position.x += sh.vx * dt;
                sh.mesh.position.y += sh.vy * dt;
                sh.mesh.position.z += sh.vz * dt;
              }
              if (sh.mesh.rotation) {
                sh.mesh.rotation.x += sh.rx * dt;
                sh.mesh.rotation.y += sh.ry * dt;
              }
            }
          },
        });
      }
    }

    function emitCelebration(origin) {
      spawnPointBurst({
        origin,
        count: 72,
        colors: [0xfacc15, 0x34d399, 0x22d3ee, 0xf472b6, 0xffffff],
        speed: 5.8,
        upBias: 9.8,
        gravity: 7.4,
        size: 0.42,
        maxAge: 1.65,
        additive: true,
        seedBase: 773,
      });
    }

    function update(dtSec) {
      const dt = clamp(Number(dtSec) || 0, 0, 0.1);
      if (dt <= 0 || !activeEffects.length) return false;
      for (let i = activeEffects.length - 1; i >= 0; i -= 1) {
        const fx = activeEffects[i];
        fx.age += dt;
        fx.update(dt);
        if (fx.age >= fx.maxAge) {
          removeEffect(i);
        }
      }
      return true;
    }

    return {
      emitDivot,
      emitSandBurst,
      emitWaterPlume,
      emitLeafBurst,
      emitGlassShatter,
      emitCelebration,
      update,
      clear,
      activeCount: () => activeEffects.length,
    };
  }

  // ==================== 3D FLOATING BROADCAST CALLOUT SPRITE ====================

  function createFloatingTagSprite(THREE, title, subtitle = '', accentHex = '#22d3ee') {
    if (
      typeof document === 'undefined'
      || !document
      || typeof document.createElement !== 'function'
      || !THREE.Sprite
      || !THREE.SpriteMaterial
      || !THREE.CanvasTexture
    ) {
      return null;
    }
    try {
      const c = document.createElement('canvas');
      c.width = 440;
      c.height = 124;
      const ctx = c.getContext?.('2d');
      if (!ctx) return null;

      ctx.clearRect(0, 0, 440, 124);
      // Dark glass broadcast pill
      ctx.fillStyle = 'rgba(7, 13, 25, 0.92)';
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 4;
      const r = 22;
      ctx.beginPath();
      ctx.moveTo(r + 8, 8);
      ctx.lineTo(432 - r, 8);
      ctx.quadraticCurveTo(432, 8, 432, 8 + r);
      ctx.lineTo(432, 116 - r);
      ctx.quadraticCurveTo(432, 116, 432 - r, 116);
      ctx.lineTo(r + 8, 116);
      ctx.quadraticCurveTo(8, 116, 8, 116 - r);
      ctx.lineTo(8, 8 + r);
      ctx.quadraticCurveTo(8, 8, r + 8, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Accent dot
      ctx.fillStyle = accentHex;
      ctx.beginPath();
      ctx.arc(36, 46, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 38px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(String(title || '').slice(0, 18), 60, 56);

      if (subtitle) {
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '600 24px system-ui, -apple-system, sans-serif';
        ctx.fillText(String(subtitle).slice(0, 28), 28, 96);
      }

      const tex = new THREE.CanvasTexture(c);
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        depthTest: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.scale?.set(16.0, 4.5, 1);
      return sprite;
    } catch (_) {
      return null;
    }
  }

  const api = {
    ATMOSPHERE_PRESETS,
    resolvePreset,
    createSkyDome,
    createAnimatedWaterMaterial,
    updateAnimatedWaterUniforms,
    createTurfDetailTextures,
    createWindParticles,
    createStadiumFloodlights,
    createParticleFxManager,
    createFloatingTagSprite,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof root !== 'undefined' && root) root.ShotLabLinks3DEffects = api;
})(typeof window !== 'undefined' ? window : globalThis);
