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

const OFFICIAL_SCORECARD = [
  [1, 4, 386],
  [2, 4, 433],
  [3, 4, 325],
  [4, 5, 501],
  [5, 3, 160],
  [6, 4, 426],
  [7, 3, 214],
  [8, 4, 367],
  [9, 5, 547],
  [10, 5, 539],
  [11, 3, 185],
  [12, 4, 367],
  [13, 3, 192],
  [14, 4, 336],
  [15, 4, 358],
  [16, 4, 355],
  [17, 5, 493],
  [18, 4, 415],
];

function makeMock2DCanvas() {
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    setTransform: () => {},
    clearRect: () => {},
    createLinearGradient: () => ({ addColorStop: () => {} }),
    fillRect: () => {},
    strokeRect: () => {},
    beginPath: () => {},
    arc: () => {},
    stroke: () => {},
    fill: () => {},
    moveTo: () => {},
    lineTo: () => {},
    closePath: () => {},
    ellipse: () => {},
    save: () => {},
    restore: () => {},
    setLineDash: () => {},
    fillText: () => {},
  };
  return {
    width: 640,
    height: 360,
    clientWidth: 640,
    clientHeight: 360,
    getContext: (kind) => (kind === '2d' ? ctx : null),
  };
}

test('Windsor Golf Club module: UMD global, official 18-hole scorecard, safe lies, terrain & water non-overlap', () => {
  // Browser VM UMD export
  const src = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'courses', 'windsorGolfClub.js'), 'utf8');
  new vm.Script(src);
  const umdCtx = vm.createContext({ Object, Array, Number, String, Boolean, Math });
  umdCtx.window = umdCtx;
  vm.runInContext(src, umdCtx);
  assert.ok(umdCtx.ShotLabCourses && umdCtx.ShotLabCourses.windsor_golf_club, 'UMD must expose window.ShotLabCourses.windsor_golf_club');
  assert.equal(umdCtx.ShotLabCourses.windsor_golf_club.holes.length, 18);

  // Exact official scorecard verification
  assert.equal(windsorCourse.holes.length, 18);
  assert.equal(windsorCourse.front9.length, 9);
  assert.equal(windsorCourse.back9.length, 9);

  const frontPar = windsorCourse.front9.reduce((a, h) => a + h.par, 0);
  const backPar = windsorCourse.back9.reduce((a, h) => a + h.par, 0);
  const frontYds = windsorCourse.front9.reduce((a, h) => a + h.yds, 0);
  const backYds = windsorCourse.back9.reduce((a, h) => a + h.yds, 0);
  assert.equal(frontPar, 36);
  assert.equal(backPar, 36);
  assert.equal(frontPar + backPar, 72);
  assert.equal(frontYds, 3359);
  assert.equal(backYds, 3240);
  assert.equal(frontYds + backYds, 6599);

  const seenIds = new Set();
  for (let i = 0; i < 18; i += 1) {
    const hole = windsorCourse.holes[i];
    const [expNum, expPar, expYds] = OFFICIAL_SCORECARD[i];
    assert.equal(hole.num, expNum, `Hole index ${i} must be #${expNum}`);
    assert.equal(hole.par, expPar, `Hole #${expNum} must be Par ${expPar}`);
    assert.equal(hole.yds, expYds, `Hole #${expNum} must be ${expYds}y`);
    assert.equal(hole.altitudeFt, 105, `Hole #${expNum} must have altitudeFt 105`);
    assert.equal(hole.theme, 'sonoma_oak');
    assert.equal(hole.stimp, 10.5);
    assert.ok(!seenIds.has(hole.id), `Duplicate hole id ${hole.id}`);
    seenIds.add(hole.id);
    assert.ok(typeof hole.subtitle === 'string' && hole.subtitle.length > 10);
    assert.ok(Array.isArray(hole.trees) && hole.trees.length >= 6);

    // Safe dry tee (0, 0)
    const teeLie = golfMod.classifyLandingLie(hole, 0, 0);
    assert.notEqual(teeLie, 'water', `H#${expNum} tee (0,0) must not be in water`);
    assert.notEqual(teeLie, 'bunker', `H#${expNum} tee (0,0) must not be in bunker`);
    assert.notEqual(teeLie, 'green', `H#${expNum} tee (0,0) must not be on green`);

    // Safe dry dropZone
    assert.ok(hole.dropZone && Number.isFinite(hole.dropZone.x) && Number.isFinite(hole.dropZone.y));
    const dzLie = golfMod.classifyLandingLie(hole, hole.dropZone.x, hole.dropZone.y);
    assert.notEqual(dzLie, 'water', `H#${expNum} dropZone must stay dry`);
    assert.notEqual(dzLie, 'bunker', `H#${expNum} dropZone must not be in bunker`);
    assert.notEqual(dzLie, 'green', `H#${expNum} dropZone must not be on green`);

    // Green lie at pin
    assert.equal(golfMod.classifyLandingLie(hole, hole.green.cx, hole.green.cy), 'green', `H#${expNum} pin must be on green`);

    // Finite terrain height & slope across the hole
    for (const [x, y] of [[0, 0], [hole.green.cx, hole.green.cy], [-24, hole.yds * 0.5], [24, hole.yds * 0.5], [hole.dropZone.x, hole.dropZone.y]]) {
      const hFt = golfMod.getHoleTerrainHeightFt(hole, x, y);
      const sl = golfMod.getHoleTerrainSlope(hole, x, y);
      assert.ok(Number.isFinite(hFt), `H#${expNum} height non-finite at (${x},${y})`);
      assert.ok(Number.isFinite(sl.slopeX) && Number.isFinite(sl.slopeZ) && Number.isFinite(sl.gradePct), `H#${expNum} slope non-finite`);
    }

    // Non-overlapping waterZones when multiple
    const waterBoxes = Array.isArray(hole.waterZones) && hole.waterZones.length
      ? hole.waterZones
      : (hole.waterZone ? [hole.waterZone] : []);
    if (waterBoxes.length > 1) {
      for (let a = 0; a < waterBoxes.length; a += 1) {
        for (let b = a + 1; b < waterBoxes.length; b += 1) {
          const bA = waterBoxes[a];
          const bB = waterBoxes[b];
          const xOv = Math.min(bA.xMax ?? Infinity, bB.xMax ?? Infinity) - Math.max(bA.xMin ?? -Infinity, bB.xMin ?? -Infinity);
          const yOv = Math.min(bA.yMax ?? Infinity, bB.yMax ?? Infinity) - Math.max(bA.yMin ?? -Infinity, bB.yMin ?? -Infinity);
          assert.ok(xOv <= 0 || yOv <= 0, `H#${expNum} waterZones[${a}] and [${b}] must not overlap`);
        }
      }
    }

    // Strict zero-overlap check: 0 interior fairway or bunker points may fall inside any waterZone
    if (waterBoxes.length > 0) {
      const inBox = (wz, px, py) => {
        if (wz.xMax !== undefined && wz.xMax !== null && !(px <= wz.xMax)) return false;
        if (wz.xMin !== undefined && wz.xMin !== null && !(px > wz.xMin)) return false;
        if (wz.yMin !== undefined && wz.yMin !== null && !(py >= wz.yMin)) return false;
        if (wz.yMax !== undefined && wz.yMax !== null && !(py <= wz.yMax)) return false;
        return true;
      };
      const assertEllipseClearOfWater = (el, label) => {
        for (let ix = -10; ix <= 10; ix += 1) {
          for (let iy = -10; iy <= 10; iy += 1) {
            const u = ix / 10;
            const v = iy / 10;
            if (u * u + v * v <= 1.0) {
              const px = el.cx + u * el.rx;
              const py = el.cy + v * el.ry;
              assert.equal(
                waterBoxes.some((wz) => inBox(wz, px, py)),
                false,
                `H#${expNum} ${label} point (${px.toFixed(1)}, ${py.toFixed(1)}) must not fall inside any waterZone`
              );
            }
          }
        }
      };
      for (let fi = 0; fi < (hole.fairways || []).length; fi += 1) {
        assertEllipseClearOfWater(hole.fairways[fi], `fairways[${fi}]`);
      }
      for (let bi = 0; bi < (hole.bunkers || []).length; bi += 1) {
        assertEllipseClearOfWater(hole.bunkers[bi], `bunkers[${bi}]`);
      }
    }

    // All 4 handicap tee presets safe & dry
    for (const presetId of ['back', 'middle', 'forward', 'kid']) {
      const origin = golfMod.computeTeeOrigin(hole, presetId);
      const lie = golfMod.classifyLandingLie(hole, origin.x, origin.y);
      assert.notEqual(lie, 'water', `H#${expNum} ${presetId} tee in water`);
      assert.notEqual(lie, 'bunker', `H#${expNum} ${presetId} tee in bunker`);
      assert.notEqual(lie, 'green', `H#${expNum} ${presetId} tee on green`);
    }

    // Good test swing stays dry & 2.5D canvas renders cleanly
    const st = golfMod.createGolfGameStore('windsor_18');
    st.selectHole(i);
    const goodRes = st.simulateTestSwing('good');
    assert.equal(goodRes.recorded, true);
    assert.notEqual(goodRes.outcome, 'water', `H#${expNum} good test swing must stay dry`);
    assert.equal(golfMod.renderGolfHoleCanvas(makeMock2DCanvas(), st.state, 1.0), true);

    if (hole.waterZone || (Array.isArray(hole.waterZones) && hole.waterZones.length)) {
      const stW = golfMod.createGolfGameStore('windsor_18');
      stW.selectHole(i);
      const wRes = stW.simulateTestSwing('water');
      assert.equal(wRes.recorded, true);
      assert.equal(wRes.outcome, 'water', `H#${expNum} water test swing must hit water`);
    }
  }
});

