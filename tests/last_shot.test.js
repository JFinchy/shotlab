'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const lastShot = require('../renderer/lastShot');
const golf = require('../renderer/golfGame');
const links3d = require('../renderer/links3d');
const gameLab = require('../renderer/gameLabController');

const PLAYERS = [
  { id: 'p1', name: 'Player 1', color: '#22d3ee', teePreset: 'back' },
  { id: 'p2', name: 'Player 2', color: '#fbbf24', teePreset: 'forward' },
];

function scrambleStore() {
  const store = golf.createGolfGameStore('shotlab_links');
  store.setGameMode('scramble');
  store.setPlayers(PLAYERS);
  return store;
}

const iron = (carry = 125, offline = 2) => ({
  club: '9I',
  useExplicitDistance: true,
  metrics: { effectiveCarry: carry, totalYds: carry + 3, vla: 24, ballSpeed: 105, totalSpin: 7800 },
  flight: { carryYds: carry, totalYds: carry + 3, offlineYds: offline, apexFt: 80 },
});

/* ------------------------------------------------------------------ crediting */

test('back-to-back shots are credited to whoever is up, with nothing to wait for', () => {
  const store = scrambleStore();
  const first = store.applyShot(iron(120));
  assert.equal(store.state.lastShot.player.name, 'Player 1');
  assert.equal(store.state.activePlayerIdx, 1, 'the turn passes as soon as the shot is scored');

  const second = store.applyShot(iron(90, -6));
  assert.equal(store.state.lastShot.player.name, 'Player 2');
  assert.equal(first.flight.playerName, 'Player 1');
  assert.equal(second.flight.playerName, 'Player 2');
  assert.equal(store.state.lastShot.flight, second.flight);
  assert.equal(second.flight.seq, first.flight.seq + 1);
});

test('last shot survives hole changes, ignores unrecorded shots and clears with a new round', () => {
  const store = scrambleStore();
  store.applyShot(iron(120));
  const kept = store.state.lastShot;

  store.selectHole(2);
  assert.equal(store.state.lastFlight, null);
  assert.equal(store.state.lastShot, kept, 'a hole change keeps the card');
  assert.equal(kept.holeIdx, 0);
  assert.equal(kept.hole.id, golf.LINKS_HOLES[0].id, 'and remembers the hole it was hit on');

  store.state.lie = 'holed';
  assert.equal(store.applyShot(iron(100)).recorded, false);
  assert.equal(store.state.lastShot, kept);

  store.resetRound();
  assert.equal(store.state.lastShot, null);
});

/* ------------------------------------------------------------------ pure card logic */

test('card text: club names, offline side, distances and where it finished', () => {
  assert.equal(lastShot.clubLabel('DR'), 'Driver');
  assert.equal(lastShot.clubLabel('9i'), '9 Iron');
  assert.equal(lastShot.clubLabel('3W'), '3 Wood');
  assert.equal(lastShot.clubLabel('SW'), 'Sand Wedge');
  assert.deepEqual(lastShot.formatOffline(-7.4), { value: '7', side: 'L' });
  assert.deepEqual(lastShot.formatOffline(0.2), { value: '0', side: '' });
  assert.deepEqual(lastShot.formatOffline(1, true), { value: '3', side: 'R' });
  assert.equal(lastShot.formatToPin(8.44), '8.4 ft');
  assert.equal(lastShot.formatToPin(54.6), '55 ft');
  assert.equal(lastShot.formatToPin(300), '100 yd');
  assert.deepEqual(lastShot.finishInfo({ outcome: 'water', proxFt: 70 }), { key: 'water', label: 'Water', detail: '70 ft to pin' });
  assert.equal(lastShot.finishInfo({ outcome: 'holed', proxFt: 6 }).detail, 'gimme from 6 ft');
  assert.deepEqual(lastShot.statList({ isPutt: true, totalYds: 3, offlineYds: 0 }).map((s) => s.label), ['Roll ft', 'Offline ft']);
});

