const test = require('node:test');
const assert = require('node:assert');
const K = require('../renderer/kids3d/keepout');

// A face 2 units wide, 20 units straight ahead of the camera (camera space: -z is forward).
const face = () => [K.project({ x: 0, y: 0, z: -20 }, 2)];
const onScreen = (p) => Math.hypot(p.x / -p.z, p.y / -p.z);

test('a face behind the camera or with no size is ignored', () => {
  assert.strictEqual(K.project({ x: 0, y: 0, z: 5 }, 2), null);
  assert.strictEqual(K.project({ x: 0, y: 0, z: -20 }, 0), null);
});

test('a particle in front of a face is moved out to the edge of the face', () => {
  for (const p of [{ x: 0.3, y: 0.2, z: -15 }, { x: 0, y: 0, z: -18 }]) {
    const z = p.z;
    assert.strictEqual(K.pushOut(p, face(), 0.01), true);
    assert.strictEqual(p.z, z, 'depth is kept');
    assert.ok(onScreen(p) >= face()[0].r + 0.01 - 1e-9);
  }
});

test('particles beside the face, or well behind it, stay where they are', () => {
  const beside = { x: 5, y: 0, z: -15 };
  const behind = { x: 0, y: 0, z: -30 };
  assert.strictEqual(K.pushOut(beside, face()), false);
  assert.strictEqual(K.pushOut(behind, face()), false);
  assert.deepStrictEqual(beside, { x: 5, y: 0, z: -15 });
});

test('a ring centred near a face counts as covering it, a distant one does not', () => {
  assert.strictEqual(K.covers({ x: 0, y: -2.5, z: -21 }, face(), 1.6), true);
  assert.strictEqual(K.covers({ x: 0, y: -8, z: -20 }, face(), 1.6), false);
  assert.strictEqual(K.covers({ x: 0, y: 0, z: -40 }, face(), 1.6), false);
});
