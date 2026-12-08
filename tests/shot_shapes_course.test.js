'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const SS_PATH = path.join(ROOT, 'renderer', 'courses', 'shotShapesCourse.js');
const GG_PATH = path.join(ROOT, 'renderer', 'golfGame.js');
const L3D_PATH = path.join(ROOT, 'renderer', 'links3d.js');
const CTRL_PATH = path.join(ROOT, 'renderer', 'gameLabController.js');
const INDEX_PATH = path.join(ROOT, 'renderer', 'index.html');
const MAIN_PATH = path.join(ROOT, 'main.js');
const THREE_PATH = path.join(ROOT, 'renderer', 'vendor', 'three.bundle.min.js');

const SS = require(SS_PATH);
const GG = require(GG_PATH);
const L3D = require(L3D_PATH);
const CTRL = require(CTRL_PATH);

test('Shot Shapes Course module: UMD global, 9 holes, safe geometry, custom 3D obstacles & guideArcs', () => {
  assert.equal(SS.holes.length, 9);
  assert.equal(SS.meta.isShotShapesCourse, true);
  assert.equal(typeof SS.evaluateShotShape, 'function');

  const expectedTags = [
    'Draw', 'Low Punch', 'Start Line', 'High & Soft', 'Low Runner',
    'Fade', 'High Tower', 'Stinger', 'Knockdown Wedge',
  ];
  assert.deepStrictEqual(SS.holes.map((h) => h.shapeChallenge.tag), expectedTags);

  for (const h of SS.holes) {
    assert.ok(Array.isArray(h.shapeChallenge.guideArc) && h.shapeChallenge.guideArc.length >= 4, `H${h.num} missing guideArc`);
    assert.ok(h.shapeChallenge.demoShot && h.shapeChallenge.missDemoShot, `H${h.num} missing demo/miss shots`);
    assert.equal(GG.classifyLandingLie(h, h.green.cx, h.green.cy), 'green', `H${h.num} pin not green`);
    const teeLie = GG.classifyLandingLie(h, 0, 0);
    assert.ok(!['water', 'bunker', 'green'].includes(teeLie), `H${h.num} tee unsafe: ${teeLie}`);
    const dzLie = GG.classifyLandingLie(h, h.dropZone.x, h.dropZone.y);
    assert.ok(!['water', 'bunker', 'green'].includes(dzLie), `H${h.num} dropZone unsafe: ${dzLie}`);
  }

  // Verify custom 3D obstacle landmarks on H2, H3, H7
  assert.ok(SS.holes[1].landmarks.some((l) => l.type === 'canopy_arch' && l.clearanceFt === 20));
  assert.ok(SS.holes[2].landmarks.some((l) => l.type === 'tree_gate' && l.gapW === 6 && l.y === 60));
  assert.ok(SS.holes[6].landmarks.some((l) => l.type === 'pine_wall' && l.heightFt === 48));

  // Browser VM UMD global check
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(SS_PATH, 'utf8'), sandbox);
  assert.equal(sandbox.window.ShotLabCourses.shot_shapes_course.holes.length, 9);
});

test('Shot Shapes Course evaluator: 9/9 PASS on demoShot, 9/9 FAIL on missDemoShot (RH + LH) & Foam-Ball Night relaxation', () => {
  assert.ok(GG.getCourses().some((c) => c.id === 'shot_shapes_9'), 'shot_shapes_9 must be registered in golfGame');

  for (const handedness of ['RH', 'LH']) {
    const store = GG.createGolfGameStore('shot_shapes_9');
    store.setShapeOptions({ handedness, foamMode: false });

    for (let i = 0; i < 9; i += 1) {
      store.selectHole(i);
      const passRes = store.simulateShapeDemo('pass');
      assert.equal(passRes.recorded, true, `${handedness} H${i + 1} pass demo failed to record`);
      assert.ok(passRes.flight && passRes.flight.shapeEval, `${handedness} H${i + 1} missing shapeEval`);
      assert.equal(
        passRes.flight.shapeEval.passed,
        true,
        `${handedness} H${i + 1} demoShot failed: ${JSON.stringify(passRes.flight.shapeEval.checks)}`
      );

      const missRes = store.simulateShapeDemo('miss');
      assert.equal(missRes.recorded, true, `${handedness} H${i + 1} miss demo failed to record`);
      assert.equal(
        missRes.flight.shapeEval.passed,
        false,
        `${handedness} H${i + 1} missDemoShot unexpectedly passed`
      );
    }

    // All 9 holes should be marked passed in shapeResults with personal best proximity tracked
    for (const h of SS.holes) {
      assert.equal(store.state.shapeResults[h.id].passed, true, `${handedness} ${h.id} not marked passed`);
      assert.ok(Number.isFinite(store.state.shapeResults[h.id].bestProxFt), `${handedness} ${h.id} missing bestProxFt`);
    }
  }

  // Foam-Ball Night mode: straight ball with correct start line (+2.4° R) & launch (13°) PASSES Dogleg Left (curve ignored)
  const foamStore = GG.createGolfGameStore('shot_shapes_9');
  foamStore.setShapeOptions({ handedness: 'RH', foamMode: true });
  foamStore.selectHole(0); // H1 Dogleg Left
  const foamShot = foamStore.applyShot({
    club: '3W',
    ballSpeed: 92, // shorter foam ball speed!
    vla: 13.0,
    hla: 2.4,
    backSpin: 1800,
    spinAxis: 0.0, // zero curve on foam ball
  });
  assert.equal(foamShot.flight.shapeEval.passed, true, 'Foam-ball mode must pass curve hole on start line + launch');
  assert.equal(foamShot.flight.shapeEval.foamRelaxed, true);
  assert.ok(foamShot.flight.shapeEval.checks.some((c) => c.label === 'Spin axis' && c.skipped === true));

  // Foam-Ball Night mode: Punch Out (non-curve) STILL enforces apex <= 20 ft & launch <= 12°
  foamStore.selectHole(1);
  const foamHighPunch = foamStore.applyShot({ club: '7i', ballSpeed: 112, vla: 18.5, hla: 0.2, backSpin: 6200, spinAxis: 0 });
  assert.equal(foamHighPunch.flight.shapeEval.passed, false, 'Punch Out must still reject high launch on foam-ball nights');
});

