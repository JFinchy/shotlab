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
const cardModule = require('../renderer/lastShotCard');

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
      render(scene, camera) { seen.scene = scene; seen.camera = camera; }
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
    run({ renderer, step, runUntil, pose, seen });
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

/* ------------------------------------------------------------------ keeping out of the way */

const BOXES = [
  { size: 'full', w: 340 },
  { size: 'compact', w: 250, h: 270 },
  { size: 'mini', w: 250, h: 170 },
];
const place = (points, boxes = BOXES, current = null) => lastShot.choosePlacement({ points, width: 1088, height: 613, boxes, current });
const covers = (pick, points) => lastShot.coverCost(pick.rect, points, 1088, 613) > 0;

test('the card takes the side away from the aim and never sits on the ball, flag or aim line', () => {
  const line = (x) => [
    { kind: 'ball', x: 0.5, y: 0.9 },
    { kind: 'pin', x, y: 0.4 },
    { kind: 'target', x, y: 0.4 },
    ...[0.25, 0.5, 0.75].map((u) => ({ kind: 'aim', x: 0.5 + (x - 0.5) * u, y: 0.9 - 0.5 * u })),
  ];
  assert.equal(place(line(0.8)).side, 'left');
  assert.equal(place(line(0.2)).side, 'right');
  assert.equal(place(line(0.5), BOXES, { side: 'left' }).side, 'left', 'dead ahead keeps the side it had');
  for (const x of [0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95]) {
    const pick = place(line(x));
    assert.equal(covers(pick, line(x)), false, `clear with the aim at ${x}`);
    assert.equal(pick.size, 'full');
  }
});

test('the card shrinks, and moves to a lower corner, before it covers anything', () => {
  // A dogleg aim line crossing both sides at two heights, so only a short card fits between.
  const across = [0.1, 0.25, 0.75, 0.9].flatMap((x) => [{ kind: 'aim', x, y: 0.45 }, { kind: 'aim', x, y: 0.75 }]);
  const pick = place(across);
  assert.equal(pick.size, 'mini', 'neither the full card nor the map fits');
  assert.equal(covers(pick, across), false);
  // Things near the top of both sides push it to the bottom.
  const high = [0.1, 0.9].map((x) => ({ kind: 'pin', x, y: 0.2 }));
  const low = place(high, BOXES.slice(1));
  assert.equal(low.vert, 'bottom');
  assert.equal(covers(low, high), false);
});

/** Just enough DOM for the card. */
function cardHarness(points = []) {
  const doc = {};
  const element = (tag) => {
    const classes = new Set();
    const handlers = {};
    const el = {
      tag, children: [], dataset: {}, style: {}, hidden: false, textContent: '', className: '', ownerDocument: doc,
      classList: {
        add: (c) => classes.add(c),
        remove: (...c) => c.forEach((x) => classes.delete(x)),
        toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)),
        contains: (c) => classes.has(c),
      },
      appendChild: (child) => { el.children.push(child); return child; },
      setAttribute() {},
      addEventListener: (name, fn) => { handlers[name] = fn; },
      fire: (name) => handlers[name]?.({ stopPropagation() {} }),
      remove() {},
      get offsetWidth() { return el.dataset.size === 'full' ? 340 : 250; },
      get offsetHeight() { return el.dataset.size === 'mini' ? 170 : 270; },
    };
    return el;
  };
  doc.createElement = element;
  const container = element('div');
  container.clientWidth = 1088;
  container.clientHeight = 613;
  const prev = globalThis.ShotLabLastShot;
  globalThis.ShotLabLastShot = lastShot;
  const card = cardModule.createLastShotCard({ container, env: { sightPoints: () => points } });
  globalThis.ShotLabLastShot = prev;
  const button = card.element.children.at(-1);
  return { card, el: card.element, button, container };
}

const view = (phase, extra = {}) => ({
  shot: { seq: 1 },
  phase,
  replaying: false,
  model: { title: 'Player 1', color: '', club: '9 Iron', stats: [], finish: { key: 'green', label: 'Green', detail: '8 ft to pin' }, note: '', next: { label: '', value: '', color: '' } },
  ...extra,
});

