/**
 * Impact sound and grade chime: two settings (split from the old `audioChimes`), and one play per shot even
 * when the source re-sends it with the club data. main.js is loaded with Electron stubbed; the sound function
 * is taken from renderer/app.js as it is.
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');

const ROOT = path.join(__dirname, '..');

function loadMain(savedState) {
  const file = path.join(ROOT, 'main.js');
  const handlers = {};
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shotlab-sounds-'));
  if (savedState) fs.writeFileSync(path.join(dir, 'state.json'), JSON.stringify(savedState));
  const electron = {
    app: { requestSingleInstanceLock: () => true, on: () => {}, quit: () => {}, getPath: () => dir, getVersion: () => '0', commandLine: { appendSwitch: () => {} }, setAppUserModelId: () => {}, whenReady: () => new Promise(() => {}) },
    ipcMain: { handle: (name, fn) => { handlers[name] = fn; }, on: () => {} },
    BrowserWindow: class { static getAllWindows() { return []; } },
    dialog: {}, shell: {}, clipboard: {}, screen: {},
  };
  const src = fs.readFileSync(file, 'utf8')
    .replace("const DATA_DIR = PACKAGED ? path.join(app.getPath('userData'), 'data') : path.join(__dirname, 'data');", `const DATA_DIR = ${JSON.stringify(dir)};`);
  assert.ok(src.includes(JSON.stringify(dir)), 'data folder redirected');
  const load = Module._load;
  Module._load = function stub(request, ...rest) { return request === 'electron' ? electron : load.call(this, request, ...rest); };
  const m = new Module(file);
  m.filename = file;
  m.paths = Module._nodeModulePaths(path.dirname(file));
  try {
    m._compile(`${src}\nmodule.exports = { setupIpc, loadPersistedState, ingestRawShot, runtime, getSnapshot, setWindow: (w) => { mainWindow = w; } };`, file);
  } finally {
    Module._load = load;
  }
  m.exports.setupIpc();
  m.exports.loadPersistedState();
  return { ...m.exports, call: (name, arg) => handlers[name](null, arg) };
}

/** renderer/app.js's maybePlayShotAudio, with a counting stand-in for the audio engine. */
function soundPlayer() {
  const src = fs.readFileSync(path.join(ROOT, 'renderer', 'app.js'), 'utf8');
  const fn = src.match(/\n {2}function maybePlayShotAudio\(snap\) \{[\s\S]*?\n {2}\}\n/);
  assert.ok(fn, 'maybePlayShotAudio found in app.js');
  const played = { impact: 0, chime: 0 };
  const window = { ShotLabAudio: { playClubImpact: () => { played.impact += 1; }, playGradeChime: () => { played.chime += 1; } } };
  const play = new Function('window', `let initialLoadComplete = false; let lastKnownNewestShotId = null; const activeLabMode = 'coupled';${fn[0]}return maybePlayShotAudio;`)(window);
  return { play, played };
}

test('a saved audioChimes choice carries to both sounds, and both are on by default', () => {
  const both = (main) => [main.runtime.settings.impactSound, main.runtime.settings.gradeChime];
  assert.deepEqual(both(loadMain()), [true, true], 'fresh install');
  assert.deepEqual(both(loadMain({ settings: {} })), [true, true], 'nothing saved');
  const off = loadMain({ settings: { audioChimes: false } });
  assert.deepEqual(both(off), [false, false]);
  assert.equal('audioChimes' in off.runtime.settings, false, 'the old key is not kept');
  assert.deepEqual(both(loadMain({ settings: { audioChimes: true } })), [true, true]);
  assert.deepEqual(both(loadMain({ settings: { audioChimes: false, impactSound: true, gradeChime: false } })), [true, false], 'new values win');
});

test('the two sounds are set independently', async () => {
  const main = loadMain();
  await main.call('shotlab:update-settings', { gradeChime: false });
  assert.deepEqual([main.runtime.settings.impactSound, main.runtime.settings.gradeChime], [true, false]);
  await main.call('shotlab:update-settings', { impactSound: false, gradeChime: true });
  assert.deepEqual([main.runtime.settings.impactSound, main.runtime.settings.gradeChime], [false, true]);
});

test('a shot plays each enabled sound once, not again when its club data is re-sent', async () => {
  for (const choice of [{ impactSound: true, gradeChime: true }, { impactSound: false, gradeChime: true }, { impactSound: true, gradeChime: false }]) {
    const main = loadMain();
    const { play, played } = soundPlayer();
    await main.call('shotlab:update-settings', choice);
    play({ ...main.getSnapshot(), eventType: 'state' }); // first load
    const events = [];
    main.setWindow({ isDestroyed: () => false, webContents: { send: (channel, snap) => { if (channel === 'shotlab:state') { events.push(snap.eventType); play(snap); } } } });

    const ball = { ts: new Date().toISOString(), club: '7I', ball: { speed: 118, vla: 17, hla: 0, spin: 6500, spin_axis: 0, carry: 158, total: 164 } };
    const first = main.ingestRawShot(ball);
    const again = main.ingestRawShot({ ...ball, club_data: { speed: 85, path: 1.5, aoa: -3 } });

    assert.equal(again.id, first.id, 'the re-send is the same shot');
    assert.deepEqual(events.filter((e) => e === 'shot').length, 2, 'both arrivals reach the window');
    assert.deepEqual(played, { impact: choice.impactSound ? 1 : 0, chime: choice.gradeChime ? 1 : 0 });
  }
});
