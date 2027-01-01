/**
 * Where balls go around the Start screen (main.js): the highlighted tile changes nothing until a ball arrives,
 * CSV rows (which have no times) survive a Kids Zone session, and a reloaded page is back on practice.
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');

const S = require('../engine/startScreen');
const { SwingDatabase } = require('../engine/swingDb');

const ROOT = path.join(__dirname, '..');

function loadMain(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shotlab-route-'));
  const file = path.join(ROOT, 'main.js');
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
  m.paths = Module._nodeModulePaths(ROOT);
  try {
    m._compile(`${src}\nmodule.exports = { setupIpc, routeIncomingShot, importFsxCsvFile, stopCsvWatcher, resetRoutingForNewPage, runtime, setDb: (d) => { swingDb = d; shotVideo.initStore(d); }, setWindow: (w) => { mainWindow = w; } };`, file);
  } finally {
    Module._load = load;
  }
  const main = m.exports;
  main.setupIpc();
  main.setWindow({ isDestroyed: () => false, webContents: { send: (channel, data) => sent.push({ channel, data }) } });
  const db = new SwingDatabase(path.join(dir, 'swings.sqlite'));
  main.setDb(db);
  t.after(() => main.stopCsvWatcher());
  const call = (name, ...args) => handlers[name](null, ...args);
  return {
    ...main, dir, sent, call,
    saved: () => db.getSummary().totalShots,
    preview: (mode, extra = {}) => call('shotlab:set-start-route', { mode, ...extra }),
    close: (dismissed = true) => call('shotlab:set-start-route', null, dismissed),
  };
}

let n = 0;
const ball = (extra = {}) => {
  n += 1;
  return { ts: new Date().toISOString(), shot_num: n, club: '7I', ball: { speed: 110 + n / 100, vla: 18, hla: 1, spin: 6000, spin_axis: 0, carry: 150, total: 158 }, ...extra };
};

test('highlighting tiles leaves nothing behind: no routing, no Kids Zone window, no grace', (t) => {
  const m = loadMain(t);
  for (const mode of ['practice', 'kids', 'gamelab_arcade', 'kids', 'gamelab_solo']) m.preview(mode);
  assert.equal(m.runtime.shotRoutingMode, 'practice');
  assert.equal(m.runtime.kidsMode, false);
  m.close();
  assert.equal(m.routeIncomingShot(ball()).route, 'analysis');
  assert.equal(m.saved(), 1);
  assert.deepEqual(m.runtime.kidsState?.windows || [], []);
});

test('Start opened from Review with the scramble highlighted loses no later ball', (t) => {
  const m = loadMain(t);
  m.preview('gamelab_arcade');
  m.close();
  assert.equal(m.routeIncomingShot(ball()).route, 'analysis');
  assert.equal(m.saved(), 1);
});

test('a ball takes the highlighted tile, with its foam-ball and sound switches, before it is recorded', (t) => {
  const m = loadMain(t);
  const setup = { ...S.builtinSetup('practice'), quiet: true, impact: false };
  m.preview('practice', S.claimSwitches('practice', setup));
  assert.notEqual(m.runtime.settings.practiceMode, 'almost', 'not until a ball arrives');
  const { route, result } = m.routeIncomingShot(ball());
  assert.equal(route, 'analysis');
  assert.equal(result.practiceMode, 'almost');
  assert.equal(m.runtime.settings.impactSound, false);
  const state = m.sent.filter((e) => e.channel === 'shotlab:state');
  assert.equal(state.at(-1).data.settings.impactSound, false, 'the screen hears of it with the ball');
});

test('from Kids Zone to a highlighted Practice tile: the ball is practice, and Kids Zone ends before it', (t) => {
  const m = loadMain(t);
  m.call('shotlab:set-kids-mode', true);
  m.preview('practice');
  assert.equal(m.routeIncomingShot(ball({ session_id: 'kids_zone' })).route, 'analysis');
  assert.equal(m.saved(), 1);
  assert.equal(m.runtime.kidsMode, false);
});

test('a real exit from Kids Zone keeps its grace, even with another tile highlighted', (t) => {
  const m = loadMain(t);
  m.call('shotlab:set-kids-mode', true);
  m.call('shotlab:set-kids-mode', false);
  m.preview('practice');
  assert.equal(m.routeIncomingShot(ball()).route, 'kids');
});

test('dismissing Start after a ball it did not follow puts the routing back', (t) => {
  const m = loadMain(t);
  m.preview('gamelab_arcade', { settings: { practiceMode: 'almost' } });
  m.routeIncomingShot(ball({ ball: { speed: 3, vla: 2, carry: 1, total: 1 } }));
  m.close(true);
  assert.equal(m.runtime.shotRoutingMode, 'practice');
  assert.equal(m.runtime.settings.practiceMode, 'real');
});

const csv = (count) => ['Club,Ball Speed,Launch Angle,Azimuth,Total Spin,Carry,Total',
  ...Array.from({ length: count }, (_, i) => `7I,${(100 + i / 10).toFixed(1)},18,1,6000,150,158`)].join('\n');

test('a CSV import after a Kids Zone session keeps every practice row', async (t) => {
  const m = loadMain(t);
  m.call('shotlab:set-kids-mode', true);
  await new Promise((r) => setTimeout(r, 20));
  m.call('shotlab:set-kids-mode', false);
  const file = path.join(m.dir, 'export.csv');
  fs.writeFileSync(file, csv(12));
  m.importFsxCsvFile(file, false);
  assert.equal(m.saved(), 12);
});

test('a watched CSV row hit just after leaving Kids Zone is still a kids ball', async (t) => {
  const m = loadMain(t);
  const file = path.join(m.dir, 'watched.csv');
  fs.writeFileSync(file, csv(2));
  m.importFsxCsvFile(file, true);
  m.call('shotlab:set-kids-mode', true);
  m.call('shotlab:set-kids-mode', false);
  fs.writeFileSync(file, csv(3));
  for (let i = 0; i < 100 && !m.sent.some((e) => e.channel === 'shotlab:kids-shot'); i += 1) await new Promise((r) => setTimeout(r, 50));
  assert.ok(m.sent.some((e) => e.channel === 'shotlab:kids-shot'));
  assert.equal(m.saved(), 2);
});

test('a reloaded page is back on practice whatever was taking the balls', (t) => {
  const m = loadMain(t);
  m.call('shotlab:set-shot-routing-mode', 'gamelab_arcade');
  m.call('shotlab:set-kids-mode', true);
  m.preview('gamelab_arcade');
  m.resetRoutingForNewPage();
  assert.equal(m.runtime.shotRoutingMode, 'practice');
  assert.equal(m.runtime.kidsMode, false);
  assert.equal(m.runtime.startRoute, null);
  assert.match(fs.readFileSync(path.join(ROOT, 'main.js'), 'utf8'), /did-finish-load[^\n]*\n\s*resetRoutingForNewPage\(\)/);
});

test('a view picked in the presentation Setup drawer stays that activity\'s default', () => {
  let state = S.setToday(S.sanitizeStartState(null), 'practice', { views: ['hero_kpis'] }, '2030-05-01');
  state = S.keepViews(state, 'practice', { views: ['dispersion', 'hero_kpis'], layout: 'split', anchor: 'hero_kpis' }, '2030-05-01');
  for (const day of ['2030-05-01', '2030-05-02']) {
    assert.deepEqual(S.effectiveSetup(state, 'practice', day).views, ['dispersion', 'hero_kpis'], day);
    assert.equal(S.effectiveSetup(state, 'practice', day).layout, 'split', day);
  }
  assert.equal(S.keepViews(state, 'kids', { views: ['hero_kpis'] }, '2030-05-01'), state);
  assert.match(fs.readFileSync(path.join(ROOT, 'renderer', 'app.js'), 'utf8'), /ShotLabStartUi\?\.keepPresentation\(presentation\)/);
});