test('card: full for 6 s of the next turn, then compact; a click or [E] toggles; replay is a strip', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { card, el } = cardHarness();
  card.render(view('dwell'));
  t.mock.timers.tick(20000);
  assert.equal(el.dataset.size, 'full', 'the count starts with the next turn, not during the hold');
  card.render(view('ready'));
  t.mock.timers.tick(lastShot.COMPACT_AFTER_MS - 1);
  card.render(view('ready'));
  assert.equal(el.dataset.size, 'full');
  t.mock.timers.tick(1);
  assert.equal(el.dataset.size, 'compact', 'a redraw does not restart the count');

  el.fire('click');
  assert.equal(el.dataset.size, 'full');
  card.render(view('ready'));
  t.mock.timers.tick(20000);
  assert.equal(el.dataset.size, 'full', 'what the player chose stays');
  assert.equal(card.toggleSize(), true);
  assert.equal(el.dataset.size, 'compact');

  card.render(view('ready', { replaying: true }));
  assert.equal(el.dataset.size, 'strip');
  assert.equal(card.toggleSize(), false);
  card.render(view('ready'));
  assert.equal(el.dataset.size, 'compact');

  card.render(view('flight', { shot: { seq: 2 } }));
  assert.equal(el.dataset.size, 'compact', 'small while the next ball is in the air');
  card.render(view('ready', { shot: { seq: 2 } }));
  assert.equal(el.dataset.size, 'full');
  card.dispose();
  t.mock.timers.tick(20000);
  assert.equal(el.dataset.size, 'full', 'no timer outlives the card');
});

test('card: moves off the aim, and takes the minimap with it only when it would sit on it', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { card, el, container } = cardHarness([{ kind: 'target', x: 0.8, y: 0.4 }]);
  container.querySelector = (sel) => (sel === '.gl-minimap' ? { offsetWidth: 136, offsetHeight: 216 } : null);
  card.render(view('ready'));
  assert.equal(el.style.left, '10px');
  assert.equal(container.classList.contains('ls-minimap-right'), true, 'the full card reaches the bottom left');
  t.mock.timers.tick(lastShot.COMPACT_AFTER_MS);
  assert.equal(container.classList.contains('ls-minimap-right'), false);
  card.dispose();
});

test('card: starts below the course pill when the big screen makes it taller', () => {
  const { card, el, container } = cardHarness([{ kind: 'target', x: 0.8, y: 0.4 }]);
  container.querySelector = (sel) => (sel === '.gl-vp-hole' ? { offsetTop: 16, offsetHeight: 200 } : null);
  card.render(view('ready'));
  assert.equal(el.style.left, '10px');
  assert.equal(el.style.top, '224px');
  card.dispose();
});

test('turn banner: who is up, which shot and where they aim', () => {
  const store = scrambleStore();
  assert.deepEqual(lastShot.turnBanner(store.state), { who: 'Player 1', color: '#22d3ee', shot: 'Stroke 1', aim: 'Aim straight', hint: 'Arrows aim' });
  store.nudgeAimTarget(-5, 0);
  assert.match(lastShot.turnBanner(store.state).aim, /^Aim 5 yd left · \d+ yd$/);
  assert.equal(lastShot.aimText({ lie: 'green', aimTarget: { lateralYds: 1 / 3, carryYds: 4 } }), 'Aim 1 ft right · 12 ft');
  assert.equal(lastShot.aimText({ aimOffsetDeg: -4 }), 'Aim 4° left');

  store.setAim(0);
  store.applyShot(iron(120));
  assert.equal(lastShot.turnBanner(store.state).who, 'Player 2');
  store.state.lie = 'holed';
  assert.deepEqual(lastShot.turnBanner(store.state), { who: 'Hole complete', color: '', shot: '', aim: '', hint: 'Enter for the next hole' });
  assert.equal(lastShot.turnBanner({ gameMode: 'ctp', ctpAttempts: 2, lie: 'holed' }).shot, 'Shot 3 of 10');
});

/** The controller harness with a presentation overlay that is showing the course. */
function onBigScreen(dom) {
  const overlay = makeEl('present-overlay');
  overlay.querySelector = (sel) => (sel === '.links-canvas-wrap' ? {} : null);
  dom.set('present-overlay', overlay);
  return overlay;
}

