/**
 * The tap rule: a shot carrying under 3 yd is not saved or counted, unless a wedge is in hand, the user chose a
 * type, or it was a full-speed swing. Stored taps are hidden once, reversibly. Kids Zone is never affected.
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
const { classifyShotType, isTap } = require('../engine/shotType');
const { CLUB_SPECS } = require('../engine/constants');
const { tapRowMatcher, rowClassifier } = require('../engine/shotTypeHistory');
const kidsGames = require('../renderer/kids');
const challenges = require('../renderer/challenges');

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
    .replace("const DATA_DIR = PACKAGED ? path.join(app.getPath('userData'), 'data') : path.join(__dirname, 'data');", `const DATA_DIR = ${JSON.stringify(dir)};`)
    .replace(/^const SESSIONS_DIR = .*$/m, `const SESSIONS_DIR = ${JSON.stringify(path.join(dir, 'sessions'))};`);
  assert.ok(src.includes(JSON.stringify(dir)), 'data folder redirected');
  const load = Module._load;
  Module._load = function stub(request, ...rest) { return request === 'electron' ? electron : load.call(this, request, ...rest); };
  const m = new Module(file);
  m.filename = file;
  m.paths = Module._nodeModulePaths(path.dirname(file));
  try {
    m._compile(`${src}\nmodule.exports = { setupIpc, reanalyzeAllShots, applyClubSequence, handleGameLabArcadeShot, hideStoredTaps, syncHistoricalSessions, routeIncomingShot, refreshRollHistory, refreshShotTypes, runtime, getSnapshot, buildObsPayload, ingestRawShot, setDb: (db) => { swingDb = db; shotVideo.initStore(db); } };`, file);
  } finally {
    Module._load = load;
  }
  m.exports.setupIpc();
  return { ...m.exports, dir, call: (name, arg) => handlers[name](null, arg) };
}

let n = 0;
const at = () => new Date(Date.now() - 600000 + (n += 1) * 100).toISOString();
const raw = (ball = {}, club = 'DR', extra = {}) => ({
  ts: at(),
  shot_num: n,
  club,
  ball: { speed: 12, vla: 20, hla: 0, spin: 800, spin_axis: 0, ...ball },
  ...extra,
});
const analyze = (doc, opts) => engine.analyzeShot(doc, opts);
const rowOf = (db, id) => db.db.prepare('SELECT * FROM shots WHERE id = ?').get(id);
const openDb = (dir = tmp()) => new SwingDatabase(path.join(dir, 'swings.sqlite'));

/** A row as an earlier version saved it: a chip, whatever it carried. */
function seed(db, carry, { club = 'DR', doc = raw({}, club), set = {} } = {}) {
  const a = analyze(doc, { keepTap: true, shotType: 'chip' });
  a.shotTypeSource = 'auto';
  a.metrics.effectiveCarry = carry;
  db.upsertShot(a);
  for (const [col, value] of Object.entries(set)) db.db.prepare(`UPDATE shots SET ${col} = ? WHERE id = ?`).run(value, a.id);
  return a.id;
}
const hide = (db, opts) => db.hideTapShots(tapRowMatcher(opts));
const hidden = (db, id) => rowOf(db, id).deleted === 1;

test('the 3.0 yd boundary and the wedge exception', () => {
  const type = (carryYds, opts = {}) => classifyShotType({ ballSpeed: 14, vla: 20 }, 'DR', null, { carryYds, selectedClub: 'DR', ...opts }).type;
  assert.equal(type(0), 'putt');
  assert.equal(type(2.9), 'putt');
  assert.equal(type(2.94), 'putt', 'shown and stored as 2.9');
  assert.equal(type(2.95), 'chip');
  assert.equal(type(3.0), 'chip');
  assert.equal(type(1, { selectedClub: 'SW' }), 'chip');
  assert.equal(type(1, { selectedClub: 'LW', clubConfirmed: true }), 'chip');
  assert.equal(type(1, { override: 'chip' }), 'chip');
  assert.equal(type(1, { shortGame: true }), 'chip', 'with the switch on, these are chips');
  assert.equal(classifyShotType({ ballSpeed: 14, vla: 20 }, 'LW', null, { carryYds: 1 }).tap, true, 'an auto-detected wedge does not count');
});

