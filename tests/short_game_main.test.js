/**
 * Short shots through main.js (IPC handlers, session numbers, OBS dispersion) and the history views.
 * main.js is loaded with Electron stubbed and its data folder pointed at a temp directory.
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');

const engine = require('../engine');
const { SwingDatabase } = require('../engine/swingDb');
const { baselineStats } = require('../engine/shortGrade');

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'shotlab-main-'));

function loadMain() {
  const file = path.join(__dirname, '..', 'main.js');
  const handlers = {};
  const dir = tmp();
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
    m._compile(`${src}\nmodule.exports = { setupIpc, reanalyzeAllShots, applyClubSequence, handleGameLabArcadeShot, refreshRollHistory, refreshShotTypes, runtime, getSnapshot, buildObsPayload, ingestRawShot, setDb: (db) => { swingDb = db; shotVideo.initStore(db); } };`, file);
  } finally {
    Module._load = load;
  }
  m.exports.setupIpc();
  return { ...m.exports, dir, call: (name, arg) => handlers[name](null, arg) };
}

let n = 0;
const raw = (ball, club) => {
  n += 1;
  return {
    ts: new Date(Date.now() - 60000 + n * 100).toISOString(),
    shot_num: n,
    club,
    ball: { speed: 45, vla: 30, hla: 0, spin: 4000, spin_axis: 0, carry: 30, total: 33, ...ball },
  };
};
const fullRaw = (ball = {}) => raw({ speed: 118, vla: 17, spin: 6500, carry: 158, total: 164, ...ball }, '7I');
const rowOf = (db, id) => db.db.prepare('SELECT * FROM shots WHERE id = ?').get(id);

test('a choice survives club confirmation, deletion and restore; Full then confirm trains', async () => {
  const main = loadMain();
  const db = new SwingDatabase(path.join(main.dir, 'swings.sqlite'));
  main.setDb(db);
  main.runtime.settings.activeLofts = { LW: 60 };
  const current = () => main.runtime.shots[0];
  main.ingestRawShot(raw({ speed: 70, carry: 62, total: 66 }, 'LW'));
  const { id } = current();
  assert.equal(current().loft, 60);
  await main.call('shotlab:set-shot-type', { shotId: id, type: 'pitch' });
  await main.call('shotlab:confirm-club', { shotId: id, actualClub: 'LW' });
  assert.deepEqual([current().shotType, current().shotTypeSource, current().loft], ['pitch', 'user', 60]);
  assert.equal(current().calibrationRecorded, false, 'nothing trained, so it can still be confirmed');
  assert.equal(main.runtime.calibration.clubs.LW, undefined);

  main.runtime.settings.activeLofts = {};
  await main.call('shotlab:delete-shot', id);
  main.runtime.shots = [];
  await main.call('shotlab:restore-shots', {});
  assert.deepEqual([current().shotType, current().shotTypeSource, current().loft], ['pitch', 'user', 60]);

  await main.call('shotlab:set-shot-type', { shotId: id, type: 'full' });
  await main.call('shotlab:confirm-club', { shotId: id, actualClub: 'LW' });
  assert.equal(current().calibrationRecorded, true);
  assert.equal(main.runtime.calibration.clubs.LW.n, 1);
  assert.equal(main.runtime.calibration.history.length, 1, 'one confirmation, not two');
  await main.call('shotlab:confirm-club', { shotId: id, actualClub: 'LW' });
  assert.equal(main.runtime.calibration.clubs.LW.n, 1);
  db.close?.();
});

test('set-shot-type only accepts the offered types', async () => {
  const main = loadMain();
  main.ingestRawShot(raw({}, 'LW'));
  const { id, shotType } = main.runtime.shots[0];
  for (const type of ['putt', 'bogus', undefined]) {
    const res = await main.call('shotlab:set-shot-type', { shotId: id, type });
    assert.deepEqual(res, { ok: false, reason: 'invalid_type' }, String(type));
  }
  assert.equal(main.runtime.shots[0].shotType, shotType);
});

test('a stored shot retyped to putt leaves history like a live putt', async () => {
  const main = loadMain();
  const db = new SwingDatabase(path.join(main.dir, 'swings.sqlite'));
  main.setDb(db);
  main.ingestRawShot(raw({ speed: 9, vla: 1, spin: 0, carry: 0, total: 12 }, 'LW'));
  const { id } = main.runtime.shots[0];
  assert.equal(rowOf(db, id), undefined, 'live putts are not stored');
  await main.call('shotlab:set-shot-type', { shotId: id, type: 'chip' });
  assert.equal(rowOf(db, id).shot_type, 'chip');
  await main.call('shotlab:set-shot-type', { shotId: id, type: 'auto' });
  assert.equal(rowOf(db, id).shot_type, 'putt');
  assert.equal(db.getClubShots({ days: 36500 }).length, 0);
  assert.equal(db.getSummary().totalShots, 0);
  assert.equal(db.getPracticeHeatmap({}).reduce((s, d) => s + d.count, 0), 0);
  db.close?.();
});

test('session numbers, fault streak and OBS dispersion ignore short shots', () => {
  const main = loadMain();
  main.ingestRawShot(fullRaw());
  main.ingestRawShot(fullRaw({ hla: 2 }));
  const fulls = main.runtime.shots.slice();
  main.ingestRawShot(raw({ speed: 30, carry: 12, total: 14 }, '7I'));
  const chip = main.runtime.shots[0];
  assert.equal(chip.isShort, true);
  main.runtime.selectedShotId = fulls[0].id;

  const stats = main.getSnapshot().sessionStats;
  assert.equal(stats.shortGame, 1);
  assert.equal(stats.avgCarry, 158);
  assert.equal(main.buildObsPayload(main.getSnapshot()).dispersion.n, 2);

  for (const s of fulls) s.delivery = { ...s.delivery, id: 'flipping_floater', basis: 'club' };
  assert.equal(main.getSnapshot().faultAlert?.streak, 2, 'a chip in between does not break the streak');
});

test('fatigue, heatmap and best shot are full-swing numbers', () => {
  const db = new SwingDatabase(':memory:');
  const full = engine.analyzeShot(fullRaw(), { clubOverride: '7I' });
  const chip = engine.analyzeShot(raw({ speed: 30, carry: 12 }, '7I'), { clubOverride: '7I' });
  assert.equal(chip.shotType, 'chip');
  db.upsertShot({ ...full, scorecard: { ...full.scorecard, score: 40 } });
  db.upsertShot({ ...chip, scorecard: { ...chip.scorecard, score: 100 } });
  const warmup = db.getFatigueCurve({ days: 36500 })[0];
  assert.equal(warmup.count ?? warmup.n, 1);
  const day = db.getPracticeHeatmap({}).find((d) => d.count > 0);
  assert.deepEqual([day.count, day.avgScore], [2, 40]);
  assert.equal(db.getBestShotForClub('7I').id, full.id);
  db.close?.();
});

test('the usual range uses the last 40 shots only', () => {
  const rows = [...Array(40).fill({ back_spin: 5000 }), ...Array(20).fill({ back_spin: 100 })]; // newest first
  assert.deepEqual(baselineStats(rows).backSpin, { n: 40, lo: 5000, hi: 5000 });
});

test('the type pass waits for the totals pass', async () => {
  const db = new SwingDatabase(path.join(tmp(), 'swings.sqlite'));
  for (let i = 0; i < 4; i += 1) db.upsertShot(engine.analyzeShot(fullRaw(), { clubOverride: '7I' }));
  const order = [];
  const totals = db.retotalShots({ key: 'a', chunkSize: 1, compute: () => { order.push('totals'); return { status: 'reported' }; } });
  const types = db.retypeShots({ key: 'b', chunkSize: 1, compute: () => { order.push('types'); return { status: 'user' }; } });
  await Promise.all([totals, types]);
  assert.deepEqual(order, [...Array(4).fill('totals'), ...Array(4).fill('types')]);
  db.close?.();
});

test('confirming one shot again and again leaves one history entry and trains at most once', async () => {
  const main = loadMain();
  main.ingestRawShot(raw({ speed: 45, carry: 30 }, 'LW'));
  const { id } = main.runtime.shots[0];
  const history = () => main.runtime.calibration.history;
  const samples = () => Object.values(main.runtime.calibration.clubs).reduce((s, c) => s + c.n, 0);
  for (const actualClub of ['7I', '9I', 'PW', 'SW']) await main.call('shotlab:confirm-club', { shotId: id, actualClub });
  assert.deepEqual([history().length, history()[0].actual, samples()], [1, 'SW', 0]);

  main.ingestRawShot(fullRaw());
  const full = main.runtime.shots[0].id;
  await main.call('shotlab:confirm-club', { shotId: full, actualClub: '7I' });
  main.runtime.shots[0].calibrationRecorded = false; // as after a restart: only the history remembers
  await main.call('shotlab:confirm-club', { shotId: full, actualClub: '8I' });
  assert.deepEqual([history().length, samples()], [2, 1]);
});

// ------------------------------------------------------------------ stored choices and sequence labels
const SHORT_PITCH = () => raw({ speed: 70, carry: 62, total: 66 }, 'LW');
const choices = (s) => [s.shotType, s.shotTypeSource, s.loft];

async function userPitch(main) {
  main.runtime.settings.activeLofts = { LW: 60 };
  main.ingestRawShot(SHORT_PITCH());
  const { id } = main.runtime.shots[0];
  await main.call('shotlab:set-shot-type', { shotId: id, type: 'pitch' });
  main.runtime.settings.activeLofts = {};
  return id;
}

test('relabel and unconfirm keep the stored type and loft', async () => {
  const main = loadMain();
  const id = await userPitch(main);
  await main.call('shotlab:confirm-club', { shotId: id, actualClub: 'LW' });
  await main.call('shotlab:unconfirm-club', { shotId: id });
  assert.equal(main.runtime.shots[0].confirmedClub || null, null);
  assert.deepEqual(choices(main.runtime.shots[0]), ['pitch', 'user', 60]);
});

test('a full re-analysis keeps the stored type and loft', async () => {
  const main = loadMain();
  await userPitch(main);
  main.reanalyzeAllShots();
  assert.deepEqual(choices(main.runtime.shots[0]), ['pitch', 'user', 60]);
});

test('unconfirm removes the calibration sample of a shot whose packet had no timestamp', async () => {
  const main = loadMain();
  main.ingestRawShot(fullRaw());
  const { id } = main.runtime.shots[0];
  await main.call('shotlab:confirm-club', { shotId: id, actualClub: '7I' });
  assert.equal(main.runtime.calibration.history.length, 1);
  delete main.runtime.shots[0].raw.ts; // only shot.ts identifies it now
  await main.call('shotlab:unconfirm-club', { shotId: id });
  assert.equal(main.runtime.calibration.history.length, 0);
  assert.equal(main.runtime.calibration.clubs['7I'], undefined);
});

test('an inferred label never turns a full shot into a short one', (t) => {
  const main = loadMain();
  main.ingestRawShot({ ...raw({}, undefined), ball: { speed: 70, vla: 25, hla: 0, spin: 4000, spin_axis: 0, carry: 22 } });
  const before = main.runtime.shots[0];
  assert.equal(before.isShort, false);
  t.mock.method(engine, 'inferSessionClubs', () => new Map([[before.id,
    { id: before.id, source: 'inferred', club: '7I', confidence: 0.9, smoothedClub: '7I', inferredFrom: null }]]));
  main.applyClubSequence();
  assert.equal(main.runtime.shots[0].isShort, false);
  assert.equal(main.runtime.shots[0].inferredClub || null, null);
  assert.equal(main.runtime.shots[0].activeClub, before.activeClub);
});

test('club sequencing skips unconfirmed short shots', () => {
  const shot = engine.analyzeShot(SHORT_PITCH(), { shotType: 'pitch' });
  assert.equal(engine.inferSessionClubs([shot]).size, 0);
  assert.equal(engine.inferSessionClubs([{ ...shot, confirmedClub: 'LW' }]).size, 1);
});

test('Game Lab arcade shots follow short game mode', () => {
  const main = loadMain();
  const hit = () => main.handleGameLabArcadeShot(SHORT_PITCH());
  const off = hit();
  main.runtime.settings.shortGameMode = true;
  const on = hit();
  assert.equal(off.isShort, false);
  assert.equal(on.isShort, true);
});

test('session list averages full swings only', () => {
  const db = new SwingDatabase(':memory:');
  const session = db.startSession({ name: 'mix' });
  const save = (a) => db.upsertShot(a, { sessionId: session.id });
  save(engine.analyzeShot(fullRaw(), { clubOverride: '7I' }));
  save(engine.analyzeShot(SHORT_PITCH(), { clubOverride: 'LW', shotType: 'pitch' }));
  const [listed] = db.listSessions();
  assert.deepEqual([listed.shotCount, listed.shortGame, listed.avgCarry, listed.bestCarry], [2, 1, 158, 158]);
  db.close();
});

test('presentation dispersion leaves short shots out', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'presentationMode.js'), 'utf8');
  const fn = src.match(/function renderDispersionHtml\(snap\) \{[\s\S]*?\n {4}\}\n/)[0];
  let plotted = null;
  const render = require('node:vm').runInNewContext(`(${fn})`, {
    window: { ShotLabSVG: { renderDispersionPlot: (data) => { plotted = data; return ''; } } },
    getReviewData: () => null,
    bigApi: () => require('../renderer/presentation10ft'),
  });
  const of = (id, isShort) => ({ id, isShort, metrics: { effectiveCarry: 100 }, flight: { offlineYds: 1 } });
  render({ shots: [of('full', false), of('chip', true)] });
  assert.equal(plotted.points.map((p) => p.id).join(), 'full');
  assert.equal(plotted.n, 1);
});

test('a failed history backup warns in the app and leaves no partial file', async (t) => {
  const main = loadMain();
  const file = path.join(main.dir, 'swings.sqlite');
  const db = new SwingDatabase(file);
  db.upsertShot(engine.analyzeShot(fullRaw(), { clubOverride: '7I' }));
  main.setDb(db);
  const rename = fs.renameSync;
  t.mock.method(fs, 'renameSync', (from, to) => {
    if (String(to).endsWith('.bak')) throw new Error('disk full');
    return rename(from, to);
  });
  t.mock.method(console, 'warn', () => {});
  const totals = main.refreshRollHistory();
  const types = main.refreshShotTypes();
  assert.equal((await totals).status, 'failed');
  assert.equal((await types).status, 'failed');
  assert.match(main.getSnapshot().historyWarning, /history was not updated/i);
  assert.deepEqual(fs.readdirSync(main.dir).filter((f) => /\.(bak|tmp)$/.test(f)), []);
  db.close();

  const app = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'app.js'), 'utf8');
  const block = app.match(/if \(snap\.historyWarning[\s\S]*?\n {4}\}\n/)[0];
  const toasts = [];
  require('node:vm').runInNewContext(`let shownHistoryWarning = null; ${block} ${block}`, {
    snap: { historyWarning: 'not updated' }, showToast: (m) => toasts.push(m),
  });
  assert.deepEqual(toasts, ['not updated']);
});