test('controller: arrows aim the course on the big screen, and Enter starts the next hole', () => {
  withController(({ store, press, dom }) => {
    press('ArrowLeft');
    assert.equal(store.state.aimTarget.lateralYds < 0, true, 'desktop aim still works');
    store.setAim(0);

    const overlay = onBigScreen(dom);
    dom.get('mode-gamelab').classList.remove('active'); // presented from another tab
    press('ArrowRight');
    assert.equal(store.state.aimTarget.lateralYds > 0, true);

    press('Enter');
    assert.equal(store.state.holeIdx, 0, 'Enter does nothing mid-hole');
    store.state.lie = 'holed';
    press('Enter');
    assert.equal(store.state.holeIdx, 1);

    // Another slide showing: the arrows belong to the presentation again.
    overlay.querySelector = () => null;
    const aim = store.state.aimTarget;
    press('ArrowRight');
    assert.equal(store.state.aimTarget, aim);
  });
});

test('undo gives back the turn, score, lie and card; redo puts them back', () => {
  const store = scrambleStore();
  assert.equal(store.lastUndoable(), null);
  const view = () => JSON.parse(JSON.stringify({
    ...store.state, shotSeq: 0,
  }));
  const states = [view()];
  store.nudgeAimTarget(-5, 0);
  states[0] = view();
  store.applyShot({ ...iron(120), id: 's1' });
  states.push(view());
  store.applyShot({ ...iron(126, -1), id: 's2' }); // completes the best-ball cycle: stroke counted
  states.push(view());
  assert.ok(store.state.strokeNum > 0, 'setup: the team stroke is counted');

  assert.equal(store.lastUndoable().shotId, 's2');
  assert.equal(store.undoShot().player, 'Player 2');
  assert.deepEqual(view(), states[1]);
  assert.equal(store.undoShot().shotId, 's1');
  assert.deepEqual(view(), states[0], 'aim and all');
  assert.equal(store.undoShot(), null);

  assert.equal(store.redoShot().shotId, 's1');
  assert.deepEqual(view(), states[1]);
  assert.equal(store.redoShot().shotId, 's2');
  assert.deepEqual(view(), states[2]);
  assert.equal(store.redoShot(), null);
});

test('undo is forgotten once the round moves on by hand', () => {
  for (const moveOn of [
    (s) => s.nextHole(), (s) => s.loadHole(3), (s) => s.resetRound(), (s) => s.setGameMode('solo'),
    (s) => s.setPlayers([{ name: 'A' }, { name: 'B' }]), (s) => s.setTeePreset('forward'), (s) => s.useDropZone(),
  ]) {
    const store = scrambleStore();
    store.applyShot(iron(120));
    moveOn(store);
    assert.equal(store.lastUndoable(), null, String(moveOn));
    assert.equal(store.undoShot(), null);
  }
});

test('undo holds across Closest-to-Pin holes and a finished solo hole', () => {
  const ctp = golf.createGolfGameStore('shotlab_links');
  ctp.setGameMode('ctp');
  ctp.applyShot(iron(120));
  const hole = ctp.state.holeIdx;
  ctp.applyShot(iron(110)); // moves to the next CTP hole first
  assert.notEqual(ctp.state.holeIdx, hole);
  const second = ctp.state.holeIdx;
  ctp.undoShot();
  assert.deepEqual([ctp.state.holeIdx, ctp.state.ctpAttempts, ctp.state.ctpResults.length], [second, 1, 1]);

  const solo = golf.createGolfGameStore('shotlab_links');
  for (let i = 0; i < 6 && solo.state.lie !== 'holed'; i += 1) solo.applyShot(iron(solo.state.remainingYds - 1, 0));
  assert.equal(solo.state.lie, 'holed', 'setup: the hole is finished');
  solo.undoShot();
  assert.notEqual(solo.state.lie, 'holed');
  assert.equal(solo.state.holeScores[0], null);
});

test('controller: undo drops the stroke, its flight and its card; a re-send does not bring it back', () => {
  withController(({ ctrl, store, log, hit }) => {
    hit({ ...iron(120), id: 'u1' });
    log.flights[0].done();
    hit({ ...iron(90), id: 'u2' });
    assert.equal(ctrl.undoableShot().shotId, 'u2');
    ctrl.undoShot(); // while u2 is still in the air
    assert.equal(store.state.activePlayerIdx, 1);
    assert.equal(ctrl.isFlightAnimating(), false);
    assert.equal(log.card.shot.flight.shotId, 'u1');
    log.flights[1].done(); // the dropped flight finishing late changes nothing
    assert.equal(log.card.shot.flight.shotId, 'u1');
    assert.equal(hit({ ...iron(90), id: 'u2' }), false);
    ctrl.redoShot();
    assert.equal(log.card.shot.flight.shotId, 'u2');
    ctrl.undoShot();
    ctrl.undoShot();
    assert.equal(log.card, null);
  });
});

