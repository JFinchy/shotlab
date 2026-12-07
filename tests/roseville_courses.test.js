'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const golfMod = require('../renderer/golfGame');
const links3d = require('../renderer/links3d');
const gameLabMod = require('../renderer/gameLabController');

const WOODCREEK_PATH = path.join(__dirname, '..', 'renderer', 'courses', 'woodcreekGolfClub.js');
const MORGAN_CREEK_PATH = path.join(__dirname, '..', 'renderer', 'courses', 'morganCreekGolfClub.js');

const HAS_WOODCREEK = fs.existsSync(WOODCREEK_PATH);
const HAS_MORGAN_CREEK = fs.existsSync(MORGAN_CREEK_PATH);

function safeRequireCourse(p) {
  if (!fs.existsSync(p)) return null;
  return require(p);
}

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

function makeEl(id, value = '') {
  return {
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
}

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

function makeTrackedSpyThree(RealTHREE) {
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

  const restore = () => {
    RealTHREE.BufferGeometry.prototype.dispose = origGeoDispose;
    RealTHREE.Material.prototype.dispose = origMatDispose;
  };

  return {
    SpyTHREE,
    createdGeos,
    disposedGeos,
    createdMats,
    disposedMats,
    getLastScene: () => lastScene,
    getRendererDisposed: () => rendererDisposed,
    getControlsDisposed: () => controlsDisposed,
    restore,
  };
}

function makeSyntheticRosevilleModule(id, name, altitudeFt, teeTotals, teeMeta) {
  const teeKeys = Object.keys(teeTotals);
  const holes = [];
  const pars = [4, 4, 3, 5, 4, 3, 4, 5, 4, 4, 5, 3, 4, 4, 3, 4, 5, 4];
  const baseYds = [375, 405, 165, 510, 385, 175, 360, 525, 390, 380, 520, 170, 395, 355, 180, 370, 515, 415];
  const baseSum = baseYds.reduce((a, b) => a + b, 0);

  for (let i = 0; i < 18; i += 1) {
    const par = pars[i];
    const teeYardages = {};
    for (const tk of teeKeys) {
      const target = teeTotals[tk];
      if (i < 17) {
        teeYardages[tk] = Math.round((baseYds[i] / baseSum) * target);
      } else {
        const soFar = holes.reduce((acc, h) => acc + h.teeYardages[tk], 0);
        teeYardages[tk] = target - soFar;
      }
    }
    const backKey = teeKeys[0];
    const yds = teeYardages[backKey];
    const isWater = i === 7 || i === 16;
    holes.push({
      id: `${id}_h${i + 1}`,
      num: i + 1,
      name: `Hole ${i + 1}`,
      par,
      yds,
      teeYardages,
      altitudeFt,
      theme: 'sonoma_oak',
      windMph: 5,
      windDirDeg: 90,
      windLabel: '5 mph Breeze',
      windVecX: 0.7,
      windVecY: 0.2,
      stimp: 10.5,
      dropZone: { x: 0, y: Math.round(yds * 0.55) },
      subtitle: `${yds}y · Par ${par} · ${name}`,
      green: { cx: 0, cy: yds, rx: 16, ry: 16 },
      bunkers: [{ cx: -14, cy: yds - 14, rx: 5.5, ry: 4.5 }],
      fairways: par === 3 ? [] : [{ cx: 0, cy: Math.round(yds * 0.58), rx: 20, ry: Math.round(yds * 0.28) }],
      waterType: isWater ? 'right_water' : 'none',
      waterZone: isWater ? { xMin: 26, xMax: 52, yMin: 120, yMax: yds - 30 } : null,
      waterZones: isWater ? [{ xMin: 26, xMax: 52, yMin: 120, yMax: yds - 30 }] : [],
      terrainProfile: { type: 'valley', teeElevFt: 4, greenElevFt: 5, waterLevelFt: -2.2, fairwayMoundFt: 2.0 },
      trees: [
        { x: -32, y: 60, r: 3.1, h: 10.5, species: 'valley_oak' },
        { x: 32, y: 65, r: 3.0, h: 10.2, species: 'valley_oak' },
        { x: -34, y: Math.round(yds * 0.5), r: 3.3, h: 11.0, species: 'valley_oak' },
        { x: -30, y: yds + 15, r: 3.0, h: 10.0, species: 'valley_oak' },
        { x: 0, y: yds + 22, r: 3.2, h: 10.8, species: 'valley_oak' },
        { x: 28, y: yds + 16, r: 3.0, h: 10.0, species: 'valley_oak' },
      ],
    });
  }

  return {
    meta: {
      id,
      name,
      location: 'Roseville, CA',
      altitudeFt,
      theme: 'sonoma_oak',
      par: 72,
      tees: teeTotals,
      teeMeta,
    },
    holes,
    front9: holes.slice(0, 9),
    back9: holes.slice(9, 18),
    ctpHoleIds: holes.filter((h) => h.par === 3).map((h) => h.id),
  };
}

function assertHoleGeometryAndLies(golf, courseMod, expectedMeta) {
  const { name, altitudeFt, teeOrder, expectedTotals } = expectedMeta;

  assert.equal(courseMod.holes.length, 18, `${name} must have 18 holes`);
  assert.equal(courseMod.front9.length, 9, `${name} front9 must have 9 holes`);
  assert.equal(courseMod.back9.length, 9, `${name} back9 must have 9 holes`);

  const frontPar = courseMod.front9.reduce((a, h) => a + h.par, 0);
  const backPar = courseMod.back9.reduce((a, h) => a + h.par, 0);
  assert.equal(frontPar, 36, `${name} front9 must be Par 36`);
  assert.equal(backPar, 36, `${name} back9 must be Par 36`);
  assert.equal(frontPar + backPar, 72, `${name} full 18 must be Par 72`);

  for (const [teeKey, expectedYds] of Object.entries(expectedTotals)) {
    const sum = courseMod.holes.reduce((acc, h) => acc + golf.getHoleYardage(h, teeKey), 0);
    assert.equal(sum, expectedYds, `${name} ${teeKey} 18H total must be ${expectedYds}y (got ${sum}y)`);
  }

  const seenIds = new Set();
  for (let i = 0; i < 18; i += 1) {
    const hole = courseMod.holes[i];
    assert.equal(hole.num, i + 1, `${name} hole index ${i} must be #${i + 1}`);
    assert.ok(!seenIds.has(hole.id), `${name} duplicate hole id ${hole.id}`);
    seenIds.add(hole.id);
    if (altitudeFt !== undefined && hole.altitudeFt !== undefined) {
      assert.equal(hole.altitudeFt, altitudeFt, `${name} H#${hole.num} altitudeFt mismatch`);
    }

    // Dry (0,0) back tee & dry dropZone & green pin
    const teeLie = golf.classifyLandingLie(hole, 0, 0);
    assert.notEqual(teeLie, 'water', `${name} H#${hole.num} tee (0,0) must stay dry`);
    assert.notEqual(teeLie, 'bunker', `${name} H#${hole.num} tee (0,0) must not be in bunker`);
    assert.notEqual(teeLie, 'green', `${name} H#${hole.num} tee (0,0) must not be on green`);

    assert.ok(hole.dropZone && Number.isFinite(hole.dropZone.x) && Number.isFinite(hole.dropZone.y), `${name} H#${hole.num} missing dropZone`);
    const dzLie = golf.classifyLandingLie(hole, hole.dropZone.x, hole.dropZone.y);
    assert.notEqual(dzLie, 'water', `${name} H#${hole.num} dropZone must stay dry`);
    assert.notEqual(dzLie, 'bunker', `${name} H#${hole.num} dropZone must not be in bunker`);
    assert.notEqual(dzLie, 'green', `${name} H#${hole.num} dropZone must not be on green`);

    assert.equal(golf.classifyLandingLie(hole, hole.green.cx, hole.green.cy), 'green', `${name} H#${hole.num} pin must be on green`);

    // Finite terrain elevation & slope
    for (const [x, y] of [[0, 0], [hole.green.cx, hole.green.cy], [hole.dropZone.x, hole.dropZone.y], [-20, hole.yds * 0.5], [20, hole.yds * 0.5]]) {
      const hFt = golf.getHoleTerrainHeightFt(hole, x, y);
      const sl = golf.getHoleTerrainSlope(hole, x, y);
      assert.ok(Number.isFinite(hFt), `${name} H#${hole.num} terrain height non-finite`);
      assert.ok(Number.isFinite(sl.slopeX) && Number.isFinite(sl.slopeZ) && Number.isFinite(sl.gradePct), `${name} H#${hole.num} slope non-finite`);
    }

    // Dry vs real water checks
    const waterBoxes = Array.isArray(hole.waterZones) && hole.waterZones.length
      ? hole.waterZones
      : (hole.waterZone ? [hole.waterZone] : []);

    if (hole.waterType === 'none' || waterBoxes.length === 0) {
      assert.equal(hole.waterZone ?? null, null, `${name} dry H#${hole.num} must have null waterZone`);
      assert.equal(waterBoxes.length, 0, `${name} dry H#${hole.num} must have 0 waterZones`);
    } else {
      // Every real water box must have strictly finite bounds (xMin/xMax/yMin/yMax)
      for (let wi = 0; wi < waterBoxes.length; wi += 1) {
        const wz = waterBoxes[wi];
        assert.ok(Number.isFinite(wz.xMin) && Number.isFinite(wz.xMax) && wz.xMax > wz.xMin, `${name} H#${hole.num} waterZones[${wi}] must have finite xMin < xMax`);
        assert.ok(Number.isFinite(wz.yMin) && Number.isFinite(wz.yMax) && wz.yMax > wz.yMin, `${name} H#${hole.num} waterZones[${wi}] must have finite yMin < yMax`);
      }

      // Non-overlapping waterBoxes
      for (let a = 0; a < waterBoxes.length; a += 1) {
        for (let b = a + 1; b < waterBoxes.length; b += 1) {
          const bA = waterBoxes[a];
          const bB = waterBoxes[b];
          const xOv = Math.min(bA.xMax, bB.xMax) - Math.max(bA.xMin, bB.xMin);
          const yOv = Math.min(bA.yMax, bB.yMax) - Math.max(bA.yMin, bB.yMin);
          assert.ok(xOv <= 0 || yOv <= 0, `${name} H#${hole.num} waterZones[${a}] & [${b}] must not overlap`);
        }
      }

      // Zero interior fairway or bunker points inside any waterZone
      const inBox = (wz, px, py) => px > wz.xMin && px <= wz.xMax && py >= wz.yMin && py <= wz.yMax;
      const assertClear = (el, label) => {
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
                `${name} H#${hole.num} ${label} point (${px.toFixed(1)}, ${py.toFixed(1)}) overlaps waterZone`
              );
            }
          }
        }
      };
      for (let fi = 0; fi < (hole.fairways || []).length; fi += 1) {
        assertClear(hole.fairways[fi], `fairways[${fi}]`);
      }
      for (let bi = 0; bi < (hole.bunkers || []).length; bi += 1) {
        assertClear(hole.bunkers[bi], `bunkers[${bi}]`);
      }
    }

    // All tees in getAllTeeOrigins stay strictly dry & match getHoleYardage
    const origins = golf.getAllTeeOrigins(hole);
    assert.deepEqual(origins.map((o) => o.id), teeOrder, `${name} H#${hole.num} tee origins order mismatch`);
    for (const o of origins) {
      assert.equal(o.yds, golf.getHoleYardage(hole, o.id), `${name} H#${hole.num} ${o.id} yds mismatch`);
      const lie = golf.classifyLandingLie(hole, o.x, o.y);
      assert.notEqual(lie, 'water', `${name} H#${hole.num} ${o.id} tee spawned in water at (${o.x},${o.y})`);
      assert.notEqual(lie, 'bunker', `${name} H#${hole.num} ${o.id} tee spawned in bunker at (${o.x},${o.y})`);
      assert.notEqual(lie, 'green', `${name} H#${hole.num} ${o.id} tee spawned on green at (${o.x},${o.y})`);
    }
  }
}

