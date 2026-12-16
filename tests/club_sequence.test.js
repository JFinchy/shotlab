'use strict';
// Session club inference: a hidden-Markov sequence over clubs, smoothed with forward-backward.
// Confirming a club relabels nearby unconfirmed shots ("inferred") forwards and backwards; only confirmed
// labels ever train the classifier.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const {
  CLUB_SEQUENCE_CONFIG,
  buildTransition,
  smoothClubSequence,
  inferSessionClubs,
} = require('../engine/clubSequence');
const { CLUB_ORDER } = require('../engine/constants');
const {
  classifyClub, recordConfirmation, removeConfirmation, createEmptyCalibration,
} = require('../engine/classifier');
const engine = require('../engine');

const T0 = Date.parse('2026-12-15T18:00:00Z');
const at = (sec) => new Date(T0 + sec * 1000).toISOString();

// Classifier-style per-club probabilities: the given clubs share `mass`, everything else splits the rest.
function probs(main, mass = 0.98) {
  const out = {};
  const rest = CLUB_ORDER.filter((c) => !(c in main));
  const mainSum = Object.values(main).reduce((s, v) => s + v, 0);
  for (const c of CLUB_ORDER) out[c] = c in main ? (main[c] / mainSum) * mass : (1 - mass) / rest.length;
  return out;
}
const AMBIG_8_9 = probs({ '8I': 0.45, '9I': 0.55 }); // raw classifier would say 9I
const CLEAR_6I = probs({ '6I': 0.97, '5I': 0.02, '7I': 0.01 }, 0.999);

const shot = (id, sec, probabilities, confirmedClub = null) => ({ id, ts: at(sec), probabilities, confirmedClub });
const byId = (res) => Object.fromEntries(res.map((r) => [r.id, r]));

test('Tunables live in one config object with the agreed defaults', () => {
  assert.equal(CLUB_SEQUENCE_CONFIG.stayProb, 0.75);
  assert.equal(CLUB_SEQUENCE_CONFIG.adjacentSwitchProb, 0.03);
  assert.equal(CLUB_SEQUENCE_CONFIG.stayHalfLifeMin, 5);
  assert.equal(CLUB_SEQUENCE_CONFIG.chainBreakMin, 20);
  assert.equal(CLUB_SEQUENCE_CONFIG.inferMinPosterior, 0.6);
  assert.ok(Object.isFrozen(CLUB_SEQUENCE_CONFIG));
});

test('Transition: sticky, +/-1 club rare, decays toward flat as the gap grows', () => {
  const bag = CLUB_ORDER;
  const i8 = bag.indexOf('8I');
  const row0 = buildTransition(bag, 0)[i8];
  assert.ok(Math.abs(row0.reduce((s, v) => s + v, 0) - 1) < 1e-9);
  assert.ok(Math.abs(row0[i8] - 0.75) < 1e-9, 'stay = 0.75 at zero gap');
  assert.ok(Math.abs(row0[bag.indexOf('7I')] + row0[bag.indexOf('9I')] - 0.03) < 1e-9, '+/-1 shares 0.03');
  assert.ok(row0[bag.indexOf('6I')] > row0[bag.indexOf('7I')], 'a 2-club jump is likelier than a 1-club move');

  const row5 = buildTransition(bag, 5)[i8];
  const flat = 1 / bag.length;
  assert.ok(Math.abs(row5[i8] - (0.5 * 0.75 + 0.5 * flat)) < 1e-9, 'half-life 5 min: halfway to flat');
  const row60 = buildTransition(bag, 60)[i8];
  assert.ok(Math.abs(row60[i8] - flat) < 0.001);
});

test('Forward: confirm 8I, then a shot ambiguous between 8I and 9I is inferred 8I', () => {
  const res = byId(smoothClubSequence([shot('a', 0, AMBIG_8_9, '8I'), shot('b', 40, AMBIG_8_9)]));
  assert.equal(res.a.source, 'confirmed');
  assert.equal(res.b.source, 'inferred');
  assert.equal(res.b.club, '8I');
  assert.equal(res.b.inferredFrom, 'a');
  assert.ok(res.b.confidence > 0.9, `confidence ${res.b.confidence}`);
});