test('whiffed and topped full swings stay full shots', () => {
  const m = { ballSpeed: 14, vla: 20 };
  assert.equal(isTap(m, 'DR', null, { selectedClub: 'DR', carryYds: 1 }), true);
  for (const opts of [{ selectedClub: 'DR', carryYds: 1 }, { carryYds: 1 }]) {
    assert.equal(isTap({ ...m, clubSpeed: 90 }, 'DR', null, opts), false);
    assert.equal(isTap({ ballSpeed: 45, vla: 2 }, '3W', null, opts), false);
  }
  assert.equal(classifyShotType({ ...m, clubSpeed: 90 }, 'DR', null, { carryYds: 1, selectedClub: 'DR' }).type, 'full');
  assert.equal(isTap({ ...m, clubSpeed: 90, smash: 1.7 }, 'DR', null, { carryYds: 1 }), true, 'a misread sticker is ignored');
  const full = analyze(raw({ speed: 150, vla: 12, spin: 2600, carry: 250, total: 270 }, 'DR'));
  assert.deepEqual([full.shotType, full.isPutt, full.isTap], ['full', false, undefined]);
});

test('a real swing that barely moves the ball is saved: 40% of full club speed, gym-sore included', () => {
  const full = 98 * CLUB_SPECS['3W'].speedRatio;
  const tap = (clubSpeed) => isTap({ ballSpeed: 8.4, vla: 20, clubSpeed }, '3W', null, { selectedClub: '3W', carryYds: 0.7 });
  assert.equal(tap(full * 0.4), false);
  assert.equal(tap(full * 0.399), true);
  assert.equal(tap(null), true);
  for (const practiceMode of ['real', 'sore']) {
    const doc = raw({ speed: 8.4, carry: 0, total: 0 }, '3W', { club_data: { speed: 79 } });
    const a = analyze(doc, { practiceMode });
    a.metrics.effectiveCarry = 0.7;
    assert.deepEqual([a.isPutt, a.isTap], [false, undefined], practiceMode);
    const db = openDb();
    assert.ok(db.upsertShot(a), practiceMode);
    db.db.prepare('UPDATE shots SET carry_yds = 0.7').run();
    assert.equal(hide(db).hidden, 0, practiceMode);
    db.close();
  }
});

test('a tap confirmed as a wedge is saved in a session', async () => {
  const main = loadMain();
  const db = openDb(main.dir);
  main.setDb(db);
  main.ingestRawShot(raw());
  const { id } = main.runtime.shots[0];
  await main.call('shotlab:confirm-club', { shotId: id, actualClub: 'SW' });
  assert.ok(rowOf(db, id).session_id);
  db.close();
});

test('Game Lab keeps its shots as they were', () => {
  const main = loadMain();
  const shot = main.handleGameLabArcadeShot(raw());
  assert.deepEqual([shot.isTap, shot.isPutt], [undefined, false]);
});

test('the challenge arena does not count a tap', () => {
  const store = challenges.createChallengeStore();
  const tap = analyze(raw());
  assert.equal(tap.isTap, true);
  assert.equal(store.recordShot(tap).recorded, false);
  assert.equal(store.recordShot({ ...tap, isTap: false }).recorded, true);
});

test('live: a tap is shown like a putt and kept out of history, stats and speech; a wedge chip is kept', () => {
  const main = loadMain();
  const db = openDb(main.dir);
  main.setDb(db);
  main.ingestRawShot(raw({ speed: 12 }, 'DR'));
  const tap = main.runtime.shots[0];
  assert.deepEqual([tap.isTap, tap.isPutt, tap.activeClub], [true, true, 'PT']);
  assert.equal(rowOf(db, tap.id), undefined);
  assert.equal(main.getSnapshot().sessionStats.count, 0);
  assert.equal(db.getActiveSession?.() ?? null, null, 'a tap starts no session');
  assert.equal(require('../renderer/audio').buildShotSpeechText(tap), '');
  main.reanalyzeAllShots();
  assert.equal(main.runtime.shots[0].isTap, true);
  main.ingestRawShot(raw({ speed: 12 }, 'SW'));
  assert.equal(rowOf(db, main.runtime.shots[0].id).shot_type, 'chip');
  db.close();
});