test('main.js: persists all 6 Roseville course IDs + gold & green tee presets', () => {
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
  const rosevilleIds = [
    'woodcreek_front9', 'woodcreek_back9', 'woodcreek_18',
    'morgan_creek_front9', 'morgan_creek_back9', 'morgan_creek_18',
  ];
  for (const cid of rosevilleIds) {
    const patched = sanitizeStudioState({ gameLab: { linksCourseId: cid } }, def);
    assert.equal(patched.gameLab.linksCourseId, cid, `sanitizeStudioState must allow linksCourseId="${cid}"`);
  }

  for (const teeId of ['gold', 'green', 'black', 'blue', 'white', 'red', 'back', 'middle', 'forward', 'kid']) {
    const patched = sanitizeStudioState({ gameLab: { teePreset: teeId } }, def);
    assert.equal(patched.gameLab.teePreset, teeId, `sanitizeStudioState must allow teePreset="${teeId}"`);

    const round = sanitizeGameLabRoundEntry({
      id: `glr_${teeId}`,
      ts: '2026-12-06T03:00:00.000Z',
      courseId: 'morgan_creek_18',
      courseName: 'Morgan Creek GC — Full 18',
      mode: 'solo',
      teePreset: teeId,
      holeCount: 18,
      totalStrokes: 74,
      totalPar: 72,
      holeScores: Array(18).fill(4),
    });
    assert.equal(round.teePreset, teeId, `sanitizeGameLabRoundEntry must preserve teePreset="${teeId}"`);
    assert.equal(round.courseId, 'morgan_creek_18');
  }

  const badTee = sanitizeStudioState({ gameLab: { teePreset: 'purple_invalid' } }, def);
  assert.equal(badTee.gameLab.teePreset, 'back', 'Invalid teePreset must fall back cleanly');
});

