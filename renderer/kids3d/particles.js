/**
 * Kids Zone 3D effects, all pooled so a long session allocates nothing per shot: GPU sparks (bursts,
 * comet trails, fireworks), tumbling confetti, expanding ground rings and reward stars.
 */
(function (root) {
  'use strict';

  const SPARK_VERT = `
    attribute vec3 aVel;
    attribute vec3 aColor;
    attribute vec4 aInfo; // birth, life, size, gravity
    uniform float uTime;
    uniform float uScale;
    uniform vec4 uFace[3]; // on screen: x, y, radius (all over depth), far limit
    varying vec3 vColor;
    varying float vFade;
    void main() {
      float t = uTime - aInfo.x;
      if (t < 0.0 || t > aInfo.y) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        gl_PointSize = 0.0;
        vFade = 0.0;
        vColor = vec3(0.0);
        return;
      }
      float u = t / aInfo.y;
      vec3 p = position + aVel * (1.0 - exp(-2.2 * t)) / 2.2;
      p.y -= 0.5 * aInfo.w * t * t;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = min(190.0, aInfo.z * (1.0 - u * 0.55) * uScale / max(1.0, -mv.z));
      vColor = aColor;
      vFade = (1.0 - u * u) * smoothstep(0.0, 0.06, u + 0.05);
      // Never over a face.
      float depth = -mv.z;
      for (int i = 0; i < 3; i++) {
        vec4 f = uFace[i];
        if (f.z <= 0.0 || depth > f.w) continue;
        float d = length(mv.xy / max(0.5, depth) - f.xy) - 0.35 * gl_PointSize / uScale;
        vFade *= smoothstep(f.z * 0.9, f.z * 1.25, d);
      }
    }`;

  const SPARK_FRAG = `
    varying vec3 vColor;
    varying float vFade;
    void main() {
      float d = length(gl_PointCoord - 0.5) * 2.0;
      float a = clamp(1.0 - d, 0.0, 1.0);
      gl_FragColor = vec4(vColor * (a * a + pow(a, 6.0)) * vFade, 1.0);
    }`;

  function createEffects(kit, scene, { max = 9000, reducedMotion = false } = {}) {
    const { THREE } = kit;
    let time = 0;
    let density = 1; // turned down when the GPU is busy
    const setDensity = (d) => { density = d; };
    const tmpColor = new THREE.Color();
    const Keepout = root.ShotLabKids3DKeepout;
    // Faces in camera space, refreshed every frame by the stage.
    let faces = [];
    let eye = null;
    const inView = new THREE.Vector3();
    /** Would a shape of world radius `radius` centred here cover a face, as the camera sees it? */
    function onFace(point, radius = 0) {
      if (!faces.length || !eye) return false;
      inView.copy(point).applyMatrix4(eye.matrixWorldInverse);
      return Keepout.covers(inView, faces, radius);
    }
    /** Move a world point off any face, as the camera sees it. Returns true when it was on one. */
    function clearOfFaces(point, size) {
      if (!faces.length || !eye) return false;
      inView.copy(point).applyMatrix4(eye.matrixWorldInverse);
      if (!Keepout.pushOut(inView, faces, size)) return false;
      point.copy(inView).applyMatrix4(eye.matrixWorld);
      return true;
    }

    // ---- sparks
    const geo = new THREE.BufferGeometry();
    const attr = (size) => {
      const a = new THREE.BufferAttribute(new Float32Array(max * size), size);
      a.setUsage(THREE.DynamicDrawUsage);
      return a;
    };
    const position = attr(3); const velocity = attr(3); const color = attr(3); const info = attr(4);
    for (let i = 0; i < max; i += 1) info.array[i * 4] = -100;
    geo.setAttribute('position', position);
    geo.setAttribute('aVel', velocity);
    geo.setAttribute('aColor', color);
    geo.setAttribute('aInfo', info);
    const sparkMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uScale: { value: 800 }, uFace: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] } },
      vertexShader: SPARK_VERT, fragmentShader: SPARK_FRAG,
      transparent: true, depthWrite: false,
      // "Brightest wins" instead of adding up, so a thousand sparks in one spot never turn into a white wall.
      blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    });
    const points = new THREE.Points(geo, sparkMat);
    points.frustumCulled = false;
    points.renderOrder = 5;
    scene.add(points);
    let head = 0;
    let dirtyFrom = -1;
    let dirtyTo = -1;

    function spark(x, y, z, vx, vy, vz, hex, size, life, gravity, power = 2, delay = 0) {
      const i = head;
      head = (head + 1) % max;
      position.array.set([x, y, z], i * 3);
      velocity.array.set([vx, vy, vz], i * 3);
      tmpColor.set(hex).multiplyScalar(power);
      color.array.set([tmpColor.r, tmpColor.g, tmpColor.b], i * 3);
      info.array.set([time + delay, life, size, gravity], i * 4);
      if (dirtyFrom < 0) { dirtyFrom = i; dirtyTo = i; }
      else { dirtyFrom = Math.min(dirtyFrom, i); dirtyTo = Math.max(dirtyTo, i); }
    }

    /** Round burst of sparks. `colors` is a hex or a list. */
    function burst(at, { count = 60, colors = 0xffffff, speed = 10, size = 0.6, life = 1, gravity = 6, power = 1.5, flat = 0, up = 0, delay = 0 } = {}) {
      const list = Array.isArray(colors) ? colors : [colors];
      const n = Math.ceil(count * density * (reducedMotion ? 0.4 : 1));
      for (let i = 0; i < n; i += 1) {
        const u = Math.random() * 2 - 1;
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(1 - u * u);
        const s = speed * (0.45 + Math.random() * 0.55);
        spark(at.x, at.y, at.z, Math.cos(a) * r * s, u * s * (1 - flat) + up, Math.sin(a) * r * s, list[i % list.length],
          size * (0.6 + Math.random() * 0.8), life * (0.65 + Math.random() * 0.5), gravity, power, delay);
      }
    }

    // ---- confetti
    const CONFETTI = 360;
    const confettiMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, vertexColors: false });
    const confettiGeo = new THREE.PlaneGeometry(0.34, 0.2);
    const confetti = new THREE.InstancedMesh(confettiGeo, confettiMat, CONFETTI);
    confetti.frustumCulled = false;
    const pieces = Array.from({ length: CONFETTI }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3() }));
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const one = new THREE.Vector3(1, 1, 1);
    const zero = new THREE.Vector3(0, 0, 0);
    const CONFETTI_COLORS = [0xff3fa4, 0x22e4ff, 0xffc82e, 0x8dff4a, 0x8b5cf6, 0xff7a1f];
    for (let i = 0; i < CONFETTI; i += 1) {
      confetti.setMatrixAt(i, m4.compose(zero, q, zero));
      confetti.setColorAt(i, tmpColor.set(CONFETTI_COLORS[i % CONFETTI_COLORS.length]).multiplyScalar(1.15));
    }
    scene.add(confetti);
    let cHead = 0;
    let cLive = 0;

    function confettiBurst(at, { count = 140, speed = 12, spread = 1, up = 9 } = {}) {
      const n = Math.ceil(count * density * (reducedMotion ? 0.3 : 1));
      for (let i = 0; i < n; i += 1) {
        const p = pieces[cHead];
        cHead = (cHead + 1) % CONFETTI;
        const a = Math.random() * Math.PI * 2;
        const s = Math.random() * speed * spread;
        p.p.copy(at);
        p.v.set(Math.cos(a) * s * 0.7, up * (0.4 + Math.random()), Math.sin(a) * s * 0.7);
        p.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
        p.w.set(Math.random() * 10 - 5, Math.random() * 10 - 5, Math.random() * 10 - 5);
        p.life = 2.4 + Math.random() * 1.4;
      }
      cLive = 5;
    }

    const shown = new THREE.Vector3();
    function updateConfetti(dt) {
      if (cLive <= 0) return;
      let any = false;
      for (let i = 0; i < CONFETTI; i += 1) {
        const p = pieces[i];
        if (p.life <= 0) continue;
        any = true;
        p.life -= dt;
        p.v.y -= 9 * dt;
        p.v.multiplyScalar(Math.exp(-1.4 * dt));
        p.p.addScaledVector(p.v, dt);
        p.p.x += Math.sin(p.life * 5 + i) * dt * 0.9;
        p.r.x += p.w.x * dt; p.r.y += p.w.y * dt; p.r.z += p.w.z * dt;
        if (p.p.y < 0.1) { p.p.y = 0.1; p.v.set(0, 0, 0); p.w.set(0, 0, 0); p.r.set(Math.PI / 2, 0, p.r.z); }
        q.setFromEuler(p.r);
        shown.copy(p.p);
        const hidden = p.life <= 0 || clearOfFaces(shown, 0.012);
        confetti.setMatrixAt(i, m4.compose(shown, q, hidden ? zero : one));
      }
      confetti.instanceMatrix.needsUpdate = true;
      if (!any) cLive = 0;
    }

    // ---- ground / wall rings (the instant "you hit it" pulse)
    const ringGeo = new THREE.RingGeometry(0.86, 1, 64);
    const rings = Array.from({ length: 6 }, () => {
      const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      return { mesh, t: 0, dur: 1, from: 0.5, to: 6 };
    });
    let rHead = 0;
    function ring(at, hex, { from = 0.4, to = 7, dur = 0.7, flat = true, power = 2.2 } = {}) {
      if (onFace(at, 2)) return; // a ring centred on a face would draw right across it
      const r = rings[rHead];
      rHead = (rHead + 1) % rings.length;
      r.mesh.position.copy(at);
      r.mesh.rotation.set(flat ? -Math.PI / 2 : 0, 0, 0);
      r.mesh.material.color.set(hex).multiplyScalar(power);
      r.t = 0; r.dur = dur; r.from = from; r.to = to;
      r.mesh.visible = true;
    }

    // ---- reward stars that fly to the score
    const starMat = new THREE.MeshBasicMaterial();
    starMat.color.set(0xffc82e).multiplyScalar(1.25);
    const stars = Array.from({ length: 10 }, () => {
      const mesh = new THREE.Mesh(kit.star(), starMat);
      mesh.visible = false;
      scene.add(mesh);
      return { mesh, active: false, t: 0, delay: 0, dur: 1, from: new THREE.Vector3(), to: new THREE.Vector3(), done: null };
    });
    let sHead = 0;
    function flyStar(from, to, { delay = 0, dur = 0.9, done } = {}) {
      const s = stars[sHead];
      sHead = (sHead + 1) % stars.length;
      s.done?.();
      s.from.copy(from); s.to.copy(to);
      s.t = 0; s.delay = delay; s.dur = dur; s.done = done || null; s.active = true;
    }

    const at = new THREE.Vector3();
    function update(dt, now) {
      time = now;
      sparkMat.uniforms.uTime.value = now;
      for (const s of stars) {
        if (!s.active) continue;
        if (s.delay > 0) { s.delay -= dt; continue; }
        s.t += dt;
        const u = Math.min(1, s.t / s.dur);
        const e = u * u * (3 - 2 * u);
        at.lerpVectors(s.from, s.to, e);
        at.y += Math.sin(Math.PI * u) * 3;
        s.mesh.visible = u < 1;
        s.mesh.position.copy(at);
        clearOfFaces(s.mesh.position, 0.05);
        // Face the player and roll, so it always reads as a star.
        s.mesh.rotation.set(0, Math.sin(s.t * 9) * 0.45, s.t * 5);
        s.mesh.scale.setScalar((0.5 + Math.sin(Math.PI * Math.min(1, u * 1.6)) * 0.6) * (1 - u * 0.5));
        spark(s.mesh.position.x, s.mesh.position.y, s.mesh.position.z, 0, 0, 0, 0xffd45a, 0.6, 0.3, 0, 1.25);
        if (u >= 1) { s.mesh.visible = false; s.active = false; const d = s.done; s.done = null; d?.(); }
      }
      updateConfetti(dt);
      for (const r of rings) {
        if (!r.mesh.visible) continue;
        r.t += dt;
        const u = r.t / r.dur;
        if (u >= 1) { r.mesh.visible = false; continue; }
        r.mesh.scale.setScalar(r.from + (r.to - r.from) * (1 - (1 - u) ** 3));
        r.mesh.material.opacity = (1 - u) * 0.9;
      }
      if (dirtyFrom >= 0) {
        [position, velocity, color, info].forEach((a) => {
          // three.js clears the ranges once they are uploaded.
          a.addUpdateRange(dirtyFrom * a.itemSize, (dirtyTo - dirtyFrom + 1) * a.itemSize);
          a.needsUpdate = true;
        });
        dirtyFrom = -1;
        dirtyTo = -1;
      }
    }

    function dispose() {
      geo.dispose(); sparkMat.dispose(); confettiGeo.dispose(); confettiMat.dispose(); confetti.dispose();
      ringGeo.dispose(); rings.forEach((r) => r.mesh.material.dispose()); starMat.dispose();
    }

    /** `list` holds { x, y, z, r } in world space; `camera` must have current matrices. */
    function setFaces(list, camera) {
      eye = camera;
      faces = list.slice(0, Keepout.MAX_FACES).map((f) => Keepout.project(inView.set(f.x, f.y, f.z).applyMatrix4(camera.matrixWorldInverse), f.r)).filter(Boolean);
      sparkMat.uniforms.uFace.value.forEach((v, i) => {
        const f = faces[i];
        if (f) v.set(f.x, f.y, f.r, f.depth); else v.set(0, 0, 0, 0);
      });
    }

    return {
      spark, burst, confettiBurst, ring, flyStar, update, dispose, setFaces, clearOfFaces, onFace, setDensity,
      setViewScale: (v) => { sparkMat.uniforms.uScale.value = v; },
    };
  }

  const api = { createEffects };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ShotLabKids3DParticles = api;
})(typeof window !== 'undefined' ? window : globalThis);
