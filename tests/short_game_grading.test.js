/**
 * Chip / pitch classification, grading, storage and aggregates. All shots here are synthetic.
 * The full-swing snapshot was recorded from the grading code as it was before short-shot grading existed;
 * fixtures/full_swing_snapshot.json changes only after a deliberate full-swing grading change.
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');

const engine = require('../engine');
const { CLUB_SPECS } = require('../engine/constants');
const { posteriorForClub } = require('../engine/classifier');
const { classifyShotType, SHOT_TYPE_MODEL_VERSION } = require('../engine/shotType');
const { rowClassifier } = require('../engine/shotTypeHistory');
const { SwingDatabase } = require('../engine/swingDb');
const Challenges = require('../renderer/challenges');
const Audio = require('../renderer/audio');

const NEW_KEYS = ['shotType', 'shotTypeSource', 'shotTypeInfo', 'isShort', 'loft', 'targetYds'];
const ts = (n) => new Date(Date.UTC(2026, 0, 20, 10, 0, 0) + n * 1000).toISOString();
const packet = (n, ball, club = null) => ({
  ts: ts(n),
  shot_num: n,
  ball: { speed: 40, vla: 30, hla: 0, spin: 4000, spin_axis: 0, carry: 25, total: 28, ...ball },
  club_data: club,
});
const shot = (n, ball, opts = {}, club = null) => engine.analyzeShot(packet(n, ball, club), { clubOverride: 'LW', ...opts });
const card = (a, key) => a.scorecard.cards.find((c) => c.key === key);
const fullSpeed = (club) => posteriorForClub(club, null).dist.ballSpeed.mean;

// ------------------------------------------------------------------ full swings must not change
function fullSwings() {
  const out = [];
  let n = 0;
  for (const code of Object.keys(CLUB_SPECS).filter((c) => c !== 'PT')) {
    const spec = CLUB_SPECS[code];
    const bs = Math.round(fullSpeed(code));
    const carry = Math.round(bs * 1.5);
    const ball = { speed: bs, vla: 18, hla: 1.5, spin: 4200, spin_axis: 4, carry, total: carry + 8 };
    const club = { speed: Math.round((bs / spec.smash.ideal) * 10) / 10, path: 2, face: 1, aoa: -3 };
    const variants = {
      club: [ball, club, {}],
      ballOnly: [ball, null, { tierId: 'mid_hcp' }],
      leftSore: [ball, club, { handedness: 'LH', practiceMode: 'sore' }],
      knockdown: [{ ...ball, speed: Math.round(bs * 0.87), carry: Math.round(carry * 0.83), total: 0 }, club, {}],
      foam: [{ ...ball, speed: 30, carry: 20, total: 0 }, { ...club, speed: 70 }, { practiceMode: 'almost' }],
    };
    for (const [name, [b, c, o]] of Object.entries(variants)) {
      n += 1;
      out.push([`${code}.${name}`, () => engine.analyzeShot(packet(n, b, c), { clubOverride: code, ...o })]);
    }
  }
  return out;
}

const rounded = (_k, v) => (typeof v === 'number' ? Number(v.toFixed(6)) : v);
function digest(analyzed) {
  const copy = { ...analyzed };
  for (const k of NEW_KEYS) delete copy[k];
  return crypto.createHash('sha1').update(JSON.stringify(copy, rounded)).digest('hex').slice(0, 10);
}

const SNAPSHOT = require('./fixtures/full_swing_snapshot.json');

test('full swings of every club grade exactly as before short-shot grading', () => {
  const now = {};
  for (const [name, run] of fullSwings()) {
    const a = run();
    assert.equal(a.shotType, 'full', name);
    assert.equal(a.isShort, false, name);
    now[name] = digest(a);
  }
  assert.deepEqual(now, SNAPSHOT);
});

// ------------------------------------------------------------------ classification
test('shot-type table, including boundaries', () => {
  const F = fullSpeed('LW');
  const type = (m, club, opts) => classifyShotType(m, club, null, opts).type;
  const lw = (ratio, carry, extra = {}) => type({ ballSpeed: F * ratio, vla: 30, totalSpin: 4000, ...extra }, 'LW', { carryYds: carry });
  assert.equal(lw(0.4, 19.9), 'chip');
  assert.equal(lw(0.4, 20), 'pitch');
  assert.equal(lw(0.6, 54.9), 'pitch');
  assert.equal(lw(0.7, 55), 'partial');
  assert.equal(lw(0.849, 79.9), 'partial');
  assert.equal(lw(0.85, 70), 'full');
  assert.equal(lw(0.7, 80), 'full');
  assert.equal(lw(0.9, 40), 'full');
  assert.equal(lw(1.26, 30), 'full');
  assert.equal(classifyShotType({ ballSpeed: F * 1.26, vla: 30 }, 'LW', null, { carryYds: 30 }).labelSuspect, true);
  // near-full club speed with the selected club is a full swing, however far it went
  const fullCs = 98 * CLUB_SPECS.LW.speedRatio;
  const sel = (ratio, carry, extra, selectedClub = 'LW') => type({ ballSpeed: F * ratio, vla: 30, totalSpin: 4000, ...extra }, 'LW', { carryYds: carry, selectedClub });
  assert.equal(sel(0.6, 30, { clubSpeed: fullCs * 0.87 }), 'full');
  assert.equal(sel(0.6, 30, { clubSpeed: fullCs * 0.85 }), 'pitch');
  assert.equal(sel(0.6, 30, { clubSpeed: fullCs, smash: 1.7 }), 'pitch', 'an impossible smash means the club read is ignored');
  assert.equal(sel(0.6, 30, { clubSpeed: fullCs }, null), 'pitch', 'never against an auto-detected club');
  // a fat 7-iron that looks like a wedge is judged as the selected 7-iron
  assert.equal(sel(0.6, 40, {}, '7I'), 'full');
  // non-wedges: chip under 30, otherwise full
  assert.equal(type({ ballSpeed: 45, vla: 15, totalSpin: 3000 }, '7I', { carryYds: 29 }), 'chip');
  assert.equal(type({ ballSpeed: 45, vla: 15, totalSpin: 3000 }, '7I', { carryYds: 30 }), 'full');
  assert.equal(type({ ballSpeed: 40, vla: 8, totalSpin: 2000 }, '7I', { carryYds: 20 }), 'full', 'topped');
  // user choice and sticky switch
  assert.equal(lw(1.0, 100), 'full');
  assert.equal(type({ ballSpeed: F, vla: 30 }, 'LW', { carryYds: 100, override: 'chip' }), 'chip');
  assert.equal(type({ ballSpeed: F, vla: 30 }, 'LW', { carryYds: 79, shortGame: true }), 'partial');
  assert.equal(type({ ballSpeed: F, vla: 30 }, 'LW', { carryYds: 80, shortGame: true }), 'full');
  assert.equal(type({ ballSpeed: 30, vla: 30 }, 'LW', { carryYds: 10, practiceMode: 'almost' }), 'full');
});

test('flags: lob is not a fault, thin and fat are', () => {
  const f = (m, carry = 25) => classifyShotType(m, 'LW', null, { carryYds: carry, override: 'pitch' });
  assert.deepEqual([f({ vla: 45, smash: 0.6 }).lob, f({ vla: 45, smash: 0.6 }).fat], [true, false]);
  assert.equal(f({ vla: 30, smash: 1.25 }).thin, true);
  assert.equal(f({ vla: 19, smash: 1.0 }).thin, true);
  assert.equal(f({ vla: 19, smash: 1.0 }, 9).thin, false);
  assert.equal(f({ vla: 30, smash: 0.74 }).fat, true);
  assert.equal(f({ vla: 30, aoa: 6 }).suspectAoa, true);
});

test('putts are still putts, and a slow high ball is not one', () => {
  const putt = (ball) => engine.analyzeShot(packet(1, { spin: 0, carry: 0, total: 0, ...ball }), {});
  assert.equal(putt({ speed: 9, vla: 1 }).isPutt, true);
  assert.equal(putt({ speed: 34, vla: 7, club: 'x' }).isPutt, false);
  for (const club of ['PT', 'LW']) {
    for (const [speed, vla] of [[34, 7], [50, 3]]) {
      const a = engine.analyzeShot({ ...packet(1, { speed, vla, spin: 0, carry: 0, total: 0 }), club }, {});
      assert.equal(a.isPutt, true, `${club} ${speed}`);
    }
  }
  const chip = putt({ speed: 22, vla: 40, spin: 1200, carry: 8 });
  assert.equal(chip.isPutt, false);
  assert.equal(chip.shotType, 'chip');
});

test('a topped full shot with no club read is never dropped as a putt', () => {
  for (const [club, speed, vla] of [['DR', 45, 2], ['7I', 50, 3], ['7I', 33, 6], [undefined, 45, 2], ['3W', 28, 3]]) {
    const a = engine.analyzeShot({ ...packet(1, { speed, vla, spin: 900, carry: 0, total: 0 }), club }, {});
    assert.equal(a.isPutt, false, `${club} ${speed}`);
    const db = new SwingDatabase(':memory:');
    assert.ok(db.upsertShot(a), `${club} ${speed} stored`);
    db.close?.();
  }
});

test('a chunked wedge with near-full club speed is graded as a full swing', () => {
  for (const code of ['SW', 'LW']) {
    const a = engine.analyzeShot({ ...packet(1, { speed: 38, vla: 30, carry: 22 }, { speed: 98 * CLUB_SPECS[code].speedRatio * 0.95 }), club: code }, { clubOverride: code });
    assert.equal(a.shotType, 'full', code);
  }
});

test('without a club read, an odd-looking short shot asks whether it was a full swing', () => {
  assert.equal(shot(1, { speed: 30, vla: 12, carry: 14 }).shotTypeInfo.askFull, true);
  assert.equal(shot(2, { speed: 30, vla: 30, carry: 14, spin: 1800 }).shotTypeInfo.askFull, true);
  assert.equal(shot(3, { speed: 30, vla: 30, carry: 14 }).shotTypeInfo.askFull, false);
  assert.equal(shot(4, { speed: 30, vla: 12, carry: 14 }, {}, { speed: 30 }).shotTypeInfo.askFull, false);
});

test('a confirmed club trains whatever ShotLab typed the shot as, unless the user marked it short', () => {
  for (const [club, profile, truth] of [['7I', 80, 105], ['7I', 98, 126], ['SW', 98, 78]]) {
    let cal = engine.createEmptyCalibration(profile);
    const spec = CLUB_SPECS[club];
    for (let i = 0; i < 20; i += 1) {
      const cs = truth * spec.speedRatio;
      const raw = { ...packet(i, { speed: cs * (spec.smash.ideal - 0.025), vla: spec.vla.ideal, spin: spec.spin.ideal, carry: 0, total: 0 }, { speed: cs, path: 0, aoa: spec.aoa.ideal }), club };
      const a = engine.analyzeShot(raw, { calibration: cal, clubOverride: club });
      cal = engine.recordConfirmation(cal, raw, club, a.clubDetection, { typed: { shotType: a.shotType, source: a.shotTypeSource } });
    }
    assert.equal(cal.clubs[club]?.n, 20, `${club} ${profile}/${truth}`);
    assert.ok(Math.abs(cal.driverSpeedMph - truth) < 3, `${club}: ${cal.driverSpeedMph} vs ${truth}`);
  }
});

test('the Short game switch is remembered but is not a user choice', () => {
  const ball = { speed: 56, vla: 30, carry: 62 };
  const a = shot(1, ball, { shortGame: true });
  assert.equal(a.shotTypeSource, 'switch');
  const db = new SwingDatabase(':memory:');
  db.upsertShot(a);
  assert.equal(db.db.prepare('SELECT shot_type_source FROM shots').get().shot_type_source, 'switch');
  db.close?.();
});

test('offline and its window come from the same simulated flight', () => {
  const a = shot(1, { speed: 45, carry: 60, hla: 3 }, { shotType: 'pitch' });
  const green = Math.max(1.5, 0.07 * a.flight.carryYds);
  assert.equal(card(a, 'offline').target, `±${Math.round(green * 10) / 10}y`);
});

test('a tagged loft moves every window along the wedge specs', () => {
  const { taggedWedgeSpec } = require('../engine/constants');
  assert.equal(taggedWedgeSpec('SW', 54), CLUB_SPECS.SW);
  assert.equal(taggedWedgeSpec('LW', 58), CLUB_SPECS.LW);
  const at56 = taggedWedgeSpec('SW', 56);
  assert.equal(at56.speedRatio, (CLUB_SPECS.SW.speedRatio + CLUB_SPECS.LW.speedRatio) / 2);
  assert.ok(at56.vla.ideal > CLUB_SPECS.SW.vla.ideal && at56.vla.ideal < CLUB_SPECS.LW.vla.ideal);
  assert.ok(taggedWedgeSpec('LW', 60).smash.ideal < CLUB_SPECS.LW.smash.ideal);
});

test('Short Game tab: a chip is capped at yellow, a full shot keeps its red', () => {
  const read = { metrics: { effectiveCarry: 35, totalYds: 42, vla: 38, backSpin: 3200, hla: 6 } };
  const fullRead = engine.analyzeShortGameShot(read);
  const chipRead = engine.analyzeShortGameShot({ ...read, isShort: true });
  assert.deepEqual([fullRead.grade, fullRead.hlaGrade], ['red', 'red']);
  assert.deepEqual([chipRead.grade, chipRead.hlaGrade], ['yellow', 'yellow']);
});

test('a putt keeps a reported total without a carry; a full shot still does not', () => {
  const p = engine.analyzeShot(packet(1, { speed: 9, vla: 1, spin: 0, carry: 0, total: 14 }), {});
  assert.equal(p.metrics.totalYds, 14);
  assert.equal(engine.analyzeShot(packet(2, { speed: 9, vla: 1, spin: 0, carry: 0, total: 900 }), {}).metrics.totalYds !== 900, true);
  const full = engine.analyzeShot(packet(3, { speed: 134, vla: 14, carry: 0, total: 14 }), { clubOverride: 'DR' });
  assert.notEqual(full.metrics.totalYds, 14);
});

// ------------------------------------------------------------------ grading
test('only offline, and carry with a target, can be red on a short shot', () => {
  let seed = 3;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const U = (a, b) => a + rnd() * (b - a);
  let checked = 0;
  for (let i = 0; i < 1500; i += 1) {
    const carry = U(3, 75);
    const targetYds = i % 3 === 0 ? U(10, 70) : null;
    const club = i % 2 ? { speed: U(15, 70), path: U(-20, 20), face: U(-20, 20), aoa: U(-25, 15) } : null;
    const a = shot(i, { speed: U(12, 70), vla: U(9, 60), hla: U(-20, 20), spin: U(1600, 11000), spin_axis: U(-45, 45), carry, total: carry * U(1, 1.6) }, { targetYds, clubOverride: ['LW', 'SW', 'GW', 'PW', '7I'][i % 5] }, club);
    if (!a.isShort) continue;
    checked += 1;
    const allowed = targetYds === null ? ['offline'] : ['offline', 'carry'];
    assert.deepEqual(a.scorecard.cards.filter((c) => c.grade === 'red' && !allowed.includes(c.key)), []);
    assert.notEqual(a.delivery.severity, 'red');
    assert.notEqual(a.strike.severity, 'red');
    assert.notEqual(a.faultCoach.severity, 'red');
    assert.equal(a.faultCoach.faultKey, null);
    // the "Distance" panel repeats the carry verdict, so it follows the same rule
    assert.deepEqual(a.coupledSignals.cards.filter((c) => c.severity === 'red' && !(targetYds !== null && c.id === 'speedEfficiency')), []);
    assert.equal(a.potential.totalLeftOnTableYds, null);
    if (targetYds === null) assert.equal(a.strokesGained.sg, null);
  }
  assert.ok(checked > 500, `only ${checked} short shots`);
});

test('a chip far off line is red; a straight one is green with neutral swing cards', () => {
  const wild = shot(1, { speed: 25, carry: 15, hla: 18 });
  assert.equal(card(wild, 'offline').grade, 'red');
  assert.equal(wild.scorecard.overallGrade, 'red');
  assert.equal(card(wild, 'hla').grade, 'yellow', 'start line is never red');
  const good = shot(2, { speed: 25, carry: 15 }, {}, { speed: 28, path: 9, face: -9, aoa: 9 });
  assert.equal(good.scorecard.overallGrade, 'green');
  assert.equal(card(good, 'backSpin').grade, 'neutral');
  assert.equal(card(good, 'backSpin').target, 'baseline 0/20');
  assert.equal(card(good, 'path').target, 'not graded on chips');
  assert.equal(card(good, 'aoa').target, 'suspect read');
  assert.equal(card(good, 'carry').target, 'no target');
  assert.equal(good.delivery.name, 'Chip');
  assert.equal(good.strike.label, 'No strike flag');
  assert.equal(shot(3, { speed: 25, carry: 15 }).strike.label, 'Strike not judged');
});

test('carry is graded against a target, with chips never red', () => {
  const grade = (carry, targetYds, speed) => card(shot(1, { speed, carry }, { targetYds }), 'carry').grade;
  assert.equal(grade(15, 15, 25), 'green');
  assert.equal(grade(5, 40, 20), 'yellow');
  assert.equal(grade(40, 40, 45), 'green');
  assert.equal(grade(49, 40, 48), 'yellow');
  assert.equal(grade(54, 40, 50), 'red');
});

test('foam-ball mode and Kids Zone are untouched', () => {
  const foam = shot(1, { speed: 30, carry: 12 }, { practiceMode: 'almost' });
  assert.equal(foam.shotType, 'full');
  assert.equal(foam.isShort, false);
  const db = new SwingDatabase(':memory:');
  assert.equal(db.upsertShot(shot(2, {}, { drillId: 'kids-bullseye' })), null);
  db.close?.();
});

// ------------------------------------------------------------------ baseline
test('"your usual" starts at the 20th earlier shot and ignores lobs and flagged strikes', () => {
  const db = new SwingDatabase(':memory:');
  const opts = { shortHistory: (q) => db.getShortBaselineRows(q) };
  const add = (n, ball = {}) => {
    const a = shot(n, { speed: 45, carry: 30, total: 34, spin: 4000 + n * 10, ...ball }, opts, { speed: 45, path: 0, face: 0, aoa: -4 });
    db.upsertShot(a);
    return a;
  };
  add(100, { speed: 25, vla: 50 }); // a lob (low smash, high launch)
  for (let n = 0; n < 19; n += 1) add(200 + n);
  const at19 = add(300);
  assert.equal(card(at19, 'backSpin').target, 'baseline 19/20');
  assert.equal(card(at19, 'backSpin').grade, 'neutral');
  const at20 = add(301, { spin: 6100 });
  assert.equal(card(at20, 'backSpin').grade, 'green');
  assert.match(card(at20, 'backSpin').target, /^your usual \d+ to \d+$/);
  const outside = add(302, { spin: 9000 });
  assert.equal(card(outside, 'backSpin').grade, 'yellow');
  assert.equal(card(outside, 'backSpin').goalDelta, 'outside your usual');
  // another loft tag has its own history
  const tagged = shot(303, { speed: 45, carry: 30 }, { ...opts, loft: 60 });
  assert.equal(card(tagged, 'backSpin').target, 'baseline 0/20');
  db.close?.();
});

// ------------------------------------------------------------------ storage
const jsonDb = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shotlab-short-'));
  const db = new SwingDatabase(path.join(dir, 'swings.sqlite'));
  db.db.close();
  db.db = null;
  db.backend = 'json';
  db._fallbackFile = path.join(dir, 'swings.json');
  db._fallbackRows = new Map();
  return db;
};
const sqliteDb = () => new SwingDatabase(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'shotlab-short-')), 'swings.sqlite'));
const rowOf = (db, id) => (db.db ? db.db.prepare('SELECT * FROM shots WHERE id = ?').get(id) : db._fallbackRows.get(id));

for (const [label, make] of [['SQLite', sqliteDb], ['JSON store', jsonDb]]) {
  test(`${label}: a user's shot type and loft survive re-saving`, () => {
    const db = make();
    const auto = shot(1, { speed: 45, carry: 30 });
    db.upsertShot(auto);
    assert.equal(rowOf(db, auto.id).shot_type, 'pitch');
    db.upsertShot(shot(1, { speed: 45, carry: 30 }, { shotType: 'full', loft: 60 }));
    assert.deepEqual([rowOf(db, auto.id).shot_type, rowOf(db, auto.id).shot_type_source], ['full', 'user']);
    db.upsertShot(auto); // an automatic re-analysis must not undo it
    assert.equal(rowOf(db, auto.id).shot_type, 'full');
    assert.equal(rowOf(db, auto.id).loft_deg, 60);
    db.setShotType(auto.id, 'pitch', 'auto'); // "Auto" clears the choice
    assert.equal(rowOf(db, auto.id).shot_type_source, 'auto');
    db.close?.();
  });

  test(`${label}: short shots stay out of full-swing averages but stay in history`, () => {
    const db = make();
    const fullShot = engine.analyzeShot(packet(1, { speed: Math.round(fullSpeed('LW')), carry: 92, total: 94 }), { clubOverride: 'LW' });
    assert.equal(fullShot.shotType, 'full');
    db.upsertShot(fullShot);
    for (let n = 2; n < 7; n += 1) db.upsertShot(shot(n, { speed: 30, carry: 12, hla: 15 }));
    const days = 36500;
    assert.equal(db.getClubShots({ club: 'LW', days }).length, 6);
    assert.equal(db._queryShots({ club: 'LW', days }).length, 1);
    assert.equal(db._queryShots({ club: 'LW', days, scope: 'short' }).length, 5);
    assert.equal(db.getClubPatterns({ club: 'LW', days }).shortGameCount, 5);
    assert.equal(db.getSummary().shortGameShots, 5);
    assert.equal(db.getBestShotForClub('LW')?.id ?? fullShot.id, fullShot.id);
    const lw = [db.getBagGapping({ days })].flat(2).find((r) => r && r.club === 'LW');
    if (lw) assert.equal(lw.count ?? lw.n, 1);
    db.close?.();
  });

  test(`${label}: stored history is classified once, backed up, and keeps a user's choice`, async () => {
    const db = make();
    const chip = shot(1, { speed: 30, carry: 12 });
    const mine = shot(2, { speed: 30, carry: 12 }, { shotType: 'full' });
    const full = engine.analyzeShot(packet(3, { speed: Math.round(fullSpeed('LW')), carry: 92 }), { clubOverride: 'LW' });
    for (const a of [chip, mine, full]) db.upsertShot(a);
    // as an older version stored them: no type, full-swing verdicts
    for (const id of [chip.id, full.id]) {
      const old = { shot_type: null, shot_type_source: null, score: 11, sg_shot: -0.5, delivery_name: 'Flipping Floater' };
      if (db.db) for (const [k, v] of Object.entries(old)) db.db.prepare(`UPDATE shots SET ${k} = ? WHERE id = ?`).run(v, id);
      else Object.assign(db._fallbackRows.get(id), old);
    }
    const fullBefore = { ...rowOf(db, full.id) };

    const failed = await db.retypeShots({ key: 'x', compute: () => { throw new Error('boom'); } });
    assert.equal(failed.status, 'failed');
    assert.equal(rowOf(db, chip.id).shot_type, null);

    const job = rowClassifier({});
    assert.equal(job.key, String(SHOT_TYPE_MODEL_VERSION));
    const res = await db.retypeShots(job);
    assert.equal(res.status, 'done');
    assert.equal(res.updated, 2);
    assert.equal(res.user, 1);
    assert.ok(failed.backup && fs.existsSync(failed.backup), 'backed up before the first attempt to write');
    assert.equal(res.backup, null, 'and only once');
    const after = rowOf(db, chip.id);
    assert.equal(after.shot_type, 'chip');
    assert.equal(after.delivery_name, 'Chip');
    assert.equal(after.sg_shot, null);
    assert.deepEqual({ ...rowOf(db, full.id) }, { ...fullBefore, shot_type: 'full', shot_type_source: 'auto' });
    assert.equal(rowOf(db, mine.id).shot_type, 'full');
    assert.equal((await db.retypeShots(job)).status, 'current');
    db.close?.();
  });
}

// ------------------------------------------------------------------ loft tag
test('loft tag: sticky tags apply to new shots, a stored tag wins, no tag means stock loft', () => {
  const plain = shot(1, {});
  assert.equal(plain.loft, null);
  assert.equal(plain.clubSpec.staticLoft, CLUB_SPECS.LW.staticLoft);
  assert.equal(shot(2, {}, { loftTags: { LW: 60 } }).clubSpec.staticLoft, 60);
  assert.match(shot(3, {}, { loftTags: { LW: 60 } }).activeClubLabel, /60°/);
  const stored = shot(4, {}, { loft: 58, loftTags: { LW: 60 }, calibration: { ...engine.createEmptyCalibration(98), customLofts: { LW: 59 } } });
  assert.equal(stored.clubSpec.staticLoft, 58);
  assert.equal(shot(5, {}, { calibration: { ...engine.createEmptyCalibration(98), customLofts: { LW: 59 } } }).clubSpec.staticLoft, 59);
  assert.equal(shot(6, {}, { loftTags: { LW: 54, SW: 56 } }).loft, null, 'a tag from another family is ignored');
  assert.deepEqual(engine.LOFT_TAGS, { GW: [52], SW: [56, 54], LW: [58, 60] });
});

test('main.js keeps only offered loft tags and the sticky controls default to off', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  const fn = src.match(/function sanitizeLoftTags\(raw\) \{[\s\S]*?\n\}\n/)[0];
  const clean = vm.runInNewContext(`${fn}; sanitizeLoftTags`, { engine });
  assert.deepEqual({ ...clean({ SW: 54, LW: 56, GW: '52', PW: 46 }) }, { SW: 54, GW: 52 });
  assert.match(src, /activeLofts: \{\},/);
  assert.match(src, /shortGameMode: false,/);
});

// ------------------------------------------------------------------ outputs and training
test('short shots are spoken briefly and skip the pressure gate', () => {
  const a = shot(1, { speed: 30, carry: 12, hla: -3 }, {}, { speed: 32 });
  const said = Audio.buildShotSpeechText(a, {});
  assert.match(said, /Chip\. 12 yards\. Start line 3\.0 left\./);
  assert.doesNotMatch(said, /Smash/);
  const store = Challenges.createChallengeStore();
  store.selectChallenge?.('pressure5');
  store.state.activeId = 'pressure5';
  store.state.pressure.streak = 3;
  assert.equal(store.recordShot(a).recorded, false);
  assert.equal(store.state.pressure.streak, 3);
});

test('chips do not train the full-swing club model', () => {
  const cal = engine.createEmptyCalibration(98);
  const raw = packet(1, { speed: 70, vla: 30, carry: 50 });
  const train = (typed) => engine.recordConfirmation(cal, raw, 'LW', null, { typed }).clubs.LW?.n || 0;
  assert.equal(train({ shotType: 'pitch', source: 'user' }), 0);
  assert.equal(train({ shotType: 'partial', source: 'auto' }), 1);
  assert.equal(train({ shotType: 'full', source: 'user' }), 1);
  const slow = packet(2, { speed: 30, vla: 30, carry: 14 });
  assert.equal(engine.recordConfirmation(cal, slow, 'LW', null, { typed: { shotType: 'full', source: 'user' } }).clubs.LW?.n || 0, 0, 'speed guards still apply');
});

test('a high lob with near-full club speed stays short; a chunk at the same speed is a full swing', () => {
  const hit = (club, vla, extra = {}) => engine.analyzeShot({ ...packet(1, { speed: 42, vla, carry: 22 }, { speed: 55 }), club }, { clubOverride: club, ...extra });
  const lob = hit('LW', 48);
  assert.deepEqual([lob.shotType, lob.shotTypeInfo.lob, lob.delivery.name], ['pitch', true, 'Lob']);
  assert.equal(hit('LW', 34).shotType, 'full');
  const cs = 98 * CLUB_SPECS.LW.speedRatio * 0.9;
  const at = (vla, extra = {}) => engine.analyzeShot({ ...packet(2, { speed: 40, vla, carry: 22 }, { speed: cs }), club: 'LW' }, { clubOverride: 'LW', ...extra }).shotType;
  assert.equal(at(CLUB_SPECS.LW.vla.ideal + 7.9), 'full');
  assert.equal(at(CLUB_SPECS.LW.vla.ideal + 8), 'pitch');
  assert.equal(at(CLUB_SPECS.LW.vla.ideal + 8, { loft: 60 }), 'full', 'a 60 launches higher, so the bar moves with the tag');
});