/* ------------------------------------------------------------------ yards from a moved tee */

test('a tee moved out of the water reports the distance it really plays', () => {
  const store = scrambleStore();
  store.setPlayers([{ id: 'p1', name: 'A', teePreset: 'kid' }, { id: 'p2', name: 'B', teePreset: 'back' }]);
  const island = golf.LINKS_HOLES[0];
  assert.equal(golf.getHoleYardage(island, 'kid'), 55, 'the card yardage is unchanged');
  assert.equal(golf.getPlayedYardage(island, 'kid'), store.state.remainingYds);
  assert.equal(golf.getPlayedYardage(island, 'back'), 137);
  const dry = golf.LINKS_HOLES[3];
  assert.equal(golf.getPlayedYardage(dry, 'kid'), golf.getHoleYardage(dry, 'kid'));
});

/* ------------------------------------------------------------------ 3D: after the hold */

function landed3d(t, run, opts = {}) {
  with3d(t, (h) => {
    const store = scrambleStore();
    h.renderer.loadHole(golf.LINKS_HOLES[0], store.state);
    let done = false;
    let settled = 0;
    hitAndShow(h.renderer, store, opts.shot || iron(120), () => { done = true; }, { dwellMs: 3500, onSettle: () => { settled += 1; } });
    h.runUntil(() => done);
    run({ ...h, store, settled: () => settled });
  });
}

test('3D: a drop, tee or player change ends the hold at once', (t) => {
  landed3d(t, ({ renderer, store }) => {
    store.useDropZone();
    renderer.syncState(store.state);
    assert.equal(renderer.isDwelling(), false);
  }, { shot: iron(60) });
});

test('3D: a player\'s tee change during the hold moves the ball now, not seconds later', (t) => {
  landed3d(t, ({ renderer, store, settled }) => {
    store.setPlayers([PLAYERS[0], { ...PLAYERS[1], teePreset: 'back' }]);
    renderer.syncState(store.state);
    assert.equal(renderer.isDwelling(), false);
    assert.equal(settled(), 1);
  });
});

test('3D: a replay asked for during the hold comes back to the next turn, not the old result', (t) => {
  let expected = null;
  landed3d(t, ({ step, pose }) => {
    t.mock.timers.tick(3500);
    for (let i = 0; i < 60; i += 1) step();
    expected = pose();
  });
  t.mock.timers.reset();
  landed3d(t, ({ renderer, store, step, pose }) => {
    let result = null;
    assert.equal(renderer.replayFlight(store.state.lastShot, (completed) => { result = completed; }), true);
    for (let i = 0; i < 400 && result === null; i += 1) {
      step();
      t.mock.timers.tick(100);
    }
    assert.equal(result, true);
    assert.deepEqual(pose(), expected);
  });
});

