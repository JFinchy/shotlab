'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const windsorCourse = require('../renderer/courses/windsorGolfClub');
const golfMod = require('../renderer/golfGame');
const links3d = require('../renderer/links3d');
const gameLabMod = require('../renderer/gameLabController');

function loadRealThree() {
  const threeSrc = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'vendor', 'three.bundle.min.js'), 'utf8');
  const vmCtx = vm.createContext({
    window: {},
    self: {},
    document: undefined,
    navigator: {},
    console,
    performance,
    Math,
    Float32Array,
    Uint16Array,
    Uint32Array,
    Set,
    Map,
    Array,
    Number,
    String,
    Boolean,
    Object,
  });
  vmCtx.window = vmCtx;
  vmCtx.self = vmCtx;
  vm.runInContext(threeSrc, vmCtx);
  return vmCtx.THREE;
}

function makeMock2DCtx() {
  const calls = {
    fillRect: 0,
    strokeRect: 0,
    arc: 0,
    ellipse: 0,
    stroke: 0,
    fill: 0,
    fillText: [],
    lines: [],
  };
  const checkFinite = (...nums) => {
    for (const n of nums) {
      assert.ok(Number.isFinite(n), `Minimap canvas received non-finite coord: ${n}`);
    }
  };
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    setTransform: () => {},
    clearRect: (x, y, w, h) => checkFinite(x, y, w, h),
    createLinearGradient: (x0, y0, x1, y1) => {
      checkFinite(x0, y0, x1, y1);
      return { addColorStop: () => {} };
    },
    fillRect: (x, y, w, h) => { checkFinite(x, y, w, h); calls.fillRect += 1; },
    strokeRect: (x, y, w, h) => { checkFinite(x, y, w, h); calls.strokeRect += 1; },
    beginPath: () => {},
    closePath: () => {},
    moveTo: (x, y) => { checkFinite(x, y); calls.lines.push(['M', x, y]); },
    lineTo: (x, y) => { checkFinite(x, y); calls.lines.push(['L', x, y]); },
    arc: (x, y, r, s, e) => { checkFinite(x, y, r, s, e); calls.arc += 1; },
    ellipse: (x, y, rx, ry, rot, s, e) => { checkFinite(x, y, rx, ry, rot, s, e); calls.ellipse += 1; },
    stroke: () => { calls.stroke += 1; },
    fill: () => { calls.fill += 1; },
    save: () => {},
    restore: () => {},
    setLineDash: () => {},
    fillText: (txt, x, y) => { checkFinite(x, y); calls.fillText.push(String(txt)); },
  };
  return { ctx, calls };
}

function makeEl(id, value = '') {
  const el = {
    id,
    value,
    disabled: false,
    dataset: {},
    style: {},
    innerHTML: '',
    textContent: '',
    width: 640,
    height: 360,
    clientWidth: 640,
    clientHeight: 360,
    options: [],
    classList: {
      _s: new Set(),
      add(c) { this._s.add(c); },
      remove(c) { this._s.delete(c); },
      toggle(c, f) {
        if (f === undefined) f = !this._s.has(c);
        if (f) this._s.add(c);
        else this._s.delete(c);
      },
      contains(c) { return this._s.has(c); },
    },
    getContext: () => null,
    addEventListener: () => {},
    removeEventListener: () => {},
    querySelector: () => null,
    querySelectorAll: () => [],
  };
  return el;
}