test('links3d.js renders all 9 Shot Shapes holes (canopy_arch, tree_gate, pine_wall, shot_shape_guide) with zero VRAM leaks', () => {
  const threeSrc = fs.readFileSync(THREE_PATH, 'utf8');
  const tCtx = vm.createContext({ window: {}, self: {}, console, Math, Float32Array, Uint16Array, Uint32Array });
  tCtx.window = tCtx;
  tCtx.self = tCtx;
  vm.runInContext(threeSrc, tCtx);
  const RealTHREE = tCtx.THREE;

  const createdGeos = new Set();
  const disposedGeos = new Set();
  const createdMats = new Set();
  const disposedMats = new Set();
  let lastScene = null;
  let rendererDisposed = 0;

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

  const track = (sc) => {
    sc?.traverse?.((o) => {
      if (o.geometry) createdGeos.add(o.geometry);
      if (o.material) {
        if (Array.isArray(o.material)) o.material.forEach((m) => createdMats.add(m));
        else createdMats.add(o.material);
      }
    });
  };

  const SpyTHREE = Object.create(RealTHREE);
  Object.defineProperty(SpyTHREE, 'WebGLRenderer', {
    value: function MockWebGLRenderer() {
      return {
        setPixelRatio() {},
        setSize() {},
        render(scene) { lastScene = scene; track(scene); },
        dispose() { rendererDisposed += 1; },
        shadowMap: { enabled: false, type: 0 },
        domElement: { width: 640, height: 360 },
      };
    },
  });
  Object.defineProperty(SpyTHREE, 'OrbitControls', {
    value: function MockOrbitControls() {
      return {
        target: new RealTHREE.Vector3(),
        enableDamping: false,
        update() {},
        dispose() {},
        addEventListener() {},
        removeEventListener() {},
      };
    },
  });

  const prevThree = globalThis.THREE;
  const prevGolf = globalThis.ShotLabGolfGame;
  const prevDoc = globalThis.document;
  globalThis.THREE = SpyTHREE;
  globalThis.ShotLabGolfGame = GG;
  globalThis.document = {
    createElement: () => ({
      width: 128,
      height: 128,
      getContext: () => ({
        fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '',
        fillRect() {}, strokeRect() {}, clearRect() {}, beginPath() {}, arc() {}, fill() {}, stroke() {},
        moveTo() {}, lineTo() {}, closePath() {}, fillText() {},
        createLinearGradient: () => ({ addColorStop() {} }),
        createRadialGradient: () => ({ addColorStop() {} }),
      }),
    }),
  };

  try {
    const canvas = { clientWidth: 640, clientHeight: 360, width: 640, height: 360, addEventListener() {}, removeEventListener() {} };
    const r = L3D.createLinks3DRenderer(canvas);
    assert.equal(r.mount(), true);

    const store = GG.createGolfGameStore('shot_shapes_9');
    const seenLandmarkNames = new Set();
    for (let i = 0; i < 9; i += 1) {
      store.selectHole(i);
      assert.equal(r.loadHole(store.currentHole(), store.state), true);
      let hasGuide = false;
      lastScene.traverse((o) => {
        if (o.name === 'shot_shape_guide') hasGuide = true;
        if (o.name && o.name.startsWith('landmark_')) seenLandmarkNames.add(o.name);
      });
      assert.equal(hasGuide, true, `Shot Shapes H${i + 1} missing 3D shot_shape_guide ribbon`);
    }

    assert.ok(seenLandmarkNames.has('landmark_canopy_ss_h02_canopy_arch'), 'Missing 3D 20ft canopy arch');
    assert.ok(seenLandmarkNames.has('landmark_gate_ss_h03_tree_gate'), 'Missing 3D 6-yd tree gate');
    assert.ok(seenLandmarkNames.has('landmark_pine_wall_ss_h07_pine_wall'), 'Missing 3D 48ft pine wall');

    r.dispose();
    assert.equal(rendererDisposed, 1);
    const leakedGeos = [...createdGeos].filter((g) => !disposedGeos.has(g));
    const leakedMats = [...createdMats].filter((m) => !disposedMats.has(m));
    assert.equal(leakedGeos.length, 0, `links3d.js leaked ${leakedGeos.length} geometries`);
    assert.equal(leakedMats.length, 0, `links3d.js leaked ${leakedMats.length} materials`);
  } finally {
    RealTHREE.BufferGeometry.prototype.dispose = origGeoDispose;
    RealTHREE.Material.prototype.dispose = origMatDispose;
    if (prevThree === undefined) delete globalThis.THREE;
    else globalThis.THREE = prevThree;
    if (prevGolf === undefined) delete globalThis.ShotLabGolfGame;
    else globalThis.ShotLabGolfGame = prevGolf;
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
  }
});

