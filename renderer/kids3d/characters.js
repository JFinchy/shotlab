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

  const clampN = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

  /**
   * One cartoon jump, p = 0..1: crouch (anticipation), stretch into the air, squash on landing, settle.
   * Returns { y: 0..1 height, sy: vertical scale }.
   */
  function jumpCurve(p) {
    if (p < 0.22) { const k = Math.sin((p / 0.22) * Math.PI * 0.5); return { y: 0, sy: 1 - 0.2 * k }; }
    if (p < 0.72) {
      const a = (p - 0.22) / 0.5;
      const y = 4 * a * (1 - a);
      return { y, sy: 1 + 0.17 * (1 - y) * (a < 0.5 ? 1 : 0.7) };
    }
    const l = (p - 0.72) / 0.28;
    return { y: 0, sy: 1 - 0.22 * Math.sin(Math.min(1, l * 1.6) * Math.PI) * (1 - l * 0.4) + 0.06 * Math.sin(l * Math.PI * 2) * (1 - l) };
  }

  /**
   * Reactions. Each fills a pose from the time `t` (s), progress `u` (0..1) and `f`, a fade that is 1 until the
   * last quarter. Arm values are "raise" amounts: 0 = hanging, 1.6 = up over the head.
   */
  const REACTIONS = {
    ready(q, t, u, f) {
      const k = Math.min(1, t * 5) * f;
      q.rx = 0.1 * k; q.sy *= 1 - 0.1 * k; q.open = 0.55 * f;
      q.arm[0] = -0.35 * k; q.arm[1] = -0.35 * k;
    },
    cheer(q, t, u, f, rig) {
      const j = jumpCurve((t % 0.72) / 0.72);
      q.y = j.y * rig.height * 0.2 * f;
      q.sy *= 1 + (j.sy - 1) * f;
      const up = (0.5 + j.y) * 1.25 * f;
      q.arm[0] = up; q.arm[1] = up; q.open = f;
    },
    giggle(q, t, u, f) {
      q.rz += Math.sin(t * 21) * 0.11 * f;
      q.sy *= 1 + Math.sin(t * 21 + 1) * 0.06 * f;
      q.arm[0] = 0.35 * f + Math.sin(t * 21) * 0.2; q.arm[1] = 0.35 * f - Math.sin(t * 21) * 0.2;
      q.open = (0.65 + Math.sin(t * 21) * 0.35) * f;
      q.headRz += Math.sin(t * 10) * 0.1 * f;
    },
    hop(q, t, u, f, rig) {
      const j = jumpCurve(Math.min(1, u * 1.5));
      q.y = j.y * rig.height * 0.2; q.sy *= j.sy;
      q.arm[0] = j.y * 1.4; q.arm[1] = j.y * 1.4; q.open = 0.8 * f;
    },
    sad(q, t, u, f) { q.rx = 0.14 * f; q.rz += Math.sin(t * 7) * 0.08 * f; },
    dizzy(q, t, u, f) {
      q.rz += Math.sin(t * 5) * 0.16 * f;
      q.headRz += Math.sin(t * 5 + 1.2) * 0.24 * f;
      q.headRx += 0.2 * f; // chin down, so the face stays toward the player
      q.open = f;
      q.arm[0] = 0.7 * f + Math.sin(t * 8) * 0.25; q.arm[1] = 0.7 * f - Math.sin(t * 8) * 0.25;
    },
    // ---- idle life, shown one after another while nothing is happening
    look(q, t, u) {
      const yaw = Math.sin(u * Math.PI * 2) * 0.55;
      q.headYaw = yaw; q.ry += yaw * 0.25; q.headRz += Math.sin(u * Math.PI * 4) * 0.08;
    },
    wave(q, t, u, f) {
      const k = Math.min(1, t * 4) * f;
      q.arm[1] = (1.55 + Math.sin(t * 13) * 0.4) * k;
      q.rz += 0.09 * k; q.headRz += -0.14 * k; q.open = 0.6 * k; q.sy *= 1 + Math.sin(t * 6.5) * 0.02 * k;
    },
    stretch(q, t, u) {
      const k = Math.sin(Math.PI * u) ** 0.7;
      q.sy *= 1 + 0.12 * k; q.arm[0] = 1.5 * k; q.arm[1] = 1.5 * k;
      q.open = k; q.headRx -= 0.14 * k; // a big yawn
    },
    wiggle(q, t, u, f) {
      q.rz += Math.sin(t * 7.5) * 0.14 * f;
      q.x = Math.sin(t * 7.5) * 0.28 * f;
      q.sy *= 1 + Math.abs(Math.cos(t * 7.5)) * 0.07 * f - 0.03 * f;
      q.arm[0] = (0.6 + Math.sin(t * 7.5) * 0.6) * f; q.arm[1] = (0.6 - Math.sin(t * 7.5) * 0.6) * f;
      q.wag = 1;
    },
    sneeze(q, t, u) {
      if (u < 0.62) { const k = u / 0.62; q.headRx = -0.28 * k; q.sy *= 1 + 0.1 * k; q.open = k * 0.8; }
      else {
        const k = 1 - (u - 0.62) / 0.38;
        q.headRx = 0.36 * k; q.sy *= 1 - 0.16 * k * k; q.open = k > 0.7 ? 1 : 0.1;
        q.arm[0] = 0.8 * k; q.arm[1] = 0.8 * k;
      }
    },
    little(q, t, u, f, rig) {
      const j = jumpCurve((u * 2) % 1);
      q.y = j.y * rig.height * 0.09; q.sy *= 1 + (j.sy - 1) * 0.7;
      q.arm[0] = j.y * 0.8; q.arm[1] = j.y * 0.8; q.open = 0.5 * f;
    },
  };
  const IDLE_DUR = { look: 2.6, wave: 2, stretch: 2.4, wiggle: 2.2, sneeze: 1.5, little: 1.5, giggle: 1.2, dance: 2.6 };
  const IDLE_DEFAULT = ['look', 'wave', 'little', 'stretch', 'wiggle', 'dance', 'sneeze'];

  /**
   * Shared behaviour around a creature's parts.
   * `dance(q, t, u, f, rig)` is the creature's own celebration; `face` is where its face is, for the effects
   * to keep clear of: { node, at: [x, y, z], r }.
   */
  function makeRig(kit, { body, head, eyes = [], mouth, arms = [], wings = [], height = 4, phase = 0, dance = null, idles = IDLE_DEFAULT, face = null, armLift = [1, 0] }) {
    const { THREE } = kit;
    const group = new THREE.Group();
    const motion = new THREE.Group();
    group.add(motion);
    motion.add(body);
    const tmp = new THREE.Vector3();
    const local = new THREE.Vector3();
    const inverse = new THREE.Matrix4();
    const scale = new THREE.Vector3();
    const floppies = [];
    const armSpring = arms.map(() => ({ v: 0, x: 0 }));
    const prev = { y: 0, vy: 0, x: 0, rz: 0, ry: 0 };
    let idleIndex = Math.floor(phase * 3);
    let idleIn = 2.5 + phase;
    const rig = {
      group, motion, body, head, eyes, mouth, arms, wings, height,
      reaction: null, mouthOpen: 0, lookTarget: new THREE.Vector3(0, 6, 30), hasTarget: false, calm: false,

      /** Play a reaction: 'ready', 'cheer', 'dance', 'giggle', 'hop', 'sad', 'dizzy' or an idle gesture. */
      react(name, dur = 1.2) {
        rig.reaction = { name, dur, t: 0 };
        idleIn = 4;
      },
      /**
       * A loose part (ear, tail, hat) that lags behind the body and overshoots. `axis` is the rotation axis it
       * swings on, `lift` how much a jump moves it, `twist` how much a lean or turn does.
       */
      floppy(node, { axis = 'z', lift = 0.03, twist = 0.4, stiffness = 70, damping = 5, sway = 0.05, wag = 0 } = {}) {
        floppies.push({ node, axis, lift, twist, stiffness, damping, sway, wag, base: node.rotation[axis], a: 0, v: 0 });
        return node;
      },
      /** Where the face is in the world, or null. */
      faceSphere(out = {}) {
        if (!face) return null;
        group.updateWorldMatrix(true, true);
        tmp.set(face.at[0], face.at[1], face.at[2]);
        face.node.localToWorld(tmp);
        group.getWorldScale(scale);
        out.x = tmp.x; out.y = tmp.y; out.z = tmp.z; out.r = face.r * scale.x;
        return out;
      },
      watch(point) {
        if (point) { rig.lookTarget.copy(point); rig.hasTarget = true; } else rig.hasTarget = false;
      },
      update(t, dt) {
        const time = t + phase;
        const breathe = Math.sin(time * 2.1) * 0.022;
        const q = {
          x: 0, y: 0, rx: 0, ry: 0, rz: Math.sin(time * 0.9) * 0.028, sy: 1 + breathe, open: 0,
          arm: [0, 0], headRx: 0, headRz: Math.sin(time * 0.53) * 0.035, headYaw: Math.sin(time * 0.7) * 0.2, wag: 0,
        };
        if (!rig.reaction && !rig.hasTarget) {
          idleIn -= dt;
          if (idleIn <= 0) {
            const name = idles[idleIndex % idles.length];
            idleIndex += 1;
            rig.react(name, IDLE_DUR[name] || 2);
            idleIn = 2.2 + ((idleIndex * 1.7) % 2.6);
          }
        }
        const r = rig.reaction;
        if (r) {
          r.t += dt;
          const u = r.t / r.dur;
          if (u >= 1) rig.reaction = null;
          else {
            const f = Math.min(1, (1 - u) * 4);
            const fn = r.name === 'dance' ? dance || REACTIONS.cheer : REACTIONS[r.name];
            if (fn) fn(q, r.t, u, f, rig);
            if (r.name === 'dance' || r.name === 'cheer') q.wag = 1;
          }
        }
        const amp = rig.calm ? 0.3 : 1;
        q.y *= amp; q.x *= amp; q.ry *= amp; q.rx *= rig.calm ? 0.5 : 1;
        q.sy = 1 + (q.sy - 1) * (rig.calm ? 0.4 : 1);
        motion.position.set(q.x, q.y, 0);
        motion.rotation.set(q.rx, q.ry, q.rz);
        // Squash and stretch keeps the volume: what goes down goes out.
        const wide = 1 / Math.sqrt(Math.max(0.5, q.sy));
        motion.scale.set(wide, q.sy, wide);
        rig.mouthOpen += (q.open - rig.mouthOpen) * Math.min(1, dt * 14);
        mouth?.userData.setOpen(rig.mouthOpen);

        // Follow-through: arms overshoot their pose, loose parts are thrown by the body's movement.
        const step = Math.min(dt, 1 / 30);
        const vy = step > 0 ? clampN((q.y - prev.y) / step, -30, 30) : 0;
        const ay = step > 0 ? clampN((vy - prev.vy) / step, -160, 160) : 0;
        const turn = step > 0 ? clampN((q.rz - prev.rz) / step + (q.ry - prev.ry) / step * 0.35 + (q.x - prev.x) / step * 0.2, -6, 6) : 0;
        prev.y = q.y; prev.vy = vy; prev.x = q.x; prev.rz = q.rz; prev.ry = q.ry;
        arms.forEach((arm, i) => {
          const s = armSpring[i];
          const side = i ? 1 : -1;
          const target = q.arm[i] + Math.sin(time * 1.7 + i) * 0.07;
          s.v += ((target - s.x) * 210 - s.v * 15) * step;
          s.x += s.v * step;
          const raise = clampN(s.x, -0.6, 2.3);
          // Arms that point forward lift about x; arms that hang at the side lift about z.
          arm.rotation.z = (arm.userData.rest || 0) + side * raise * armLift[0];
          arm.rotation.x = -raise * armLift[1];
        });
        floppies.forEach((p, i) => {
          p.v += (-p.a * p.stiffness - p.v * p.damping - ay * p.lift * amp - turn * p.twist * 14 * amp) * step;
          p.a = clampN(p.a + p.v * step, -0.9, 0.9);
          const wag = p.wag ? Math.sin(time * (q.wag ? 15 : 3.2) + i) * p.wag * (q.wag ? 1 : 0.3) * amp : 0;
          p.node.rotation[p.axis] = p.base + p.a + Math.sin(time * 2 + i * 1.9) * p.sway + wag;
        });
        wings.forEach((w, i) => {
          const side = i ? 1 : -1;
          const busy = r && (r.name === 'dance' || r.name === 'cheer');
          w.rotation.y = side * (0.25 + Math.sin(time * (busy ? 19 : 2.5)) * (busy ? 0.75 : 0.18) * amp);
        });
        // Blink every few seconds, sometimes twice.
        const cycle = time % 3.7;
        const blink = cycle < 0.12 || (cycle > 0.24 && cycle < 0.33 && Math.floor(time / 3.7) % 3 === 0) ? 0.1 : 1;
        group.updateWorldMatrix(true, true);
        if (head) {
          let yaw = q.headYaw;
          let pitch = q.headRx;
          if (rig.hasTarget) {
            // Turn the head part of the way toward the ball; the eyes do the rest.
            inverse.copy(head.parent.matrixWorld).invert();
            local.copy(rig.lookTarget).applyMatrix4(inverse).sub(head.position);
            yaw = clampN(Math.atan2(local.x, Math.max(2, local.z)) * 0.55, -0.5, 0.5);
            pitch += clampN(-Math.atan2(local.y - 1, Math.hypot(local.x, local.z)) * 0.3, -0.18, 0.18);
          }
          const k = Math.min(1, dt * 8);
          head.rotation.y += (yaw - head.rotation.y) * k;
          head.rotation.x += (pitch - head.rotation.x) * k;
          head.rotation.z += (q.headRz - head.rotation.z) * k;
        }
        eyes.forEach((eye) => {
          eye.scale.y += (blink - eye.scale.y) * Math.min(1, dt * 30);
          const look = eye.userData.look;
          if (rig.hasTarget) tmp.copy(rig.lookTarget);
          else tmp.set(Math.sin(time * 0.6) * 10, 8 + Math.sin(time * 0.43) * 3, group.position.z + 30);
          inverse.copy(eye.matrixWorld).invert();
          local.copy(tmp).applyMatrix4(inverse);
          const yaw = clampN(Math.atan2(local.x, local.z), -0.5, 0.5);
          const pitch = clampN(Math.atan2(local.y, Math.hypot(local.x, local.z)), -0.45, 0.45);
          look.rotation.y += (yaw - look.rotation.y) * Math.min(1, dt * 14);
          look.rotation.x += (-pitch - look.rotation.x) * Math.min(1, dt * 14);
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
      { s: 'sphere', op: 'paint', c: [0.44, 1.16, 0.86], r: 0.46, color: dark },
      { s: 'ellipsoid', op: 'paint', c: [0, 1.62, 0.7], r: [0.2, 0.48, 0.5], color: cream },
    ], 64, kit.clay(), { parent: head });
    const ears = both((s) => {
      const ear = pivot(THREE, head, s * 0.82, 1.52, -0.05);
      kit.sculpt(`pup-ear${s}`, [
        { s: 'cone', a: [0, 0, 0], b: [s * 0.44, -1.0, 0.12], r1: 0.24, r2: 0.38, color: dark },
      ], 30, kit.clay(), { parent: ear });
      return ear;
    });
    const tail = pivot(THREE, body, 0.72, 1.05, -0.55);
    kit.sculpt('pup-tail', [
      { s: 'cone', a: [0, 0, 0], b: [0.85, 0.75, -0.25], r1: 0.24, r2: 0.16, color: fur },
      { s: 'sphere', c: [0.92, 0.83, -0.27], r: 0.22, color: cream, k: 0.1 },
    ], 26, kit.clay(), { parent: tail });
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
    const rig = makeRig(kit, {
      body, head, eyes, mouth, arms, height: 5.5, phase: 0.4, face: { node: head, at: [0, 0.95, 0.9], r: 1.45 },
      // Comet floats up as if weightless and turns a somersault.
      dance(q, t, u, f) {
        const lift = Math.sin(Math.PI * Math.min(1, u * 1.15));
        q.y = lift * 2.3; q.x = Math.sin(u * Math.PI * 2) * 0.7;
        q.rz += Math.sin(u * Math.PI * 4) * 0.22;
        q.ry = u < 0.7 ? Math.PI * 2 * (0.5 - 0.5 * Math.cos(Math.PI * (u / 0.7))) : 0;
        q.sy *= u < 0.1 ? 1 - Math.sin((u / 0.1) * Math.PI) * 0.18 : 1 + Math.sin(t * 7) * 0.05 * f;
        q.arm[0] = (1.2 + Math.sin(t * 6) * 0.5) * f; q.arm[1] = (1.2 - Math.sin(t * 6) * 0.5) * f;
        q.open = f;
      },
    });
    rig.floppy(ears[0], { lift: 0.012, twist: 0.5, sway: 0.04 });
    rig.floppy(ears[1], { lift: -0.012, twist: 0.5, sway: 0.04 });
    rig.floppy(tail, { lift: 0.008, sway: 0.08, wag: 0.5 });
    return rig;
  }

  // ------------------------------------------------------------------ Rex, the ticklish dinosaur

  function dino(kit) {
    const { THREE } = kit;
    const skin = 0x35cf6a; const deep = 0x1e9e58; const belly = 0xffe9a8; const plate = 0xff8a1f;
    const body = new THREE.Group();
    kit.sculpt('dino-body', [
      { s: 'ellipsoid', c: [0, 3.15, -0.1], r: [2.35, 2.75, 2.05], color: skin },
      { s: 'cone', a: [0, 4.4, 0], b: [0, 5.9, 0.35], r1: 1.75, r2: 1.35, color: skin, k: 0.8 },
      ...both((s) => ({ s: 'cone', a: [s * 1.45, 2.4, 0], b: [s * 1.75, 0.85, 0.55], r1: 1.18, r2: 0.82, color: skin, k: 0.55 })),
      ...both((s) => ({ s: 'ellipsoid', c: [s * 1.8, 0.46, 1.05], r: [0.98, 0.55, 1.32], color: deep, k: 0.3 })),
      { s: 'ellipsoid', op: 'paint', c: [0, 3.35, 1.7], r: [1.62, 2.75, 1.5], color: belly },
      ...[0, 1, 2, 3].map((i) => ({ s: 'ellipsoid', op: 'paint', c: [0, 1.9 + i * 0.95, 1.95], r: [1.7, 0.09, 1.2], color: 0xf2c96a })),
      ...[[-2.0, 3.9, 0.5], [2.1, 3.1, 0.3], [-1.9, 2.4, 0.8], [1.9, 4.4, -0.2]].map((c, i) => ({ s: 'sphere', op: 'paint', c, r: i % 2 ? 0.42 : 0.55, color: deep })),
    ], 84, kit.clay(), { parent: body });
    const tail = pivot(THREE, body, 0.2, 2.35, -1.3);
    kit.sculpt('dino-tail', [
      { s: 'cone', a: [0, 0, 0], b: [2.25, -1.4, -1.8], r1: 1.4, r2: 0.74, color: skin },
      { s: 'cone', a: [2.25, -1.4, -1.8], b: [4.6, -0.75, -0.2], r1: 0.74, r2: 0.22, color: skin, k: 0.4 },
    ], 52, kit.clay(), { parent: tail });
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
    const rig = makeRig(kit, {
      body, head, eyes, mouth, arms, height: 9, armLift: [0.75, 0.75], face: { node: head, at: [0, 1.55, 1.5], r: 2.15 },
      idles: ['look', 'wave', 'stretch', 'wiggle', 'little', 'sneeze', 'dance'],
      // Rex stomps from foot to foot and swings his tail.
      dance(q, t, u, f) {
        const beat = t * 2.6;
        const side = Math.sin(beat * Math.PI);
        const hit = (1 - Math.abs(side)) ** 5;
        q.rz += side * 0.17 * f; q.x = side * 0.7 * f;
        q.y = Math.abs(side) * 0.9 * f;
        q.sy *= 1 - hit * 0.17 * f + Math.abs(side) * 0.06 * f;
        q.arm[0] = (0.8 + side * 0.8) * f; q.arm[1] = (0.8 - side * 0.8) * f;
        q.headRz += -side * 0.2 * f; q.open = (0.6 + 0.4 * Math.abs(side)) * f;
      },
    });
    rig.floppy(tail, { axis: 'y', lift: 0.002, twist: 0.5, stiffness: 40, damping: 4, sway: 0.07, wag: 0.24 });
    return rig;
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
    const stalks = [];
    const eyes = both((s) => {
      const stalk = pivot(THREE, upper, s * 1.25, 5.75, 1.7);
      stalks.push(stalk);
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
    const rig = makeRig(kit, {
      body, eyes, arms, height: 7.5, phase: 1.3, face: { node: upper, at: [0, 4.35, 2.6], r: 2.75 },
      idles: ['wiggle', 'look', 'little', 'stretch', 'wave', 'dance', 'giggle'],
      // Munch bounces on his belly, squashing flat and springing tall.
      dance(q, t, u, f) {
        const p = (t % 0.66) / 0.66;
        const j = jumpCurve(p);
        q.y = j.y * 1.9 * f; q.sy *= 1 + (j.sy - 1) * 1.5 * f;
        q.rz += Math.sin((t / 0.66) * Math.PI) * 0.12 * f;
        q.arm[0] = (0.3 + j.y * 1.4) * f; q.arm[1] = (0.3 + j.y * 1.4) * f;
        q.open = j.y * f;
      },
    });
    rig.floppy(stalks[0], { axis: 'z', lift: 0.004, twist: 0.3, stiffness: 55, damping: 3.5, sway: 0.07 });
    rig.floppy(stalks[1], { axis: 'z', lift: -0.004, twist: 0.3, stiffness: 48, damping: 3.5, sway: 0.06 });
    rig.jaw = 0;
    rig.jawTarget = 0.16;
    rig.chew = 0;
    const base = rig.update;
    rig.update = (t, dt) => {
      base(t, dt);
      let open = rig.jawTarget + Math.sin(t * 2.4) * 0.05;
      if (rig.chew > 0) { rig.chew -= dt; open = Math.max(0, Math.sin(rig.chew * 13)) * 0.34; }
      else open += rig.mouthOpen * 0.22; // laughing and dancing open wide too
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
    const cap = pivot(THREE, head, 0.11, 0.86, 0);
    cap.rotation.z = -0.22;
    kit.mesh(kit.geo('pip-hat', () => new THREE.ConeGeometry(0.52, 1.1, 24)), kit.toy(0xff3fa4, { rough: 0.3, emissive: 0x6a0a3a, glow: 0.6 }), { parent: cap, y: 0.52 });
    kit.ball(0.17, kit.neon(0xffc82e, 2), { parent: cap, y: 1.12, cast: false });
    const ringGeo = kit.geo('pip-band', () => new THREE.TorusGeometry(0.46, 0.06, 8, 28));
    const band = kit.mesh(ringGeo, kit.neon(0x22e4ff, 1.6), { parent: cap, y: 0.06, cast: false });
    band.rotation.x = Math.PI / 2;
    const rig = makeRig(kit, {
      body, head, eyes, arms, height: 4.5, phase: 2.1, face: { node: head, at: [0, 0, 1], r: 0.95 },
      idles: ['wiggle', 'wave', 'look', 'little', 'dance', 'stretch', 'sneeze'],
      // Pip waddles, flaps, then spins round.
      dance(q, t, u, f) {
        const side = Math.sin(t * 11);
        q.rz += side * 0.24 * f * (u < 0.55 ? 1 : 0.3); q.x = Math.sin(t * 5.5) * 0.9 * f;
        q.y = Math.abs(side) * 0.45 * f;
        q.ry = u > 0.55 ? Math.PI * 4 * (0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, (u - 0.55) / 0.35))) : 0;
        q.sy *= 1 + (Math.abs(side) * 0.1 - 0.05) * f;
        q.arm[0] = (1.1 + Math.sin(t * 22) * 0.6) * f; q.arm[1] = (1.1 + Math.sin(t * 22) * 0.6) * f;
      },
    });
    rig.floppy(cap, { lift: 0.016, twist: 0.4, stiffness: 60, damping: 3.5, sway: 0.04 });
    return rig;
  }

  // ------------------------------------------------------------------ Ember, the little dragon

  function dragon(kit) {
    const { THREE } = kit;
    const red = 0xff5a36; const cream = 0xffe4a6; const teal = 0x14c8b4; const gold = 0xffc82e;
    const body = new THREE.Group();
    kit.sculpt('ember-body', [
      { s: 'ellipsoid', c: [0, 1.65, 0], r: [1.25, 1.5, 1.12], color: red },
      { s: 'cone', a: [0, 2.3, 0], b: [0, 3.2, 0.15], r1: 0.82, r2: 0.7, color: red, k: 0.5 },
      ...both((s) => ({ s: 'ellipsoid', c: [s * 0.88, 0.5, 0.62], r: [0.55, 0.46, 0.85], color: red, k: 0.28 })),
      { s: 'ellipsoid', op: 'paint', c: [0, 1.55, 1.0], r: [0.85, 1.35, 0.7], color: cream },
      ...[0, 1, 2].map((i) => ({ s: 'ellipsoid', op: 'paint', c: [0, 1.0 + i * 0.55, 1.08], r: [0.9, 0.05, 0.7], color: 0xf0b860 })),
    ], 64, kit.clay({ rough: 0.4 }), { parent: body });
    const tail = pivot(THREE, body, 0.25, 1.0, -0.7);
    kit.sculpt('ember-tail', [
      { s: 'cone', a: [0, 0, 0], b: [1.65, -0.5, -0.5], r1: 0.72, r2: 0.34, color: red },
      { s: 'cone', a: [1.65, -0.5, -0.5], b: [2.4, 0.35, 0.3], r1: 0.34, r2: 0.12, color: red, k: 0.2 },
    ], 36, kit.clay({ rough: 0.4 }), { parent: tail });
    kit.ball(0.3, kit.neon(0xffc82e, 2.2), { parent: tail, x: 2.47, y: 0.46, z: 0.36, cast: false });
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
    const rig = makeRig(kit, {
      body, head, eyes, mouth, arms, wings, height: 5, phase: 0.9, armLift: [0.9, 0.55], face: { node: head, at: [0, 0.95, 1], r: 1.45 },
      idles: ['look', 'little', 'wave', 'sneeze', 'wiggle', 'dance', 'stretch'],
      // Ember takes off and flies a little loop.
      dance(q, t, u, f) {
        const a = Math.min(1, u * 1.2) * Math.PI * 2;
        q.y = Math.sin(Math.PI * Math.min(1, u * 1.15)) * 2.6 + Math.sin(t * 19) * 0.12 * f;
        q.x = Math.sin(a) * 1.4;
        q.rz += -Math.sin(a) * 0.3; q.rx = -0.12 * f;
        q.sy *= u < 0.1 ? 1 - Math.sin((u / 0.1) * Math.PI) * 0.2 : 1 + Math.sin(t * 19) * 0.035 * f;
        q.arm[0] = 0.9 * f; q.arm[1] = 0.9 * f; q.open = f;
      },
    });
    rig.floppy(tail, { axis: 'y', lift: 0.002, twist: 0.5, stiffness: 45, damping: 4, sway: 0.09, wag: 0.3 });
    return rig;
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

  const api = { makeEye, makeMouth, makeRig, jumpCurve, REACTIONS, puppy, dino, monster, penguin, dragon, avatar, avatarKind, AVATARS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ShotLabKids3DCast = api;
})(typeof window !== 'undefined' ? window : globalThis);
