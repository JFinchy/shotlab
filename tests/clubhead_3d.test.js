'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const club3d = require('../renderer/clubhead3d');
const svg = require('../renderer/svg');
const engine = require('../engine');
const { DEMO_SHOTS } = require('../engine/demo_shots');

function loadRealThree() {
  const code = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'vendor', 'three.bundle.min.js'), 'utf8');
  const ctx = { window: {}, self: {}, globalThis: {}, console, Math, Float32Array, Uint16Array, Uint32Array, Int32Array, ArrayBuffer };
  ctx.window = ctx;
  ctx.self = ctx;
  ctx.globalThis = ctx;
  vm.runInNewContext(code, ctx);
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
      toggle: (c, f) => { if (f === undefined) { if (classes.has(c)) classes.delete(c); else classes.add(c); } else if (f) classes.add(c); else classes.delete(c); },
      contains: (c) => classes.has(c),
    },
    style: {},
    appendChild(child) { children.push(child); return child; },
    addEventListener(ev, fn) { listeners.set(ev, fn); },
    removeEventListener(ev) { listeners.delete(ev); },
    getBoundingClientRect: () => ({ width: 320, height: 176 }),
    querySelectorAll: () => [],
    querySelector: () => null,
    getContext: (type) => {
      if (type === 'webgl2' || type === 'webgl') {
        return { getExtension: () => ({ loseContext: () => {} }) };
      }
      if (type === '2d') {
        const grad = { addColorStop: () => {} };
        return {
          fillStyle: '',
          strokeStyle: '',
          lineWidth: 1,
          fillRect: () => {},
          clearRect: () => {},
          beginPath: () => {},
          moveTo: () => {},
          lineTo: () => {},
          arc: () => {},
          ellipse: () => {},
          fill: () => {},
          stroke: () => {},
          save: () => {},
          restore: () => {},
          translate: () => {},
          scale: () => {},
          setLineDash: () => {},
          createLinearGradient: () => grad,
          createRadialGradient: () => grad,
        };
      }
      return null;
    },
    width: 320,
    height: 176,
  };
  Object.defineProperty(el, 'innerHTML', {
    get: () => el._html || '',
    set: (v) => { el._html = String(v); if (v === '') children.length = 0; },
  });
  return el;
}

test('clubhead3d.js UMD safe in Node (no WebGL) & resolves all club kinds/badges', () => {
  assert.equal(club3d.isWebGLAvailable(), false);
  assert.equal(club3d.resolveClubKind({ category: 'driver' }), 'driver');
  assert.equal(club3d.resolveClubKind({ category: 'wood' }), 'wood');
  assert.equal(club3d.resolveClubKind({ category: 'hybrid' }), 'hybrid');
  assert.equal(club3d.resolveClubKind({ category: 'wedge' }), 'wedge');
  assert.equal(club3d.resolveClubKind({ category: 'mid_iron' }), 'iron');
  assert.equal(club3d.resolveClubBadge({ code: 'DR' }, 'driver'), 'DR · 460CC TI');
  assert.equal(club3d.resolveClubBadge({ code: '7I' }, 'iron'), '7I · FORGED BLADE');
  assert.equal(club3d.resolveClubBadge({ code: 'SW' }, 'wedge'), 'SW · MILLED TOUR');
});

test('clubhead3d.js builds all 5 anatomical 3D clubhead geometries with zero NaN & clean disposal', () => {
  const THREE = loadRealThree();
  const prevDoc = global.document;
  global.document = { createElement: (tag) => makeMockElement(tag) };

  try {
    for (const kind of ['driver', 'wood', 'hybrid', 'iron', 'wedge']) {
      const built = club3d.buildClubheadMesh(THREE, kind);
      assert.ok(built && built.group && built.faceBounds, `${kind} should return group and faceBounds`);
      let meshCount = 0;
      built.group.traverse((obj) => {
        if (obj.isMesh && obj.geometry) {
          meshCount += 1;
          const pos = obj.geometry.attributes.position;
          assert.ok(pos && pos.count > 0, `${kind} mesh must have vertices`);
          for (let i = 0; i < Math.min(pos.count, 300); i++) {
            assert.ok(Number.isFinite(pos.getX(i)) && Number.isFinite(pos.getY(i)) && Number.isFinite(pos.getZ(i)), `${kind} vertex ${i} finite`);
          }
        }
      });
      assert.ok(meshCount >= 6, `${kind} should compose detailed multi-part 3D clubhead (${meshCount} meshes)`);
      assert.ok(Number.isFinite(built.faceBounds.faceZ(0, 0)), `${kind} faceZ(0,0) finite`);
      club3d.disposeObjectTree(built.group);
    }
  } finally {
    global.document = prevDoc;
  }
});