test('with Short game on, a tiny shot is saved as a chip and the history pass leaves it', () => {
  const main = loadMain();
  const db = openDb(main.dir);
  main.setDb(db);
  main.runtime.settings.shortGameMode = true;
  main.ingestRawShot(raw());
  const { id } = main.runtime.shots[0];
  assert.deepEqual([rowOf(db, id).shot_type, rowOf(db, id).shot_type_source], ['chip', 'switch']);
  assert.equal(hide(db).hidden, 0);
  db.close();
});

test('a tap the user types as a chip is saved, in a session, and survives a re-send', async () => {
  const main = loadMain();
  const db = openDb(main.dir);
  main.setDb(db);
  const doc = raw();
  main.ingestRawShot(doc);
  const { id } = main.runtime.shots[0];
  await main.call('shotlab:set-shot-type', { shotId: id, type: 'chip' });
  assert.equal(rowOf(db, id).shot_type, 'chip');
  assert.ok(rowOf(db, id).session_id);
  main.runtime.shots = [];
  main.ingestRawShot(doc);
  assert.equal(main.runtime.shots[0].shotType, 'chip');
  db.close();
});

test('history: only the matching rows are hidden, once, after one backup', () => {
  const dir = tmp();
  const db = openDb(dir);
  const taps = [0, 1.2, 2.5, 1.4, 1.0, 1.6, 1.1, 2.9].map((c) => seed(db, c));
  const clipped = seed(db, 1, { set: { clip_dtl: 'a_dtl.mp4', clip_fo: 'a_fo.mp4' } });
  taps.push(clipped);
  const kept = [
    seed(db, 1, { set: { shot_type_source: 'switch' } }),
    seed(db, 3.0), seed(db, 3.4), seed(db, 9.1), seed(db, 2.2, { club: 'LW' }),
    seed(db, 1, { set: { shot_type_source: 'user' } }),
    seed(db, 1, { set: { confirmed_club: 'DR' } }),
    seed(db, 1, { set: { is_goto: 1 } }),
    seed(db, 1, { set: { tags_json: '{"note":"x"}' } }),
    seed(db, 1, { set: { practice_mode: 'almost' } }),
    seed(db, 1, { doc: raw({}, 'DR', { club_data: { speed: 92 } }) }),
  ];
  const res = hide(db);
  assert.deepEqual([res.status, res.hidden], ['done', taps.length]);
  assert.ok(taps.every((id) => hidden(db, id)));
  assert.ok(kept.every((id) => !hidden(db, id)));
  assert.equal(db.getDeletedCount(), taps.length);
  assert.equal(res.backup, path.join(dir, 'swings.sqlite.pre-tap-hide.bak'));
  assert.ok(fs.existsSync(res.backup));
  const backup = new SwingDatabase(res.backup);
  assert.equal(backup.db.prepare('SELECT COUNT(*) AS n FROM shots').get().n, taps.length + kept.length);
  assert.equal(backup.getDeletedCount(), 0);
  backup.close();

  assert.deepEqual([rowOf(db, clipped).clip_dtl, rowOf(db, clipped).clip_fo], ['a_dtl.mp4', 'a_fo.mp4']);
  assert.equal(db.restoreShotById(clipped).clip_dtl, 'a_dtl.mp4');
  assert.ok(db.restoreShotById(taps[0]));
  db.close();
  const again = openDb(dir);
  assert.equal(hide(again).status, 'current');
  assert.equal(hidden(again, taps[0]), false, 'restored rows stay restored');
  again.close();
});