test('golfGame.js multi-course: windsor_front9, windsor_back9 & windsor_18 across Solo, CTP-10 & Family Scramble', () => {
  const courseList = golfMod.getCourses();
  const courseIds = courseList.map((c) => c.id);
  assert.deepEqual(courseIds, ['shotlab_links', 'windsor_front9', 'windsor_back9', 'windsor_18']);

  // Default stays shotlab_links (9 holes)
  const store = golfMod.createGolfGameStore();
  assert.equal(store.state.courseId, 'shotlab_links');
  assert.equal(store.getCourseHoles().length, 9);

  // Switch to windsor_front9
  assert.equal(store.setCourse('windsor_front9'), 'windsor_front9');
  assert.equal(store.getCourse().par, 36);
  assert.equal(store.getCourse().yds, 3359);
  assert.equal(store.getCourseHoles().length, 9);
  assert.equal(store.currentHole().num, 1);
  assert.equal(store.currentHole().yds, 386);

  // Switch to windsor_back9
  assert.equal(store.setCourse('windsor_back9'), 'windsor_back9');
  assert.equal(store.getCourse().par, 36);
  assert.equal(store.getCourse().yds, 3240);
  assert.equal(store.currentHole().num, 10);
  assert.equal(store.currentHole().yds, 539);

  // Switch to windsor_18 & verify Solo 18H navigation + scorecard summary
  assert.equal(store.setCourse('windsor_18'), 'windsor_18');
  assert.equal(store.getCourseHoles().length, 18);
  assert.equal(store.state.holeScores.length, 18);
  store.selectHole(17); // #18 Clubhouse Finisher
  assert.equal(store.currentHole().num, 18);
  assert.equal(store.currentHole().yds, 415);
  store.advanceHole(); // wraps to #1
  assert.equal(store.currentHole().num, 1);

  // Live Launch Pro shot on Windsor #1 uses altitudeFt: 105 cleanly
  const liveShot = store.applyShot({
    club: 'DR',
    ball: { speed: 152, vla: 12.2, hla: 0, spin: 2650, spin_axis: 0 },
  });
  assert.equal(liveShot.recorded, true);
  assert.ok(liveShot.flight.carryYds > 200 && liveShot.flight.points3d.length >= 20);

  // CTP-10 on windsor_18 rotates across all 4 real Windsor Par 3s (#5, #7, #11, #13)
  assert.equal(store.setMode('ctp'), 'ctp');
  const seenPar3Nums = new Set();
  for (let shot = 1; shot <= 10; shot += 1) {
    const h = store.currentHole();
    assert.equal(h.par, 3, `Windsor CTP hole #${h.num} must be a Par 3`);
    seenPar3Nums.add(h.num);
    const res = store.simulateTestSwing('good');
    assert.equal(res.recorded, true);
    assert.equal(res.attempt, shot);
    if (shot < 10) {
      assert.equal(store.advanceCtpHole(), true);
    }
  }
  assert.deepEqual([...seenPar3Nums].sort((a, b) => a - b), [5, 7, 11, 13], 'Windsor 18 CTP must rotate through real Par 3s #5, #7, #11, #13');
  const ctpSum = store.getScorecardSummary();
  assert.equal(ctpSum.courseId, 'windsor_18');
  assert.equal(ctpSum.courseName, 'Windsor GC — Full 18');
  assert.equal(ctpSum.ctp.complete, true);
  assert.equal(ctpSum.ctp.attempts, 10);

  // Family Scramble with Kid tee preset on Windsor #9 (547y Par 5) & #13 (192y over-water Par 3)
  store.setPlayers([
    { id: 'dad', name: 'Dad', teePreset: 'back' },
    { id: 'kid', name: 'Kid', teePreset: 'kid' },
  ]);
  assert.equal(store.setMode('scramble'), 'scramble');
  store.selectHole(8); // #9 547y Par 5
  assert.equal(store.state.ballPos.y, 0);
  const s1 = store.simulateTestSwing('good');
  assert.equal(s1.scrambleCycleComplete, false);
  assert.equal(store.state.activePlayerIdx, 1);
  assert.ok(store.state.ballPos.y > 280, `Kid tee on 547y #9 should move way up (got y=${store.state.ballPos.y})`);
  const s2 = store.simulateTestSwing('good');
  assert.equal(s2.scrambleCycleComplete, true);
  assert.equal(store.state.strokeNum, 1);

  // #13 over-water Par 3 with Kid tee stays dry and offers a friendly <= 85y carry
  store.selectHole(12); // #13 192y
  assert.equal(store.currentHole().num, 13);
  const kOrigin13 = golfMod.computeTeeOrigin(store.currentHole(), 'kid');
  assert.notEqual(golfMod.classifyLandingLie(store.currentHole(), kOrigin13.x, kOrigin13.y), 'water');
  const kDist13 = Math.hypot(store.currentHole().green.cx - kOrigin13.x, store.currentHole().green.cy - kOrigin13.y);
  assert.ok(kDist13 <= 85, `H#13 Kid tee carry (${kDist13.toFixed(1)}y) should be <= 85y`);

  // H#10 straight tee corridor (190-240y) stays dry, dogleg fairway isn't lifted into perimeter hills,
  // and Test Shot ('good') aims down dogleg fairways on H#10 & H#16
  const h10 = windsorCourse.holes[9];
  for (const yTest of [190, 210, 225, 240]) {
    assert.notEqual(golfMod.classifyLandingLie(h10, 0, yTest), 'water', `H#10 straight drive (0, ${yTest}) must stay dry`);
  }
  const h10Fw0 = h10.fairways[0];
  const h10FwElev = golfMod.getHoleTerrainHeightFt(h10, h10Fw0.cx, h10Fw0.cy);
  const h10BaseElev = h10.terrainProfile.teeElevFt + (h10.terrainProfile.greenElevFt - h10.terrainProfile.teeElevFt) * (h10Fw0.cy / h10.yds);
  assert.ok(
    Math.abs(h10FwElev - h10BaseElev) <= (h10.terrainProfile.fairwayMoundFt || 3.5) + 0.5,
    `Dogleg fairway center elevation (${h10FwElev}ft) must not receive perimeter hill lift above base (${h10BaseElev.toFixed(1)}ft)`
  );

  const dgStore = golfMod.createGolfGameStore('windsor_18');
  dgStore.selectHole(9); // H#10 dogleg right
  const dg10 = dgStore.simulateTestSwing('good');
  assert.equal(dg10.recorded, true);
  assert.notEqual(dg10.outcome, 'water');
  assert.ok(dg10.flight.to.x > 25, `H#10 dogleg Test Shot should aim down right fairway (got to.x=${dg10.flight.to.x})`);

  dgStore.selectHole(15); // H#16 dogleg right
  const dg16 = dgStore.simulateTestSwing('good');
  assert.equal(dg16.recorded, true);
  assert.notEqual(dg16.outcome, 'water');
  assert.ok(dg16.flight.to.x > 25, `H#16 dogleg Test Shot should aim down right fairway (got to.x=${dg16.flight.to.x})`);
});