test('links3d.js: Valley Oaks, 3D landmarks (silos/barn/clubhouse/bridge/fence), foothills, multi-tee pads & 100% resource disposal', () => {
  const RealTHREE = loadRealThree();

  const createdGeos = new Set();
  const disposedGeos = new Set();
  const createdMats = new Set();
  const disposedMats = new Set();

  // Wrap constructors & dispose to assert 100% VRAM disposal with zero leaks!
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
      constructor(...args) {
        super(...args);
        createdGeos.add(this);
      }
    };
  }
  function trackMat(Ctor) {
    return class extends Ctor {
      constructor(...args) {
        super(...args);
        createdMats.add(this);
      }
    };
  }

  let lastScene = null;
  let rendererDisposed = 0;
  let controlsDisposed = 0;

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
    TorusGeometry: trackGeo(RealTHREE.TorusGeometry),
    TubeGeometry: trackGeo(RealTHREE.TubeGeometry),
    ExtrudeGeometry: trackGeo(RealTHREE.ExtrudeGeometry),
    MeshBasicMaterial: trackMat(RealTHREE.MeshBasicMaterial),
    MeshLambertMaterial: trackMat(RealTHREE.MeshLambertMaterial),
    MeshStandardMaterial: trackMat(RealTHREE.MeshStandardMaterial),
    LineBasicMaterial: trackMat(RealTHREE.LineBasicMaterial),
    WebGLRenderer: class {
      constructor(opts) {
        this.domElement = opts.canvas;
        this.shadowMap = { enabled: false, type: null };
      }
      setPixelRatio() {}
      setSize() {}
      render(scene) {
        lastScene = scene;
      }
      dispose() {
        rendererDisposed += 1;
      }
    },
    OrbitControls: class {
      constructor() {
        this.target = new RealTHREE.Vector3();
      }
      addEventListener() {}
      removeEventListener() {}
      update() {}
      dispose() {
        controlsDisposed += 1;
      }
    },
  });

  // Enrich Windsor Hole #3 with full shared data contract (twin silos, barn, clubhouse, bridge, fence, valley oaks)
  const baseH3 = windsorCourse.holes[2];
  const windsorRichHole = {
    ...baseH3,
    trees: [
      { x: -28, y: 55, r: 3.5, h: 11.5, species: 'valley_oak', hero: true },
      { x: 32, y: 120, r: 3.1, h: 10.2, species: 'valley_oak' },
      { x: -30, y: 210, r: 3.4, h: 11.0, species: 'valley_oak' },
      { x: 26, y: 290, r: 3.2, h: 10.6, species: 'valley_oak' },
    ],
    landmarks: [
      { id: 'silo_west', type: 'silo', label: 'West Silo', x: -34, y: 165, r: 4.5, h: 21, color: '#cbd5e1' },
      { id: 'silo_east', type: 'silo', label: 'East Silo', x: -24, y: 170, r: 4.5, h: 21, color: '#cbd5e1' },
      { id: 'ranch_barn', type: 'barn', label: 'Sonoma Barn', x: -46, y: 145, w: 12, d: 16, h: 9, rotDeg: 18, color: '#8b3a2b' },
      { id: 'clubhouse_main', type: 'clubhouse', label: 'Clubhouse', x: 42, y: 345, w: 26, d: 16, h: 9, rotDeg: -22, color: '#e8dcc4' },
      { id: 'creek_bridge', type: 'bridge', label: 'Creek Bridge', x: -16, y: 190, w: 3.5, d: 13, h: 1.8, rotDeg: 75 },
      { id: 'ranch_fence', type: 'fence', label: 'Split Rail', x1: -42, y1: 40, x2: -42, y2: 120, h: 1.4 },
    ],
  };

  // Provide enhanced ShotLabGolfGame with getAllTeeOrigins so multi-tee boxes are built
  const enhancedGolf = Object.assign({}, golfMod, {
    getAllTeeOrigins: () => [
      { id: 'black', label: 'Black', color: '#1e293b', yds: 325, x: 0, y: 0 },
      { id: 'blue', label: 'Blue', color: '#3b82f6', yds: 305, x: 0, y: 20 },
      { id: 'white', label: 'White', color: '#f8fafc', yds: 280, x: 0, y: 45 },
      { id: 'red', label: 'Red', color: '#ef4444', yds: 245, x: 0, y: 80 },
    ],
  });

  const prevThree = globalThis.THREE;
  const prevGolf = globalThis.ShotLabGolfGame;
  globalThis.THREE = SpyTHREE;
  globalThis.ShotLabGolfGame = enhancedGolf;

  try {
    const mockCanvas = makeEl('links-3d-canvas');
    const r = links3d.createLinks3DRenderer(mockCanvas);
    assert.equal(r.mount(), true);

    const store = golfMod.createGolfGameStore('windsor_18');
    store.selectHole(2);
    store.state.teePreset = 'blue';
    assert.equal(r.loadHole(windsorRichHole, store.state), true);

    // Inspect scene graph for Valley Oaks, all 5 landmarks, foothills, multi-tee boxes & zero NaN
    const foundNames = new Set();
    let instancedMeshes = [];
    let siloMeshesCastShadow = 0;

    lastScene.traverse((obj) => {
      if (obj.name) foundNames.add(obj.name);
      if (obj.isInstancedMesh) instancedMeshes.push(obj);
      if (obj.name && obj.name.startsWith('landmark_silo_')) {
        obj.traverse((ch) => {
          if (ch.isMesh && ch.castShadow) siloMeshesCastShadow += 1;
        });
      }
      if (obj.geometry && obj.geometry.attributes && obj.geometry.attributes.position) {
        const arr = obj.geometry.attributes.position.array;
        for (let k = 0; k < arr.length; k += 1) {
          assert.ok(Number.isFinite(arr[k]), `Non-finite vertex in ${obj.name || obj.geometry.type}`);
        }
      }
      if (obj.isInstancedMesh && obj.instanceMatrix) {
        const arr = obj.instanceMatrix.array;
        for (let k = 0; k < arr.length; k += 1) {
          assert.ok(Number.isFinite(arr[k]), `Non-finite InstancedMesh matrix in ${obj.name}`);
        }
      }
    });

    // 1. Valley Oaks use IcosahedronGeometry with 5 puffs/tree & exactly 2 tree InstancedMeshes
    const treeInstancedMeshes = instancedMeshes.filter((m) => m.name !== 'native_understory_clumps');
    assert.equal(treeInstancedMeshes.length, 2, 'Pure Valley Oak hole must emit 2 tree InstancedMeshes (trunks + canopies)');
    const oakTrunks = instancedMeshes.find((m) => m.name === 'valley_oak_trunks');
    const oakCanopies = instancedMeshes.find((m) => m.name === 'valley_oak_canopies');
    assert.ok(oakTrunks && oakCanopies, 'Valley oak trunks & canopies must exist');
    assert.equal(oakTrunks.count, 4);
    assert.equal(oakCanopies.count, 4 * 5, 'Each Valley Oak must have 5 organic foliage puffs');
    assert.equal(oakCanopies.geometry.type, 'IcosahedronGeometry', 'Valley Oak canopy must use IcosahedronGeometry');

    // 2. All 5 landmark types + Sonoma foothills + multi-tee boxes present
    assert.ok(foundNames.has('sonoma_foothills'), 'Sonoma foothills horizon must exist on sonoma_oak hole');
    assert.ok(foundNames.has('landmarks'), 'Landmarks group must exist');
    assert.ok(foundNames.has('landmark_silo_silo_west'), 'West Silo landmark must exist');
    assert.ok(foundNames.has('landmark_silo_silo_east'), 'East Silo landmark must exist');
    assert.ok(siloMeshesCastShadow >= 4, 'Silo body, roof & chute must cast shadows');
    assert.ok(foundNames.has('landmark_barn_ranch_barn'), 'Barn landmark must exist');
    assert.ok(foundNames.has('landmark_clubhouse_clubhouse_main'), 'Clubhouse landmark must exist');
    assert.ok(foundNames.has('landmark_bridge_creek_bridge'), 'Bridge landmark must exist');
    assert.ok(foundNames.has('landmark_fence_ranch_fence'), 'Split-rail fence landmark must exist');
    assert.ok(foundNames.has('tee_boxes'), 'Multi-tee box group must exist');
    for (const tid of ['black', 'blue', 'white', 'red']) {
      assert.ok(foundNames.has(`tee_box_${tid}`), `Tee box pad for ${tid} tee must exist`);
    }

    // 3. Switching tee preset colors active teeMarkers cleanly (black/blue/white/red)
    for (const presetId of ['black', 'blue', 'white', 'red']) {
      store.state.teePreset = presetId;
      assert.equal(r.syncState(store.state), true);
    }

    // 3b. [P1 Regression] Hole #1 aiming silos at (92, 455)/(84, 457) sit solidly inside terrain mesh bounds (maxY >= 460, maxX >= 96)
    const h1Real = windsorCourse.holes[0];
    const h1WithAimSilos = Array.isArray(h1Real.landmarks) && h1Real.landmarks.some((l) => l.type === 'silo')
      ? h1Real
      : {
          ...h1Real,
          landmarks: [
            ...(h1Real.landmarks || []),
            { id: 'h1_silo_1', type: 'silo', x: 92, y: 455, r: 4.5, h: 21 },
            { id: 'h1_silo_2', type: 'silo', x: 84, y: 457, r: 4.5, h: 21 },
          ],
        };
    store.selectHole(0);
    assert.equal(r.loadHole(h1WithAimSilos, store.state), true);
    let terrainMaxX = -Infinity;
    let terrainMaxY = -Infinity;
    lastScene.traverse((obj) => {
      if (obj.geometry?.type === 'PlaneGeometry' && obj.geometry.attributes?.position && obj.geometry.attributes?.color) {
        const pos = obj.geometry.attributes.position;
        for (let i = 0; i < pos.count; i += 1) {
          terrainMaxX = Math.max(terrainMaxX, pos.getX(i));
          terrainMaxY = Math.max(terrainMaxY, -pos.getZ(i));
        }
      }
    });
    assert.ok(terrainMaxY >= 460, `Hole #1 terrain maxY (${terrainMaxY.toFixed(1)}) must cover aiming silos at y=457 (>= 460)`);
    assert.ok(terrainMaxX >= 96, `Hole #1 terrain maxX (${terrainMaxX.toFixed(1)}) must cover aiming silos at x=92 (>= 96)`);

    // 4. Switching to ShotLab Links Hole #1 uses ConeGeometry pines & removes foothills/landmarks
    const linksStore = golfMod.createGolfGameStore('shotlab_links');
    assert.equal(r.loadHole(golfMod.LINKS_HOLES[0], linksStore.state), true);
    const linksNames = new Set();
    let pineCanopies = null;
    lastScene.traverse((obj) => {
      if (obj.name) linksNames.add(obj.name);
      if (obj.name === 'pine_canopies') pineCanopies = obj;
    });
    assert.ok(!linksNames.has('sonoma_foothills'), 'ShotLab Links must not render Sonoma foothills');
    assert.ok(!linksNames.has('landmarks'), 'ShotLab Links #1 must not leak previous Windsor landmarks');
    assert.ok(pineCanopies && pineCanopies.geometry.type === 'ConeGeometry', 'ShotLab Links must keep ConeGeometry conifers');

    // 5. Full dispose -> 100% of allocated geometries & materials must be disposed (ZERO leaks!)
    r.dispose();
    assert.equal(rendererDisposed, 1);
    assert.equal(controlsDisposed, 1);
    const leakedGeos = [...createdGeos].filter((g) => !disposedGeos.has(g));
    const leakedMats = [...createdMats].filter((m) => !disposedMats.has(m));
    assert.equal(leakedGeos.length, 0, `Expected 0 leaked geometries, found ${leakedGeos.length}`);
    assert.equal(leakedMats.length, 0, `Expected 0 leaked materials, found ${leakedMats.length}`);
  } finally {
    RealTHREE.BufferGeometry.prototype.dispose = origGeoDispose;
    RealTHREE.Material.prototype.dispose = origMatDispose;
    if (prevThree === undefined) delete globalThis.THREE;
    else globalThis.THREE = prevThree;
    if (prevGolf === undefined) delete globalThis.ShotLabGolfGame;
    else globalThis.ShotLabGolfGame = prevGolf;
  }
});

