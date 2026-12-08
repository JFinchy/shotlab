'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const TC_PATH = path.join(ROOT, 'renderer', 'courses', 'timberCreekGolfCourse.js');
const DH_PATH = path.join(ROOT, 'renderer', 'courses', 'darkHorseGolfClub.js');
const GOLF_GAME_PATH = path.join(ROOT, 'renderer', 'golfGame.js');
const LINKS3D_PATH = path.join(ROOT, 'renderer', 'links3d.js');
const INDEX_PATH = path.join(ROOT, 'renderer', 'index.html');
const MAIN_PATH = path.join(ROOT, 'main.js');
const THREE_PATH = path.join(ROOT, 'renderer', 'vendor', 'three.bundle.min.js');

const TC = require(TC_PATH);
const DH = require(DH_PATH);
const GG = require(GOLF_GAME_PATH);

function ellipseOverlapsBox(el, box) {
  const nx = Math.max(box.xMin, Math.min(box.xMax, el.cx));
  const ny = Math.max(box.yMin, Math.min(box.yMax, el.cy));
  const dx = (nx - el.cx) / Math.max(0.01, el.rx);
  const dy = (ny - el.cy) / Math.max(0.01, el.ry);
  return dx * dx + dy * dy <= 1.0;
}

function inEllipse(x, y, el) {
  const dx = (x - el.cx) / Math.max(0.01, el.rx);
  const dy = (y - el.cy) / Math.max(0.01, el.ry);
  return dx * dx + dy * dy <= 1.0;
}

function inWaterBox(wz, x, y, pad = 0) {
  return (
    x >= wz.xMin - pad &&
    x <= wz.xMax + pad &&
    y >= wz.yMin - pad &&
    y <= wz.yMax + pad
  );
}

function assertHoleGeometry(holes, label, expectedWaterNums, allowedSpecies) {
  for (const h of holes) {
    assert.ok(h.id && h.name && h.subtitle, `${label} H${h.num}: missing metadata`);
    assert.ok([3, 4, 5].includes(h.par), `${label} H${h.num}: invalid par ${h.par}`);
    assert.equal(GG.classifyLandingLie(h, 0, h.yds), 'green', `${label} H${h.num}: pin must be green`);
    const dzLie = GG.classifyLandingLie(h, h.dropZone.x, h.dropZone.y);
    assert.ok(!['water', 'bunker', 'green'].includes(dzLie), `${label} H${h.num}: unsafe dropZone lie ${dzLie}`);

    // Verify every official tee + kid tee sits on safe dry ground
    const origins = GG.getAllTeeOrigins(h);
    assert.ok(origins.length >= 5, `${label} H${h.num}: expected >=5 tee origins`);
    for (const orig of origins) {
      const lie = GG.classifyLandingLie(h, orig.x, orig.y);
      assert.ok(!['water', 'bunker', 'green'].includes(lie), `${label} H${h.num}: tee ${orig.id} unsafe lie ${lie}`);
      for (const wz of h.waterZones || []) {
        assert.ok(!inWaterBox(wz, orig.x, orig.y, 2.0), `${label} H${h.num}: tee ${orig.id} too close to water`);
      }
    }

    // Aerial-verified zero-fake-lakes check
    const isWet = expectedWaterNums.has(h.num);
    if (isWet) {
      assert.ok(Array.isArray(h.waterZones) && h.waterZones.length >= 1, `${label} H${h.num}: wet hole missing waterZones`);
      for (const wz of h.waterZones) {
        assert.ok(Number.isFinite(wz.xMin) && Number.isFinite(wz.xMax) && wz.xMin < wz.xMax);
        assert.ok(Number.isFinite(wz.yMin) && Number.isFinite(wz.yMax) && wz.yMin < wz.yMax);
        assert.ok(!ellipseOverlapsBox(h.green, wz), `${label} H${h.num}: green overlaps water`);
        for (const fw of h.fairways) {
          assert.ok(!ellipseOverlapsBox(fw, wz), `${label} H${h.num}: fairway overlaps water`);
        }
        for (const bk of h.bunkers) {
          assert.ok(!ellipseOverlapsBox(bk, wz), `${label} H${h.num}: bunker overlaps water`);
        }
      }
    } else {
      assert.equal((h.waterZones || []).length, 0, `${label} H${h.num}: dry hole must have ZERO waterZones`);
      assert.equal(h.waterZone, null, `${label} H${h.num}: dry hole must have null waterZone`);
      assert.equal(h.waterType, 'none', `${label} H${h.num}: dry hole waterType must be none`);
    }

    // Trees clear of fairways, greens, bunkers, water
    assert.ok(h.trees.length >= 20 && h.trees.length <= 76, `${label} H${h.num}: unexpected tree count ${h.trees.length}`);
    for (const tr of h.trees) {
      assert.ok(allowedSpecies.has(tr.species), `${label} H${h.num}: unexpected species ${tr.species}`);
      assert.ok(!inEllipse(tr.x, tr.y, h.green), `${label} H${h.num}: tree in green`);
      for (const fw of h.fairways) assert.ok(!inEllipse(tr.x, tr.y, fw), `${label} H${h.num}: tree in fairway`);
      for (const bk of h.bunkers) assert.ok(!inEllipse(tr.x, tr.y, bk), `${label} H${h.num}: tree in bunker`);
      for (const wz of h.waterZones || []) assert.ok(!inWaterBox(wz, tr.x, tr.y), `${label} H${h.num}: tree in water`);
    }
  }
}