test('links3d.js renders Windsor #9 (547y Par 5), #13 (192y over-water Par 3) & #18 (415y) with zero NaN and clean disposal', () => {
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
    Set,
    Array,
    Number,
    Object,
  });
  vmCtx.window = vmCtx;
  vmCtx.self = vmCtx;
  vm.runInContext(threeSrc, vmCtx);
  const RealTHREE = vmCtx.THREE;

  const stats = {
    lastScene: null,
    lastCam: null,
    renderCalls: 0,
    rendererDisposed: 0,
    controlsDisposed: 0,
    geoDisposed: new Set(),
    matDisposed: new Set(),
  };

  const origGeoDispose = RealTHREE.BufferGeometry.prototype.dispose;
  const origMatDispose = RealTHREE.Material.prototype.dispose;
  RealTHREE.BufferGeometry.prototype.dispose = function () {
    stats.geoDisposed.add(this);
    return origGeoDispose.call(this);
  };
  RealTHREE.Material.prototype.dispose = function () {
    stats.matDisposed.add(this);
    return origMatDispose.call(this);
  };

  const SpyTHREE = Object.assign({}, RealTHREE, {
    WebGLRenderer: class {
      constructor(opts) {
        this.domElement = opts.canvas;
        this.shadowMap = { enabled: false, type: null };
      }
      setPixelRatio() {}
      setSize() {}
      render(scene, cam) {
        stats.renderCalls += 1;
        stats.lastScene = scene;
        stats.lastCam = cam;
      }
      dispose() {
        stats.rendererDisposed += 1;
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
        stats.controlsDisposed += 1;
      }
    },
  });

  const mockCanvas = {
    width: 640,
    height: 360,
    clientWidth: 640,
    clientHeight: 360,
    addEventListener() {},
    removeEventListener() {},
  };

  const prevThree = globalThis.THREE;
  globalThis.THREE = SpyTHREE;

  try {
    const r = links3d.createLinks3DRenderer(mockCanvas);
    assert.equal(r.mount(), true);

    const store = golfMod.createGolfGameStore('windsor_18');
    for (const idx of [8, 12, 17]) { // H9 (547y Par 5), H13 (192y over-water Par 3), H18 (415y finisher)
      store.selectHole(idx);
      const hole = store.currentHole();
      assert.equal(r.loadHole(hole, store.state), true);

      // Verify camera pose finite in all 3 modes
      for (const camMode of ['tee', 'chase', 'pin']) {
        r.setCameraMode(camMode);
        assert.ok(
          Number.isFinite(stats.lastCam.position.x)
          && Number.isFinite(stats.lastCam.position.y)
          && Number.isFinite(stats.lastCam.position.z),
          `Non-finite camera position on Windsor #${hole.num} in ${camMode} mode`
        );
      }

      // Verify zero NaN across terrain vertices, vertex colors, and instanced tree matrices
      let checkedTerrain = false;
      let treeMeshes = 0;
      stats.lastScene.traverse((obj) => {
        if (obj.isInstancedMesh) {
          treeMeshes += 1;
          const arr = obj.instanceMatrix?.array || [];
          for (let k = 0; k < arr.length; k += 1) {
            assert.ok(Number.isFinite(arr[k]), `NaN in InstancedMesh matrix on Windsor #${hole.num}`);
          }
        }
        if (obj.geometry?.type === 'PlaneGeometry' && obj.geometry.attributes?.position && obj.geometry.attributes?.color) {
          checkedTerrain = true;
          const pos = obj.geometry.attributes.position.array;
          const col = obj.geometry.attributes.color.array;
          for (let k = 0; k < pos.length; k += 1) {
            assert.ok(Number.isFinite(pos[k]), `NaN in terrain position on Windsor #${hole.num}`);
          }
          for (let k = 0; k < col.length; k += 1) {
            assert.ok(Number.isFinite(col[k]), `NaN in terrain color on Windsor #${hole.num}`);
          }
        }
      });
      assert.equal(checkedTerrain, true, `Terrain mesh must exist on Windsor #${hole.num}`);
      assert.equal(treeMeshes, 2, `Instanced oak trees (trunks + canopies) must exist on Windsor #${hole.num}`);

      // Animate a real test shot synchronously (no RAF in Node) and verify zero NaN
      const shot = store.simulateTestSwing('good');
      assert.equal(r.animateFlight(shot.flight), true);
      assert.equal(r.syncState(store.state), true);
    }

    r.dispose();
    assert.equal(r.isMounted(), false);
    assert.equal(stats.rendererDisposed, 1);
    assert.equal(stats.controlsDisposed, 1);
    assert.ok(stats.geoDisposed.size >= 10);
    assert.ok(stats.matDisposed.size >= 8);
  } finally {
    RealTHREE.BufferGeometry.prototype.dispose = origGeoDispose;
    RealTHREE.Material.prototype.dispose = origMatDispose;
    if (prevThree === undefined) delete globalThis.THREE;
    else globalThis.THREE = prevThree;
  }
});