test('clubhead3d.js Clubface & Delivery stages lifecycle, RH/LH/unknown/foam modes & zero VRAM leaks', () => {
  const RealTHREE = loadRealThree();
  let geoAlive = 0;
  let matAlive = 0;
  const origGeoDispose = RealTHREE.BufferGeometry.prototype.dispose;
  const origMatDispose = RealTHREE.Material.prototype.dispose;

  // Track geometry & material allocations inside stages
  const trackedGeos = new Set();
  const trackedMats = new Set();

  function trackSceneResources(rootObj) {
    if (!rootObj || typeof rootObj.traverse !== 'function') return;
    rootObj.traverse((c) => {
      if (c.geometry && !trackedGeos.has(c.geometry)) {
        trackedGeos.add(c.geometry);
        geoAlive += 1;
        const g = c.geometry;
        const prevD = g.dispose.bind(g);
        g.dispose = () => {
          if (!g.__countedDisposed) {
            g.__countedDisposed = true;
            geoAlive -= 1;
          }
          prevD();
        };
      }
      const mats = c.material ? (Array.isArray(c.material) ? c.material : [c.material]) : [];
      for (const m of mats) {
        if (m && !trackedMats.has(m)) {
          trackedMats.add(m);
          matAlive += 1;
          const prevM = m.dispose.bind(m);
          m.dispose = () => {
            if (!m.__countedDisposed) {
              m.__countedDisposed = true;
              matAlive -= 1;
            }
            prevM();
          };
        }
      }
    });
  }

  let renderCalls = 0;
  const MockTHREE = Object.create(RealTHREE);
  Object.defineProperty(MockTHREE, 'WebGLRenderer', {
    value: class MockWebGLRenderer {
      constructor() {
        this.domElement = makeMockElement('canvas');
      }
      setPixelRatio() {}
      setSize() {}
      getContext() { return { getExtension: () => ({ loseContext: () => {} }) }; }
      render(scene) {
        renderCalls += 1;
        trackSceneResources(scene);
      }
      dispose() {}
    },
  });
  Object.defineProperty(MockTHREE, 'PMREMGenerator', { value: undefined });

  const prevThree = global.THREE;
  const prevDoc = global.document;
  global.THREE = MockTHREE;
  global.document = { createElement: (tag) => makeMockElement(tag) };

  try {
    assert.equal(club3d.isWebGLAvailable(), true);

    const faceHost = makeMockElement('div');
    const faceStage = club3d.createClubfaceStage(faceHost);
    assert.ok(faceStage, 'Clubface stage should mount');

    const delHost = makeMockElement('div');
    const delStage = club3d.createDeliveryStage(delHost);
    assert.ok(delStage, 'Delivery stage should mount');

    // Cycle across all 5 club types + RH/LH + unknown + foam
    const specs = [
      { code: 'DR', category: 'driver' },
      { code: '3W', category: 'wood' },
      { code: '4H', category: 'hybrid' },
      { code: '7I', category: 'mid_iron' },
      { code: 'SW', category: 'wedge' },
    ];
    for (const sp of specs) {
      faceStage.update({ location: 'toe', severity: 'yellow', coords: { x: 0.45, y: -0.15 } }, sp, 'RH', { animate: false });
      delStage.update({ path: -2.5, hla: 1.2 }, { faceToTarget: 1.8 }, sp, 'RH', { animate: false });
    }
    // LH mirror + view/ball toggles
    faceStage.update({ location: 'heel', severity: 'red', coords: { x: -0.5, y: 0.1 } }, specs[3], 'LH', { animate: false });
    faceStage.setView('face');
    faceStage.setShowBall(false);
    assert.equal(faceStage.getState().handedness, 'LH');
    assert.equal(faceStage.getState().viewPreset, 'face');
    assert.equal(faceStage.getState().showBall, false);

    // Unknown (no club read) & Foam quiet mode
    faceStage.update({ location: 'unknown', severity: 'neutral', coords: { x: 0, y: 0 } }, specs[0], 'RH', { animate: false });
    faceStage.update({ location: 'foam_na', severity: 'neutral', coords: { x: 0, y: 0 } }, specs[3], 'LH', { animate: false });

    // Missing club path in delivery stage
    delStage.update({ path: null, hla: 0.8 }, { faceToTarget: 1.0 }, specs[0], 'LH', { animate: false });
    assert.equal(delStage.getState().hasPath, false);
    assert.equal(delStage.getState().handedness, 'LH');

    assert.ok(renderCalls >= 10, `Expected >= 10 renders, got ${renderCalls}`);

    // Full teardown: ZERO leaked geometries and ZERO leaked materials!
    faceStage.dispose();
    delStage.dispose();
    assert.equal(faceStage.getState().disposed, true);
    assert.equal(delStage.getState().disposed, true);
    assert.equal(geoAlive, 0, `Expected 0 leaked geometries after dispose, got ${geoAlive}`);
    assert.equal(matAlive, 0, `Expected 0 leaked materials after dispose, got ${matAlive}`);
  } finally {
    global.THREE = prevThree;
    global.document = prevDoc;
    RealTHREE.BufferGeometry.prototype.dispose = origGeoDispose;
    RealTHREE.Material.prototype.dispose = origMatDispose;
  }
});