test('index.html & gameLabController.js: script load order, optgroups, Woodcreek & Morgan Creek Track C presets, tee colors/aliases & strict CSP', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'index.html'), 'utf8');

  // Strict CSP: zero inline onclick= and zero inline <script> blocks
  assert.ok(!/\bonclick\s*=/i.test(html), 'index.html must contain zero inline onclick= handlers');
  assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html), 'index.html must contain zero inline <script> blocks');

  // Script load order: windsor -> woodcreek -> morganCreek -> golfGame
  const windsorIdx = html.indexOf('<script src="courses/windsorGolfClub.js"></script>');
  const woodcreekIdx = html.indexOf('<script src="courses/woodcreekGolfClub.js"></script>');
  const morganIdx = html.indexOf('<script src="courses/morganCreekGolfClub.js"></script>');
  const golfIdx = html.indexOf('<script src="golfGame.js"></script>');
  assert.ok(windsorIdx > 0, 'index.html must load courses/windsorGolfClub.js');
  assert.ok(woodcreekIdx > windsorIdx, 'courses/woodcreekGolfClub.js must load after windsorGolfClub.js');
  assert.ok(morganIdx > woodcreekIdx, 'courses/morganCreekGolfClub.js must load after woodcreekGolfClub.js');
  assert.ok(golfIdx > morganIdx, 'golfGame.js must load after morganCreekGolfClub.js');

  // #gl-course-select optgroups & all 10 course options
  for (const label of ['Showcase', 'Windsor, CA', 'Roseville, CA — Woodcreek', 'Roseville, CA — Morgan Creek']) {
    assert.ok(html.includes(`<optgroup label="${label}">`), `index.html #gl-course-select must include optgroup "${label}"`);
  }
  for (const cid of [
    'shotlab_links',
    'windsor_front9', 'windsor_back9', 'windsor_18',
    'woodcreek_front9', 'woodcreek_back9', 'woodcreek_18',
    'morgan_creek_front9', 'morgan_creek_back9', 'morgan_creek_18',
  ]) {
    assert.ok(html.includes(`value="${cid}"`), `index.html #gl-course-select must include option "${cid}"`);
  }

  // Track C quick-load preset buttons
  assert.ok(html.includes('id="gl-gs-preset-windsor"'));
  assert.ok(html.includes('id="gl-gs-preset-woodcreek"'));
  assert.ok(html.includes('id="gl-gs-preset-morgancreek"'));

  // Wire gameLabController and exercise #gl-gs-preset-woodcreek & #gl-gs-preset-morgancreek
  const ids = [
    'mode-gamelab', 'gl-track-links', 'gl-track-unreal', 'gl-track-gspro', 'links-canvas', 'links-3d-canvas',
    'gl-routing-badge', 'gl-course-select', 'gl-mode-select', 'gl-tee-select', 'gl-links-title', 'gl-links-holes',
    'gl-links-hud', 'gl-links-players', 'gl-links-aim', 'gl-links-log', 'gl-links-leaderboard', 'gl-scorecard',
    'gl-btn-save-round', 'gl-gs-preset-windsor', 'gl-gs-preset-woodcreek', 'gl-gs-preset-morgancreek',
    'gl-gs-draft-name', 'gl-gs-draft-loc', 'gl-gs-draft-designer', 'gl-gs-draft-par', 'gl-gs-draft-holes',
    'gl-gs-draft-diff', 'gl-gs-draft-cats', 'gl-gs-draft-preview', 'gl-gs-cli-hint',
  ];
  const domMap = new Map(ids.map((id) => [id, makeEl(id)]));
  const catCheckboxes = [
    { value: 'forgiving-scoring', checked: false },
    { value: 'drills-playground', checked: false },
    { value: 'links-dunes', checked: true },
  ];
  domMap.get('gl-gs-draft-cats').querySelectorAll = (sel) => (
    sel.includes(':checked') ? catCheckboxes.filter((c) => c.checked) : catCheckboxes
  );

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
        updateStudioState: async () => snap,
        setShotRoutingMode: async (m) => ({ ok: true, shotRoutingMode: m }),
        getGameLabRounds: async () => ({ rounds: [] }),
        saveGameLabRound: async (p) => ({ ok: true, rounds: [p] }),
      },
      getState: () => snap,
      openDrawerWithDrill: () => {},
      showToast: (m) => toasts.push(m),
      golfGameStore: store,
    });

    ctrl.init();
    ctrl.render(snap);

    // 1. Click Woodcreek Track C preset
    domMap.get('gl-gs-preset-woodcreek').onclick();
    assert.equal(domMap.get('gl-gs-draft-name').value, 'Woodcreek Golf Club');
    assert.equal(domMap.get('gl-gs-draft-loc').value, 'Roseville, CA');
    assert.equal(domMap.get('gl-gs-draft-designer').value, 'Robert Muir Graves (original) / ShotLab-OPCD');
    assert.equal(domMap.get('gl-gs-draft-diff').value, 'moderate');
    assert.equal(domMap.get('gl-gs-draft-holes').value, '18');
    assert.equal(domMap.get('gl-gs-draft-par').value, '72');
    assert.equal(
      domMap.get('gl-gs-cli-hint').textContent,
      'python courses/opcd_toolkit/validate_course_pack.py courses/woodcreek_golf_club'
    );

    const wcSnippet = domMap.get('gl-gs-draft-preview').textContent;
    assert.ok(wcSnippet.includes('"id": "woodcreek_golf_club_ca_opcd_gsp"'));
    assert.ok(wcSnippet.includes('"altitudeFt": 125'));
    assert.ok(wcSnippet.includes('"gold": 6518'));
    assert.ok(wcSnippet.includes('"blue": 6041'));
    assert.ok(wcSnippet.includes('"white": 5483'));
    assert.ok(wcSnippet.includes('"red": 4739'));
    assert.ok(wcSnippet.includes('"par": 72'));
    assert.ok(wcSnippet.includes('"holes": 18'));
    assert.ok(toasts.some((t) => /Woodcreek Golf Club/i.test(t)));

    // Extract & JSON-parse the generated Woodcreek course snippet to verify valid Drills Hub object
    const wcJsonMatch = wcSnippet.match(/\/\/ 1\. Add to D\.courses[^\n]*\n(\{[\s\S]*?\}),\n\n\/\/ 2\./);
    assert.ok(wcJsonMatch, 'Woodcreek snippet must emit valid JSON course entry');
    const wcObj = JSON.parse(wcJsonMatch[1]);
    assert.equal(wcObj.id, 'woodcreek_golf_club_ca_opcd_gsp');
    assert.equal(wcObj.tees.gold, 6518);
    assert.equal(wcObj.tees.blue, 6041);
    assert.equal(wcObj.tees.white, 5483);
    assert.equal(wcObj.tees.red, 4739);

    // 2. Click Morgan Creek Track C preset
    domMap.get('gl-gs-preset-morgancreek').onclick();
    assert.equal(domMap.get('gl-gs-draft-name').value, 'Morgan Creek Golf Club');
    assert.equal(domMap.get('gl-gs-draft-loc').value, 'Roseville, CA');
    assert.equal(domMap.get('gl-gs-draft-designer').value, 'Kyle Phillips (original) / ShotLab-OPCD');
    assert.equal(domMap.get('gl-gs-draft-diff').value, 'challenging');
    assert.equal(domMap.get('gl-gs-draft-holes').value, '18');
    assert.equal(domMap.get('gl-gs-draft-par').value, '72');
    assert.equal(
      domMap.get('gl-gs-cli-hint').textContent,
      'python courses/opcd_toolkit/validate_course_pack.py courses/morgan_creek_golf_club'
    );

    const mcSnippet = domMap.get('gl-gs-draft-preview').textContent;
    assert.ok(mcSnippet.includes('"id": "morgan_creek_golf_club_ca_opcd_gsp"'));
    assert.ok(mcSnippet.includes('"altitudeFt": 165'));
    assert.ok(mcSnippet.includes('"black": 6893'));
    assert.ok(mcSnippet.includes('"gold": 6557'));
    assert.ok(mcSnippet.includes('"blue": 6163'));
    assert.ok(mcSnippet.includes('"white": 5441'));
    assert.ok(mcSnippet.includes('"green": 5309'));
    assert.ok(mcSnippet.includes('"par": 72'));
    assert.ok(mcSnippet.includes('"holes": 18'));
    assert.ok(toasts.some((t) => /Morgan Creek Golf Club/i.test(t)));

    const mcJsonMatch = mcSnippet.match(/\/\/ 1\. Add to D\.courses[^\n]*\n(\{[\s\S]*?\}),\n\n\/\/ 2\./);
    assert.ok(mcJsonMatch, 'Morgan Creek snippet must emit valid JSON course entry');
    const mcObj = JSON.parse(mcJsonMatch[1]);
    assert.equal(mcObj.id, 'morgan_creek_golf_club_ca_opcd_gsp');
    assert.equal(mcObj.tees.black, 6893);
    assert.equal(mcObj.tees.gold, 6557);
    assert.equal(mcObj.tees.blue, 6163);
    assert.equal(mcObj.tees.white, 5441);
    assert.equal(mcObj.tees.green, 5309);
  } finally {
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
  }
});

