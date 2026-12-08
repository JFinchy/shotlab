'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const THREE_PATH = path.join(ROOT, 'renderer', 'vendor', 'three.bundle.min.js');
const INDEX_PATH = path.join(ROOT, 'renderer', 'index.html');

const effects = require('../renderer/links3dEffects');
const stadium = require('../renderer/courses/stadiumArena');
const golfMod = require('../renderer/golfGame');
const links3d = require('../renderer/links3d');
const range3d = require('../renderer/range3d');
const audio = require('../renderer/audio');

function loadRealThree() {
  const src = fs.readFileSync(THREE_PATH, 'utf8');
  const ctx = vm.createContext({
    window: {},
    self: {},
    globalThis: {},
    console,
    performance,
    Math,
    Float32Array,
    Uint16Array,
    Uint32Array,
    Uint8Array,
    Int32Array,
    ArrayBuffer,
    Set,
    Map,
    Array,
    Number,
    String,
    Boolean,
    Object,
  });
  ctx.window = ctx;
  ctx.self = ctx;
  ctx.globalThis = ctx;
  vm.runInContext(src, ctx);
  return ctx.THREE;
}

function makeMockElement(tag = 'div') {
  const children = [];
  const listeners = new Map();
  const classes = new Set();
  const el = {
    tagName: tag.toUpperCase(),
    className: '',
    textContent: '',
    dataset: {},
    children,
    classList: {
      add: (...cs) => cs.forEach((c) => classes.add(c)),
      remove: (...cs) => cs.forEach((c) => classes.delete(c)),
      toggle: (c, f) => {
        const next = f === undefined ? !classes.has(c) : Boolean(f);
        if (next) classes.add(c);
        else classes.delete(c);
      },
      contains: (c) => classes.has(c),
    },
    style: {},
    width: 640,
    height: 360,
    clientWidth: 640,
    clientHeight: 360,
    setAttribute() {},
    appendChild(ch) { children.push(ch); return ch; },
    addEventListener(ev, fn) { listeners.set(ev, fn); },
    removeEventListener(ev) { listeners.delete(ev); },
    getBoundingClientRect: () => ({ width: 640, height: 360 }),
    querySelectorAll: () => [],
    querySelector: () => null,
    getContext: (type) => (type === 'webgl2' ? { getExtension: () => ({ loseContext: () => {} }) } : null),
  };
  Object.defineProperty(el, 'innerHTML', {
    get: () => el._html || '',
    set: (v) => { el._html = String(v); if (v === '') children.length = 0; },
  });
  return el;
}

test('Stadium Arena module: UMD global, 3 holes, Bullseye 2x + streak, Glass Break 3D intersection & Long Drive grid', () => {
  assert.equal(stadium.holes.length, 3);
  assert.deepStrictEqual(stadium.holes.map((h) => h.id), ['stadium_bullseye', 'stadium_glass', 'stadium_longdrive']);

  // Verify browser VM UMD load
  const vmCtx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'renderer', 'courses', 'stadiumArena.js'), 'utf8'), vmCtx);
  assert.equal(vmCtx.window.ShotLabStadiumArena.holes.length, 3);

  // Verify golfGame integration
  const store = golfMod.createGolfGameStore('shotlab_stadium');
  assert.equal(store.state.courseId, 'shotlab_stadium');

  // 1. Bullseye Blitz: test swing targets active 2x bonus target + doubles points & grows multiplier
  const shot1 = store.simulateTestSwing('good');
  assert.equal(shot1.recorded, true);
  assert.equal(shot1.mode, 'stadium');
  assert.ok(shot1.stadiumHit && shot1.stadiumHit.points >= 100, `Expected >=100 bullseye bonus points, got ${JSON.stringify(shot1.stadiumHit)}`);
  assert.equal(store.state.stadium.streak, 1);

  const shot2 = store.simulateTestSwing('good');
  assert.equal(store.state.stadium.streak, 2);
  assert.equal(store.state.stadium.multiplier, 2, '2 consecutive hits should escalate combo to 2x');

  // 2. Glass Break Gauntlet: shatter all 6 panes sequentially + Rack Clear +500 Bonus!
  store.selectHole(1);
  store.resetStadiumRack();
  for (let i = 0; i < 6; i += 1) {
    const gShot = store.simulateTestSwing('good');
    assert.equal(gShot.recorded, true);
    assert.equal(gShot.stadiumHit.kind, 'glass', `Pane #${i + 1} demo should shatter window`);
    assert.equal(store.state.stadium.shatteredIds.length, i + 1);
    if (i === 5) {
      assert.equal(gShot.stadiumHit.rackClear, true, '6th shattered pane should trigger RACK CLEARED');
      assert.ok(gShot.stadiumHit.points >= 500, 'Rack clear bonus must award >= 500 pts');
    }
  }

  // 3. Long Drive Grid: good bomb scores + updates PB; slice misses grid
  store.selectHole(2);
  store.resetStadiumRack();
  const ldGood = store.simulateTestSwing('good');
  assert.equal(ldGood.stadiumHit.kind, 'longdrive');
  assert.equal(ldGood.stadiumHit.inGrid, true);
  assert.ok(store.state.stadium.bestDriveYds > 240);

  const ldMiss = store.simulateTestSwing('slice');
  assert.equal(ldMiss.stadiumHit.points, 0);
  assert.equal(store.state.stadium.streak, 0);

  // 4. Party Scramble multiplayer score tracking on Stadium
  store.setGameMode('scramble');
  store.selectHole(0);
  store.resetStadiumRack();
  store.simulateTestSwing('good');
  assert.equal(store.state.activePlayerIdx, 1, 'Stadium scramble should rotate to Player 2 after swing');
  assert.ok(store.state.stadium.playerScores.p1 > 0);
});