test('card keeps the previous player on screen and names who is up in each phase', () => {
  const store = scrambleStore();
  store.applyShot(iron(120));
  const turn = lastShot.turnFromState(store.state);

  const card = lastShot.buildCard(store.state.lastShot, turn, 'dwell');
  assert.equal(card.title, 'Player 1');
  assert.equal(card.club, '9 Iron');
  assert.deepEqual(card.stats.map((s) => s.label), ['Carry yd', 'Total yd', 'Offline yd']);
  assert.deepEqual(card.next, { label: 'Next up', value: 'Player 2', color: '#fbbf24' });
  assert.equal(lastShot.buildCard(store.state.lastShot, turn, 'ready').next.label, 'Now hitting');

  const flying = { player: { name: 'Player 2' } };
  assert.deepEqual(lastShot.buildCard(store.state.lastShot, turn, 'flight', flying).next, { label: 'In the air', value: 'Player 2', color: '' });
  assert.equal(lastShot.nextInfo({ mode: 'solo', lie: 'fairway', remainingYds: 149.2 }).value, '149 yd to pin');
  assert.equal(lastShot.nextInfo({ mode: 'ctp', ctpAttempts: 3 }).value, 'Shot 4 of 10');
  assert.equal(lastShot.buildCard(null, turn), null);
});

test('turn key moves with anything that changes the current turn', () => {
  const store = scrambleStore();
  store.applyShot(iron(120));
  const key = lastShot.turnKey(store.state);
  assert.equal(lastShot.turnKey(store.state), key);
  store.setAim(5);
  assert.notEqual(lastShot.turnKey(store.state), key);
});

function recordingCtx() {
  const texts = [];
  const ctx = new Proxy({ texts }, {
    get(target, prop) {
      if (prop in target) return target[prop];
      return (...args) => {
        if (prop === 'fillText') texts.push(args[0]);
        for (const a of args) if (typeof a === 'number') assert.ok(Number.isFinite(a), `${String(prop)} got ${a}`);
      };
    },
    set(target, prop, value) { target[prop] = value; return true; },
  });
  return ctx;
}

test('both flight pictures draw a recorded shot with finite coordinates', () => {
  const store = scrambleStore();
  store.applyShot(iron(120, 9));
  const rec = store.state.lastShot;
  const ctx = recordingCtx();
  const frame = lastShot.drawTopView(ctx, 300, 130, rec);
  assert.ok(frame);
  const end = frame.project(rec.flight.to);
  assert.ok(end.x >= 0 && end.x <= 300 && end.y >= 0 && end.y <= 130, 'the finish is inside the map');
  assert.equal(lastShot.drawSideView(ctx, 300, 80, rec, frame, { heightFt: golf.getHoleTerrainHeightFt, lieAt: golf.classifyLandingLie }), true);
  assert.ok(ctx.texts.some((t) => /^Apex \d+ ft$/.test(t)));

  // A ball that never moved must not produce NaN coordinates.
  const still = { hole: rec.hole, flight: { from: { x: 0, y: 137 }, to: { x: 0, y: 137 }, isPutt: true } };
  assert.ok(lastShot.drawTopView(recordingCtx(), 300, 130, still));
});

/* ------------------------------------------------------------------ 3D: dwell and replay */

function loadThree() {
  const ctx = vm.createContext({
    console, performance, Math, Float32Array, Uint16Array, Uint32Array, Uint8Array, Int32Array, ArrayBuffer, Set, Map, Array, Number, String, Boolean, Object,
  });
  ctx.window = ctx;
  ctx.self = ctx;
  ctx.globalThis = ctx;
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'renderer', 'vendor', 'three.bundle.min.js'), 'utf8'), ctx);
  return ctx.THREE;
}

const RealTHREE = loadThree();

