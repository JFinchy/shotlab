'use strict';
// How the rollGround setting and the roll law are wired through the app and into stored history.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const physics = require('../engine/physics.js');
const engine = require('../engine/index.js');
const golf = require('../renderer/golfGame.js');
const { SwingDatabase } = require('../engine/swingDb.js');
const { rowRetotaler, ROLL_MODEL_VERSION } = require('../engine/rollHistory.js');
const { rowClassifier } = require('../engine/shotTypeHistory.js');

const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const slice = (src, re) => {
  const m = src.match(re);
  assert.ok(m, `source block not found: ${re}`);
  return m[0];
};
const plain = (v) => JSON.parse(JSON.stringify(v));

const packet = (n, ball = {}) => ({
  ts: `2026-01-20T10:00:${String(n).padStart(2, '0')}.000Z`,
  ShotNumber: n,
  BallData: { Speed: 134, VLA: 14, HLA: 0, TotalSpin: 3300, SpinAxis: 0, CarryDistance: 0, TotalDistance: 0, ...ball },
});
const drive = (ball, opts = {}) => engine.analyzeShot(packet(1, ball), { clubOverride: 'DR', ...opts });

// ---------------------------------------------------------------- totals
test('reported totals need a reported carry, and allow spin-back', () => {
  const total = (carry, t) => drive({ CarryDistance: carry, TotalDistance: t }).metrics;
  assert.equal(total(40, 28).totalYds, 28);
  assert.equal(total(100, 75).totalYds, 75);
  assert.equal(total(207, 327).totalYds, 327);
  for (const [carry, t] of [[0, 180], [0, 400], [0, 0], [100, 74], [207, 328], [550, 601]]) {
    const m = total(carry, t);
    const modelled = drive({ CarryDistance: carry, TotalDistance: 0 }).metrics.totalYds;
    assert.equal(m.totalYds, modelled, `${carry}/${t}`);
    assert.ok(m.totalYds >= m.effectiveCarry);
  }
});

test('shown carry + shown roll = shown total, on the card and in the header', () => {
  const shot = drive({ CarryDistance: 207.45, TotalDistance: 219.45 });
  const shown = physics.shownDistances(shot.metrics.totalYds, shot.metrics.effectiveCarry);
  assert.equal(shown.carry + shown.roll, shown.total);
  const card = shot.scorecard.cards.find((c) => c.key === 'carry');
  assert.equal(card.value, String(shown.carry));
  assert.equal(card.target, `Total ${shown.total} yds`);
  assert.equal(card.delta, shown.rollText);

  const els = {};
  const $ = (id) => (els[id] ||= {});
  const header = slice(read('renderer', 'app.js'), /const shown = window\.ShotLabPhysics\.shownDistances[\s\S]*?\$\('stat-total'\)[^\n]*\n/);
  vm.runInNewContext(header, { $, shot, window: { ShotLabPhysics: physics }, Math });
  assert.equal(els['stat-carry'].textContent, `${shown.carry} yds`);
  assert.equal(els['stat-total'].textContent, `Total ${shown.total} yds (${shown.rollText})`);
});

test('strokes gained off the tee uses the corrected total', () => {
  for (const ball of [{}, { CarryDistance: 207, TotalDistance: 400 }]) {
    for (const rollGround of ['premier', 'gspro_soft']) {
      const shot = drive(ball, { rollGround });
      assert.equal(shot.strokesGained.proximityYds, Math.round(410 - shot.metrics.totalYds));
    }
  }
});

test('computeDistancePotential flies its counterfactuals on the chosen ground', () => {
  const spec = engine.getClubSpec('DR');
  const actual = { carryYds: 200, totalYds: 0, curveYds: 0 };
  for (const clubSpeed of [95, null]) {
    const at = (ground) => physics.computeDistancePotential(
      { ballSpeed: 134, clubSpeed, vla: 14, totalSpin: 3300, spinAxis: 0, smash: 1.41, ground }, spec, actual,
    ).maxTotalAtSpeedYds;
    assert.notEqual(at('classic'), at('premier'), `clubSpeed ${clubSpeed}`);
  }
});