test('Pro Course Gameplay: 3D tree collision ricochet, Ghost Rival Match Play/Skins & Dynamic Wind/Sunday Pins', () => {
  // 1. Tree collision ricochet on Shot Shapes H3 (Tree Gate at y=60y, +-3y gap)
  const ssStore = golfMod.createGolfGameStore('shot_shapes_9');
  ssStore.selectHole(2); // Between the trees (6y gap at y=60)
  const hitGate = ssStore.simulateShapeDemo('miss');
  assert.equal(hitGate.recorded, true);
  assert.ok(hitGate.flight.collision, 'Missing the H3 tree gate must trigger 3D tree collision ricochet');
  assert.equal(hitGate.flight.collision.kind, 'trunk');
  assert.ok(hitGate.flight.collision.progressFrac > 0.1 && hitGate.flight.collision.progressFrac < 0.9);
  assert.ok(hitGate.flight.totalYds < 140, `Trunk ricochet must truncate distance cleanly, got ${hitGate.flight.totalYds}`);

  // Clean pass stays collision-free
  const passGate = ssStore.simulateShapeDemo('pass');
  assert.equal(passGate.flight.collision, null, 'Centered gate shot must have 0 tree collisions');

  // 2. Ghost Rival + Match Play + Skins modes
  const mStore = golfMod.createGolfGameStore('shotlab_links');
  mStore.setGameMode('match');
  assert.equal(mStore.state.ghostMode, 'scratch', 'Match mode should auto-enable Scratch Ghost');
  assert.ok(mStore.state.ghostFlight && mStore.state.ghostFlight.points3d.length >= 4, 'Ghost flight trajectory should exist');

  mStore.setGhostMode('tour');
  assert.equal(mStore.state.ghostFlight.mode, 'tour');

  // Hole #1 (Par 3): sink in 1 (ace) -> 1 UP against Ghost Par/Birdie
  const ace = mStore.applyShot({
    club: '8I',
    useExplicitDistance: true,
    metrics: { effectiveCarry: 137, totalYds: 137, vla: 22, ballSpeed: 118, totalSpin: 7200 },
    flight: { carryYds: 137, totalYds: 137, offlineYds: 0, apexFt: 82 },
  });
  assert.equal(ace.outcome, 'holed');
  assert.equal(mStore.state.match.holesPlayed, 1);
  assert.ok(mStore.state.match.holesUp >= 0);

  // Skins mode
  mStore.setGameMode('skins');
  assert.equal(mStore.state.match.statusText, 'AS');

  // 3. Dynamic Wind & Sunday Pins (non-mutating & pin inside green ellipse)
  const baseH1 = golfMod.LINKS_HOLES[0];
  const baseCx = baseH1.green.cx;
  const baseCy = baseH1.green.cy;
  mStore.setConditions({ windPreset: 'gale', pinPreset: 'sunday' });
  const effH1 = mStore.currentHole();
  assert.equal(effH1.windMph, 20);
  assert.equal(golfMod.classifyLandingLie(baseH1, effH1.green.cx, effH1.green.cy), 'green', 'Sunday pin must stay inside green');
  assert.ok(effH1.green.cx !== baseCx || effH1.green.cy !== baseCy, 'Sunday pin must shift pin location');
  assert.equal(baseH1.green.cx, baseCx, 'Dynamic conditions must never mutate base course object');
});