test('gameLabController.js & index.html: dynamic Windsor tees, Broadcast HUD, minimap toggle/[M], 18H scorecard, Track C CLI & strict CSP', () => {
  // 1. Strict CSP verification on index.html, links3d.js, gameLabController.js
  const html = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'index.html'), 'utf8');
  assert.ok(!/\bon(click|change|input|keydown|load)\s*=/i.test(html), 'index.html must contain ZERO inline event handlers');
  assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html), 'index.html must contain ZERO inline <script> blocks');
  assert.ok(html.includes('id="gl-minimap-canvas"'), 'index.html must contain #gl-minimap-canvas');
  assert.ok(html.includes('id="gl-map-toggle"'), 'index.html must contain #gl-map-toggle');
  assert.ok(html.includes('id="gl-links-scorecard"'), 'index.html must contain #gl-links-scorecard');
  assert.ok(html.includes('id="gl-gs-cli-hint"'), 'index.html must contain #gl-gs-cli-hint');

  const ctrlSrc = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'gameLabController.js'), 'utf8');
  new vm.Script(ctrlSrc);
  assert.ok(!/\bonclick\s*=\s*["']/i.test(ctrlSrc), 'gameLabController.js must emit ZERO inline onclick= attributes');

  // 2. Setup controller with mock Agent-1 shared data contract + mock WebGL + mock 2D minimap context
  const windsorTees = [
    { id: 'black', label: 'Black (Pro)', shortLabel: 'Black', color: '#1e293b', totalYds: 6599, rating: 72.8, slope: 139, scale: 1.0 },
    { id: 'blue', label: 'Blue (Champ)', shortLabel: 'Blue', color: '#3b82f6', totalYds: 6125, rating: 70.6, slope: 131, scale: 0.928 },
    { id: 'white', label: 'White (Men\'s)', shortLabel: 'White', color: '#f8fafc', totalYds: 5595, rating: 68.0, slope: 125, scale: 0.848 },
    { id: 'red', label: 'Red (Forward)', shortLabel: 'Red', color: '#ef4444', totalYds: 5026, rating: 65.8, slope: 111, scale: 0.762 },
    { id: 'kid', label: 'Kid 4–5 (40%)', shortLabel: 'Kid', color: '#00e5ff', totalYds: 2640, rating: null, slope: null, scale: 0.40 },
  ];
  const linksTees = [
    { id: 'back', label: 'Back (100%)', shortLabel: 'Back', color: '#f59e0b', totalYds: 2480, rating: null, slope: null, scale: 1.0 },
    { id: 'middle', label: 'Middle (85%)', shortLabel: 'Mid', color: '#f8fafc', totalYds: 2108, rating: null, slope: null, scale: 0.85 },
    { id: 'forward', label: 'Forward (65%)', shortLabel: 'Fwd', color: '#fb7185', totalYds: 1612, rating: null, slope: null, scale: 0.65 },
    { id: 'kid', label: 'Kid 4–5 (40%)', shortLabel: 'Kid', color: '#00e5ff', totalYds: 992, rating: null, slope: null, scale: 0.40 },
  ];

  const mockGolfApi = Object.assign({}, golfMod, {
    getTeePresets: (courseId) => (String(courseId || '').startsWith('windsor') ? windsorTees : linksTees),
    getHoleYardage: (hole, teeId) => {
      const p = [...windsorTees, ...linksTees].find((t) => t.id === teeId);
      return Math.round((hole.yds || 350) * (p ? p.scale : 1.0));
    },
    getAllTeeOrigins: (hole) => [
      { id: 'black', label: 'Black', color: '#1e293b', yds: hole.yds, x: 0, y: 0 },
      { id: 'blue', label: 'Blue', color: '#3b82f6', yds: Math.round(hole.yds * 0.93), x: 0, y: 20 },
      { id: 'white', label: 'White', color: '#f8fafc', yds: Math.round(hole.yds * 0.85), x: 0, y: 45 },
      { id: 'red', label: 'Red', color: '#ef4444', yds: Math.round(hole.yds * 0.76), x: 0, y: 75 },
    ],
  });

  const mockLinks3D = {
    isWebGLAvailable: () => true,
    createLinks3DRenderer: () => {
      let isMnt = false;
      let cam = 'tee';
      return {
        mount: () => { isMnt = true; return true; },
        isMounted: () => isMnt,
        loadHole: () => true,
        syncState: () => true,
        animateFlight: (_fl, cb) => { cb?.(); return true; },
        cancelAnimations: () => {},
        setCameraMode: (m) => { cam = m; return cam; },
        getCameraMode: () => cam,
        resetCamera: () => true,
        resize: () => true,
        dispose: () => { isMnt = false; },
      };
    },
  };

  const minimapMock = makeMock2DCtx();
  const ids = [
    'mode-gamelab', 'gl-track-links', 'gl-track-unreal', 'gl-track-gspro',
    'links-canvas', 'links-3d-canvas', 'gl-minimap-canvas', 'gl-viewport-hud',
    'gl-map-toggle', 'gl-routing-badge', 'gl-course-select', 'gl-mode-select', 'gl-tee-select',
    'gl-links-title', 'gl-links-holes', 'gl-links-hud', 'gl-links-players', 'gl-links-aim',
    'gl-links-log', 'gl-links-leaderboard', 'gl-links-scorecard', 'gl-btn-save-round',
    'gl-gs-preset-windsor', 'gl-gs-draft-name', 'gl-gs-draft-loc', 'gl-gs-draft-designer',
    'gl-gs-draft-par', 'gl-gs-draft-holes', 'gl-gs-draft-diff', 'gl-gs-draft-cats',
    'gl-gs-draft-preview', 'gl-gs-cli-hint',
  ];
  const domMap = new Map(ids.map((id) => [id, makeEl(id)]));
  domMap.get('mode-gamelab').classList.add('active');
  const mmEl = domMap.get('gl-minimap-canvas');
  mmEl.width = 136;
  mmEl.height = 216;
  mmEl.getContext = (k) => (k === '2d' ? minimapMock.ctx : null);

  const keyListeners = [];
  const prevWin = globalThis.window;
  const prevDoc = globalThis.document;
  globalThis.window = {
    ShotLabGolfGame: mockGolfApi,
    ShotLabLinks3D: mockLinks3D,
    addEventListener: (evt, fn, cap) => { if (evt === 'keydown') keyListeners.push({ fn, cap }); },
    removeEventListener: (evt, fn) => {
      const idx = keyListeners.findIndex((l) => l.fn === fn);
      if (idx >= 0) keyListeners.splice(idx, 1);
    },
  };
  globalThis.document = {
    querySelector: () => null,
    querySelectorAll: () => [],
  };

  try {
    const store = golfMod.createGolfGameStore('windsor_18');
    // Inject Hole #3 iconic landmarks & rich lastFlight + sample scores (eagle, birdie, par, bogey, double)
    const holes = store.getCourseHoles();
    holes[2] = {
      ...holes[2],
      landmarks: [
        { id: 'silo1', type: 'silo', label: 'West Silo', x: -34, y: 165, r: 4.5, h: 21 },
        { id: 'silo2', type: 'silo', label: 'East Silo', x: -24, y: 170, r: 4.5, h: 21 },
        { id: 'barn1', type: 'barn', label: 'Sonoma Ranch Barn', x: -44, y: 155, w: 12, d: 16, h: 9 },
        { id: 'br1', type: 'bridge', label: 'Creek Bridge #3', x: -16, y: 190, w: 3.5, d: 12 },
        { id: 'ch1', type: 'clubhouse', label: 'Windsor Clubhouse', x: 40, y: 335, w: 22, d: 14 },
        { id: 'fn1', type: 'fence', x1: -48, y1: 40, x2: -52, y2: 140, h: 1.4 },
      ],
    };
    store.selectHole(2); // Hole #3 (Par 4)
    store.state.teePreset = 'black';
    store.state.holeScores[0] = 2; // Eagle on Par 4
    store.state.holeScores[1] = 3; // Birdie on Par 4
    store.state.holeScores[2] = 4; // Par on Par 4
    store.state.holeScores[3] = 6; // Bogey on Par 5
    store.state.holeScores[4] = 5; // Double bogey on Par 3
    store.state.lastFlight = {
      holeIdx: 2,
      club: 'DR',
      carryYds: 252,
      totalYds: 274,
      apexFt: 94,
      ballSpeedMph: 151,
      offlineYds: 4.2,
      proxFt: 155,
      outcome: 'fairway',
      lie: 'fairway',
      from: { x: 0, y: 0 },
      to: { x: 4.2, y: 274 },
    };

    const snap = {
      shotRoutingMode: 'practice',
      settings: { studio: { gameLab: { activeTrack: 'links', gameMode: 'solo', rendererMode: '3d', linksCourseId: 'windsor_18' }, wedgeMatrix: [] } },
    };

    const ctrl = gameLabMod.createGameLabController({
      $: (id) => domMap.get(id) || null,
      esc: (s) => String(s ?? ''),
      api: {
        updateStudioState: async () => snap,
        setShotRoutingMode: async () => ({ ok: true }),
        getGameLabRounds: async () => ({ rounds: [] }),
        saveGameLabRound: async () => ({ ok: true, rounds: [] }),
      },
      getState: () => snap,
      openDrawerWithDrill: () => {},
      showToast: () => {},
      golfGameStore: store,
    });

    ctrl.init();
    ctrl.render(snap);

    // 3. Dynamic Windsor tee selector populated with real tees & yardages
    const teeHtml = domMap.get('gl-tee-select').innerHTML;
    assert.ok(teeHtml.includes('value="black"') && teeHtml.includes('6,599y'), `Expected Black 6,599y in #gl-tee-select, got: ${teeHtml}`);
    assert.ok(teeHtml.includes('value="blue"') && teeHtml.includes('6,125y'), 'Expected Blue 6,125y in #gl-tee-select');
    assert.ok(teeHtml.includes('value="white"') && teeHtml.includes('5,595y'), 'Expected White 5,595y in #gl-tee-select');
    assert.ok(teeHtml.includes('value="red"') && teeHtml.includes('5,026y'), 'Expected Red 5,026y in #gl-tee-select');
    assert.ok(teeHtml.includes('value="kid"'), 'Expected Kid tee in #gl-tee-select');

    // 4. Broadcast Viewport HUD shows exact yardage, elevation delta, tee dot + rating/slope & shot telemetry
    const vpHtml = domMap.get('gl-viewport-hud').innerHTML;
    assert.ok(vpHtml.includes('325y'), 'Broadcast HUD must include exact active tee yardage');
    assert.ok(vpHtml.includes('Tee→Pin'), 'Broadcast HUD must include Tee→Pin elevation change badge');
    assert.ok(vpHtml.includes('gl-tee-dot'), 'Broadcast HUD must include active tee color dot');
    assert.ok(vpHtml.includes('72.8 / 139'), 'Broadcast HUD must include course rating/slope');
    assert.ok(vpHtml.includes('252y carry') && vpHtml.includes('274y tot') && vpHtml.includes('151 mph') && vpHtml.includes('4y R'), 'Broadcast HUD must include full last-shot telemetry strip');
    assert.ok(vpHtml.includes('[M] Map'), 'Broadcast HUD must include [M] Map hint');

    // 5. Live Overhead Minimap rendered in 3D mode with grouped '2 Silos', 'Bridge', 'Clubhouse' & no 'Barn' collision
    assert.equal(mmEl.style.display, 'block', 'Minimap canvas must be visible in 3D mode');
    assert.ok(minimapMock.calls.fillRect > 0 && minimapMock.calls.arc > 0 && minimapMock.calls.stroke > 0, 'Minimap must paint geometry on 2D context');
    assert.ok(minimapMock.calls.fillText.some((t) => t.includes('2 Silos')), `Minimap must group twin silos as "2 Silos", got: ${minimapMock.calls.fillText.join(', ')}`);
    assert.ok(minimapMock.calls.fillText.includes('Bridge'), 'Minimap must use crisp short label "Bridge"');
    assert.ok(minimapMock.calls.fillText.includes('Clubhouse'), 'Minimap must use crisp short label "Clubhouse"');
    assert.ok(!minimapMock.calls.fillText.includes('Barn'), 'Minimap must skip Barn text label when 2 Silos is present on same hole');

    // Hole title keeps official selected-tee yardage (325y) even when remainingYds shrinks mid-hole
    store.state.remainingYds = 148;
    ctrl.render(snap);
    assert.ok(domMap.get('gl-links-title').textContent.includes('325y'), `Hole title must show official tee yardage 325y, got: ${domMap.get('gl-links-title').textContent}`);
    assert.ok(!domMap.get('gl-links-title').textContent.includes('148y'), 'Hole title must not shrink to mid-hole remainingYds');

    // Toggle minimap via #gl-map-toggle button
    assert.equal(ctrl.isMinimapVisible(), true);
    domMap.get('gl-map-toggle').onclick();
    assert.equal(ctrl.isMinimapVisible(), false);
    assert.equal(mmEl.style.display, 'none', 'Minimap must hide when toggled OFF');
    assert.ok(domMap.get('gl-map-toggle').textContent.includes('OFF'));

    // Toggle minimap back ON via [M] keyboard shortcut (and verify stopPropagation prevents Mat Glance hijack)
    assert.equal(keyListeners.length, 1, 'Controller must register capture-phase keydown listener');
    assert.equal(keyListeners[0].cap, true, 'Keydown listener must use capture phase');
    let stopped = false;
    keyListeners[0].fn({
      key: 'm',
      target: { tagName: 'BODY' },
      stopPropagation: () => { stopped = true; },
      stopImmediatePropagation: () => { stopped = true; },
    });
    assert.equal(stopped, true, '[M] in Game Lab Links must stop propagation so Mat Glance does not hijack');
    assert.equal(ctrl.isMinimapVisible(), true, '[M] key must toggle minimap back ON');
    assert.equal(mmEl.style.display, 'block');

    // 6. Interactive 18-hole Broadcast Scorecard renders Out/In/Tot + eagle/birdie/par/bogey/double badges + clickable holes
    const scHtml = domMap.get('gl-links-scorecard').innerHTML;
    assert.ok(scHtml.includes('gl-sc-table'), 'Scorecard table must render');
    assert.ok(scHtml.includes('>OUT<') && scHtml.includes('>IN<') && scHtml.includes('>TOT<'), '18H scorecard must include OUT, IN, TOT columns');
    assert.ok(scHtml.includes('6,599'), 'Scorecard must include exact 18H total yardage');
    assert.ok(scHtml.includes('gl-sc-badge eagle'), 'Scorecard must style Eagle badge');
    assert.ok(scHtml.includes('gl-sc-badge birdie'), 'Scorecard must style Birdie badge');
    assert.ok(scHtml.includes('gl-sc-badge par'), 'Scorecard must style Par badge');
    assert.ok(scHtml.includes('gl-sc-badge bogey'), 'Scorecard must style Bogey badge');
    assert.ok(scHtml.includes('gl-sc-badge double'), 'Scorecard must style Double Bogey badge');
    assert.ok(scHtml.includes('data-gl-sc-hole="17"'), 'Scorecard must provide clickable jump button for all 18 holes');
    assert.ok(!/\bonclick\s*=/i.test(scHtml), 'Scorecard HTML must adhere strictly to CSP (zero inline onclick=)');

    // 7. Family Scramble dropdowns offer real Windsor tees & last-shot lie badge uses fl.lie || fl.outcome (not gs.lie === 'tee')
    store.setGameMode('scramble');
    store.selectHole(2);
    store.state.lie = 'tee';
    store.state.lastFlight = {
      holeIdx: 2,
      club: 'DR',
      carryYds: 245,
      totalYds: 268,
      apexFt: 88,
      proxFt: 165,
      outcome: 'fairway',
      from: { x: 0, y: 0 },
      to: { x: 2, y: 268 },
    };
    ctrl.render(snap);
    const plHtml = domMap.get('gl-links-players').innerHTML;
    assert.ok(plHtml.includes('value="black"') && plHtml.includes('value="blue"') && plHtml.includes('value="red"'), 'Family Scramble tee selects must offer real Windsor tees');
    const scrVpHtml = domMap.get('gl-viewport-hud').innerHTML;
    assert.ok(scrVpHtml.includes('gl-vp-lie-badge fairway') && scrVpHtml.includes('>FAIRWAY<'), `Scramble HUD must show FAIRWAY from fl.outcome when gs.lie is tee, got: ${scrVpHtml}`);

    // 7b. [P2 Regression] Minimap stays hidden when links3d.mount() fails (links3d.isMounted() === false)
    ctrl.destroy();
    const failMountLinks3D = {
      isWebGLAvailable: () => true,
      createLinks3DRenderer: () => ({
        mount: () => false,
        isMounted: () => false,
        dispose: () => {},
        cancelAnimations: () => {},
      }),
    };
    globalThis.window.ShotLabLinks3D = failMountLinks3D;
    const ctrlFail = gameLabMod.createGameLabController({
      $: (id) => domMap.get(id) || null,
      esc: (s) => String(s ?? ''),
      api: {
        updateStudioState: async () => snap,
        setShotRoutingMode: async () => ({ ok: true }),
        getGameLabRounds: async () => ({ rounds: [] }),
        saveGameLabRound: async () => ({ ok: true, rounds: [] }),
      },
      getState: () => snap,
      openDrawerWithDrill: () => {},
      showToast: () => {},
      golfGameStore: store,
    });
    ctrlFail.init();
    ctrlFail.render(snap);
    assert.equal(mmEl.style.display, 'none', 'Minimap must stay hidden when WebGL mount fails (links3d.isMounted() === false)');
    ctrlFail.destroy();
    globalThis.window.ShotLabLinks3D = mockLinks3D;

    // 8. Track C Windsor preset updates CLI validator hint to courses/windsor_golf_club
    ctrl.init();
    domMap.get('gl-gs-preset-windsor').onclick();
    assert.equal(
      domMap.get('gl-gs-cli-hint').textContent,
      'python courses/opcd_toolkit/validate_course_pack.py courses/windsor_golf_club',
      'Track C CLI hint must point to courses/windsor_golf_club when Windsor preset is loaded'
    );

    // 9. Clean destroy removes keydown listener
    ctrl.destroy();
    assert.equal(keyListeners.length, 0, 'destroy() must remove keydown listener cleanly');
  } finally {
    if (prevWin === undefined) delete globalThis.window;
    else globalThis.window = prevWin;
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
  }
});