test('golfGame.js + links3d.js UMD contract: gold/green tee resolution, aliases, tee pad colors & 0 VRAM leaks', () => {
  // Always verify ShotLab Links & Windsor gold/green aliases directly on real golfMod
  assert.equal(golfMod.TEE_PRESETS.gold.color, '#f59e0b');
  assert.equal(golfMod.TEE_PRESETS.green.color, '#22c55e');
  assert.equal(golfMod.resolveTeePreset('shotlab_links', 'gold'), 'back');
  assert.equal(golfMod.resolveTeePreset('shotlab_links', 'green'), 'forward');
  assert.equal(golfMod.resolveTeePreset('windsor_18', 'gold'), 'black');
  assert.equal(golfMod.resolveTeePreset('windsor_18', 'green'), 'red');

  // Verify browser UMD wiring of golfGame.js with window.ShotLabCourses.woodcreek_golf_club & morgan_creek_golf_club
  const wcMock = makeSyntheticRosevilleModule(
    'woodcreek_golf_club',
    'Woodcreek Golf Club',
    125,
    { gold: 6518, blue: 6041, white: 5483, red: 4739 },
    {
      gold: { id: 'gold', label: 'Gold (Champ)', shortLabel: 'Gold', color: '#f59e0b', rating: 71.4, slope: 129 },
      blue: { id: 'blue', label: 'Blue', shortLabel: 'Blue', color: '#3b82f6', rating: 69.2, slope: 124 },
      white: { id: 'white', label: 'White', shortLabel: 'White', color: '#f8fafc', rating: 66.8, slope: 117 },
      red: { id: 'red', label: 'Red', shortLabel: 'Red', color: '#ef4444', rating: 67.3, slope: 116 },
      kid: { id: 'kid', label: 'Kid 4–5 (40%)', shortLabel: 'Kid', color: '#00e5ff', scale: 0.4 },
    }
  );
  const mcMock = makeSyntheticRosevilleModule(
    'morgan_creek_golf_club',
    'Morgan Creek Golf Club',
    165,
    { black: 6893, gold: 6557, blue: 6163, white: 5441, green: 5309 },
    {
      black: { id: 'black', label: 'Black (Tour)', shortLabel: 'Black', color: '#1e293b', rating: 73.6, slope: 137 },
      gold: { id: 'gold', label: 'Gold (Champ)', shortLabel: 'Gold', color: '#f59e0b', rating: 71.9, slope: 133 },
      blue: { id: 'blue', label: 'Blue', shortLabel: 'Blue', color: '#3b82f6', rating: 70.1, slope: 129 },
      white: { id: 'white', label: 'White', shortLabel: 'White', color: '#f8fafc', rating: 66.9, slope: 120 },
      green: { id: 'green', label: 'Green (Forward)', shortLabel: 'Green', color: '#22c55e', rating: 70.8, slope: 123 },
      kid: { id: 'kid', label: 'Kid 4–5 (40%)', shortLabel: 'Kid', color: '#00e5ff', scale: 0.4 },
    }
  );

  const golfSrc = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'golfGame.js'), 'utf8');
  const umdCtx = vm.createContext({
    Object, Array, Number, String, Boolean, Math, Date, Set, Map,
    ShotLabCourses: {
      woodcreek_golf_club: wcMock,
      morgan_creek_golf_club: mcMock,
    },
  });
  umdCtx.window = umdCtx;
  vm.runInContext(golfSrc, umdCtx);
  const umdGolf = umdCtx.ShotLabGolfGame;
  assert.ok(umdGolf, 'UMD ShotLabGolfGame must load cleanly with ShotLabCourses');

  const ids = umdGolf.getCourses().map((c) => c.id);
  for (const cid of [
    'shotlab_links',
    'woodcreek_front9', 'woodcreek_back9', 'woodcreek_18',
    'morgan_creek_front9', 'morgan_creek_back9', 'morgan_creek_18',
  ]) {
    assert.ok(ids.includes(cid), `Catalog must include ${cid}`);
  }

  // Exact Woodcreek alias resolution
  assert.equal(umdGolf.resolveTeePreset('woodcreek_18', 'back'), 'gold');
  assert.equal(umdGolf.resolveTeePreset('woodcreek_18', 'black'), 'gold');
  assert.equal(umdGolf.resolveTeePreset('woodcreek_18', 'gold'), 'gold');
  assert.equal(umdGolf.resolveTeePreset('woodcreek_18', 'blue'), 'blue');
  assert.equal(umdGolf.resolveTeePreset('woodcreek_18', 'middle'), 'white');
  assert.equal(umdGolf.resolveTeePreset('woodcreek_18', 'white'), 'white');
  assert.equal(umdGolf.resolveTeePreset('woodcreek_18', 'forward'), 'red');
  assert.equal(umdGolf.resolveTeePreset('woodcreek_18', 'green'), 'red');
  assert.equal(umdGolf.resolveTeePreset('woodcreek_18', 'red'), 'red');
  assert.equal(umdGolf.resolveTeePreset('woodcreek_18', 'kid'), 'kid');

  // Exact Morgan Creek alias resolution
  assert.equal(umdGolf.resolveTeePreset('morgan_creek_18', 'back'), 'black');
  assert.equal(umdGolf.resolveTeePreset('morgan_creek_18', 'black'), 'black');
  assert.equal(umdGolf.resolveTeePreset('morgan_creek_18', 'gold'), 'gold');
  assert.equal(umdGolf.resolveTeePreset('morgan_creek_18', 'blue'), 'blue');
  assert.equal(umdGolf.resolveTeePreset('morgan_creek_18', 'middle'), 'white');
  assert.equal(umdGolf.resolveTeePreset('morgan_creek_18', 'white'), 'white');
  assert.equal(umdGolf.resolveTeePreset('morgan_creek_18', 'forward'), 'green');
  assert.equal(umdGolf.resolveTeePreset('morgan_creek_18', 'red'), 'green');
  assert.equal(umdGolf.resolveTeePreset('morgan_creek_18', 'green'), 'green');
  assert.equal(umdGolf.resolveTeePreset('morgan_creek_18', 'kid'), 'kid');

  // Dynamic tee origins & presets
  assert.deepEqual(Array.from(umdGolf.getTeePresets('woodcreek_18'), (t) => t.id), ['gold', 'blue', 'white', 'red', 'kid']);
  assert.deepEqual(Array.from(umdGolf.getTeePresets('morgan_creek_18'), (t) => t.id), ['black', 'gold', 'blue', 'white', 'green', 'kid']);
  assert.deepEqual(Array.from(umdGolf.getAllTeeOrigins(wcMock.holes[0]), (o) => o.id), ['gold', 'blue', 'white', 'red', 'kid']);
  assert.deepEqual(Array.from(umdGolf.getAllTeeOrigins(mcMock.holes[0]), (o) => o.id), ['black', 'gold', 'blue', 'white', 'green', 'kid']);

  // links3d.js rendering with gold & green tee pads + 0 VRAM leaks
  const RealTHREE = loadRealThree();
  const spy = makeTrackedSpyThree(RealTHREE);
  const prevThree = globalThis.THREE;
  const prevGolf = globalThis.ShotLabGolfGame;
  globalThis.THREE = spy.SpyTHREE;
  globalThis.ShotLabGolfGame = umdGolf;
  try {
    const r = links3d.createLinks3DRenderer(makeEl('links-3d-canvas'));
    assert.equal(r.mount(), true);

    const wcStore = umdGolf.createGolfGameStore('woodcreek_18');
    assert.equal(wcStore.state.teePreset, 'gold');
    assert.equal(r.loadHole(wcStore.currentHole(), wcStore.state), true);

    const wcNames = new Set();
    spy.getLastScene().traverse((o) => { if (o.name) wcNames.add(o.name); });
    for (const tid of ['gold', 'blue', 'white', 'red']) {
      assert.ok(wcNames.has(`tee_box_${tid}`), `Woodcreek 3D scene must render tee_box_${tid}`);
    }

    const mcStore = umdGolf.createGolfGameStore('morgan_creek_18');
    assert.equal(mcStore.state.teePreset, 'black');
    assert.equal(r.loadHole(mcStore.currentHole(), mcStore.state), true);

    const mcNames = new Set();
    spy.getLastScene().traverse((o) => { if (o.name) mcNames.add(o.name); });
    for (const tid of ['black', 'gold', 'blue', 'white', 'green']) {
      assert.ok(mcNames.has(`tee_box_${tid}`), `Morgan Creek 3D scene must render tee_box_${tid}`);
    }

    r.dispose();
    assert.equal(spy.getRendererDisposed(), 1);
    assert.equal(spy.getControlsDisposed(), 1);
    const leakedGeos = [...spy.createdGeos].filter((g) => !spy.disposedGeos.has(g));
    const leakedMats = [...spy.createdMats].filter((m) => !spy.disposedMats.has(m));
    assert.equal(leakedGeos.length, 0, `links3d.js leaked ${leakedGeos.length} geometries`);
    assert.equal(leakedMats.length, 0, `links3d.js leaked ${leakedMats.length} materials`);
  } finally {
    spy.restore();
    if (prevThree === undefined) delete globalThis.THREE;
    else globalThis.THREE = prevThree;
    if (prevGolf === undefined) delete globalThis.ShotLabGolfGame;
    else globalThis.ShotLabGolfGame = prevGolf;
  }
});

