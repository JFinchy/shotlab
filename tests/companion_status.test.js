'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const cs = require('../engine/companionStatus');

const base = { companionDetected: true, bridgeConnected: false, downSinceMs: 1000, nowMs: 1000 + 21000, everConnected: true };

test('connected bridge is never flagged', () => {
  assert.equal(cs.computePillState({ ...base, bridgeConnected: true }).kind, 'connected');
});

test('companion + down over 20 s shows SimWatch not running', () => {
  const s = cs.computePillState(base);
  assert.equal(s.kind, 'simwatch-down');
  assert.equal(s.label, 'SimWatch not running');
  assert.equal(s.title, "Shots won't reach ShotLab until SimWatch is running.");
  assert.equal(s.clickable, true);
});

test('not yet 20 s keeps plain offline (boundary exclusive)', () => {
  assert.equal(cs.computePillState({ ...base, nowMs: 1000 + 20000 }).kind, 'offline');
  assert.equal(cs.computePillState({ ...base, nowMs: 1000 + 20001 }).kind, 'simwatch-down');
});

test('no companion keeps today behaviour however long it is down', () => {
  assert.equal(cs.computePillState({ ...base, companionDetected: false, nowMs: 1e9 }).kind, 'offline');
});

test('companion detected but never connected this session still flags', () => {
  assert.equal(cs.computePillState({ ...base, everConnected: false }).kind, 'simwatch-down');
});

test('missing downSince or junk input is offline', () => {
  assert.equal(cs.computePillState({ ...base, downSinceMs: null }).kind, 'offline');
  assert.equal(cs.computePillState().kind, 'offline');
});

test('buildStartCommand is fixed-arg schtasks on Windows only', () => {
  const c = cs.buildStartCommand({ platform: 'win32', env: {} });
  assert.equal(c.file, 'schtasks.exe');
  assert.deepEqual(c.args, ['/Run', '/TN', 'SimWatch']);
  assert.equal(c.options.timeout, 15000);
  assert.equal(c.options.shell, false);
  assert.equal(cs.buildStartCommand({ platform: 'darwin', env: {} }), null);
  assert.equal(cs.buildStartCommand({ platform: 'linux', env: {} }), null);
});

test('SIMWATCH_TASK_NAME override is honoured when safe, ignored when not', () => {
  assert.equal(cs.resolveTaskName({ SIMWATCH_TASK_NAME: 'My Sim Task' }), 'My Sim Task');
  for (const bad of ['', '  ', '/F', '-x', 'a&b', 'a"b', 'x'.repeat(80)]) {
    assert.equal(cs.resolveTaskName({ SIMWATCH_TASK_NAME: bad }), 'SimWatch');
  }
  assert.deepEqual(cs.buildStartCommand({ platform: 'win32', env: { SIMWATCH_TASK_NAME: 'Foo' } }).args, ['/Run', '/TN', 'Foo']);
});

test('start attempts are rate limited to once per 30 s', () => {
  assert.equal(cs.canAttemptStart({ nowMs: 5, lastStartMs: null }), true);
  assert.equal(cs.canAttemptStart({ nowMs: 10000, lastStartMs: 1000 }), false);
  assert.equal(cs.canAttemptStart({ nowMs: 31000, lastStartMs: 1000 }), true);
});

test('drop toast needs >60 s uptime and respects 10 min throttle', () => {
  assert.equal(cs.shouldToastDrop({ connectedAtMs: 0, nowMs: 60000, lastToastMs: null }), false);
  assert.equal(cs.shouldToastDrop({ connectedAtMs: 0, nowMs: 61000, lastToastMs: null }), true);
  assert.equal(cs.shouldToastDrop({ connectedAtMs: null, nowMs: 61000, lastToastMs: null }), false);
  assert.equal(cs.shouldToastDrop({ connectedAtMs: 0, nowMs: 700000, lastToastMs: 400000 }), false);
  assert.equal(cs.shouldToastDrop({ connectedAtMs: 0, nowMs: 1100000, lastToastMs: 400000 }), true);
});

test('stop marker path is the SimWatch per-user state file, Windows only', () => {
  const env = { LOCALAPPDATA: 'C:\\Users\\rig\\AppData\\Local' };
  const p = cs.stopMarkerPath({ platform: 'win32', env });
  assert.ok(p.startsWith(env.LOCALAPPDATA) && /SimWatch[\\/]stop_requested$/.test(p));
  assert.equal(cs.stopMarkerPath({ platform: 'darwin', env }), null);
  assert.equal(cs.stopMarkerPath({ platform: 'win32', env: {} }), null);
});

test('clearStopMarker deletes the marker, and swallows every error', () => {
  const env = { LOCALAPPDATA: 'C:\\L' };
  const removed = [];
  assert.equal(cs.clearStopMarker({ platform: 'win32', env, fsImpl: { unlinkSync: (p) => removed.push(p) } }), true);
  assert.equal(removed.length, 1);
  assert.equal(cs.clearStopMarker({ platform: 'win32', env, fsImpl: { unlinkSync: () => { throw new Error('ENOENT'); } } }), false);
  assert.equal(cs.clearStopMarker({ platform: 'linux', env, fsImpl: { unlinkSync: () => assert.fail('no') } }), false);
});
