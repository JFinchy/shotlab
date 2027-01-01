/**
 * Giant T-Rex in 3D: Rex is ticklish. Every ball that bonks his belly makes him giggle and pops a heart;
 * when the hearts are gone he flops over in a heap of stars, then puts on a party hat.
 */
(function (root) {
  'use strict';

  const AT = { x: 0, z: -22 };

  function create(env) {
    const { kit, fx } = env;
    const { THREE } = kit;
    const TL = root.ShotLabKids3DTimeline;
    const group = new THREE.Group();
    const owned = [];
    const own = (r) => { owned.push(r); return r; };

    // ---- a jungle island with a glowing volcano
    const island = new THREE.Group();
    island.position.set(AT.x, 0, AT.z);
    group.add(island);
    kit.mesh(own(new THREE.CylinderGeometry(7.6, 8.4, 0.8, 48)), kit.toy(0x6b3f9a, { rough: 0.55 }), { parent: island, y: 0.4, receive: true });
    const top = kit.mesh(own(new THREE.CircleGeometry(7.35, 48)), kit.toy(0x1f8a6a, { rough: 0.7, rim: 0 }), { parent: island, y: 0.82, cast: false, receive: true });
    top.rotation.x = -Math.PI / 2;
    const rim = kit.mesh(own(new THREE.TorusGeometry(7.5, 0.17, 8, 96)), kit.neon(0x8dff4a, 1.8), { parent: island, y: 0.85, cast: false });
    rim.rotation.x = Math.PI / 2;

    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    leafShape.quadraticCurveTo(0.9, 1.4, 0.25, 3.4);
    leafShape.quadraticCurveTo(-0.6, 1.6, 0, 0);
    const leafGeo = own(new THREE.ExtrudeGeometry(leafShape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 3, curveSegments: 16 }));
    const leafMats = [kit.toy(0x22c58a, { rough: 0.45 }), kit.toy(0x8dd83a, { rough: 0.45 }), kit.toy(0x14a0a0, { rough: 0.45 })];
    const bushes = [];
    const bush = (x, z, s, seed) => {
      const b = new THREE.Group();
      b.position.set(x, 0.8, z);
      b.scale.setScalar(s);
      for (let i = 0; i < 9; i += 1) {
        const leaf = kit.mesh(leafGeo, leafMats[(i + seed) % 3], { parent: b });
        leaf.rotation.order = 'YXZ';
        leaf.rotation.y = (i / 9) * Math.PI * 2 + seed;
        leaf.rotation.x = 0.35 + ((i * 7 + seed) % 5) * 0.14;
      }
      island.add(b);
      bushes.push(b);
    };
    bush(-5.6, -2.2, 1.35, 1); bush(5.9, -1.6, 1.1, 2); bush(-6.2, 2.4, 0.65, 3); bush(6.1, 2.9, 0.75, 4); bush(3.4, -5.2, 1.4, 5);

    const rockGeo = own(new THREE.DodecahedronGeometry(1, 1));
    [[-4.7, 4.4, 0.75], [-3.8, 5.0, 0.45], [4.9, 4.4, 0.6]].forEach(([x, z, s]) => {
      const r = kit.mesh(rockGeo, kit.toy(0x8a74c8, { rough: 0.6, flat: true }), { parent: island, x, y: 1.0, z });
      r.scale.set(s * 1.3, s * 0.9, s);
    });
    // Three big speckled eggs.
    const eggs = [[-5.1, 3.0, 0x22e4ff], [-4.2, 3.8, 0xff7ac6], [5.0, 3.1, 0xffc82e]].map(([x, z, c]) => {
      const egg = kit.ball(0.7, kit.toy(c, { rough: 0.25, emissive: c, glow: 0.12 }), { parent: island, x, y: 1.65, z });
      egg.scale.set(1, 1.35, 1);
      return egg;
    });

    const volcano = new THREE.Group();
    volcano.position.set(-15, 0, -42);
    group.add(volcano);
    const cone = own(new THREE.LatheGeometry([[11, 0], [8, 3.5], [5.4, 8], [3.6, 12.5], [3, 13.2], [2.2, 12.4]].map(([r, y]) => new THREE.Vector2(r, y)), 36));
    kit.mesh(cone, kit.toy(0x4a2a7a, { rough: 0.6, flat: true }), { parent: volcano });
    const lava = kit.mesh(own(new THREE.CircleGeometry(2.5, 32)), kit.neon(0xff5a14, 2.6), { parent: volcano, y: 12.6, cast: false });
    lava.rotation.x = -Math.PI / 2;
    const lavaRim = kit.mesh(own(new THREE.TorusGeometry(3.05, 0.3, 8, 40)), kit.neon(0xff8a1f, 2), { parent: volcano, y: 13.15, cast: false });
    lavaRim.rotation.x = Math.PI / 2;
    const drips = [[0.6, 4.2], [1.5, 2.6], [2.3, 5.4]];
    drips.forEach(([a, len]) => {
      const pts = [];
      for (let i = 0; i <= 8; i += 1) {
        const u = i / 8;
        const y = 13.1 - u * len;
        const r = 3.05 + u * len * 0.36;
        pts.push(new THREE.Vector3(Math.cos(a + Math.sin(u * 5) * 0.09) * r, y, Math.sin(a + Math.sin(u * 5) * 0.09) * r));
      }
      kit.mesh(own(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.34, 8)), kit.neon(0xff6a1a, 1.9), { parent: volcano, cast: false });
    });
    const lavaGlow = kit.halo(0xff6a1a, 18, 0.6);
    lavaGlow.position.y = 14;
    volcano.add(lavaGlow);

    // ---- Rex
    const rex = root.ShotLabKids3DCast.dino(kit);
    rex.group.position.set(AT.x, 0.8, AT.z);
    rex.group.scale.setScalar(1.18);
    group.add(rex.group);
    const shadow = kit.blobShadow(9, 0.6);
    shadow.position.set(AT.x, 0.86, AT.z + 0.3);
    group.add(shadow);

    const hat = new THREE.Group();
    const hatCone = kit.mesh(own(new THREE.ConeGeometry(1.0, 2.1, 28)), kit.toy(0xff3fa4, { rough: 0.3, emissive: 0x6a0a3a, glow: 0.5 }), { parent: hat, y: 1.05 });
    void hatCone;
    [0.35, 1.0].forEach((h) => {
      const band = kit.mesh(own(new THREE.TorusGeometry(1.0 * (1 - h / 2.1) + 0.02, 0.1, 8, 32)), kit.neon(0x22e4ff, 1.6), { parent: hat, y: h, cast: false });
      band.rotation.x = Math.PI / 2;
    });
    kit.ball(0.33, kit.neon(0xffc82e, 2), { parent: hat, y: 2.2, cast: false });
    rex.head.add(hat);
    hat.position.set(0.2, 2.95, -0.1);
    hat.rotation.z = -0.12;
    hat.scale.setScalar(0.001);

    // ---- hearts over his head
    const heartOn = kit.toy(0xff2f62, { rough: 0.16, emissive: 0xb00a3a, glow: 0.75 });
    const heartOff = kit.toy(0x6a5fb0, { rough: 0.3, opacity: 0.22 });
    const hearts = Array.from({ length: 6 }, (_, i) => {
      const a = (i - 2.5) * 0.27;
      const h = new THREE.Group();
      h.position.set(AT.x + Math.sin(a) * 11.4, 4.2 + Math.cos(a) * 8.6, AT.z + 1);
      const m = kit.mesh(kit.heart(), heartOn, { parent: h, cast: false });
      m.scale.setScalar(0.74);
      group.add(h);
      return { group: h, mesh: m, on: true, pop: 0 };
    });
    const setHearts = (hp) => hearts.forEach((h, i) => {
      h.on = i < hp;
      h.mesh.material = h.on ? heartOn : heartOff;
    });

    // Orbiting stars while he is dizzy.
    const dizzy = new THREE.Group();
    dizzy.position.set(AT.x, 12.6, AT.z);
    group.add(dizzy);
    const dizzyStars = [0, 1, 2, 3, 4].map(() => kit.mesh(kit.star(), kit.neon(0xffd84a, 2), { parent: dizzy, cast: false }));
    dizzy.visible = false;
    let flop = 0;

    const scene = {
      group,
      mascot: rex,
      home: { pos: [4, 10.6, 10.5], look: [-0.5, 5.8, -21], fov: 45 },
      thumb: { pos: [5, 8, -6], look: [0, 6.2, -22], fov: 42 },
      sync(state) {
        setHearts(state.hp <= 0 ? 0 : state.hp);
        dizzy.visible = false;
        flop = 0;
        // The party hat stays on until the next fight starts.
        if (state.hp > 0) hat.scale.setScalar(0.001);
        rex.motion.position.set(0, 0, 0);
        rex.group.rotation.set(0, 0, 0);
      },
      play(ev, tl, shots) {
        const belly = new THREE.Vector3(AT.x + ev.flight.lateral * 1.3, ev.flight.rolling ? 2.1 : 4.6, AT.z + 3.1);
        const T = shots.fire(tl, ev, belly, { bounce: true });
        tl.at(0, () => {
          setHearts(ev.hpBefore);
          dizzy.visible = false;
          flop = 0;
          rex.group.rotation.set(0, 0, 0);
          hat.scale.setScalar(0.001);
          rex.react('ready', T);
        });
        tl.at(T, ({ flushing }) => {
          fx.burst(belly, { count: 60, colors: [0xffffff, 0xffc82e, 0x22e4ff], speed: 11, life: 0.8 });
          fx.ring(belly, 0xffc82e, { to: 5, flat: false });
          rex.react(ev.defeated ? 'dizzy' : ev.tier === 'nice' ? 'giggle' : 'dance', ev.defeated ? 2.6 : ev.tier === 'nice' ? 1.5 : 2.3);
          if (!flushing) env.sfx(ev.tier === 'nice' ? 'boing' : 'giggle');
          env.director.hero({ pos: [4.5, 9.4, 1.5], look: [0, 8.4, -22], fov: 49 }, ev.defeated ? 4.8 : 2.8);
        });
        // Hearts pop one after another.
        const lost = Math.max(0, ev.hpBefore - ev.hpAfter);
        for (let i = 0; i < lost; i += 1) {
          const index = ev.hpBefore - 1 - i;
          tl.at(T + 0.22 + i * 0.28, ({ flushing }) => {
            const h = hearts[index];
            if (!h) return;
            setHearts(index);
            h.pop = 1;
            fx.burst(h.group.position, { count: 45, colors: [0xff3f6a, 0xffa0c0, 0xffffff], speed: 7, life: 0.8 });
            if (!flushing) env.sfx('pop');
          });
        }
        tl.at(T + 0.3, ({ flushing }) => env.celebrate(ev, new THREE.Vector3(AT.x, 9, AT.z + 3), { flushing }));
        if (ev.defeated) {
          tl.at(T + 0.7, ({ flushing }) => { dizzy.visible = true; if (!flushing) env.sfx('roar'); });
          tl.tween(T + 0.6, 0.8, (u) => { flop = u; }, TL.Ease.outBounce);
          tl.tween(T + 2.4, 0.6, (u) => { flop = 1 - u; }, TL.Ease.outBack);
          tl.at(T + 2.9, ({ flushing }) => {
            dizzy.visible = false;
            rex.react('dance', 2.6);
            fx.confettiBurst(new THREE.Vector3(AT.x, 13, AT.z + 2), { count: 160 });
            if (!flushing) env.sfx('cheer');
          });
          tl.tween(T + 2.6, 0.5, (u) => hat.scale.setScalar(Math.max(0.001, u)), TL.Ease.outBack);
        }
      },
      update(t, dt, ball) {
        rex.watch(ball);
        rex.update(t, dt);
        // Plops down and rolls to one side with a laugh, face still toward the player.
        rex.group.rotation.x = -flop * 0.07;
        rex.group.rotation.z = flop * 0.2;
        rex.group.position.y = 0.8 - flop * 0.3;
        hearts.forEach((h, i) => {
          h.pop = Math.max(0, h.pop - dt * 2.4);
          h.group.rotation.y = Math.sin(t * 1.4 + i * 0.7) * 0.35;
          const beat = h.on ? 1 + Math.max(0, Math.sin(t * 2.6 - i * 0.5)) ** 8 * 0.14 : 0.86;
          h.group.scale.setScalar(beat + Math.sin(Math.PI * h.pop) * 0.9);
        });
        if (dizzy.visible) {
          dizzyStars.forEach((s, i) => {
            const a = t * 3.4 + (i / dizzyStars.length) * Math.PI * 2;
            s.position.set(Math.cos(a) * 2.9, Math.sin(a * 2) * 0.35, Math.sin(a) * 1.6);
            s.rotation.set(0, Math.sin(t * 5 + i) * 0.4, t * 3 + i);
            s.scale.setScalar(0.9);
          });
        }
        bushes.forEach((b, i) => { b.rotation.z = Math.sin(t * 1.1 + i) * 0.03; });
        eggs.forEach((e, i) => { e.rotation.z = Math.max(0, Math.sin(t * 0.8 + i * 2.4)) ** 20 * Math.sin(t * 18) * 0.2; });
        if (Math.random() < dt * 9) {
          fx.spark(-15 + (Math.random() - 0.5) * 3, 13.4, -42 + (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 4, 6 + Math.random() * 6, (Math.random() - 0.5) * 4,
            Math.random() < 0.6 ? 0xff8a1f : 0xffd84a, 1.1, 1.8, 4, 2);
        }
      },
      idleSparkle: () => new THREE.Vector3((Math.random() - 0.5) * 18, 6 + Math.random() * 7, AT.z - 2),
      dispose() { hat.removeFromParent(); root.ShotLabKids3DKit.disposeOwned(hat, []); root.ShotLabKids3DKit.disposeOwned(group, owned); },
    };
    return scene;
  }

  const scenes = root.ShotLabKids3DScenes || (root.ShotLabKids3DScenes = {});
  scenes.trex = create;
})(typeof window !== 'undefined' ? window : globalThis);
