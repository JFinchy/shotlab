/**
 * Kids Zone 3D: where each game is played. Every place keeps the same range (tee, deck, nets, floodlights)
 * and changes the sky, the light, the shape of the targets, the horizon and the dressing around it.
 * Colours in `sky` are linear RGB (they go straight into the sky shader); the rest are hex.
 */
(function (root) {
  'use strict';

  /** Radius of a target's outline at angle `a`, relative to its size. */
  const SHAPES = {
    round: () => 1,
    hex: (a) => {
      const s = Math.PI / 3;
      return 0.94 / Math.cos((((a % s) + s) % s) - s / 2) * 0.96 + 0.06;
    },
    pond: (a) => 0.94 + Math.sin(a * 3 + 1) * 0.09 + Math.sin(a * 5) * 0.05,
    flower: (a) => 0.84 + Math.abs(Math.cos(a * 4)) * 0.2,
    star: (a) => {
      const u = (((a / (Math.PI * 2)) * 5) % 1 + 1) % 1;
      return 0.64 + Math.abs(u - 0.5) * 1.0;
    },
  };

  const PLACES = {
    picker: {
      shape: 'round', city: true, moon: true,
      sky: [[0.004, 0.006, 0.030], [0.030, 0.016, 0.125], [0.34, 0.045, 0.22], [0.55, 0.16, 0.12]],
      fog: 0x1a1250, turf: 0x9fb4c8, towers: [0x2a1c62, 0x120d38, 0x070520],
      hemi: [0x9fb4ff, 0x24104a, 0.85], key: [0xfff0dc, 2.1], rimL: [0x2fd8ff, 1.5], rimR: [0xff3fa4, 1.6],
    },
    // Launch night: a teal horizon, observatory domes, a ringed planet and a lit runway to the pad.
    rocket: {
      shape: 'hex', city: false, moon: false,
      sky: [[0.001, 0.003, 0.014], [0.003, 0.018, 0.070], [0.015, 0.120, 0.200], [0.04, 0.30, 0.34]],
      fog: 0x0a2a4a, turf: 0x7797d4, towers: [0x123a5a, 0x0b2440, 0x06142a],
      hemi: [0x9fd8ff, 0x0a1a3a, 0.8], key: [0xe8f4ff, 2.2], rimL: [0x22e4ff, 1.9], rimR: [0x6a8bff, 1.5],
    },
    // Jungle sunset: orange sky, layered mountains, palms and fireflies.
    trex: {
      shape: 'pond', city: false, moon: false,
      sky: [[0.030, 0.012, 0.085], [0.24, 0.045, 0.125], [0.92, 0.23, 0.045], [0.85, 0.42, 0.07]],
      fog: 0x8a2f3a, turf: 0xd8c27a, towers: [0x7a2a4a, 0x451646, 0x1c0a2c],
      hemi: [0xffd0a0, 0x1a2a2a, 0.9], key: [0xffc27a, 2.4], rimL: [0x2fe0b0, 1.4], rimR: [0xff7a2a, 2.0],
    },
    // Candy land: pink and lilac sky, gumdrop hills, candy canes and drifting clouds.
    monster: {
      shape: 'flower', city: false, moon: false,
      sky: [[0.060, 0.060, 0.30], [0.36, 0.15, 0.48], [0.92, 0.40, 0.52], [0.34, 0.34, 0.20]],
      fog: 0x9a5aa8, turf: 0xd9a8e4, towers: [0xc86aa8, 0x8a4ab0, 0x4a2a80],
      hemi: [0xffe0f4, 0x4a2a6a, 1.0], key: [0xfff2f0, 2.0], rimL: [0x7ff0ff, 1.3], rimR: [0xff8ad0, 1.6],
    },
    // Disco night: a dark hall, a mirror ball, sweeping dots of colour and neon arches.
    bowling: {
      shape: 'star', city: true, moon: false,
      sky: [[0.001, 0.001, 0.006], [0.010, 0.003, 0.032], [0.065, 0.008, 0.11], [0.10, 0.015, 0.20]],
      fog: 0x12062e, turf: 0x6c5c9c, towers: [0x1c0c40, 0x100828, 0x080418],
      hemi: [0xb09aff, 0x100a30, 0.7], key: [0xfff2e0, 2.1], rimL: [0x22e4ff, 1.8], rimR: [0xff3fa4, 2.0],
    },
    // Lakeside festival: a clear navy sky for the bursts, water, a big wheel and strings of lanterns.
    fireworks: {
      shape: 'round', city: false, moon: true,
      sky: [[0.001, 0.002, 0.010], [0.002, 0.007, 0.042], [0.010, 0.036, 0.120], [0.10, 0.07, 0.09]],
      fog: 0x0a1848, turf: 0x5f7a9c, towers: [0x14225a, 0x0a1238, 0x050a22],
      hemi: [0x8fa4ff, 0x140c34, 0.75], key: [0xfff0dc, 1.9], rimL: [0x2fd8ff, 1.3], rimR: [0xffb03a, 1.6],
    },
  };

  const rng = (seed) => {
    let s = seed;
    return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  };

  /**
   * The dressing of one place. Returns { group, update(t, dt), dispose() }. Everything it makes is its own
   * or comes from the shared kit.
   */
  function createScenery(kit, id, { reducedMotion = false } = {}) {
    const { THREE } = kit;
    const group = new THREE.Group();
    const owned = [];
    const own = (r) => { owned.push(r); return r; };
    const updaters = [];
    const add = (geometry, material, x = 0, y = 0, z = 0, parent = group) => kit.mesh(geometry, material, { x, y, z, parent, cast: false });
    const flat = (color, opacity = 1) => own(new THREE.MeshBasicMaterial({ color, fog: false, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 }));

    /** A silhouette across the horizon: `height(x)` gives its skyline. */
    function ridge(z, color, height, { step = 3, from = -280, to = 280 } = {}) {
      const s = new THREE.Shape();
      s.moveTo(from, -4);
      for (let x = from; x <= to; x += step) s.lineTo(x, height(x));
      s.lineTo(to, -4);
      s.closePath();
      return add(own(new THREE.ShapeGeometry(s)), flat(color), 0, 0, z);
    }

    const place = PLACES[id] || PLACES.picker;
    const [farC, midC, nearC] = place.towers;

    if (id === 'rocket') {
      const r = rng(31);
      ridge(-232, farC, (x) => 13 + Math.abs(Math.sin(x * 0.021 + 1)) * 12 + Math.sin(x * 0.09) * 1.5);
      ridge(-205, midC, (x) => 5 + Math.min(9, Math.max(0, Math.sin(x * 0.045) * 14)) + Math.sin(x * 0.13), { step: 2 });
      // Observatory domes with lit slits, and radar dishes that turn slowly.
      const dome = own(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2));
      const drum = own(new THREE.CylinderGeometry(1, 1, 1, 24));
      [[-96, 7.5], [-68, 5], [78, 8.5]].forEach(([x, s]) => {
        add(drum, flat(0x1c4a72), x, s * 0.5, -196).scale.set(s, s, 1);
        add(dome, flat(0x2a6492), x, s, -196).scale.set(s, s, 1);
        add(own(new THREE.PlaneGeometry(s * 0.2, s * 0.9)), kit.neon(0xffe9a8, 1.6), x + s * 0.2, s * 1.4, -195 + 0.2);
        const dot = kit.ball(0.9, kit.neon(0xff4a6a, 2.2), { parent: group, x, y: s * 2.05, z: -195, cast: false });
        updaters.push((t) => { dot.visible = reducedMotion || Math.sin(t * 2 + x) > -0.2; });
      });
      const dishGeo = own(new THREE.SphereGeometry(5, 24, 8, 0, Math.PI * 2, 0, Math.PI * 0.3));
      [[-40, -176], [52, -182]].forEach(([x, z], i) => {
        add(own(new THREE.CylinderGeometry(0.4, 0.9, 9, 8)), flat(0x24507a), x, 4.5, z);
        const head = new THREE.Group();
        head.position.set(x, 10.5, z);
        group.add(head);
        const dish = add(dishGeo, own(new THREE.MeshBasicMaterial({ color: 0x4f9ccc, side: THREE.DoubleSide, fog: false })), 0, 4, 0, head);
        dish.rotation.x = Math.PI;
        head.rotation.x = 0.7;
        updaters.push((t) => { head.rotation.y = Math.sin(t * 0.18 + i * 2) * 0.9; });
      });
      // A ringed planet.
      const planet = new THREE.Group();
      planet.position.set(-74, 54, -232);
      planet.rotation.z = -0.38;
      group.add(planet);
      add(own(new THREE.SphereGeometry(11, 40, 24)), flat(0xd9784a), 0, 0, 0, planet);
      add(own(new THREE.SphereGeometry(11.06, 40, 8, 0, Math.PI * 2, Math.PI * 0.36, Math.PI * 0.14)), flat(0xf0a862), 0, 0, 0, planet);
      const band = add(own(new THREE.RingGeometry(14.5, 20, 72)), own(new THREE.MeshBasicMaterial({ color: 0xffd9a0, side: THREE.DoubleSide, transparent: true, opacity: 0.6, fog: false, depthWrite: false })), 0, 0, 0, planet);
      band.rotation.x = Math.PI / 2 - 0.32;
      // Runway lights running toward the pad.
      const lamp = own(new THREE.SphereGeometry(0.22, 8, 6));
      const runway = [];
      for (let i = 0; i < 22; i += 1) {
        const m = own(new THREE.MeshBasicMaterial());
        const z = -2.5 - i * 0.82;
        [-1, 1].forEach((s) => add(lamp, m, s * (4.9 + (1 - i / 22) * 1.4), 0.25, z));
        runway.push(m);
      }
      updaters.push((t) => runway.forEach((m, i) => {
        const on = reducedMotion ? 0.6 : Math.max(0, 1 - ((((t * 12 - i) % 11) + 11) % 11) / 4);
        m.color.set(0x35e8ff).multiplyScalar(0.25 + on * 2.2);
      }));
      // A shooting star now and then.
      const streak = add(own(new THREE.PlaneGeometry(13, 0.35)), own(new THREE.MeshBasicMaterial({ color: 0xcfefff, transparent: true, opacity: 0, fog: false, depthWrite: false, blending: THREE.AdditiveBlending })), 0, 60, -230);
      streak.rotation.z = -0.42;
      updaters.push((t) => {
        const u = (t % 7) / 0.9;
        streak.material.opacity = !reducedMotion && u < 1 ? Math.sin(u * Math.PI) * 0.9 : 0;
        const n = Math.floor(t / 7);
        streak.position.set(-90 + (n * 67) % 180 + u * 38, 78 - (n * 13) % 26 - u * 16, -230);
      });
      void r;
    }

    if (id === 'trex') {
      const r = rng(5);
      // The sun going down behind the mountains.
      add(own(new THREE.CircleGeometry(17, 48)), flat(0xffd06a), 46, 20, -250);
      const sunGlow = kit.halo(0xff8a2a, 80, 0.45);
      sunGlow.material.fog = false;
      sunGlow.position.set(46, 20, -246);
      group.add(sunGlow);
      const peak = (x, c, w, h) => Math.max(0, 1 - Math.abs(x - c) / w) * h;
      ridge(-236, farC, (x) => 8 + Math.max(peak(x, -150, 80, 30), peak(x, -52, 62, 22), peak(x, 104, 90, 27), peak(x, 190, 60, 19)) + Math.sin(x * 0.11) * 1.2);
      ridge(-206, midC, (x) => 7 + Math.abs(Math.sin(x * 0.028)) * 9 + Math.abs(Math.sin(x * 0.17)) * 2.6, { step: 2 });
      ridge(-174, nearC, (x) => 2 + Math.abs(Math.sin(x * 0.1 + 2)) * 3.6 + Math.abs(Math.sin(x * 0.31)) * 1.5 + Math.max(0, Math.abs(x) - 60) * 0.05, { step: 1.5 });
      // Palms framing the range.
      const frond = (() => {
        const s = new THREE.Shape();
        s.moveTo(0, 0);
        s.quadraticCurveTo(3.6, 2.6, 8.4, 0.2);
        for (let k = 4; k >= 1; k -= 1) s.lineTo(k * 1.75, -0.35 - (k % 2) * 0.9);
        s.closePath();
        return own(new THREE.ShapeGeometry(s, 10));
      })();
      const leaf = [0x1f8a5a, 0x2aa86a, 0x14706a].map((c) => own(new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, side: THREE.DoubleSide, emissive: c, emissiveIntensity: 0.16 })));
      const trunkMat = kit.toy(0x7a4a2a, { rough: 0.8 });
      [[-26, -34, 15, 1], [-33, -48, 19, -1], [-19, -58, 12, 1], [28, -36, 16, -1], [36, -50, 20, 1], [22, -64, 13, -1]].forEach(([x, z, h, lean], i) => {
        const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(lean * 0.4, h * 0.55, 0), new THREE.Vector3(lean * 2.6, h, 0));
        const palm = new THREE.Group();
        palm.position.set(x, 0, z);
        group.add(palm);
        add(own(new THREE.TubeGeometry(curve, 16, 0.55, 8)), trunkMat, 0, 0, 0, palm);
        const crown = new THREE.Group();
        crown.position.set(lean * 2.6, h, 0);
        palm.add(crown);
        for (let k = 0; k < 7; k += 1) {
          const f = add(frond, leaf[k % 3], 0, 0, 0, crown);
          f.rotation.order = 'YZX';
          f.rotation.y = (k / 7) * Math.PI * 2 + r();
          f.rotation.z = -0.12 - r() * 0.3;
          f.rotation.x = Math.PI * 0.12;
        }
        updaters.push((t) => { crown.rotation.z = reducedMotion ? 0 : Math.sin(t * 0.8 + i) * 0.035; });
      });
      // Fireflies.
      const n = 46;
      const geo = own(new THREE.BufferGeometry());
      const base = new Float32Array(n * 3);
      for (let i = 0; i < n; i += 1) base.set([(r() - 0.5) * 60, 1 + r() * 11, -8 - r() * 44], i * 3);
      geo.setAttribute('position', new THREE.BufferAttribute(base.slice(), 3));
      const mat = own(new THREE.PointsMaterial({ map: kit.glowTexture(), color: 0xd8ff6a, size: 0.9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      const flies = new THREE.Points(geo, mat);
      flies.frustumCulled = false;
      group.add(flies);
      updaters.push((t) => {
        const p = geo.attributes.position;
        const k = reducedMotion ? 0.15 : 1;
        for (let i = 0; i < n; i += 1) {
          p.setXYZ(i, base[i * 3] + Math.sin(t * 0.5 * k + i * 2.3) * 1.6, base[i * 3 + 1] + Math.sin(t * 0.8 * k + i) * 0.8, base[i * 3 + 2]);
        }
        p.needsUpdate = true;
      });
    }

    if (id === 'monster') {
      const hump = (x, w, h, phase) => {
        const u = ((((x + phase) % w) + w) % w) / w * 2 - 1;
        return Math.sqrt(Math.max(0, 1 - u * u)) * h;
      };
      ridge(-236, farC, (x) => 6 + hump(x, 74, 20, 10) + hump(x, 33, 5, 3), { step: 2 });
      ridge(-206, midC, (x) => 2 + hump(x, 49, 13, 31), { step: 1.5 });
      ridge(-174, nearC, (x) => 1 + hump(x, 27, 6, 5), { step: 1 });
      // Sugar sprinkles on the far hills.
      const dotGeo = own(new THREE.CircleGeometry(0.9, 10));
      const r = rng(17);
      [0xffffff, 0xffe04a, 0x7ff0ff].forEach((c) => {
        const m = flat(c);
        for (let i = 0; i < 26; i += 1) add(dotGeo, m, -150 + r() * 300, 2 + r() * 11, -173.8).scale.setScalar(0.4 + r() * 0.6);
      });
      // Candy canes.
      const stripes = kit.canvasTexture('cane', 64, 64, (g) => {
        g.fillStyle = '#fff4f8'; g.fillRect(0, 0, 64, 64);
        g.strokeStyle = '#ff2f62'; g.lineWidth = 18;
        for (let x = -64; x < 128; x += 32) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 64, 0); g.stroke(); }
      }, { repeat: [8, 1] });
      const caneMat = own(new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.25, emissive: 0xffffff, emissiveMap: stripes, emissiveIntensity: 0.18 }));
      const path = new THREE.CurvePath();
      path.add(new THREE.LineCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 11, 0)));
      path.add(new THREE.CubicBezierCurve3(new THREE.Vector3(0, 11, 0), new THREE.Vector3(0, 14.6, 0), new THREE.Vector3(4.6, 14.6, 0), new THREE.Vector3(4.6, 11.2, 0)));
      const cane = own(new THREE.TubeGeometry(path, 60, 0.7, 12));
      [[-27, -38, 1.1, 1], [-34, -56, 1.4, 1], [29, -40, 1.15, -1], [37, -60, 1.5, -1], [-19, -66, 0.8, 1], [21, -70, 0.9, -1]].forEach(([x, z, s, flip]) => {
        const m = add(cane, caneMat, x, 0, z);
        m.scale.set(s * flip, s, s);
      });
      // Cotton-candy clouds.
      const puff = own(new THREE.SphereGeometry(1, 16, 12));
      const cloudMat = [0xffc4ec, 0xd8c8ff, 0xc4f0ff].map((c) => flat(c, 0.92));
      const clouds = [[-92, 44, -222], [-34, 62, -228], [58, 50, -224], [112, 36, -220], [12, 76, -232]].map(([x, y, z], i) => {
        const c = new THREE.Group();
        c.position.set(x, y, z);
        [[0, 0, 7], [6.5, -1, 5], [-6.5, -1.4, 4.6], [2.6, 3.2, 4.6], [11, -2.2, 3], [-11, -2.6, 2.8]].forEach(([px, py, s]) => {
          add(puff, cloudMat[i % 3], px, py, 0, c).scale.set(s, s * 0.82, 1);
        });
        group.add(c);
        return { c, x };
      });
      updaters.push((t) => clouds.forEach((cl, i) => { cl.c.position.x = cl.x + (reducedMotion ? 0 : Math.sin(t * 0.05 + i * 2) * 14); }));
    }

    if (id === 'bowling') {
      // The mirror ball.
      const ballTex = kit.canvasTexture('mirrorball', 256, 128, (g) => {
        let s = 9;
        for (let y = 0; y < 128; y += 8) {
          for (let x = 0; x < 256; x += 8) {
            s = (s * 48271) % 2147483647;
            const v = 70 + (s % 170);
            g.fillStyle = `rgb(${v},${v + (s % 30)},${Math.min(255, v + 45)})`;
            g.fillRect(x, y, 7, 7);
          }
        }
      });
      const mirror = add(own(new THREE.SphereGeometry(2.4, 40, 24)), own(new THREE.MeshBasicMaterial({ map: ballTex, color: 0xd8e4ff })), 0, 13.2, -50);
      add(own(new THREE.CylinderGeometry(0.06, 0.06, 20, 6)), flat(0x6a5aa8), 0, 25.6, -50);
      const glint = kit.halo(0xcfe0ff, 12, 0.35);
      mirror.add(glint);
      updaters.push((t) => { mirror.rotation.y = reducedMotion ? 0 : t * 0.35; });
      // Its spots of colour drifting over the floor.
      const spots = Array.from({ length: 26 }, (_, i) => {
        const h = kit.halo([0x22e4ff, 0xff3fa4, 0xffc82e, 0x8dff4a][i % 4], 2.6, 0.28, { flat: true });
        h.position.y = 0.3;
        group.add(h);
        return h;
      });
      updaters.push((t) => {
        const k = reducedMotion ? 0 : t * 0.22;
        spots.forEach((h, i) => {
          const a = i * 2.4 + k * (i % 2 ? 1 : -1);
          const rad = 9 + (i % 7) * 3.4;
          h.position.x = Math.cos(a) * rad * 1.3;
          h.position.z = -36 + Math.sin(a) * rad * 0.85;
        });
      });
      // Neon arches marching down the hall.
      const arch = own(new THREE.TorusGeometry(17, 0.22, 8, 72, Math.PI));
      [0x22e4ff, 0xff3fa4, 0x9d6bff, 0xffc82e].forEach((c, i) => add(arch, kit.neon(c, 1.5), 0, 0, -48 - i * 24));
      // Two giant neon pins on the horizon.
      const outline = [[-1.6, 0], [-2.6, 4], [-2.4, 7], [-1.1, 10], [-1.6, 13], [-1.2, 15], [0, 15.8], [1.2, 15], [1.6, 13], [1.1, 10], [2.4, 7], [2.6, 4], [1.6, 0]];
      const curve = new THREE.CatmullRomCurve3(outline.map(([x, y]) => new THREE.Vector3(x, y, 0)), true);
      const pinGeo = own(new THREE.TubeGeometry(curve, 90, 0.35, 8, true));
      [[-50, 0xff3fa4, 0.16], [50, 0x22e4ff, -0.16]].forEach(([x, c, tilt]) => {
        const p = add(pinGeo, kit.neon(c, 1.8), x, 3, -150);
        p.scale.setScalar(1.7);
        p.rotation.z = tilt;
        add(own(new THREE.PlaneGeometry(3.6, 0.7)), kit.neon(0xffffff, 1.2), x - tilt * 18, 22, -149.5).rotation.z = tilt;
      });
    }

    if (id === 'fireworks') {
      ridge(-238, farC, (x) => 6 + Math.abs(Math.sin(x * 0.024)) * 8 + Math.abs(Math.sin(x * 0.13)) * 1.4);
      ridge(-212, midC, (x) => 4 + Math.abs(Math.sin(x * 0.07 + 1)) * 3 + (Math.floor(x / 11) % 3 === 0 ? 4 : 0), { step: 2 });
      // The lake, with lights shivering on it.
      const water = add(own(new THREE.PlaneGeometry(200, 52)), own(new THREE.MeshBasicMaterial({ color: 0x0a1e52, transparent: true, opacity: 0.92, depthWrite: false })), 0, 0.5, -102);
      water.rotation.x = -Math.PI / 2;
      const glintGeo = own(new THREE.PlaneGeometry(0.5, 4.2));
      glintGeo.rotateX(-Math.PI / 2);
      const r = rng(23);
      const glints = [0xffb03a, 0xff3fa4, 0x22e4ff, 0xfff0a0].map((c) => own(new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })));
      const shimmer = [];
      for (let i = 0; i < 60; i += 1) shimmer.push({ m: add(glintGeo, glints[i % 4], -80 + r() * 160, 0.6, -82 - r() * 40), s: 0.5 + r(), p: r() * 7 });
      updaters.push((t) => shimmer.forEach((g) => { g.m.scale.set(g.s, 1, reducedMotion ? 1 : 0.7 + Math.sin(t * 1.3 + g.p) * 0.35); }));
      // A big wheel.
      const wheel = new THREE.Group();
      wheel.position.set(68, 25, -176);
      group.add(wheel);
      [21, 18.4].forEach((rad) => add(own(new THREE.TorusGeometry(rad, 0.26, 6, 80)), kit.neon(0x9d6bff, 1.2), 0, 0, 0, wheel));
      const spoke = own(new THREE.BoxGeometry(0.2, 42, 0.2));
      for (let i = 0; i < 8; i += 1) add(spoke, flat(0x34408a), 0, 0, 0, wheel).rotation.z = (i / 8) * Math.PI;
      const car = own(new THREE.SphereGeometry(1.15, 10, 8));
      const cars = Array.from({ length: 16 }, (_, i) => add(car, kit.neon([0xffc82e, 0xff3fa4, 0x22e4ff, 0x8dff4a][i % 4], 1.5), 0, 0, 0, group));
      [-1, 1].forEach((s) => { const leg = add(own(new THREE.BoxGeometry(0.8, 30, 0.8)), flat(0x2a346e), 68 + s * 7, 12, -177); leg.rotation.z = s * 0.46; });
      updaters.push((t) => {
        const k = reducedMotion ? 0 : t * 0.09;
        wheel.rotation.z = k;
        cars.forEach((c, i) => {
          const a = (i / cars.length) * Math.PI * 2 + k;
          c.position.set(68 + Math.cos(a) * 21, 25 + Math.sin(a) * 21, -175);
        });
      });
      // Strings of lanterns between poles.
      const lantern = own(new THREE.SphereGeometry(0.62, 14, 10));
      const lanternMat = [0xff8a2a, 0xff3f6a, 0xffd84a].map((c) => kit.neon(c, 1.25));
      const cord = [];
      const hung = [];
      [[-30, -44, 30, -44, 13], [-52, -30, -30, -44, 12], [52, -30, 30, -44, 12]].forEach(([ax, az, bx, bz, h]) => {
        let last = null;
        for (let i = 0; i <= 14; i += 1) {
          const u = i / 14;
          const x = ax + (bx - ax) * u;
          const z = az + (bz - az) * u;
          const y = h - Math.sin(Math.PI * u) * 3.4;
          if (last) cord.push(...last, x, y, z);
          last = [x, y, z];
          if (i > 0 && i < 14) {
            const m = add(lantern, lanternMat[i % 3], x, y - 0.75, z);
            m.scale.y = 1.25;
            hung.push({ m, x, p: i });
          }
        }
        [[ax, az], [bx, bz]].forEach(([x, z]) => add(own(new THREE.CylinderGeometry(0.2, 0.26, h, 8)), flat(0x2a346e), x, h / 2, z));
      });
      const cordGeo = own(new THREE.BufferGeometry());
      cordGeo.setAttribute('position', new THREE.Float32BufferAttribute(cord, 3));
      group.add(new THREE.LineSegments(cordGeo, own(new THREE.LineBasicMaterial({ color: 0x8aa0ff, transparent: true, opacity: 0.5 }))));
      updaters.push((t) => hung.forEach((h) => { h.m.position.x = h.x + (reducedMotion ? 0 : Math.sin(t * 1.1 + h.p) * 0.14); }));
    }

    return {
      group,
      update(t, dt) { updaters.forEach((u) => u(t, dt)); },
      dispose() { root.ShotLabKids3DKit.disposeOwned(group, owned); },
    };
  }

  const api = { PLACES, SHAPES, createScenery };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ShotLabKids3DPlaces = api;
})(typeof window !== 'undefined' ? window : globalThis);
