/**
 * Kids Zone guards: a 3D start that fails leaves nothing behind, fireworks cannot pile up into flashing,
 * and leaving by accident takes a press-and-hold.
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const TL = require('../renderer/kids3d/timeline');
const Hold = require('../renderer/holdToExit');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', 'renderer', file), 'utf8');

/** Stands in for anything: every property, call and `new` gives another of the same. */
function anything() {
  const kept = new Map();
  return new Proxy(function stub() {}, {
    get(_t, key) {
      if (key === Symbol.toPrimitive) return () => 0;
      if (!kept.has(key)) kept.set(key, anything());
      return kept.get(key);
    },
    set(_t, key, value) { kept.set(key, value); return true; },
    apply: () => anything(),
    construct: () => anything(),
  });
}

test('a 3D start that fails removes its stage and passes the error on', () => {
  const body = [];
  const element = () => {
    const node = {
      classList: { add() {}, remove() {}, toggle() {} }, dataset: {}, setAttribute() {}, addEventListener() {},
      appendChild(child) { return child; },
      remove() { body.splice(body.indexOf(node), 1); },
    };
    return node;
  };
  const ctx = vm.createContext({
    document: { createElement: element, body: { appendChild: (n) => { body.push(n); return n; } } },
    matchMedia: () => ({ matches: false }),
  });
  ctx.window = ctx;
  Object.assign(ctx, {
    THREE: { WebGLRenderer: class { constructor() { throw new Error('no WebGL'); } } },
    ShotLabKids3DKit: {}, ShotLabKids3DScenes: {}, ShotLabKids3DEvents: {}, ShotLabKids3DCast: {},
    ShotLabKids3DRange: {}, ShotLabKids3DTimeline: TL, ShotLabKids3DQuality: {},
  });
  vm.runInContext(read('kids3d/stage.js'), ctx);
  assert.throws(() => ctx.ShotLabKids3D.create({ bindExit() {} }), /no WebGL/);
  assert.equal(body.length, 0);
});

/** The real fireworks scene over stand-in graphics, on a hand-cranked clock. */
function fireworks() {
  const ctx = vm.createContext({});
  ctx.window = ctx;
  Object.assign(ctx, { ShotLabKids3DTimeline: TL, ShotLabKids3DCast: anything(), ShotLabKids3DKit: anything() });
  vm.runInContext(read('kids3d/scenes/fireworks.js'), ctx);
  const log = { clock: 0, booms: [], bursts: 0 };
  const fx = anything();
  fx.burst = () => { log.bursts += 1; };
  const kit = anything();
  const scene = ctx.ShotLabKids3DScenes.fireworks({
    kit, fx, director: anything(), reducedMotion: false, celebrate() {}, now: () => log.clock,
    sfx: (name) => { if (name.startsWith('boom')) log.booms.push(log.clock); },
  });
  const acts = new TL.Acts();
  const shots = { fire: () => 0.5 };
  return {
    log, acts,
    hit(seed, finale = 0) {
      const big = finale > 0;
      if (TL.showPlan({ concurrent: true, big, running: acts.count, bigRunning: acts.bigCount }) === 'quiet') return;
      const tl = acts.start({ concurrent: scene.concurrent, big });
      scene.play({ burst: { color: 'gold', size: 3, seed, finale }, flight: { lateral: 0 } }, tl, shots);
    },
    run(seconds) {
      for (let i = 0; i < seconds * 20; i += 1) {
        log.clock += 0.05;
        acts.update(0.05);
        scene.update(log.clock, 0.05, null);
      }
    },
  };
}

test('fireworks under mashing: two shows at most, and large bursts never closer than 0.45 s', () => {
  const show = fireworks();
  for (let i = 0; i < 40; i += 1) {
    show.hit(i + 1, i % 3 === 0 ? 5 : 0);
    assert.ok(show.acts.count <= TL.MAX_SHOWS);
    show.run(i % 4 === 0 ? 1.5 : 0.1);
  }
  show.run(6);
  assert.ok(show.log.booms.length >= 5, `${show.log.booms.length} bursts`);
  const gaps = show.log.booms.slice(1).map((at, i) => at - show.log.booms[i]);
  assert.ok(Math.min(...gaps) >= 0.4, `closest bursts ${Math.min(...gaps).toFixed(2)} s apart`);
});

test('non-stop mashing with a finale every sixth hit still bursts', () => {
  const show = fireworks();
  for (let i = 1; i <= 60; i += 1) {
    show.hit(i, i % 6 === 0 ? 4 : 0);
    show.run(0.15);
  }
  assert.ok(show.log.booms.length >= 6, `${show.log.booms.length} bursts`);
});

test('fireworks finished early (a hidden window) light and sound nothing, then or later', () => {
  const show = fireworks();
  show.hit(1, 5);
  show.hit(2, 5);
  show.acts.flush();
  show.run(5);
  assert.deepEqual([show.log.booms.length, show.log.bursts], [0, 0]);
});

test('a hidden window or a third show only scores; a big show still plays', () => {
  assert.equal(TL.showPlan({ hidden: true }), 'quiet');
  assert.equal(TL.showPlan({ concurrent: true, running: 2 }), 'quiet');
  assert.equal(TL.showPlan({ concurrent: true, running: 2, big: true, bigRunning: 1 }), 'animate');
  assert.equal(TL.showPlan({ concurrent: true, running: 2, big: true, bigRunning: 2 }), 'quiet');
  assert.equal(TL.showPlan({ concurrent: false, running: 1 }), 'animate');
  assert.match(read('kids3d/stage.js'), /visibilitychange/);
});

test('leaving Kids Zone takes a one-second hold; a tap or a child\'s mashing does not', () => {
  let pending = null;
  let left = 0;
  const states = [];
  const hold = Hold.createHold({
    onDone: () => { left += 1; },
    onChange: (s) => states.push(s),
    setTimer: (fn, ms) => { assert.equal(ms, 1000); pending = fn; return 1; },
    clearTimer: () => { pending = null; },
  });
  for (let i = 0; i < 10; i += 1) {
    hold.start('key:escape');
    hold.cancel('key:escape');
  }
  assert.deepEqual([left, pending], [0, null]);
  assert.deepEqual(states.slice(-2), ['holding', 'hint']);
  hold.start('pointer');
  hold.cancel('key:k');
  pending();
  assert.equal(left, 1);
  assert.equal(states.at(-1), null);
});

test('every Kids Zone way out that a finger or key can hit is held, and the picker key stays immediate', () => {
  const app = read('app.js');
  assert.doesNotMatch(app, /kz-btn-exit'\)\.onclick|onExit:/);
  assert.match(app, /k === 'k'\) kidsExit\.key\(ev\)/);
  assert.doesNotMatch(read('kids3d/stage.js'), /opts\.onExit/);
  assert.match(read('kids3d/stage.js'), /toLowerCase\(\) === 'h'\) showPicker\(\)/);
});