test('Without a confirmation the same ambiguous shots stay plain guesses', () => {
  const res = smoothClubSequence([shot('a', 0, AMBIG_8_9), shot('b', 40, AMBIG_8_9)]);
  for (const r of res) {
    assert.equal(r.source, 'guess');
    assert.equal(r.club, null, 'a guess is not relabelled');
  }
});

test('Jump 8I -> 6I with clear evidence: 6I wins, nothing is inferred as 8I', () => {
  const res = byId(smoothClubSequence([shot('a', 0, AMBIG_8_9, '8I'), shot('b', 40, CLEAR_6I)]));
  assert.equal(res.b.source, 'guess');
  assert.equal(res.b.smoothedClub, '6I');
  assert.ok(res.b.posterior['8I'] < 0.05);
});

test('Retro: confirming 8I relabels the earlier consecutive unconfirmed shots', () => {
  const res = byId(smoothClubSequence([
    shot('s1', 0, AMBIG_8_9),
    shot('s2', 35, probs({ '8I': 0.5, '9I': 0.3, '7I': 0.2 })),
    shot('s3', 70, AMBIG_8_9),
    shot('s4', 105, AMBIG_8_9, '8I'),
  ]));
  for (const id of ['s1', 's2', 's3']) {
    assert.equal(res[id].source, 'inferred', id);
    assert.equal(res[id].club, '8I', id);
    assert.equal(res[id].inferredFrom, 's4', id);
  }
});

test('Retro stops at a confirmed shot of a different club', () => {
  const res = byId(smoothClubSequence([
    shot('s0', 0, AMBIG_8_9),
    shot('s1', 35, CLEAR_6I, '6I'),
    shot('s2', 70, AMBIG_8_9),
    shot('s3', 105, AMBIG_8_9, '8I'),
  ]));
  assert.equal(res.s2.source, 'inferred');
  assert.equal(res.s2.club, '8I');
  assert.notEqual(res.s0.source, 'inferred', 'must not reach past the confirmed 6I');
});

test('Retro only relabels while the smoothed posterior for the club stays above 0.6', () => {
  const res = byId(smoothClubSequence([
    shot('s0', 0, AMBIG_8_9),
    shot('s1', 35, CLEAR_6I), // clearly a different club: the walk stops here
    shot('s2', 70, AMBIG_8_9),
    shot('s3', 105, AMBIG_8_9, '8I'),
  ]));
  assert.equal(res.s2.source, 'inferred');
  assert.equal(res.s1.source, 'guess');
  assert.notEqual(res.s0.club, '8I');
});

test('A gap over 20 minutes breaks the chain (no inference across it)', () => {
  const res = byId(smoothClubSequence([shot('a', 0, AMBIG_8_9, '8I'), shot('b', 25 * 60, AMBIG_8_9)]));
  assert.equal(res.b.source, 'guess');
  const resBack = byId(smoothClubSequence([shot('a', 0, AMBIG_8_9), shot('b', 25 * 60, AMBIG_8_9, '8I')]));
  assert.equal(resBack.a.source, 'guess');
});

test('Undo: removing the confirmation reverts every label inferred from it', () => {
  const shots = [shot('s1', 0, AMBIG_8_9), shot('s2', 35, AMBIG_8_9, '8I'), shot('s3', 70, AMBIG_8_9)];
  const before = byId(smoothClubSequence(shots));
  assert.equal(before.s1.source, 'inferred');
  assert.equal(before.s3.source, 'inferred');
  const after = smoothClubSequence(shots.map((s) => ({ ...s, confirmedClub: null })));
  assert.ok(after.every((r) => r.source === 'guess' && r.club === null));
});

test('inferSessionClubs groups analyzed shots by session and skips putts / shots with no probabilities', () => {
  const mk = (id, sec, p, extra = {}) => ({
    id, ts: at(sec), sessionId: 'S1', activeClub: '9I', confirmedClub: null,
    clubDetection: { clubProbabilities: p }, ...extra,
  });
  const shots = [
    mk('n3', 70, AMBIG_8_9),
    mk('putt', 60, null, { activeClub: 'PT', isPutt: true }),
    mk('other', 50, AMBIG_8_9, { sessionId: 'S2' }),
    mk('n2', 35, AMBIG_8_9, { confirmedClub: '8I' }),
    mk('n1', 0, AMBIG_8_9),
  ]; // newest first, like runtime.shots
  const out = inferSessionClubs(shots);
  assert.equal(out.get('n1').source, 'inferred');
  assert.equal(out.get('n3').source, 'inferred');
  assert.equal(out.get('n2').source, 'confirmed');
  assert.equal(out.get('other').source, 'guess', 'a different session is its own chain');
  assert.equal(out.has('putt'), false);
});