/** A mounted 3D renderer with hand-cranked animation frames and fake timers. */
function with3d(t, run) {
  const seen = { camera: null, controls: null, frames: new Map(), nextFrame: 1, now: 1000 };
  const THREE = Object.assign({}, RealTHREE, {
    WebGLRenderer: class {
      constructor(opts) { this.domElement = opts.canvas; this.shadowMap = {}; }
      setPixelRatio() {}
      setSize() {}
      render(_scene, camera) { seen.camera = camera; }
      dispose() {}
    },
    OrbitControls: class {
      constructor() { this.target = new RealTHREE.Vector3(); seen.controls = this; }
      addEventListener() {}
      removeEventListener() {}
      update() {}
      dispose() {}
    },
  });
  const canvas = {
    width: 640, height: 360, clientWidth: 640, clientHeight: 360, style: {},
    getContext: () => null, addEventListener() {}, removeEventListener() {},
  };
  const names = ['THREE', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'window', 'document'];
  const prev = new Map(names.map((n) => [n, Object.getOwnPropertyDescriptor(globalThis, n)]));
  const define = (n, value) => Object.defineProperty(globalThis, n, { value, configurable: true, writable: true });
  t.mock.timers.enable({ apis: ['setTimeout'] });
  define('THREE', THREE);
  define('requestAnimationFrame', (fn) => { const id = seen.nextFrame++; seen.frames.set(id, fn); return id; });
  define('cancelAnimationFrame', (id) => { seen.frames.delete(id); });
  define('performance', { now: () => seen.now });
  define('window', undefined);
  define('document', undefined);
  const step = (ms = 100) => {
    seen.now += ms;
    const due = [...seen.frames.values()];
    seen.frames.clear();
    due.forEach((fn) => fn(seen.now));
  };
  const runUntil = (done) => {
    for (let i = 0; i < 400 && !done(); i += 1) step();
    assert.ok(done(), 'animation did not finish');
  };
  const pose = () => [seen.camera.position, seen.controls.target].flatMap((v) => [v.x, v.y, v.z].map((n) => Math.round(n * 1000) / 1000));
  const renderer = links3d.createLinks3DRenderer(canvas);
  try {
    assert.equal(renderer.mount(), true);
    run({ renderer, step, runUntil, pose });
  } finally {
    renderer.dispose();
    for (const [n, d] of prev) {
      if (d) Object.defineProperty(globalThis, n, d);
      else delete globalThis[n];
    }
    t.mock.timers.reset();
  }
}

function hitAndShow(renderer, store, shot, onDone, opts) {
  const res = store.applyShot(shot);
  assert.equal(res.recorded, true);
  assert.equal(renderer.animateFlight(res.flight, onDone, opts), true);
  renderer.syncState(store.state);
  return res.flight;
}

test('3D dwell holds the camera on the result, then moves to the next turn', (t) => {
  with3d(t, ({ renderer, step, runUntil, pose }) => {
    const store = scrambleStore();
    renderer.loadHole(golf.LINKS_HOLES[0], store.state);
    let landed = false;
    let settled = 0;
    hitAndShow(renderer, store, iron(120), () => { landed = true; }, { dwellMs: 3500, onSettle: () => { settled += 1; } });
    runUntil(() => landed);
    assert.equal(renderer.isDwelling(), true);
    const held = pose();
    renderer.syncState(store.state);
    step();
    assert.deepEqual(pose(), held, 'a state refresh does not cut to the next turn');

    t.mock.timers.tick(3499);
    assert.equal(settled, 0);
    t.mock.timers.tick(1);
    assert.equal(settled, 1);
    assert.equal(renderer.isDwelling(), false);
    for (let i = 0; i < 60; i += 1) step();
    assert.notDeepEqual(pose(), held, 'camera is now on the next player');
  });
});

test('3D: a shot during the dwell skips ahead at once and the old hold never fires', (t) => {
  with3d(t, ({ renderer, runUntil }) => {
    const store = scrambleStore();
    renderer.loadHole(golf.LINKS_HOLES[0], store.state);
    let firstLanded = false;
    let secondLanded = false;
    let oldSettles = 0;
    hitAndShow(renderer, store, iron(120), () => { firstLanded = true; }, { dwellMs: 3500, onSettle: () => { oldSettles += 1; } });
    runUntil(() => firstLanded);

    const flight = hitAndShow(renderer, store, iron(90, -6), () => { secondLanded = true; }, { dwellMs: 3500 });
    assert.equal(renderer.isDwelling(), false);
    assert.equal(flight.playerName, 'Player 2');
    runUntil(() => secondLanded);
    t.mock.timers.tick(10000);
    assert.equal(oldSettles, 0);
  });
});