test('gameLabController.js & index.html: course selector, 18H pills, Windsor Track C preset & strict CSP', async () => {
  // 1. Strict CSP & DOM wiring checks on index.html
  const html = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'index.html'), 'utf8');
  assert.ok(!/\bonclick\s*=/i.test(html), 'index.html must contain zero inline onclick= handlers');
  assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html), 'index.html must contain zero inline <script> blocks');
  const windsorIdx = html.indexOf('<script src="courses/windsorGolfClub.js"></script>');
  const golfIdx = html.indexOf('<script src="golfGame.js"></script>');
  assert.ok(windsorIdx > 0 && golfIdx > windsorIdx, 'courses/windsorGolfClub.js must load right before golfGame.js');
  assert.ok(html.includes('id="gl-course-select"'), 'index.html must include #gl-course-select');
  assert.ok(html.includes('value="windsor_18"'), 'index.html must include windsor_18 option');
  assert.ok(html.includes('id="gl-gs-preset-windsor"'), 'index.html must include #gl-gs-preset-windsor');

  // 2. Controller course switch + dynamic Solo 18H label + Save Round courseId/courseName + Track C Windsor preset
  const makeEl = (id, value = '') => ({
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
      toggle(c, f) { if (f === undefined) f = !this._s.has(c); if (f) this._s.add(c); else this._s.delete(c); },
      contains(c) { return this._s.has(c); },
    },
    getContext: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
  });

  const ids = [
    'mode-gamelab', 'gl-track-links', 'gl-track-unreal', 'gl-track-gspro', 'links-canvas', 'links-3d-canvas',
    'gl-routing-badge', 'gl-course-select', 'gl-mode-select', 'gl-tee-select', 'gl-links-title', 'gl-links-holes',
    'gl-links-hud', 'gl-links-players', 'gl-links-aim', 'gl-links-log', 'gl-links-leaderboard',
    'gl-btn-save-round', 'gl-gs-preset-windsor', 'gl-gs-draft-name', 'gl-gs-draft-loc', 'gl-gs-draft-designer',
    'gl-gs-draft-par', 'gl-gs-draft-holes', 'gl-gs-draft-diff', 'gl-gs-draft-cats', 'gl-gs-draft-preview',
  ];
  const domMap = new Map(ids.map((id) => [id, makeEl(id)]));
  const soloOption = { value: 'solo', textContent: 'Solo 9H' };
  domMap.get('gl-mode-select').querySelector = (sel) => (sel === 'option[value="solo"]' ? soloOption : null);

  const catCheckboxes = [
    { value: 'forgiving-scoring', checked: false },
    { value: 'drills-playground', checked: false },
    { value: 'links-dunes', checked: true },
  ];
  domMap.get('gl-gs-draft-cats').querySelectorAll = (sel) => (
    sel.includes(':checked') ? catCheckboxes.filter((c) => c.checked) : catCheckboxes
  );

  const savedPayloads = [];
  const studioUpdates = [];
  const toasts = [];
  const store = golfMod.createGolfGameStore();
  const snap = {
    shotRoutingMode: 'practice',
    settings: { studio: { gameLab: { activeTrack: 'links', gameMode: 'solo', rendererMode: '2d' }, wedgeMatrix: [] } },
  };

  const prevDoc = globalThis.document;
  globalThis.document = { querySelectorAll: () => [] };
  try {
    const ctrl = gameLabMod.createGameLabController({
      $: (id) => domMap.get(id) || null,
      esc: (s) => String(s ?? ''),
      api: {
        updateStudioState: async (p) => { studioUpdates.push(p); return snap; },
        setShotRoutingMode: async (m) => ({ ok: true, shotRoutingMode: m }),
        getGameLabRounds: async () => ({ rounds: [] }),
        saveGameLabRound: async (p) => { savedPayloads.push(p); return { ok: true, rounds: [p] }; },
      },
      getState: () => snap,
      openDrawerWithDrill: () => {},
      showToast: (m) => toasts.push(m),
      golfGameStore: store,
    });

    ctrl.init();
    ctrl.render(snap);
    assert.equal(soloOption.textContent, 'Solo 9H');

    // Switch to windsor_18 via #gl-course-select
    domMap.get('gl-course-select').value = 'windsor_18';
    domMap.get('gl-course-select').onchange({ target: { value: 'windsor_18' } });
    assert.equal(store.state.courseId, 'windsor_18');
    assert.equal(soloOption.textContent, 'Solo 18H');
    assert.ok(domMap.get('gl-links-title').textContent.includes('Windsor GC — Full 18'));
    assert.ok(domMap.get('gl-links-holes').innerHTML.includes('data-gl-hole="17"'), '18-hole mode must render hole #18 pill');
    assert.ok(studioUpdates.some((u) => u?.gameLab?.linksCourseId === 'windsor_18'));

    // Hole out Hole #1 and Save Round -> verify courseId & courseName in payload and leaderboard
    for (let s = 0; s < 5 && store.state.lie !== 'holed'; s += 1) {
      store.simulateTestSwing('good');
    }
    assert.equal(store.state.lie, 'holed');
    await domMap.get('gl-btn-save-round').onclick();
    assert.equal(savedPayloads.length, 1);
    assert.equal(savedPayloads[0].courseId, 'windsor_18');
    assert.equal(savedPayloads[0].courseName, 'Windsor GC — Full 18');
    assert.ok(domMap.get('gl-links-leaderboard').innerHTML.includes('Windsor GC — Full 18'));

    // Click Track C Windsor preset button -> populates form & generates validated Windsor JS snippet
    domMap.get('gl-gs-preset-windsor').onclick();
    assert.equal(domMap.get('gl-gs-draft-name').value, 'Windsor Golf Club');
    assert.equal(domMap.get('gl-gs-draft-loc').value, 'Windsor, CA');
    assert.equal(domMap.get('gl-gs-draft-designer').value, 'Fred Bliss (original) / ShotLab-OPCD');
    assert.equal(domMap.get('gl-gs-draft-diff').value, 'moderate');
    assert.equal(domMap.get('gl-gs-draft-holes').value, '18');
    assert.equal(domMap.get('gl-gs-draft-par').value, '72');

    const snippet = domMap.get('gl-gs-draft-preview').textContent;
    assert.ok(snippet.includes('"id": "windsor_golf_club_ca_opcd_gsp"'));
    assert.ok(snippet.includes('"altitudeFt": 105'));
    assert.ok(snippet.includes('"black": 6599'));
    assert.ok(snippet.includes('"white": 5595'));
    assert.ok(snippet.includes('"red": 5026'));
    assert.ok(snippet.includes('"par": 72'));
    assert.ok(snippet.includes('"holes": 18'));
    assert.ok(toasts.some((t) => /Windsor Golf Club/i.test(t)));

    // Dogleg Aim Range: verify ±15° buttons are rendered for dogleg holes like H#10 & H#16
    assert.ok(domMap.get('gl-links-aim').innerHTML.includes('data-gl-aim="-15"'), 'Aim bar must include -15° dogleg button');
    assert.ok(domMap.get('gl-links-aim').innerHTML.includes('data-gl-aim="15"'), 'Aim bar must include +15° dogleg button');
  } finally {
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
  }
});