test('Timber Creek (18H) + Sierra Pines (9H) module: UMD global, official scorecards, zero fake lakes & safe geometry', () => {
  assert.equal(TC.holes.length, 18);
  assert.equal(TC.front9.length, 9);
  assert.equal(TC.back9.length, 9);
  assert.equal(TC.sierraPines.length, 9);
  assert.equal(TC.meta.altitudeFt, 180);
  assert.equal(TC.sierraPinesMeta.altitudeFt, 180);

  // Official Timber Creek 5-tee totals
  const tcExpected = {
    black: [3240, 3248, 6488],
    blue: [2976, 3075, 6051],
    gold: [2763, 2890, 5653],
    red: [2556, 2648, 5204],
    white: [2094, 2184, 4278],
  };
  for (const [tid, [ef, eb, et]] of Object.entries(tcExpected)) {
    const f = TC.front9.reduce((a, h) => a + h.teeYardages[tid], 0);
    const b = TC.back9.reduce((a, h) => a + h.teeYardages[tid], 0);
    assert.deepStrictEqual([f, b, f + b], [ef, eb, et], `Timber Creek ${tid} tee total mismatch`);
  }

  // Official Sierra Pines 4-tee totals
  const spExpected = { black: 3175, blue: 3010, gold: 2825, red: 2610 };
  for (const [tid, et] of Object.entries(spExpected)) {
    const tot = TC.sierraPines.reduce((a, h) => a + h.teeYardages[tid], 0);
    assert.equal(tot, et, `Sierra Pines ${tid} tee total mismatch`);
  }

  assertHoleGeometry(TC.holes, 'Timber Creek', new Set([2, 3, 5, 6, 8, 9, 18]), new Set(['valley_oak']));
  assertHoleGeometry(TC.sierraPines, 'Sierra Pines', new Set([2, 3, 4, 6]), new Set(['valley_oak']));

  // Browser VM global check
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(TC_PATH, 'utf8'), sandbox);
  assert.equal(sandbox.window.ShotLabCourses.timber_creek_golf_course.holes.length, 18);
  assert.equal(sandbox.window.ShotLabCourses.timber_creek_golf_course.sierraPines.length, 9);
});

test('DarkHorse Golf Club (18H, Auburn 1,788 ft): official 5-tee scorecard, mixed oak+pine forest, elevation & zero fake lakes', () => {
  assert.equal(DH.holes.length, 18);
  assert.equal(DH.front9.length, 9);
  assert.equal(DH.back9.length, 9);
  assert.equal(DH.meta.altitudeFt, 1788);

  const dhExpected = {
    black: [3601, 3404, 7005],
    copper: [3381, 3250, 6631],
    blue: [3220, 3118, 6338],
    white: [2910, 2961, 5871],
    jade: [2525, 2419, 4944],
  };
  for (const [tid, [ef, eb, et]] of Object.entries(dhExpected)) {
    const f = DH.front9.reduce((a, h) => a + h.teeYardages[tid], 0);
    const b = DH.back9.reduce((a, h) => a + h.teeYardages[tid], 0);
    assert.deepStrictEqual([f, b, f + b], [ef, eb, et], `DarkHorse ${tid} tee total mismatch`);
  }

  assertHoleGeometry(DH.holes, 'DarkHorse', new Set([6, 7, 8, 10, 18]), new Set(['valley_oak', 'pine']));

  // Verify DarkHorse has genuine mixed Sierra Ponderosa Pines + California Valley Oaks
  const totalPines = DH.holes.reduce((acc, h) => acc + h.trees.filter((t) => t.species === 'pine').length, 0);
  const totalOaks = DH.holes.reduce((acc, h) => acc + h.trees.filter((t) => t.species === 'valley_oak').length, 0);
  assert.ok(totalPines >= 300, `DarkHorse should have abundant Sierra pines, got ${totalPines}`);
  assert.ok(totalOaks >= 300, `DarkHorse should have abundant Valley oaks, got ${totalOaks}`);

  // Verify dramatic Sierra foothill elevation swings & 1,788 ft altitude on every hole
  for (const h of DH.holes) {
    assert.equal(h.altitudeFt, 1788, `DarkHorse H${h.num} must carry 1,788 ft elevation`);
  }
  assert.ok(DH.holes[0].terrainProfile.teeElevFt - DH.holes[0].terrainProfile.greenElevFt >= 20, 'DarkHorse H1 must drop >=20 ft');

  // Browser VM global check
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(DH_PATH, 'utf8'), sandbox);
  assert.equal(sandbox.window.ShotLabCourses.darkhorse_golf_club.holes.length, 18);
});