test('Next-Gen links3d + links3dEffects: 4 atmospheres, Broadcast Director cam, Stadium props, Break beads & 0 VRAM leaks', () => {
  const RealTHREE = loadRealThree();
  const createdGeos = new Set();
  const disposedGeos = new Set();
  const createdMats = new Set();
  const disposedMats = new Set();

  const origGeoDispose = RealTHREE.BufferGeometry.prototype.dispose;
  const origMatDispose = RealTHREE.Material.prototype.dispose;
  RealTHREE.BufferGeometry.prototype.dispose = function () {
    disposedGeos.add(this);
    return origGeoDispose.call(this);
  };
  RealTHREE.Material.prototype.dispose = function () {
    disposedMats.add(this);
    return origMatDispose.call(this);
  };

  function trackGeo(Ctor) {
    return class extends Ctor {
      constructor(...args) { super(...args); createdGeos.add(this); }
    };
  }
  function trackMat(Ctor) {
    return class extends Ctor {
      constructor(...args) { super(...args); createdMats.add(this); }
    };
  }

  let lastScene = null;
  const SpyTHREE = Object.assign({}, RealTHREE, {
    BufferGeometry: trackGeo(RealTHREE.BufferGeometry),
    PlaneGeometry: trackGeo(RealTHREE.PlaneGeometry),
    CircleGeometry: trackGeo(RealTHREE.CircleGeometry),
    RingGeometry: trackGeo(RealTHREE.RingGeometry),
    CylinderGeometry: trackGeo(RealTHREE.CylinderGeometry),
    ConeGeometry: trackGeo(RealTHREE.ConeGeometry),
    BoxGeometry: trackGeo(RealTHREE.BoxGeometry),
    SphereGeometry: trackGeo(RealTHREE.SphereGeometry),
    IcosahedronGeometry: trackGeo(RealTHREE.IcosahedronGeometry),
    DodecahedronGeometry: trackGeo(RealTHREE.DodecahedronGeometry),
    TorusGeometry: trackGeo(RealTHREE.TorusGeometry),
    TubeGeometry: trackGeo(RealTHREE.TubeGeometry),
    ShaderMaterial: trackMat(RealTHREE.ShaderMaterial),
    PointsMaterial: trackMat(RealTHREE.PointsMaterial),
    MeshBasicMaterial: trackMat(RealTHREE.MeshBasicMaterial),
    MeshLambertMaterial: trackMat(RealTHREE.MeshLambertMaterial),
    MeshStandardMaterial: trackMat(RealTHREE.MeshStandardMaterial),
    LineBasicMaterial: trackMat(RealTHREE.LineBasicMaterial),
    WebGLRenderer: class {
      constructor(opts) { this.domElement = opts.canvas; this.shadowMap = { enabled: false }; }
      setPixelRatio() {}
      setSize() {}
      render(sc) { lastScene = sc; }
      dispose() {}
    },
    OrbitControls: class {
      constructor() { this.target = new RealTHREE.Vector3(); }
      addEventListener() {}
      removeEventListener() {}
      update() {}
      dispose() {}
    },
  });

  const eventsSeen = [];
  const prevThree = globalThis.THREE;
  const prevEffects = globalThis.ShotLabLinks3DEffects;
  globalThis.THREE = SpyTHREE;
  globalThis.ShotLabLinks3DEffects = effects;

  try {
    const mockCanvas = makeMockElement('canvas');
    const r = links3d.createLinks3DRenderer(mockCanvas);
    assert.equal(r.mount(), true);
    r.setOnFlightEvent((e) => eventsSeen.push(e));

    // Switch through all 4 atmospheres + Ghost flight + Broadcast camera
    const store = golfMod.createGolfGameStore('shotlab_links');
    store.setGhostMode('scratch');
    assert.equal(r.loadHole(store.currentHole(), store.state), true);
    assert.equal(r.setCameraMode('broadcast'), 'broadcast');
    assert.equal(r.getCameraMode(), 'broadcast');

    for (const preset of ['golden', 'morning', 'night', 'daylight']) {
      assert.equal(r.setAtmosphere(preset), preset);
    }

    // Verify break beads + sky dome exist in scene
    const names = new Set();
    lastScene.traverse((o) => { if (o.name) names.add(o.name); });
    assert.ok(names.has('nextgen_sky_dome'), 'Sky dome should be rendered');
    assert.ok(names.has('green_slope_beads'), 'Animated break beads Points should be inside green slope grid');

    // Switch to Stadium Arena Glass Break -> auto-switches to 'night' atmosphere + stadium props
    const stStore = golfMod.createGolfGameStore('shotlab_stadium');
    stStore.selectHole(1); // glass break
    r.dispose();
    const r2 = links3d.createLinks3DRenderer(mockCanvas);
    assert.equal(r2.mount(), true);
    r2.setOnFlightEvent((e) => eventsSeen.push(e));
    assert.equal(r2.loadHole(stStore.currentHole(), stStore.state), true);
    assert.equal(r2.getAtmosphere(), 'night', 'Stadium Arena should default to Night Stadium lighting');

    const stShot = stStore.simulateTestSwing('good');
    r2.animateFlight(stShot.flight);
    assert.ok(eventsSeen.some((e) => e.type === 'impact'), 'onFlightEvent should emit impact');
    assert.ok(eventsSeen.some((e) => e.type === 'landing'), 'onFlightEvent should emit landing');

    r2.dispose();
    assert.equal(createdGeos.size - disposedGeos.size, 0, 'links3d must dispose 100% of geometries');
    assert.equal(createdMats.size - disposedMats.size, 0, 'links3d must dispose 100% of materials');
  } finally {
    RealTHREE.BufferGeometry.prototype.dispose = origGeoDispose;
    RealTHREE.Material.prototype.dispose = origMatDispose;
    if (prevThree === undefined) delete globalThis.THREE;
    else globalThis.THREE = prevThree;
    if (prevEffects === undefined) delete globalThis.ShotLabLinks3DEffects;
    else globalThis.ShotLabLinks3DEffects = prevEffects;
  }
});