test('Next-level 3D realism & interactive UI: native understory, creek ravine, houses, green slope grid [G], flyover [F] & click-to-aim minimap', () => {
  // 1. Strict CSP & new buttons in index.html
  const html = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'index.html'), 'utf8');
  assert.ok(!/\bon(click|change|input|keydown|load)\s*=/i.test(html), 'index.html must contain ZERO inline event handlers');
  assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html), 'index.html must contain ZERO inline <script> blocks');
  assert.ok(html.includes('id="gl-grid-toggle"'), 'index.html must include #gl-grid-toggle');
  assert.ok(html.includes('id="gl-flyover-btn"'), 'index.html must include #gl-flyover-btn');

  // 2. 3D scene tests with REAL Three.js + 100% geometry/material disposal tracker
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
  const trackGeo = (C) => class extends C { constructor(...a) { super(...a); createdGeos.add(this); } };
  const trackMat = (C) => class extends C { constructor(...a) { super(...a); createdMats.add(this); } };

  let lastScene = null;
  let lastCam = null;
  let lastControls = null;
  let simNow = 1000;
  let nextRafId = 1;
  const rafMap = new Map();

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
    TorusGeometry: trackGeo(RealTHREE.TorusGeometry),
    TubeGeometry: trackGeo(RealTHREE.TubeGeometry),
    ExtrudeGeometry: trackGeo(RealTHREE.ExtrudeGeometry),
    MeshBasicMaterial: trackMat(RealTHREE.MeshBasicMaterial),
    MeshLambertMaterial: trackMat(RealTHREE.MeshLambertMaterial),
    MeshStandardMaterial: trackMat(RealTHREE.MeshStandardMaterial),
    LineBasicMaterial: trackMat(RealTHREE.LineBasicMaterial),
    WebGLRenderer: class {
      constructor(opts) {
        this.domElement = opts.canvas;
        this.shadowMap = { enabled: false, type: null };
      }
      setPixelRatio() {}
      setSize() {}
      render(scene, cam) {
        lastScene = scene;
        lastCam = cam;
      }
      dispose() {}
    },
    OrbitControls: class {
      constructor() {
        this.target = new RealTHREE.Vector3();
        this.listeners = {};
        lastControls = this;
      }
      addEventListener(e, fn) { this.listeners[e] = fn; }
      removeEventListener(e, fn) { if (this.listeners[e] === fn) delete this.listeners[e]; }
      update() {}
      dispose() {}
    },
  });

  const stepRaf = (dt) => {
    simNow += dt;
    const entries = [...rafMap.entries()];
    rafMap.clear();
    for (const [, fn] of entries) fn(simNow);
    return entries.length;
  };

  const prevThree = globalThis.THREE;
  const prevRaf = globalThis.requestAnimationFrame;
  const prevCancelRaf = globalThis.cancelAnimationFrame;
  const prevPerf = globalThis.performance;
  const prevWin = globalThis.window;
  const prevDoc = globalThis.document;

  globalThis.THREE = SpyTHREE;
  globalThis.requestAnimationFrame = (fn) => {
    const id = nextRafId;
    nextRafId += 1;
    rafMap.set(id, fn);
    return id;
  };
  globalThis.cancelAnimationFrame = (id) => { rafMap.delete(id); };
  globalThis.performance = { now: () => simNow };

  try {
    const baseH1 = windsorCourse.holes[0];
    const richNativeHole = {
      ...baseH1,
      waterZone: null,
      waterZones: [],
      waterType: 'none',
      nativeZones: [
        { xMin: -58, xMax: -32, yMin: 55, yMax: 340, kind: 'riparian_creek', label: 'Windsor Creek Ravine' },
        { xMin: 28, xMax: 52, yMin: 80, yMax: 310, kind: 'dense_grass', label: 'Sonoma Fescue' },
      ],
      landmarks: [
        ...(baseH1.landmarks || []),
        { id: 'sonoma_home_1', type: 'house', label: 'Sonoma Home', x: -55, y: 260, w: 13, d: 10, h: 6.0, rotDeg: 12 },
      ],
    };

    const r = links3d.createLinks3DRenderer(makeEl('links-3d-canvas'));
    assert.equal(r.mount(), true);
    const store = golfMod.createGolfGameStore('windsor_18');
    store.selectHole(0);
    assert.equal(r.loadHole(richNativeHole, store.state), true);

    // Check native understory clumps (InstancedMesh), sunken creek trickle, house landmark, and green slope grid
    let understoryClumps = null;
    let riparianCreek = null;
    let houseGroup = null;
    let greenGrid = null;
    lastScene.traverse((obj) => {
      if (obj.name === 'native_understory_clumps') understoryClumps = obj;
      if (obj.name === 'riparian_creek_0') riparianCreek = obj;
      if (obj.name === 'landmark_house_sonoma_home_1') houseGroup = obj;
      if (obj.name === 'green_slope_grid') greenGrid = obj;
    });

    assert.ok(understoryClumps && understoryClumps.isInstancedMesh, 'buildNativeUnderstory must render single InstancedMesh for grass/brush clumps');
    assert.ok(understoryClumps.count >= 80 && understoryClumps.count <= 240, `Expected 80-240 native clumps, got ${understoryClumps.count}`);
    for (let k = 0; k < understoryClumps.instanceMatrix.array.length; k += 1) {
      assert.ok(Number.isFinite(understoryClumps.instanceMatrix.array[k]), 'Native understory matrix must be finite');
    }
    assert.ok(riparianCreek && riparianCreek.isMesh, 'riparian_creek nativeZone must render subtle sunken creek trickle');
    // [P1 Regression] Creek ribbon vertices must sit ABOVE terrain height (not buried below depth buffer)
    const creekPos = riparianCreek.geometry.attributes.position;
    for (let i = 0; i < creekPos.count; i += 1) {
      const vx = creekPos.getX(i);
      const vy = creekPos.getY(i);
      const vz = creekPos.getZ(i);
      const groundY = golfMod.getHoleTerrainHeightFt(richNativeHole, vx, -vz) / 3.0;
      assert.ok(vy > groundY + 0.01, `Creek vertex Y (${vy.toFixed(4)}) must sit above terrain (${groundY.toFixed(4)})`);
    }
    assert.ok(houseGroup, 'type: "house" landmark must render Sonoma neighborhood house group');
    assert.ok(greenGrid, 'buildGreenSlopeGrid must build green_slope_grid group');

    // Green slope grid starts hidden in Tee Cam off the green, toggles cleanly, auto-shows in Pin Cam / on green,
    // AND [P2 Regression] can be force-hidden via setGreenGridVisible(false) while in Pin Cam!
    assert.equal(r.isGreenGridVisible(), false);
    assert.equal(r.isGreenGridRendered(), false);
    assert.equal(r.setGreenGridVisible(true), true);
    assert.equal(r.isGreenGridRendered(), true);
    assert.equal(r.setGreenGridVisible(false), false);
    assert.equal(r.isGreenGridRendered(), false);
    r.setCameraMode('pin');
    assert.equal(r.isGreenGridRendered(), true, 'Green slope grid must auto-show in Pin Cam');
    assert.equal(r.setGreenGridVisible(false), false, '[P2] setGreenGridVisible(false) must force-hide grid in Pin Cam');
    assert.equal(r.isGreenGridRendered(), false, '[P2] Green slope grid must stay hidden in Pin Cam when force-off');
    assert.equal(r.setGreenGridVisible(null), true, 'setGreenGridVisible(null) restores Pin Cam auto-show');
    r.setCameraMode('tee');
    assert.equal(r.isGreenGridRendered(), false, 'Green slope grid hides back in Tee Cam when off green');
    store.state.lie = 'green';
    r.syncState(store.state);
    assert.equal(r.isGreenGridRendered(), true, 'Green slope grid must auto-show when putting on green');
    store.state.lie = 'tee';
    r.syncState(store.state);

    // Cinematic 4.2s Hole Flyover + [P1 Regression] survives syncState() on fresh tee box (lastFlight: null)!
    const teeCamZ = lastCam.position.z;
    let flyRes = null;
    assert.equal(r.startFlyover((res) => { flyRes = res; }), true);
    assert.equal(r.isFlyoverActive(), true);
    stepRaf(2000); // ~halfway down fairway
    const midFlyZ = lastCam.position.z;
    assert.ok(Number.isFinite(lastCam.position.x) && Number.isFinite(lastCam.position.y) && Number.isFinite(midFlyZ));
    assert.ok(midFlyZ < teeCamZ - 40, `Mid-flyover camera must glide downrange past tee (z=${midFlyZ} vs tee=${teeCamZ})`);
    // Simulate unrelated onState / [M] syncState heartbeat with lastFlight: null on tee box -> flyover MUST continue!
    store.state.lastFlight = null;
    r.syncState(store.state);
    assert.equal(r.isFlyoverActive(), true, '[P1] syncState(freshTeeState) must NOT abort active 3D flyover');
    assert.equal(flyRes, null, '[P1] Flyover callback must not fire prematurely on syncState heartbeat');
    for (let k = 0; r.isFlyoverActive() && k < 20; k += 1) stepRaf(350);
    assert.equal(r.isFlyoverActive(), false);
    assert.deepEqual(flyRes, { completed: true });

    // Start second flyover and cancel via OrbitControls 'start'
    let cancelRes = null;
    assert.equal(r.startFlyover((res) => { cancelRes = res; }), true);
    assert.equal(r.isFlyoverActive(), true);
    lastControls.listeners.start?.();
    assert.equal(r.isFlyoverActive(), false, 'OrbitControls drag start must cancel flyover immediately');
    assert.deepEqual(cancelRes, { completed: false });

    // Switch holes & dispose -> 0 leaked geometries, 0 leaked materials!
    assert.equal(r.loadHole(golfMod.LINKS_HOLES[0], golfMod.createGolfGameStore().state), true);
    r.dispose();
    const leakedGeos = [...createdGeos].filter((g) => !disposedGeos.has(g));
    const leakedMats = [...createdMats].filter((m) => !disposedMats.has(m));
    assert.equal(leakedGeos.length, 0, `Expected 0 leaked geometries, found ${leakedGeos.length}`);
    assert.equal(leakedMats.length, 0, `Expected 0 leaked materials, found ${leakedMats.length}`);

    // 3. Interactive Click-to-Aim Minimap + [G] Green Grid + [F] Flyover hotkeys in gameLabController
    const mmMock = makeMock2DCtx();
    const ids = [
      'mode-gamelab', 'gl-track-links', 'gl-track-unreal', 'gl-track-gspro',
      'links-canvas', 'links-3d-canvas', 'gl-minimap-canvas', 'gl-viewport-hud',
      'gl-map-toggle', 'gl-grid-toggle', 'gl-flyover-btn', 'gl-routing-badge',
      'gl-course-select', 'gl-mode-select', 'gl-tee-select', 'gl-links-title',
      'gl-links-holes', 'gl-links-hud', 'gl-links-players', 'gl-links-aim',
      'gl-links-log', 'gl-links-leaderboard', 'gl-links-scorecard',
    ];
    const dom = new Map(ids.map((id) => [id, makeEl(id)]));
    dom.get('mode-gamelab').classList.add('active');
    const mmEl = dom.get('gl-minimap-canvas');
    mmEl.width = 136;
    mmEl.height = 216;
    mmEl.getContext = (k) => (k === '2d' ? mmMock.ctx : null);
    mmEl.getBoundingClientRect = () => ({ left: 0, top: 0, width: 136, height: 216 });

    let gridVisibleArg = false;
    let flyoverRunning = false;
    let flyoverDone = null;
    const stubLinks3D = {
      isWebGLAvailable: () => true,
      createLinks3DRenderer: () => {
        let mnt = false;
        let cam = 'tee';
        return {
          mount: () => { mnt = true; return true; },
          isMounted: () => mnt,
          loadHole: () => true,
          syncState: () => true,
          animateFlight: (_f, cb) => { cb?.(); return true; },
          setGreenGridVisible: (v) => { gridVisibleArg = v; return v; },
          startFlyover: (cb) => { flyoverRunning = true; flyoverDone = cb; return true; },
          isFlyoverActive: () => flyoverRunning,
          cancelAnimations: () => { flyoverRunning = false; },
          setCameraMode: (m) => { cam = m; return cam; },
          getCameraMode: () => cam,
          resetCamera: () => true,
          resize: () => true,
          dispose: () => { mnt = false; flyoverRunning = false; },
        };
      },
    };

    const keyHandlers = [];
    globalThis.window = {
      ShotLabGolfGame: golfMod,
      ShotLabLinks3D: stubLinks3D,
      addEventListener: (e, fn, cap) => { if (e === 'keydown') keyHandlers.push({ fn, cap }); },
      removeEventListener: (e, fn) => {
        const i = keyHandlers.findIndex((h) => h.fn === fn);
        if (i >= 0) keyHandlers.splice(i, 1);
      },
    };
    globalThis.document = { querySelector: () => null, querySelectorAll: () => [] };

    const ctrlStore = golfMod.createGolfGameStore('windsor_18');
    ctrlStore.getCourseHoles()[0] = richNativeHole;
    ctrlStore.selectHole(0);
    const snap = {
      shotRoutingMode: 'practice',
      settings: { studio: { gameLab: { activeTrack: 'links', gameMode: 'solo', rendererMode: '3d', linksCourseId: 'windsor_18' }, wedgeMatrix: [] } },
    };
    const ctrl = gameLabMod.createGameLabController({
      $: (id) => dom.get(id) || null,
      esc: (s) => String(s ?? ''),
      api: {
        updateStudioState: async () => snap,
        setShotRoutingMode: async () => ({ ok: true }),
        getGameLabRounds: async () => ({ rounds: [] }),
        saveGameLabRound: async () => ({ ok: true, rounds: [] }),
      },
      getState: () => snap,
      openDrawerWithDrill: () => {},
      showToast: () => {},
      golfGameStore: ctrlStore,
    });
    ctrl.init();
    ctrl.render(snap);

    assert.ok(mmMock.calls.fillText.includes('Click map to aim'), 'Minimap must render "Click map to aim" footer hint');

    // [P2 Regression] Clicks on minimap top header (py < 19) & bottom footer (py > H - 13) are ignored
    assert.equal(mmEl.onclick({ clientX: 68, clientY: 8 }), null, 'Top header strip click must be ignored');
    assert.equal(mmEl.onclick({ clientX: 68, clientY: 210 }), null, 'Bottom footer strip click must be ignored');
    assert.equal(ctrl.getMinimapAimTarget(), null, 'Ignored chrome strip clicks must not set minimapAimTarget');

    // Click right of centerline mid-fairway -> sets positive aimDeg (+R), clamps [-20, 20], renders "Aim <N>y" pill
    const clickRes = mmEl.onclick({ clientX: 98, clientY: 112 });
    assert.ok(clickRes && clickRes.carryYds > 50, `Expected valid carryYds on minimap click, got ${JSON.stringify(clickRes)}`);
    assert.ok(clickRes.aimDeg > 0 && clickRes.aimDeg <= 20, `Expected positive right aimDeg in (0, 20], got ${clickRes.aimDeg}`);
    assert.equal(ctrlStore.state.aimOffsetDeg, clickRes.aimDeg, 'Minimap click must update golfGameStore aimOffsetDeg');
    assert.ok(mmMock.calls.fillText.some((t) => t === `Aim ${clickRes.carryYds}y`), `Minimap must draw "Aim ${clickRes.carryYds}y" reticle label`);

    // [P1 Regression] minimapAimTarget clears on tee change AND on incoming recorded shot
    dom.get('gl-tee-select').onchange({ target: { value: 'white' } });
    assert.equal(ctrl.getMinimapAimTarget(), null, 'Tee change must clear stale minimapAimTarget');
    assert.ok(mmEl.onclick({ clientX: 98, clientY: 112 }), 'Re-arm minimap target');
    assert.equal(ctrl.handleIncomingShot({ club: 'DR', flight: { carryYds: 220, totalYds: 240, offlineYds: 0 }, useExplicitDistance: true }), true);
    assert.equal(ctrl.getMinimapAimTarget(), null, 'Recorded shot must clear stale minimapAimTarget');

    // [G] hotkey toggles green slope grid; ignored inside <INPUT>; can force-hide in Pin Cam
    assert.equal(keyHandlers.length, 1);
    keyHandlers[0].fn({ key: 'g', target: { tagName: 'INPUT' }, stopPropagation() {}, stopImmediatePropagation() {} });
    assert.equal(ctrl.isGreenGridVisible(), false, '[G] must be ignored when focused in INPUT');
    keyHandlers[0].fn({ key: 'g', target: { tagName: 'BODY' }, stopPropagation() {}, stopImmediatePropagation() {} });
    assert.equal(ctrl.isGreenGridVisible(), true);
    assert.equal(gridVisibleArg, true);
    assert.ok(dom.get('gl-grid-toggle').textContent.includes('ON'));

    // [P2 Regression] Switch to Pin Cam -> auto ON -> press [G] to force OFF cleanly
    ctrlStore.state.lie = 'green';
    ctrl.render(snap);
    keyHandlers[0].fn({ key: 'g', target: { tagName: 'BODY' }, stopPropagation() {}, stopImmediatePropagation() {} });
    assert.equal(ctrl.isGreenGridVisible(), false, '[G] must force-hide green grid when auto-shown on green');
    assert.equal(gridVisibleArg, false);

    // [F] hotkey starts & stops 3D hole flyover
    keyHandlers[0].fn({ key: 'f', target: { tagName: 'BODY' }, stopPropagation() {}, stopImmediatePropagation() {} });
    assert.equal(ctrl.isFlyoverActive(), true);
    assert.ok(dom.get('gl-flyover-btn').textContent.includes('Stop'));
    keyHandlers[0].fn({ key: 'f', target: { tagName: 'BODY' }, stopPropagation() {}, stopImmediatePropagation() {} });
    assert.equal(ctrl.isFlyoverActive(), false);
    assert.ok(dom.get('gl-flyover-btn').textContent.includes('Flyover'));
    flyoverDone?.({ completed: true });

    // [P2 Regression] #gl-grid-toggle is disabled in 2.5D mode
    ctrl.destroy();
    const snap2d = {
      shotRoutingMode: 'practice',
      settings: { studio: { gameLab: { activeTrack: 'links', gameMode: 'solo', rendererMode: '2d', linksCourseId: 'windsor_18' }, wedgeMatrix: [] } },
    };
    const ctrl2d = gameLabMod.createGameLabController({
      $: (id) => dom.get(id) || null,
      esc: (s) => String(s ?? ''),
      api: {
        updateStudioState: async () => snap2d,
        setShotRoutingMode: async () => ({ ok: true }),
        getGameLabRounds: async () => ({ rounds: [] }),
        saveGameLabRound: async () => ({ ok: true, rounds: [] }),
      },
      getState: () => snap2d,
      openDrawerWithDrill: () => {},
      showToast: () => {},
      golfGameStore: ctrlStore,
    });
    ctrl2d.init();
    ctrl2d.render(snap2d);
    assert.equal(dom.get('gl-grid-toggle').disabled, true, '#gl-grid-toggle must be disabled in 2.5D mode');
    ctrl2d.destroy();
    assert.equal(keyHandlers.length, 0);
  } finally {
    RealTHREE.BufferGeometry.prototype.dispose = origGeoDispose;
    RealTHREE.Material.prototype.dispose = origMatDispose;
    if (prevThree === undefined) delete globalThis.THREE;
    else globalThis.THREE = prevThree;
    if (prevRaf === undefined) delete globalThis.requestAnimationFrame;
    else globalThis.requestAnimationFrame = prevRaf;
    if (prevCancelRaf === undefined) delete globalThis.cancelAnimationFrame;
    else globalThis.cancelAnimationFrame = prevCancelRaf;
    if (prevPerf === undefined) delete globalThis.performance;
    else globalThis.performance = prevPerf;
    if (prevWin === undefined) delete globalThis.window;
    else globalThis.window = prevWin;
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
  }
});