test('golfGame.js catalog: registers all 7 new NorCal courses, Copper/Jade tees & high-altitude DarkHorse gameplay', () => {
  const ids = GG.getCourses().map((c) => c.id);
  for (const reqId of [
    'timber_creek_front9', 'timber_creek_back9', 'timber_creek_18',
    'sierra_pines_9',
    'darkhorse_front9', 'darkhorse_back9', 'darkhorse_18',
  ]) {
    assert.ok(ids.includes(reqId), `Missing registered course ${reqId}`);
  }

  // Verify tee presets & aliases
  assert.deepStrictEqual(
    GG.getTeePresets('timber_creek_18').map((p) => p.id),
    ['black', 'blue', 'gold', 'red', 'white', 'kid']
  );
  assert.deepStrictEqual(
    GG.getTeePresets('sierra_pines_9').map((p) => p.id),
    ['black', 'blue', 'gold', 'red', 'kid']
  );
  assert.deepStrictEqual(
    GG.getTeePresets('darkhorse_18').map((p) => p.id),
    ['black', 'copper', 'blue', 'white', 'jade', 'kid']
  );

  // Alias mapping across courses
  assert.equal(GG.resolveTeePreset('darkhorse_18', 'copper'), 'copper');
  assert.equal(GG.resolveTeePreset('darkhorse_18', 'jade'), 'jade');
  assert.equal(GG.resolveTeePreset('darkhorse_18', 'forward'), 'jade');
  assert.equal(GG.resolveTeePreset('darkhorse_18', 'red'), 'jade');
  assert.equal(GG.resolveTeePreset('shotlab_links', 'copper'), 'back');
  assert.equal(GG.resolveTeePreset('shotlab_links', 'jade'), 'forward');

  // Play a shot on DarkHorse H1 from Copper tees & verify state progression
  const store = GG.createGolfGameStore('darkhorse_18');
  store.setTeePreset('copper');
  assert.equal(store.state.courseId, 'darkhorse_18');
  assert.equal(store.state.teePreset, 'copper');
  assert.equal(store.getCourseHoles().length, 18);
  assert.equal(GG.getHoleYardage(store.currentHole(), 'copper'), 428);
  const res = store.applyShot({ ballSpeed: 158, vla: 12.2, hla: 0.4, backSpin: 2500, spinAxis: -1.0 });
  assert.equal(res.recorded, true);
  assert.ok(res.flight && res.flight.carryYds > 245, `Expected crisp Sierra altitude carry >245y, got ${res.flight?.carryYds}`);

  // Also test good test swing stays dry on every single one of all 45 holes!
  for (const [cid, count] of [['timber_creek_18', 18], ['sierra_pines_9', 9], ['darkhorse_18', 18]]) {
    for (let i = 0; i < count; i += 1) {
      const st = GG.createGolfGameStore(cid);
      st.selectHole(i);
      const sw = st.simulateTestSwing('good');
      assert.equal(sw.recorded, true, `${cid} H${i + 1} test swing failed`);
      assert.notEqual(sw.outcome, 'water', `${cid} H${i + 1} good test swing landed in water!`);
    }
  }
});