// ---------------------------------------------------------------- course play and settings wiring
test('course play: setRollGround reaches the drawn bounce', () => {
  const real = physics.simulateBounceAndRollout;
  const grounds = [];
  physics.simulateBounceAndRollout = (state, opts) => { grounds.push(opts.ground); return real(state, opts); };
  try {
    golf.setRollGround('premier');
    const store = golf.createGolfGameStore('windsor_front9'); // this launch carries onto a fairway
    const res = store.applyShot({ useExplicitDistance: true, ball: { speed: 104, vla: 13, hla: -6, spin: 2800, carry: 145, total: 155 } });
    assert.equal(res.recorded, true, res.reason);
    assert.deepEqual(grounds, ['premier']);
  } finally {
    physics.simulateBounceAndRollout = real;
    golf.setRollGround(null);
  }
});

test('the update-settings handler ignores a rollGround it does not know', () => {
  const block = slice(read('main.js'), /ipcMain\.handle\('shotlab:update-settings'[\s\S]*?\n {2}\}\);\n/);
  const calls = { reanalyze: 0, history: 0 };
  const runtime = { settings: { rollGround: 'premier' }, calibration: {}, shotRoutingMode: 'practice' };
  let handler;
  vm.runInNewContext(block, {
    ipcMain: { handle: (_n, fn) => { handler = fn; } },
    runtime,
    engine,
    resolveGround: physics.resolveGround,
    reanalyzeAllShots: () => { calls.reanalyze += 1; },
    refreshRollHistory: () => { calls.history += 1; },
    notifyAll: () => {},
    getSnapshot: () => ({}),
    savePersistedState: () => {},
  });
  for (const rollGround of ['premier', 'gspro_soft', 'classic', 'mud', 7]) handler(null, { rollGround });
  assert.equal(runtime.settings.rollGround, 'premier');
  assert.deepEqual(calls, { reanalyze: 0, history: 0 });
});

test('the renderer pushes rollGround into course play', () => {
  const pushed = [];
  const push = slice(read('renderer', 'app.js'), /const settings = snap\.settings \|\| \{\};[\s\S]*?const pm = /).replace(/const pm = $/, '');
  vm.runInNewContext(push, {
    snap: { settings: { rollGround: 'premier' } },
    window: { ShotLabGolfGame: { setRollGround: (g) => pushed.push(g) } },
  });
  assert.deepEqual(pushed, ['premier']);
});

test('history is re-totalled at startup, with the current ground', async () => {
  const src = read('main.js');
  assert.match(src, /syncHistoricalSessions\(\);\n\s*void refreshRollHistory\(\);/);
  const fn = slice(src, /let rollHistoryRun = 0;\nasync function refreshRollHistory\(\)[\s\S]*?\n\}\n/);
  const jobs = [];
  const ctx = {
    swingDb: { retotalShots: async (job) => { jobs.push(job); return { status: 'done', updated: 2 }; } },
    runtime: { settings: { rollGround: 'gspro_soft', tierId: 'low_hcp' }, calibration: {} }, // unknown saved value
    rowRetotaler,
    flightAltitudeFt: () => 0,
    shuttingDown: false,
    warnHistoryNotUpdated: () => {},
    notified: 0,
    console: { log: () => {}, warn: () => {} },
  };
  ctx.notifyAll = () => { ctx.notified += 1; };
  vm.createContext(ctx);
  vm.runInContext(`${fn}; globalThis.run = refreshRollHistory;`, ctx);
  await ctx.run();
  assert.equal(jobs[0].key, `${ROLL_MODEL_VERSION}:premier`);
  assert.equal(ctx.notified, 1);
  assert.equal(jobs[0].shouldAbort(), false);
  ctx.run();
  assert.equal(jobs[0].shouldAbort(), true, 'a later run supersedes an earlier one');
});