test('3D replay works from another hole and puts the view back exactly; a real shot cancels it', (t) => {
  with3d(t, ({ renderer, step, runUntil, pose }) => {
    const store = scrambleStore();
    renderer.loadHole(golf.LINKS_HOLES[0], store.state);
    let landed = false;
    hitAndShow(renderer, store, iron(120), () => { landed = true; });
    runUntil(() => landed);
    for (let i = 0; i < 60; i += 1) step();

    store.selectHole(1);
    renderer.loadHole(golf.LINKS_HOLES[1], store.state);
    renderer.syncState(store.state);
    for (let i = 0; i < 60; i += 1) step();
    const before = pose();
    const stateBefore = JSON.stringify(store.state);

    let result = null;
    assert.equal(renderer.replayFlight(store.state.lastShot, (completed) => { result = completed; }), true);
    assert.equal(renderer.isReplaying(), true);
    for (let i = 0; i < 400 && result === null; i += 1) {
      step();
      t.mock.timers.tick(100);
    }
    assert.equal(result, true);
    assert.equal(renderer.isReplaying(), false);
    assert.deepEqual(pose(), before);
    assert.equal(JSON.stringify(store.state), stateBefore, 'replay never touches the scores');

    result = null;
    assert.equal(renderer.replayFlight(store.state.lastShot, (completed) => { result = completed; }), true);
    step();
    let secondLanded = false;
    hitAndShow(renderer, store, iron(80), () => { secondLanded = true; });
    assert.equal(renderer.isReplaying(), false);
    assert.equal(result, false, 'the replay reports it was cut short');
    runUntil(() => secondLanded);
  });
});

/* ------------------------------------------------------------------ controller */

function makeEl(id) {
  const classes = new Set();
  return {
    id, value: '', dataset: {}, style: {}, innerHTML: '', textContent: '', width: 640, height: 360,
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      toggle: (c, f) => ((f ?? !classes.has(c)) ? classes.add(c) : classes.delete(c)),
      contains: (c) => classes.has(c),
    },
    getContext: () => null,
    addEventListener() {},
    removeEventListener() {},
    querySelector: () => null,
    querySelectorAll: () => [],
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 640, height: 360 }),
  };
}

/** Controller with a 3D renderer stub whose flights and replays finish only when the test says so. */
function withController(run) {
  const log = { flights: [], replays: 0, cancels: 0, card: null };
  let dwelling = false;
  let replayDone = null;
  const stub = {
    isWebGLAvailable: () => true,
    createLinks3DRenderer: () => {
      let mounted = false;
      return {
        mount: () => { mounted = true; return true; },
        isMounted: () => mounted,
        loadHole: () => true,
        syncState: () => true,
        animateFlight: (flight, done) => { dwelling = false; replayDone = null; log.flights.push({ flight, done }); return true; },
        isDwelling: () => dwelling,
        replayFlight: (_rec, done) => { log.replays += 1; replayDone = done; return true; },
        cancelReplay: () => { if (replayDone) { log.cancels += 1; replayDone = null; } return true; },
        cancelAnimations() {},
        setGreenGridVisible: (v) => v,
        startFlyover: () => false,
        isFlyoverActive: () => false,
        setCameraMode: (m) => m,
        getCameraMode: () => 'tee',
        resetCamera: () => true,
        resize: () => true,
        dispose: () => { mounted = false; },
      };
    },
  };
  const ids = [
    'mode-gamelab', 'links-canvas', 'links-3d-canvas', 'gl-mode-select', 'gl-tee-select',
    'gl-links-title', 'gl-links-holes', 'gl-links-hud', 'gl-links-players', 'gl-links-aim', 'gl-links-log', 'mg-btn-sim',
  ];
  const dom = new Map(ids.map((id) => [id, makeEl(id)]));
  dom.get('mode-gamelab').classList.add('active');
  dom.get('links-3d-canvas').parentElement = makeEl('wrap');
  const keys = [];
  const prevWindow = globalThis.window;
  const prevDoc = globalThis.document;
  globalThis.window = {
    ShotLabGolfGame: golf,
    ShotLabLinks3D: stub,
    ShotLabLastShot: lastShot,
    ShotLabLastShotCard: { createLastShotCard: () => ({ render: (v) => { log.card = v; }, dispose() {} }) },
    addEventListener: (e, fn) => { if (e === 'keydown') keys.push(fn); },
    removeEventListener() {},
  };
  globalThis.document = { querySelector: () => null, querySelectorAll: () => [] };
  try {
    const store = scrambleStore();
    const snap = { settings: { studio: { gameLab: { activeTrack: 'links', gameMode: 'scramble', rendererMode: '3d' } } } };
    const ctrl = gameLab.createGameLabController({
      $: (id) => dom.get(id) || null,
      esc: (s) => String(s ?? ''),
      api: {
        updateStudioState: async () => snap,
        setShotRoutingMode: async () => ({ ok: true }),
        getGameLabRounds: async () => ({ rounds: [] }),
      },
      getState: () => snap,
      golfGameStore: store,
    });
    ctrl.init();
    ctrl.render(snap);
    const press = (key, tagName = 'BODY') => keys.forEach((fn) => fn({
      key, target: { tagName }, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {},
    }));
    // The app's order for a launch-monitor shot: score it, then redraw with the new flight.
    const hit = (shot) => {
      const applied = ctrl.handleIncomingShot(shot);
      ctrl.render(snap, applied);
      return applied;
    };
    run({ ctrl, store, log, press, hit, dom, setDwelling: (v) => { dwelling = v; } });
    ctrl.destroy();
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
  }
}

