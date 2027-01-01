/**
 * Hungry Monster in 3D: Munch opens wide while the ball is in the air, leans over to catch it, chomps and
 * chews. A cookie lights up for every snack; six snacks and he burps rainbow bubbles.
 */
(function (root) {
  'use strict';

  const AT = { x: 0, z: -20 };

  function create(env) {
    const { kit, fx } = env;
    const { THREE } = kit;
    const TL = root.ShotLabKids3DTimeline;
    const group = new THREE.Group();
    const owned = [];
    const own = (r) => { owned.push(r); return r; };

    // ---- a candy table for Munch to sit on
    kit.mesh(own(new THREE.CylinderGeometry(6.8, 7.6, 0.9, 56)), kit.toy(0xff4fa8, { rough: 0.3 }), { parent: group, x: AT.x, y: 0.45, z: AT.z, receive: true });
    const plate = kit.mesh(own(new THREE.CircleGeometry(6.4, 56)), kit.toy(0x2a1f6b, { rough: 0.35 }), { parent: group, x: AT.x, y: 0.92, z: AT.z, cast: false, receive: true });
    plate.rotation.x = -Math.PI / 2;
    const rim = kit.mesh(own(new THREE.TorusGeometry(6.65, 0.2, 10, 96)), kit.neon(0x22e4ff, 1.9), { parent: group, x: AT.x, y: 0.95, z: AT.z, cast: false });
    rim.rotation.x = Math.PI / 2;

    // Giant lollipops, doughnuts and gumdrops.
    const swirlTex = kit.canvasTexture('swirl', 256, 256, (g) => {
      g.fillStyle = '#fff4fb'; g.fillRect(0, 0, 256, 256);
      g.lineWidth = 24; g.lineCap = 'round';
      ['#ff3fa4', '#22c8ff'].forEach((c, k) => {
        g.strokeStyle = c;
        g.beginPath();
        for (let t = 0; t < 22; t += 0.1) {
          const r = t * 6;
          const a = t + k * Math.PI;
          const x = 128 + Math.cos(a) * r;
          const y = 128 + Math.sin(a) * r;
          if (t) g.lineTo(x, y); else g.moveTo(x, y);
        }
        g.stroke();
      });
    });
    const lollies = [];
    const lolly = (x, z, h, r) => {
      const l = new THREE.Group();
      l.position.set(x, 0, z);
      kit.mesh(own(new THREE.CylinderGeometry(0.22, 0.26, h, 12)), kit.toy(0xffffff, { rough: 0.25 }), { parent: l, y: h / 2 });
      const disc = kit.mesh(own(new THREE.CylinderGeometry(r, r, 0.6, 40)), own(new THREE.MeshStandardMaterial({ map: swirlTex, roughness: 0.18, emissive: 0xffffff, emissiveMap: swirlTex, emissiveIntensity: 0.22 })), { parent: l, y: h + r * 0.8 });
      disc.rotation.x = Math.PI / 2;
      kit.mesh(own(new THREE.TorusGeometry(r, 0.3, 12, 48)), kit.toy(0xff3fa4, { rough: 0.15 }), { parent: l, y: h + r * 0.8 });
      group.add(l);
      lollies.push(l);
    };
    lolly(-11.5, -26, 6, 2.5);
    lolly(-9, -19, 3.2, 1.4);
    lolly(13, -28, 7, 2.2);
    const donutGeo = own(new THREE.TorusGeometry(1.5, 0.75, 20, 40));
    [[9.6, -17.5, 0xff7ac6, 0.2], [-10.4, -14.5, 0x8dff4a, -0.3]].forEach(([x, z, c, ry]) => {
      const d = new THREE.Group();
      d.position.set(x, 0.75, z);
      d.rotation.y = ry;
      const dough = kit.mesh(donutGeo, kit.toy(0xe09a4a, { rough: 0.55 }), { parent: d });
      dough.rotation.x = Math.PI / 2;
      const icing = kit.mesh(donutGeo, kit.toy(c, { rough: 0.16 }), { parent: d, y: 0.24 });
      icing.rotation.x = Math.PI / 2;
      icing.scale.set(1.02, 1.02, 0.75);
      for (let i = 0; i < 18; i += 1) {
        const a = i * 2.4;
        const rr = 1.15 + (i % 3) * 0.35;
        const s = kit.mesh(kit.geo('sprinkle', () => new THREE.CapsuleGeometry(0.07, 0.24, 3, 8)), kit.toy([0xffffff, 0xffc82e, 0x22e4ff][i % 3], { rough: 0.2 }), { parent: d, x: Math.cos(a) * rr, y: 0.86, z: Math.sin(a) * rr });
        s.rotation.set(Math.PI / 2, 0, i);
      }
      group.add(d);
    });
    const dome = own(new THREE.SphereGeometry(0.9, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2));
    [[-6.6, -13.6, 0x22e4ff, 1], [6.8, -13.4, 0xffc82e, 0.8], [8.1, -14.4, 0x8b5cf6, 0.55]].forEach(([x, z, c, s]) => {
      const g = kit.mesh(dome, kit.toy(c, { rough: 0.12, emissive: c, glow: 0.2 }), { parent: group, x, y: 0.05, z });
      g.scale.set(s, s * 1.35, s);
    });

    // ---- Munch
    const munch = root.ShotLabKids3DCast.monster(kit);
    munch.group.position.set(AT.x, 0.9, AT.z);
    munch.group.scale.setScalar(1.08);
    group.add(munch.group);
    const shadow = kit.blobShadow(10, 0.6);
    shadow.position.set(AT.x, 0.96, AT.z);
    group.add(shadow);

    // ---- the snack counter: six plates in an arc
    const cookieTex = kit.canvasTexture('cookie', 128, 128, (g) => {
      g.fillStyle = '#e9a74e'; g.fillRect(0, 0, 128, 128);
      [[38, 36, 13], [84, 30, 10], [66, 66, 14], [30, 84, 11], [92, 84, 12], [58, 102, 8], [104, 54, 8]].forEach(([x, y, r]) => {
        g.fillStyle = '#6a3414';
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      });
    });
    const cookieMat = own(new THREE.MeshStandardMaterial({ map: cookieTex, roughness: 0.5, emissive: 0xffffff, emissiveMap: cookieTex, emissiveIntensity: 0.38 }));
    const cookieGeo = own(new THREE.CylinderGeometry(0.9, 0.9, 0.34, 32));
    const emptyGeo = own(new THREE.TorusGeometry(0.8, 0.09, 8, 40));
    const emptyDiscGeo = own(new THREE.CircleGeometry(0.76, 32));
    const ghostMat = own(new THREE.MeshBasicMaterial({ color: 0x3a2f8f, transparent: true, opacity: 0.6, depthWrite: false }));
    const slots = Array.from({ length: 6 }, (_, i) => {
      const a = (i - 2.5) * 0.28;
      const s = new THREE.Group();
      s.position.set(AT.x + Math.sin(a) * 10.6, 4.4 + Math.cos(a) * 6.4, AT.z + 0.5);
      const cookie = kit.mesh(cookieGeo, cookieMat, { parent: s, cast: false });
      cookie.rotation.x = Math.PI / 2;
      const empty = kit.mesh(emptyGeo, kit.neon(0xa99cff, 1.3, { opacity: 0.85 }), { parent: s, cast: false });
      const ghost = kit.mesh(emptyDiscGeo, ghostMat, { parent: empty, cast: false });
      ghost.position.z = -0.05;
      group.add(s);
      return { group: s, cookie, empty, pop: 0 };
    });
    const setSnacks = (n) => slots.forEach((s, i) => { s.cookie.visible = i < n; s.empty.visible = i >= n; });

    // ---- rainbow burp bubbles
    const bubbleColors = [0xff3f6a, 0xff9a1f, 0xffe04a, 0x8dff4a, 0x22e4ff, 0x9d6bff];
    const bubbleGeo = own(new THREE.SphereGeometry(1, 24, 16));
    const bubbles = Array.from({ length: 22 }, (_, i) => {
      const m = kit.mesh(bubbleGeo, own(new THREE.MeshStandardMaterial({ color: bubbleColors[i % 6], emissive: bubbleColors[i % 6], emissiveIntensity: 0.35, transparent: true, opacity: 0.5, roughness: 0.02, metalness: 0.5, depthWrite: false })), { parent: group, cast: false });
      m.visible = false;
      return { mesh: m, life: 0, v: new THREE.Vector3(), phase: i };
    });
    function burp() {
      bubbles.forEach((b, i) => {
        b.life = 2.2 + Math.random();
        b.delay = i * 0.045;
        // Out of the corners of his mouth and away to both sides, so they never pile up in front of his face.
        const side = i % 2 ? 1 : -1;
        b.mesh.position.set(AT.x + side * (2.6 + Math.random()), 3.6, AT.z + 3);
        b.v.set(side * (6 + Math.random() * 13), -1 + Math.random() * 9, Math.random() * 4);
        b.size = 0.3 + Math.random() * 0.6;
        b.mesh.scale.setScalar(0.001);
      });
    }

    let lean = 0;
    let leanTo = 0;

    const scene = {
      group,
      mascot: munch,
      home: { pos: [-4.6, 13.4, 9.5], look: [0.5, 4.4, -20], fov: 45 },
      thumb: { pos: [4.5, 8, -5], look: [0, 5.4, -20], fov: 42 },
      sync(state) {
        setSnacks(state.snacks >= state.goal ? state.goal : state.snacks);
        munch.jawTarget = 0.16;
        munch.chew = 0;
        leanTo = 0;
      },
      play(ev, tl, shots) {
        const catchX = ev.flight.lateral * 2.2;
        const mouth = new THREE.Vector3(AT.x + catchX, 4.35, AT.z + 2.6);
        const T = shots.fire(tl, ev, mouth);
        tl.at(0, () => {
          setSnacks(ev.snacksBefore);
          leanTo = catchX;
          munch.jawTarget = 0.62;
          munch.chew = 0;
        });
        tl.at(T, ({ flushing }) => {
          munch.jawTarget = 0;
          fx.burst(new THREE.Vector3(mouth.x, mouth.y, AT.z + 4), { count: 70, colors: [0xffc82e, 0xff9a4a, 0xffffff], speed: 10, life: 0.8, gravity: 12 });
          if (!flushing) env.sfx('chomp');
          env.director.hero({ pos: [-3, 9.6, 3], look: [0, 7.3, -20], fov: 47 }, ev.full ? 4.4 : 2.8);
        });
        tl.at(T + 0.18, () => { munch.chew = 0.95; munch.jawTarget = 0.16; });
        tl.at(T + 0.25, ({ flushing }) => env.celebrate(ev, new THREE.Vector3(mouth.x, 7, AT.z + 4), { flushing }));
        const gained = Math.max(0, ev.snacksAfter - ev.snacksBefore);
        for (let i = 0; i < gained; i += 1) {
          const index = ev.snacksBefore + i;
          tl.at(T + 0.35 + i * 0.28, ({ flushing }) => {
            const s = slots[index];
            if (!s) return;
            setSnacks(index + 1);
            s.pop = 1;
            fx.burst(s.group.position, { count: 35, colors: [0xffc82e, 0xffffff], speed: 6, life: 0.7 });
            if (!flushing) env.sfx('pop');
          });
        }
        tl.at(T + 1.15, () => { leanTo = 0; if (!ev.full) munch.react(ev.tier === 'nice' ? 'giggle' : 'cheer', 1.4); });
        if (ev.full) {
          tl.at(T + 1.2, ({ flushing }) => {
            munch.chew = 0;
            munch.jawTarget = 0.6;
            burp();
            if (!flushing) env.sfx('burp');
          });
          tl.at(T + 1.9, () => {
            munch.jawTarget = 0.16;
            munch.react('dance', 2.4);
            fx.confettiBurst(new THREE.Vector3(AT.x, 12, AT.z + 2), { count: 180 });
          });
        }
      },
      update(t, dt, ball) {
        lean += (leanTo - lean) * Math.min(1, dt * 5);
        munch.group.position.x = AT.x + lean;
        shadow.position.x = AT.x + lean;
        munch.group.rotation.z = -lean * 0.04;
        munch.watch(ball);
        munch.update(t, dt);
        slots.forEach((s, i) => {
          s.pop = Math.max(0, s.pop - dt * 2.2);
          s.group.rotation.y = s.cookie.visible ? Math.sin(t * 1.5 + i) * 0.5 : 0;
          s.group.scale.setScalar(1 + Math.sin(Math.PI * s.pop) * 0.9);
        });
        lollies.forEach((l, i) => { l.rotation.z = Math.sin(t * 0.9 + i * 2) * 0.04; });
        bubbles.forEach((b) => {
          if (b.life <= 0) return;
          if (b.delay > 0) { b.delay -= dt; return; }
          b.life -= dt;
          b.v.multiplyScalar(Math.exp(-1.2 * dt));
          b.v.y += dt * 2;
          b.mesh.position.addScaledVector(b.v, dt);
          b.mesh.position.x += Math.sin(t * 4 + b.phase) * dt * 0.7;
          b.mesh.visible = b.life > 0;
          b.mesh.scale.setScalar(b.size * Math.min(1, (3.2 - b.life) * 2, b.life * 3));
        });
      },
      idleSparkle: () => new THREE.Vector3((Math.random() - 0.5) * 18, 5 + Math.random() * 7, AT.z - 1),
      dispose() { root.ShotLabKids3DKit.disposeOwned(group, owned); },
    };
    return scene;
  }

  const scenes = root.ShotLabKids3DScenes || (root.ShotLabKids3DScenes = {});
  scenes.monster = create;
})(typeof window !== 'undefined' ? window : globalThis);