test('Woodcreek Golf Club real course module: official scorecard, safe geometry, Solo/CTP-10/Scramble & 3D 0-leak render', (t) => {
  if (!HAS_WOODCREEK) {
    t.skip('woodcreekGolfClub.js not yet generated by sibling agent');
    return;
  }

  const wcSrc = fs.readFileSync(WOODCREEK_PATH, 'utf8');
  const umdCtx = vm.createContext({ Object, Array, Number, String, Boolean, Math });
  umdCtx.window = umdCtx;
  vm.runInContext(wcSrc, umdCtx);
  assert.ok(umdCtx.ShotLabCourses && umdCtx.ShotLabCourses.woodcreek_golf_club, 'UMD must expose window.ShotLabCourses.woodcreek_golf_club');

  const wc = safeRequireCourse(WOODCREEK_PATH);
  assertHoleGeometryAndLies(golfMod, wc, {
    name: 'Woodcreek GC',
    altitudeFt: 125,
    teeOrder: ['gold', 'blue', 'white', 'red', 'kid'],
    expectedTotals: { gold: 6518, blue: 6041, white: 5483, red: 4739 },
  });

  // Catalog registration & presets
  const courseIds = golfMod.getCourses().map((c) => c.id);
  for (const cid of ['woodcreek_front9', 'woodcreek_back9', 'woodcreek_18']) {
    assert.ok(courseIds.includes(cid), `golfGame catalog must include ${cid}`);
  }
  const presets = Object.fromEntries(golfMod.getTeePresets('woodcreek_18').map((p) => [p.id, p]));
  assert.equal(presets.gold.totalYds, 6518);
  assert.equal(presets.blue.totalYds, 6041);
  assert.equal(presets.white.totalYds, 5483);
  assert.equal(presets.red.totalYds, 4739);

  // Solo 18H, 2.5D canvas render, CTP-10 on real Par 3s & Family Scramble
  const store = golfMod.createGolfGameStore('woodcreek_18');
  assert.equal(store.state.courseId, 'woodcreek_18');
  assert.equal(store.state.teePreset, 'gold');
  assert.equal(store.getCourseHoles().length, 18);
  assert.equal(golfMod.renderGolfHoleCanvas(makeMock2DCanvas(), store.state, 1.0), true);

  for (let i = 0; i < 18; i += 1) {
    const st = golfMod.createGolfGameStore('woodcreek_18');
    st.selectHole(i);
    const res = st.simulateTestSwing('good');
    assert.equal(res.recorded, true);
    assert.notEqual(res.outcome, 'water', `Woodcreek H#${i + 1} good test swing must stay dry`);
  }

  assert.equal(store.setMode('ctp'), 'ctp');
  const seenPar3 = new Set();
  for (let shot = 1; shot <= 10; shot += 1) {
    assert.equal(store.currentHole().par, 3, `Woodcreek CTP hole #${store.currentHole().num} must be Par 3`);
    seenPar3.add(store.currentHole().num);
    assert.equal(store.simulateTestSwing('good').recorded, true);
    if (shot < 10) assert.equal(store.advanceCtpHole(), true);
  }
  assert.ok(seenPar3.size >= 4, 'Woodcreek 18 CTP must rotate across all real Par 3s');

  store.setPlayers([
    { id: 'p1', name: 'Gold Player', teePreset: 'gold' },
    { id: 'p2', name: 'Kid', teePreset: 'kid' },
  ]);
  assert.equal(store.setMode('scramble'), 'scramble');
  assert.equal(store.state.players[0].teePreset, 'gold');
  assert.equal(store.state.players[1].teePreset, 'kid');
  assert.equal(store.simulateTestSwing('good').scrambleCycleComplete, false);
  assert.equal(store.simulateTestSwing('good').scrambleCycleComplete, true);

  // 3D rendering + 0 VRAM leaks across Woodcreek holes
  const RealTHREE = loadRealThree();
  const spy = makeTrackedSpyThree(RealTHREE);
  const prevThree = globalThis.THREE;
  globalThis.THREE = spy.SpyTHREE;
  try {
    const r = links3d.createLinks3DRenderer(makeEl('links-3d-canvas'));
    assert.equal(r.mount(), true);
    const s3 = golfMod.createGolfGameStore('woodcreek_18');
    for (const hIdx of [0, 8, 17]) {
      s3.selectHole(hIdx);
      assert.equal(r.loadHole(s3.currentHole(), s3.state), true);
      const names = new Set();
      spy.getLastScene().traverse((o) => { if (o.name) names.add(o.name); });
      for (const tid of ['gold', 'blue', 'white', 'red']) {
        assert.ok(names.has(`tee_box_${tid}`), `Woodcreek H#${hIdx + 1} missing 3D tee_box_${tid}`);
      }
    }
    r.dispose();
    const leakedGeos = [...spy.createdGeos].filter((g) => !spy.disposedGeos.has(g));
    const leakedMats = [...spy.createdMats].filter((m) => !spy.disposedMats.has(m));
    assert.equal(leakedGeos.length, 0, `Woodcreek links3d leaked ${leakedGeos.length} geometries`);
    assert.equal(leakedMats.length, 0, `Woodcreek links3d leaked ${leakedMats.length} materials`);
  } finally {
    spy.restore();
    if (prevThree === undefined) delete globalThis.THREE;
    else globalThis.THREE = prevThree;
  }
});

