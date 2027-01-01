/**
 * Fireworks Show in 3D: the ball drops into the launcher, a rocket whistles up and bursts over the city.
 * Colour follows direction, size follows the hit. A grown-up lights the fuse; the next kid hit sets off
 * the big show. Ember the little dragon looks after the matches.
 */
(function (root) {
  'use strict';

  const CRATE = { x: 0, z: -22 };
  const PALETTES = {
    blue: [0x1f6bff, 0x00d8ff, 0x9d6bff],
    gold: [0xff9a0a, 0xff3d1f, 0xffe04a],
    pink: [0xff1f8f, 0x9d3bff, 0xff7ac6],
  };
  const SKY_X = { blue: -12, gold: 0, pink: 12 };

  function mulberry(seed) {
    let t = (seed >>> 0) || 1;
    return () => {
      t = (t + 0x6D2B79F5) >>> 0;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  function create(env) {
    const { kit, fx } = env;
    const { THREE } = kit;
    const TL = root.ShotLabKids3DTimeline;
    const group = new THREE.Group();
    const owned = [];
    const own = (r) => { owned.push(r); return r; };

    // ---- launcher crate with three tubes
    const crate = new THREE.Group();
    crate.position.set(CRATE.x, 0, CRATE.z);
    group.add(crate);
    kit.mesh(own(new THREE.CylinderGeometry(6.2, 6.8, 0.6, 40)), kit.toy(0x2d246f, { rough: 0.4 }), { parent: crate, y: 0.3, receive: true });
    const ring = kit.mesh(own(new THREE.TorusGeometry(6.3, 0.16, 8, 80)), kit.neon(0x9d6bff, 2), { parent: crate, y: 0.62, cast: false });
    ring.rotation.x = Math.PI / 2;
    kit.mesh(own(new THREE.BoxGeometry(5.4, 2.0, 2.6)), kit.toy(0xff3d4f, { rough: 0.35 }), { parent: crate, y: 1.6 });
    kit.mesh(own(new THREE.BoxGeometry(5.6, 0.3, 2.8)), kit.toy(0xffc82e, { rough: 0.25, metal: 0.5 }), { parent: crate, y: 2.65 });
    kit.mesh(own(new THREE.BoxGeometry(5.6, 0.3, 2.8)), kit.toy(0xffc82e, { rough: 0.25, metal: 0.5 }), { parent: crate, y: 0.72 });
    const decal = kit.mesh(own(kit.puffy(kit.starShape(0.72, 0.34), 0.1, 0.08)), kit.toy(0xffffff, { rough: 0.2, emissive: 0x9098c0, glow: 0.5 }), { parent: crate, y: 1.65, z: 1.38 });
    const tubes = [-1.7, 0, 1.7].map((x, i) => {
      const t = new THREE.Group();
      t.position.set(x, 2.8, 0);
      t.rotation.z = -x * 0.09;
      kit.mesh(own(new THREE.CylinderGeometry(0.6, 0.66, 2.2, 24, 1, true)), own(new THREE.MeshStandardMaterial({ color: [0x22b8ff, 0xffb01f, 0xff3fa4][i], roughness: 0.3, side: THREE.DoubleSide })), { parent: t, y: 1.1 });
      const lip = kit.mesh(own(new THREE.TorusGeometry(0.62, 0.12, 10, 32)), kit.toy(0xffffff, { rough: 0.2 }), { parent: t, y: 2.2 });
      lip.rotation.x = Math.PI / 2;
      const inner = kit.mesh(own(new THREE.CircleGeometry(0.55, 24)), kit.neon([0x22b8ff, 0xffb01f, 0xff3fa4][i], 0.7), { parent: t, y: 1.9, cast: false });
      inner.rotation.x = -Math.PI / 2;
      crate.add(t);
      return t;
    });

    // ---- the fuse from the grown-up's plunger box
    const box = new THREE.Group();
    box.position.set(9.4, 0, -17.5);
    group.add(box);
    kit.mesh(own(new THREE.BoxGeometry(2.2, 1.8, 1.8)), kit.toy(0x22a0c0, { rough: 0.3 }), { parent: box, y: 0.9 });
    const plunger = new THREE.Group();
    plunger.position.y = 1.8;
    box.add(plunger);
    kit.mesh(own(new THREE.CylinderGeometry(0.14, 0.14, 1.4, 10)), kit.toy(0xdde6ff, { metal: 0.7, rough: 0.2 }), { parent: plunger, y: 0.5 });
    const handle = kit.mesh(own(new THREE.CapsuleGeometry(0.22, 1.5, 4, 12)), kit.toy(0xff3d4f, { rough: 0.25 }), { parent: plunger, y: 1.25 });
    handle.rotation.z = Math.PI / 2;
    const fusePath = new THREE.CatmullRomCurve3([[8.3, 0.35, -17.4], [6.6, 0.3, -15.6], [4.4, 0.75, -17.6], [4.6, 0.95, -20.6], [3.2, 1.0, -21.6], [2.6, 1.5, -21.8]].map((p) => new THREE.Vector3(...p)));
    const fuseOff = own(new THREE.MeshStandardMaterial({ color: 0x8f86c8, roughness: 0.6 }));
    const fuseOn = kit.neon(0xff9a1f, 1.8);
    const fuse = kit.mesh(own(new THREE.TubeGeometry(fusePath, 80, 0.15, 8)), fuseOff, { parent: group, cast: false });
    const ember = kit.ball(0.34, kit.neon(0xfff0a0, 3), { parent: group, cast: false });
    const emberGlow = kit.halo(0xff9a1f, 4.5, 0.9);
    ember.add(emberGlow);
    ember.visible = false;

    const dragon = root.ShotLabKids3DCast.dragon(kit);
    dragon.group.position.set(-8, 0.0, -18.5);
    dragon.group.scale.setScalar(1.3);
    dragon.group.rotation.y = 0.35;
    group.add(dragon.group);
    const dShadow = kit.blobShadow(6.5);
    dShadow.position.set(-8, 0.07, -18.5);
    group.add(dShadow);

    // A few spare rockets standing by.
    const spare = [];
    const spareBody = own(new THREE.CylinderGeometry(0.28, 0.28, 1.5, 16));
    const spareTip = own(new THREE.ConeGeometry(0.4, 0.75, 16));
    const spareStick = own(new THREE.CylinderGeometry(0.05, 0.05, 2, 6));
    [[-4.6, -17.5, 0xff3fa4], [-5.4, -20.5, 0x22e4ff], [5.6, -23, 0x8dff4a]].forEach(([x, z, c]) => {
      const r = new THREE.Group();
      r.position.set(x, 0, z);
      kit.mesh(spareStick, kit.toy(0xc9a46a), { parent: r, y: 1 });
      kit.mesh(spareBody, kit.toy(c, { rough: 0.25 }), { parent: r, y: 2.4 });
      kit.mesh(spareTip, kit.toy(0xffc82e, { rough: 0.25, metal: 0.4 }), { parent: r, y: 3.5 });
      group.add(r);
      spare.push(r);
    });

    // ---- glowing remembrances of the last bursts, so the sky fills up
    const memory = Array.from({ length: 8 }, () => {
      const s = kit.halo(0xffffff, 3, 0.0);
      s.material = own(new THREE.SpriteMaterial({ map: kit.glowTexture(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      group.add(s);
      return { sprite: s, age: 0 };
    });
    let mHead = 0;

    // Rockets in flight.
    const shellMat = kit.neon(0xffffff, 3);
    const shells = Array.from({ length: 6 }, () => {
      const m = kit.ball(0.34, shellMat, { parent: group, cast: false });
      m.visible = false;
      return m;
    });
    let sHead = 0;

    let lit = false;
    let punch = 0;

    function skySpot(color, size, r, k) {
      return new THREE.Vector3(SKY_X[color] * 1.15 + (r() - 0.5) * (k ? 26 : 7), 18 + size * 1.5 + (r() - 0.5) * (k ? 8 : 2), -46 - r() * 6);
    }

    const gate = new TL.BurstGate();
    let waiting = []; // bursts held back so they stay apart

    /** A finished-early show leaves only its glow in the sky; a lit one waits its turn. */
    function explode(at, palette, size, shape, { flushing = false, pose = false } = {}) {
      if (flushing) { remember(at, palette, size); return; }
      if (pose) { burst(at, palette, size, shape); remember(at, palette, size); return; }
      const now = env.now();
      const wait = gate.next(now);
      if (wait === null) remember(at, palette, size);
      else if (wait > 0) waiting.push({ due: now + wait, args: [at.clone(), palette, size, shape] });
      else fire(at, palette, size, shape);
    }

    function fire(at, palette, size, shape) {
      burst(at, palette, size, shape);
      remember(at, palette, size);
      env.sfx(size >= 3 ? 'boomBig' : 'boom');
    }

    function remember(at, palette, size) {
      const m = memory[mHead];
      mHead = (mHead + 1) % memory.length;
      m.sprite.position.copy(at);
      m.sprite.material.color.set(palette[0]);
      m.sprite.scale.setScalar(5 + size * 2.4);
      m.age = 0.001;
    }

    function burst(at, palette, size, shape) {
      const speed = 11 + size * 5.5;
      const life = 1.5 + size * 0.25;
      const scale = 0.85 + size * 0.28;
      /** One star of the shell with a fading tail behind it, so the burst reads as streaks. */
      const streak = (vx, vy, vz, hex, gravity, tail = 8, gap = 0.024) => {
        const n = env.reducedMotion ? 2 : tail;
        for (let k = 0; k < n; k += 1) {
          const f = 1 - k * gap;
          fx.spark(at.x, at.y, at.z, vx * f, vy * f, vz * f, hex, scale * (1.25 - k * 0.11), life * (1 - k * 0.035), gravity, 1.8 - k * 0.17, k * 0.014);
        }
      };
      if (shape === 'ring' || shape === 'star' || shape === 'heart') {
        const n = env.reducedMotion ? 40 : 80;
        for (let i = 0; i < n; i += 1) {
          const a = (i / n) * Math.PI * 2;
          let x = Math.cos(a); let y = Math.sin(a);
          if (shape === 'heart') {
            x = (16 * Math.sin(a) ** 3) / 16;
            y = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 15;
          } else if (shape === 'star') {
            const seg = ((a / (Math.PI * 2)) * 10) % 2;
            const rad = 0.5 + 0.7 * Math.abs(1 - seg);
            x = Math.sin(a) * rad; y = Math.cos(a) * rad;
          }
          streak(x * speed * 2, y * speed * 2, 0, palette[i % 2], 1.4, 3, 0.012);
        }
        fx.burst(at, { count: 50, colors: palette[2], speed: speed * 0.6, life: 0.9, size: scale, power: 1.8 });
      } else {
        // An even shell (golden spiral), an inner shell in a second colour and a white pop in the middle.
        const shell = (n, v, hex, tail) => {
          for (let i = 0; i < n; i += 1) {
            const y = 1 - ((i + 0.5) / n) * 2;
            const r = Math.sqrt(1 - y * y);
            const a = i * 2.399963;
            const j = 0.92 + Math.random() * 0.16;
            streak(Math.cos(a) * r * v * j, y * v * j, Math.sin(a) * r * v * j, hex, 3.5, tail);
          }
        };
        shell(env.reducedMotion ? 36 : 60 + size * 16, speed * 2, palette[0], 8);
        shell(env.reducedMotion ? 18 : 36, speed * 1.15, palette[1], 5);
        fx.burst(at, { count: 25, colors: 0xffffff, speed: speed * 0.5, life: 0.5, size: scale, power: 1.6 });
      }
      // Lingering crackle.
      fx.burst(at, { count: 60, colors: palette, speed: speed * 1.7, life: 1.2, gravity: 6, size: 0.55, delay: 0.7, power: 2.4 });
      punch = Math.min(1, punch + 0.4 + size * 0.15);
    }

    /** Launch a shell from a tube and burst it at `to`. */
    function launch(tl, at, to, palette, size, shape, tube) {
      const shell = shells[sHead];
      sHead = (sHead + 1) % shells.length;
      const from = new THREE.Vector3(CRATE.x + [-1.9, 0, 1.9][tube], 5.2, CRATE.z);
      tl.at(at, ({ flushing }) => {
        if (flushing) return;
        shell.visible = true;
        shell.position.copy(from);
        fx.burst(from, { count: 25, colors: [0xffffff, 0xffc82e], speed: 6, life: 0.4, up: 6 });
        tubes[tube].userData.kick = 1;
        env.sfx('whistle');
      });
      tl.tween(at, 0.72, (u, { flushing }) => {
        if (flushing) { shell.visible = false; return; }
        shell.position.lerpVectors(from, to, u);
        shell.position.x += Math.sin(u * 18) * 0.18 * (1 - u);
        if (u < 1) fx.spark(shell.position.x, shell.position.y, shell.position.z, (Math.random() - 0.5) * 1.5, -2, (Math.random() - 0.5) * 1.5, palette[0], 1.1, 0.5, 1, 2.2);
        else shell.visible = false;
      }, TL.Ease.outQuad);
      tl.at(at + 0.72, (ctx) => { shell.visible = false; explode(to, palette, size, shape, ctx); });
    }

    const scene = {
      group,
      mascot: dragon,
      concurrent: true,
      home: { pos: [0, 11.3, 9.5], look: [0, 9.8, -28], fov: 54 },
      thumb: { pos: [1, 6.5, -1], look: [0, 10.5, -30], fov: 52 },
      sync(state) {
        lit = state.fuseLit;
        fuse.material = lit ? fuseOn : fuseOff;
        plunger.position.y = lit ? 1.3 : 1.8;
      },
      /** A still show for the preview card. */
      pose() {
        explode(new THREE.Vector3(-9, 14, -38), PALETTES.pink, 1, 'sphere', { pose: true });
        explode(new THREE.Vector3(9, 16, -42), PALETTES.gold, 1, 'star', { pose: true });
        explode(new THREE.Vector3(2, 9, -40), PALETTES.blue, 1, 'sphere', { pose: true });
      },
      play(ev, tl, shots) {
        const b = ev.burst;
        const palette = PALETTES[b.color] || PALETTES.gold;
        const r = mulberry(b.seed);
        const drop = new THREE.Vector3(CRATE.x + ev.flight.lateral * 0.8, 3.6, CRATE.z + 1.4);
        const T = shots.fire(tl, ev, drop, { short: true });
        tl.at(0, () => dragon.react('ready', T));
        tl.at(T, ({ flushing }) => {
          if (flushing) return;
          fx.burst(drop, { count: 45, colors: palette, speed: 8, life: 0.6 });
          fx.ring(drop, palette[0], { to: 5, flat: false });
          env.sfx('fuel');
        });
        if (ev.litFuse) {
          tl.at(T, () => {
            lit = true;
            fuse.material = fuseOn;
            dragon.react('hop', 1.2);
          });
          tl.tween(T, 0.35, (u) => { plunger.position.y = 1.8 - 0.5 * u; });
        }
        if (ev.mega) {
          // The flame runs down the fuse, then the show starts.
          tl.tween(T, 0.5, (u) => {
            ember.visible = u < 1;
            ember.position.copy(fusePath.getPoint(u));
          });
          tl.at(T + 0.5, () => { lit = false; fuse.material = fuseOff; });
          tl.tween(T + 0.5, 0.4, (u) => { plunger.position.y = 1.3 + 0.5 * u; }, TL.Ease.outBack);
        }
        const finale = b.finale || 0;
        const count = finale || 1;
        const first = T + (ev.mega ? 0.55 : 0.18);
        const shapes = ['sphere', 'star', 'ring', 'heart', 'sphere'];
        const colors = ['blue', 'gold', 'pink'];
        for (let k = 0; k < count; k += 1) {
          const c = finale && k ? colors[(k + Math.floor(r() * 3)) % 3] : b.color;
          const to = skySpot(c, b.size, r, finale ? k : 0);
          const shape = k === 0 && !finale ? (b.size >= 2 && r() < 0.45 ? shapes[1 + Math.floor(r() * 3)] : 'sphere') : shapes[k % shapes.length];
          // 0.45 s apart keeps bursts well under three a second.
          launch(tl, first + k * 0.45, to, PALETTES[c], b.size, shape, k % 3);
        }
        tl.at(first + 0.55, ({ flushing }) => !flushing && env.director.hero({ pos: [0, 10, 0], look: [SKY_X[b.color] * 0.35, 13, -38], fov: 60 }, 2.4 + count * 0.45));
        tl.at(first + 0.72, ({ flushing }) => {
          dragon.react(ev.mega || finale ? 'dance' : 'cheer', ev.mega || finale ? 2.8 : 1.8);
          env.celebrate(ev, new THREE.Vector3(SKY_X[b.color] * 0.4, 9, -24), { flushing });
          if (ev.mega && !flushing) fx.confettiBurst(new THREE.Vector3(0, 12, -18), { count: 220 });
        });
      },
      hush() { waiting = []; },
      update(t, dt, ball) {
        waiting = waiting.filter((w) => {
          if (env.now() < w.due) return true;
          fire(...w.args);
          return false;
        });
        punch = Math.max(0, punch - dt * 1.4);
        dragon.watch(ball || shells.find((s) => s.visible)?.position || null);
        dragon.update(t, dt);
        if (lit && Math.random() < dt * 30) {
          const p = fusePath.getPoint((t * 0.45) % 1);
          fx.spark(p.x, p.y + 0.15, p.z, (Math.random() - 0.5) * 3, 2 + Math.random() * 3, (Math.random() - 0.5) * 3, 0xffb02a, 0.8, 0.5, 8, 2.4);
          ember.visible = true;
          ember.position.copy(p);
          ember.scale.setScalar(1 + Math.sin(t * 20) * 0.2);
        }
        decal.rotation.z = t * 0.6;
        tubes.forEach((tube) => {
          tube.userData.kick = Math.max(0, (tube.userData.kick || 0) - dt * 4);
          tube.scale.y = 1 - tube.userData.kick * 0.2;
        });
        spare.forEach((s, i) => { s.rotation.z = Math.sin(t * 1.3 + i * 2) * 0.05; });
        memory.forEach((m, i) => {
          if (!m.age) return;
          m.age += dt;
          const rise = Math.min(1, m.age / 2.5);
          m.sprite.material.opacity = rise * (0.17 + Math.sin(t * 2 + i) * 0.04);
        });
      },
      idleSparkle: () => new THREE.Vector3((Math.random() - 0.5) * 40, 10 + Math.random() * 14, -45),
      dispose() { root.ShotLabKids3DKit.disposeOwned(group, owned); },
    };
    return scene;
  }

  const scenes = root.ShotLabKids3DScenes || (root.ShotLabKids3DScenes = {});
  scenes.fireworks = create;
})(typeof window !== 'undefined' ? window : globalThis);