test('Upgraded studio SVG fallback, real-club WebP assets, photo contact map & strict CSP in renderer/index.html', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'index.html'), 'utf8');
  assert.ok(html.includes('<script src="clubhead3d.js"></script>'), 'index.html should load clubhead3d.js');
  assert.ok(!/\sonclick\s*=/i.test(html), 'Strict CSP: no inline onclick handlers');

  const assetsDir = path.join(__dirname, '..', 'assets', 'clubs');
  for (const file of ['driver_face.webp', 'iron_face.webp', 'wedge_face.webp', 'hybrid_face.webp', 'driver_top.webp']) {
    const p = path.join(assetsDir, file);
    assert.ok(fs.existsSync(p) && fs.statSync(p).size > 5000, `Studio asset ${file} should exist and be non-empty`);
  }

  for (const kind of ['driver', 'wood', 'hybrid', 'iron', 'wedge']) {
    const cal = club3d.PHOTO_FACE_MAP[kind];
    assert.ok(cal && cal.src && cal.cx > 20 && cal.cy > 20, `${kind} should have calibrated PHOTO_FACE_MAP`);
    const hitSvg = club3d.buildPhotoContactSvg(kind, { location: 'toe', severity: 'yellow', coords: { x: 0.45, y: -0.2 } }, true, true);
    assert.ok(hitSvg.includes('<svg') && hitSvg.includes('club3d-impact-mark') && hitSvg.includes('club3d-ghost-ball') && !hitSvg.includes('NaN'));
    const noClubSvg = club3d.buildPhotoContactSvg(kind, { location: 'unknown', severity: 'neutral', coords: { x: 0, y: 0 } }, true, false);
    assert.ok(!noClubSvg.includes('club3d-impact-mark') && !noClubSvg.includes('club3d-ghost-ball'), 'unknown must draw zero fake hotspots');
    const foamSvg = club3d.buildPhotoContactSvg(kind, { location: 'foam_na', severity: 'neutral', coords: { x: 0, y: 0 } }, true, false);
    assert.ok(!foamSvg.includes('club3d-impact-mark'), 'foam_na must draw zero fake hotspots');
  }

  for (const club of ['DR', '3W', '4H', '7I', 'SW']) {
    const a = engine.analyzeShot(DEMO_SHOTS[0], { clubOverride: club });
    const faceRh = svg.renderClubfaceMap(a.strike, a.clubSpec, 'RH');
    const faceLh = svg.renderClubfaceMap(a.strike, a.clubSpec, 'LH');
    assert.ok(faceRh.includes('<svg') && !faceRh.includes('NaN'));
    assert.ok(faceLh.includes('scale(-1, 1)') && faceLh.indexOf('>TOE<') < faceLh.indexOf('>HEEL<'));
    const dp = svg.renderDPlaneDiagram(a.metrics, a.dplane);
    assert.ok(dp.includes('<svg') && !dp.includes('NaN'));
  }
});
