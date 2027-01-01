/**
 * Rocket Launch in 3D: the ball fuels the pad, the rocket climbs as high as the hit compares with the
 * player's own best, then floats home on a parachute. Comet the astronaut puppy cheers.
 */
(function (root) {
  'use strict';

  const PAD = { x: -0.5, z: -24 };
  const BASE_Y = 1.5;
  const MOON = { x: 10, y: 16.5, z: -36 };
  const MOON_TOP = MOON.y + 3.5; // where the rocket stands after a moon landing

  const heightFor = (pct) => BASE_Y + Math.max(0, (Math.min(96, Math.max(14, pct)) - 14) / 82) * 16.5;

  function create(env) {
    const { kit, fx } = env;
    const { THREE } = kit;
    const TL = root.ShotLabKids3DTimeline;
    const group = new THREE.Group();
    const owned = [];
    const own = (r) => { owned.push(r); return r; };

    // ---- launch pad and gantry
    const pad = new THREE.Group();
    pad.position.set(PAD.x, 0, PAD.z);
    group.add(pad);
    kit.mesh(own(new THREE.CylinderGeometry(4.6, 5.4, 1.2, 8)), kit.toy(0x2d357f, { rough: 0.35, metal: 0.4 }), { parent: pad, y: 0.6, receive: true });
    const lip = kit.mesh(own(new THREE.TorusGeometry(4.65, 0.16, 8, 64)), kit.neon(0x22e4ff, 2), { parent: pad, y: 1.22, cast: false });
    lip.rotation.x = Math.PI / 2;
    const apron = kit.mesh(own(new THREE.CircleGeometry(8, 48)), kit.toy(0x1b2152, { rough: 0.5 }), { parent: pad, y: 0.08, cast: false, receive: true });
    apron.rotation.x = -Math.PI / 2;
    const lights = [];
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      const m = kit.mesh(kit.sphere(0.24, 12), own(new THREE.MeshBasicMaterial()), { parent: pad, x: Math.cos(a) * 6.6, y: 0.25, z: Math.sin(a) * 6.6, cast: false });
      lights.push(m);
    }
    const strut = own(new THREE.BoxGeometry(0.22, 1, 0.22));
    const towerMat = kit.toy(0xff7a1f, { rough: 0.35 });
    const beam = (x1, y1, z1, x2, y2, z2) => {
      const a = new THREE.Vector3(x1, y1, z1);
      const b = new THREE.Vector3(x2, y2, z2);
      const m = kit.mesh(strut, towerMat, { parent: pad });
      m.position.copy(a).add(b).multiplyScalar(0.5);
      m.scale.y = a.distanceTo(b);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
    };
    const TX = -3.7;
    [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].forEach(([dx, dz]) => beam(TX + dx, 1.2, dz, TX + dx * 0.8, 9.6, dz * 0.8));
    for (let y = 1.6; y < 9; y += 1.7) {
      beam(TX - 0.5, y, 0.5, TX + 0.45, y + 1.7, 0.45);
      beam(TX - 0.5, y + 1.7, 0.47, TX + 0.47, y, 0.47);
    }
    beam(TX, 8.4, 0, -1.4, 8.4, 0);
    const beacon = kit.ball(0.34, own(new THREE.MeshBasicMaterial({ color: 0xff3d4f })), { parent: pad, x: TX, y: 10, cast: false });

    // Fuel hatch the ball flies into.
    const hatch = new THREE.Group();
    hatch.position.set(0, 1.5, 5.1);
    pad.add(hatch);
    kit.mesh(own(new THREE.CircleGeometry(1.15, 40)), kit.neon(0x0b2a4a, 1), { parent: hatch, cast: false });
    const hatchRing = kit.mesh(own(new THREE.TorusGeometry(1.25, 0.22, 10, 48)), kit.neon(0xffc82e, 2), { parent: hatch, cast: false });
    const bolt = new THREE.Shape();
    [[0.1, 0.75], [-0.4, -0.05], [-0.02, -0.05], [-0.15, -0.75], [0.4, 0.12], [0.02, 0.12]].forEach(([x, y], i) => (i ? bolt.lineTo(x, y) : bolt.moveTo(x, y)));
    kit.mesh(own(new THREE.ShapeGeometry(bolt)), kit.neon(0xffe26a, 1.8), { parent: hatch, z: 0.05, cast: false });

    // ---- the rocket
    const rocket = new THREE.Group();
    rocket.position.set(PAD.x, BASE_Y, PAD.z);
    rocket.scale.setScalar(1.08);
    group.add(rocket);
    const spin = new THREE.Group();
    rocket.add(spin);
    const lathe = (pts) => own(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 40));
    kit.mesh(lathe([[0.001, 0.55], [0.85, 0.7], [1.35, 1.6], [1.55, 3.2], [1.5, 4.8], [1.3, 5.9]]), kit.toy(0xf2f6ff, { rough: 0.22, metal: 0.15 }), { parent: spin });
    kit.mesh(lathe([[1.3, 5.9], [1.14, 6.6], [0.78, 7.5], [0.4, 8.1], [0.001, 8.4]]), kit.toy(0xff3d4f, { rough: 0.22 }), { parent: spin });
    const band = kit.mesh(own(new THREE.TorusGeometry(1.33, 0.14, 10, 48)), kit.toy(0xffc82e, { rough: 0.2, metal: 0.6 }), { parent: spin, y: 5.9 });
    band.rotation.x = Math.PI / 2;
    const band2 = kit.mesh(own(new THREE.TorusGeometry(1.42, 0.12, 10, 48)), kit.toy(0x2a6bff, { rough: 0.25 }), { parent: spin, y: 1.8 });
    band2.rotation.x = Math.PI / 2;
    kit.mesh(lathe([[0.001, 0], [0.95, 0.02], [0.75, 0.7], [0.001, 0.72]]), kit.toy(0x6a75b8, { rough: 0.25, metal: 0.8 }), { parent: spin });
    const finShape = new THREE.Shape();
    finShape.moveTo(0, 2.6);
    finShape.bezierCurveTo(1.0, 2.3, 1.7, 1.2, 1.75, -0.35);
    finShape.quadraticCurveTo(0.9, 0.35, 0, 0.35);
    finShape.closePath();
    const finGeo = own(new THREE.ExtrudeGeometry(finShape, { depth: 0.22, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 3, curveSegments: 20 }));
    finGeo.translate(0, 0, -0.11);
    const finMat = kit.toy(0xff3d4f, { rough: 0.25 });
    for (let i = 0; i < 3; i += 1) {
      const holder = new THREE.Group();
      holder.rotation.y = (i / 3) * Math.PI * 2 + Math.PI / 6;
      spin.add(holder);
      kit.mesh(finGeo, finMat, { parent: holder, x: 1.22, y: 0.55 });
    }
    const port = new THREE.Group();
    port.position.set(0, 3.9, 1.52);
    spin.add(port);
    kit.mesh(own(new THREE.TorusGeometry(0.68, 0.16, 12, 40)), kit.toy(0xffc82e, { rough: 0.18, metal: 0.7 }), { parent: port });
    const glass = kit.ball(0.64, kit.toy(0x2fd6ff, { rough: 0.04, metal: 0.4, emissive: 0x0b6a8a, glow: 0.9 }), { parent: port, cast: false });
    glass.scale.z = 0.25;
    const glint = kit.ball(0.14, kit.neon(0xffffff, 1.4), { parent: port, x: -0.2, y: 0.22, z: 0.2, cast: false });
    glint.scale.set(1.3, 0.7, 0.3);

    // Flame: two glowing cones and a halo.
    const flame = new THREE.Group();
    rocket.add(flame);
    const flameGeo = own(new THREE.ConeGeometry(0.8, 3.2, 24, 1, true));
    flameGeo.rotateX(Math.PI);
    flameGeo.translate(0, -1.6, 0);
    const outer = kit.mesh(flameGeo, kit.neon(0xff6a14, 2.2, { opacity: 0.85, additive: true }), { parent: flame, cast: false });
    const inner = kit.mesh(flameGeo, kit.neon(0xfff0a0, 2.6, { opacity: 0.9, additive: true }), { parent: flame, cast: false });
    inner.scale.set(0.55, 0.62, 0.55);
    const flameGlow = kit.halo(0xff8a2a, 7, 0.75);
    flameGlow.position.y = -0.8;
    flame.add(flameGlow);
    flame.visible = false;

    // Parachute for the ride home.
    const chute = new THREE.Group();
    chute.position.y = 11.6;
    rocket.add(chute);
    const canopyGeo = own(new THREE.SphereGeometry(2.5, 32, 10, 0, Math.PI * 2, 0, Math.PI * 0.4));
    const colors = [];
    const cp = canopyGeo.attributes.position;
    const c1 = new THREE.Color(0xff3fa4);
    const c2 = new THREE.Color(0xffc82e);
    for (let i = 0; i < cp.count; i += 1) {
      const a = Math.atan2(cp.getZ(i), cp.getX(i));
      const c = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 8 + 0.001) % 2 ? c1 : c2;
      colors.push(c.r, c.g, c.b);
    }
    canopyGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    kit.mesh(canopyGeo, own(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.5 })), { parent: chute, y: -1.2 });
    const cord = [];
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      cord.push(Math.cos(a) * 2.35, -0.35, Math.sin(a) * 2.35, 0, -3.4, 0);
    }
    const cordGeo = own(new THREE.BufferGeometry());
    cordGeo.setAttribute('position', new THREE.Float32BufferAttribute(cord, 3));
    chute.add(new THREE.LineSegments(cordGeo, own(new THREE.LineBasicMaterial({ color: 0xdde6ff }))));
    chute.scale.setScalar(0.001);

    // "Your best" hoop.
    const best = new THREE.Group();
    best.position.set(PAD.x, 0, PAD.z);
    group.add(best);
    // A gold star on a dotted line beside the flight path.
    const dash = own(new THREE.CapsuleGeometry(0.11, 0.42, 3, 8));
    dash.rotateZ(Math.PI / 2);
    [2.1, 3.0, 3.9].forEach((x) => kit.mesh(dash, kit.neon(0xffc82e, 2), { parent: best, x, cast: false }));
    const bestStar = kit.mesh(kit.star(), kit.neon(0xffd84a, 2), { parent: best, x: 5.1, cast: false });
    best.visible = false;

    // Moon goal.
    const moon = new THREE.Group();
    moon.position.set(MOON.x, MOON.y, MOON.z);
    moon.scale.setScalar(1.35);
    group.add(moon);
    kit.ball(2.7, kit.toy(0xfff0b8, { rough: 0.7, emissive: 0xffd76a, glow: 0.42, rim: 0.2 }), { parent: moon, cast: false });
    [[-0.8, 0.7, 0.62], [0.9, -0.5, 0.75], [0.35, 1.25, 0.4], [-0.6, -1.15, 0.45]].forEach(([x, y, r]) => {
      const z = Math.sqrt(Math.max(0, 2.7 * 2.7 - x * x - y * y));
      const crater = kit.ball(r, kit.toy(0xe0bd72, { rough: 0.8, emissive: 0x8a6a20, glow: 0.35 }), { parent: moon, x: x * 0.98, y: y * 0.98, z: z * 0.9, cast: false });
      crater.scale.z = 0.3;
    });
    const moonGlow = kit.halo(0xffd76a, 13, 0.45);
    moon.add(moonGlow);
    const flag = new THREE.Group();
    flag.position.set(-1.9, 1.7, 0.9);
    flag.rotation.z = 0.5;
    moon.add(flag);
    kit.mesh(own(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 8)), kit.toy(0xffffff), { parent: flag, y: 1.3 });
    const cloth = new THREE.Shape();
    cloth.moveTo(0, 0); cloth.lineTo(1.9, 0.55); cloth.lineTo(0, 1.15); cloth.closePath();
    kit.mesh(own(new THREE.ShapeGeometry(cloth)), kit.neon(0xff3fa4, 1.4, { side: THREE.DoubleSide }), { parent: flag, y: 1.5, cast: false });
    flag.scale.setScalar(0.001);

    // ---- Comet
    const comet = root.ShotLabKids3DCast.puppy(kit);
    comet.group.position.set(8, 0, -20);
    comet.group.scale.setScalar(1.25);
    comet.group.rotation.y = -0.3;
    group.add(comet.group);
    const cShadow = kit.blobShadow(6);
    cShadow.position.set(8, 0.07, -20);
    group.add(cShadow);
    const plinth = kit.mesh(own(new THREE.CylinderGeometry(2.4, 2.7, 0.35, 32)), kit.toy(0x3a2d8f, { rough: 0.35 }), { parent: group, x: 8, y: 0.17, z: -20, receive: true });
    plinth.scale.setScalar(1);
    comet.group.position.y = 0.34;

    let y = BASE_Y;
    let thrust = 0;
    let bestY = null;

    // Chunky cartoon smoke: pooled toy puffs that roll out from under the rocket.
    const puffMat = kit.toy(0xe9e4ff, { rough: 0.9, emissive: 0x6a5fb8, glow: 0.45 });
    const puffs = Array.from({ length: 36 }, () => {
      const mesh = kit.mesh(kit.sphere(1, 16), puffMat, { parent: group, cast: false });
      mesh.visible = false;
      return { mesh, v: new THREE.Vector3(), life: 0, max: 1, size: 1 };
    });
    let puffHead = 0;
    let puffIn = 0;
    function puff(x, y0, z, vx, vy, vz, size, life) {
      const q = puffs[puffHead];
      puffHead = (puffHead + 1) % puffs.length;
      q.mesh.position.set(x, y0, z);
      q.v.set(vx, vy, vz);
      q.size = size;
      q.life = life;
      q.max = life;
      q.mesh.visible = true;
      q.mesh.scale.setScalar(0.01);
    }
    const ring = (n, speed, size) => {
      for (let i = 0; i < n; i += 1) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
        puff(PAD.x + Math.cos(a) * 1.8, 1.4, PAD.z + Math.sin(a) * 1.8, Math.cos(a) * speed, 0.6 + Math.random(), Math.sin(a) * speed, size * (0.7 + Math.random() * 0.6), 1.4 + Math.random() * 0.5);
      }
    };

    const scene = {
      group,
      mascot: comet,
      home: { pos: [-3.4, 11.8, 11.5], look: [0.9, 6.2, -23], fov: 48 },
      thumb: { pos: [8, 7.5, -2], look: [1.4, 5, -23], fov: 40 },
      sync(state) {
        puffs.forEach((q) => { q.life = 0; q.mesh.visible = false; });
        bestY = state.bestPct ? heightFor(state.bestPct) : null;
        best.visible = bestY !== null;
        if (bestY !== null) best.position.y = bestY + 2;
        y = BASE_Y;
        thrust = 0;
        rocket.position.set(PAD.x, BASE_Y, PAD.z);
        rocket.rotation.set(0, 0, 0);
        chute.scale.setScalar(0.001);
        flag.scale.setScalar(0.001);
      },
      play(ev, tl, shots) {
        const target = new THREE.Vector3(PAD.x, 1.5, PAD.z + 5.2);
        const T = shots.fire(tl, ev, target, {});
        tl.at(0, () => {
          y = BASE_Y;
          chute.scale.setScalar(0.001);
          rocket.position.set(PAD.x, BASE_Y, PAD.z);
          rocket.rotation.set(0, 0, 0);
          best.visible = ev.before.bestPct !== null;
          if (ev.before.bestPct !== null) best.position.y = heightFor(ev.before.bestPct) + 2;
          comet.react('ready', T);
        });
        const top = heightFor(ev.after.heightPct);
        tl.at(T, ({ flushing }) => {
          const hp = new THREE.Vector3(PAD.x, 1.5, PAD.z + 5.3);
          fx.burst(hp, { count: 70, colors: [0xffc82e, 0x22e4ff], speed: 11, life: 0.8 });
          fx.ring(hp, 0xffc82e, { to: 4, flat: false });
          if (!flushing) env.sfx('fuel');
        });
        // Rumble and shake on the pad, then lift off.
        tl.tween(T, 0.35, (u) => {
          thrust = u;
          rocket.position.x = PAD.x + Math.sin(u * 60) * 0.09 * u;
        });
        tl.at(T + 0.3, ({ flushing }) => {
          rocket.position.x = PAD.x;
          fx.burst(new THREE.Vector3(PAD.x, 1.4, PAD.z), { count: 120, colors: [0xffffff, 0xffb060, 0x9fb0ff], speed: 13, size: 1.5, life: 1.2, gravity: -1, power: 0.7, flat: 0.85 });
          if (!flushing) { env.sfx('rumble'); ring(env.reducedMotion ? 8 : 16, 9, 1.25); }
          // Look just above the rocket's middle, so it rides under the big word.
          env.director.hero({ pos: [4, 9.5, 1], look: [PAD.x, 8, PAD.z], fov: 52, track: () => ({ x: rocket.position.x + 0.5, y: Math.max(5, rocket.position.y + 3.6), z: PAD.z }) }, 3.4);
          comet.react('cheer', 1.6);
        });
        // His own party piece once the camera is back down with him.
        tl.at(T + 3.9, () => { if (ev.tier !== 'nice') comet.react('dance', 3); });
        const climb = ev.moon ? 1.5 : 1.15;
        tl.tween(T + 0.35, climb, (u) => {
          if (ev.moon) {
            rocket.position.x = PAD.x + (MOON.x - PAD.x) * u * u;
            rocket.position.z = PAD.z + (MOON.z - PAD.z) * u * u;
            y = BASE_Y + (MOON_TOP - BASE_Y) * u + Math.sin(Math.PI * u) * 4;
            rocket.rotation.z = -Math.sin(Math.PI * u) * 0.45;
          } else y = BASE_Y + (top - BASE_Y) * u;
          rocket.position.y = y;
          spin.rotation.y = u * Math.PI * 2;
        }, TL.Ease.inOut);
        tl.at(T + 0.35 + climb * 0.82, ({ flushing }) => {
          const at = ev.moon ? new THREE.Vector3(MOON.x, MOON.y + 1, MOON.z + 2) : new THREE.Vector3(PAD.x, top + 4.5, PAD.z + 1);
          env.celebrate(ev, at, { flushing });
          const beat = ev.after.bestPct !== null && (ev.before.bestPct === null || ev.after.bestPct > ev.before.bestPct);
          if (beat) {
            best.visible = true;
            best.position.y = heightFor(ev.after.bestPct) + 2;
            fx.burst(at, { count: 90, colors: [0xffc82e, 0xffffff], speed: 12, life: 1.1 });
          }
          if (ev.tier !== 'nice') fx.burst(at, { count: 60, colors: [0xff3fa4, 0x22e4ff], speed: 9, life: 1.2, delay: 0.35 });
        });
        if (ev.moon) tl.tween(T + 0.35 + climb, 0.5, (u) => flag.scale.setScalar(Math.max(0.001, u)), TL.Ease.outBack);
        // Home again under the parachute.
        const land = T + 0.35 + climb + (ev.moon ? 1.6 : 0.9);
        const highest = { x: PAD.x, z: PAD.z };
        tl.tween(land, 0.3, (u) => {
          thrust = 1 - u;
          chute.scale.setScalar(Math.max(0.001, u));
        }, TL.Ease.outBack);
        tl.tween(land, 2.2, (u) => {
          const from = ev.moon ? MOON_TOP : top;
          rocket.position.y = from + (BASE_Y - from) * u;
          if (ev.moon) {
            rocket.position.x = MOON.x + (highest.x - MOON.x) * u;
            rocket.position.z = MOON.z + (highest.z - MOON.z) * u;
          }
          rocket.rotation.z = Math.sin(u * 9) * 0.07 * (1 - u);
        }, TL.Ease.inOut);
        tl.tween(land + 2.2, 0.35, (u) => {
          chute.scale.setScalar(Math.max(0.001, 1 - u));
          flag.scale.setScalar(Math.max(0.001, 1 - u));
        });
      },
      update(t, dt, ball) {
        flame.visible = thrust > 0.02;
        if (flame.visible) {
          const flicker = 1 + Math.sin(t * 47) * 0.1 + Math.sin(t * 31) * 0.08;
          flame.scale.set(thrust, thrust * flicker * 1.15, thrust);
          const p = rocket.position;
          puffIn -= dt;
          if (puffIn <= 0 && thrust > 0.5) {
            puffIn = env.reducedMotion ? 0.2 : 0.07;
            if (p.y < BASE_Y + 5) {
              const a = Math.random() * Math.PI * 2;
              puff(PAD.x + Math.cos(a), 1.3, PAD.z + Math.sin(a), Math.cos(a) * 7, 1, Math.sin(a) * 7, 1.1, 1.2);
            } else puff(p.x + (Math.random() - 0.5), p.y - 1.8, p.z - 0.4, (Math.random() - 0.5) * 1.5, -2, 0, 0.6, 0.9);
          }
          for (let i = 0; i < 2; i += 1) {
            fx.spark(p.x + (Math.random() - 0.5), p.y - 0.4, p.z + (Math.random() - 0.5), (Math.random() - 0.5) * 3, -7 - Math.random() * 4, (Math.random() - 0.5) * 3,
              Math.random() < 0.5 ? 0xffb02a : 0xff5a2a, 1.1, 0.8, -2, 1.6);
          }
        }
        puffs.forEach((q) => {
          if (q.life <= 0) return;
          q.life -= dt;
          q.v.multiplyScalar(Math.exp(-2.2 * dt));
          q.mesh.position.addScaledVector(q.v, dt);
          const u = 1 - Math.max(0, q.life) / q.max;
          q.mesh.scale.setScalar(Math.max(0.001, q.size * Math.min(1, u * 5) * (1 - u * u)));
          q.mesh.visible = q.life > 0;
        });
        lights.forEach((m, i) => {
          const on = (Math.floor(t * 3) + i) % 3 === 0;
          m.material.color.set(on ? 0xffc82e : 0x3a4a9a).multiplyScalar(on ? 2.4 : 1);
        });
        beacon.material.color.set(0xff3d4f).multiplyScalar(1.2 + Math.max(0, Math.sin(t * 2.4)) * 2);
        hatchRing.scale.setScalar(1 + Math.sin(t * 3) * 0.04);
        bestStar.rotation.y = Math.sin(t * 1.6) * 0.5; // never edge-on
        moon.rotation.z = Math.sin(t * 0.3) * 0.05;
        comet.watch(ball || (rocket.position.y > 3.5 ? rocket.position : null));
        comet.update(t, dt);
      },
      idleSparkle: () => new THREE.Vector3(MOON.x + (Math.random() - 0.5) * 7, MOON.y + (Math.random() - 0.5) * 7, MOON.z + 1),
      dispose() {
        root.ShotLabKids3DKit.disposeOwned(group, owned);
      },
    };
    return scene;
  }

  const scenes = root.ShotLabKids3DScenes || (root.ShotLabKids3DScenes = {});
  scenes.rocket = create;
})(typeof window !== 'undefined' ? window : globalThis);