test('a pass that fails half way changes nothing and runs again next time', () => {
  const db = openDb();
  const ids = [seed(db, 1), seed(db, 2)];
  db.db.exec(`CREATE TRIGGER boom BEFORE UPDATE OF deleted ON shots WHEN OLD.id = '${ids[1]}' BEGIN SELECT RAISE(ABORT, 'boom'); END`);
  assert.equal(hide(db).status, 'failed');
  assert.ok(ids.every((id) => !hidden(db, id)));
  db.db.exec('DROP TRIGGER boom');
  assert.equal(hide(db).hidden, 2);
  db.close();
});

test('retyping old history never turns a tap into an unlisted putt', async () => {
  const db = openDb();
  const id = seed(db, 1);
  db.db.prepare('UPDATE shots SET shot_type = NULL, shot_type_source = NULL').run();
  await db.retypeShots(rowClassifier({}));
  assert.equal(rowOf(db, id).shot_type, 'chip');
  db.close();
});

test('startup: taps are hidden, restored rows return as they were, session files re-add nothing', async () => {
  const main = loadMain();
  const db = openDb(main.dir);
  main.setDb(db);
  const stored = raw({}, 'DR');
  const id = seed(db, 1, { doc: stored });
  const lines = [stored, raw({ speed: 10 }, 'DR'), raw({ speed: 10 }, undefined), raw({ speed: 10 }, 'SW')];
  const day = path.join(main.dir, 'sessions', '2030-01-01');
  fs.mkdirSync(day, { recursive: true });
  fs.writeFileSync(path.join(day, 'shots.jsonl'), lines.map((l) => JSON.stringify(l)).join('\n'));
  main.hideStoredTaps();
  assert.match(main.runtime.historyWarning, /Hid 1 tap .*Restore Deleted .*also restores shots you deleted by hand/);
  assert.equal(main.syncHistoricalSessions().shotsImported, 1, 'only the wedge chip');
  assert.equal(hidden(db, id), true);
  assert.equal(db.db.prepare('SELECT COUNT(*) AS n FROM shots').get().n, 2);

  await main.call('shotlab:restore-shots', {});
  assert.equal(hidden(db, id), false);
  assert.equal(main.runtime.shots.find((s) => s.id === id).shotType, 'chip');
  main.syncHistoricalSessions();
  main.hideStoredTaps();
  assert.equal(hidden(db, id), false);
  db.close();
});

// What origin's kids games answered for a 9 mph hit at each carry, before the tap rule existed.
const KIDS = {"1":{"shot":[1,2,1,"NICE AIR SHOT!"],"rocket":[1,false,"🚀 NEW RECORD! Kid launched 2 yds!","Rocket Launch 1/5 toward Team Moon Trophy! (+1 ★)"],"trex":[1,false,"🔥 POW! -1 Dino Heart! (5 left!)","Countdown Captain get ready for the next fireball! (+1 ★)"],"monster":[1,false,"🍪 YUM! Chompy ate +2 snacks! (2/6)","4 more gentle rolls to fill his tummy! (+1 ★)"],"bowling":[1,false,"🎳 CRASH! Toppled 4 pins! (6 left)","Teammate’s turn to pick up the 6-pin spare! (+1 ★)"]},"2":{"shot":[2,3,1,"NICE AIR SHOT!"],"rocket":[1,false,"🚀 NEW RECORD! Kid launched 3 yds!","Rocket Launch 1/5 toward Team Moon Trophy! (+1 ★)"],"trex":[1,false,"🔥 POW! -1 Dino Heart! (5 left!)","Countdown Captain get ready for the next fireball! (+1 ★)"],"monster":[1,false,"🍪 YUM! Chompy ate +2 snacks! (2/6)","4 more gentle rolls to fill his tummy! (+1 ★)"],"bowling":[1,false,"🎳 CRASH! Toppled 4 pins! (6 left)","Teammate’s turn to pick up the 6-pin spare! (+1 ★)"]},"0.5":{"shot":[0.5,1.5,1,"NICE AIR SHOT!"],"rocket":[1,false,"🚀 NEW RECORD! Kid launched 2 yds!","Rocket Launch 1/5 toward Team Moon Trophy! (+1 ★)"],"trex":[1,false,"🔥 POW! -1 Dino Heart! (5 left!)","Countdown Captain get ready for the next fireball! (+1 ★)"],"monster":[1,false,"🍪 YUM! Chompy ate +2 snacks! (2/6)","4 more gentle rolls to fill his tummy! (+1 ★)"],"bowling":[1,false,"🎳 CRASH! Toppled 4 pins! (6 left)","Teammate’s turn to pick up the 6-pin spare! (+1 ★)"]},"2.9":{"shot":[2.9,3.9,1,"NICE AIR SHOT!"],"rocket":[1,false,"🚀 NEW RECORD! Kid launched 4 yds!","Rocket Launch 1/5 toward Team Moon Trophy! (+1 ★)"],"trex":[1,false,"🔥 POW! -1 Dino Heart! (5 left!)","Countdown Captain get ready for the next fireball! (+1 ★)"],"monster":[1,false,"🍪 YUM! Chompy ate +2 snacks! (2/6)","4 more gentle rolls to fill his tummy! (+1 ★)"],"bowling":[1,false,"🎳 CRASH! Toppled 4 pins! (6 left)","Teammate’s turn to pick up the 6-pin spare! (+1 ★)"]}};

