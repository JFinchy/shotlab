const test = require('node:test');
const assert = require('node:assert');
const { chain } = require('../renderer/kids3d/pins');

const PIN_X = [0, -0.5, 0.5, -1, 0, 1, -1.5, -0.5, 0.5, 1.5];
const PIN_ROW = [0, 1, 1, 2, 2, 2, 3, 3, 3, 3];
const rack = PIN_X.map((x, i) => ({ x: x * 2.35, z: -22 - PIN_ROW[i] * 2.05 }));
const all = rack.map((_, i) => i);

test('only the pins the rules knocked fall, each exactly once', () => {
  for (const knocked of [all, [0], [6], [1, 3, 6], [3, 5], [0, 9]]) {
    const out = chain(rack, knocked, 0);
    assert.deepStrictEqual(out.map((k) => k.i).sort((a, b) => a - b), knocked.slice().sort((a, b) => a - b));
  }
  assert.deepStrictEqual(chain(rack, [], 0), []);
});

test('the ball hits the front pin first and every other pin falls after the one that hit it', () => {
  const out = chain(rack, all, 0);
  assert.strictEqual(out[0].i, 0);
  assert.strictEqual(out[0].from, -1);
  const at = new Map(out.map((k) => [k.i, k.at]));
  for (const k of out) {
    if (k.from >= 0) assert.ok(k.at > at.get(k.from), `pin ${k.i} falls after pin ${k.from}`);
    assert.ok(Math.abs(Math.hypot(k.dirX, k.dirZ) - 1) < 1e-9);
  }
  assert.ok(out.some((k) => k.from >= 0), 'some pins are taken by other pins');
  assert.ok(out[out.length - 1].at < 1.2, 'the whole crash is quick');
});

test('a knock-on goes sideways away from where it came from', () => {
  const byPin = new Map(chain(rack, all, 0).map((k) => [k.i, k]));
  assert.ok(byPin.get(6).dirX < 0);
  assert.ok(byPin.get(9).dirX > 0);
});

test('a ball off to one side still starts the crash, and pins across a gap are linked', () => {
  assert.strictEqual(chain(rack, [6], 9)[0].from, -1);
  const far = chain(rack, [6, 9], -3.5);
  assert.strictEqual(far[1].i, 9);
  assert.strictEqual(far[1].from, 6);
});

test('the same shot always crashes the same way', () => {
  assert.deepStrictEqual(chain(rack, all, 0.8), chain(rack, all, 0.8));
});