test('3D: the replay tracer stays slim near the camera and the overlay gets the sight points', (t) => {
  with3d(t, ({ renderer, step, runUntil, seen }) => {
    const store = scrambleStore();
    let views = 0;
    renderer.setOnViewChange(() => { views += 1; });
    renderer.loadHole(golf.LINKS_HOLES[0], store.state);
    renderer.syncState(store.state);
    assert.ok(views > 0);
    const points = renderer.getSightPoints();
    for (const kind of ['ball', 'pin', 'aim', 'target']) assert.ok(points.some((p) => p.kind === kind), kind);
    assert.ok(points.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));

    let done = false;
    hitAndShow(renderer, store, iron(120), () => { done = true; });
    runUntil(() => done);
    assert.equal(renderer.replayFlight(store.state.lastShot, () => {}), true);
    const spread = 2 * Math.tan((seen.camera.fov * Math.PI) / 360);
    for (let i = 0; i < 6; i += 1) {
      step();
      const tubes = [];
      seen.scene.traverse((o) => { if (o.geometry?.type === 'TubeGeometry' && o.geometry.parameters.radius > 0.09) tubes.push(o.geometry); });
      assert.ok(tubes.length >= 2);
      for (const geo of tubes) {
        const { path: curve, tubularSegments: segs, radialSegments: radial, radius } = geo.parameters;
        for (let ring = 0; ring <= segs; ring += 1) {
          const c = curve.getPointAt(ring / segs);
          const v = ring * (radial + 1);
          const pos = geo.attributes.position;
          const r = Math.hypot(pos.getX(v) - c.x, pos.getY(v) - c.y, pos.getZ(v) - c.z);
          const dist = seen.camera.position.distanceTo(c);
          assert.ok(r <= Math.min(radius, 0.0061 * spread * dist) + 1e-3, `ring ${ring} is ${r} wide at ${dist}`);
        }
      }
    }
    renderer.cancelReplay();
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
        animateFlight: (flight, done) => {
          dwelling = false;
          replayDone = null;
          log.flights.push({ flight, done });
          log.onFlightEvent?.({ type: 'impact', shotId: flight.shotId, club: flight.club });
          return true;
        },
        setOnFlightEvent: (fn) => { log.onFlightEvent = fn; },
        isDwelling: () => dwelling,
        isFlightActive: () => !log.dropped,
        replayFlight: (_rec, done) => { log.replays += 1; replayDone = done; return true; },
        cancelReplay: () => { if (replayDone) { log.cancels += 1; replayDone = null; } return true; },
        cancelAnimations() {},
        setGreenGridVisible: (v) => v,
        startFlyover: () => { log.dropped = true; return true; },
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

test('controller: a re-sent shot (club data arriving late) is never scored twice', () => {
  withController(({ store, log, hit }) => {
    assert.equal(hit({ ...iron(120), id: 'a' }), true);
    assert.equal(hit({ ...iron(90), id: 'b' }), true);
    const strokes = store.state.shotLog.length;
    assert.equal(hit({ ...iron(120), id: 'a', club_data: { speed: 80 } }), false);
    assert.equal(hit({ ...iron(90), id: 'b' }), false);
    assert.equal(store.state.shotLog.length, strokes);
    assert.equal(log.flights.length, 2);
    assert.equal(store.state.lastShot.player.name, 'Player 2');
  });
});

test('controller: a re-send during a replay leaves the replay running', () => {
  withController(({ ctrl, log, press, hit }) => {
    hit({ ...iron(120), id: 'a' });
    log.flights[0].done();
    press('i');
    assert.equal(hit({ ...iron(120), id: 'a' }), false);
    assert.equal(ctrl.isReplaying(), true);
  });
});

test('controller: a flyover that drops the flight does not leave the card or presentation stuck', () => {
  withController(({ ctrl, log, press, hit, dom }) => {
    hit(iron(120));
    assert.equal(ctrl.isFlightAnimating(), true);
    press('f');
    assert.equal(ctrl.isFlightAnimating(), false);
    assert.equal(log.card.shot.player.name, 'Player 1', 'the shot reaches the card');
    press('i');
    assert.equal(log.replays, 1);
  });
});

test('controller: a shot makes at most one impact sound, whether the app or the course voices it first', () => {
  const source = fs.readFileSync(path.join(ROOT, 'renderer', 'app.js'), 'utf8');
  const fn = source.match(/\n {2}function maybePlayShotAudio\(snap\) \{[\s\S]*?\n {2}\}\n/)[0];
  const { claimImpact } = require('../renderer/audio');
  withController(({ hit }) => {
    let impacts = 0;
    let chimes = 0;
    window.ShotLabAudio = { claimImpact, playClubImpact: () => { impacts += 1; }, playGradeChime: () => { chimes += 1; }, playLandingFoley() {} };
    const appSound = new Function('window', `let initialLoadComplete = true; let lastKnownNewestShotId = null; const activeLabMode = 'coupled';${fn}return maybePlayShotAudio;`)(window);
    const settings = { impactSound: true, gradeChime: true };
    const arrive = (shot) => appSound({ eventType: 'shot', settings, shots: [shot] });

    // A shot the app hears first (solo play): the course flight stays quiet.
    const solo = { ...iron(120), id: 'sound-solo', activeClub: '9I' };
    arrive(solo);
    assert.equal(hit(solo), true);
    assert.deepEqual([impacts, chimes], [1, 1]);

    // A game-only shot (scramble): the app never sees it, so the course voices it.
    hit({ ...iron(110), id: 'sound-arcade' });
    assert.equal(impacts, 2);

    // A test swing has no id and always sounds.
    hit(iron(100));
    assert.equal(impacts, 3);
  });
});

/* ------------------------------------------------------------------ wiring */

test('app page loads the card files and lists the replay key', () => {
  const html = fs.readFileSync(path.join(ROOT, 'renderer', 'index.html'), 'utf8');
  assert.match(html, /href="lastShot\.css"/);
  assert.ok(html.indexOf('src="lastShot.js"') < html.indexOf('src="lastShotCard.js"'));
  assert.match(fs.readFileSync(path.join(ROOT, 'renderer', 'app.js'), 'utf8'), /\['I', 'Replay Last Shot/);
});

/* ------------------------------------------------------------------ rounds, undo and next hole */

test('the course round and the scramble are each kept and brought back', () => {
  const store = golf.createGolfGameStore('shotlab_links');
  store.applyShot(iron(100));
  const solo = JSON.stringify([store.state.ballPos, store.state.strokeNum, store.state.shotLog]);
  store.setGameMode('scramble');
  assert.equal(store.state.strokeNum, 0);
  assert.equal(store.lastUndoable(), null);
  store.applyShot(iron(90));
  const team = JSON.stringify(store.state.scrambleCandidates);
  assert.deepEqual(store.courseRound(), { gameMode: 'solo', courseId: 'shotlab_links' });
  assert.equal(store.roundInProgress('solo'), true);

  store.setGameMode('solo');
  assert.equal(JSON.stringify([store.state.ballPos, store.state.strokeNum, store.state.shotLog]), solo);
  assert.ok(store.undoShot(), 'its undo history comes back with it');
  store.redoShot();
  store.setGameMode('scramble');
  assert.equal(JSON.stringify(store.state.scrambleCandidates), team);

  store.resetRound();
  assert.equal(store.roundInProgress('scramble'), false, 'a new round is a choice');
  assert.equal(store.roundInProgress('solo'), true);
});

test('undo keeps a gimme distance chosen since', () => {
  const store = scrambleStore();
  store.applyShot(iron(100));
  const next = store.setGimmeFt(9);
  store.undoShot();
  assert.equal(store.state.gimmeFt, next);
});

test('controller: a Closest-to-Pin hole left waiting moves on after undo and restore, or after leaving the tab', () => {
  const prevRaf = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = () => 1;
  try {
    withController(({ ctrl, store, log, dom }) => {
      dom.get('gl-mode-select').onchange({ target: { value: 'ctp' } });
      dom.get('mg-btn-sim').onclick();
      const first = store.state.holeIdx;
      log.flights[0].done();
      ctrl.undoShot();
      ctrl.redoShot();
      assert.notEqual(store.state.holeIdx, first);
      assert.equal(store.state.ctpPendingNextHole, null);

      dom.get('mg-btn-sim').onclick();
      const second = store.state.holeIdx;
      log.flights[1].done();
      ctrl.onLeaveMode();
      ctrl.render({ settings: {} });
      assert.notEqual(store.state.holeIdx, second);
    });
  } finally {
    if (prevRaf === undefined) delete globalThis.requestAnimationFrame;
    else globalThis.requestAnimationFrame = prevRaf;
  }
});

test('controller: a Restore with nothing left to restore leaves the ball in the air alone', () => {
  withController(({ ctrl, store, log, hit }) => {
    hit(iron(120));
    log.flights[0].done();
    ctrl.undoShot();
    hit(iron(80));
    assert.equal(ctrl.redoShot(), null);
    assert.equal(ctrl.isFlightAnimating(), true, 'still in the air');
    log.flights[1].done();
    assert.equal(log.card.shot.flight, store.state.lastShot.flight);
  });
  assert.match(fs.readFileSync(path.join(ROOT, 'renderer', 'app.js'), 'utf8'), /lastPresentedShotId = snap\.currentShot\.id;\s*dismissUndoToast\(\);/);
});

test('controller: Enter starts the next hole on the desktop too', () => {
  withController(({ store, press, dom }) => {
    store.state.lie = 'holed';
    const idx = store.state.holeIdx;
    press('Enter');
    assert.notEqual(store.state.holeIdx, idx);
  });
});

test('controller: several balls after the hole is over are all remembered as unscored', () => {
  withController(({ ctrl, store, hit }) => {
    store.setGameMode('solo');
    store.state.lie = 'holed';
    hit({ ...iron(50), id: 'x' });
    hit({ ...iron(50), id: 'y' });
    assert.deepEqual([ctrl.isUnscoredShot('x'), ctrl.isUnscoredShot('y'), ctrl.isUnscoredShot('z')], [true, true, false]);
  });
});

test('3D: a flyover asked for during the hold settles it first', (t) => {
  landed3d(t, ({ renderer, settled }) => {
    renderer.startFlyover(() => {});
    assert.equal(renderer.isDwelling(), false);
    assert.equal(settled(), 1);
  });
});