test('range3d.js & audio.js: 3D TopTracer Range Dome (0 VRAM leaks) & Procedural Golf Foley Audio', () => {
  assert.equal(range3d.isWebGLAvailable(), false);
  assert.equal(audio.playClubImpact('DR', 165, 'center'), false);
  assert.equal(audio.playLandingFoley('glass_shatter'), false);

  const RealTHREE = loadRealThree();
  const createdGeos = new Set();
  const disposedGeos = new Set();
  const createdMats = new Set();
  const disposedMats = new Set();

  const origGeoDispose = RealTHREE.BufferGeometry.prototype.dispose;
  const origMatDispose = RealTHREE.Material.prototype.dispose;
  RealTHREE.BufferGeometry.prototype.dispose = function () { disposedGeos.add(this); return origGeoDispose.call(this); };
  RealTHREE.Material.prototype.dispose = function () { disposedMats.add(this); return origMatDispose.call(this); };

  function trackGeo(Ctor) { return class extends Ctor { constructor(...a) { super(...a); createdGeos.add(this); } }; }
  function trackMat(Ctor) { return class extends Ctor { constructor(...a) { super(...a); createdMats.add(this); } }; }

  const SpyTHREE = Object.assign({}, RealTHREE, {
    BufferGeometry: trackGeo(RealTHREE.BufferGeometry),
    PlaneGeometry: trackGeo(RealTHREE.PlaneGeometry),
    CircleGeometry: trackGeo(RealTHREE.CircleGeometry),
    RingGeometry: trackGeo(RealTHREE.RingGeometry),
    CylinderGeometry: trackGeo(RealTHREE.CylinderGeometry),
    ConeGeometry: trackGeo(RealTHREE.ConeGeometry),
    BoxGeometry: trackGeo(RealTHREE.BoxGeometry),
    SphereGeometry: trackGeo(RealTHREE.SphereGeometry),
    TubeGeometry: trackGeo(RealTHREE.TubeGeometry),
    MeshBasicMaterial: trackMat(RealTHREE.MeshBasicMaterial),
    MeshStandardMaterial: trackMat(RealTHREE.MeshStandardMaterial),
    LineBasicMaterial: trackMat(RealTHREE.LineBasicMaterial),
    WebGLRenderer: class {
      constructor(opts) { this.domElement = opts.canvas; }
      setPixelRatio() {}
      setSize() {}
      render() {}
      dispose() {}
    },
  });

  const prevThree = globalThis.THREE;
  const prevDoc = globalThis.document;
  globalThis.THREE = SpyTHREE;
  globalThis.document = { createElement: (t) => makeMockElement(t) };

  try {
    const host = makeMockElement('div');
    const stage = range3d.createRangeStage(host);
    assert.ok(stage, 'range3d should mount stage cleanly');

    const mockShot = {
      id: 's_1',
      shotShape: { severity: 'green' },
      flight: {
        carryYds: 258,
        apexFt: 96,
        offlineYds: -8,
        curveYds: -14,
        points: [
          { x: 0, y: 0, z: 0 },
          { x: 130, y: 96, z: -2 },
          { x: 258, y: 0, z: -8 },
        ],
      },
    };
    const priorShot = {
      id: 's_0',
      flight: { carryYds: 245, apexFt: 88, offlineYds: 6, curveYds: 10 },
    };
    const refLine = {
      id: 'tour',
      label: 'Tour',
      color: '#a855f7',
      carryYds: 275,
      points: [{ x: 0, y: 0 }, { x: 140, y: 95 }, { x: 275, y: 0 }],
    };

    stage.update(mockShot, { animate: false, historyShots: [priorShot], references: [refLine], shownRefIds: ['tour'] });
    stage.setView('side');
    assert.equal(stage.getView(), 'side');
    stage.setView('top');
    assert.equal(stage.getView(), 'top');
    stage.setView('behind');

    stage.dispose();
    assert.equal(createdGeos.size - disposedGeos.size, 0, 'range3d must dispose 100% of geometries');
    assert.equal(createdMats.size - disposedMats.size, 0, 'range3d must dispose 100% of materials');
  } finally {
    RealTHREE.BufferGeometry.prototype.dispose = origGeoDispose;
    RealTHREE.Material.prototype.dispose = origMatDispose;
    if (prevThree === undefined) delete globalThis.THREE;
    else globalThis.THREE = prevThree;
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
  }

  // index.html wiring & strict CSP verification
  const html = fs.readFileSync(INDEX_PATH, 'utf8');
  assert.ok(!/\sonclick=/i.test(html), 'No inline onclick handlers allowed');
  assert.ok(html.includes('<optgroup label="Showcase">'));
  assert.ok(html.includes('value="shotlab_stadium"'));
  assert.ok(html.includes('data-gl-cam="broadcast"'));
  assert.ok(html.includes('id="gl-atmo-select"'));
  assert.ok(html.includes('id="gl-ghost-select"'));
  assert.ok(html.includes('id="gl-sunday-pins-btn"'));
  assert.ok(html.includes('src="range3d.js"'));
  assert.ok(html.includes('src="links3dEffects.js"'));
  assert.ok(html.includes('src="courses/stadiumArena.js"'));
});

