const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../renderer/kidsSounds');

const sceneDir = path.join(__dirname, '../renderer/kids3d');
const sources = ['stage.js', ...fs.readdirSync(path.join(sceneDir, 'scenes')).map((f) => `scenes/${f}`)]
  .map((f) => fs.readFileSync(path.join(sceneDir, f), 'utf8')).join('\n');

test('every sound the 3D games ask for exists', () => {
  // Names passed to sfx(), leaving out strings that are only compared against.
  const asked = [...sources.matchAll(/sfx\(([^)]*)\)/g)].flatMap((m) => [...m[1].replace(/===\s*'[a-z]+'/g, '').matchAll(/'([a-zA-Z]+)'/g)].map((x) => x[1]));
  assert.ok(asked.length > 10);
  for (const name of asked) assert.ok(S.recipe(name), `missing sound ${name}`);
});

test('every effect is short, quiet and free of bad numbers', () => {
  for (const name of S.names) {
    const layers = S.recipe(name);
    assert.ok(S.length(layers) > 0.05 && S.length(layers) <= 1.6, `${name} lasts ${S.length(layers)} s`);
    for (const l of layers) {
      assert.ok(l.g > 0 && l.g <= 0.3, `${name} gain ${l.g}`);
      assert.ok(l.at >= 0 && l.d > 0 && l.f >= 40 && l.f <= 6000, `${name} layer`);
      if (l.to) assert.ok(l.to >= 40);
    }
  }
  assert.strictEqual(S.recipe('nope'), null);
  assert.strictEqual(S.recipe('toString'), null);
});

test('the output curve never passes the ceiling and leaves quiet sound alone', () => {
  const c = S.ceilingCurve(2001);
  assert.ok(Math.max(...c) <= S.CEILING + 1e-6 && Math.min(...c) >= -S.CEILING - 1e-6);
  assert.ok(Math.abs(c[1100] - 0.1) < 1e-6);
  for (let i = 1; i < c.length; i += 1) assert.ok(c[i] >= c[i - 1]);
});

test('playing without audio hardware is a quiet no-op', () => {
  assert.strictEqual(S.play(null, 'ding'), false);
  assert.strictEqual(S.play({}, 'ding'), false);
  assert.strictEqual(require('../renderer/audio').playKidsSfx('ding'), false);
});