// ---------------------------------------------------------------- stored history
const STALE = 999; // stands in for a total written by an older roll model

function seed(db) {
  const add = (n, ball, patch = {}) => {
    const shot = engine.analyzeShot(packet(n, ball), { clubOverride: 'DR' });
    const row = db.upsertShot({ ...shot, metrics: { ...shot.metrics, totalYds: STALE } });
    assert.ok(row, `shot ${n} stored`);
    const fields = { sg_shot: 0.5, ...patch };
    if (db.db) {
      for (const [k, v] of Object.entries(fields)) db.db.prepare(`UPDATE shots SET ${k} = ? WHERE id = ?`).run(v, row.id);
    } else Object.assign(db._fallbackRows.get(row.id), fields);
    return row.id;
  };
  return {
    modelled: add(1, {}),
    carryOnly: add(2, { CarryDistance: 230 }),
    reported: add(3, { CarryDistance: 207, TotalDistance: 219 }),
    loneTotal: add(4, { TotalDistance: 180 }),
    noRaw: add(5, {}, { raw_json: null }),
    badRaw: add(6, {}, { raw_json: '{torn' }),
    kids: add(7, {}, { practice_mode: 'kids' }),
  };
}
const get = (db, id) => {
  const { roll_mark: _mark, ...row } = db.getShotById(id, { includeDeleted: true }); // bookkeeping, not history
  return row;
};
const withDb = async (fallback, fn) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shotlab-roll-'));
  const file = path.join(dir, 'swings.sqlite');
  const db = new SwingDatabase(file);
  if (fallback) {
    db.db.close();
    db.db = null;
    db.backend = 'json-fallback';
    db._fallbackFile = path.join(dir, 'swings.json');
  }
  try {
    await fn(db, fallback ? db._fallbackFile : file);
  } finally {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
};
const job = (rollGround) => rowRetotaler({ rollGround });

for (const fallback of [false, true]) {
  const name = fallback ? 'JSON store' : 'SQLite';

  test(`${name}: stale history totals are rewritten once, keeping reported, unusable and kids rows`, () => withDb(fallback, async (db, file) => {
    const ids = seed(db);
    const before = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, { ...get(db, id) }]));
    const res = await db.retotalShots({ ...job('premier'), chunkSize: 2 });
    assert.equal(res.status, 'done');
    assert.deepEqual([res.updated, res.reported, res.unusable, res.kids], [3, 1, 2, 1]);
    assert.ok(fs.existsSync(res.backup) && res.backup === `${file}.pre-roll-model.bak`);

    for (const k of ['modelled', 'carryOnly', 'loneTotal']) {
      const row = get(db, ids[k]);
      const roll = engine.analyzeShot(JSON.parse(row.raw_json), { clubOverride: 'DR' }).flight.rollYds;
      assert.equal(row.total_yds, Math.round((row.carry_yds + roll) * 10) / 10, k);
      assert.equal(row.carry_yds, before[k].carry_yds);
      assert.ok(row.sg_shot < 0.5, `${k} sg follows the shorter total: ${row.sg_shot}`);
    }
    for (const k of ['reported', 'noRaw', 'badRaw', 'kids']) assert.deepEqual({ ...get(db, ids[k]) }, before[k], k);

    const again = await db.retotalShots(job('premier'));
    assert.deepEqual([again.status, again.updated], ['current', 0]);

    // a later roll model (a new key) runs again, without a second backup, and lands on the same totals
    const premier = { ...get(db, ids.modelled) };
    const stale = db.db ? () => db.db.prepare('UPDATE shots SET total_yds = ?, sg_shot = ? WHERE id = ?').run(STALE, 0.5, ids.modelled)
      : () => Object.assign(db._fallbackRows.get(ids.modelled), { total_yds: STALE, sg_shot: 0.5 });
    stale();
    const later = await db.retotalShots({ ...job('premier'), key: 'next-model' });
    assert.deepEqual([later.status, later.updated, later.backup], ['done', 1, null]);
    assert.deepEqual({ ...get(db, ids.modelled) }, premier);
    assert.equal(get(db, ids.reported).total_yds, STALE);
  }));

  test(`${name}: a failed rewrite changes nothing and is retried`, () => withDb(fallback, async (db) => {
    const ids = seed(db);
    const before = { ...get(db, ids.modelled) };
    if (fallback) {
      db._writeFallback = () => { throw new Error('disk full'); };
    } else {
      db.db.exec(`CREATE TRIGGER boom BEFORE UPDATE ON shots WHEN OLD.id = '${ids.loneTotal}' BEGIN SELECT RAISE(ABORT, 'disk full'); END`);
    }
    const res = await db.retotalShots(job('premier'));
    assert.deepEqual([res.status, res.updated, res.error], ['failed', 0, 'disk full']);
    assert.deepEqual({ ...get(db, ids.modelled) }, before);

    if (fallback) delete db._writeFallback; else db.db.exec('DROP TRIGGER boom');
    assert.equal((await db.retotalShots(job('premier'))).updated, 3);
  }));
}

