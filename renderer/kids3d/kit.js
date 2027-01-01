/**
 * Kids Zone 3D shared kit: one look for everything. Toy-vinyl materials with a rim light and a neon
 * studio reflection, sculpted meshes, soft sprites, canvas textures and a few extruded shapes.
 */
(function (root) {
  'use strict';

  const PALETTE = {
    night: 0x070b24, deep: 0x131a4a, violet: 0x8b5cf6, magenta: 0xff3fa4, pink: 0xff7ac6,
    cyan: 0x22e4ff, teal: 0x14c8b4, lime: 0x8dff4a, gold: 0xffc82e, orange: 0xff7a1f,
    red: 0xff3d4f, cream: 0xfff1cf, white: 0xf7fbff, ink: 0x14122b, grass: 0x1f9d55,
  };

  function createKit(THREE, renderer) {
    const S = root.ShotLabKids3DSculpt;
    const materials = new Map();
    const textures = new Map();
    const geometries = new Map();

    // ---- neon studio reflected by every glossy surface
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0b1030);
    const envGeo = new THREE.PlaneGeometry(1, 1);
    const panel = (hex, power, x, y, z, w, h) => {
      const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
      m.color.set(hex).multiplyScalar(power);
      const p = new THREE.Mesh(envGeo, m);
      p.position.set(x, y, z);
      p.scale.set(w, h, 1);
      p.lookAt(0, 0, 0);
      envScene.add(p);
    };
    panel(0xfff4dd, 3.2, -6, 7, 6, 6, 4);
    panel(0x35d8ff, 2.2, -10, 1, -3, 3, 9);
    panel(0xff46a8, 2.2, 10, 1, -3, 3, 9);
    panel(0x8b5cf6, 1.2, 0, 10, -6, 12, 3);
    panel(0x16305c, 1.0, 0, -8, 0, 30, 30);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(envScene, 0.035);
    pmrem.dispose();
    envGeo.dispose();
    envScene.traverse((o) => o.material?.dispose?.());

    const rimColor = { value: new THREE.Color(0x6fd8ff) };

    function addRim(mat, strength) {
      const uniform = { value: strength };
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.rimColor = rimColor;
        shader.uniforms.rimStrength = uniform;
        shader.fragmentShader = `uniform vec3 rimColor;\nuniform float rimStrength;\n${shader.fragmentShader}`.replace(
          '#include <opaque_fragment>',
          `{ float rimF = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0);
             outgoingLight += rimColor * rimF * rimStrength; }
           #include <opaque_fragment>`,
        );
      };
      mat.customProgramCacheKey = () => 'kz-rim';
      return mat;
    }

    /** Glossy toy material, cached by its settings. */
    function toy(color, { rough = 0.38, metal = 0, emissive = 0, glow = 0, rim = 0.55, opacity = 1, flat = false } = {}) {
      const key = `${color}|${rough}|${metal}|${emissive}|${glow}|${rim}|${opacity}|${flat}`;
      let m = materials.get(key);
      if (!m) {
        m = new THREE.MeshStandardMaterial({
          color, roughness: rough, metalness: metal, flatShading: flat,
          transparent: opacity < 1, opacity, depthWrite: opacity >= 1,
        });
        if (emissive) { m.emissive.set(emissive); m.emissiveIntensity = glow || 1; }
        addRim(m, rim);
        materials.set(key, m);
      }
      return m;
    }

    /** Vertex-coloured clay for sculpted bodies. */
    function clay({ rough = 0.46, rim = 0.6, self = 0.06 } = {}) {
      const key = `clay|${rough}|${rim}|${self}`;
      let m = materials.get(key);
      if (!m) {
        m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: 0 });
        const uniform = { value: rim };
        m.onBeforeCompile = (shader) => {
          shader.uniforms.rimColor = rimColor;
          shader.uniforms.rimStrength = uniform;
          shader.fragmentShader = `uniform vec3 rimColor;\nuniform float rimStrength;\n${shader.fragmentShader}`.replace(
            '#include <opaque_fragment>',
            `{ float rimF = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0);
               outgoingLight += rimColor * rimF * rimStrength + diffuseColor.rgb * ${self.toFixed(3)}; }
             #include <opaque_fragment>`,
          );
        };
        m.customProgramCacheKey = () => `kz-clay-${self}`;
        materials.set(key, m);
      }
      return m;
    }

    /** Unlit colour pushed above 1 so the bloom pass picks it up. */
    function neon(color, power = 2, { opacity = 1, additive = false, side } = {}) {
      const key = `neon|${color}|${power}|${opacity}|${additive}|${side}`;
      let m = materials.get(key);
      if (!m) {
        m = new THREE.MeshBasicMaterial({ transparent: opacity < 1 || additive, opacity, depthWrite: !(opacity < 1 || additive), side: side ?? THREE.FrontSide });
        m.color.set(color).multiplyScalar(power);
        if (additive) m.blending = THREE.AdditiveBlending;
        materials.set(key, m);
      }
      return m;
    }

    function canvasTexture(key, w, h, draw, { repeat, srgb = true } = {}) {
      let t = textures.get(key);
      if (!t) {
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        draw(c.getContext('2d'), w, h);
        t = new THREE.CanvasTexture(c);
        if (srgb) t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        if (repeat) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
        textures.set(key, t);
      }
      return t;
    }

    const glowTexture = () => canvasTexture('glow', 128, 128, (g) => {
      const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      r.addColorStop(0, 'rgba(255,255,255,1)');
      r.addColorStop(0.25, 'rgba(255,255,255,0.55)');
      r.addColorStop(0.6, 'rgba(255,255,255,0.12)');
      r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 128, 128);
    });

    /** Soft additive halo (a sprite, or lying flat on the ground with `flat`). */
    function halo(color, size, opacity = 0.7, { flat = false } = {}) {
      const key = `halo|${color}|${opacity}|${flat}`;
      let m = materials.get(key);
      if (!m) {
        const opts = { map: glowTexture(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending };
        m = flat ? new THREE.MeshBasicMaterial(opts) : new THREE.SpriteMaterial(opts);
        materials.set(key, m);
      }
      if (!flat) {
        const s = new THREE.Sprite(m);
        s.scale.set(size, size, 1);
        return s;
      }
      const mesh = new THREE.Mesh(geo('plane', () => new THREE.PlaneGeometry(1, 1)), m);
      mesh.rotation.x = -Math.PI / 2;
      mesh.scale.set(size, size, 1);
      mesh.renderOrder = 1;
      return mesh;
    }

    /** Fake contact shadow under a character or prop. */
    function blobShadow(size, opacity = 0.55) {
      const key = `blob|${opacity}`;
      let m = materials.get(key);
      if (!m) {
        m = new THREE.MeshBasicMaterial({ map: glowTexture(), color: 0x000000, transparent: true, opacity, depthWrite: false });
        materials.set(key, m);
      }
      const mesh = new THREE.Mesh(geo('plane', () => new THREE.PlaneGeometry(1, 1)), m);
      mesh.rotation.x = -Math.PI / 2;
      mesh.scale.set(size, size, 1);
      mesh.position.y = 0.06;
      mesh.renderOrder = 1;
      return mesh;
    }

    /** Geometry shared for the life of the kit. */
    function geo(key, make) {
      let g = geometries.get(key);
      if (!g) { g = make(); g.userData.shared = true; geometries.set(key, g); }
      return g;
    }

    const sphere = (r = 1, detail = 28) => geo(`sph|${r}|${detail}`, () => new THREE.SphereGeometry(r, detail, Math.ceil(detail * 0.7)));

    function mesh(geometry, material, { x = 0, y = 0, z = 0, cast = true, receive = false, parent } = {}) {
      const m = new THREE.Mesh(geometry, material);
      m.position.set(x, y, z);
      m.castShadow = cast;
      m.receiveShadow = receive;
      if (parent) parent.add(m);
      return m;
    }

    const ball = (r, material, opts) => mesh(sphere(r), material, opts);

    /** A sculpted part as a mesh; the geometry is shared and cached. */
    function sculpt(key, parts, res, material, opts) {
      const g = geo(`sculpt|${key}`, () => S.toGeometry(THREE, S.cached(key, parts, res)));
      return mesh(g, material || clay(), opts);
    }

    function starShape(outer = 1, inner = 0.48, points = 5) {
      const s = new THREE.Shape();
      for (let i = 0; i < points * 2; i += 1) {
        const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
        const r = i % 2 ? inner : outer;
        if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      s.closePath();
      return s;
    }

    function heartShape() {
      const s = new THREE.Shape();
      s.moveTo(0, -0.9);
      s.bezierCurveTo(-0.2, -0.65, -1.05, -0.2, -1.05, 0.35);
      s.bezierCurveTo(-1.05, 0.95, -0.3, 1.1, 0, 0.55);
      s.bezierCurveTo(0.3, 1.1, 1.05, 0.95, 1.05, 0.35);
      s.bezierCurveTo(1.05, -0.2, 0.2, -0.65, 0, -0.9);
      return s;
    }

    function puffy(shape, depth = 0.25, bevel = 0.18) {
      const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.7, bevelSegments: 5, curveSegments: 20 });
      g.center();
      return g;
    }

    const star = () => geo('star', () => puffy(starShape(), 0.2, 0.18));
    const heart = () => geo('heart', () => puffy(heartShape(), 0.25, 0.3));

    function dispose() {
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      geometries.forEach((g) => g.dispose());
      materials.clear(); textures.clear(); geometries.clear();
      envTarget.dispose();
    }

    return {
      THREE, renderer, envMap: envTarget.texture, rimColor,
      toy, clay, neon, halo, blobShadow, canvasTexture, glowTexture,
      geo, sphere, mesh, ball, sculpt, star, heart, starShape, heartShape, puffy, dispose,
    };
  }

  /** Free the geometry a scene built for itself (shared kit geometry and materials stay). */
  function disposeOwned(node, owned = []) {
    const seen = new Set();
    node.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      o.userData.ownMaterial?.dispose(); // a one-off material made outside the kit's cache
      const g = o.geometry;
      if (g && !g.userData.shared && !seen.has(g) && !o.isSprite) { seen.add(g); g.dispose(); }
    });
    owned.forEach((r) => r.dispose());
    node.removeFromParent();
    node.clear();
  }

  const api = { createKit, disposeOwned, PALETTE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ShotLabKids3DKit = api;
})(typeof window !== 'undefined' ? window : globalThis);