test('controller: shots arriving mid-flight or mid-dwell are scored at once for the right player', () => {
  withController(({ ctrl, store, log, hit, setDwelling }) => {
    assert.equal(hit(iron(120)), true);
    assert.equal(log.card, null, 'nothing to show while the first ball is still in the air');
    assert.equal(hit(iron(90, -6)), true);
    assert.deepEqual(log.flights.map((f) => f.flight.playerName), ['Player 1', 'Player 2']);
    assert.equal(log.card.shot.player.name, 'Player 1');
    assert.equal(log.card.phase, 'flight');

    setDwelling(true);
    log.flights[1].done();
    assert.equal(log.card.shot.player.name, 'Player 2');
    assert.equal(log.card.phase, 'dwell');
    assert.equal(ctrl.isFlightAnimating(), true, 'presentation mode waits for the result');

    assert.equal(hit(iron(30, 1)), true);
    assert.equal(log.flights.length, 3);
    assert.equal(store.state.lastShot.flight, log.flights[2].flight);
  });
});

test('controller: [I] replays and stops, is ignored in text fields, and a real shot cancels it', () => {
  withController(({ ctrl, store, log, press, hit }) => {
    press('i');
    assert.equal(log.replays, 0, 'nothing to replay yet');

    hit(iron(120));
    press('i');
    assert.equal(log.replays, 0, 'not while the ball is in the air');
    log.flights[0].done();

    const scores = JSON.stringify(store.state);
    press('i', 'INPUT');
    assert.equal(log.replays, 0);
    press('i');
    assert.equal(ctrl.isReplaying(), true);
    assert.equal(log.card.replaying, true);
    press('Escape');
    assert.equal(ctrl.isReplaying(), false);
    assert.equal(log.cancels, 1);
    assert.equal(JSON.stringify(store.state), scores);

    press('i');
    assert.equal(hit(iron(80)), true);
    assert.equal(ctrl.isReplaying(), false);
    assert.equal(store.state.lastShot.player.name, 'Player 2');
    assert.equal(log.flights.length, 2);
  });
});

test('controller: a second Closest-to-Pin shot during the hold is not cut off by the first one', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const prevRaf = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = () => 1;
  try {
    withController(({ store, log, dom }) => {
      dom.get('gl-mode-select').onchange({ target: { value: 'ctp' } });
      const simulate = () => dom.get('mg-btn-sim').onclick();
      const firstHole = store.state.holeIdx;
      simulate();
      log.flights[0].done();
      t.mock.timers.tick(2000);
      assert.equal(store.state.holeIdx, firstHole, 'still holding on the first result');

      simulate();
      const secondHole = store.state.holeIdx;
      assert.notEqual(secondHole, firstHole, 'the new shot moved on at once and was scored on the next hole');
      assert.equal(store.state.lastShot.holeIdx, secondHole);
      t.mock.timers.tick(5000);
      assert.equal(store.state.holeIdx, secondHole, 'the first shot\'s timer is gone');

      log.flights[1].done();
      t.mock.timers.tick(3500);
      assert.notEqual(store.state.holeIdx, secondHole, 'its own hold then moves on');
    });
  } finally {
    if (prevRaf === undefined) delete globalThis.requestAnimationFrame;
    else globalThis.requestAnimationFrame = prevRaf;
    t.mock.timers.reset();
  }
});

/* ------------------------------------------------------------------ wiring */

test('app page loads the card files and lists the replay key', () => {
  const html = fs.readFileSync(path.join(ROOT, 'renderer', 'index.html'), 'utf8');
  assert.match(html, /href="lastShot\.css"/);
  assert.ok(html.indexOf('src="lastShot.js"') < html.indexOf('src="lastShotCard.js"'));
  assert.match(fs.readFileSync(path.join(ROOT, 'renderer', 'app.js'), 'utf8'), /\['I', 'Replay Last Shot/);
});