test('Click-to-Aim, Yards L/R Aiming, Arrow Steering & Aim Reticle 0 VRAM leaks', () => {
  const store = golfMod.createGolfGameStore('shotlab_links');
  store.selectHole(0);

  // 0.1 degree precision
  store.setAim(8.46);
  assert.equal(store.state.aimOffsetDeg, 8.5);
  assert.equal(store.state.aimTarget, null);

  // Set lateral yards + carry override
  const latRes = store.setAimLateralYards(12, 180);
  assert.equal(latRes.lateralYds, 12);
  assert.ok(store.state.aimTarget && typeof store.state.aimTarget.x === 'number');
  assert.ok(Math.abs(store.state.aimOffsetDeg) > 0);
  assert.ok(store.state.aimTarget.carryYds > 175 && store.state.aimTarget.carryYds < 185);

  // Nudge right +5y and deeper +10y
  const nudged = store.nudgeAimTarget(5, 10);
  assert.equal(Math.round(nudged.lateralYds), 17);
  assert.ok(nudged.carryYds > latRes.carryYds);

  // Direct setAimTarget around pin
  const hole = store.currentHole();
  const pinRes = store.setAimTarget(hole.green.cx + 6, hole.green.cy);
  assert.ok(Math.abs(pinRes.lateralYds - 6) < 0.25);

  // Shot application clears interactive aimTarget
  store.simulateTestSwing('good');
  assert.equal(store.state.aimTarget, null);
  assert.equal(store.state.aimOffsetDeg, 0);

  // links3d pickWorldPoint, setOnCourseClick, aim_target_reticle & 0 leaks
  const RealTHREE = loadRealThree();
  const createdGeos = new Set();
  const disposedGeos = new Set();
  const createdMats = new Set();
  const disposedMats = new Set();

  const origGeoDispose = RealTHREE.BufferGeometry.prototype.dispose;
  const origMatDispose = RealTHREE.Material.prototype.dispose;
  RealTHREE.BufferGeometry.prototype.dispose = function () { disposedGeos.add(this); return origGeoDispose.call(this); };
  RealTHREE.Material.prototype.dispose = function () { disposedMats.add(this); return origMatDispose.call(this); };

  function trackGeo(Ctor) { return class extends Ctor { constructor(...a) { super(...a); createdGeos.add(this); } }; }
  function trackMat(Ctor) { return class extends Ctor { constructor(...a) { super(...a); createdMats.add(this); } }; }

  let lastScene = null;
  const SpyTHREE = Object.assign({}, RealTHREE, {
    BufferGeometry: trackGeo(RealTHREE.BufferGeometry),
    PlaneGeometry: trackGeo(RealTHREE.PlaneGeometry),
    CircleGeometry: trackGeo(RealTHREE.CircleGeometry),
    RingGeometry: trackGeo(RealTHREE.RingGeometry),
    CylinderGeometry: trackGeo(RealTHREE.CylinderGeometry),
    ConeGeometry: trackGeo(RealTHREE.ConeGeometry),
    BoxGeometry: trackGeo(RealTHREE.BoxGeometry),
    SphereGeometry: trackGeo(RealTHREE.SphereGeometry),
    IcosahedronGeometry: trackGeo(RealTHREE.IcosahedronGeometry),
    DodecahedronGeometry: trackGeo(RealTHREE.DodecahedronGeometry),
    TorusGeometry: trackGeo(RealTHREE.TorusGeometry),
    TubeGeometry: trackGeo(RealTHREE.TubeGeometry),
    ShaderMaterial: trackMat(RealTHREE.ShaderMaterial),
    PointsMaterial: trackMat(RealTHREE.PointsMaterial),
    MeshBasicMaterial: trackMat(RealTHREE.MeshBasicMaterial),
    MeshLambertMaterial: trackMat(RealTHREE.MeshLambertMaterial),
    MeshStandardMaterial: trackMat(RealTHREE.MeshStandardMaterial),
    LineBasicMaterial: trackMat(RealTHREE.LineBasicMaterial),
    SpriteMaterial: trackMat(RealTHREE.SpriteMaterial),
    WebGLRenderer: class {
      constructor(opts) { this.domElement = opts.canvas; this.shadowMap = { enabled: false }; }
      setPixelRatio() {}
      setSize() {}
      render(sc) { lastScene = sc; }
      dispose() {}
    },
    OrbitControls: class {
      constructor() { this.target = new RealTHREE.Vector3(); }
      addEventListener() {}
      removeEventListener() {}
      update() {}
      dispose() {}
    },
  });

  const prevThree = globalThis.THREE;
  const prevEffects = globalThis.ShotLabLinks3DEffects;
  const prevDoc = globalThis.document;
  globalThis.THREE = SpyTHREE;
  globalThis.ShotLabLinks3DEffects = effects;
  globalThis.document = {
    createElement(tag) {
      if (tag === 'canvas') {
        const ctxStub = {
          clearRect() {}, fillRect() {}, beginPath() {}, roundRect() {}, fill() {}, stroke() {},
          fillText() {}, strokeText() {}, moveTo() {}, lineTo() {}, arc() {}, closePath() {},
          createRadialGradient() { return { addColorStop() {} }; },
          createLinearGradient() { return { addColorStop() {} }; },
          measureText(s) { return { width: String(s || '').length * 8 }; },
        };
        return { width: 256, height: 64, getContext: () => ctxStub };
      }
      return makeMockElement(tag);
    },
  };

  try {
    const canvasListeners = new Map();
    const mockCanvas = makeMockElement('canvas');
    mockCanvas.addEventListener = (ev, fn) => canvasListeners.set(ev, fn);
    mockCanvas.removeEventListener = (ev) => canvasListeners.delete(ev);
    mockCanvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 360 });

    const r = links3d.createLinks3DRenderer(mockCanvas);
    assert.equal(r.mount(), true);

    const store2 = golfMod.createGolfGameStore('shotlab_links');
    store2.setAimLateralYards(8, 220);
    assert.equal(r.loadHole(store2.currentHole(), store2.state), true);

    // Reticle group should be present in scene when aimTarget is active
    let reticleFound = false;
    lastScene.traverse((o) => { if (o.name === 'aim_target_reticle') reticleFound = true; });
    assert.equal(reticleFound, true, 'aim_target_reticle group should exist when aimTarget is set');

    // pickWorldPoint should raycast cleanly against terrain / fallback plane
    const picked = r.pickWorldPoint(0, 0);
    assert.ok(picked && Number.isFinite(picked.x) && Number.isFinite(picked.y), 'pickWorldPoint should return finite world coordinates');

    // Simulate click (< 5.5px drag) triggering setOnCourseClick
    let clickedPt = null;
    r.setOnCourseClick((pt) => { clickedPt = pt; });
    const onDown = canvasListeners.get('pointerdown');
    const onUp = canvasListeners.get('pointerup');
    assert.ok(typeof onDown === 'function' && typeof onUp === 'function', 'pointerdown/pointerup listeners should be registered');
    onDown({ button: 0, clientX: 320, clientY: 180 });
    onUp({ button: 0, clientX: 321, clientY: 181 });
    assert.ok(clickedPt && Number.isFinite(clickedPt.x) && Number.isFinite(clickedPt.y), 'onCourseClick should receive world coordinates');

    r.dispose();
    assert.equal(createdGeos.size - disposedGeos.size, 0, 'links3d with aim_target_reticle must dispose 100% of geometries');
    assert.equal(createdMats.size - disposedMats.size, 0, 'links3d with aim_target_reticle must dispose 100% of materials');
  } finally {
    RealTHREE.BufferGeometry.prototype.dispose = origGeoDispose;
    RealTHREE.Material.prototype.dispose = origMatDispose;
    if (prevThree === undefined) delete globalThis.THREE;
    else globalThis.THREE = prevThree;
    if (prevEffects === undefined) delete globalThis.ShotLabLinks3DEffects;
    else globalThis.ShotLabLinks3DEffects = prevEffects;
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
  }

  // Verify gameLabController.js Yards L/R, Stock Draw/Fade, and Arrow key controls
  const ctrlSrc = fs.readFileSync(path.join(ROOT, 'renderer', 'gameLabController.js'), 'utf8');
  assert.ok(ctrlSrc.includes('Stock Draw'));
  assert.ok(ctrlSrc.includes('Stock Fade'));
  assert.ok(ctrlSrc.includes('data-gl-nudge'));
  assert.ok(ctrlSrc.includes("'arrowleft'") && ctrlSrc.includes("'arrowright'") && ctrlSrc.includes("'arrowup'") && ctrlSrc.includes("'arrowdown'"));
});