test('Kids Zone: hits under 3 yd are scored and celebrated as before, in every game', () => {
  const main = loadMain();
  const db = openDb(main.dir);
  main.setDb(db);
  main.runtime.kidsMode = true;
  for (const [carry, expected] of Object.entries(KIDS)) {
    const { route, result } = main.routeIncomingShot(raw({ speed: 9, hla: 1, carry: Number(carry), total: Number(carry) + 1 }));
    assert.equal(route, 'kids');
    assert.deepEqual([result.carryYds, result.totalYds, result.starsEarned, result.cheerLabel], expected.shot, carry);
    for (const game of ['rocket', 'trex', 'monster', 'bowling']) {
      const o = kidsGames.applyKidsShotToGame(kidsGames.createKidsArcadeState(), game, result, 'Kid');
      assert.deepEqual([o.starsEarned, o.trophyWon, o.headline, o.subline], expected[game], `${game} ${carry}`);
    }
  }
  assert.equal(db.getSummary().totalShots, 0);
  // switching off takes effect on the next shot
  main.runtime.kidsMode = false;
  assert.equal(main.routeIncomingShot(raw({ speed: 9 })).result.isTap, true);
  main.runtime.kidsMode = true;
  assert.equal(main.routeIncomingShot(raw({ speed: 9 })).route, 'kids');
  db.close();
});

test('Kids Zone: kids shots are never read as taps, and stored kids rows are never hidden', () => {
  for (const extra of [{ session_id: 'kids_zone' }, { kids_zone: true }, { practice_mode: 'kids' }, { drill_id: 'kids-zone' }]) {
    assert.equal(analyze(raw({}, 'DR', extra)).isTap, undefined, JSON.stringify(extra));
  }
  const db = openDb();
  const quarantined = raw();
  const ids = [
    ...[{ session_id: 'kids_zone' }, { kids_zone: true }, { isKids: true }, { feel_id: 'kids-a' }]
      .map((extra) => seed(db, 1, { set: { raw_json: JSON.stringify(raw({}, 'DR', extra)) } })),
    seed(db, 1, { set: { practice_mode: 'kids' } }),
    seed(db, 1, { set: { drill_id: 'kids-zone' } }),
    seed(db, 1, { set: { session_id: 'kids_zone' } }),
    seed(db, 1, { doc: quarantined }),
  ];
  assert.equal(hide(db, { quarantineIds: new Set([quarantined.ts]) }).hidden, 0);
  assert.ok(ids.every((id) => !hidden(db, id)));
  db.close();
});
