// No Kids Zone shot, kid or adult, may reach the swing database, calibration, GSPro or the OBS overlays.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');

const ks = require('../engine/kids_state');
const engine = require('../engine');
const { SwingDatabase } = require('../engine/swingDb');
const KZ = require('../renderer/kids');

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'shotlab-kids-iso-'));
const opened = [];

// main.js without Electron: its data and sessions folders point at a temp dir.
function loadMain(dir = tmp()) {
  const file = path.join(__dirname, '..', 'main.js');
  const handlers = {};
  const sent = [];
  const electron = {
    app: { requestSingleInstanceLock: () => true, on: () => {}, quit: () => {}, getPath: () => dir, getVersion: () => '0', commandLine: { appendSwitch: () => {} }, setAppUserModelId: () => {}, whenReady: () => new Promise(() => {}) },
    ipcMain: { handle: (name, fn) => { handlers[name] = fn; }, on: () => {} },
    BrowserWindow: class { static getAllWindows() { return []; } },
    dialog: {}, shell: {}, clipboard: {}, screen: {},
  };
  const src = fs.readFileSync(file, 'utf8')
    .replace("const DATA_DIR = PACKAGED ? path.join(app.getPath('userData'), 'data') : path.join(__dirname, 'data');", `const DATA_DIR = ${JSON.stringify(dir)};`)
    .replace(/^const SESSIONS_DIR = .*$/m, `const SESSIONS_DIR = ${JSON.stringify(path.join(dir, 'sessions'))};`);
  assert.ok(src.includes(JSON.stringify(dir)), 'data folder redirected');
  const load = Module._load;
  Module._load = function stub(request, ...rest) { return request === 'electron' ? electron : load.call(this, request, ...rest); };
  const m = new Module(file);
  m.filename = file;
  m.paths = Module._nodeModulePaths(path.dirname(file));
  try {
    m._compile(`${src}\nmodule.exports = { setupIpc, routeIncomingShot, ingestRawShot, importFsxCsvFile, stopCsvWatcher, loadKidsState, runtime, getSnapshot, buildObsPayload, isQuarantinedKidsShot, setDb: (db) => { swingDb = db; shotVideo.initStore(db); }, setWindow: (w) => { mainWindow = w; } };`, file);
  } finally {
    Module._load = load;
  }
  const main = m.exports;
  main.setupIpc();
  main.setWindow({ isDestroyed: () => false, webContents: { send: (channel, doc) => sent.push({ channel, doc }) } });
  const db = new SwingDatabase(path.join(dir, 'swings.sqlite'));
  opened.push(db);
  main.setDb(db);
  return {
    ...main,
    dir,
    db,
    call: (name, arg) => handlers[name](null, arg),
    kidsShots: () => sent.filter((s) => s.channel === 'shotlab:kids-shot').map((s) => s.doc),
    saved: () => db.getSummary().totalShots,
  };
}

test.after(() => opened.forEach((db) => db.close()));