test('Morgan Creek Golf Club real course module: official scorecard, safe geometry, Solo/CTP-10/Scramble & 3D 0-leak render', (t) => {
  if (!HAS_MORGAN_CREEK) {
    t.skip('morganCreekGolfClub.js not yet generated by sibling agent');
    return;
  }

  const mcSrc = fs.readFileSync(MORGAN_CREEK_PATH, 'utf8');
  const umdCtx = vm.createContext({ Object, Array, Number, String, Boolean, Math });
  umdCtx.window = umdCtx;
  vm.runInContext(mcSrc, umdCtx);
  assert.ok(umdCtx.ShotLabCourses && umdCtx.ShotLabCourses.morgan_creek_golf_club, 'UMD must expose window.ShotLabCourses.morgan_creek_golf_club');

  const mc = safeRequireCourse(MORGAN_CREEK_PATH);
  assertHoleGeometryAndLies(golfMod, mc, {
    name: 'Morgan Creek GC',
    altitudeFt: 165,
    teeOrder: ['black', 'gold', 'blue', 'white', 'green', 'kid'],
    expectedTotals: { black: 6893, gold: 6557, blue: 6163, white: 5441, green: 5309 },
  });

  // Catalog registration & presets
  const courseIds = golfMod.getCourses().map((c) => c.id);
  for (const cid of ['morgan_creek_front9', 'morgan_creek_back9', 'morgan_creek_18']) {
    assert.ok(courseIds.includes(cid), `golfGame catalog must include ${cid}`);
  }
  const presets = Object.fromEntries(golfMod.getTeePresets('morgan_creek_18').map((p) => [p.id, p]));
  assert.equal(presets.black.totalYds, 6893);
  assert.equal(presets.gold.totalYds, 6557);
  assert.equal(presets.blue.totalYds, 6163);
  assert.equal(presets.white.totalYds, 5441);
  assert.equal(presets.green.totalYds, 5309);

  // Solo 18H, 2.5D canvas render, CTP-10 on real Par 3s & Family Scramble
  const store = golfMod.createGolfGameStore('morgan_creek_18');
  assert.equal(store.state.courseId, 'morgan_creek_18');
  assert.equal(store.state.teePreset, 'black');
  assert.equal(store.getCourseHoles().length, 18);
  assert.equal(golfMod.renderGolfHoleCanvas(makeMock2DCanvas(), store.state, 1.0), true);

  for (let i = 0; i < 18; i += 1) {
    const st = golfMod.createGolfGameStore('morgan_creek_18');
    st.selectHole(i);
    const res = st.simulateTestSwing('good');
    assert.equal(res.recorded, true);
    assert.notEqual(res.outcome, 'water', `Morgan Creek H#${i + 1} good test swing must stay dry`);
  }

  assert.equal(store.setMode('ctp'), 'ctp');
  const seenPar3 = new Set();
  for (let shot = 1; shot <= 10; shot += 1) {
    assert.equal(store.currentHole().par, 3, `Morgan Creek CTP hole #${store.currentHole().num} must be Par 3`);
    seenPar3.add(store.currentHole().num);
    assert.equal(store.simulateTestSwing('good').recorded, true);
    if (shot < 10) assert.equal(store.advanceCtpHole(), true);
  }
  assert.ok(seenPar3.size >= 4, 'Morgan Creek 18 CTP must rotate across all real Par 3s');

  store.setPlayers([
    { id: 'p1', name: 'Black Player', teePreset: 'black' },
    { id: 'p2', name: 'Green Player', teePreset: 'green' },
    { id: 'p3', name: 'Kid', teePreset: 'kid' },
  ]);
  assert.equal(store.setMode('scramble'), 'scramble');
  assert.equal(store.state.players[0].teePreset, 'black');
  assert.equal(store.state.players[1].teePreset, 'green');
  assert.equal(store.state.players[2].teePreset, 'kid');
  assert.equal(store.simulateTestSwing('good').scrambleCycleComplete, false);
  assert.equal(store.simulateTestSwing('good').scrambleCycleComplete, false);
  assert.equal(store.simulateTestSwing('good').scrambleCycleComplete, true);

  // 3D rendering + 0 VRAM leaks across Morgan Creek holes
  const RealTHREE = loadRealThree();
  const spy = makeTrackedSpyThree(RealTHREE);
  const prevThree = globalThis.THREE;
  globalThis.THREE = spy.SpyTHREE;
  try {
    const r = links3d.createLinks3DRenderer(makeEl('links-3d-canvas'));
    assert.equal(r.mount(), true);
    const s3 = golfMod.createGolfGameStore('morgan_creek_18');
    for (const hIdx of [0, 8, 17]) {
      s3.selectHole(hIdx);
      assert.equal(r.loadHole(s3.currentHole(), s3.state), true);
      const names = new Set();
      spy.getLastScene().traverse((o) => { if (o.name) names.add(o.name); });
      for (const tid of ['black', 'gold', 'blue', 'white', 'green']) {
        assert.ok(names.has(`tee_box_${tid}`), `Morgan Creek H#${hIdx + 1} missing 3D tee_box_${tid}`);
      }
    }
    r.dispose();
    const leakedGeos = [...spy.createdGeos].filter((g) => !spy.disposedGeos.has(g));
    const leakedMats = [...spy.createdMats].filter((m) => !spy.disposedMats.has(m));
    assert.equal(leakedGeos.length, 0, `Morgan Creek links3d leaked ${leakedGeos.length} geometries`);
    assert.equal(leakedMats.length, 0, `Morgan Creek links3d leaked ${leakedMats.length} materials`);
  } finally {
    spy.restore();
    if (prevThree === undefined) delete globalThis.THREE;
    else globalThis.THREE = prevThree;
  }
});
