/**
 * Kids Zone 3D: the cast. Original toy-like creatures on one small rig: eyes that follow the ball,
 * blinking, breathing, and a handful of springy reactions.
 * Every creature faces +z and stands on y = 0.
 */
(function (root) {
  'use strict';

  const TL = root.ShotLabKids3DTimeline;

  /** A glossy eye whose iris follows a target. */
  function makeEye(kit, r, iris = 0x2a6bff) {
    const { THREE } = kit;
    const g = new THREE.Group();
    const white = kit.toy(0xffffff, { rough: 0.12, rim: 0.25, emissive: 0x99a4c0, glow: 0.35 });
    kit.ball(r, white, { parent: g, cast: false });
    const look = new THREE.Group();
    g.add(look);
    const irisMesh = kit.ball(r * 0.62, kit.toy(iris, { rough: 0.1, emissive: iris, glow: 0.25, rim: 0.2 }), { parent: look, z: r * 0.62, cast: false });
    irisMesh.scale.z = 0.72;
    const pupil = kit.ball(r * 0.38, kit.toy(0x0a0818, { rough: 0.05, rim: 0 }), { parent: look, z: r * 0.9, cast: false });
    pupil.scale.z = 0.55;
    const glint = kit.neon(0xffffff, 1.5);
    kit.ball(r * 0.15, glint, { parent: g, x: r * 0.26, y: r * 0.3, z: r * 1.08, cast: false });
    kit.ball(r * 0.07, glint, { parent: g, x: -r * 0.2, y: -r * 0.22, z: r * 1.1, cast: false });
    g.userData.look = look;
    return g;
  }

  /** Smile arc plus an open mouth that grows with `setOpen(0..1)`. */
  function makeMouth(kit, width, color = 0x3a0d2a) {
    const { THREE } = kit;
    const g = new THREE.Group();
    const smileGeo = kit.geo(`smile|${width}`, () => {
      const t = new THREE.TorusGeometry(width * 0.5, width * 0.065, 8, 24, Math.PI * 0.82);
      t.rotateZ(Math.PI + Math.PI * 0.09);
      return t;
    });
    const smile = kit.mesh(smileGeo, kit.toy(color, { rough: 0.5, rim: 0 }), { parent: g, cast: false, y: width * 0.25 });
    const open = new THREE.Group();
    const hole = kit.ball(width * 0.42, kit.toy(color, { rough: 0.6, rim: 0 }), { parent: open, cast: false });
    hole.scale.set(1, 0.85, 0.35);
    const tongue = kit.ball(width * 0.25, kit.toy(0xff6f91, { rough: 0.4 }), { parent: open, y: -width * 0.17, z: width * 0.07, cast: false });
    tongue.scale.set(1, 0.6, 0.5);
    g.add(open);
    g.userData.setOpen = (v) => {
      open.visible = v > 0.05;
      smile.visible = v <= 0.05;
      open.scale.set(0.6 + v * 0.4, Math.max(0.05, v), 1);
    };
    g.userData.setOpen(0);
    return g;
  }

  /** Shared behaviour around a creature's parts. */
  function makeRig(kit, { body, head, eyes = [], mouth, arms = [], wings = [], height = 4, phase = 0 }) {
    const { THREE } = kit;
    const group = new THREE.Group();
    const motion = new THREE.Group();
    group.add(motion);
    motion.add(body);
    const tmp = new THREE.Vector3();
    const local = new THREE.Vector3();
    const inverse = new THREE.Matrix4();
    const rig = {
      group, motion, body, head, eyes, mouth, arms, wings, height,
      reaction: null, mouthOpen: 0, lookTarget: new THREE.Vector3(0, 6, 30), hasTarget: false, calm: false,

      /** Play a reaction: 'ready', 'cheer', 'spin', 'giggle', 'hop', 'sad', 'dizzy'. */
      react(name, dur = 1.2) {
        rig.reaction = { name, dur, t: 0 };
      },
      watch(point) {
        if (point) { rig.lookTarget.copy(point); rig.hasTarget = true; } else rig.hasTarget = false;
      },
      update(t, dt) {
        const time = t + phase;
        const breathe = Math.sin(time * 2.1) * 0.018;
        let y = 0; let rz = Math.sin(time * 0.9) * 0.025; let ry = 0; let rx = 0;
        let sx = 1 - breathe * 0.5; let sy = 1 + breathe;
        let wave = 0;
        let open = 0;
        const r = rig.reaction;
        if (r) {
          r.t += dt;
          const u = r.t / r.dur;
          const fade = Math.min(1, (1 - u) * 4);
          if (u >= 1) rig.reaction = null;
          else if (r.name === 'ready') {
            rx = 0.12 * Math.min(1, r.t * 5) * fade;
            sy *= 1 - 0.07 * Math.min(1, r.t * 6) * fade;
            sx *= 1 + 0.05 * Math.min(1, r.t * 6) * fade;
            open = 0.5 * fade;
          } else if (r.name === 'cheer' || r.name === 'spin') {
            const hop = Math.abs(Math.sin(r.t * Math.PI * 2.4));
            const amp = rig.calm ? 0.25 : 1;
            y = hop * height * 0.22 * fade * amp;
            const land = (1 - hop) ** 6;
            sy *= 1 + (hop * 0.08 - land * 0.14) * fade * amp;
            sx *= 1 - (hop * 0.05 - land * 0.1) * fade * amp;
            wave = fade;
            open = fade;
            if (r.name === 'spin' && !rig.calm) ry = TL.Ease.inOut(Math.min(1, u * 1.5)) * Math.PI * 2;
          } else if (r.name === 'giggle' || r.name === 'hop') {
            rz += Math.sin(r.t * 22) * 0.13 * fade;
            sy *= 1 + Math.sin(r.t * 22) * 0.04 * fade;
            open = 0.8 * fade;
            if (r.name === 'hop') y = Math.sin(Math.PI * Math.min(1, u * 2)) * height * 0.18;
          } else if (r.name === 'sad') {
            rx = 0.14 * fade;
            rz += Math.sin(r.t * 7) * 0.08 * fade;
          } else if (r.name === 'dizzy') {
            rz += Math.sin(r.t * 6) * 0.2 * fade;
            rx = -0.18 * fade;
            open = fade;
          }
        }
        motion.position.y = y;
        motion.rotation.set(rx, ry, rz);
        motion.scale.set(sx, sy, sx);
        rig.mouthOpen += (open - rig.mouthOpen) * Math.min(1, dt * 14);
        mouth?.userData.setOpen(rig.mouthOpen);
        arms.forEach((arm, i) => {
          const side = i ? 1 : -1;
          const base = arm.userData.rest || 0;
          arm.rotation.z = base + side * (wave * (1.5 + Math.sin(r ? r.t * 16 + i : 0) * 0.35)) + side * Math.sin(time * 1.7 + i) * 0.06;
        });
        wings.forEach((w, i) => {
          const side = i ? 1 : -1;
          w.rotation.y = side * (0.25 + Math.sin(time * (wave ? 20 : 2.5)) * (wave ? 0.6 : 0.16));
        });
        // Blink every few seconds.
        const blink = (time % 3.7) < 0.12 ? 0.12 : 1;
        if (head) {
          const yaw = rig.hasTarget ? 0 : Math.sin(time * 0.7) * 0.22;
          head.rotation.y += (yaw - head.rotation.y) * Math.min(1, dt * 4);
        }
        group.updateWorldMatrix(true, true);
        eyes.forEach((eye) => {
          eye.scale.y += (blink - eye.scale.y) * Math.min(1, dt * 30);
          const look = eye.userData.look;
          if (rig.hasTarget) tmp.copy(rig.lookTarget);
          else tmp.set(Math.sin(time * 0.6) * 10, 8 + Math.sin(time * 0.43) * 3, group.position.z + 30);
          inverse.copy(eye.matrixWorld).invert();
          local.copy(tmp).applyMatrix4(inverse);
          const yaw = Math.max(-0.45, Math.min(0.45, Math.atan2(local.x, local.z)));
          const pitch = Math.max(-0.4, Math.min(0.4, Math.atan2(local.y, Math.hypot(local.x, local.z))));
          look.rotation.y += (yaw - look.rotation.y) * Math.min(1, dt * 12);
          look.rotation.x += (-pitch - look.rotation.x) * Math.min(1, dt * 12);
        });
      },
    };
    return rig;
  }

  const pivot = (THREE, parent, x, y, z) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    parent.add(p);
    return p;
  };

  const both = (fn) => [-1, 1].map(fn);

  // ------------------------------------------------------------------ Comet, the astronaut puppy

  function puppy(kit) {
    const { THREE } = kit;
    const suit = 0xeef3ff; const trim = 0xff7a1f; const fur = 0xe7a862; const dark = 0x8a4b2a; const cream = 0xfff0d2;
    const body = new THREE.Group();
    kit.sculpt('pup-body', [
      { s: 'ellipsoid', c: [0, 1.55, 0], r: [1.02, 1.12, 0.86], color: suit },
      ...both((s) => ({ s: 'cone', a: [s * 0.46, 1.05, 0], b: [s * 0.62, 0.42, 0.14], r1: 0.46, r2: 0.38, color: suit, k: 0.22 })),
      ...both((s) => ({ s: 'ellipsoid', c: [s * 0.64, 0.3, 0.34], r: [0.47, 0.33, 0.62], color: trim, k: 0.07 })),
      { s: 'ellipsoid', op: 'paint', c: [0, 1.08, 0], r: [1.4, 0.15, 1.2], color: trim },
      { s: 'sphere', op: 'paint', c: [0, 1.78, 0.86], r: 0.34, color: 0x21d4ff },
      { s: 'ellipsoid', c: [0, 1.8, -0.82], r: [0.72, 0.82, 0.45], color: 0x9fb0d8, k: 0.06 },
    ], 60, kit.clay({ rough: 0.34 }), { parent: body });
    const arms = both((s) => {
      const arm = pivot(THREE, body, s * 0.82, 2.08, 0);
      kit.sculpt(`pup-arm${s}`, [
        { s: 'cone', a: [0, 0, 0], b: [s * 0.52, -0.68, 0.16], r1: 0.34, r2: 0.28, color: suit },
        { s: 'sphere', c: [s * 0.62, -0.84, 0.2], r: 0.34, color: trim, k: 0.08 },
      ], 34, kit.clay({ rough: 0.34 }), { parent: arm });
      return arm;
    });
    const head = pivot(THREE, body, 0, 2.55, 0);
    kit.sculpt('pup-head', [
      { s: 'ellipsoid', c: [0, 0.94, 0], r: [1.08, 0.98, 0.98], color: fur },
      { s: 'ellipsoid', c: [0, 0.62, 0.72], r: [0.62, 0.45, 0.5], color: cream, k: 0.22 },
      ...both((s) => ({ s: 'cone', a: [s * 0.8, 1.55, -0.05], b: [s * 1.24, 0.52, 0.06], r1: 0.24, r2: 0.36, color: dark, k: 0.14 })),
      { s: 'sphere', op: 'paint', c: [0.44, 1.16, 0.86], r: 0.46, color: dark },
      { s: 'ellipsoid', op: 'paint', c: [0, 1.62, 0.7], r: [0.2, 0.48, 0.5], color: cream },
    ], 64, kit.clay(), { parent: head });
    kit.ball(0.18, kit.toy(0x1a1024, { rough: 0.12 }), { parent: head, y: 0.86, z: 1.22 }).scale.set(1.25, 0.85, 0.9);
    const eyes = both((s) => {
      const e = makeEye(kit, 0.27, 0x3a2414);
      e.position.set(s * 0.43, 1.17, 0.78);
      head.add(e);
      return e;
    });
    const mouth = makeMouth(kit, 0.42);
    mouth.position.set(0, 0.46, 1.17);
    head.add(mouth);
    const glass = new THREE.MeshStandardMaterial({ color: 0xbfe8ff, roughness: 0.02, metalness: 0.9, transparent: true, opacity: 0.16, depthWrite: false });
    const bubble = kit.ball(1.72, glass, { parent: head, y: 0.94, z: 0.08, cast: false });
    bubble.renderOrder = 3;
    bubble.userData.ownMaterial = glass;
    const shine = kit.ball(0.16, kit.neon(0xffffff, 1.2, { opacity: 0.75 }), { parent: head, x: -0.9, y: 1.9, z: 1.15, cast: false });
    shine.scale.set(1.8, 0.7, 0.3);
    shine.rotation.z = 0.7;
    const ring = kit.mesh(kit.geo('pup-ring', () => new THREE.TorusGeometry(0.94, 0.16, 12, 40)), kit.toy(0xcdd8f5, { rough: 0.2, metal: 0.5 }), { parent: head, y: -0.08 });
    ring.rotation.x = Math.PI / 2;
    const antenna = kit.mesh(kit.geo('pup-ant', () => new THREE.CylinderGeometry(0.04, 0.04, 0.6, 8)), kit.toy(0x9fb0d8), { parent: head, y: 2.85, x: 0.4 });
    antenna.rotation.z = -0.25;
    kit.ball(0.14, kit.neon(0xff3fa4, 2.6), { parent: head, x: 0.48, y: 3.17, cast: false });
    return makeRig(kit, { body, head, eyes, mouth, arms, height: 5.5, phase: 0.4 });
  }

  // ------------------------------------------------------------------ Rex, the ticklish dinosaur

  function dino(kit) {
    const { THREE } = kit;
    const skin = 0x35cf6a; const deep = 0x1e9e58; const belly = 0xffe9a8; const plate = 0xff8a1f;
    const body = new THREE.Group();
    kit.sculpt('dino-body', [
      { s: 'ellipsoid', c: [0, 3.15, -0.1], r: [2.35, 2.75, 2.05], color: skin },
      { s: 'cone', a: [0, 4.4, 0], b: [0, 5.9, 0.35], r1: 1.75, r2: 1.35, color: skin, k: 0.8 },
      { s: 'cone', a: [0, 2.4, -1.4], b: [2.3, 0.95, -3.1], r1: 1.45, r2: 0.75, color: skin, k: 0.9 },
      { s: 'cone', a: [2.3, 0.95, -3.1], b: [4.6, 1.5, -1.6], r1: 0.75, r2: 0.22, color: skin, k: 0.5 },
      ...both((s) => ({ s: 'cone', a: [s * 1.45, 2.4, 0], b: [s * 1.75, 0.85, 0.55], r1: 1.18, r2: 0.82, color: skin, k: 0.55 })),
      ...both((s) => ({ s: 'ellipsoid', c: [s * 1.8, 0.46, 1.05], r: [0.98, 0.55, 1.32], color: deep, k: 0.3 })),
      { s: 'ellipsoid', op: 'paint', c: [0, 3.35, 1.7], r: [1.62, 2.75, 1.5], color: belly },
      ...[0, 1, 2, 3].map((i) => ({ s: 'ellipsoid', op: 'paint', c: [0, 1.9 + i * 0.95, 1.95], r: [1.7, 0.09, 1.2], color: 0xf2c96a })),
      ...[[-2.0, 3.9, 0.5], [2.1, 3.1, 0.3], [-1.9, 2.4, 0.8], [1.9, 4.4, -0.2]].map((c, i) => ({ s: 'sphere', op: 'paint', c, r: i % 2 ? 0.42 : 0.55, color: deep })),
    ], 84, kit.clay(), { parent: body });
    // Toe claws.
    both((s) => [-0.5, 0, 0.5].forEach((dx) => kit.ball(0.17, kit.toy(0xfff6e0, { rough: 0.25 }), { parent: body, x: s * 1.8 + dx, y: 0.34, z: 2.3 - Math.abs(dx) * 0.4 })));
    // Back plates.
    const plateGeo = kit.geo('dino-plate', () => {
      const s = new THREE.Shape();
      s.moveTo(-0.55, 0); s.quadraticCurveTo(-0.3, 0.75, 0, 1); s.quadraticCurveTo(0.3, 0.75, 0.55, 0); s.closePath();
      const g = kit.puffy(s, 0.16, 0.14);
      g.rotateY(Math.PI / 2);
      return g;
    });
    const plateMat = kit.toy(plate, { rough: 0.3, emissive: 0x8a3400, glow: 0.5 });
    [[5.4, -1.35, 0.9, -0.3], [4.2, -2.05, 1.15, -0.5], [2.9, -2.15, 1.0, -0.8]].forEach(([y, z, s, rx]) => {
      const p = kit.mesh(plateGeo, plateMat, { parent: body, y, z });
      p.scale.setScalar(s);
      p.rotation.x = rx;
    });
    const arms = both((s) => {
      const arm = pivot(THREE, body, s * 1.75, 4.15, 1.15);
      kit.sculpt(`dino-arm${s}`, [
        { s: 'cone', a: [0, 0, 0], b: [s * 0.45, -0.6, 0.55], r1: 0.5, r2: 0.36, color: skin },
        { s: 'cone', a: [s * 0.45, -0.6, 0.55], b: [s * 0.3, -0.45, 1.35], r1: 0.36, r2: 0.3, color: skin, k: 0.2 },
        { s: 'sphere', c: [s * 0.16, -0.42, 1.6], r: 0.17, color: 0xfff6e0, k: 0.05 },
        { s: 'sphere', c: [s * 0.5, -0.42, 1.58], r: 0.17, color: 0xfff6e0, k: 0.05 },
      ], 38, kit.clay(), { parent: arm });
      return arm;
    });
    const head = pivot(THREE, body, 0, 5.75, 0.5);
    kit.sculpt('dino-head', [
      { s: 'ellipsoid', c: [0, 1.35, 0], r: [1.92, 1.72, 1.72], color: skin },
      { s: 'ellipsoid', c: [0, 0.92, 1.45], r: [1.72, 0.98, 1.38], color: skin, k: 0.65 },
      ...both((s) => ({ s: 'sphere', c: [s * 0.86, 2.4, 0.9], r: 0.66, color: skin, k: 0.4 })),
      ...both((s) => ({ s: 'sphere', op: 'paint', c: [s * 1.25, 0.95, 2.3], r: 0.34, color: 0xff8f8f })),
      ...both((s) => ({ s: 'sphere', op: 'sub', c: [s * 0.46, 1.48, 2.76], r: 0.17, color: 0x124a2b, k: 0.08 })),
    ], 72, kit.clay(), { parent: head });
    const eyes = both((s) => {
      const e = makeEye(kit, 0.62, 0x7a3cff);
      e.position.set(s * 0.88, 2.35, 1.22);
      e.rotation.y = s * 0.1;
      head.add(e);
      return e;
    });
    // Lower jaw swings to laugh and roar.
    const jaw = pivot(THREE, head, 0, 0.35, 0.3);
    kit.sculpt('dino-jaw', [
      { s: 'ellipsoid', c: [0, -0.28, 1.15], r: [1.42, 0.5, 1.28], color: belly },
      { s: 'ellipsoid', op: 'paint', c: [0, 0.12, 1.25], r: [1.15, 0.32, 1.0], color: 0x6b1230 },
    ], 44, kit.clay(), { parent: jaw });
    const tongue = kit.ball(0.5, kit.toy(0xff6f91, { rough: 0.35 }), { parent: jaw, y: 0.08, z: 1.6, cast: false });
    tongue.scale.set(1.2, 0.3, 1.3);
    const tooth = kit.geo('tooth', () => new THREE.ConeGeometry(0.17, 0.4, 10));
    const toothMat = kit.toy(0xffffff, { rough: 0.2, emissive: 0x8890a8, glow: 0.35 });
    [-1.05, -0.55, 0.55, 1.05].forEach((x) => {
      const t = kit.mesh(tooth, toothMat, { parent: head, x, y: 0.12, z: 2.4 - x * x * 0.45 });
      t.rotation.x = Math.PI;
    });
    const mouth = new THREE.Group();
    mouth.userData.setOpen = (v) => { jaw.rotation.x = 0.06 + v * 0.55; };
    head.add(mouth);
    return makeRig(kit, { body, head, eyes, mouth, arms, height: 9 });
  }

  // ------------------------------------------------------------------ Munch, the hungry monster

  function monster(kit) {
    const { THREE } = kit;
    const fur = 0x8b45ff; const spot = 0xc48bff; const inside = 0x55102f; const horn = 0xffe6b0;
    const CUT = 3.0;
    const shell = [
      { s: 'ellipsoid', c: [0, 3.35, 0], r: [3.55, 3.15, 3.0], color: fur },
      ...[[-2.9, 4.4, 1.2, 0.75], [2.7, 5.2, 0.9, 0.5], [3.1, 2.0, 1.2, 0.8], [-2.6, 1.7, 1.7, 0.55], [-1.2, 6.1, 1.2, 0.45]]
        .map(([x, y, z, r]) => ({ s: 'sphere', op: 'paint', c: [x, y, z], r, color: spot })),
    ];
    const body = new THREE.Group();
    kit.sculpt('munch-low', [
      ...shell,
      ...both((s) => ({ s: 'ellipsoid', c: [s * 1.7, 0.45, 1.55], r: [1.05, 0.6, 1.4], color: 0x6a2fd0, k: 0.3 })),
      { s: 'ellipsoid', op: 'paint', c: [0, 1.5, 2.8], r: [1.9, 1.25, 1.1], color: spot },
      { s: 'plane', op: 'clip', n: [0, 1, 0], d: CUT, color: inside },
    ], 76, kit.clay({ rough: 0.55, rim: 0.85 }), { parent: body });
    const hinge = pivot(THREE, body, 0, CUT, -2.3);
    const upper = pivot(THREE, hinge, 0, -CUT, 2.3);
    kit.sculpt('munch-up', [
      ...shell,
      { s: 'plane', op: 'clip', n: [0, -1, 0], d: -(CUT + 0.02), color: inside },
    ], 76, kit.clay({ rough: 0.55, rim: 0.85 }), { parent: upper });
    both((s) => kit.sculpt(`munch-horn${s}`, [
      { s: 'cone', a: [s * 1.9, 5.5, -0.2], b: [s * 2.7, 6.8, -0.1], r1: 0.62, r2: 0.34, color: horn },
      { s: 'cone', a: [s * 2.7, 6.8, -0.1], b: [s * 2.55, 7.7, 0.1], r1: 0.34, r2: 0.1, color: horn, k: 0.2 },
      { s: 'sphere', op: 'paint', c: [s * 2.55, 7.7, 0.1], r: 0.55, color: 0xff8a1f },
    ], 34, kit.clay({ rough: 0.3 }), { parent: upper }));
    const eyes = both((s) => {
      const stalk = pivot(THREE, upper, s * 1.25, 5.75, 1.7);
      kit.ball(1.02, kit.toy(0x7434e6, { rough: 0.5 }), { parent: stalk, z: -0.35, y: -0.12 });
      const e = makeEye(kit, 0.9, 0x14d8a8);
      e.position.set(0, 0.06, 0.08);
      stalk.add(e);
      return e;
    });
    const tooth = kit.geo('fang', () => {
      const g = new THREE.ConeGeometry(0.3, 0.72, 14);
      return g;
    });
    const toothMat = kit.toy(0xffffff, { rough: 0.16, emissive: 0x8890a8, glow: 0.35 });
    const rimAt = (a, inset) => [Math.sin(a) * (3.45 - inset), Math.cos(a) * (2.92 - inset)];
    [-0.95, -0.55, -0.18, 0.18, 0.55, 0.95].forEach((a, i) => {
      const [x, z] = rimAt(a, 0.28);
      const t = kit.mesh(tooth, toothMat, { parent: upper, x, y: CUT - 0.22, z });
      t.rotation.x = Math.PI;
      t.scale.setScalar(i === 1 || i === 4 ? 1.25 : 0.85);
    });
    [-0.75, -0.36, 0.36, 0.75].forEach((a) => {
      const [x, z] = rimAt(a, 0.5);
      kit.mesh(tooth, toothMat, { parent: body, x, y: CUT + 0.18, z }).scale.setScalar(0.72);
    });
    const tongue = kit.ball(1.35, kit.toy(0xff5f8f, { rough: 0.35, emissive: 0x50061e, glow: 0.5 }), { parent: body, y: CUT - 0.04, z: 0.7, cast: false });
    tongue.scale.set(1.15, 0.24, 1.45);
    const arms = both((s) => {
      const arm = pivot(THREE, body, s * 3.25, 2.55, 0.6);
      kit.sculpt(`munch-arm${s}`, [
        { s: 'cone', a: [0, 0, 0], b: [s * 1.05, -0.7, 0.7], r1: 0.52, r2: 0.34, color: fur },
        { s: 'sphere', c: [s * 1.2, -0.8, 0.8], r: 0.52, color: spot, k: 0.15 },
      ], 34, kit.clay({ rough: 0.55 }), { parent: arm });
      return arm;
    });
    // The back of his throat, so an open mouth is a mouth and not a floating lid. It stretches with the jaw.
    const gullet = kit.ball(1, kit.toy(0x4a0c34, { rough: 0.7, emissive: 0x2a0418, glow: 0.8 }), { parent: body, y: CUT, z: -0.55, cast: false });
    const mouth = new THREE.Group();
    body.add(mouth);
    const rig = makeRig(kit, { body, eyes, arms, height: 7.5, phase: 1.3 });
    rig.jaw = 0;
    rig.jawTarget = 0.16;
    rig.chew = 0;
    const base = rig.update;
    rig.update = (t, dt) => {
      base(t, dt);
      let open = rig.jawTarget + Math.sin(t * 2.4) * 0.05;
      if (rig.chew > 0) { rig.chew -= dt; open = Math.max(0, Math.sin(rig.chew * 13)) * 0.34; }
      rig.jaw += (open - rig.jaw) * Math.min(1, dt * 18);
      hinge.rotation.x = -rig.jaw;
      gullet.position.y = CUT + rig.jaw * 1.35;
      gullet.scale.set(3.05, 0.5 + rig.jaw * 2.5, 2.2 + rig.jaw * 0.25);
    };
    return rig;
  }

  // ------------------------------------------------------------------ Pip, the cheering penguin

  function penguin(kit) {
    const { THREE } = kit;
    const navy = 0x263b8f; const white = 0xf6f9ff; const orange = 0xff9a1f;
    const body = new THREE.Group();
    kit.sculpt('pip-body', [
      { s: 'ellipsoid', c: [0, 1.55, 0], r: [1.25, 1.45, 1.08], color: navy },
      { s: 'sphere', c: [0, 2.95, 0.05], r: 1.02, color: navy, k: 0.6 },
      { s: 'ellipsoid', op: 'paint', c: [0, 1.4, 0.85], r: [0.98, 1.22, 0.75], color: white },
      ...both((s) => ({ s: 'sphere', op: 'paint', c: [s * 0.33, 3.05, 0.92], r: 0.5, color: white })),
      ...both((s) => ({ s: 'ellipsoid', c: [s * 0.55, 0.16, 0.62], r: [0.46, 0.2, 0.72], color: orange, k: 0.05 })),
    ], 60, kit.clay({ rough: 0.32 }), { parent: body });
    const arms = both((s) => {
      const arm = pivot(THREE, body, s * 1.12, 2.15, 0);
      kit.sculpt(`pip-wing${s}`, [{ s: 'cone', a: [0, 0, 0], b: [s * 0.5, -1.05, 0.1], r1: 0.36, r2: 0.17, color: navy }], 30, kit.clay({ rough: 0.32 }), { parent: arm });
      return arm;
    });
    const head = pivot(THREE, body, 0, 2.95, 0);
    const eyes = both((s) => {
      const e = makeEye(kit, 0.27, 0x1a2a66);
      e.position.set(s * 0.34, 0.15, 0.9);
      head.add(e);
      return e;
    });
    const beak = kit.mesh(kit.geo('beak', () => new THREE.ConeGeometry(0.3, 0.62, 18)), kit.toy(orange, { rough: 0.3 }), { parent: head, y: -0.24, z: 1.2 });
    beak.rotation.x = Math.PI / 2;
    beak.scale.set(1.15, 1, 0.75);
    const hat = kit.mesh(kit.geo('pip-hat', () => new THREE.ConeGeometry(0.52, 1.1, 24)), kit.toy(0xff3fa4, { rough: 0.3, emissive: 0x6a0a3a, glow: 0.6 }), { parent: head, y: 1.38, x: 0.22 });
    hat.rotation.z = -0.22;
    kit.ball(0.17, kit.neon(0xffc82e, 2), { parent: head, x: 0.35, y: 1.98, cast: false });
    const ringGeo = kit.geo('pip-band', () => new THREE.TorusGeometry(0.46, 0.06, 8, 28));
    const band = kit.mesh(ringGeo, kit.neon(0x22e4ff, 1.6), { parent: head, x: 0.11, y: 0.92, cast: false });
    band.rotation.set(Math.PI / 2, 0.22, 0);
    return makeRig(kit, { body, head, eyes, arms, height: 4.5, phase: 2.1 });
  }

  // ------------------------------------------------------------------ Ember, the little dragon

  function dragon(kit) {
    const { THREE } = kit;
    const red = 0xff5a36; const cream = 0xffe4a6; const teal = 0x14c8b4; const gold = 0xffc82e;
    const body = new THREE.Group();
    kit.sculpt('ember-body', [
      { s: 'ellipsoid', c: [0, 1.65, 0], r: [1.25, 1.5, 1.12], color: red },
      { s: 'cone', a: [0, 2.3, 0], b: [0, 3.2, 0.15], r1: 0.82, r2: 0.7, color: red, k: 0.5 },
      { s: 'cone', a: [0.2, 1.0, -0.8], b: [1.9, 0.5, -1.2], r1: 0.72, r2: 0.34, color: red, k: 0.5 },
      { s: 'cone', a: [1.9, 0.5, -1.2], b: [2.65, 1.35, -0.4], r1: 0.34, r2: 0.12, color: red, k: 0.25 },
      ...both((s) => ({ s: 'ellipsoid', c: [s * 0.88, 0.5, 0.62], r: [0.55, 0.46, 0.85], color: red, k: 0.28 })),
      { s: 'ellipsoid', op: 'paint', c: [0, 1.55, 1.0], r: [0.85, 1.35, 0.7], color: cream },
      ...[0, 1, 2].map((i) => ({ s: 'ellipsoid', op: 'paint', c: [0, 1.0 + i * 0.55, 1.08], r: [0.9, 0.05, 0.7], color: 0xf0b860 })),
    ], 64, kit.clay({ rough: 0.4 }), { parent: body });
    kit.ball(0.3, kit.neon(0xffc82e, 2.2), { parent: body, x: 2.72, y: 1.46, z: -0.34, cast: false });
    const head = pivot(THREE, body, 0, 3.05, 0.15);
    kit.sculpt('ember-head', [
      { s: 'ellipsoid', c: [0, 0.95, 0], r: [1.2, 1.08, 1.05], color: red },
      { s: 'ellipsoid', c: [0, 0.58, 0.86], r: [0.86, 0.56, 0.72], color: red, k: 0.4 },
      { s: 'ellipsoid', op: 'paint', c: [0, 0.25, 1.0], r: [0.75, 0.32, 0.9], color: cream },
      ...both((s) => ({ s: 'sphere', op: 'sub', c: [s * 0.25, 0.86, 1.6], r: 0.09, color: 0x7a1a08, k: 0.05 })),
    ], 56, kit.clay({ rough: 0.4 }), { parent: head });
    both((s) => {
      kit.sculpt(`ember-horn${s}`, [
        { s: 'cone', a: [s * 0.55, 1.75, -0.1], b: [s * 0.9, 2.65, -0.35], r1: 0.27, r2: 0.07, color: gold },
      ], 24, kit.clay({ rough: 0.25 }), { parent: head });
      const ear = kit.mesh(kit.geo('ember-ear', () => kit.puffy((() => { const sh = new THREE.Shape(); sh.moveTo(0, -0.3); sh.quadraticCurveTo(0.9, 0.1, 1.0, 0.5); sh.quadraticCurveTo(0.35, 0.35, 0, 0.3); sh.closePath(); return sh; })(), 0.08, 0.06)), kit.toy(teal, { rough: 0.35 }), { parent: head, x: s * 1.5, y: 1.15, z: -0.2 });
      ear.scale.x = s;
    });
    const spikeGeo = kit.geo('ember-spike', () => new THREE.ConeGeometry(0.24, 0.5, 12));
    [[2.2, 0.1, 1], [1.9, -0.45, 0.85]].forEach(([y, z, s]) => {
      const sp = kit.mesh(spikeGeo, kit.toy(gold, { rough: 0.3 }), { parent: head, y: y + 0.1, z: z - 0.2 });
      sp.scale.setScalar(s);
      sp.rotation.x = -0.4;
    });
    const eyes = both((s) => {
      const e = makeEye(kit, 0.4, 0x14a04a);
      e.position.set(s * 0.52, 1.38, 0.8);
      head.add(e);
      return e;
    });
    const mouth = makeMouth(kit, 0.52);
    mouth.position.set(0, 0.36, 1.55);
    head.add(mouth);
    const wingGeo = kit.geo('ember-wing', () => {
      const s = new THREE.Shape();
      s.moveTo(0, 0);
      s.quadraticCurveTo(0.7, 1.7, 2.35, 1.75);
      s.quadraticCurveTo(1.9, 1.15, 2.2, 0.55);
      s.quadraticCurveTo(1.6, 0.65, 1.45, 0.0);
      s.quadraticCurveTo(0.95, 0.35, 0.7, -0.35);
      s.quadraticCurveTo(0.45, 0.0, 0, -0.35);
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.06, bevelSegments: 3, curveSegments: 16 });
      g.translate(0, 0, -0.04);
      return g;
    });
    const wings = both((s) => {
      const w = pivot(THREE, body, s * 0.75, 2.35, -0.75);
      const m = kit.mesh(wingGeo, kit.toy(teal, { rough: 0.35, emissive: 0x04433d, glow: 0.8 }), { parent: w });
      m.scale.x = s;
      return w;
    });
    const arms = both((s) => {
      const arm = pivot(THREE, body, s * 0.95, 2.2, 0.55);
      kit.sculpt(`ember-arm${s}`, [{ s: 'cone', a: [0, 0, 0], b: [s * 0.42, -0.55, 0.45], r1: 0.34, r2: 0.24, color: red }], 26, kit.clay({ rough: 0.4 }), { parent: arm });
      return arm;
    });
    return makeRig(kit, { body, head, eyes, mouth, arms, wings, height: 5, phase: 0.9 });
  }

  // ------------------------------------------------------------------ player avatars (heads)

  const AVATARS = {
    bear: { fur: 0xc47a3c, face: 0xffe0b2, ears: 'round', iris: 0x3a2010, bg: '#2563eb' },
    bunny: { fur: 0xf4ecff, face: 0xffffff, ears: 'long', iris: 0xd6336c, bg: '#db2777' },
    frog: { fur: 0x52d24a, face: 0xd9ff9e, ears: 'frog', iris: 0x2a1a00, bg: '#7c3aed' },
    cat: { fur: 0xff9b2f, face: 0xfff0d2, ears: 'point', iris: 0x11895a, bg: '#0891b2' },
    owl: { fur: 0x8a5cf0, face: 0xefe3ff, ears: 'tuft', iris: 0xd97706, bg: '#d97706', glasses: true },
    fox: { fur: 0xff6a3d, face: 0xffffff, ears: 'point', iris: 0x2a1a00, bg: '#059669', glasses: true },
  };

  function avatar(kit, kind) {
    const { THREE } = kit;
    const a = AVATARS[kind] || AVATARS.bear;
    const parts = [
      { s: 'ellipsoid', c: [0, 0, 0], r: [1.15, 1.02, 0.95], color: a.fur },
      { s: 'ellipsoid', op: 'paint', c: [0, -0.4, 0.85], r: [0.72, 0.52, 0.62], color: a.face },
    ];
    both((s) => {
      if (a.ears === 'round') parts.push({ s: 'sphere', c: [s * 0.85, 0.82, -0.1], r: 0.44, color: a.fur, k: 0.15 }, { s: 'sphere', op: 'paint', c: [s * 0.85, 0.82, 0.34], r: 0.25, color: a.face });
      if (a.ears === 'long') parts.push({ s: 'cone', a: [s * 0.48, 0.7, -0.1], b: [s * 0.75, 2.15, -0.25], r1: 0.28, r2: 0.34, color: a.fur, k: 0.2 }, { s: 'ellipsoid', op: 'paint', c: [s * 0.7, 1.75, 0.08], r: [0.17, 0.52, 0.3], rot: [0, 0, -s * 0.2], color: 0xff9ec4 });
      if (a.ears === 'point') parts.push({ s: 'cone', a: [s * 0.7, 0.6, -0.05], b: [s * 1.05, 1.45, -0.1], r1: 0.42, r2: 0.04, color: a.fur, k: 0.18 });
      if (a.ears === 'tuft') parts.push({ s: 'cone', a: [s * 0.62, 0.68, 0], b: [s * 1.15, 1.38, -0.1], r1: 0.3, r2: 0.05, color: a.fur, k: 0.25 }, { s: 'sphere', op: 'paint', c: [s * 0.46, 0.12, 0.82], r: 0.55, color: a.face });
      if (a.ears === 'frog') parts.push({ s: 'sphere', c: [s * 0.62, 0.86, 0.15], r: 0.5, color: a.fur, k: 0.2 });
      return null;
    });
    const group = new THREE.Group();
    kit.sculpt(`avatar-${kind}`, parts, 52, kit.clay({ rough: 0.4 }), { parent: group });
    const frog = a.ears === 'frog';
    both((s) => {
      const e = makeEye(kit, frog ? 0.37 : 0.29, a.iris);
      e.position.set(s * (frog ? 0.62 : 0.44), frog ? 0.96 : 0.14, frog ? 0.48 : 0.8);
      e.userData.look.rotation.y = -s * 0.06;
      group.add(e);
      if (a.glasses) kit.mesh(kit.geo('glasses', () => new THREE.TorusGeometry(0.41, 0.055, 10, 32)), kit.toy(0x14122b, { rough: 0.2 }), { parent: group, x: s * 0.46, y: 0.14, z: 1.1, cast: false });
      return null;
    });
    if (a.glasses) kit.mesh(kit.geo('bridge', () => new THREE.CylinderGeometry(0.045, 0.045, 0.2, 8)), kit.toy(0x14122b), { parent: group, y: 0.2, z: 1.12, cast: false }).rotation.z = Math.PI / 2;
    if (a.ears === 'tuft') {
      const beak = kit.mesh(kit.geo('owl-beak', () => new THREE.ConeGeometry(0.2, 0.42, 14)), kit.toy(0xffb21f, { rough: 0.3 }), { parent: group, y: -0.28, z: 1.02 });
      beak.rotation.x = Math.PI * 0.75;
    } else {
      if (!frog) kit.ball(0.14, kit.toy(a.ears === 'long' ? 0xff6f9f : 0x2a1420, { rough: 0.15 }), { parent: group, y: -0.2, z: 1.04 }).scale.set(1.3, 0.85, 0.8);
      const mouth = makeMouth(kit, frog ? 0.75 : 0.4);
      mouth.position.set(0, frog ? -0.4 : -0.52, frog ? 0.96 : 0.99);
      group.add(mouth);
    }
    return { group, bg: a.bg };
  }

  /** Avatar for the i-th player of a kind. */
  function avatarKind(players, index) {
    const p = players[index];
    const adult = p && p.kind === 'adult';
    const order = players.slice(0, index).filter((q) => (q.kind === 'adult') === adult).length;
    const pool = adult ? ['owl', 'fox', 'owl', 'fox'] : ['bear', 'bunny', 'frog', 'cat'];
    return pool[order % pool.length];
  }

  const api = { makeEye, makeMouth, makeRig, puppy, dino, monster, penguin, dragon, avatar, avatarKind, AVATARS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ShotLabKids3DCast = api;
})(typeof window !== 'undefined' ? window : globalThis);