for (const fallback of [false, true]) {
  const name = fallback ? 'JSON store' : 'SQLite';
  test(`${name}: rows written by a build without the new columns are picked up at the next start`, () => withDb(fallback, async (db, file) => {
    const classify = () => rowClassifier({});
    const ids = seed(db);
    await db.retotalShots(job('premier'));
    await db.retypeShots(classify());
    const bak = (suffix) => fs.readFileSync(`${file}.${suffix}.bak`);
    const originals = [bak('pre-roll-model'), bak('pre-shot-types')];
    const want = get(db, ids.modelled);
    assert.equal((await db.retotalShots(job('premier'))).status, 'current');
    assert.equal((await db.retypeShots(classify())).status, 'current');

    // what an older build does: rewrite a total (new columns untouched) and add a row without them
    const edit = (id, sql, patch) => (db.db ? db.db.prepare(`UPDATE shots SET ${sql} WHERE id = ?`).run(id)
      : Object.assign(db._fallbackRows.get(id), patch));
    edit(ids.modelled, `total_yds = ${STALE}`, { total_yds: STALE });
    edit(ids.carryOnly, 'roll_mark = NULL, shot_type = NULL, shot_type_source = NULL', { roll_mark: undefined, shot_type: null, shot_type_source: null });
    edit(ids.loneTotal, "shot_type = 'pitch', shot_type_source = 'user'", { shot_type: 'pitch', shot_type_source: 'user' });

    const totals = await db.retotalShots(job('premier'));
    assert.deepEqual([totals.status, totals.updated, totals.backup], ['done', 1, null]);
    assert.equal(get(db, ids.modelled).total_yds, want.total_yds);
    assert.equal(get(db, ids.reported).total_yds, STALE);
    const types = await db.retypeShots(classify());
    assert.deepEqual([types.status, types.updated, types.backup], ['done', 1, null]);
    assert.equal(get(db, ids.carryOnly).shot_type, 'full');
    assert.equal(get(db, ids.loneTotal).shot_type, 'pitch');
    assert.deepEqual([bak('pre-roll-model'), bak('pre-shot-types')], originals);
    assert.equal((await db.retypeShots(classify())).status, 'current');
  }));
}

test('a superseded or closed re-total writes nothing', () => withDb(false, async (db) => {
  const ids = seed(db);
  const res = await db.retotalShots({ ...job('premier'), chunkSize: 1, shouldAbort: () => true });
  assert.equal(res.status, 'aborted');
  assert.equal(get(db, ids.modelled).total_yds, STALE);
  const pending = db.retotalShots({ ...job('premier'), chunkSize: 1 });
  db.close();
  assert.equal((await pending).status, 'aborted');
}));
