const test = require('node:test');
const assert = require('node:assert');
const Q = require('../renderer/kids3d/quality');

const run = (frames, used, step = 1 / 60, state = { level: 0, late: 0 }) => {
  for (let i = 0; i < frames; i += 1) state = Q.judge(state, used, step);
  return state;
};

test('frames on time never step the view down', () => {
  assert.deepStrictEqual(run(5000, 1 / 60), { level: 0, late: 0 });
});

test('a busy GPU steps down one level at a time and stops at the lowest', () => {
  assert.strictEqual(run(Q.PATIENCE + 1, 0.033).level, 1);
  assert.strictEqual(run((Q.PATIENCE + 1) * 2, 0.033).level, 2);
  assert.strictEqual(run(5000, 0.05, 1 / 30).level, Q.LEVELS.length - 1);
});

test('an occasional hitch is forgiven', () => {
  let state = { level: 0, late: 0 };
  for (let i = 0; i < 3000; i += 1) state = Q.judge(state, i % 10 ? 1 / 60 : 0.04, 1 / 60);
  assert.strictEqual(state.level, 0);
});

test('every level asks for less than the one before', () => {
  for (let i = 1; i < Q.LEVELS.length; i += 1) {
    for (const key of ['scale', 'msaa', 'fps', 'particles']) assert.ok(Q.LEVELS[i][key] <= Q.LEVELS[i - 1][key], key);
  }
});