test('index.html, main.js & gameLabController.js: Shot Shapes deck, animated SVGs, Demo Shape button & strict CSP', () => {
  const html = fs.readFileSync(INDEX_PATH, 'utf8');
  assert.ok(!/\sonclick\s*=/i.test(html), 'CSP violation: inline onclick');
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  for (const m of scripts) {
    assert.ok(/\bsrc\s*=/i.test(m[1]), 'CSP violation: inline script');
    assert.equal(m[2].trim(), '', 'CSP violation: non-empty inline script');
  }
  assert.ok(html.indexOf('courses/shotShapesCourse.js') > 0 && html.indexOf('courses/shotShapesCourse.js') < html.indexOf('src="golfGame.js"'));
  assert.ok(html.includes('value="shot_shapes_9"'));
  assert.ok(html.includes('id="gl-shot-shapes-deck"'));
  assert.ok(html.includes('id="gl-shape-demo-btn"'));

  const mainSrc = fs.readFileSync(MAIN_PATH, 'utf8');
  assert.ok(mainSrc.includes("'shot_shapes_9'"), 'main.js VALID_LINKS_COURSES missing shot_shapes_9');

  // Verify controller renders all 9 animated SVG cards & evaluates Demo Shape into PASS badge
  const dom = new Map();
  const makeEl = (id) => {
    const el = {
      id,
      innerHTML: '',
      textContent: '',
      value: '',
      style: {},
      dataset: {},
      className: '',
      classList: { toggle() {}, add() {}, remove() {}, contains: () => false },
      querySelectorAll: () => [],
      querySelector: () => null,
    };
    dom.set(id, el);
    return el;
  };
  for (const id of [
    'gl-course-select', 'gl-mode-select', 'gl-tee-select', 'gl-links-title', 'gl-links-holes',
    'gl-links-hud', 'gl-viewport-hud', 'gl-links-scorecard', 'gl-shot-shapes-deck',
    'gl-shape-demo-btn', 'gl-shape-retry-btn', 'gl-links-aim', 'gl-links-log',
    'gl-links-leaderboard', 'gl-links-players', 'gl-routing-badge', 'links-canvas', 'links-3d-canvas',
  ]) makeEl(id);

  const prevGolf = globalThis.ShotLabGolfGame;
  globalThis.ShotLabGolfGame = GG;
  try {
    const store = GG.createGolfGameStore('shot_shapes_9');
    const ctrl = CTRL.createGameLabController({
      $: (id) => dom.get(id) || null,
      esc: (s) => String(s ?? ''),
      getState: () => ({ practiceMode: 'real', handedness: 'RH', settings: { studio: { gameLab: {} } } }),
      api: { updateStudioState() {}, getGameLabRounds: async () => ({ ok: true, rounds: [] }) },
      showToast() {},
      golfGameStore: store,
    });
    ctrl.init();
    ctrl.render({ practiceMode: 'real', handedness: 'RH', settings: { studio: { gameLab: {} } } });

    const deckHtml = dom.get('gl-shot-shapes-deck').innerHTML;
    assert.ok(deckHtml.includes('Shot Shapes Course'), 'Missing Shot Shapes deck header');
    assert.equal((deckHtml.match(/class="gl-shape-svg"/g) || []).length, 9, 'Must render 9 animated SVG diagrams');
    assert.equal((deckHtml.match(/gl-shape-arc-anim/g) || []).length, 9, 'All 9 SVGs must include animated trajectory stroke');
    assert.equal(dom.get('gl-shape-demo-btn').style.display, '');

    // Click ▶ Demo Shape -> should record PASS and render ✓ PASS breakdown in HUD
    dom.get('gl-shape-demo-btn').onclick();
    assert.ok(dom.get('gl-links-hud').innerHTML.includes('PASS · Draw'), 'HUD must display PASS · Draw breakdown');
    assert.ok(dom.get('gl-shot-shapes-deck').innerHTML.includes('1 / 9 PASSED'), 'Deck header must update passed counter');
    ctrl.destroy();
  } finally {
    if (prevGolf === undefined) delete globalThis.ShotLabGolfGame;
    else globalThis.ShotLabGolfGame = prevGolf;
  }
});
