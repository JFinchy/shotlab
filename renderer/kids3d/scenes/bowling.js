/**
 * Bowling in 3D: a glossy neon lane with ten pins that have faces. The golf ball grows into a bowling
 * ball at the foul line and the pins the rules knocked down go flying. Which pins fall is decided by the
 * game rules; only their tumble is drawn here. Pip the penguin cheers from the side.
 */
(function (root) {
  'use strict';

  // Same layout as the rules: x in pin spacings, row 0 = head pin.
  const PIN_X = [0, -0.5, 0.5, -1, 0, 1, -1.5, -0.5, 0.5, 1.5];
  const PIN_ROW = [0, 1, 1, 2, 2, 2, 3, 3, 3, 3];
  const LANES = {
    kid: { start: -8, pin: -22, half: 5.4, sx: 2.35, sz: 2.05, scale: 1.18 },
    adult: { start: -9, pin: -34, half: 4.1, sx: 1.8, sz: 1.7, scale: 1 },
  };
  const FLOOR = 0.62;
  const BALL_R = 1.05;

  function create(env) {
    const { kit, fx } = env;
    const { THREE } = kit;
    const TL = root.ShotLabKids3DTimeline;
    const group = new THREE.Group();
    const owned = [];
    const own = (r) => { owned.push(r); return r; };

    const planks = kit.canvasTexture('planks', 512, 512, (g) => {
      const tones = ['#e8a95c', '#dd9a4e', '#f0b66a', '#d6934a', '#eaae62'];
      for (let i = 0; i < 16; i += 1) {
        g.fillStyle = tones[(i * 7) % tones.length];
        g.fillRect(i * 32, 0, 32, 512);
        g.fillStyle = 'rgba(90,40,10,0.35)';
        g.fillRect(i * 32, 0, 2, 512);
        g.fillRect(i * 32, (i * 137) % 512, 32, 2);
      }
      g.strokeStyle = 'rgba(120,60,20,0.18)';
      for (let i = 0; i < 260; i += 1) {
        const x = (i * 197) % 512;
        const y = (i * 131) % 512;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + ((i % 3) - 1) * 2, y + 30 + (i % 40)); g.stroke();
      }
    }, { repeat: [1, 2] });
    const wood = own(new THREE.MeshStandardMaterial({ map: planks, roughness: 0.16, metalness: 0.08, envMapIntensity: 0.9 }));

    // ---- the lane (rebuilt when the kid lane and grown-up lane swap)
    const lanes = {};
    function buildLane(key) {
      const L = LANES[key];
      const lane = new THREE.Group();
      const len = L.start - (L.pin - 8.5);
      const mid = L.start - len / 2;
      kit.mesh(own(new THREE.BoxGeometry(L.half * 2, 0.6, len)), wood, { parent: lane, y: 0.3, z: mid, cast: false, receive: true });
      const gutter = kit.toy(0x120f33, { rough: 0.25, metal: 0.5 });
      const gutterGeo = own(new THREE.BoxGeometry(1.5, 0.3, len));
      const railGeo = own(new THREE.BoxGeometry(0.28, 0.42, len));
      [-1, 1].forEach((s) => {
        kit.mesh(gutterGeo, gutter, { parent: lane, x: s * (L.half + 0.75), y: 0.15, z: mid, cast: false, receive: true });
        kit.mesh(railGeo, kit.neon(s < 0 ? 0x22e4ff : 0xff3fa4, 1.9), { parent: lane, x: s * (L.half + 1.65), y: 0.42, z: mid, cast: false });
      });
      if (key === 'kid') {
        const tube = own(new THREE.CylinderGeometry(0.34, 0.34, len, 16));
        const post = own(new THREE.CylinderGeometry(0.17, 0.2, 1, 10));
        [-1, 1].forEach((s) => {
          const b = kit.mesh(tube, kit.toy(0x8dff4a, { rough: 0.15, emissive: 0x4ad01a, glow: 0.9 }), { parent: lane, x: s * (L.half + 0.15), y: 1.5, z: mid });
          b.rotation.x = Math.PI / 2;
          for (let z = L.start - 1; z > L.start - len; z -= 4.4) kit.mesh(post, kit.toy(0xffffff, { rough: 0.3 }), { parent: lane, x: s * (L.half + 0.15), y: 0.9, z });
        });
      }
      // Foul line and aiming arrows.
      kit.mesh(own(new THREE.BoxGeometry(L.half * 2, 0.05, 0.3)), kit.neon(0xff3d4f, 1.5), { parent: lane, y: 0.62, z: L.start - 0.4, cast: false });
      const arrow = new THREE.Shape();
      arrow.moveTo(0, 0.9); arrow.lineTo(-0.32, -0.3); arrow.lineTo(0, -0.05); arrow.lineTo(0.32, -0.3); arrow.closePath();
      const arrowGeo = own(new THREE.ShapeGeometry(arrow));
      [-2, -1, 0, 1, 2].forEach((i) => {
        const a = kit.mesh(arrowGeo, kit.neon(0x7a1fd0, 1.1), { parent: lane, x: i * L.half * 0.3, y: 0.625, z: L.start - 5.5 - (2 - Math.abs(i)) * 1.1, cast: false });
        a.rotation.x = -Math.PI / 2;
      });
      // Pin pit: a neon sunburst backstop.
      const back = new THREE.Group();
      back.position.set(0, 0, L.pin - 8.8);
      lane.add(back);
      const W = L.half * 2 + 4.4;
      kit.mesh(own(new THREE.BoxGeometry(W, 2.6, 0.8)), kit.toy(0x241c6b, { rough: 0.3 }), { parent: back, y: 1.3, receive: true });
      kit.mesh(own(new THREE.BoxGeometry(W, 0.28, 0.9)), kit.neon(0xffc82e, 2), { parent: back, y: 2.7, cast: false });
      [4.4, 5.8].forEach((r, i) => kit.mesh(own(new THREE.TorusGeometry(r, 0.2, 8, 64, Math.PI)), kit.neon(i ? 0xff3fa4 : 0x22e4ff, 1.8), { parent: back, y: 2.75, cast: false }));
      const big = kit.mesh(own(kit.puffy(kit.starShape(1.9, 0.9), 0.4, 0.3)), kit.toy(0xffc82e, { rough: 0.2, emissive: 0xc07a00, glow: 0.8 }), { parent: back, y: 5.3, cast: false });
      back.userData.star = big;
      lane.userData.star = big;
      lane.visible = false;
      group.add(lane);
      return lane;
    }

    // ---- pins with faces
    const profile = [[0.001, 0], [0.46, 0], [0.62, 0.35], [0.7, 0.85], [0.64, 1.35], [0.42, 1.85], [0.3, 2.2], [0.3, 2.45], [0.43, 2.8], [0.44, 3.05], [0.32, 3.3], [0.001, 3.4]];
    const curve = new THREE.SplineCurve(profile.map(([x, y]) => new THREE.Vector2(x, y)));
    const pinGeo = own(new THREE.LatheGeometry(curve.getPoints(80).map((p) => new THREE.Vector2(Math.max(0.001, p.x), p.y)), 32));
    {
      const pos = pinGeo.attributes.position;
      const cols = [];
      const white = new THREE.Color(0xfbfcff);
      const red = new THREE.Color(0xff2f52);
      for (let i = 0; i < pos.count; i += 1) {
        const y = pos.getY(i);
        const c = (y > 1.98 && y < 2.18) || (y > 2.3 && y < 2.48) ? red : white;
        cols.push(c.r, c.g, c.b);
      }
      pinGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    }
    const pinMat = own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, emissive: 0x30344a, emissiveIntensity: 0.55 }));
    const smileGeo = own(new THREE.TorusGeometry(0.17, 0.035, 8, 20, Math.PI));
    smileGeo.rotateZ(Math.PI);
    const ink = kit.toy(0x181230, { rough: 0.2 });
    const pins = PIN_X.map(() => {
      const holder = new THREE.Group(); // position on the deck
      const tumble = new THREE.Group(); // rotates about the pin's middle
      tumble.position.y = 1.6;
      holder.add(tumble);
      kit.mesh(pinGeo, pinMat, { parent: tumble, y: -1.6 });
      const eyes = [-1, 1].map((s) => {
        const e = new THREE.Group();
        e.position.set(s * 0.19, -0.5 , 0.64);
        kit.ball(0.14, kit.toy(0xffffff, { rough: 0.1, emissive: 0x8890a8, glow: 0.4 }), { parent: e, cast: false });
        const pupil = kit.ball(0.085, ink, { parent: e, z: 0.11, cast: false });
        e.userData.pupil = pupil;
        tumble.add(e);
        return e;
      });
      const smile = kit.mesh(smileGeo, ink, { parent: tumble, y: -0.78, z: 0.69, cast: false });
      const oh = kit.ball(0.13, ink, { parent: tumble, y: -0.9, z: 0.64, cast: false });
      oh.scale.set(1, 1.25, 0.5);
      oh.visible = false;
      const shadow = kit.blobShadow(1.9, 0.5);
      shadow.position.y = 0.02;
      holder.add(shadow);
      group.add(holder);
      return { holder, tumble, eyes, smile, oh, shadow, fall: null, up: true, drop: 0 };
    });

    // ---- the bowling ball
    const ballTex = kit.canvasTexture('bowlball', 256, 128, (g) => {
      g.fillStyle = '#1d6bff'; g.fillRect(0, 0, 256, 128);
      ['#22e4ff', '#8b5cf6', '#ff3fa4'].forEach((c, k) => {
        g.strokeStyle = c; g.lineWidth = 14 - k * 2; g.beginPath();
        for (let x = 0; x <= 256; x += 8) {
          const y = 30 + k * 34 + Math.sin((x / 256) * Math.PI * 4 + k) * 20;
          if (x) g.lineTo(x, y); else g.moveTo(x, y);
        }
        g.stroke();
      });
    });
    const bowl = kit.ball(BALL_R, own(new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.06, metalness: 0.25, emissive: 0xffffff, emissiveMap: ballTex, emissiveIntensity: 0.28 })), { parent: group });
    bowl.visible = false;
    const bowlGlow = kit.halo(0x22a8ff, 5, 0.5);
    bowl.add(bowlGlow);

    const pip = root.ShotLabKids3DCast.penguin(kit);
    pip.group.scale.setScalar(1.15);
    group.add(pip.group);
    const pipStand = kit.mesh(own(new THREE.CylinderGeometry(1.9, 2.2, 0.6, 32)), kit.toy(0x8b5cf6, { rough: 0.25 }), { parent: group, y: 0.3, receive: true });

    let key = 'kid';
    let excited = 0;
    const axis = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const lean = new THREE.Quaternion();
    const roll = new THREE.Quaternion();

    const pinPosition = (i, L) => ({ x: PIN_X[i] * L.sx, z: L.pin - PIN_ROW[i] * L.sz });

    function setLane(next) {
      key = next === 'adult' ? 'adult' : 'kid';
      if (!lanes[key]) lanes[key] = buildLane(key);
      Object.entries(lanes).forEach(([k, l]) => { l.visible = k === key; });
      const L = LANES[key];
      pip.group.position.set(L.half + 4.6, 0.6, L.pin + 2.5);
      pip.group.rotation.y = -0.45;
      pipStand.position.set(L.half + 4.6, 0.3, L.pin + 2.5);
      scene.home = key === 'kid'
        ? { pos: [0, 12.4, 10.5], look: [0, 2.2, -20], fov: 44 }
        : { pos: [0, 12, 10], look: [0, 1.5, -24], fov: 42 };
      env.director.bay(scene.home);
    }

    function standPin(i, up, { drop = false } = {}) {
      const p = pins[i];
      const L = LANES[key];
      const at = pinPosition(i, L);
      p.fall = null;
      p.up = up;
      p.holder.visible = up;
      p.holder.position.set(at.x, FLOOR, at.z);
      p.holder.scale.setScalar(L.scale);
      p.tumble.position.set(0, 1.6, 0);
      p.tumble.rotation.set(0, 0, 0);
      p.tumble.quaternion.identity();
      p.shadow.visible = true;
      p.smile.visible = true;
      p.oh.visible = false;
      p.drop = drop && up ? 0.5 + PIN_ROW[i] * 0.07 : 0;
      if (p.drop) p.holder.position.y = FLOOR + 9;
    }

    const setRack = (up, opts) => up.forEach((u, i) => standPin(i, u, opts));

    /** Topple the pins the rules knocked, in the order they would take each other out. */
    function knockDown(knocked, lineX) {
      const L = LANES[key];
      const spots = PIN_X.map((_, i) => pinPosition(i, L));
      root.ShotLabKids3DPins.chain(spots, knocked, lineX * L.sx, { ballReach: BALL_R + 0.6 * L.scale }).forEach((k, n) => {
        const p = pins[k.i];
        if (!p.holder.visible) return;
        const byBall = k.from < 0;
        const vary = ((k.i * 7) % 10) / 10;
        p.fall = {
          delay: k.at,
          t: 0,
          n,
          dir: { x: k.dirX, z: k.dirZ },
          angle: 0.05,
          spin: byBall ? 7 : 4.2 + vary,
          speed: byBall ? 8 + vary * 3 : 3.5 + vary * 2.5,
          hop: byBall ? 7.5 + vary * 2 : 1.5 + vary * 3,
          height: 0,
          twist: (vary - 0.5) * (byBall ? 9 : 4),
        };
      });
    }

    const scene = {
      group,
      mascot: pip,
      home: null,
      thumb: { pos: [4.2, 6.2, -12], look: [0.6, 2.2, -24], fov: 44 },
      sync(state) {
        const changed = (state.lane === 'adult' ? 'adult' : 'kid') !== key;
        setLane(state.lane);
        // Only touch pins that differ, so a fresh rack that is still dropping in keeps falling.
        (state.done ? Array(10).fill(true) : state.pins).forEach((up, i) => {
          if (changed || pins[i].holder.visible !== up || pins[i].fall) standPin(i, up);
        });
        bowl.visible = false;
      },
      play(ev, tl, shots) {
        setLane(ev.lane);
        const L = LANES[key];
        setRack(ev.pinsBefore);
        const dir = ev.gutter ? Math.sign(ev.lineX) : 0;
        const startX = ev.gutter ? dir * 1.2 : ev.flight.lateral * 1.2;
        const entry = new THREE.Vector3(startX, FLOOR + BALL_R, L.start - 1.2);
        const T = shots.fire(tl, ev, entry, { short: true });
        const endX = ev.gutter ? dir * (L.half + 0.75) : ev.lineX * L.sx;
        const rollTime = (key === 'kid' ? 0.95 : 1.15) - ev.flight.power * 0.2;
        tl.at(0, () => { bowl.visible = false; pip.react('ready', T + rollTime); });
        tl.at(T, ({ flushing }) => {
          bowl.visible = true;
          bowl.position.copy(entry);
          fx.burst(entry, { count: 60, colors: [0x22e4ff, 0xffffff, 0xff3fa4], speed: 9, life: 0.6 });
          fx.ring(new THREE.Vector3(entry.x, FLOOR + 0.1, entry.z), 0x22e4ff, { to: 5 });
          if (!flushing) env.sfx('roll');
          env.director.follow(() => ({ x: bowl.position.x * 0.4, y: 3.4, z: Math.max(L.pin + 4, bowl.position.z) }));
        });
        tl.tween(T, rollTime, (u) => {
          const x = ev.gutter
            ? startX + (endX - startX) * Math.min(1, u * 2.4)
            : startX + (endX - startX) * u + Math.sin(Math.PI * u) * ev.dir * 0.5;
          const grow = Math.min(1, u * 6);
          bowl.scale.setScalar(0.35 + 0.65 * TL.Ease.outBack(grow));
          bowl.position.set(x, (ev.gutter ? 0.2 : FLOOR) + BALL_R * bowl.scale.x, entry.z + (L.pin + 0.4 - entry.z) * u);
          bowl.rotation.x -= 0.22;
          if (Math.random() < 0.8) fx.spark(x, FLOOR + 0.3, bowl.position.z + 0.6, (Math.random() - 0.5) * 2, 1 + Math.random(), 2, 0x36c8ff, 0.9, 0.35, 0, 1.4);
        }, TL.Ease.linear);
        const hitAt = T + rollTime;
        tl.at(hitAt, ({ flushing }) => {
          knockDown(ev.knocked, ev.lineX);
          const at = new THREE.Vector3(endX, FLOOR + 2, L.pin);
          env.director.hero({ pos: [key === 'kid' ? 3.4 : 2.6, 9.6, L.pin + 20], look: [2.2, 2.6, L.pin - 2], fov: 48 }, ev.after.done ? 3 : 2.4);
          if (ev.knocked.length) {
            fx.burst(at, { count: 90, colors: [0xffffff, 0xffc82e, 0xff3f6a], speed: 14, life: 0.8, gravity: 10 });
            fx.ring(new THREE.Vector3(endX, FLOOR + 0.1, L.pin), 0xffc82e, { to: 9 });
            if (!flushing) env.sfx('pins');
            excited = 1;
          }
          if (!ev.gutter) pip.react(ev.label ? 'dance' : 'cheer', ev.label ? 2.6 : 1.9);
          else pip.react('giggle', 1);
        });
        tl.tween(hitAt, 0.5, (u) => {
          bowl.position.z = L.pin + 0.4 - u * 7.5;
          bowl.rotation.x -= 0.18;
          if (u >= 1) bowl.visible = false;
        });
        tl.at(hitAt + 0.35, ({ flushing }) => {
          env.celebrate(ev, new THREE.Vector3(0, FLOOR + 5, L.pin + 1), { flushing, quiet: ev.gutter });
          if (ev.label === 'Strike') fx.confettiBurst(new THREE.Vector3(0, 11, L.pin + 2), { count: 220 });
        });
        if (ev.after.done) tl.at(hitAt + 2.5, () => setRack(Array(10).fill(true), { drop: true }));
      },
      update(t, dt, ball) {
        excited = Math.max(0, excited - dt * 0.6);
        const target = bowl.visible ? bowl.position : ball;
        pins.forEach((p, i) => {
          if (!p.holder.visible) return;
          if (p.drop > 0) {
            p.drop -= dt;
            const u = 1 - Math.max(0, p.drop) / (0.5 + PIN_ROW[i] * 0.07);
            p.holder.position.y = FLOOR + 9 * (1 - TL.Ease.outBounce(u));
            return;
          }
          const f = p.fall;
          if (f) {
            if (f.delay > 0) {
              f.delay -= dt;
              return;
            }
            f.t += dt;
            p.shadow.visible = false;
            p.smile.visible = false;
            p.oh.visible = true;
            // Topples about its foot the way it was pushed, faster the further it leans, and slides on.
            f.spin += Math.sin(f.angle) * 16 * dt;
            f.angle += f.spin * dt;
            const FLAT = Math.PI / 2;
            if (f.angle > FLAT) {
              f.angle = FLAT;
              f.spin = f.spin > 2.5 ? -f.spin * 0.3 : 0;
              f.speed *= 0.85;
            }
            f.hop -= 24 * dt;
            f.height = Math.max(0, f.height + f.hop * dt);
            if (f.height === 0 && f.hop < 0) f.hop = f.hop < -4 ? -f.hop * 0.3 : 0;
            f.speed *= Math.exp(-1.7 * dt);
            p.holder.position.x += f.dir.x * f.speed * dt;
            p.holder.position.z += f.dir.z * f.speed * dt;
            axis.set(f.dir.z, 0, -f.dir.x).normalize();
            lean.setFromAxisAngle(axis, f.angle);
            roll.setFromAxisAngle(up, f.twist * Math.min(0.9, f.t));
            p.tumble.quaternion.multiplyQuaternions(lean, roll);
            // The middle of the pin swings down around its foot; lying flat it rests on its belly.
            p.tumble.position.set(f.dir.x * Math.sin(f.angle) * 1.6, 0.7 + Math.cos(f.angle) * 0.9 + f.height, f.dir.z * Math.sin(f.angle) * 1.6);
            const gone = (f.t - 1.35) / 0.4;
            if (gone > 0) p.holder.scale.setScalar(Math.max(0.001, LANES[key].scale * (1 - gone)));
            if (gone >= 1) { p.holder.visible = false; p.fall = null; p.up = false; }
            return;
          }
          // Standing pins breathe, sway and watch the ball.
          const wobble = target ? Math.max(0, 1 - Math.abs(target.z - p.holder.position.z) / 12) : 0;
          p.tumble.rotation.z = Math.sin(t * 2.2 + i * 1.7) * 0.025 + Math.sin(t * 26 + i) * 0.05 * wobble;
          p.tumble.position.y = 1.6 + Math.max(0, Math.sin(t * 3 + i * 0.9)) * 0.06 + excited * Math.abs(Math.sin(t * 9 + i)) * 0.4;
          const worried = wobble > 0.35;
          p.smile.visible = !worried;
          p.oh.visible = worried;
          const blink = ((t + i * 0.43) % 3.1) < 0.12 ? 0.15 : 1;
          p.eyes.forEach((e) => {
            e.scale.y = blink;
            const dx = target ? Math.max(-0.05, Math.min(0.05, (target.x - p.holder.position.x) * 0.02)) : Math.sin(t * 0.7 + i) * 0.035;
            e.userData.pupil.position.x = dx;
            e.userData.pupil.position.y = target ? -0.035 : 0;
          });
        });
        Object.values(lanes).forEach((l) => { l.userData.star.rotation.y = Math.sin(t * 1.2) * 0.4; l.userData.star.scale.setScalar(1 + excited * 0.35 + Math.sin(t * 3) * 0.03); });
        pip.watch(target);
        pip.update(t, dt);
        pip.group.position.y = 0.6;
      },
      idleSparkle: () => new THREE.Vector3((Math.random() - 0.5) * 16, 4 + Math.random() * 6, LANES[key].pin - 6),
      dispose() { root.ShotLabKids3DKit.disposeOwned(group, owned); },
    };
    setLane('kid');
    setRack(Array(10).fill(true));
    return scene;
  }

  const scenes = root.ShotLabKids3DScenes || (root.ShotLabKids3DScenes = {});
  scenes.bowling = create;
})(typeof window !== 'undefined' ? window : globalThis);