test('Classifier exposes evidence-only per-club probabilities for every bag club', () => {
  const s = { ball: { speed: 113, vla: 17.5, spin: 6900, spin_axis: 0 }, club_data: { speed: 82, aoa: -4 } };
  const a = classifyClub(s);
  const b = classifyClub(s, null, { recentClubs: ['5I', '5I', '5I'] });
  assert.deepEqual(Object.keys(a.clubProbabilities).sort(), [...CLUB_ORDER].sort());
  assert.ok(Math.abs(Object.values(a.clubProbabilities).reduce((x, y) => x + y, 0) - 1) < 1e-6);
  assert.deepEqual(a.clubProbabilities, b.clubProbabilities, 'stickiness bonus must not leak into the emission');
  assert.equal(classifyClub({ ball: { speed: 12, vla: 1, spin: 200 } }).clubProbabilities, null, 'putts have none');
});

test('Inferred labels never train the classifier; unconfirming reverses the confirmed sample', () => {
  const s = { ts: at(0), ball: { speed: 113, vla: 17.5, spin: 6900, spin_axis: 0 }, club_data: { speed: 82, aoa: -4 } };
  const base = createEmptyCalibration();
  assert.deepEqual(recordConfirmation(base, s, '8I', null, { source: 'inferred' }), base);
  assert.deepEqual(recordConfirmation(base, s, '8I', null, { source: 'guess' }), base);

  const s2 = { ...s, ts: at(40), ball: { ...s.ball, speed: 111 } };
  const once = recordConfirmation(base, s, '8I');
  const twice = recordConfirmation(once, s2, '8I');
  assert.equal(twice.clubs['8I'].n, 2);
  const undone = removeConfirmation(twice, s2, '8I');
  assert.equal(undone.clubs['8I'].n, 1);
  assert.equal(undone.history.length, 1);
  for (const [k, st] of Object.entries(once.clubs['8I'].features)) {
    assert.ok(Math.abs(undone.clubs['8I'].features[k].mean - st.mean) < 1e-9, k);
    assert.ok(Math.abs(undone.clubs['8I'].features[k].m2 - st.m2) < 1e-6, k);
  }
  const empty = removeConfirmation(once, s, '8I');
  assert.equal(empty.clubs['8I'], undefined, 'last sample removed drops the club model');
  // confirmed 8I, then re-confirmed as 7I (calibration recorded once, as 8I): unconfirming removes the 8I sample
  assert.equal(removeConfirmation(once, s, '7I').clubs['8I'], undefined);
});

test('analyzeShot: an inferred club drives the analysis but is never recorded as confirmed', () => {
  const raw = { ts: at(0), shot_num: 1, club: '9I', ball: { speed: 113, vla: 17.5, hla: 0, spin: 6900, spin_axis: 0 }, club_data: { speed: 82, aoa: -4, path: 0 } };
  const inferred = engine.analyzeShot(raw, { inferredClub: '8I' });
  assert.equal(inferred.activeClub, '8I');
  assert.equal(inferred.clubSource, 'inferred');
  assert.equal(inferred.inferredClub, '8I');
  assert.equal(inferred.confirmedClub, null);
  assert.equal(engine.analyzeShot(raw, { clubOverride: '8I' }).clubSource, 'confirmed');
  assert.equal(engine.analyzeShot(raw, {}).clubSource, 'guess');
});