test('Code Review P0/P1/P2 Regressions: aiming edge cases, rAF survival, Sprite safety, Stadium Dad-DB quarantine & main.js allowlists', () => {
  const gameLabMod = require('../renderer/gameLabController');

  // 1. golfGame aiming edge cases
  const store = golfMod.createGolfGameStore('shotlab_links');
  store.selectHole(0);
  store.setAimLateralYards(10, 120);
  assert.ok(store.state.aimTarget);
  store.setAim(-12);
  assert.equal(store.state.aimTarget, null, 'setAim(non-zero) must clear stale aimTarget');

  assert.equal(store.setAimTarget(0, -25), null, 'Behind-the-ball clicks (>85°) must be rejected');

  const wide = store.setAimTarget(100, 10);
  assert.equal(wide.aimDeg, 35, '>35° target must clamp & project onto 35° launch ray');
  assert.ok(wide.x > 0 && wide.y > 0, 'Clamped wide target coordinates must lie on 35° forward ray');

  // Prevent hypotenuse creep across repeated L/R button clicks
  const left1 = store.setAimLateralYards(-20, 140);
  const right1 = store.setAimLateralYards(20);
  const left2 = store.setAimLateralYards(-20);
  assert.equal(left1.forwardYds, 140);
  assert.equal(right1.forwardYds, 140, 'Right switch must preserve forwardYds without hypotenuse creep');
  assert.equal(left2.forwardYds, 140, 'Left switch must preserve forwardYds without hypotenuse creep');

  // Short putt (< 2y) unit-basis & Shift+ArrowDown 0.1y green nudge
  const h0 = store.currentHole();
  store.state.ballPos = { x: h0.green.cx, y: h0.green.cy - 1 }; // 3ft putt
  store.state.lie = 'green';
  const shortLat = store.setAimLateralYards(0.5); // 1.5ft right at 3ft distance
  assert.ok(Math.abs(shortLat.lateralYds - 0.5) < 0.05, 'Short putt (<2y) must preserve unit lateral basis');
  const prevFwd = shortLat.forwardYds;
  const fineDown = store.nudgeAimTarget(0, -0.5);
  assert.ok(fineDown.forwardYds < prevFwd, 'Shift+ArrowDown (-0.5y) on green must reduce forwardYds rather than rounding back to N');

  // Sunday Pins keep green surface stationary while shifting pin
  const baseGreen = golfMod.createGolfGameStore('windsor_18').currentHole().green;
  const sunStore = golfMod.createGolfGameStore('windsor_18');
  sunStore.setConditions({ pinPreset: 'sunday' });
  const sunGreen = sunStore.currentHole().green;
  assert.equal(sunGreen.surfaceCx, baseGreen.cx);
  assert.equal(sunGreen.surfaceCy, baseGreen.cy);
  assert.ok(sunGreen.cx !== baseGreen.cx || sunGreen.cy !== baseGreen.cy);

  // Stadium Arena always stays at hitting bay (0,0) on Kid tee
  const stKid = golfMod.createGolfGameStore('shotlab_stadium');
  stKid.setTeePreset('kid');
  stKid.selectHole(2); // Long drive 350y
  assert.deepStrictEqual(stKid.state.ballPos, { x: 0, y: 0 });

  // Match Play / Skins does not double-count replayed holes
  const mStore = golfMod.createGolfGameStore('shotlab_links');
  mStore.setGameMode('match');
  mStore.selectHole(0);
  mStore.simulateTestSwing('good');
  mStore.simulateTestSwing('putt_make');
  const playedAfterFirst = mStore.state.match.holesPlayed;
  assert.equal(playedAfterFirst, 1);
  mStore.selectHole(0);
  mStore.simulateTestSwing('good');
  mStore.simulateTestSwing('putt_make');
  assert.equal(mStore.state.match.holesPlayed, 1, 'Replaying same hole must not double-count Match Play holesPlayed');

  // Glass Break auto-resets rack after clearing all 6 panes
  const gStore = golfMod.createGolfGameStore('shotlab_stadium');
  gStore.selectHole(1);
  gStore.state.stadium.shatteredIds = gStore.currentHole().stadiumArena.glassWindows.map((w) => w.id);
  gStore.state.stadium.streak = 6;
  const afterClearShot = gStore.simulateTestSwing('good');
  assert.equal(afterClearShot.flight.stadiumHit.kind, 'glass', 'Shot after full rack clear should auto-rack & break a window');

  // 2. links3d.js ambient rAF survival across animateFlight & startFlyover + Sprite._geometry preservation
  const RealTHREE = loadRealThree();
  const sharedSpriteGeo = new RealTHREE.BufferGeometry();
  let sharedSpriteDisposed = false;
  sharedSpriteGeo.dispose = () => { sharedSpriteDisposed = true; };

  class TestSprite extends RealTHREE.Object3D {
    constructor(mat) {
      super();
      this.isSprite = true;
      this.geometry = sharedSpriteGeo;
      this.material = mat;
    }
    raycast() {}
  }

  let rafSeq = 1;
  const activeRafs = new Set();
  const prevRaf = globalThis.requestAnimationFrame;
  const prevCaf = globalThis.cancelAnimationFrame;
  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  const prevThree = globalThis.THREE;
  const prevEffects = globalThis.ShotLabLinks3DEffects;

  globalThis.requestAnimationFrame = () => { const id = rafSeq++; activeRafs.add(id); return id; };
  globalThis.cancelAnimationFrame = (id) => { activeRafs.delete(id); };
  globalThis.window = {
    THREE: Object.assign({}, RealTHREE, {
      Sprite: TestSprite,
      WebGLRenderer: class {
        constructor(opts) { this.domElement = opts.canvas; this.shadowMap = { enabled: false }; }
        setPixelRatio() {}
        setSize() {}
        render() {}
        dispose() {}
      },
      OrbitControls: class {
        constructor() { this.target = new RealTHREE.Vector3(); }
        addEventListener() {}
        removeEventListener() {}
        update() {}
        dispose() {}
      },
    }),
    matchMedia: () => ({ matches: false }),
  };
  delete globalThis.THREE; // Intentionally omit global THREE to catch bare THREE ReferenceError
  globalThis.ShotLabLinks3DEffects = effects;
  globalThis.document = {
    hidden: false,
    createElement(tag) {
      if (tag === 'canvas') {
        const ctxStub = {
          clearRect() {}, fillRect() {}, beginPath() {}, roundRect() {}, fill() {}, stroke() {},
          fillText() {}, strokeText() {}, moveTo() {}, lineTo() {}, arc() {}, closePath() {},
          createRadialGradient() { return { addColorStop() {} }; },
          createLinearGradient() { return { addColorStop() {} }; },
          measureText(s) { return { width: String(s || '').length * 8 }; },
        };
        return { width: 256, height: 64, getContext: () => ctxStub };
      }
      return makeMockElement(tag);
    },
  };

  try {
    const r = links3d.createLinks3DRenderer(makeMockElement('canvas'));
    assert.equal(r.mount(), true);
    const lStore = golfMod.createGolfGameStore('shotlab_links');
    lStore.setAimLateralYards(8, 120);
    assert.equal(r.loadHole(lStore.currentHole(), lStore.state), true);
    assert.equal(activeRafs.size, 1, 'Ambient rAF loop must start on loadHole');
    const [ambientIdBeforeFlight] = [...activeRafs];

    const fl = lStore.simulateTestSwing('good').flight;
    r.animateFlight(fl);
    assert.ok(activeRafs.has(ambientIdBeforeFlight), 'animateFlight must NOT cancel ambient rAF loop');
    assert.equal(r.syncState(lStore.state), true, 'syncState must succeed without bare global THREE');

    r.startFlyover();
    assert.ok(activeRafs.has(ambientIdBeforeFlight), 'startFlyover must NOT cancel ambient rAF loop');

    r.dispose();
    assert.equal(sharedSpriteDisposed, false, 'dispose() must NOT dispose shared THREE.Sprite._geometry');
    assert.equal(activeRafs.size, 0, 'dispose() must cancel all active rAF handles');
  } finally {
    if (prevRaf === undefined) delete globalThis.requestAnimationFrame; else globalThis.requestAnimationFrame = prevRaf;
    if (prevCaf === undefined) delete globalThis.cancelAnimationFrame; else globalThis.cancelAnimationFrame = prevCaf;
    if (prevDoc === undefined) delete globalThis.document; else globalThis.document = prevDoc;
    if (prevWin === undefined) delete globalThis.window; else globalThis.window = prevWin;
    if (prevThree === undefined) delete globalThis.THREE; else globalThis.THREE = prevThree;
    if (prevEffects === undefined) delete globalThis.ShotLabLinks3DEffects; else globalThis.ShotLabLinks3DEffects = prevEffects;
  }

  // 3. gameLabController Stadium quarantine, post-flight syncState, green presets, & Arrow key steering
  {
    const domIds = [
      'mode-gamelab', 'gl-track-links', 'gl-track-unreal', 'gl-track-gspro',
      'links-canvas', 'links-3d-canvas', 'gl-minimap-canvas', 'gl-viewport-hud',
      'gl-map-toggle', 'gl-grid-toggle', 'gl-flyover-btn', 'gl-routing-badge',
      'gl-course-select', 'gl-mode-select', 'gl-tee-select', 'gl-links-title',
      'gl-links-holes', 'gl-links-hud', 'gl-links-players', 'gl-links-aim',
      'gl-links-log', 'gl-links-leaderboard', 'gl-links-scorecard',
    ];
    const dom = new Map(domIds.map((id) => [id, makeMockElement('div')]));
    dom.get('mode-gamelab').classList.add('active');
    const mm = dom.get('gl-minimap-canvas');
    mm.width = 136;
    mm.height = 216;
    mm.getContext = () => ({
      clearRect() {}, fillRect() {}, strokeRect() {}, beginPath() {}, moveTo() {}, lineTo() {},
      closePath() {}, arc() {}, ellipse() {}, fill() {}, stroke() {}, fillText() {},
      save() {}, restore() {}, setLineDash() {}, createLinearGradient: () => ({ addColorStop() {} }),
    });

    const routingLog = [];
    let syncCount = 0;
    let animateCount = 0;
    const keyListeners = [];
    const stubLinks = {
      isWebGLAvailable: () => true,
      createLinks3DRenderer: () => {
        let mnt = false;
        let cam = 'tee';
        return {
          mount: () => { mnt = true; return true; },
          isMounted: () => mnt,
          loadHole: () => true,
          syncState: () => { syncCount += 1; return true; },
          animateFlight: (_f, cb) => { animateCount += 1; cb?.(); return true; },
          setOnCourseClick: () => {},
          setGreenGridVisible: () => {},
          setCameraMode: (c) => { cam = c; return cam; },
          getCameraMode: () => cam,
          getAtmosphere: () => 'daylight',
          dispose: () => { mnt = false; },
        };
      },
    };

    const gStore = golfMod.createGolfGameStore('shotlab_stadium');
    const snap = {
      shotRoutingMode: 'gamelab_solo',
      settings: { studio: { gameLab: { activeTrack: 'links', gameMode: 'solo', rendererMode: '3d', linksCourseId: 'shotlab_stadium' }, wedgeMatrix: [] } },
    };

    const pWin = globalThis.window;
    const pDoc = globalThis.document;
    globalThis.window = {
      ShotLabGolfGame: golfMod,
      ShotLabLinks3D: stubLinks,
      addEventListener: (e, fn) => { if (e === 'keydown') keyListeners.push(fn); },
      removeEventListener: () => {},
    };
    globalThis.document = { querySelector: () => null, querySelectorAll: () => [] };

    try {
      const ctrl = gameLabMod.createGameLabController({
        $: (id) => dom.get(id) || null,
        esc: (s) => String(s ?? ''),
        api: {
          setShotRoutingMode: async (m) => { routingLog.push(m); return { ok: true }; },
          updateStudioState: async () => snap,
          getGameLabRounds: async () => ({ rounds: [] }),
        },
        getState: () => snap,
        openDrawerWithDrill: () => {},
        showToast: () => {},
        golfGameStore: gStore,
      });
      ctrl.init();
      ctrl.render(snap);
      assert.equal(routingLog[routingLog.length - 1], 'gamelab_arcade', 'Stadium Arena Solo must route as gamelab_arcade (Dad DB Safe)');

      // Post-flight syncState must execute cleanly after animateFlight
      const beforeSync = syncCount;
      gStore.simulateTestSwing('good');
      ctrl.render(snap, true);
      assert.ok(animateCount >= 1 && syncCount > beforeSync, 'links3d.syncState must execute after animateFlight');

      // Keyboard ArrowRight steers target & INPUT focus guard blocks it
      assert.ok(keyListeners.length >= 1);
      keyListeners[0]({ key: 'ArrowRight', target: { tagName: 'INPUT' }, preventDefault() {}, stopImmediatePropagation() {}, stopPropagation() {} });
      assert.equal(gStore.state.aimTarget, null, 'INPUT focus must block arrow steering');
      keyListeners[0]({ key: 'ArrowRight', target: { tagName: 'BODY' }, preventDefault() {}, stopImmediatePropagation() {}, stopPropagation() {} });
      assert.ok(gStore.state.aimTarget && gStore.state.aimTarget.lateralYds > 0, 'ArrowRight must steer aimTarget right');

      // Switching back to standard ShotLab Links updates routing via course selector
      dom.get('gl-course-select').onchange({ target: { value: 'shotlab_links' } });
      assert.equal(routingLog[routingLog.length - 1], 'gamelab_solo');
    } finally {
      if (pWin === undefined) delete globalThis.window; else globalThis.window = pWin;
      if (pDoc === undefined) delete globalThis.document; else globalThis.document = pDoc;
    }
  }

  // 4. main.js persistence allowlists include shotlab_stadium, match, skins, broadcast
  const mainSrc = fs.readFileSync(path.join(ROOT, 'main.js'), 'utf8');
  const sanMatch = mainSrc.match(/const VALID_MAT_TYPES[\s\S]+?\nconst runtime = \{/);
  assert.ok(sanMatch);
  const roundStart = mainSrc.indexOf('function sanitizeGameLabRoundEntry(');
  const roundEnd = mainSrc.indexOf('\nfunction readGameLabDataRaw()');
  const vmCtx = vm.createContext({ Date, Math, Number, String, Boolean, Array, Object, Set });
  vm.runInContext(
    `${sanMatch[0].replace(/\nconst runtime = \{$/, '\n')}\n${mainSrc.slice(roundStart, roundEnd)}\n` +
    'globalThis.__api = { defaultStudioState, sanitizeStudioState, sanitizeGameLabRoundEntry };',
    vmCtx
  );
  const { defaultStudioState, sanitizeStudioState, sanitizeGameLabRoundEntry } = vmCtx.__api;
  const patched = sanitizeStudioState({
    gameLab: { linksCourseId: 'shotlab_stadium', gameMode: 'match', cameraMode: 'broadcast' },
  }, defaultStudioState());
  assert.equal(patched.gameLab.linksCourseId, 'shotlab_stadium');
  assert.equal(patched.gameLab.gameMode, 'match');
  assert.equal(patched.gameLab.cameraMode, 'broadcast');
  const skinsRound = sanitizeGameLabRoundEntry({ id: 'glr_sk', mode: 'skins', courseId: 'shotlab_links' });
  assert.equal(skinsRound.mode, 'skins');
});