let n = 0;
const shot = (offsetMs = 0, speed = 60) => {
  n += 1;
  return { ts: new Date(Date.now() + offsetMs).toISOString(), shot_num: n, club: '7I', ball: { speed: speed + n / 1000, vla: 20, hla: 1, spin: 4000, spin_axis: 0 } };
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

test('time windows: on, off with a grace period, and back on', () => {
  let w = ks.openKidsWindow([], 1000);
  assert.deepStrictEqual(w, [{ from: 1000, to: null }]);
  assert.strictEqual(ks.openKidsWindow(w, 2000), w);
  w = ks.closeKidsWindow(w, 5000);
  assert.strictEqual(ks.closeKidsWindow(w, 9000), w);
  assert.strictEqual(ks.isInKidsWindow(w, 999), false);
  assert.strictEqual(ks.isInKidsWindow(w, 1000), true);
  assert.strictEqual(ks.isInKidsWindow(w, new Date(5000).toISOString()), true);
  assert.strictEqual(ks.isInKidsWindow(w, 5001), false);
  assert.strictEqual(ks.isInKidsWindow(w, 'not a date'), false);
  assert.strictEqual(ks.isInKidsWindow(w, undefined, 3000), true);
  assert.deepStrictEqual(ks.openKidsWindow(w, 4000), [{ from: 1000, to: null }], 'back within the grace period');
  assert.strictEqual(ks.openKidsWindow(w, 8000).length, 2);
  assert.deepStrictEqual(ks.sanitizeKidsState({ windows: [{ from: 5, to: 1 }, { from: 'x' }, null] }).windows, []);
});

test('a kid hit or a grown-up hit in Kids Zone reaches nothing', () => {
  const main = loadMain();
  main.call('shotlab:set-kids-mode', true);
  for (const speed of [12, 140]) assert.strictEqual(main.routeIncomingShot(shot(0, speed)).route, 'kids');
  assert.strictEqual(main.ingestRawShot(shot()), null, 'the practice pipeline itself refuses');
  assert.strictEqual(main.saved(), 0);
  assert.strictEqual(main.runtime.shots.length, 0);
  const obs = main.buildObsPayload(main.getSnapshot());
  assert.ok(!obs.shot);
  assert.strictEqual(obs.sessionTicker.count, 0);
  assert.ok(!JSON.stringify(obs).includes('Grown-up'), 'no player names in the overlay payload');
});

test('a ball hit just before leaving, arriving after, is still a kids shot; later ones are not', () => {
  const main = loadMain();
  main.call('shotlab:set-kids-mode', true);
  const inFlight = shot(0);
  main.call('shotlab:set-kids-mode', false);
  assert.strictEqual(main.routeIncomingShot(inFlight).route, 'kids');
  assert.strictEqual(main.routeIncomingShot(shot(1500)).route, 'kids');
  // a re-fetch of the bridge's list, with shots ShotLab never saw live
  assert.strictEqual(main.ingestRawShot(shot(1000)), null);
  assert.strictEqual(main.saved(), 0);
  assert.strictEqual(main.routeIncomingShot(shot(10000)).route, 'analysis');
  assert.strictEqual(main.saved(), 1);
});

test('leaving by switching the routing mode counts the same way', () => {
  const main = loadMain();
  main.call('shotlab:set-shot-routing-mode', 'kids');
  main.call('shotlab:set-shot-routing-mode', 'practice');
  assert.strictEqual(main.routeIncomingShot(shot(500)).route, 'kids');
  assert.strictEqual(main.saved(), 0);
});

test('club data re-sent after entering stays with the practice shot and is not a kid hit', () => {
  const main = loadMain();
  const first = shot(-800);
  main.routeIncomingShot(first);
  assert.strictEqual(main.saved(), 1);
  main.call('shotlab:set-kids-mode', true);
  const again = main.routeIncomingShot({ ...first, club_data: { speed: 90, path: 2, face_to_target: 1 } });
  assert.strictEqual(again.route, 'analysis');
  assert.strictEqual(main.kidsShots().length, 0);
  assert.strictEqual(main.saved(), 1);
  assert.strictEqual(main.runtime.shots.filter((s) => !s.isDemo).length, 1);
  assert.strictEqual(main.runtime.kidsState.quarantineIds.includes(first.ts), false);
});

test('club data re-sent after entering does not turn a course shot into a kid hit', () => {
  const main = loadMain();
  main.call('shotlab:set-shot-routing-mode', 'gamelab_arcade');
  const first = shot();
  assert.strictEqual(main.routeIncomingShot(first).route, 'gamelab');
  main.call('shotlab:set-kids-mode', true);
  const again = main.routeIncomingShot({ ...first, club_data: { speed: 90, path: 2, face_to_target: 1 } });
  assert.strictEqual(again.route, 'gamelab');
  assert.strictEqual(again.result, null);
  assert.strictEqual(main.kidsShots().length, 0);
  assert.strictEqual(main.saved(), 0);
});

test('the old default team name becomes the new one; a typed name stays', () => {
  const load = (teamName) => ks.migrateKidsState({ teamName, kids: [{ id: 'k1', kind: 'kid' }] }).teamName;
  assert.strictEqual(load('Team Rocket Dinos'), 'Team Moon Dinos');
  assert.strictEqual(load('Team Rocket Dinos 2'), 'Team Rocket Dinos 2');
  assert.strictEqual(ks.defaultKidsState().teamName, 'Team Moon Dinos');
});

test('a kids shot sent twice counts once, including after leaving', () => {
  const main = loadMain();
  main.call('shotlab:set-kids-mode', true);
  const s = shot();
  assert.ok(main.routeIncomingShot(s).result);
  assert.strictEqual(main.routeIncomingShot({ ...s, club_data: { speed: 40 } }).result, null);
  main.call('shotlab:set-kids-mode', false);
  assert.strictEqual(main.routeIncomingShot(s).result, null);
  assert.strictEqual(main.kidsShots().length, 1);
  assert.strictEqual(main.saved(), 0);
});

test('a partial first send that cannot be scored does not block the full one', () => {
  const main = loadMain();
  main.call('shotlab:set-kids-mode', true);
  const s = shot();
  const partial = main.routeIncomingShot({ ts: s.ts });
  const full = main.routeIncomingShot(s);
  assert.strictEqual([partial.result, full.result].filter(Boolean).length, 1);
});

test('the page gets no bookkeeping and cannot rewrite it', () => {
  const main = loadMain();
  main.call('shotlab:set-kids-mode', true);
  const s = shot();
  main.routeIncomingShot(s);
  for (const doc of [main.getSnapshot().kidsState, main.call('shotlab:get-kids-state'), main.call('shotlab:update-kids-state', { stars: 3, quarantineIds: [], windows: [], csvPrints: [] })]) {
    assert.deepStrictEqual(['quarantineIds', 'windows', 'csvPrints'].filter((k) => k in doc), []);
  }
  assert.ok(main.runtime.kidsState.quarantineIds.includes(s.ts));
  assert.strictEqual(main.runtime.kidsState.windows.length, 1);
});

test('quitting with Kids Zone on leaves a closed window behind', () => {
  const dir = tmp();
  loadMain(dir).call('shotlab:set-kids-mode', true);
  const next = loadMain(dir);
  next.loadKidsState();
  const [w] = next.runtime.kidsState.windows;
  assert.ok(Number.isFinite(w.to) && w.to >= w.from);
  assert.strictEqual(next.routeIncomingShot(shot(20000)).route, 'analysis');
});

test('watched CSV: kids rows never become practice shots, and a rewrite is not counted twice', async () => {
  const main = loadMain();
  const csv = path.join(main.dir, 'LastShot.csv');
  const write = (speed) => fs.writeFileSync(csv, `Club,Ball Speed,Launch Angle,Side Angle,Total Spin,Carry\n7I,${speed},20,1,5000,120\n`);
  write(100.1);
  main.importFsxCsvFile(csv, true);
  assert.strictEqual(main.saved(), 1);
  try {
    await wait(300);
    write(100.1);
    await wait(900);
    assert.strictEqual(main.saved(), 1, 'same row written again');
    main.call('shotlab:set-kids-mode', true);
    write(31.5);
    await wait(900);
    write(31.5);
    await wait(900);
    assert.strictEqual(main.kidsShots().length, 1);
    main.call('shotlab:set-kids-mode', false);
    main.runtime.kidsState.windows = []; // long after: only the row itself can tell
    write(31.5);
    await wait(900);
    main.stopCsvWatcher();
    main.importFsxCsvFile(csv, false);
    assert.strictEqual(main.saved(), 1);
  } finally {
    main.stopCsvWatcher();
  }
});

test('state from the first Kids Zone gains a grown-up; newer states are left alone', () => {
  const v1 = { teamName: 'A Team', kids: [{ id: 'k1', name: 'One', age: 5 }, { id: 'k2', name: 'Two', age: 4 }], stars: 7, voiceOn: false, quarantineIds: ['t'] };
  const up = ks.sanitizeKidsState(ks.migrateKidsState(v1));
  assert.deepStrictEqual(up.kids.map((k) => [k.name, k.kind]), [['One', 'kid'], ['Two', 'kid'], ['Grown-up', 'adult']]);
  assert.deepStrictEqual([up.stars, up.voiceOn, up.teamName, up.quarantineIds], [7, false, 'A Team', ['t']]);
  assert.deepStrictEqual([up.windows, up.csvPrints, up.badges, up.playerBests], [[], [], {}, {}]);
  const v2 = { kids: [{ id: 'k1', name: 'One', kind: 'kid' }] };
  assert.strictEqual(ks.migrateKidsState(v2), v2);
  const full = { kids: [1, 2, 3, 4].map((i) => ({ id: `k${i}` })) };
  assert.strictEqual(ks.migrateKidsState(full), full);
  for (const junk of [null, 5, [], { kids: 'x' }, { kids: [null] }]) assert.doesNotThrow(() => ks.sanitizeKidsState(ks.migrateKidsState(junk)));
});

test('player and team names are escaped in every game picture', () => {
  const evil = '<img src=x onerror=alert(1)>"\'';
  const players = [{ id: 'k1', name: evil, kind: 'kid', age: 4 }, { id: 'a1', name: evil, kind: 'adult' }];
  for (const game of KZ.KIDS_GAMES) {
    const arcade = KZ.createKidsArcadeState();
    const kidShot = engine.analyzeKidsShot(shot(0, 25));
    KZ.applyKidsShotToGame(arcade, game.id, kidShot, players[0], { players });
    const svg = KZ.renderKidsGameSvg(game.id, arcade, kidShot, { player: players[0], players, score: null, playerStats: null });
    assert.ok(svg.length > 0 && !svg.includes('<img'), game.id);
  }
});