test('P0/P1 regressions: main.js persistence (linksCourseId/courseId/courseName) & links3d zero VRAM alloc on dry holes', () => {
  // 1. main.js sanitizeStudioState + sanitizeGameLabRoundEntry VM verification
  const mainSrc = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  const sanMatch = mainSrc.match(/const VALID_MAT_TYPES[\s\S]+?\nconst runtime = \{/);
  assert.ok(sanMatch, 'main.js sanitizer slice must locate cleanly');

  const roundStart = mainSrc.indexOf('function sanitizeGameLabRoundEntry(');
  const roundEnd = mainSrc.indexOf('\nfunction readGameLabDataRaw()');
  assert.ok(roundStart > 0 && roundEnd > roundStart, 'main.js sanitizeGameLabRoundEntry slice must locate cleanly');

  const vmCtx = vm.createContext({
    Date,
    Math,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Set,
  });
  vm.runInContext(
    `${sanMatch[0].replace(/\nconst runtime = \{$/, '\n')}\n${mainSrc.slice(roundStart, roundEnd)}\n` +
    'globalThis.__api = { defaultStudioState, sanitizeStudioState, sanitizeGameLabRoundEntry };',
    vmCtx
  );
  const { defaultStudioState, sanitizeStudioState, sanitizeGameLabRoundEntry } = vmCtx.__api;

  const def = defaultStudioState();
  // sanitizeStudioState(patch, prev) signature:
  const patched = sanitizeStudioState({ gameLab: { linksCourseId: 'windsor_18' } }, def);
  assert.equal(patched.gameLab.linksCourseId, 'windsor_18', 'sanitizeStudioState must persist allowlisted linksCourseId');

  const kept = sanitizeStudioState({ gameLab: { gimmeFt: 10 } }, patched);
  assert.equal(kept.gameLab.linksCourseId, 'windsor_18', 'sanitizeStudioState must retain previous linksCourseId across unrelated patches');

  const rejected = sanitizeStudioState({ gameLab: { linksCourseId: 'bogus_evil_course' } }, patched);
  assert.equal(rejected.gameLab.linksCourseId, 'windsor_18', 'sanitizeStudioState must reject non-allowlisted linksCourseId');

  const freshBad = sanitizeStudioState({ gameLab: { linksCourseId: 'bogus_evil_course' } }, def);
  assert.equal(freshBad.gameLab.linksCourseId, 'shotlab_links', 'Invalid linksCourseId with no prior course falls back to shotlab_links');

  const roundOut = sanitizeGameLabRoundEntry({
    id: 'glr_test_1',
    ts: '2026-12-02T19:00:00.000Z',
    courseId: '  windsor_18  ',
    courseName: '  Windsor GC — Full 18  ',
    mode: 'solo',
    teePreset: 'back',
    holeCount: 18,
    totalStrokes: 76,
    totalPar: 72,
    holeScores: Array(18).fill(4),
  });
  assert.equal(roundOut.courseId, 'windsor_18', 'sanitizeGameLabRoundEntry must preserve trimmed courseId');
  assert.equal(roundOut.courseName, 'Windsor GC — Full 18', 'sanitizeGameLabRoundEntry must preserve trimmed courseName');

  const legacyRound = sanitizeGameLabRoundEntry({
    id: 'glr_legacy',
    ts: '2026-12-01T10:00:00.000Z',
    mode: 'solo',
    holeCount: 9,
    totalStrokes: 36,
    totalPar: 34,
  });
  assert.equal('courseId' in legacyRound, false, 'Legacy rounds without courseId stay clean');
  assert.equal('courseName' in legacyRound, false, 'Legacy rounds without courseName stay clean');

  // 2. links3d.js dry-hole VRAM leak check: loading dry Windsor H#5 allocates 0 water textures or water materials
  const threeSrc = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'vendor', 'three.bundle.min.js'), 'utf8');
  const threeCtx = vm.createContext({
    window: {},
    self: {},
    document: undefined,
    navigator: {},
    console,
    performance,
    Math,
    Float32Array,
    Set,
    Array,
    Number,
    Object,
  });
  threeCtx.window = threeCtx;
  threeCtx.self = threeCtx;
  vm.runInContext(threeSrc, threeCtx);
  const RealTHREE = threeCtx.THREE;

  let canvasTextureAllocs = 0;
  let waterMaterialAllocs = 0;

  const SpyTHREE = Object.assign({}, RealTHREE, {
    CanvasTexture: class extends RealTHREE.Texture {
      constructor(img) {
        super(img);
        canvasTextureAllocs += 1;
      }
    },
    MeshStandardMaterial: class extends RealTHREE.MeshStandardMaterial {
      constructor(opts) {
        super(opts);
        if (opts && opts.transparent === true && opts.opacity === 0.84) {
          waterMaterialAllocs += 1;
        }
      }
    },
    WebGLRenderer: class {
      constructor(opts) {
        this.domElement = opts.canvas;
        this.shadowMap = { enabled: false, type: null };
      }
      setPixelRatio() {}
      setSize() {}
      render() {}
      dispose() {}
    },
    OrbitControls: class {
      constructor() {
        this.target = new RealTHREE.Vector3();
      }
      addEventListener() {}
      removeEventListener() {}
      update() {}
      dispose() {}
    },
  });

  const mockCanvas = {
    width: 640,
    height: 360,
    clientWidth: 640,
    clientHeight: 360,
    addEventListener() {},
    removeEventListener() {},
  };

  const prevThree = globalThis.THREE;
  const prevDoc = globalThis.document;
  globalThis.THREE = SpyTHREE;
  globalThis.document = {
    createElement: () => ({
      width: 128,
      height: 128,
      getContext: (kind) => (
        kind === '2d'
          ? { fillStyle: '', fillRect() {} }
          : { getExtension: () => ({ loseContext() {} }) }
      ),
    }),
  };

  try {
    const r = links3d.createLinks3DRenderer(mockCanvas);
    assert.equal(r.mount(), true);

    const store = golfMod.createGolfGameStore('windsor_18');
    // Load dry Windsor H#5 (no water zones) -> must allocate 0 water textures and 0 water materials
    store.selectHole(4); // H#5 Signature Bunkers (dry)
    assert.equal(r.loadHole(store.currentHole(), store.state), true);
    assert.equal(canvasTextureAllocs, 0, 'Dry Windsor H#5 must allocate 0 water bump CanvasTextures');
    assert.equal(waterMaterialAllocs, 0, 'Dry Windsor H#5 must allocate 0 water MeshStandardMaterials');

    // Load wet Windsor H#13 -> allocates exactly 1 water bump texture + 1 water material
    store.selectHole(12); // H#13 Lake Carry
    assert.equal(r.loadHole(store.currentHole(), store.state), true);
    assert.equal(canvasTextureAllocs, 1, 'Wet Windsor H#13 should allocate 1 water bump CanvasTexture');
    assert.equal(waterMaterialAllocs, 1, 'Wet Windsor H#13 should allocate 1 water MeshStandardMaterial');

    r.dispose();
  } finally {
    if (prevThree === undefined) delete globalThis.THREE;
    else globalThis.THREE = prevThree;
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
  }
});