test('SwingDatabase: club_source persisted; old databases migrate with rows defaulting to guess', (t) => {
  let DatabaseSync;
  try { ({ DatabaseSync } = require('node:sqlite')); } catch { t.skip('node:sqlite unavailable'); return; }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shotlab-clubsrc-'));
  const dbPath = path.join(dir, 'old.sqlite');
  const old = new DatabaseSync(dbPath);
  old.exec(`CREATE TABLE shots (id TEXT PRIMARY KEY, ts TEXT NOT NULL, session_date TEXT NOT NULL, club TEXT NOT NULL,
    predicted_club TEXT, confirmed_club TEXT, confidence REAL, practice_mode TEXT DEFAULT 'real', feel_id TEXT, drill_id TEXT,
    source TEXT DEFAULT 'live', ball_speed REAL, club_speed REAL, smash REAL, vla REAL, hla REAL, total_spin REAL,
    back_spin REAL, spin_axis REAL, aoa REAL, path REAL, face_to_target REAL, face_to_path REAL, est_dyn_loft REAL,
    est_shaft_lean REAL, carry_yds REAL, total_yds REAL, apex_ft REAL, descent_deg REAL, curve_yds REAL, offline_yds REAL,
    shot_shape TEXT, delivery_id TEXT, delivery_name TEXT, strike_location TEXT, score INTEGER, sg_shot REAL,
    left_on_table_yds REAL, clip_dtl TEXT, clip_fo TEXT, is_goto INTEGER DEFAULT 0, raw_json TEXT);
    INSERT INTO shots (id, ts, session_date, club) VALUES ('legacy', '2026-01-01T00:00:00Z', '2026-01-01', '7I');
    INSERT INTO shots (id, ts, session_date, club, confirmed_club) VALUES ('legacy-ok', '2026-01-01T00:01:00Z', '2026-01-01', '8I', '8I');`);
  old.close();

  const { SwingDatabase } = require('../engine/swingDb');
  const db = new SwingDatabase(dbPath);
  try {
    assert.equal(db.getShotById('legacy').club_source, 'guess');
    assert.equal(db.getShotById('legacy-ok').club_source, 'confirmed', 'legacy confirmed rows keep their source');
    const raw = { ts: at(0), shot_num: 1, club: '9I', ball: { speed: 113, vla: 17.5, hla: 0, spin: 6900, spin_axis: 0 }, club_data: { speed: 82, aoa: -4, path: 0 } };
    const inferred = engine.analyzeShot(raw, { inferredClub: '8I' });
    db.upsertShot(inferred);
    const row = db.getShotById(inferred.id);
    assert.equal(row.club, '8I');
    assert.equal(row.club_source, 'inferred');
    assert.equal(row.confirmed_club, null, 'an inferred label is not a confirmation');

    db.upsertShot(engine.analyzeShot(raw, { clubOverride: '8I' }));
    assert.equal(db.getShotById(inferred.id).club_source, 'confirmed');
    assert.equal(db.clearConfirmedClub(inferred.id), true);
    const cleared = db.getShotById(inferred.id);
    assert.equal(cleared.confirmed_club, null);
    assert.equal(cleared.club_source, 'guess');
  } finally {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('Wiring: inference never reaches recordConfirmation; UI shows the inferred badge and an undo', () => {
  const root = path.join(__dirname, '..');
  const main = fs.readFileSync(path.join(root, 'main.js'), 'utf8');
  // Only the two branches of the user's Confirm handler (live shot / history row) record training data
  assert.equal((main.match(/engine\.recordConfirmation\(/g) || []).length, 2);
  const confirmStart = main.indexOf("ipcMain.handle('shotlab:confirm-club'");
  const confirmEnd = main.indexOf("ipcMain.handle('shotlab:unconfirm-club'");
  for (const m of main.matchAll(/engine\.recordConfirmation\(/g)) {
    assert.ok(m.index > confirmStart && m.index < confirmEnd, 'recordConfirmation outside the confirm handler');
  }
  const applyFn = main.slice(main.indexOf('function applyClubSequence('), main.indexOf('function countInferredFrom('));
  assert.ok(applyFn.length > 100 && !/recordConfirmation/.test(applyFn));
  assert.match(main.slice(confirmEnd, confirmEnd + 3000), /engine\.removeConfirmation\(/);

  const preload = fs.readFileSync(path.join(root, 'preload.js'), 'utf8');
  assert.match(preload, /unconfirmClub: \(shotId\) => ipcRenderer\.invoke\('shotlab:unconfirm-club'/);
  const html = fs.readFileSync(path.join(root, 'renderer', 'index.html'), 'utf8');
  assert.match(html, /id="btn-unconfirm-club"/);
  const app = fs.readFileSync(path.join(root, 'renderer', 'app.js'), 'utf8');
  assert.match(app, /club-inferred-badge/);
  assert.match(app, /api\.unconfirmClub\(shotId\)/);
});