test('links3d.js renders Timber Creek, Sierra Pines & DarkHorse (mixed pines+oaks, Copper/Jade tees) with zero VRAM leaks', () => {
  const threeSrc = fs.readFileSync(THREE_PATH, 'utf8');
  const links3d = require(LINKS3D_PATH);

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

  function trackSceneResources(scene) {
    if (!scene || typeof scene.traverse !== 'function') return;
    scene.traverse((obj) => {
      if (obj.geometry) createdGeos.add(obj.geometry);
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => createdMats.add(m));
        else createdMats.add(obj.material);
      }
    });
  }

  const SpyTHREE = Object.create(RealTHREE);
  Object.defineProperty(SpyTHREE, 'WebGLRenderer', {
    value: function MockWebGLRenderer() {
      return {
        setPixelRatio() {},
        setSize() {},
        render(scene) {
          lastScene = scene;
          trackSceneResources(scene);
        },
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
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 1,
        font: '',
        textAlign: '',
        textBaseline: '',
        fillRect() {},
        strokeRect() {},
        clearRect() {},
        beginPath() {},
        arc() {},
        fill() {},
        stroke() {},
        moveTo() {},
        lineTo() {},
        closePath() {},
        fillText() {},
        createLinearGradient: () => ({ addColorStop() {} }),
        createRadialGradient: () => ({ addColorStop() {} }),
      }),
    }),
  };

  try {
    const canvas = { clientWidth: 640, clientHeight: 360, width: 640, height: 360, addEventListener() {}, removeEventListener() {} };
    const r = links3d.createLinks3DRenderer(canvas);
    assert.equal(r.mount(), true);

    const cases = [
      ['timber_creek_18', 8, 'black', ['black', 'blue', 'gold', 'red', 'white']],
      ['timber_creek_18', 17, 'blue', ['black', 'blue', 'gold', 'red', 'white']],
      ['sierra_pines_9', 0, 'gold', ['black', 'blue', 'gold', 'red']],
      ['darkhorse_18', 0, 'copper', ['black', 'copper', 'blue', 'white', 'jade']],
      ['darkhorse_18', 5, 'jade', ['black', 'copper', 'blue', 'white', 'jade']],
      ['darkhorse_18', 17, 'black', ['black', 'copper', 'blue', 'white', 'jade']],
    ];

    for (const [courseId, holeIdx, teePreset, expectedTeeBoxes] of cases) {
      const st = GG.createGolfGameStore(courseId);
      st.setTeePreset(teePreset);
      st.selectHole(holeIdx);
      assert.equal(r.loadHole(st.currentHole(), st.state), true);
      const names = new Set();
      lastScene.traverse((o) => { if (o.name) names.add(o.name); });
      for (const tid of expectedTeeBoxes) {
        assert.ok(names.has(`tee_box_${tid}`), `${courseId} H${holeIdx + 1} missing tee_box_${tid}`);
      }
    }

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

test('index.html & main.js: script load order, optgroups, strict CSP & persistence for Timber Creek, Sierra Pines & DarkHorse', () => {
  const html = fs.readFileSync(INDEX_PATH, 'utf8');

  // Strict CSP: zero inline event handlers or inline scripts
  assert.ok(!/\sonclick\s*=/i.test(html), 'CSP violation: inline onclick in index.html');
  const scriptTags = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  for (const m of scriptTags) {
    assert.ok(/\bsrc\s*=/i.test(m[1]), 'CSP violation: inline <script> without src');
    assert.equal(m[2].trim(), '', 'CSP violation: non-empty inline script body');
  }

  // Script load order: timberCreekGolfCourse.js & darkHorseGolfClub.js before golfGame.js
  const idxTc = html.indexOf('courses/timberCreekGolfCourse.js');
  const idxDh = html.indexOf('courses/darkHorseGolfClub.js');
  const idxGg = html.indexOf('src="golfGame.js"');
  assert.ok(idxTc > 0 && idxDh > idxTc && idxGg > idxDh, 'Course scripts must load before golfGame.js');

  for (const val of [
    'timber_creek_front9', 'timber_creek_back9', 'timber_creek_18',
    'sierra_pines_9',
    'darkhorse_front9', 'darkhorse_back9', 'darkhorse_18',
  ]) {
    assert.ok(html.includes(`value="${val}"`), `index.html missing <option value="${val}">`);
  }

  // main.js persistence whitelist checks
  const mainSrc = fs.readFileSync(MAIN_PATH, 'utf8');
  for (const cid of [
    'timber_creek_front9', 'timber_creek_back9', 'timber_creek_18',
    'sierra_pines_9',
    'darkhorse_front9', 'darkhorse_back9', 'darkhorse_18',
  ]) {
    assert.ok(mainSrc.includes(`'${cid}'`), `main.js VALID_LINKS_COURSES missing ${cid}`);
  }
  assert.ok(mainSrc.includes("'copper'") && mainSrc.includes("'jade'"), 'main.js VALID_TEE_PRESETS missing copper/jade');
});
