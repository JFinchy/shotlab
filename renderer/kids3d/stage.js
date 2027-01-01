/**
 * Kids Zone 3D stage: owns the WebGL canvas, the frame loop, the ball flights, the picture-first HUD and
 * the game picker. It only draws: scores, turns and game state arrive from the app as a model plus one
 * event per shot (see events.js). Exposes `window.ShotLabKids3D`.
 */
(function (root) {
  'use strict';

  const need = () => root.THREE && root.ShotLabKids3DKit && root.ShotLabKids3DScenes && root.ShotLabKids3DEvents;

  let webgl = null;
  function isAvailable() {
    if (!need() || typeof document === 'undefined') return false;
    if (webgl !== true) {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        webgl = Boolean(gl);
        gl?.getExtension('WEBGL_lose_context')?.loseContext();
      } catch {
        webgl = false;
      }
    }
    return webgl;
  }

  // Pictures rendered from the models are kept between visits to the Kids Zone.
  const avatarUrls = new Map();
  const thumbs = new Map();

  const el = (tag, cls, parent, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  };

  // Behind the picker: out over the range, with the targets and the city.
  const PICKER_VIEW = { pos: [0, 17, -4], look: [0, 4, -60], fov: 54 };

  /** A start that fails (no WebGL after all) leaves nothing on the page. */
  function create(opts) {
    const made = {};
    try {
      return build(opts, made);
    } catch (err) {
      try { made.renderer?.dispose(); made.renderer?.forceContextLoss(); } catch {}
      made.host?.remove();
      throw err;
    }
  }

  function build(opts, made) {
    const THREE = root.THREE;
    const TL = root.ShotLabKids3DTimeline;
    const Quality = root.ShotLabKids3DQuality;
    const EV = root.ShotLabKids3DEvents;
    const Cast = root.ShotLabKids3DCast;
    const { DECK_Y, TEE } = root.ShotLabKids3DRange;
    const reducedQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const reducedMotion = Boolean(reducedQuery?.matches);

    // ------------------------------------------------------------ DOM
    const host = el('div', 'k3', document.body);
    host.id = 'kids-stage';
    made.host = host;
    const canvas = el('canvas', 'k3-canvas', host);
    const hud = el('div', 'k3-hud', host);
    const who = el('div', 'k3-who', hud);
    const whoFace = el('img', 'k3-who-face', who);
    whoFace.alt = '';
    const whoName = el('div', 'k3-who-name', who);
    const score = el('div', 'k3-score', hud);
    const starChip = el('div', 'k3-chip', score);
    const starIcon = el('img', 'k3-chip-icon', starChip);
    const starNum = el('span', 'k3-chip-num', starChip, '0');
    const trophyChip = el('div', 'k3-chip', score);
    const trophyIcon = el('img', 'k3-chip-icon', trophyChip);
    const trophyNum = el('span', 'k3-chip-num', trophyChip, '0');
    const word = el('div', 'k3-word', hud);
    word.setAttribute('aria-live', 'polite');
    const progress = el('div', 'k3-progress', hud);
    const roster = el('div', 'k3-roster', hud);
    const parent = el('div', 'k3-parent', hud);
    const button = (host_, cls, label, title, onClick) => {
      const b = el('button', cls, host_, label);
      b.type = 'button';
      b.title = title;
      b.setAttribute('aria-label', title);
      b.addEventListener('click', () => { b.blur(); onClick(); });
      return b;
    };
    button(parent, 'k3-pbtn', '\u{1F3E0}', 'Pick another game', () => showPicker());
    button(parent, 'k3-pbtn', '+1', 'Nice hit (Space)', () => opts.onHit('hit'));
    button(parent, 'k3-pbtn', '+2', 'Super hit (Shift+Space)', () => opts.onHit('super'));
    const gear = button(parent, 'k3-pbtn', '\u2699\uFE0F', 'Grown-up controls', () => opts.onDrawer());
    const gearDot = el('span', 'k3-dot', gear);
    opts.bindExit(button(parent, 'k3-pbtn', '\u2715', 'Hold to leave Kids Zone (Esc)', () => {}));

    const picker = el('div', 'k3-picker', host);
    el('h2', 'k3-title', picker, 'Pick a game!');
    const cards = el('div', 'k3-cards', picker);
    const pickerRoster = el('div', 'k3-roster k3-roster-big', picker);
    const pickerParent = el('div', 'k3-parent', picker);
    const pGear = button(pickerParent, 'k3-pbtn', '\u2699\uFE0F', 'Grown-up controls', () => opts.onDrawer());
    const pGearDot = el('span', 'k3-dot', pGear);
    opts.bindExit(button(pickerParent, 'k3-pbtn', '\u2715', 'Hold to leave Kids Zone (Esc)', () => {}));

    // ------------------------------------------------------------ renderer
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
    made.renderer = renderer;
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.info.autoReset = false;

    const kit = root.ShotLabKids3DKit.createKit(THREE, renderer);
    const scene = new THREE.Scene();
    scene.environment = kit.envMap;
    scene.environmentIntensity = 0.55;
    const camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.5, 700);

    const hemi = new THREE.HemisphereLight(0x9fb4ff, 0x24104a, 0.85);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff0dc, 2.1);
    key.position.set(-14, 30, 8);
    key.target.position.set(0, 0, -22);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -22, right: 22, top: 24, bottom: -18, near: 5, far: 90 });
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.05;
    key.shadow.radius = 4;
    scene.add(key, key.target);
    const rimL = new THREE.DirectionalLight(0x2fd8ff, 1.5);
    rimL.position.set(-26, 14, -40);
    rimL.target.position.set(0, 2, -20);
    const rimR = new THREE.DirectionalLight(0xff3fa4, 1.6);
    rimR.position.set(26, 12, -38);
    rimR.target.position.set(0, 2, -20);
    scene.add(rimL, rimL.target, rimR, rimR.target);

    const range = root.ShotLabKids3DRange.createRange(kit, scene, { reducedMotion, lights: { hemi, key, rimL, rimR } });
    const fx = root.ShotLabKids3DParticles.createEffects(kit, scene, { reducedMotion });
    const director = root.ShotLabKids3DCamera.createDirector({ reducedMotion });
    const post = root.ShotLabKids3DPost.createPost(THREE, renderer);
    const acts = new TL.Acts();

    // ------------------------------------------------------------ balls
    const ballMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, emissive: 0xbfe8ff, emissiveIntensity: 0.75 });
    const balls = Array.from({ length: 4 }, () => {
      const mesh = new THREE.Mesh(kit.sphere(0.56), ballMat);
      mesh.castShadow = true;
      mesh.visible = false;
      const glow = kit.halo(0x7fe4ff, 3, 0.75);
      mesh.add(glow);
      scene.add(mesh);
      return { mesh, glow, last: new THREE.Vector3() };
    });
    const teeBall = new THREE.Mesh(kit.sphere(0.3), ballMat);
    teeBall.position.set(TEE.x, TEE.y + 0.18, TEE.z);
    scene.add(teeBall);
    const teeGlow = kit.halo(0x7fe4ff, 1.6, 0.35);
    teeBall.add(teeGlow);
    // Where a grown-up's shot is: a shadow on the ground under the ball, and a ring where it will land.
    const ballShadow = kit.blobShadow(2.6, 0.7);
    ballShadow.visible = false;
    scene.add(ballShadow);
    const markerGeo = new THREE.TorusGeometry(1, 0.11, 8, 48);
    const marker = new THREE.Group();
    const markerMat = kit.neon(0xffffff, 1.5, { opacity: 0.9 });
    marker.add(new THREE.Mesh(markerGeo, markerMat), new THREE.Mesh(markerGeo, markerMat));
    marker.children[1].scale.setScalar(0.5);
    marker.visible = false;
    scene.add(marker);
    let tracked = false; // the ball in the air is a grown-up's
    let ballIndex = 0;
    let flying = null;
    let teeEmptyUntil = 0;

    const TRAILS = { nice: [0x7fe4ff, 0xffffff], great: [0xffc82e, 0xff7a1f], mega: [0xff3fa4, 0xffc82e, 0x22e4ff, 0x8dff4a] };

    const shots = {
      /** Send a ball from the tee to `to`; returns the arrival time within the act. */
      fire(tl, ev, to, { bounce = false, short = false } = {}) {
        const b = balls[ballIndex];
        ballIndex = (ballIndex + 1) % balls.length;
        const plan = ev.flight;
        // A grown-up's shot flies a little longer and higher, slow enough to follow all the way down.
        const grown = ev.kind === 'adult';
        const T = Math.round(EV.flightSeconds(plan) * (short ? 0.78 : 1) * (grown ? 1.5 : 1) * 100) / 100;
        const lift = grown && !plan.rolling && !short ? 3.5 : 0;
        const from = { x: TEE.x, y: TEE.y + 0.18, z: TEE.z };
        const colors = TRAILS[plan.tier] || TRAILS.nice;
        const at = new THREE.Vector3(from.x, from.y, from.z);
        tl.at(0, ({ flushing }) => {
          b.mesh.visible = true;
          b.mesh.scale.setScalar(1);
          b.mesh.position.copy(at);
          b.last.copy(at);
          b.glow.material.color.set(colors[0]);
          flying = b;
          tracked = grown;
          marker.visible = grown && !flushing;
          marker.position.set(to.x, Math.max(0.35, to.y), to.z);
          teeEmptyUntil = clock + T + 0.4;
          if (flushing) return;
          // The instant "you did it": well inside 300 ms of the hit.
          fx.burst(at, { count: 55, colors: [0xffffff, ...colors], speed: 9, size: 0.55, life: 0.6 });
          fx.ring(new THREE.Vector3(TEE.x, DECK_Y + 0.25, TEE.z), colors[0], { from: 0.3, to: 4.5, dur: 0.6 });
          range.celebrate(0.35 + plan.power * 0.3);
          sfx(plan.tier === 'mega' ? 'hitBig' : 'hit');
          director.follow(() => b.mesh.position, grown ? { target: to, linger: 0.55 } : null);
        });
        tl.tween(0, T, (u) => {
          const p = EV.flightPoint(plan, from, to, u);
          p.y += Math.sin(Math.PI * u) * lift;
          b.mesh.position.set(p.x, p.y, p.z);
          b.mesh.rotation.x -= 0.4;
          b.mesh.scale.setScalar(1 + Math.sin(Math.PI * u) * 0.35 * plan.power);
          // Comet tail: fill the gap since the last frame. A grown-up's is thin, with dots that stay behind
          // to show the whole path.
          const steps = reducedMotion ? 2 : grown ? 3 : 6;
          if (grown && Math.floor(u * 22) !== Math.floor((u - 0.02) * 22)) fx.spark(p.x, p.y, p.z, 0, 0, 0, 0xffffff, 0.5, T + 0.9 - u * T, 0, 1.2);
          for (let i = 0; i < steps; i += 1) {
            const k = i / steps;
            fx.spark(b.last.x + (p.x - b.last.x) * k, b.last.y + (p.y - b.last.y) * k, b.last.z + (p.z - b.last.z) * k,
              (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8,
              colors[i % colors.length], 0.35 + plan.power * 0.35, 0.3 + plan.power * 0.25, 0, 1.15);
          }
          if (plan.rolling && p.y < 0.6 && Math.abs(b.last.y - p.y) > 0.02) {
            fx.burst({ x: p.x, y: 0.3, z: p.z }, { count: 5, colors, speed: 4, size: 0.45, life: 0.45, gravity: 10, up: 3 });
          }
          b.last.set(p.x, p.y, p.z);
        });
        tl.at(T, ({ flushing }) => {
          marker.visible = false;
          if (grown && !flushing) {
            // "It landed there."
            fx.ring(to, 0xffffff, { from: 0.5, to: 6, dur: 0.7, flat: to.y < 2.5, power: 1.4 });
            fx.burst(to, { count: 30, colors: [0xffffff, colors[0]], speed: 8, life: 0.7, gravity: 10 });
          }
          if (bounce) return;
          b.mesh.visible = false;
          if (flying === b) flying = null;
        });
        if (bounce) {
          tl.tween(T, 0.8, (u) => {
            b.mesh.position.set(to.x + u * (plan.lateral >= 0 ? 3.5 : -3.5), Math.max(1.3, to.y + Math.sin(u * Math.PI) * 3 - u * u * (to.y - 1.3)), to.z + u * 4);
            b.mesh.scale.setScalar(Math.max(0.001, u > 0.75 ? (1 - u) * 4 : 1));
            if (u >= 1) { b.mesh.visible = false; if (flying === b) flying = null; }
          });
        }
        return T;
      },
    };

    // ------------------------------------------------------------ state
    let model = null;
    let game = null;
    let gameId = null;
    let screen = 'picker';
    let clock = 0;
    let idle = 0;
    let frame = 0;
    let raf = 0;
    let disposed = false;
    let manual = false;
    let pendingStars = 0;
    let pendingTrophies = 0;
    let wordTimer = 0;
    let acting = null;
    let quality = 0;
    let slow = 0;
    let sparkleIn = 0;
    const times = [];

    const sfx = (name) => { if (model?.soundOn !== false) opts.sfx?.(name); };

    // ------------------------------------------------------------ trophy
    const trophy = new THREE.Group();
    {
      const gold = kit.toy(0xffc21f, { rough: 0.18, metal: 0.5, emissive: 0x9a5c00, glow: 0.6 });
      const cup = [[0.001, 0], [0.9, 0], [0.9, 0.22], [0.34, 0.4], [0.24, 1.0], [0.55, 1.25], [1.05, 1.75], [1.2, 2.7], [1.08, 2.72], [0.9, 1.95], [0.001, 1.6]];
      const cupGeo = new THREE.LatheGeometry(cup.map(([x, y]) => new THREE.Vector2(x, y)), 40);
      cupGeo.userData.shared = false;
      kit.mesh(cupGeo, gold, { parent: trophy, y: -1.4, cast: false });
      const handle = new THREE.TorusGeometry(0.6, 0.13, 10, 28, Math.PI);
      [-1, 1].forEach((s) => {
        const h = kit.mesh(handle, gold, { parent: trophy, x: s * 1.13, y: 0.72, cast: false });
        h.rotation.z = -s * Math.PI / 2;
      });
      const badge = kit.mesh(kit.star(), kit.neon(0xffffff, 1.4), { parent: trophy, y: 0.75, z: 1.15, cast: false });
      badge.scale.setScalar(0.4);
      const halo = kit.halo(0xffd45a, 7, 0.28);
      halo.position.z = -1.5;
      trophy.add(halo);
      trophy.userData.geos = [cupGeo, handle];
      trophy.visible = false;
      scene.add(trophy);
    }
    let trophyT = -1;

    const probe = new THREE.Vector3();
    const faceAt = {};
    const faceList = [];
    /** World point that appears at normalised screen position (x, y in -1..1), `dist` from the camera. */
    function screenPoint(x, y, dist, out = new THREE.Vector3()) {
      probe.set(x, y, 0.5).unproject(camera).sub(camera.position).normalize();
      return out.copy(camera.position).addScaledVector(probe, dist);
    }

    // ------------------------------------------------------------ celebration
    function showWord(text, tone = 'great', seconds = 2.3) {
      word.textContent = text;
      word.className = `k3-word k3-word-${tone}`;
      void word.offsetWidth; // restart the pop animation
      word.classList.add('show');
      wordTimer = seconds;
    }

    function paintScore() {
      if (!model) return;
      const stars = Math.max(0, (model.stars || 0) - pendingStars);
      const cups = Math.max(0, (model.trophies || 0) - pendingTrophies);
      if (starNum.textContent !== String(stars)) {
        starNum.textContent = String(stars);
        starChip.classList.remove('bump');
        void starChip.offsetWidth;
        starChip.classList.add('bump');
      }
      trophyNum.textContent = String(cups);
    }

    function celebrate(ev, at, { flushing = false, quiet = false } = {}) {
      const stars = Math.max(1, ev.stars || 1);
      const settle = (n) => { pendingStars = Math.max(0, pendingStars - n); paintScore(); };
      if (ev.trophy) { pendingTrophies = Math.max(0, pendingTrophies - 1); }
      showWord(ev.word, quiet ? 'soft' : ev.tier === 'mega' || ev.trophy ? 'mega' : ev.tier);
      if (flushing) { settle(stars); return; }
      opts.speak?.(ev.headline);
      range.celebrate(ev.tier === 'mega' || ev.trophy ? 1 : 0.6);
      const face = game?.mascot?.faceSphere?.(faceAt) || null;
      // If the moment is the character's, frame them: light from behind, confetti and stars from both sides.
      const close = face && Math.hypot(at.x - face.x, at.y - face.y) < face.r * 3;
      const back = at.clone();
      back.z = (close ? Math.min(at.z, face.z) : at.z) - 4;
      const side = (s) => (close ? new THREE.Vector3(face.x + s * (face.r + 3), face.y - face.r, face.z - 0.5) : at.clone().setX(at.x + s * 3));
      if (!quiet) {
        const colors = [0xffc82e, 0xff3fa4, 0x22e4ff, 0xffffff];
        fx.burst(back, { count: ev.tier === 'nice' ? 50 : 90, colors, speed: ev.tier === 'nice' ? 10 : 16, size: 0.55, life: 1.1, power: 1.2 });
        if (ev.tier !== 'nice' || ev.trophy) {
          const count = ev.tier === 'mega' || ev.trophy ? 110 : 45;
          fx.confettiBurst(side(-1), { count, speed: 9, up: 13 });
          fx.confettiBurst(side(1), { count, speed: 9, up: 13 });
        }
        sfx(ev.trophy ? 'fanfare' : 'chime');
      }
      const shown = Math.min(5, stars);
      const to = screenPoint(0.84, 0.82, 14);
      for (let i = 0; i < shown; i += 1) {
        const from = side(i % 2 ? -1 : 1);
        from.y += Math.floor(i / 2) * 1.2;
        fx.flyStar(from, to, { delay: 0.25 + i * 0.14, done: () => { settle(i === shown - 1 ? stars - (shown - 1) : 1); sfx('ding'); } });
      }
      if (ev.trophy) { trophyT = -0.9; paintScore(); }
    }

    const env = { kit, fx, range, director, reducedMotion, sfx, celebrate, now: () => clock };

    // ------------------------------------------------------------ pictures rendered from the 3D models
    function snapshot(w, h, draw) {
      const size = renderer.getSize(new THREE.Vector2());
      renderer.setSize(w, h, false);
      draw();
      const url = canvas.toDataURL('image/png');
      renderer.setSize(size.x, size.y, false);
      return url;
    }

    function portrait(object, { dist = 6.2, y = 0.25, size = 256, bg = null, turn = 0 } = {}) {
      const s = new THREE.Scene();
      s.environment = kit.envMap;
      s.add(new THREE.HemisphereLight(0xcfe0ff, 0x3a1a6a, 1.2));
      const l = new THREE.DirectionalLight(0xfff4e6, 2.2);
      l.position.set(-3, 5, 6);
      const r = new THREE.DirectionalLight(0x7fdcff, 1.6);
      r.position.set(5, 2, -3);
      s.add(l, r);
      s.add(object);
      object.rotation.y = turn;
      const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
      cam.position.set(0, y, dist);
      cam.lookAt(0, y, 0);
      if (bg) s.background = new THREE.Color(bg);
      const shadows = renderer.shadowMap.enabled;
      renderer.shadowMap.enabled = false;
      const url = snapshot(size, size, () => {
        renderer.setRenderTarget(null);
        renderer.setClearColor(0x000000, 0);
        renderer.clear();
        renderer.render(s, cam);
      });
      renderer.shadowMap.enabled = shadows;
      s.remove(object);
      return url;
    }

    function avatarUrl(kind) {
      let u = avatarUrls.get(kind);
      if (!u) {
        const a = Cast.avatar(kit, kind);
        u = portrait(a.group, { dist: kind === 'bunny' ? 9 : 6.6, y: kind === 'bunny' ? 0.6 : 0.2, turn: -0.12 });
        avatarUrls.set(kind, u);
      }
      return u;
    }

    function icons() {
      const one = (mesh, dist, turn = -0.35) => portrait(mesh, { dist, y: 0, size: 128, turn });
      const s = new THREE.Mesh(kit.star(), kit.toy(0xffc82e, { rough: 0.2, emissive: 0xb06a00, glow: 0.7 }));
      starIcon.src = one(s, 4.4);
      trophy.visible = true;
      const cup = trophy.clone(true);
      cup.children = cup.children.filter((c) => !c.isSprite);
      cup.position.set(0, 0, 0);
      cup.scale.setScalar(1);
      trophyIcon.src = portrait(cup, { dist: 7, y: 0, size: 128, turn: -0.3 });
      trophy.visible = false;
      starIcon.alt = 'Stars';
      trophyIcon.alt = 'Trophies';
    }

    /** Render each game's set piece once for its picker card. */
    function renderThumbs() {
      const W = 520;
      const H = 400;
      const card = root.ShotLabKids3DPost.createPost(THREE, renderer);
      card.setSize(W, H, 4);
      const cam = new THREE.PerspectiveCamera(46, W / H, 0.5, 700);
      for (const g of model.games) {
        const make = root.ShotLabKids3DScenes[g.id];
        if (!make || thumbs.has(g.id)) continue;
        const local = { ...env, director: { hero() {}, follow() {}, bay() {} } };
        const s = make(local);
        scene.add(s.group);
        range.setPlace(g.id, { instant: true });
        s.sync(EV.displayState(g.id, null));
        for (let i = 0; i < 40; i += 1) s.update(1.3 + i / 30, 1 / 30, null);
        if (s.pose) {
          fx.update(0, 500);
          s.pose();
          fx.update(0.01, 500.55);
        }
        cam.fov = s.thumb.fov;
        cam.position.set(...s.thumb.pos);
        cam.lookAt(...s.thumb.look);
        cam.updateProjectionMatrix();
        fx.setViewScale(H / (2 * Math.tan((cam.fov * Math.PI) / 360)));
        range.update(2, 0.016);
        thumbs.set(g.id, snapshot(W, H, () => card.render(scene, cam)));
        scene.remove(s.group);
        s.dispose();
        fx.update(0.01, 900);
      }
      card.dispose();
      range.setPlace(gameId || 'picker', { instant: true });
    }

    // ------------------------------------------------------------ games
    function loadGame(id) {
      if (gameId === id && game) return;
      acts.clear();
      resetShotState();
      if (game) { scene.remove(game.group); game.dispose(); game = null; }
      gameId = id;
      const make = root.ShotLabKids3DScenes[id] || root.ShotLabKids3DScenes.rocket;
      game = make(env);
      if (game.mascot) game.mascot.calm = reducedMotion;
      scene.add(game.group);
      game.sync(model.stateOf(id));
      director.bay(game.home);
      director.release();
    }

    function resetShotState() {
      game?.hush?.();
      balls.forEach((b) => { b.mesh.visible = false; });
      flying = null;
      marker.visible = false;
      acting = null;
      pendingStars = 0;
      pendingTrophies = 0;
      trophyT = -1;
      trophy.visible = false;
      word.classList.remove('show');
    }

    function showPicker() {
      acts.flush();
      resetShotState();
      screen = 'picker';
      host.classList.add('picking');
      range.setPlace('picker');
      director.bay(PICKER_VIEW);
      director.release();
      if (game) game.group.visible = false;
      idle = 0;
      paint();
    }

    function showGame(id) {
      screen = 'play';
      host.classList.remove('picking');
      loadGame(id);
      range.setPlace(id);
      game.group.visible = true;
      director.bay(game.home);
      idle = 0;
      paint();
    }

    function pick(id) {
      sfx('ding');
      opts.onPickGame(id);
      showGame(id);
    }

    // ------------------------------------------------------------ HUD
    let rosterSig = '';
    function paintRoster() {
      const players = model.players;
      const sig = JSON.stringify([players.map((p) => [p.id, p.name, p.kind]), model.upId, model.adultUpId]);
      if (sig === rosterSig) return;
      rosterSig = sig;
      [roster, pickerRoster].forEach((box) => {
        box.textContent = '';
        players.forEach((p, i) => {
          const adult = p.kind === 'adult';
          const label = adult ? `${p.name}: tap when you putt` : `${p.name}'s turn`;
          const b = button(box, `k3-face${model.upId === p.id ? ' up' : ''}${adult ? ' adult' : ''}`, '', label, () => (adult ? opts.onAdultUp(p.id) : opts.onTurn(i)));
          const kind = Cast.avatarKind(players, i);
          b.classList.add(`k3-face-${kind}`);
          const img = el('img', '', b);
          img.src = avatarUrl(kind);
          img.alt = '';
          el('span', 'k3-face-name', b, p.name);
        });
      });
    }

    function paintWho() {
      const players = model.players;
      const id = acting && acts.busy ? acting.playerId : model.upId;
      let i = players.findIndex((p) => p.id === id);
      if (i < 0) i = 0;
      const p = players[i];
      if (!p) return;
      const kind = Cast.avatarKind(players, i);
      if (whoFace.dataset.kind !== kind) { whoFace.dataset.kind = kind; whoFace.src = avatarUrl(kind); }
      const sig = `${kind}|${p.name}`;
      if (who.dataset.sig !== sig) {
        who.dataset.sig = sig;
        whoName.textContent = p.name;
        who.className = `k3-who k3-face-${kind}`;
        void who.offsetWidth;
        who.classList.add('pop');
      }
    }

    let progressSig = '';
    function paintProgress() {
      const state = model.stateOf(gameId);
      let n = 0;
      let on = 0;
      let icon = '';
      if (gameId === 'rocket') { n = 5; on = state.launches; icon = '\u{1F680}'; }
      if (gameId === 'fireworks') { n = 6; on = state.count % 6; icon = '\u2605'; }
      if (acts.busy && progressSig) return;
      const sig = `${gameId}|${on}|${n}`;
      if (sig === progressSig) return;
      progressSig = sig;
      progress.textContent = '';
      for (let i = 0; i < n; i += 1) el('span', `k3-pip${i < on ? ' on' : ''}`, progress, icon);
      progress.classList.toggle('empty', n === 0);
    }

    let cardSig = '';
    function paintCards() {
      const sig = model.games.map((g) => g.id).join() + model.activeGame;
      if (sig === cardSig) return;
      cardSig = sig;
      cards.textContent = '';
      model.games.forEach((g) => {
        const b = button(cards, `k3-card k3-card-${g.id}${g.id === model.activeGame ? ' last' : ''}`, '', g.short, () => pick(g.id));
        const img = el('img', '', b);
        img.src = thumbs.get(g.id) || '';
        img.alt = '';
        el('span', 'k3-card-name', b, g.short);
      });
    }

    function paint() {
      if (!model) return;
      paintScore();
      paintRoster();
      paintWho();
      if (gameId) paintProgress();
      paintCards();
      gearDot.hidden = model.safetyOk;
      pGearDot.hidden = model.safetyOk;
    }

    // ------------------------------------------------------------ frame loop
    function resize() {
      const w = Math.max(320, host.clientWidth);
      const h = Math.max(240, host.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.max(1, 1920 / w));
      const { scale, msaa, shadows, particles } = Quality.LEVELS[quality];
      key.castShadow = shadows;
      fx.setDensity(particles);
      // Never more than about 1440p worth of pixels, however wide the screen is.
      const fit = Math.min(1, Math.sqrt(3.7e6 / (w * h * dpr * dpr)));
      const pw = Math.round(w * dpr * scale * fit);
      const ph = Math.round(h * dpr * scale * fit);
      renderer.setSize(pw, ph, false);
      post.setSize(pw, ph, msaa);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      range.setPixelScale(ph / 1080);
    }

    function advance(dt) {
      clock += dt;
      acts.update(dt);
      if (acting && !acts.busy) {
        acting = null;
        // Settle on the authoritative state once the show is over.
        game?.sync(model.stateOf(gameId));
        pendingStars = 0;
        pendingTrophies = 0;
        paint();
        idle = 0;
      }
      if (wordTimer > 0) {
        wordTimer -= dt;
        if (wordTimer <= 0) word.classList.remove('show');
      }
      const ballPos = flying && flying.mesh.visible ? flying.mesh.position : null;
      // The next ball waits on the tee only in the bay view; in a close-up it would fill the screen.
      teeBall.visible = clock > teeEmptyUntil && screen === 'play' && director.mode === 'bay';
      teeBall.position.y = TEE.y + 0.18 + Math.max(0, 0.4 - (clock - teeEmptyUntil)) * 1.5;
      range.update(clock, dt);
      if (game && screen === 'play') game.update(clock, dt, ballPos);
      sparkleIn -= dt;
      if (sparkleIn <= 0 && game?.idleSparkle && screen === 'play') {
        sparkleIn = reducedMotion ? 1.2 : 0.22;
        const p = game.idleSparkle();
        fx.spark(p.x, p.y, p.z, 0, 0.4, 0, [0xffc82e, 0x22e4ff, 0xff7ac6][frame % 3], 0.8, 1.6, 0, 1.6);
      }
      director.update(dt);
      camera.position.set(director.pos.x, director.pos.y, director.pos.z);
      camera.lookAt(director.look.x, director.look.y, director.look.z);
      if (Math.abs(camera.fov - director.fov) > 0.01) { camera.fov = director.fov; camera.updateProjectionMatrix(); }
      camera.updateMatrixWorld();
      // A ball passing close to the camera (a hit during a close-up) shrinks instead of filling the screen.
      // Far away it grows a little, so it stays easy to spot.
      if (ballPos) flying.mesh.scale.multiplyScalar(Math.min(tracked ? 1.7 : 1.25, Math.max(0.15, camera.position.distanceTo(ballPos) / 22)));
      ballShadow.visible = Boolean(ballPos && tracked);
      if (ballShadow.visible) {
        ballShadow.position.set(ballPos.x, 0.5, ballPos.z);
        ballShadow.scale.setScalar(3.4 - Math.min(2, ballPos.y * 0.12));
      }
      // When the character is the target (its mouth, say) the ring would sit on its face: leave it out.
      marker.children.forEach((c) => { c.visible = !(marker.visible && fx.onFace(marker.position, 1.6)); });
      if (marker.visible) {
        marker.quaternion.copy(camera.quaternion);
        if (marker.position.y < 2) marker.rotation.set(-Math.PI / 2, 0, 0);
        marker.scale.setScalar(1.5 + (reducedMotion ? 0 : Math.sin(clock * 11) * 0.25));
      }
      if (trophyT > -1) {
        trophyT += dt;
        trophy.visible = trophyT >= 0 && trophyT < 2.6;
        if (trophy.visible) {
          // On whichever side the character is not.
        const face = game?.mascot?.faceSphere?.(faceAt);
        const right = face ? probe.set(face.x, face.y, face.z).project(camera).x : 0;
        screenPoint(right > 0.1 ? -0.6 : 0.6, -0.2, 15, trophy.position);
          trophy.rotation.y = reducedMotion ? -0.3 : trophyT * 3;
          const s = TL.Ease.outBack(Math.min(1, trophyT * 2.5)) * Math.min(1, (2.6 - trophyT) * 3);
          trophy.scale.setScalar(Math.max(0.001, s * 1.25));
        }
        if (trophyT >= 2.6) trophyT = -1;
      }
      paintWho();
    }

    function draw(dt) {
      const h = renderer.domElement.height;
      fx.setViewScale(h / (2 * Math.tan((camera.fov * Math.PI) / 360)));
      faceList.length = 0;
      const face = screen === 'play' && game?.mascot?.group.visible !== false ? game?.mascot?.faceSphere?.(faceAt) : null;
      if (face) faceList.push(face);
      fx.setFaces(faceList, camera);
      fx.update(dt, clock);
      renderer.info.reset();
      post.render(scene, camera);
    }

    let last = 0;
    let owed = 0;
    function tick(now) {
      raf = requestAnimationFrame(tick);
      if (manual || document.hidden) { last = now; return; }
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
      last = now;
      frame += 1;
      idle = acts.busy ? 0 : idle + dt;
      owed += dt;
      // Never above 60 fps (the simulator needs the GPU too), and 30 fps once nothing is happening.
      const step = Math.max(idle > 8 ? 1 / 30 : 1 / 60, 1 / Quality.LEVELS[quality].fps);
      if (owed < step - 0.004) return;
      const used = Math.min(0.05, owed);
      owed = 0;
      const t0 = performance.now();
      advance(used);
      draw(used);
      const cost = performance.now() - t0;
      times.push([used * 1000, cost]);
      if (times.length > 240) times.shift();
      if (idle >= 8) return;
      const next = Quality.judge({ level: quality, late: slow }, used, step);
      slow = next.late;
      if (next.level !== quality) { quality = next.level; resize(); }
    }

    /** Finish what is running without showing or sounding it, and stand the game at its real state. */
    function settleShows() {
      acts.flush();
      resetShotState();
      if (game && model) {
        game.sync(model.stateOf(gameId));
        game.synced = null;
      }
    }
    // Nothing plays while the window is hidden, and nothing is saved up to play when it comes back.
    const onVisibility = () => {
      if (disposed || !document.hidden) return;
      settleShows();
      paint();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const observer = new ResizeObserver(() => resize());
    const onKey = (ev) => {
      if (disposed || opts.isBlocked?.() || ev.metaKey || ev.ctrlKey || ev.altKey) return;
      const tag = (ev.target?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      const n = Number(ev.key);
      if (n >= 1 && model && n <= model.games.length) pick(model.games[n - 1].id);
      else if (ev.key.toLowerCase() === 'h') showPicker();
      else if (screen === 'picker' && ev.key.startsWith('Arrow')) {
        // Arrows move between the game cards (the last one played first); Enter then picks, as on any button.
        const list = [...cards.children];
        const at = list.indexOf(document.activeElement);
        const step = ev.key === 'ArrowLeft' || ev.key === 'ArrowUp' ? -1 : 1;
        const next = at < 0 ? model.games.findIndex((g) => g.id === model.activeGame) : (at + step + list.length) % list.length;
        ev.preventDefault();
        list[Math.max(0, next)]?.focus({ focusVisible: true });
      }
    };
    window.addEventListener('keydown', onKey);
    // A lost context (driver reset, sim taking the GPU) usually comes back: keep the page and rebuild when it
    // does, and only fall back to the flat view if it stays away.
    let lostTimer = 0;
    const onLost = (ev) => {
      ev.preventDefault();
      if (disposed) return;
      cancelAnimationFrame(raf);
      clearTimeout(lostTimer);
      lostTimer = setTimeout(() => { if (!disposed) opts.onFail?.(); }, 5000);
    };
    const onRestored = () => {
      clearTimeout(lostTimer);
      if (!disposed) (opts.onRestart || opts.onFail)?.();
    };
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    // ------------------------------------------------------------ public
    const api = {
      el: host,
      setModel(next) {
        const first = !model;
        model = next;
        if (first) {
          resize();
          icons();
          renderThumbs();
          resize();
          observer.observe(host);
          showPicker();
          director.cut(PICKER_VIEW);
          raf = requestAnimationFrame(tick);
        }
        if (screen === 'play' && next.activeGame !== gameId && !acts.busy) showGame(next.activeGame);
        else if (screen === 'play' && game && !acts.busy) {
          // Players or lane may have changed between shots.
          const sig = JSON.stringify(next.stateOf(gameId));
          if (sig !== game.synced) { game.synced = sig; game.sync(next.stateOf(gameId)); }
        }
        paint();
      },
      /** Animate one shot. A shot already in flight is finished at once, never dropped. */
      play(ev) {
        if (!model) return;
        if (screen !== 'play' || gameId !== ev.gameId) showGame(ev.gameId);
        const concurrent = Boolean(game.concurrent);
        const big = Boolean(ev.mega || ev.trophy || ev.burst?.finale);
        const how = TL.showPlan({ hidden: document.hidden, concurrent, big, running: acts.count, bigRunning: acts.bigCount });
        if (how === 'quiet') {
          // The app has scored it: only the score and the state change here.
          if (document.hidden) settleShows();
          else if (!acts.busy) game.sync(model.stateOf(gameId));
          paint();
          return;
        }
        const tl = acts.start({ concurrent, big });
        pendingStars += Math.max(1, ev.stars || 1);
        if (ev.trophy) pendingTrophies += 1;
        acting = ev;
        game.play(ev, tl, shots);
        tl.update(0);
        game.synced = null;
        idle = 0;
        paint();
      },
      /** Re-draw the current game from scratch (after "Reset game"). */
      reset() {
        acts.clear();
        resetShotState();
        if (game) { game.sync(model.stateOf(gameId)); director.release(); }
        paint();
      },
      showPicker,
      isPicking: () => screen === 'picker',
      setBehind(on) { host.classList.toggle('behind', Boolean(on)); },
      dispose() {
        if (disposed) return;
        disposed = true;
        if (root.ShotLabKids3D.current === api) root.ShotLabKids3D.current = null;
        cancelAnimationFrame(raf);
        observer.disconnect();
        window.removeEventListener('keydown', onKey);
        document.removeEventListener('visibilitychange', onVisibility);
        canvas.removeEventListener('webglcontextlost', onLost);
        canvas.removeEventListener('webglcontextrestored', onRestored);
        clearTimeout(lostTimer);
        acts.clear();
        if (game) { game.dispose(); game = null; }
        trophy.userData.geos.forEach((g) => g.dispose());
        range.dispose();
        fx.dispose();
        post.dispose();
        ballMat.dispose();
        markerGeo.dispose();
        key.shadow.map?.dispose();
        kit.dispose();
        // Three.js shares one geometry between all sprites, and every renderer that drew one stays hooked to
        // it: without this each closed stage (and its WebGL context) is kept for good.
        new THREE.Sprite().geometry.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        host.remove();
      },
      /** For screenshots and profiling: step the clock by hand and read counters. */
      debug: {
        manual(on) { manual = on; last = 0; },
        step(dt, { render = true } = {}) { advance(dt); if (render) draw(dt); else { fx.update(dt, clock); } },
        stats: () => ({
          calls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
          geometries: renderer.info.memory.geometries,
          textures: renderer.info.memory.textures,
          programs: renderer.info.programs?.length || 0,
          quality,
          size: [renderer.domElement.width, renderer.domElement.height],
          frames: times.slice(),
        }),
        gl: () => renderer.getContext(),
      },
    };
    root.ShotLabKids3D.current = api;
    return api;
  }

  root.ShotLabKids3D = { isAvailable, create, current: null };
})(typeof window !== 'undefined' ? window : globalThis);
