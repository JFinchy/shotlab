'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { resolveCompanionRoot, insideSimWatchCheckout } = require('../companionRoot');
const vm = require('node:vm');

const engine = require('../engine');
const { DEMO_SHOTS } = require('../engine/demo_shots');
const { referenceLaunch } = require('../engine/benchmarks');
const svg = require('../renderer/svg');
const charts = require('../renderer/charts');
const challenges = require('../renderer/challenges');

let DatabaseSync = null;
try { ({ DatabaseSync } = require('node:sqlite')); } catch {}

test('Tour Pro benchmark tier grades strictly >= Scratch and has 0.0 SG offset', () => {
  assert.ok(engine.BENCHMARK_TIERS.tour_pro, 'BENCHMARK_TIERS.tour_pro should exist');
  const tourLaunch = referenceLaunch('tour_pro', '7I');
  const legacyTour = referenceLaunch('tour', '7I');
  assert.deepEqual(tourLaunch, legacyTour);

  const demo = DEMO_SHOTS.find((d) => d.id === 'flipping_floater_7i') || DEMO_SHOTS[0];
  const tour = engine.analyzeShot(demo, { clubOverride: '7I', tierId: 'tour_pro' });
  const scratch = engine.analyzeShot(demo, { clubOverride: '7I', tierId: 'scratch' });
  const low = engine.analyzeShot(demo, { clubOverride: '7I', tierId: 'low_hcp' });
  const mid = engine.analyzeShot(demo, { clubOverride: '7I', tierId: 'mid_hcp' });

  assert.equal(tour.scorecard.tierId, 'tour_pro');
  assert.ok(mid.scorecard.score >= low.scorecard.score);
  assert.ok(low.scorecard.score >= scratch.scorecard.score);
  assert.ok(scratch.scorecard.score >= tour.scorecard.score);
  assert.equal(tour.strokesGained.sg, tour.strokesGained.sgPga, 'Tour Pro SG should match PGA baseline (0.0 offset)');
});

test('Analyzed shots include Offline card, goalDelta strings, coupledSignals, and faultCoach', () => {
  const drills = engine.loadDrillsHubData(resolveCompanionRoot()).drills;
  const fat = DEMO_SHOTS.find((d) => d.id === 'fat_pw');
  const analysis = engine.analyzeShot(fat, { clubOverride: 'PW', drills, matType: 'fiberbuilt' });

  const offlineCard = analysis.scorecard.cards.find((c) => c.key === 'offline');
  assert.ok(offlineCard, 'Offline card should exist on scorecard');
  for (const c of analysis.scorecard.cards) {
    assert.ok('goalDelta' in c, `Missing goalDelta on ${c.key}`);
    assert.ok(c.helpKey, `Missing helpKey on ${c.key}`);
  }

  assert.ok(analysis.coupledSignals && Array.isArray(analysis.coupledSignals.cards));
  assert.equal(analysis.coupledSignals.cards.length, 4);
  const turfCard = analysis.coupledSignals.cards.find((c) => c.id === 'turfStrike');
  assert.equal(turfCard.verdict, 'MAT-SAVED FAT RISK');

  const flip = engine.analyzeShot(DEMO_SHOTS.find((d) => d.id === 'flipping_floater_7i'), { clubOverride: '7I', drills });
  const launchCard = flip.coupledSignals.cards.find((c) => c.id === 'launchSpin');
  assert.match(launchCard.verdict, /OVER-LAUNCHED|HIGH LAUNCH/);
  assert.ok(flip.faultCoach && flip.faultCoach.feelsToTry.length > 0);
  assert.ok(flip.faultCoach.recommendedDrills.length > 0);
});

test('SwingDatabase migrates pre-existing v2 table, soft-deletes, restores, trims outliers, and aggregates heatmap/highlights/SG', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shotlab-v5-'));
  const dbPath = path.join(tmpDir, 'swings.sqlite');
  try {
    if (DatabaseSync) {
      // Seed legacy v2 schema without `deleted` column
      const legacy = new DatabaseSync(dbPath);
      legacy.exec(`
        CREATE TABLE shots (
          id TEXT PRIMARY KEY, ts TEXT NOT NULL, session_date TEXT NOT NULL, club TEXT NOT NULL,
          predicted_club TEXT, confirmed_club TEXT, confidence REAL, practice_mode TEXT DEFAULT 'real',
          feel_id TEXT, drill_id TEXT, source TEXT DEFAULT 'live',
          ball_speed REAL, club_speed REAL, smash REAL, vla REAL, hla REAL, total_spin REAL, back_spin REAL, spin_axis REAL,
          aoa REAL, path REAL, face_to_target REAL, face_to_path REAL, est_dyn_loft REAL, est_shaft_lean REAL,
          carry_yds REAL, total_yds REAL, apex_ft REAL, descent_deg REAL, curve_yds REAL, offline_yds REAL,
          shot_shape TEXT, delivery_id TEXT, delivery_name TEXT, strike_location TEXT,
          score INTEGER, sg_shot REAL, left_on_table_yds REAL, clip_dtl TEXT, clip_fo TEXT, is_goto INTEGER DEFAULT 0, raw_json TEXT
        );
      `);
      legacy.close();
    }

    const db = new engine.SwingDatabase(dbPath);
    const makeShot = (idx, carry, clubSpeed, strike = 'center', club = '7I') => {
      const a = engine.analyzeShot({
        ts: new Date(Date.now() - idx * 60000).toISOString(),
        shot_num: idx + 1,
        club,
        ball: { speed: carry * 0.72, vla: 17.5, hla: 0.8, spin: 6500, spin_axis: -2 },
        club_data: clubSpeed ? { speed: clubSpeed, aoa: -4.0, path: 1.5 } : undefined,
      }, { clubOverride: club });
      a.flight.carryYds = carry;
      a.metrics.effectiveCarry = carry;
      if (a.strike) a.strike.location = strike;
      return a;
    };

    const s1 = makeShot(1, 165, 86);
    const s2 = makeShot(2, 166, 86);
    const s3 = makeShot(3, 164, 86);
    const s4 = makeShot(4, 165, 86);
    const outlier = makeShot(5, 85, 86, 'fat'); // wild mishit outlier
    const noClub = makeShot(6, 160, null);
    const drShot = makeShot(7, 255, 98, 'center', 'DR');
    for (const s of [s1, s2, s3, s4, outlier, noClub, drShot]) db.upsertShot(s);

    assert.equal(db.getClubShots({ club: '7I', mode: 'real', days: 30 }).length, 6);
    assert.equal(db.getClubShots({ club: '7I', mode: 'real', days: 30, quality: 'full' }).length, 5);

    // Outlier trim on 7I full-read shots excludes 85y shot
    const trimmed = db.getBagGapping({ mode: 'real', days: 30, quality: 'full', category: 'irons', trimOutliers: true });
    const row7 = trimmed.find((c) => c.club === '7I');
    assert.ok(row7 && row7.outliersTrimmed >= 1 && row7.avgCarry > 160);
    assert.equal(trimmed.find((c) => c.club === 'DR'), undefined, 'category=irons should filter out DR');

    // Soft delete & restore
    assert.equal(db.softDeleteShot(outlier.id), true);
    assert.equal(db.getDeletedCount(), 1);
    assert.equal(db.getClubShots({ club: '7I', mode: 'real', days: 30 }).length, 5);
    assert.equal(db.restoreDeletedShots({ club: '7I' }), 1);
    assert.equal(db.getDeletedCount(), 0);
    assert.equal(db.getClubShots({ club: '7I', mode: 'real', days: 30 }).length, 6);

    const hm = db.getPracticeHeatmap({ days: 91 });
    assert.equal(hm.length, 91);
    assert.ok(hm.some((d) => d.count > 0));
    assert.ok(db.getHighlights({ mode: 'real', days: 30 }).length >= 1);
    const sgCats = db.getSgByCategory({ mode: 'real', days: 30 });
    assert.equal(sgCats.length, 3);
    db.close();
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('computeDispersionStats computes faultLeaks.isFault, twoWayMiss, cruiseSpeedBuckets, and 100%-summed rootCauseAttribution', () => {
  const shots = [
    { id: '1', carry_yds: 252, offline_yds: -12, club_speed: 98, smash: 1.49, aoa: 3.1, path: 2.0, face_to_path: -1.5, sg_shot: 0.25, score: 92, delivery_id: 'tour_sweep', delivery_name: 'Tour Sweep' },
    { id: '2', carry_yds: 254, offline_yds: -8, club_speed: 98, smash: 1.50, aoa: 3.4, path: 1.8, face_to_path: -1.2, sg_shot: 0.29, score: 94, delivery_id: 'tour_sweep', delivery_name: 'Tour Sweep' },
    { id: '3', carry_yds: 225, offline_yds: -28, club_speed: 104, smash: 1.41, aoa: 1.0, path: 3.5, face_to_path: -6.2, sg_shot: -0.55, score: 44, delivery_id: 'low_hook_trap', delivery_name: 'Low Hook Trap' },
    { id: '4', carry_yds: 230, offline_yds: 26, club_speed: 104, smash: 1.40, aoa: -1.2, path: -4.1, face_to_path: 5.5, sg_shot: -0.48, score: 48, delivery_id: 'over_hold', delivery_name: 'Over Hold' },
    { id: '5', carry_yds: 245, offline_yds: 2, club_speed: 96, smash: 1.47, aoa: 2.5, path: 0.5, face_to_path: 0.4, sg_shot: 0.14, score: 85, delivery_id: 'solid_driver', delivery_name: 'Solid Driver' },
  ];
  const stats = engine.computeDispersionStats(shots, { club: 'DR' });
  assert.equal(stats.twoWayMiss.detected, true);
  assert.equal(stats.optimalCruiseMph, 98);
  assert.ok(stats.cruiseSpeedBuckets.length >= 2);
  assert.equal(stats.rootCauseAttribution.reduce((a, x) => a + x.impactPct, 0), 100);
  const sweep = stats.faultLeaks.find((l) => l.deliveryId === 'tour_sweep');
  const hook = stats.faultLeaks.find((l) => l.deliveryId === 'low_hook_trap');
  assert.equal(sweep.isFault, false);
  assert.equal(hook.isFault, true);
});

test('ShotLabSVG 4-type CAD clubface & goal curve render without NaN and preserve LH/low-apex contracts', () => {
  for (const club of ['DR', '4H', '7I', 'SW']) {
    const a = engine.analyzeShot(DEMO_SHOTS[0], { clubOverride: club });
    const rh = svg.renderClubfaceMap(a.strike, a.clubSpec, 'RH');
    const lh = svg.renderClubfaceMap(a.strike, a.clubSpec, 'LH');
    assert.ok(rh.includes('<svg') && !rh.includes('NaN'));
    assert.ok(lh.includes('scale(-1, 1)') && lh.indexOf('>TOE<') < lh.indexOf('>HEEL<'));
  }
  const traj = svg.renderSideTrajectory(
    { carryYds: 165, apexFt: 90, points: [{ x: 0, y: 0 }, { x: 80, y: 90 }, { x: 165, y: 0 }] },
    { totalLeftOnTableYds: 4, ghostPoints: [] },
    'green', [], [],
    { goalFlight: { carryYds: 170, points: [{ x: 0, y: 0 }, { x: 85, y: 95 }, { x: 170, y: 0 }] } }
  );
  assert.ok(traj.includes('#10f296') && !traj.includes('NaN'));
});

test('ShotLabCharts and ShotLabChallenges execute cleanly with 0 NaN', () => {
  const leaksHtml = charts.renderDeliveryFaultsByCost([
    { deliveryId: 'pure_compression', deliveryName: 'Pure Compression', isFault: false, count: 7, pct: 88, avgSg: 0.14, totalSg: 0.98, avgLostYds: 0 },
    { deliveryId: 'flipping_floater', deliveryName: 'Flipping Floater', isFault: true, count: 1, pct: 13, avgSg: -0.48, totalSg: -0.48, avgLostYds: 14 },
  ], { faultsOnly: false });
  assert.ok(leaksHtml.includes('Pure Compression') && leaksHtml.includes('Flipping Floater'));

  const onlyFaults = charts.renderDeliveryFaultsByCost([
    { deliveryId: 'pure_compression', deliveryName: 'Pure Compression', isFault: false, count: 7, pct: 88, avgSg: 0.14, totalSg: 0.98 },
    { deliveryId: 'flipping_floater', deliveryName: 'Flipping Floater', isFault: true, count: 1, pct: 13, avgSg: -0.48, totalSg: -0.48 },
  ], { faultsOnly: true });
  assert.ok(!onlyFaults.includes('Pure Compression') && onlyFaults.includes('Flipping Floater'));

  const spline = charts.renderSmoothSplineSvg([
    { date: '2026-11-18', avgScore: 72, n: 10 },
    { date: '2026-11-20', avgScore: 81, n: 14 },
  ], 'avgScore');
  assert.ok(spline.includes('<svg') && !spline.includes('NaN'));

  const store = challenges.createChallengeStore();
  const demo = engine.analyzeShot(DEMO_SHOTS.find((d) => d.id === 'pure_7i'), { clubOverride: '7I' });
  for (const id of ['combine18', 'shape_caller', 'pressure5', 'course3']) {
    store.setActive(id);
    const res = store.recordShot(demo);
    assert.equal(res.recorded, true);
    assert.ok(store.getObsPayload().score);
  }
});

test('OBS overlay.js renders all 11 widgets (including challenge and verdict) without NaN or undefined', () => {
  const obsJs = fs.readFileSync(path.join(__dirname, '..', 'obs', 'overlay.js'), 'utf8');
  const analyzed = engine.analyzeShot(DEMO_SHOTS[0], { clubOverride: '7I' });
  const widgets = ['hud', 'shape', 'metrics', 'diagnosis', 'compact', 'club', 'tracer', 'dispersion', 'ticker', 'challenge', 'verdict'];

  for (const w of widgets) {
    let renderedHtml = '';
    const listeners = {};
    const rootEl = {
      classList: { add() {}, remove() {}, contains() { return false; } },
      set innerHTML(v) { renderedHtml = String(v); },
      get innerHTML() { return renderedHtml; },
    };
    const ctx = vm.createContext({
      window: {
        location: { search: `?widget=${w}` },
        ShotLabSVG: svg,
        URLSearchParams,
      },
      document: { getElementById: (id) => (id === 'overlay-root' ? rootEl : null) },
      EventSource: function () {
        return { addEventListener(k, fn) { listeners[k] = fn; } };
      },
      fetch: () => Promise.resolve({
        json: () => Promise.resolve({
          shot: analyzed,
          settings: { handedness: 'RH', practiceMode: 'real', obsAutoHideSec: 0 },
          challengeState: { name: '5/5 Pressure Gate', score: '3 / 5', streak: 3, target: 'HLA ±1.5°' },
          sessionTicker: { count: 4, avgScore: 82, avgCarry: 165, avgSg: 0.12, activeClub: '7I' },
          dispersion: engine.computeDispersionStats([analyzed], { club: '7I' }),
        }),
      }),
      URLSearchParams, setTimeout, clearTimeout,
    });
    ctx.window.document = ctx.document;
    vm.runInContext(obsJs, ctx);
    listeners.shot?.({
      data: JSON.stringify({
        shot: analyzed,
        settings: { handedness: 'RH', practiceMode: 'real' },
        challengeState: { name: '5/5 Pressure Gate', score: '3 / 5', streak: 3, target: 'HLA ±1.5°' },
        sessionTicker: { count: 4, avgScore: 82, avgCarry: 165, avgSg: 0.12, activeClub: '7I' },
        dispersion: engine.computeDispersionStats([analyzed], { club: '7I' }),
      }),
    });
    assert.ok(renderedHtml.length > 20, `${w} widget should render HTML`);
    assert.ok(!renderedHtml.includes('NaN') && !renderedHtml.includes('undefined'), `${w} had NaN/undefined`);
  }
});

// ==================== CYCLE 1 REVIEW REGRESSION TESTS ====================

test('OBS challenge SSE state updates flow after initial shot, handle null/XSS, and overlay.css has zero backdrop-filter', () => {
  const obsJs = fs.readFileSync(path.join(__dirname, '..', 'obs', 'overlay.js'), 'utf8');
  const obsCss = fs.readFileSync(path.join(__dirname, '..', 'obs', 'overlay.css'), 'utf8');
  assert.equal(/backdrop-filter\s*:/i.test(obsCss), false, 'obs/overlay.css must not use backdrop-filter');

  const analyzed = engine.analyzeShot(DEMO_SHOTS[0], { clubOverride: '7I' });
  let renderedHtml = '';
  const listeners = {};
  const rootEl = {
    classList: { add() {}, remove() {}, contains() { return false; } },
    set innerHTML(v) { renderedHtml = String(v); },
    get innerHTML() { return renderedHtml; },
  };
  const ctx = vm.createContext({
    window: { location: { search: '?widget=challenge' }, ShotLabSVG: svg, URLSearchParams },
    document: { getElementById: (id) => (id === 'overlay-root' ? rootEl : null) },
    EventSource: function () { return { addEventListener(k, fn) { listeners[k] = fn; } }; },
    fetch: () => Promise.resolve({ json: () => Promise.resolve({}) }),
    URLSearchParams, setTimeout, clearTimeout,
  });
  ctx.window.document = ctx.document;
  vm.runInContext(obsJs, ctx);

  // Initial shot sets lastShotId with 0/5
  listeners.shot({
    data: JSON.stringify({
      shot: analyzed,
      settings: { handedness: 'RH', practiceMode: 'real' },
      challengeState: { name: '5/5 Pressure Gate', score: '0 / 5', streak: 0, target: 'HLA ±1.5°' },
    }),
  });
  assert.ok(renderedHtml.includes('0 / 5'));

  // Subsequent state event (isNewShot = false, same shot.id) must update score & escape XSS
  listeners.state({
    data: JSON.stringify({
      shot: analyzed,
      settings: { handedness: 'RH', practiceMode: 'real' },
      challengeState: { name: '<img src=x onerror=alert(1)>', score: '1 / 5', streak: 1, target: 'HLA ±1.5°' },
    }),
  });
  assert.ok(renderedHtml.includes('1 / 5'), 'OBS challenge widget must apply SSE state updates');
  assert.ok(!renderedHtml.includes('<img src=x'), 'OBS challenge widget must HTML-escape name');

  // Null shot + null challengeState falls back gracefully
  listeners.state({ data: JSON.stringify({ shot: null, challengeState: null, settings: {} }) });
  assert.ok(renderedHtml.includes('5/5 Pressure Gate') && renderedHtml.includes('0 / 5'));
  assert.ok(!renderedHtml.includes('NaN') && !renderedHtml.includes('undefined'));
});

test('Prototype keys (constructor/toString) and invalid category never crash engine or SwingDatabase', () => {
  const demo = DEMO_SHOTS[0];
  const analyzed = engine.analyzeShot(demo, { clubOverride: '7I', tierId: 'constructor' });
  assert.equal(analyzed.scorecard.tierId, 'low_hcp');
  assert.equal(referenceLaunch('constructor', 'toString'), null);

  const sg = engine.computeShotStrokesGained({
    clubSpec: engine.getClubSpec('7I'),
    carryYds: 165,
    totalYds: 172,
    offlineYds: 3,
    tierId: 'constructor',
  });
  assert.equal(typeof sg.sg, 'number');

  const db = new engine.SwingDatabase(':memory:');
  db.upsertShot(analyzed);
  const bag = db.getBagGapping({ category: 'toString' });
  assert.equal(bag.length, engine.CLUB_ORDER.length);
  db.close();
});

test('SwingDatabase soft-delete stays excluded across all queries and survives JSON-fallback re-upsert', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shotlab-del-'));
  try {
    const db = new engine.SwingDatabase(path.join(tmpDir, 'fallback.sqlite'));
    // Force JSON-fallback code path explicitly
    db.close();
    db.db = null;
    db.backend = 'json-fallback';
    db._fallbackFile = path.join(tmpDir, 'fallback.json');

    const a = engine.analyzeShot(DEMO_SHOTS.find((d) => d.id === 'pure_7i'), { clubOverride: '7I' });
    a.clipDtl = '2026-11-21_DTL.mp4';
    db.upsertShot(a, { source: 'live', clip: a.clipDtl });
    assert.equal(db.softDeleteShot(a.id), true);
    assert.equal(db.isDeleted(a.id), true);

    // Re-upserting on bridge reconnect must NOT resurrect deleted shot in JSON fallback
    db.upsertShot(a, { source: 'simwatch_history' });
    assert.equal(db.isDeleted(a.id), true);
    assert.equal(db.getDeletedCount(), 1);
    assert.equal(db.getShotById(a.id), null);
    assert.equal(db.markGoTo(a.id, true), false);
    assert.equal(db.getSummary().totalShots, 0);
    assert.equal(db.getBestShotForClub('7I'), null);
    assert.equal(db.getHighlights({ mode: 'real', days: 30 }).length, 0);
    assert.equal(db.getClubPatterns({ club: '7I', mode: 'real', days: 30 }).n, 0);
    assert.equal(db.getSessionTrends({ club: '7I', mode: 'real', days: 30 }).length, 0);
    assert.equal(db.getFeelComparison({ club: '7I', mode: 'real', days: 30 }).length, 0);
    assert.equal(db.getFatigueCurve({ mode: 'real', days: 30 }).every((b) => b.n === 0), true);
    assert.equal(db.getSgByCategory({ mode: 'real', days: 30 }).every((c) => c.n === 0), true);
    assert.equal(db.getPracticeHeatmap({ days: 7 }).every((d) => d.count === 0), true);
    assert.equal(db.getBagGapping({ mode: 'real', days: 30 }).find((c) => c.club === '7I').n, 0);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('getBagGapping trimOutliers handles carry<=0 toppers and MAD=0 identically without discarding real swings', () => {
  const db = new engine.SwingDatabase(':memory:');
  const makeCarry = (idx, carry) => {
    const a = engine.analyzeShot({
      ts: new Date(Date.now() - idx * 60000).toISOString(),
      shot_num: idx + 1,
      club: '7I',
      ball: { speed: 118, vla: 17, hla: 0.5, spin: 6400, spin_axis: -2, carry },
      club_data: { speed: 86, aoa: -4, path: 1.5 },
    }, { clubOverride: '7I' });
    a.metrics.effectiveCarry = carry;
    a.flight.carryYds = carry;
    db.upsertShot(a);
  };
  makeCarry(1, 165);
  makeCarry(2, 165);
  makeCarry(3, 0);
  makeCarry(4, 0);
  makeCarry(5, 0);
  const res = db.getBagGapping({ mode: 'real', days: 30, trimOutliers: true });
  const row7 = res.find((c) => c.club === '7I');
  assert.equal(row7.n, 2);
  assert.equal(row7.avgCarry, 165);
  assert.equal(row7.outliersTrimmed, 3);
  db.close();
});

test('Measured ball.carry propagates to coupledSignals, and no-club / missing-ball / almost / sore modes remain honest', () => {
  const drills = engine.loadDrillsHubData(resolveCompanionRoot()).drills;
  const measuredShot = engine.analyzeShot({
    ts: '2026-11-21T20:00:00Z',
    shot_num: 1,
    club: '7I',
    ball: { speed: 115, vla: 18, hla: 0.5, spin: 6800, spin_axis: -1, carry: 150 },
    club_data: { speed: 86, aoa: -4.2, path: 1.4 },
  }, { clubOverride: '7I', drills });
  const speedCard = measuredShot.coupledSignals.cards.find((c) => c.id === 'speedEfficiency');
  assert.equal(speedCard.rows.find((r) => r.label === 'Actual Carry').value, '150 yds');

  // Missing club data + missing VLA: shaftLean ungraded, launchSpin partial
  const partialBallOnly = engine.analyzeShot({
    ts: '2026-11-21T20:02:00Z',
    shot_num: 2,
    club: 'DR',
    ball: { speed: 152, hla: 0.2, spin_axis: 22 },
  }, { clubOverride: 'DR', drills });
  const leanCard = partialBallOnly.scorecard.cards.find((c) => c.key === 'shaftLean');
  assert.equal(leanCard.source, 'missing');
  assert.equal(leanCard.grade, 'neutral');
  assert.equal(partialBallOnly.coupledSignals.cards.find((c) => c.id === 'launchSpin').severity, 'neutral');
  assert.equal(partialBallOnly.coupledSignals.cards.find((c) => c.id === 'dplaneShape').severity, 'red');

  // Almost (Kids-Asleep) + no club read + foam_na SVG
  const almostNoClub = engine.analyzeShot({
    ts: '2026-11-21T20:04:00Z',
    shot_num: 3,
    club: '7I',
    ball: { speed: 58, vla: 22, hla: 2.3, spin: 3100 },
  }, { clubOverride: '7I', practiceMode: 'almost', drills });
  assert.equal(almostNoClub.coupledSignals.cards.find((c) => c.id === 'turfStrike').rows[0].value, '—');
  assert.equal(almostNoClub.coupledSignals.cards.find((c) => c.id === 'dplaneShape').severity, 'yellow');
  assert.ok(!almostNoClub.faultCoach.likelyCauses.some((c) => /Face strike inference paused/i.test(c)));
  const foamSvg = svg.renderClubfaceMap(almostNoClub.strike, almostNoClub.clubSpec, 'LH');
  assert.ok(foamSvg.includes('QUIET') && !foamSvg.includes('_spot'));

  // Gym-Sore explanation distinct from foam balls
  const soreShot = engine.analyzeShot(DEMO_SHOTS[0], { clubOverride: '7I', practiceMode: 'sore' });
  assert.match(soreShot.strokesGained.explanation, /Gym-Sore/i);
});

test('External diagnoseCoupledSignals respects LH handedness on stripped dplane & computeDispersionStats handles empty/mixed SG', () => {
  const lhHook = engine.analyzeShot({
    ts: '2026-11-21T20:10:00Z',
    shot_num: 1,
    club: 'DR',
    ball: { speed: 158, vla: 9.5, hla: 2.5, spin: 1900, spin_axis: 18 },
    club_data: { speed: 105, aoa: 2.0, path: -2.0 },
  }, { clubOverride: 'DR', handedness: 'LH' });
  const extCoupled = engine.diagnoseCoupledSignals(
    lhHook.metrics, lhHook.flight, lhHook.dplane, lhHook.delivery, lhHook.strike,
    engine.getClubSpec('DR'), lhHook.potential, { practiceMode: 'real', handedness: 'LH' }
  );
  assert.equal(extCoupled.cards.find((c) => c.id === 'dplaneShape').verdict, 'SNAP-HOOK / OVER-DRAW TRAP');

  const emptyDisp = engine.computeDispersionStats([], { club: '7I' });
  assert.ok(Array.isArray(emptyDisp.cruiseSpeedBuckets) && Array.isArray(emptyDisp.rootCauseAttribution));
  assert.equal(emptyDisp.twoWayMiss.detected, false);

  const almostStats = engine.computeDispersionStats([
    { id: '1', carry_yds: 90, offline_yds: 1, club_speed: 86, score: 82 },
    { id: '2', carry_yds: 92, offline_yds: 2, club_speed: 86, score: 85 },
  ], { club: '7I' });
  assert.equal(almostStats.cruiseSpeedBuckets[0].bigMissPct, null);
  assert.equal(almostStats.rootCauseAttribution.length, 0, 'Do not fabricate 25% bars with <3 club-read samples');
});

test('ShotLabChallenges, drillsBridge reverse fault mapping, and charts.METRIC_HELP.sg work cleanly', () => {
  assert.ok(charts.METRIC_HELP.sg && charts.METRIC_HELP.sg.title.includes('Strokes Gained'));
  const hub = engine.loadDrillsHubData(resolveCompanionRoot());
  assert.ok(hub.faultToDrillIds && Array.isArray(hub.faultToDrillIds.flipping_floater));
  assert.ok(hub.drills.some((d) => Array.isArray(d.shotlabFaultIds) && d.shotlabFaultIds.includes('flipping_floater')));

  const store = challenges.createChallengeStore();
  // Reject non-finite flight metrics
  assert.equal(store.recordShot({ metrics: { effectiveCarry: null }, flight: { carryYds: null, offlineYds: null }, shotShape: {} }).recorded, false);

  const good7 = engine.analyzeShot(DEMO_SHOTS.find((d) => d.id === 'pure_7i'), { clubOverride: '7I' });
  // combine18 stops at 18 shots
  store.setActive('combine18');
  for (let i = 0; i < 18; i += 1) assert.equal(store.recordShot(good7).recorded, true);
  assert.equal(store.recordShot(good7).done, true);

  // wedge21 stops at 21 points and resets clean
  store.setActive('wedge21');
  const pinShot = { metrics: { effectiveCarry: 75, hla: 0, path: 0, smash: 1.3 }, flight: { carryYds: 75, offlineYds: 0 }, shotShape: { name: 'Straight' } };
  for (let i = 0; i < 6; i += 1) {
    const nxtPin = [75, 90, 105, 85, 115, 95][i];
    pinShot.metrics.effectiveCarry = nxtPin;
    pinShot.flight.carryYds = nxtPin;
    const r = store.recordShot(pinShot);
    if (store.state.wedgePoints >= 21) break;
    assert.equal(r.recorded, true);
  }
  assert.equal(store.state.wedgePoints, 21);
  assert.equal(store.recordShot(pinShot).done, true);

  // iron_ladder resets streak on miss and does not bleed streak to combine18
  store.setActive('iron_ladder');
  store.state.ladderStreak = 2;
  store.recordShot(good7); // 168 vs 135 -> miss
  assert.equal(store.state.ladderStreak, 0);
  store.state.ladderStreak = 3;
  store.setActive('combine18');
  assert.equal(store.getObsPayload().streak, 0);

  // course3 completion guard + setBests
  store.setActive('course3');
  for (let i = 0; i < 5; i += 1) store.recordShot(good7);
  assert.equal(store.state.course.stage, 'done');
  assert.equal(store.recordShot(good7).done, true);
  store.setBests({ pressure5: 4 });
  assert.equal(store.state.bests.pressure5, 4);
});

// ==================== CYCLE 2 REVIEW REGRESSION TESTS ====================

test('Cycle 2: prototype keys blocked in normalizeClubCode, recommendDrillsForFault, and buildFaultCoach', () => {
  const drills = engine.loadDrillsHubData(resolveCompanionRoot()).drills;
  assert.equal(engine.normalizeClubCode('constructor'), null);
  assert.equal(engine.normalizeClubCode('toString'), null);
  assert.deepEqual(engine.recommendDrillsForFault('constructor', drills), []);
  assert.doesNotThrow(() => {
    const fc = engine.buildFaultCoach({ id: 'constructor', cues: [] }, null, null, {}, engine.getClubSpec('7I'), drills, 'real');
    assert.equal(fc.faultKey, null);
  });
});

test('Cycle 2: SwingDatabase preserves confirmed club & derived metrics across SQLite and JSON-fallback unconfirmed re-upserts', () => {
  const rawBase = {
    ts: '2026-11-22T01:00:00Z',
    shot_num: 1,
    ball: { speed: 118, vla: 17.5, hla: 0.4, spin: 6400, spin_axis: -2 },
    club_data: { speed: 86, aoa: -4.2, path: 1.5 },
  };
  const confirmed = engine.analyzeShot({ ...rawBase, confirmed_club: '7I' }, { clubOverride: '7I' });
  const unconfirmed6I = engine.analyzeShot({ ...rawBase, club: '6I' }, {});
  unconfirmed6I.confirmedClub = null;
  unconfirmed6I.activeClub = '6I';

  // 1. SQLite path
  const db = new engine.SwingDatabase(':memory:');
  db.upsertShot(confirmed);
  const before = db.getShotById(confirmed.id);
  db.upsertShot(unconfirmed6I, { source: 'simwatch_history' });
  const after = db.getShotById(confirmed.id);
  assert.equal(after.club, '7I');
  assert.equal(after.confirmed_club, '7I');
  assert.equal(after.est_shaft_lean, before.est_shaft_lean);
  assert.equal(after.score, before.score);
  assert.equal(after.sg_shot, before.sg_shot);
  assert.equal(after.delivery_id, before.delivery_id);
  assert.equal(after.raw_json, before.raw_json);
  db.close();

  // 2. JSON-fallback path
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shotlab-c2-fb-'));
  try {
    const fb = new engine.SwingDatabase(path.join(tmpDir, 'fb.sqlite'));
    fb.close();
    fb.db = null;
    fb.backend = 'json-fallback';
    fb._fallbackFile = path.join(tmpDir, 'fb.json');
    fb.upsertShot(confirmed);
    const fbBefore = fb.getShotById(confirmed.id);
    fb.upsertShot(unconfirmed6I, { source: 'simwatch_history' });
    const fbAfter = fb.getShotById(confirmed.id);
    assert.equal(fbAfter.club, '7I');
    assert.equal(fbAfter.confirmed_club, '7I');
    assert.equal(fbAfter.est_shaft_lean, fbBefore.est_shaft_lean);
    assert.equal(fbAfter.score, fbBefore.score);
    assert.equal(fbAfter.sg_shot, fbBefore.sg_shot);
    assert.equal(fbAfter.delivery_id, fbBefore.delivery_id);
    assert.equal(fbAfter.raw_json, fbBefore.raw_json);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Cycle 2: diagnoseCoupledSignals & scorecard handle flyer, worm-burner, slow chip, missing ball data, curve-only, and possible=0', () => {
  // 1. Low spin flyer (normal VLA, spin far below 7I window)
  const flyer = engine.analyzeShot({
    ts: '2026-11-22T02:00:00Z',
    club: '7I',
    ball: { speed: 120, vla: 16.5, hla: 0.2, spin: 3800, spin_axis: -1 },
    club_data: { speed: 87, aoa: -4.0, path: 1.0 },
  }, { clubOverride: '7I' });
  const flyerLaunch = flyer.coupledSignals.cards.find((c) => c.id === 'launchSpin');
  assert.equal(flyerLaunch.verdict, 'LOW SPIN FLYER');
  assert.equal(flyerLaunch.severity, 'yellow');

  // 2. Topped worm-burner (vla=0, carry=0)
  const worm = engine.analyzeShot({
    ts: '2026-11-22T02:02:00Z',
    club: '7I',
    ball: { speed: 70, vla: 0, hla: 0, spin: 1200, spin_axis: 0, carry: 0 },
    club_data: { speed: 84, aoa: -6.5, path: 0 },
  }, { clubOverride: '7I' });
  const wormLaunch = worm.coupledSignals.cards.find((c) => c.id === 'launchSpin');
  assert.equal(wormLaunch.verdict, 'TOPPED / WORM-BURNER');
  assert.equal(wormLaunch.severity, 'red');
  assert.equal(worm.coupledSignals.turfCarryRange, null, '0-carry topper must not produce turfCarryRange > carry');
  const wormOff = worm.scorecard.cards.find((c) => c.key === 'offline');
  const wormDesc = worm.scorecard.cards.find((c) => c.key === 'descent');
  assert.equal(wormOff.grade, 'neutral');
  assert.equal(wormOff.value, '—');
  assert.equal(wormDesc.grade, 'neutral');
  assert.equal(wormDesc.value, '—');

  // 3. Slow chip (clubRead=true, smash=null)
  const chipCoupled = engine.diagnoseCoupledSignals(
    { clubRead: true, vla: 30, backSpin: 6500, totalSpin: 6500, smash: null, clubSpeed: null, aoa: -3.0, path: 0.5, hla: 0.4, spinAxis: 0.2, effectiveCarry: 25 },
    { carryYds: 25, apexFt: 18, descentAngleDeg: 45, curveYds: 0, offlineYds: 0.2 },
    { faceToPath: -0.2, _rh: { faceToPath: -0.2 } },
    null,
    { location: 'center', label: 'Center', severity: 'green' },
    engine.getClubSpec('SW'),
    { actualCarryYds: 25, maxCarryAtSpeedYds: 25, totalLeftOnTableYds: 0 },
    { practiceMode: 'real' }
  );
  assert.equal(chipCoupled.cards.find((c) => c.id === 'turfStrike').verdict, 'SHORT GAME / CHIP');
  assert.equal(chipCoupled.cards.find((c) => c.id === 'turfStrike').severity, 'neutral');
  assert.doesNotMatch(chipCoupled.cards.find((c) => c.id === 'speedEfficiency').takeaway, /add 1-dot sticker/i);

  // 4. Missing ball & club data -> PARTIAL FLIGHT DATA
  const partialCoupled = engine.diagnoseCoupledSignals(
    { clubRead: false, vla: null, backSpin: null, totalSpin: null, smash: null, clubSpeed: null, aoa: null, path: null, hla: null, spinAxis: null, effectiveCarry: 0 },
    { carryYds: 0, apexFt: 0, descentAngleDeg: 0, curveYds: 0, offlineYds: 0 },
    null,
    null,
    null,
    engine.getClubSpec('7I'),
    null,
    { practiceMode: 'real' }
  );
  const effPartial = partialCoupled.cards.find((c) => c.id === 'speedEfficiency');
  assert.equal(effPartial.verdict, 'PARTIAL FLIGHT DATA');
  assert.equal(effPartial.severity, 'neutral');

  // 5. Ball-only curve with hla=0, spinAxis=+10 cites spin axis, not +0.0° HLA (axis 10: a moderate curve,
  //    clear of the 18 yd "severe" threshold whatever the flight model's exact curve)
  const curveOnly = engine.analyzeShot({
    ts: '2026-11-22T02:04:00Z',
    club: '7I',
    ball: { speed: 118, vla: 17, hla: 0, spin: 6400, spin_axis: 10 },
  }, { clubOverride: '7I' });
  const curveTakeaway = curveOnly.coupledSignals.cards.find((c) => c.id === 'dplaneShape').takeaway;
  assert.match(curveTakeaway, /10\.0° spin axis/i);
  assert.doesNotMatch(curveTakeaway, /\+0\.0° HLA/);

  // 6. Scorecard possible === 0 -> score: null, overallGrade: 'neutral'
  const zeroGraded = engine.analyzeShot({
    ts: '2026-11-22T02:06:00Z',
    club: '7I',
    ball: { speed: 55, vla: 20, spin: 2800 },
  }, { clubOverride: '7I', practiceMode: 'almost' });
  assert.equal(zeroGraded.scorecard.score, null);
  assert.equal(zeroGraded.scorecard.overallGrade, 'neutral');
});

test('Cycle 2: Bag trimOutliers MAD=0 & single airborne with toppers, Tour Pro strict boundary, and attribution descending sum', () => {
  const db = new engine.SwingDatabase(':memory:');
  const seedCarry = (idx, club, carry) => {
    const a = engine.analyzeShot({
      ts: new Date(Date.now() - idx * 60000).toISOString(),
      shot_num: idx + 1,
      club,
      ball: { speed: carry > 0 ? 118 : 40, vla: carry > 0 ? 17 : 1, hla: 0, spin: 6400, spin_axis: 0, carry },
      club_data: { speed: 86, aoa: -4, path: 1.0 },
    }, { clubOverride: club });
    a.metrics.effectiveCarry = carry;
    a.flight.carryYds = carry;
    db.upsertShot(a);
  };

  // 4 identical 165y carries + 1 outlier (MAD=0)
  for (let i = 1; i <= 4; i += 1) seedCarry(i, '7I', 165);
  seedCarry(5, '7I', 90);

  // 1 airborne (140y) + 3 toppers (0y)
  seedCarry(10, '9I', 140);
  seedCarry(11, '9I', 0);
  seedCarry(12, '9I', 0);
  seedCarry(13, '9I', 0);

  const bag = db.getBagGapping({ mode: 'real', days: 30, trimOutliers: true });
  const row7 = bag.find((c) => c.club === '7I');
  const row9 = bag.find((c) => c.club === '9I');
  assert.equal(row7.n, 4);
  assert.equal(row7.avgCarry, 165);
  assert.equal(row7.outliersTrimmed, 1);
  assert.equal(row9.n, 1);
  assert.equal(row9.avgCarry, 140);
  assert.equal(row9.outliersTrimmed, 3);
  db.close();

  // Tour Pro strictly < Scratch on boundary smash (1.344: green for Scratch, yellow for Tour Pro)
  const boundaryRaw = {
    ts: '2026-11-22T03:00:00Z',
    club: '7I',
    ball: { speed: 115.6, vla: 17.5, hla: 0.4, spin: 6500, spin_axis: -1.5 },
    club_data: { speed: 86.0, aoa: -4.2, path: 1.0 },
  };
  const tour = engine.analyzeShot(boundaryRaw, { clubOverride: '7I', tierId: 'tour_pro' });
  const scratch = engine.analyzeShot(boundaryRaw, { clubOverride: '7I', tierId: 'scratch' });
  assert.ok(scratch.scorecard.score > tour.scorecard.score, `Expected scratch (${scratch.scorecard.score}) > tour_pro (${tour.scorecard.score})`);

  // Attribution descending sort & exact 100 sum on equal weights
  const tiedDisp = engine.computeDispersionStats([
    { id: '1', carry_yds: 165, offline_yds: 0, smash: 1.36, path: 1, face_to_path: 1, aoa: -4, sg_shot: 0.1, score: 85 },
    { id: '2', carry_yds: 165, offline_yds: 0, smash: 1.36, path: 1, face_to_path: 1, aoa: -4, sg_shot: 0.1, score: 85 },
    { id: '3', carry_yds: 165, offline_yds: 0, smash: 1.36, path: 1, face_to_path: 1, aoa: -4, sg_shot: 0.1, score: 85 },
    { id: '4', carry_yds: 165, offline_yds: 0, smash: 1.36, path: 1, face_to_path: 1, aoa: -4, sg_shot: 0.1, score: 85 },
  ], { club: '7I' });
  const attr = tiedDisp.rootCauseAttribution;
  assert.equal(attr.reduce((a, x) => a + x.impactPct, 0), 100);
  for (let i = 0; i < attr.length - 1; i += 1) {
    assert.ok(attr[i].impactPct >= attr[i + 1].impactPct, `Attribution not descending at ${i}: ${attr[i].impactPct} < ${attr[i + 1].impactPct}`);
  }
});

test('Cycle 2: OBS overlay.js auto-hide off un-fades, re-analysis carry updates, and challenge ignores unrelated settings', () => {
  const obsJs = fs.readFileSync(path.join(__dirname, '..', 'obs', 'overlay.js'), 'utf8');
  const analyzed = engine.analyzeShot(DEMO_SHOTS[0], { clubOverride: '7I' });

  // 1. HUD widget: autoHide >0 -> 0 un-fades + carry re-analysis re-renders
  const classSet = new Set();
  let renderedHtml = '';
  const listeners = {};
  const rootEl = {
    classList: {
      add: (c) => classSet.add(c),
      remove: (c) => classSet.delete(c),
      contains: (c) => classSet.has(c),
    },
    set innerHTML(v) { renderedHtml = String(v); },
    get innerHTML() { return renderedHtml; },
  };
  let fakeTimerId = 0;
  const timers = new Map();
  const hudCtx = vm.createContext({
    window: { location: { search: '?widget=hud' }, ShotLabSVG: svg, URLSearchParams },
    document: { getElementById: (id) => (id === 'overlay-root' ? rootEl : null) },
    EventSource: function () { return { addEventListener(k, fn) { listeners[k] = fn; } }; },
    fetch: () => Promise.resolve({ json: () => Promise.resolve({}) }),
    URLSearchParams,
    setTimeout: (fn) => { const id = ++fakeTimerId; timers.set(id, fn); return id; },
    clearTimeout: (id) => { timers.delete(id); },
  });
  hudCtx.window.document = hudCtx.document;
  vm.runInContext(obsJs, hudCtx);

  listeners.shot({ data: JSON.stringify({ shot: analyzed, settings: { handedness: 'RH', practiceMode: 'real', obsAutoHideSec: 5 } }) });
  assert.equal(timers.size, 1);
  // Trigger fade-out timer
  for (const fn of timers.values()) fn();
  assert.equal(classSet.has('fade-out'), true);

  // Setting obsAutoHideSec -> 0 on same shot un-fades immediately
  listeners.state({ data: JSON.stringify({ shot: analyzed, settings: { handedness: 'RH', practiceMode: 'real', obsAutoHideSec: 0 } }) });
  assert.equal(classSet.has('fade-out'), false);

  // Re-analysis changing effectiveCarry with same shot.id & score re-renders updated carry
  const higherAlt = JSON.parse(JSON.stringify(analyzed));
  higherAlt.metrics.effectiveCarry = analyzed.metrics.effectiveCarry + 14;
  const carryCard = higherAlt.scorecard.cards.find((c) => c.key === 'carry');
  if (carryCard) carryCard.value = String(Math.round(higherAlt.metrics.effectiveCarry));
  listeners.state({ data: JSON.stringify({ shot: higherAlt, settings: { handedness: 'RH', practiceMode: 'real', obsAutoHideSec: 0 } }) });
  assert.ok(renderedHtml.includes(String(Math.round(higherAlt.metrics.effectiveCarry))));

  // 2. Challenge widget does NOT pulse-in when unrelated setting changes
  let chHtml = '';
  const chListeners = {};
  const chRoot = {
    classList: { add() {}, remove() {}, contains() { return false; } },
    set innerHTML(v) { chHtml = String(v); },
    get innerHTML() { return chHtml; },
  };
  const chCtx = vm.createContext({
    window: { location: { search: '?widget=challenge' }, ShotLabSVG: svg, URLSearchParams },
    document: { getElementById: (id) => (id === 'overlay-root' ? chRoot : null) },
    EventSource: function () { return { addEventListener(k, fn) { chListeners[k] = fn; } }; },
    fetch: () => Promise.resolve({ json: () => Promise.resolve({}) }),
    URLSearchParams, setTimeout, clearTimeout,
  });
  chCtx.window.document = chCtx.document;
  vm.runInContext(obsJs, chCtx);
  const chalState = { name: '5/5 Pressure Gate', score: '2 / 5', streak: 2, target: 'Start Line ±1.5°' };
  chListeners.shot({ data: JSON.stringify({ shot: analyzed, settings: { tierId: 'low_hcp' }, challengeState: chalState }) });
  assert.ok(chHtml.includes('pulse-in'));
  chListeners.state({ data: JSON.stringify({ shot: analyzed, settings: { tierId: 'scratch' }, challengeState: chalState }) });
  assert.equal(chHtml.includes('pulse-in'), false, 'Changing unrelated setting must not pulse challenge widget');
});

test('Cycle 2: SVG LH shot-shape goal mirrors RH and Challenges preserve pressure5 bests & null-gate streaks', () => {
  const rh = svg.renderShotShapeIcon({ hlaDeg: 0, curveYds: -4, offlineYds: -3, carryYds: 165, severity: 'green' }, { intendedShape: 'draw', handedness: 'RH' });
  const lh = svg.renderShotShapeIcon({ hlaDeg: 0, curveYds: 4, offlineYds: 3, carryYds: 165, severity: 'green' }, { intendedShape: 'draw', handedness: 'LH' });
  assert.ok(rh.includes('#10f296') && lh.includes('#10f296'));
  const goalPathRe = /<path d="([^"]+)" fill="none" stroke="#10f296"/;
  const rhD = rh.match(goalPathRe)?.[1];
  const lhD = lh.match(goalPathRe)?.[1];
  assert.ok(rhD && lhD && rhD !== lhD, `Expected RH (${rhD}) and LH (${lhD}) dotted goal curves to mirror`);

  const store = challenges.createChallengeStore();
  store.setBests({ pressure5: 3 });
  store.setActive('pressure5');
  const nullGateShot = { metrics: { hla: null, path: 0, smash: 1.38 }, flight: { carryYds: 165, offlineYds: 1 }, shotShape: { name: 'Straight' } };
  const passGateShot = { metrics: { hla: 0.4, path: 0.5, smash: 1.38 }, flight: { carryYds: 165, offlineYds: 1 }, shotShape: { name: 'Straight' } };

  for (let i = 0; i < 4; i += 1) assert.equal(store.recordShot(passGateShot).recorded, true);
  assert.equal(store.state.pressure.streak, 4);
  const missStickerRes = store.recordShot(nullGateShot);
  assert.equal(missStickerRes.recorded, false);
  assert.equal(missStickerRes.bestsChanged, false);
  assert.equal(store.state.pressure.streak, 4, 'Missing HLA must preserve 4/5 streak');

  const clearRes = store.recordShot(passGateShot);
  assert.equal(clearRes.recorded, true);
  assert.equal(store.state.bests.pressure5, 3, 'Must preserve higher persisted pressure5 best');
  assert.equal(clearRes.bestsChanged, false);

  store.setActive('shape_caller');
  assert.equal(store.getObsPayload().score, '0/0 hit');
  // Advance Draw (idx 0) and Fade (idx 1) to reach Straight (idx 2)
  store.recordShot(passGateShot);
  store.recordShot(passGateShot);
  const wildStraight = { metrics: { hla: -4, path: 2, smash: 1.35 }, flight: { carryYds: 165, offlineYds: 2, curveYds: 18 }, shotShape: { name: 'Double Cross' } };
  assert.equal(store.recordShot(wildStraight).pass, false, 'Straight challenge must fail high-curve shot');
});

test('Mind & Flow: Drills Hub bridge metadata, audio breath pacer, Process 9 & difficulty scaling, charts correlation, and studio sanitization', () => {
  const repoRoot = resolveCompanionRoot();
  const hub = engine.loadDrillsHubData(repoRoot);
  const mindDrills = hub.drills.filter((d) => d.section === 'Mind & Sensory Warmup');
  assert.equal(mindDrills.length, 7);
  for (const d of mindDrills) {
    assert.equal(d.swingPhase, 'mental-tempo');
    assert.ok(d.duration && d.reps && Array.isArray(d.instructions) && d.instructions.length >= 4);
  }

  // 1. Audio Breath Pacer (visual-only default, matches mindState, prototype-safe)
  const audio = require('../renderer/audio');
  assert.ok(audio.BREATH_PROTOCOLS.sigh && audio.BREATH_PROTOCOLS.box && audio.BREATH_PROTOCOLS.coherent && audio.BREATH_PROTOCOLS.energize);
  assert.equal(audio.protocolForMindState('wired').id, 'sigh');
  assert.equal(audio.protocolForMindState('scattered').id, 'box');
  assert.equal(audio.protocolForMindState('locked').id, 'coherent');
  assert.equal(audio.protocolForMindState('flat').id, 'energize');
  assert.equal(audio.protocolForMindState('__proto__').id, 'coherent');
  assert.equal(audio.protocolForMindState('constructor').id, 'coherent');
  const ticks = [];
  audio.startBreathPacer('sigh', (t) => ticks.push(t), { audio: false, cycles: 1 });
  assert.equal(audio.isBreathPacerRunning(), true);
  assert.ok(ticks.length >= 1 && ticks[0].phase.includes('Inhale'));
  audio.stopBreathPacer();
  assert.equal(audio.isBreathPacerRunning(), false);

  // 2. Challenges: Process 9, Flow-Channel difficulty scaling & reset safety
  assert.equal(challenges.CHALLENGE_DEFS.length, 8);
  const cStore = challenges.createChallengeStore();
  assert.equal(cStore.getToleranceScale(), 1.0);
  cStore.setDifficulty('auto_flow', { width80Yds: 42, depth80Yds: 18 });
  assert.ok(cStore.getToleranceScale() > 1.1 && cStore.getToleranceScale() <= 1.55);
  cStore.setDifficulty('stretch_4', { width80Yds: 28, depth80Yds: 14 });
  const stretchStart = cStore.getToleranceScale();
  cStore.setActive('process9');
  const straightShot = { metrics: { effectiveCarry: 165, hla: 0.2, path: 0.5, smash: 1.38 }, flight: { carryYds: 165, offlineYds: 3 }, shotShape: { name: 'Straight' } };
  for (let i = 0; i < 3; i += 1) {
    const r = cStore.recordShot(straightShot);
    assert.equal(r.recorded, true);
    assert.equal(r.pass, true);
    assert.equal(cStore.markProcessCommitment(true).updated, true);
  }
  assert.equal(cStore.state.process9.shots, 3);
  assert.equal(cStore.state.process9.committedCount, 3);
  assert.ok(cStore.getToleranceScale() < stretchStart, '3 consecutive passes in stretch_4 should tighten tolerance ~4%');
  assert.ok(cStore.getObsPayload().score.includes('3+3'));
  // Zero-carry topper must fail process9 even at 0 offline
  const topper = { metrics: { effectiveCarry: 0, hla: 0, path: 0, smash: 0 }, flight: { carryYds: 0, offlineYds: 0 }, shotShape: { name: 'Straight' } };
  assert.equal(cStore.recordShot(topper).pass, false);
  // resetActive restores stretchMult & streak
  cStore.resetActive();
  assert.equal(cStore.state.stretchMult, 1.0);
  assert.equal(cStore.state.recentPassStreak, 0);
  // Completing all 9 and marking commitment on #9 updates bests.process9
  for (let i = 0; i < 9; i += 1) {
    cStore.recordShot(straightShot);
    if (i < 8) cStore.markProcessCommitment(true);
  }
  const finalCommit = cStore.markProcessCommitment(true);
  assert.equal(finalCommit.updated, true);
  assert.equal(finalCommit.bestsChanged, true);
  assert.equal(finalCommit.bests.process9, 18);

  // 3. Charts: Flow & Warmup correlation with null/malformed safety
  const sampleLogs = [
    { id: '1', date: '2026-11-21', warmupDone: true, mindState: 'locked', flowRating: 5, processRating: 5, avgScore: 88, avgSg: 0.22 },
    { id: '2', date: '2026-11-22', warmupDone: false, mindState: 'wired', flowRating: 2, processRating: 2, avgScore: 68, avgSg: -0.35 },
    { id: '3', date: '2026-11-23', warmupDone: true, mindState: 'locked', flowRating: null, processRating: 4, avgScore: 84, avgSg: 0.1 },
  ];
  const corr = charts.computeFlowCorrelation(sampleLogs);
  assert.equal(corr.warmedUp.avgScore, 86);
  assert.equal(corr.cold.avgScore, 68);
  assert.equal(corr.highFlow.avgSg, 0.22);
  assert.equal(corr.lowFlow.n, 1, 'Null flowRating entries must not be classified as Busy Mind (1-3/5)');
  const corrHtml = charts.renderFlowCorrelationHtml([null, undefined, ...sampleLogs]);
  assert.ok(corrHtml.includes('Mind Warmed Up') && !corrHtml.includes('NaN') && !corrHtml.includes('undefined'));
  assert.ok(charts.renderFlowCorrelationHtml([]).includes('No Flow'));

  // 4. Studio sanitization in shotlab/main.js (legacy state migration + bounds + prototype safety)
  const mainSrc = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  const sliceMatch = mainSrc.match(/const VALID_MAT_TYPES[\s\S]+?\nconst runtime = \{/);
  assert.ok(sliceMatch, 'Could not locate studio sanitizer block in main.js');
  const sanCode = sliceMatch[0].replace(/\nconst runtime = \{$/, '\n');
  const sanCtx = vm.createContext({ Set, Object, Array, Number, String, Boolean, Math, Date });
  vm.runInContext(`${sanCode}; globalThis.__res = { def: defaultStudioState, san: sanitizeStudioState };`, sanCtx);
  const defStudio = sanCtx.__res.def();
  assert.equal(defStudio.challengeDifficulty, 'standard');
  assert.equal(defStudio.flowConfig.breathAudio, false);
  const migrated = sanCtx.__res.san({
    mindCheckin: { state: 'wired', noise: 99, cue: '  Brush turf  ', modeLock: 'bogus', warmupDoneDate: '2026-11-23' },
    flowConfig: { batchSize: 1, batchEnabled: true, feelVsReal: true, breathAudio: true },
    challengeDifficulty: 'stretch_4',
    flowLogs: [{ date: '2026-11-23', warmupDone: true, flowRating: 8, processRating: 0, avgScore: 91, avgSg: 0.25, shotsCount: 14 }],
  }, { matType: 'divot' });
  assert.equal(migrated.matType, 'divot');
  assert.equal(migrated.mindCheckin.state, 'wired');
  assert.equal(migrated.mindCheckin.noise, 5);
  assert.equal(migrated.mindCheckin.modeLock, 'flow');
  assert.equal(migrated.flowConfig.batchSize, 3);
  assert.equal(migrated.flowLogs[0].flowRating, 5);
  assert.equal(migrated.flowLogs[0].processRating, 1);

  // 5. Static syntax & invariant guards across modified frontend files
  if (insideSimWatchCheckout()) {
    const drillsHtml = fs.readFileSync(path.join(repoRoot, 'drills', 'index.html'), 'utf8');
    const scripts = [...drillsHtml.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).filter((s) => s.trim());
    for (const s of scripts) new vm.Script(s);
  }
  const appJs = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'app.js'), 'utf8');
  new vm.Script(appJs);
  const kidsJs = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'kids.js'), 'utf8');
  new vm.Script(kidsJs);
  const obsCss = fs.readFileSync(path.join(__dirname, '..', 'obs', 'overlay.css'), 'utf8');
  assert.equal(/backdrop-filter\s*:/i.test(obsCss), false);
});

test('Kids Zone analyzer, 4-layer Dad-Stats SQLite firewall, arcade engine, audio & Drills Hub persistence', () => {
  const repoRoot = resolveCompanionRoot();
  const audio = require('../renderer/audio');
  const kidsArcadeMod = require('../renderer/kids');

  // 1. Low-speed & manual analyzer never drops kid swings or yields NaN
  const roller = engine.analyzeKidsShot({ ts: '2026-11-24T18:00:01Z', ball: { speed: 4.5, vla: 0, hla: 1.5 } });
  const foamPop = engine.analyzeKidsShot({ ts: '2026-11-24T18:00:02Z', ball: { speed: 19, vla: 22, hla: -2, spin: 2100 } });
  const bigSwing = engine.analyzeKidsShot({ ts: '2026-11-24T18:00:03Z', ball: { speed: 40, vla: 25, hla: 0.5, carry: 36, total: 42 } });
  const manualHit = engine.analyzeKidsShot({ source: 'manual', tier: 'hit', ts: '2026-11-24T18:00:04Z' });
  const manualSuper = engine.analyzeKidsShot({ source: 'manual', tier: 'super', ts: '2026-11-24T18:00:05Z' });

  for (const s of [roller, foamPop, bigSwing, manualHit, manualSuper]) {
    assert.ok(s && s.isKids === true && s.practiceMode === 'kids');
    assert.ok(s.starsEarned >= 1 && s.starsEarned <= 3);
    assert.ok(Number.isFinite(s.ballSpeed) && Number.isFinite(s.carryYds) && Number.isFinite(s.totalYds) && Number.isFinite(s.apexFt));
  }
  assert.equal(roller.isRoller, true);
  assert.equal(roller.carryYds, 0);
  assert.ok(roller.totalYds > 0);
  assert.equal(bigSwing.starsEarned, 3);
  assert.equal(manualSuper.starsEarned, 2);

  // 2. Kids gate predicate
  assert.equal(engine.isKidsZoneRawShot({ session_id: 'kids_zone', ball: { speed: 25 } }), true);
  assert.equal(engine.isKidsZoneRawShot({ drill_id: 'kids-volcano-rocket-launch', ball: { speed: 25 } }), true);
  assert.equal(engine.isKidsZoneRawShot({ kids_zone: true }), true);
  assert.equal(engine.isKidsZoneRawShot({ ts: 't_q' }, new Set(['t_q'])), true);
  assert.equal(engine.isKidsZoneRawShot({ ts: 't_dad', session_id: null, ball: { speed: 112 } }, new Set(['t_q'])), false);

  // 3. 4-layer SQLite Dad-Stats Firewall: SwingDatabase.upsertShot + syncSimWatchSessions reject all kid shots
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shotlab-kids-fw-'));
  try {
    const db = new engine.SwingDatabase(path.join(tmpDir, 'swings.sqlite'));
    const blockedUpsert = db.upsertShot({
      id: 'kids_blocked_1',
      ts: '2026-11-24T18:05:00Z',
      isKids: true,
      practiceMode: 'kids',
      activeClub: '7I',
      metrics: { ballSpeed: 30, effectiveCarry: 22 },
      flight: {},
      delivery: {},
      strike: {},
      scorecard: {},
      strokesGained: {},
    });
    assert.equal(blockedUpsert, null);
    assert.equal(db.getSummary().totalShots, 0);

    const sessionsDir = path.join(tmpDir, 'Sessions');
    const dayDir = path.join(sessionsDir, '2026-11-24');
    fs.mkdirSync(dayDir, { recursive: true });
    const adultLine = JSON.stringify({
      ts: '2026-11-24T18:10:00Z',
      shot_num: 1,
      club: '7I',
      practice_mode: 'real',
      ball: { speed: 118, carry: 168, total: 175, vla: 16.5, hla: 0.4, spin: 6400, spin_axis: -2 },
      club_data: { speed: 88, path: 1.5, aoa: -3.2 },
    });
    const kidTaggedLine = JSON.stringify({
      ts: '2026-11-24T18:12:00Z',
      shot_num: 2,
      session_id: 'kids_zone',
      drill_id: 'kids-zone',
      ball: { speed: 24, vla: 20, hla: 1.0, spin: 1800 },
    });
    const kidDrillLine = JSON.stringify({
      ts: '2026-11-24T18:13:00Z',
      shot_num: 3,
      drill_id: 'kids-volcano-rocket-launch',
      ball: { speed: 32, vla: 24, hla: 0.2, spin: 2100 },
    });
    fs.writeFileSync(path.join(dayDir, 'shots.jsonl'), `${adultLine}\n${kidTaggedLine}\n${kidDrillLine}\n`, 'utf8');

    const syncRes = db.syncSimWatchSessions(sessionsDir, (raw) => engine.analyzeShot(raw));
    assert.equal(syncRes.shotsImported, 1, 'Only Dad adult shot should be imported; kid shots must be dropped before analyze/insert');
    assert.equal(db.getSummary().totalShots, 1);
    db.close();
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // 4. Kids Arcade Engine (every registered game + SVG renders without NaN/undefined)
  assert.equal(kidsArcadeMod.KIDS_GAMES.length, 5);
  const arcade = kidsArcadeMod.createKidsArcadeState();
  const rOut = kidsArcadeMod.applyKidsShotToGame(arcade, 'rocket', bigSwing, 'Kid One');
  // Personal scaling: no instant trophy before a player has 3 recorded hits.
  assert.ok(rOut.starsEarned >= 2 && rOut.trophyWon === false);

  let rexOutcome = null;
  for (let i = 0; i < 6; i += 1) {
    rexOutcome = kidsArcadeMod.applyKidsShotToGame(arcade, 'trex', roller, 'Kid Two');
    if (rexOutcome.trophyWon) break;
  }
  assert.equal(rexOutcome.trophyWon, true);
  assert.equal(arcade.trexHp, 0);

  let monOutcome = null;
  for (let i = 0; i < 6; i += 1) {
    monOutcome = kidsArcadeMod.applyKidsShotToGame(arcade, 'monster', roller, 'Kid Two');
    if (monOutcome.trophyWon) break;
  }
  assert.equal(monOutcome.trophyWon, true);

  kidsArcadeMod.applyKidsShotToGame(arcade, 'bowling', bigSwing, 'Kid One');
  assert.ok(arcade.bowlingStrikes >= 1);

  for (const g of kidsArcadeMod.KIDS_GAMES) {
    const svgStr = kidsArcadeMod.renderKidsGameSvg(g.id, arcade, bigSwing);
    assert.ok(svgStr.includes('<svg') && !svgStr.includes('NaN') && !svgStr.includes('undefined'), `Invalid SVG for game ${g.id}`);
  }

  // 5. Kids audio helpers safely exist & no-op in Node
  for (const fn of ['playKidsStarChime', 'playKidsFanfare', 'playKidsWhoosh', 'speakKidsCheer']) {
    assert.equal(typeof audio[fn], 'function');
    assert.doesNotThrow(() => audio[fn](fn === 'speakKidsCheer' ? 'Great hit!' : 2));
  }

  // 6. Drills Hub website persistence & anti-leak guards
  if (insideSimWatchCheckout()) {
    const drillsHtml = fs.readFileSync(path.join(repoRoot, 'drills', 'index.html'), 'utf8');
    assert.ok(drillsHtml.includes('mindPrime: state.mindPrime'), 'buildPersistObject must save mindPrime');
    assert.ok(drillsHtml.includes('kidsZone: state.kidsZone'), 'buildPersistObject must save kidsZone');
    assert.ok(drillsHtml.includes('sanitizeMindPrime(parsed.mindPrime)'), 'applyImportedBackup must restore mindPrime');
    assert.ok(drillsHtml.includes('sanitizeKidsZone(parsed.kidsZone)'), 'applyImportedBackup must restore kidsZone');
    assert.ok(drillsHtml.includes('function isKidsDrill('), 'drills/index.html must include isKidsDrill anti-leak helper');
    assert.ok(drillsHtml.includes('shot.session_id === "kids_zone"'), 'onBridgeShot must ignore Kids Zone shots');
  }
});

test('Review fixes: Kids bridge loop guard, drillId sanitization, SQLite raw-shot gate & Challenges helper', () => {
  const repoRoot = resolveCompanionRoot();

  // 1. P0 feedback-storm guard & P1 drillId sanitization
  assert.equal(engine.shouldPushKidsContextOnStatus(false, { session_id: 'adult' }), false);
  assert.equal(
    engine.shouldPushKidsContextOnStatus(true, { session_id: 'kids_zone', drill_id: 'kids-zone', feel_id: null }),
    false,
    'Must NOT re-POST /api/context when SimWatch already matches Kids Zone context'
  );
  assert.equal(
    engine.shouldPushKidsContextOnStatus(true, { session_id: 'kids_zone', drill_id: 'kids-zone', feel_id: 'left-feel' }),
    true
  );
  assert.equal(engine.shouldPushKidsContextOnStatus(true, { session_id: null }), true);

  assert.equal(engine.sanitizeAdultDrillId('kids-volcano-rocket-launch'), null);
  assert.equal(engine.sanitizeAdultDrillId('KIDS-ANYTHING'), null);
  assert.equal(engine.sanitizeAdultDrillId('bad space/id'), null);
  assert.equal(engine.sanitizeAdultDrillId('towel-low-point'), 'towel-low-point');

  // 2. OpenConnect BallData + invalid payloads in analyzeKidsShot
  assert.equal(engine.analyzeKidsShot(null), null);
  const ocKid = engine.analyzeKidsShot({ ts: '2026-11-25T10:00:00Z', BallData: { Speed: 28, VLA: 18, HLA: 1.1 } });
  assert.ok(ocKid && ocKid.isKids === true && ocKid.ballSpeed === 28 && ocKid.starsEarned >= 2);

  // 3. SwingDatabase.upsertShot blocks raw kids_zone payload or kids-* drillId even if analyzed flags were stripped
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shotlab-fw-p1-'));
  try {
    const db = new engine.SwingDatabase(path.join(tmpDir, 'swings.sqlite'));
    assert.equal(db.upsertShot({
      id: 'leak_raw_session',
      ts: '2026-11-25T10:01:00Z',
      activeClub: '7I',
      metrics: { ballSpeed: 105, effectiveCarry: 145 },
      flight: {},
      delivery: {},
      strike: {},
      scorecard: {},
      strokesGained: {},
      raw: { session_id: 'kids_zone', ball: { speed: 105 } },
    }), null);
    assert.equal(db.upsertShot({
      id: 'leak_drill_id',
      ts: '2026-11-25T10:02:00Z',
      activeClub: '7I',
      drillId: 'kids-rex-chomp',
      metrics: { ballSpeed: 105, effectiveCarry: 145 },
      flight: {},
      delivery: {},
      strike: {},
      scorecard: {},
      strokesGained: {},
    }), null);
    assert.equal(db.getSummary().totalShots, 0);
    db.close();
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // 4. Challenges setDispersionRef + non-resetting setDifficulty on repeat mode
  const chStore = challenges.createChallengeStore();
  assert.equal(typeof chStore.setDispersionRef, 'function');
  chStore.setActive('pressure5');
  chStore.setDifficulty('stretch_4', { width80Yds: 20, depth80Yds: 12 });
  assert.equal(chStore.state.difficulty, 'stretch_4');
  chStore.state.stretchMult = 0.85;
  chStore.state.recentPassStreak = 2;
  chStore.setDispersionRef({ width80Yds: 18, depth80Yds: 10 });
  assert.equal(chStore.state.stretchMult, 0.85, 'setDispersionRef must preserve adaptive stretchMult');
  assert.equal(chStore.state.dispersionRef.width80Yds, 18);
  chStore.setDifficulty('stretch_4');
  assert.equal(chStore.state.stretchMult, 0.85, 'Re-applying same difficulty must preserve stretchMult');
  assert.equal(chStore.state.recentPassStreak, 2, 'Re-applying same difficulty must preserve recentPassStreak');
  chStore.setDifficulty('tour');
  assert.equal(chStore.state.stretchMult, 1.0, 'Switching difficulty mode resets stretchMult');
  assert.equal(chStore.state.recentPassStreak, 0);

  // 5. Drills Hub Kids context isolation markers
  if (insideSimWatchCheckout()) {
    const drillsHtml = fs.readFileSync(path.join(repoRoot, 'drills', 'index.html'), 'utf8');
    assert.ok(drillsHtml.includes('function postKidsContext('));
    assert.ok(drillsHtml.includes('pagehide'));
  }
});

test('Short Game <=100y Suite: Putting Gate, Fiberbuilt Mat-Fat Detector, Wedge Calibrator & Combine', () => {
  const repoRoot = resolveCompanionRoot();
  const sgMod = require('../renderer/shortGame');

  // 1. Putting Start Line & Ball-Speed-to-Stimp conversion
  const reqMph12 = engine.targetPuttSpeedMph(12, 10);
  assert.ok(reqMph12 >= 6.0 && reqMph12 <= 6.8, `Expected ~6.4 mph for 12ft Stimp 10, got ${reqMph12}`);
  assert.ok(Math.abs(engine.ballSpeedMphToPuttFt(reqMph12, 10) - 12) <= 0.6);

  const purePutt = engine.analyzePuttShot({ ball: { speed: reqMph12, hla: 0.35 } }, { stimp: 10, targetFt: 12, gateDeg: 1.0 });
  assert.equal(purePutt.linePass, true);
  assert.equal(purePutt.speedPass, true);
  assert.equal(purePutt.wouldMakeLine, true);
  assert.equal(purePutt.grade, 'green');

  const pulledPutt = engine.analyzePuttShot({ ball: { speed: reqMph12, hla: -2.5 } }, { stimp: 10, targetFt: 12, gateDeg: 1.0 });
  assert.equal(pulledPutt.linePass, false);
  assert.equal(pulledPutt.wouldMakeLine, false);
  assert.equal(pulledPutt.grade, 'yellow');

  // 2. Fiberbuilt Mat-Fat Detector vs Crisp Nipper
  const matFat = engine.analyzeShortGameShot(
    { metrics: { effectiveCarry: 35, totalYds: 42, vla: 38, backSpin: 3200, hla: 0.8 } },
    { matType: 'fiberbuilt', targetYds: 40 }
  );
  assert.equal(matFat.matFatLikely, true);
  assert.equal(matFat.crispNipper, false);
  assert.equal(matFat.grade, 'red');

  const crispChip = engine.analyzeShortGameShot(
    { metrics: { effectiveCarry: 45, totalYds: 48, vla: 28, backSpin: 6800, hla: 0.4 } },
    { matType: 'fiberbuilt', targetYds: 45 }
  );
  assert.equal(crispChip.matFatLikely, false);
  assert.equal(crispChip.crispNipper, true);
  assert.equal(crispChip.grade, 'green');

  // 3. Wedge Clock Matrix Calibrator (median + outlier trim at N>=5)
  const cal = engine.summarizeCalibrationShots([
    { metrics: { effectiveCarry: 50, totalYds: 54, vla: 30, backSpin: 6200 } },
    { metrics: { effectiveCarry: 52, totalYds: 56, vla: 31, backSpin: 6300 } },
    { metrics: { effectiveCarry: 51, totalYds: 55, vla: 30.5, backSpin: 6100 } },
    { metrics: { effectiveCarry: 53, totalYds: 57, vla: 32, backSpin: 6400 } },
    { metrics: { effectiveCarry: 88, totalYds: 95, vla: 22, backSpin: 3100 } },
  ]);
  assert.ok(cal);
  assert.equal(cal.n, 5);
  assert.equal(cal.usedN, 4, 'Should trim the 88-yard outlier when N>=5');
  assert.ok(cal.carry >= 51 && cal.carry <= 52);

  const sampleMatrix = [
    { club: 'SW', label: 'SW 56°', cells: [{ arm: '7:30', pct: 35, carry: 36, roll: 5 }, { arm: '9:00', pct: 55, carry: 62, roll: 4 }] },
    { club: 'GW', label: 'GW 50°', cells: [{ arm: '9:00', pct: 55, carry: 78, roll: 5 }] },
  ];
  const rec = engine.recommendWedgeFromMatrix(sampleMatrix, 63);
  assert.ok(rec && rec.primary.club === 'SW' && rec.primary.arm === '9:00');

  // 4. Scoring Combine + Renderer store + NaN-free SVGs
  const combScore = engine.scoreScoringZoneShot(
    { metrics: { effectiveCarry: 51, totalYds: 54, vla: 29, backSpin: 6500, hla: 0.5 } },
    50
  );
  assert.equal(combScore.grade, 'green');
  assert.ok(combScore.proxFt < 6);

  const sgStore = sgMod.createShortGameStore();
  sgStore.state.subTab = 'putt';
  const puttRes = sgStore.recordShot({ ball: { speed: reqMph12, hla: 0.2 } });
  assert.equal(puttRes.recorded, true);
  sgStore.state.subTab = 'chip';
  const chipRes = sgStore.recordShot({ metrics: { effectiveCarry: 45, totalYds: 48, vla: 28, backSpin: 6800, hla: 0.4 } });
  assert.equal(chipRes.recorded, true);

  const puttSvg = sgMod.renderPuttGateSvg(puttRes.putt);
  const chipSvg = sgMod.renderChipWindowSvg(chipRes.chip);
  assert.ok(puttSvg.includes('<svg') && !puttSvg.includes('NaN') && !puttSvg.includes('undefined'));
  assert.ok(chipSvg.includes('<svg') && !chipSvg.includes('NaN') && !chipSvg.includes('undefined'));

  // 5. Sanitizer preserves calibrated Wedge Matrix VLA/spin/spread/date fields + syntax check + 4 new drills
  const mainSrc = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  const sliceMatch = mainSrc.match(/const VALID_MAT_TYPES[\s\S]+?\nconst runtime = \{/);
  assert.ok(sliceMatch);
  const sanCtx = vm.createContext({ Set, Object, Array, Number, String, Boolean, Math, Date });
  vm.runInContext(`${sliceMatch[0].replace(/\nconst runtime = \{$/, '\n')}; globalThis.__san = sanitizeStudioState;`, sanCtx);
  const sanStudio = sanCtx.__san({
    wedgeMatrix: [
      { club: 'SW', label: 'SW 56°', cells: [{ arm: '9:00', pct: 55, carry: 62, roll: 4, vla: 31.2, spin: 6900, spread: 2.1, n: 5, calibratedAt: '2026-11-25' }] },
    ],
  });
  const savedCell = sanStudio.wedgeMatrix[0].cells[0];
  assert.equal(savedCell.vla, 31.2);
  assert.equal(savedCell.spin, 6900);
  assert.equal(savedCell.spread, 2.1);
  assert.equal(savedCell.n, 5);
  assert.equal(savedCell.calibratedAt, '2026-11-25');

  new vm.Script(fs.readFileSync(path.join(__dirname, '..', 'renderer', 'shortGame.js'), 'utf8'));

  const hub = engine.loadDrillsHubData(repoRoot);
  const ids = new Set(hub.drills.map((d) => d.id));
  for (const id of [
    'chip-towel-behind-ball-gate',
    'chip-release-1-2-3-ladder',
    'wedge-clock-matrix-calibration',
    'putt-startline-speed-ladder',
  ]) {
    assert.ok(ids.has(id), `Expected new short-game drill ${id}`);
  }
});

test('Review P0-P2 fixes: single UMD ShortGame, live putt SQLite exclusion, LH putting, LW chip guard, negative roll & sanitizer', () => {
  const sgMod = require('../renderer/shortGame');

  // P2 #9: Engine & renderer share identical single-source UMD functions
  assert.equal(engine.analyzePuttShot, sgMod.analyzePuttShot);
  assert.equal(engine.analyzeShortGameShot, sgMod.analyzeShortGameShot);
  assert.equal(engine.scoreScoringZoneShot, sgMod.scoreScoringZoneShot);

  // P0 #2: Live Launch Pro putts stay activeClub='PT' and never enter SwingDatabase or trigger auto-switch/fault streaks
  const analyzedPutt = engine.analyzeShot(
    { ts: '2026-11-25T11:00:00Z', club: 'PT', ball: { speed: 6.4, vla: 0.8, hla: 0.2 } },
    { practiceMode: 'real' }
  );
  assert.equal(analyzedPutt.isPutt, true);
  assert.equal(analyzedPutt.activeClub, 'PT');
  assert.equal(analyzedPutt.shouldAutoSwitch, false);
  assert.deepEqual(analyzedPutt.references, []);

  // Even a low-speed putt with unset GSPro club (ball-only putt detection) stays PT and never falls back to 7I
  const detectedPutt = engine.analyzeShot(
    { ts: '2026-11-25T11:00:30Z', ball: { speed: 7.2, vla: 1.0, hla: -0.3 } },
    { practiceMode: 'real' }
  );
  assert.equal(detectedPutt.isPutt, true);
  assert.equal(detectedPutt.activeClub, 'PT');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shotlab-putt-fw-'));
  try {
    const db = new engine.SwingDatabase(path.join(tmpDir, 'swings.sqlite'));
    assert.equal(db.upsertShot(analyzedPutt), null);
    assert.equal(db.upsertShot(detectedPutt), null);
    assert.equal(db.getSummary().totalShots, 0);

    const sessionsDir = path.join(tmpDir, 'Sessions');
    const dayDir = path.join(sessionsDir, '2026-11-25');
    fs.mkdirSync(dayDir, { recursive: true });
    const puttLine = JSON.stringify({
      ts: '2026-11-25T11:01:00Z',
      shot_num: 1,
      club: 'PT',
      ball: { speed: 6.4, vla: 0.8, hla: 0.2 },
    });
    const ironLine = JSON.stringify({
      ts: '2026-11-25T11:02:00Z',
      shot_num: 2,
      club: '7I',
      ball: { speed: 118, carry: 168, total: 175, vla: 16.5, hla: 0.4, spin: 6400, spin_axis: -2 },
      club_data: { speed: 88, path: 1.5, aoa: -3.2 },
    });
    fs.writeFileSync(path.join(dayDir, 'shots.jsonl'), `${puttLine}\n${ironLine}\n`, 'utf8');
    const syncRes = db.syncSimWatchSessions(sessionsDir, (raw) => engine.analyzeShot(raw));
    assert.equal(syncRes.shotsImported, 1, 'Putts in shots.jsonl must not pollute full-swing SQLite stats');
    assert.equal(db.getSummary().totalShots, 1);
    db.close();
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // detectFaultStreak ignores putts even when called directly
  assert.equal(engine.detectFaultStreak([
    { isPutt: true, activeClub: 'PT', delivery: { id: 'over_hold', name: 'Over-Hold' } },
    { isPutt: true, activeClub: 'PT', delivery: { id: 'over_hold', name: 'Over-Hold' } },
  ], []), null);

  // P1 #5: Putting speed <= 0, null HLA, LH face polarity, and null-HLA SVG rendering
  const badSpeedPutt = sgMod.analyzePuttShot({ ball: { speed: -4, hla: 0.2 } });
  assert.equal(badSpeedPutt.ballSpeedMph, 0);
  assert.equal(badSpeedPutt.grade, 'red');
  assert.equal(badSpeedPutt.speedPass, false);

  const nullHlaPutt = sgMod.analyzePuttShot({ ball: { speed: sgMod.targetPuttSpeedMph(12, 10) } });
  assert.equal(nullHlaPutt.hla, null);
  assert.equal(nullHlaPutt.linePass, null);
  assert.equal(nullHlaPutt.wouldMakeLine, null);
  assert.notEqual(nullHlaPutt.grade, 'green');
  const nullHlaSvg = sgMod.renderPuttGateSvg(nullHlaPutt, 12, 1.0);
  assert.ok(nullHlaSvg.includes('<svg') && !nullHlaSvg.includes('NaN') && !nullHlaSvg.includes('undefined'));

  const lhPush = sgMod.analyzePuttShot({ ball: { speed: 6.4, hla: 2.0 } }, { stimp: 10, targetFt: 12, gateDeg: 1.0, handedness: 'LH' });
  const lhPull = sgMod.analyzePuttShot({ ball: { speed: 6.4, hla: -2.0 } }, { stimp: 10, targetFt: 12, gateDeg: 1.0, handedness: 'LH' });
  assert.ok(lhPush.cue.includes('RIGHT (closed face)'), `Expected LH closed-face cue for +HLA, got: ${lhPush.cue}`);
  assert.ok(lhPull.cue.includes('LEFT (open face)'), `Expected LH open-face cue for -HLA, got: ${lhPull.cue}`);

  // P1 #4 & #6: Chip SVG viewport clamping at high VLA, null VLA handling, short LW guard, firm mat, null spin
  const highChipSvg = sgMod.renderChipWindowSvg({ vla: 48, grade: 'red', matFatLikely: true });
  assert.equal(/y[12]?="-/.test(highChipSvg), false, 'High VLA ray/label must never clip above viewport (y < 0)');
  const nullChipSvg = sgMod.renderChipWindowSvg({ vla: null, grade: 'green' });
  assert.equal(nullChipSvg.includes('° VLA'), false, 'Null VLA must not render fabricated ray');

  const shortLwPitch = sgMod.analyzeShortGameShot(
    { activeClub: 'LW', metrics: { effectiveCarry: 20, totalYds: 21, vla: 39, backSpin: 3600, smash: 0.68, hla: 0.5 } },
    { matType: 'fiberbuilt' }
  );
  assert.equal(shortLwPitch.matFatLikely, false, 'Clean 20y LW pitch must not false-alert mat-fat');

  const firmMatHighLaunch = sgMod.analyzeShortGameShot(
    { activeClub: 'SW', metrics: { effectiveCarry: 35, totalYds: 42, vla: 38, backSpin: 3200, hla: 0.8 } },
    { matType: 'firm' }
  );
  assert.equal(firmMatHighLaunch.matFatLikely, false, 'Firm turf matType must not trigger Fiberbuilt bristle warning');

  const nullSpinChip = sgMod.analyzeShortGameShot(
    { metrics: { effectiveCarry: 45, totalYds: 48, vla: 28, backSpin: null, hla: 0.4 } },
    { matType: 'fiberbuilt' }
  );
  assert.equal(nullSpinChip.crispNipper, false, 'Null spin read must not claim Crisp One-Hop Contact');

  // P1 #7 & P2 #10: Negative spin-back roll, missing-carry combine skip, negative target matrix, freePuttMode
  const spinBack = sgMod.summarizeCalibrationShots([
    { metrics: { effectiveCarry: 62, totalYds: 60, vla: 31, backSpin: 8200 } },
    { metrics: { effectiveCarry: 61, totalYds: 59, vla: 30, backSpin: 8100 } },
  ]);
  assert.equal(spinBack.roll, -2, 'Spin-back rollout (total < carry) must preserve negative roll');
  assert.equal(sgMod.scoreScoringZoneShot({}, 50), null);
  assert.equal(sgMod.recommendWedgeFromMatrix([{ club: 'SW', cells: [{ arm: '9:00', carry: 60 }] }], -10), null);

  const sgStore = sgMod.createShortGameStore();
  sgStore.state.subTab = 'combine';
  assert.equal(sgStore.recordShot({}).recorded, false);
  sgStore.state.subTab = 'putt';
  sgStore.state.freePuttMode = true;
  const startIdx = sgStore.state.puttIdx;
  const tgtSpeed = sgMod.targetPuttSpeedMph(sgMod.PUTT_LADDER_FT[startIdx], 10);
  for (let i = 0; i < 30; i += 1) {
    sgStore.recordShot({ ball: { speed: tgtSpeed, hla: 0.1 } });
  }
  assert.equal(sgStore.state.puttIdx, startIdx, 'freePuttMode must not auto-advance target');
  assert.equal(sgStore.state.puttLog.length, 25, 'puttLog must stay capped at 25');
  assert.ok(sgStore.state.displayPutt && sgStore.state.displayPutt.targetFt === sgMod.PUTT_LADDER_FT[startIdx]);

  // P2 #10: sanitizeStudioState rejects non-plain-object array rows in wedgeMatrix
  const mainSrc = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  const sliceMatch = mainSrc.match(/const VALID_MAT_TYPES[\s\S]+?\nconst runtime = \{/);
  const sanCtx = vm.createContext({ Set, Object, Array, Number, String, Boolean, Math, Date });
  vm.runInContext(`${sliceMatch[0].replace(/\nconst runtime = \{$/, '\n')}; globalThis.__res = { def: defaultStudioState, san: sanitizeStudioState };`, sanCtx);
  const badArrMatrix = sanCtx.__res.san({ wedgeMatrix: [[], { club: 'X', cells: [[]] }] });
  assert.equal(badArrMatrix.wedgeMatrix.length, sanCtx.__res.def().wedgeMatrix.length);
  assert.ok(badArrMatrix.wedgeMatrix.every((r) => !Array.isArray(r) && Array.isArray(r.cells) && r.cells.length > 0));
});

test('POCs 1-4: Post-Round Plan Loop, Phone Card Rows, Wedge Gap Analyzer, Clip Tags SQLite/Fallback & ShotLab Links Mini-Game', () => {
  const sgMod = require('../renderer/shortGame');
  const golfMod = require('../renderer/golfGame');

  // Re-exported cleanly through engine
  assert.equal(engine.analyzeWedgeGaps, sgMod.analyzeWedgeGaps);
  assert.equal(engine.buildPostRoundPlan, sgMod.buildPostRoundPlan);
  assert.equal(engine.buildPhoneCardRows, sgMod.buildPhoneCardRows);

  const testMatrix = [
    {
      club: 'SW',
      label: 'SW 56°',
      cells: [
        { arm: '7:30', pct: '35%', carry: 36, roll: 5, vla: 29, spin: 5900, n: 4, calibratedAt: '2026-11-30' },
        { arm: '9:00', pct: '55%', carry: 62, roll: 4, n: 0, calibratedAt: null },
      ],
    },
    {
      club: 'GW',
      label: 'GW 50°',
      cells: [
        { arm: '7:30', pct: '35%', carry: 64, roll: 5, n: 0, calibratedAt: null },
        { arm: '9:00', pct: '55%', carry: 82, roll: 5, vla: 27, spin: 7100, n: 5, calibratedAt: '2026-11-30' },
      ],
    },
  ];

  // POC 1: Post-Round -> Sim Plan Loop & Phone Lock-Screen rows
  assert.equal(engine.buildPostRoundPlan(null), null);
  assert.equal(engine.buildPostRoundPlan({ score: 82, struggles: [] }), null);
  const prPlan = engine.buildPostRoundPlan(
    { score: 84, struggles: ['wedges', 'putting_3putt', 'driver_ob', 'pressure_close'] },
    { durationMin: 24, wedgeMatrix: testMatrix }
  );
  assert.ok(prPlan);
  assert.equal(prPlan.blocks.length, 3, 'Capped cleanly at 3 blocks');
  assert.equal(prPlan.blocks[0].practiceSub, 'shortgame');
  assert.equal(prPlan.blocks[0].shortGameSubTab, 'combine');
  assert.ok(prPlan.blocks[0].gapNote && prPlan.blocks[0].gapNote.includes('26y'), 'Wedges Rx should surface top dead zone');
  assert.equal(prPlan.blocks[1].shortGameSubTab, 'putt');
  assert.equal(prPlan.blocks[2].challengeId, 'driver_fairway');

  const phoneRows = engine.buildPhoneCardRows(testMatrix);
  assert.equal(phoneRows.length, 2);
  assert.equal(phoneRows[0].cells[0].calibrated, true);
  assert.equal(phoneRows[0].cells[1].calibrated, false);

  // POC 2: Wedge Gap Analyzer
  const gaps = engine.analyzeWedgeGaps(testMatrix, [{ club: 'PW', n: 5, avgCarry: 118 }]);
  assert.equal(gaps.deadZones.length, 2, '36->62 (26y) and 64->82 (18y) are both dead zones (>13y)');
  assert.equal(gaps.overlaps.length, 1, '62->64 (2y) should flag as overlap');
  assert.equal(gaps.calibratedCount, 2);
  assert.equal(gaps.totalCells, 4);
  assert.equal(gaps.buckets.length, 9);
  assert.ok(gaps.coverageScore >= 0 && gaps.coverageScore <= 100);

  // POC 3: SwingDatabase tags_json migration, SQLite + JSON-fallback persistence & conflict preservation
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shotlab-tags-'));
  try {
    const legacyPath = path.join(tmpDir, 'legacy.sqlite');
    const seed = new engine.SwingDatabase(legacyPath);
    if (seed.db) {
      seed.db.exec('ALTER TABLE shots DROP COLUMN tags_json;');
    }
    seed.close();

    const db = new engine.SwingDatabase(legacyPath);
    if (db.db) {
      const cols = db.db.prepare('PRAGMA table_info(shots)').all().map((c) => c.name);
      assert.ok(cols.includes('tags_json'), 'Legacy table must migrate to add tags_json');
    }

    const analyzedWedge = engine.analyzeShot({
      ts: '2026-11-30T12:00:00Z',
      shot_num: 1,
      club: 'SW',
      ball: { speed: 62, carry: 61, total: 65, vla: 30, hla: 0.4, spin: 6900, spin_axis: 0 },
      club_data: { speed: 54, path: 0.5, aoa: -4.2 },
    }, { clubOverride: 'SW' });
    db.upsertShot(analyzedWedge, { clip: '2026-11-30_001_DTL.mp4' });

    const savedTags = db.updateShotTags(analyzedWedge.id, {
      wedgeCell: 'SW 9:00',
      contactTag: 'crisp_nipper',
      flowRating: 5,
      note: 'Good turf brush',
    });
    assert.deepEqual(savedTags, { wedgeCell: 'SW 9:00', contactTag: 'crisp_nipper', flowRating: 5, note: 'Good turf brush' });

    // Re-upserting without tags preserves existing tags_json
    db.upsertShot(analyzedWedge, { clip: '2026-11-30_001_DTL.mp4' });
    const rowAfterReupsert = db.getShotById(analyzedWedge.id);
    assert.deepEqual(JSON.parse(rowAfterReupsert.tags_json), savedTags);

    // Invalid contactTag / out-of-range flowRating are rejected cleanly
    assert.equal(db.updateShotTags(analyzedWedge.id, { wedgeCell: '', contactTag: 'bogus_tag', flowRating: 99, note: '' }), null);
    assert.equal(db.updateShotTags('missing_shot_id', { flowRating: 4 }), null);

    // JSON-fallback updateShotTags check
    db.db?.close?.();
    db.db = null;
    db._fallbackRows.set('fb_1', { id: 'fb_1', ts: '2026-11-30T12:05:00Z', deleted: 0, tags_json: null });
    const fbSaved = db.updateShotTags('fb_1', { wedgeCell: 'LW 7:30', contactTag: 'mat_fat', flowRating: 2 });
    assert.deepEqual(fbSaved, { wedgeCell: 'LW 7:30', contactTag: 'mat_fat', flowRating: 2, note: null });
    assert.equal(db._fallbackRows.get('fb_1').tags_json, JSON.stringify(fbSaved));
    db.close();
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // POC 4: ShotLab Links Golf Game Engine (upgraded to 9 holes)
  assert.equal(golfMod.LINKS_HOLES.length, 9);
  const g = golfMod.createGolfGameStore();
  const splashRes = g.applyShot({ club: '9I', metrics: { effectiveCarry: 105 }, flight: { carryYds: 105, totalYds: 108, offlineYds: 0 } });
  assert.equal(splashRes.outcome, 'water');
  assert.equal(g.state.strokeNum, 2, 'Water splash must charge +1 penalty stroke');
  assert.equal(g.state.ballPos.y, 0, 'Tee water hazard keeps ball on tee/drop spot');

  const greenRes = g.applyShot({ club: '9I', metrics: { effectiveCarry: 137 }, flight: { carryYds: 137, totalYds: 137, offlineYds: 0 } });
  assert.equal(greenRes.outcome, 'holed');
  assert.equal(g.state.lie, 'holed');
  assert.equal(g.state.holeScores[0], 4, 'Tee shot (after 2 strokes w/ penalty) inside gimme completes hole at 4');

  g.loadHole(2); // Cape Par 4 (385y)
  const driveRes = g.applyShot({ club: 'DR', metrics: { effectiveCarry: 235 }, flight: { carryYds: 235, totalYds: 250, offlineYds: 3 } });
  assert.equal(driveRes.outcome, 'fairway');
  assert.ok(g.state.remainingYds >= 120 && g.state.remainingYds <= 150);
  const simApp = g.simulateTestSwing('good');
  assert.equal(simApp.recorded, true);
  assert.ok(Number.isFinite(simApp.proxFt));

  new vm.Script(fs.readFileSync(path.join(__dirname, '..', 'renderer', 'golfGame.js'), 'utf8'));
});

test('Game Lab 05 & POCs 1-4 production fixes: swingDb null tags, wedge gaps, golfGame, drillsBridge, sanitizeStudioState & roadmap', () => {
  const { SwingDatabase, sanitizeShotTags, parseShotTags } = require('../engine/swingDb');
  const sgRenderer = require('../renderer/shortGame');
  const sgEngine = require('../engine/shortGame');
  const golfMod = require('../renderer/golfGame');

  // 1. swingDb exports + no "null" string overwrite on ON CONFLICT (SQLite & JSON fallback)
  assert.equal(sanitizeShotTags({}), null);
  assert.equal(parseShotTags('null'), null);
  assert.deepEqual(parseShotTags('{"flowRating":5}'), { wedgeCell: null, contactTag: null, flowRating: 5, note: null });

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shotlab-gl05-'));
  try {
    const db = new SwingDatabase(path.join(tmpDir, 'gl.sqlite'));
    const raw = { ...DEMO_SHOTS.find((d) => d.id === 'fat_pw'), id: 'sw_tag_1', ts: '2026-11-30T15:00:00Z' };
    const analyzed = engine.analyzeShot(raw, { clubOverride: 'PW' });
    db.upsertShot(analyzed, { source: 'live', tags: {} });
    const rowAfterBlank = db.getShotById(analyzed.id);
    assert.equal(rowAfterBlank.tags_json, null, 'Empty tags must serialize as SQL NULL, never "null"');

    const saved = db.updateShotTags(analyzed.id, { contactTag: 'crisp_nipper', flowRating: 5 });
    db.upsertShot(analyzed, { source: 'live', tags: {} });
    const rowAfterEmptyReupsert = db.getShotById(analyzed.id);
    assert.deepEqual(JSON.parse(rowAfterEmptyReupsert.tags_json), saved, 'Blank tags on re-upsert must preserve valid tags_json');

    // JSON fallback branch
    db.db?.close?.();
    db.db = null;
    db._fallbackRows.clear();
    db.upsertShot(analyzed, { source: 'live', tags: saved });
    db.upsertShot(analyzed, { source: 'live', tags: {} });
    assert.equal(db._fallbackRows.get(analyzed.id).tags_json, JSON.stringify(saved));
    db.close();
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // 2. shortGame: STRUGGLE_LABELS, carry<=0 uncalibrated, descending deadZones, empty bucket penalty, anchorDiffs & Phone Card
  assert.equal(Object.keys(sgRenderer.STRUGGLE_LABELS).length, 5);
  assert.deepEqual(sgRenderer.STRUGGLE_LABELS, sgEngine.STRUGGLE_LABELS);

  const sparseCalibrated = [
    { club: 'LW', label: 'LW (58°)', cells: [{ arm: '7:30', pct: '50%', carry: 0, roll: 0, n: 0 }, { arm: 'Full', pct: '100%', carry: 85, roll: 1, n: 5, calibratedAt: '2026-11-30' }] },
    { club: 'SW', label: 'SW (54°)', cells: [{ arm: '9:00', pct: '75%', carry: 72, roll: 2, n: 4, calibratedAt: '2026-11-30' }, { arm: 'Full', pct: '100%', carry: 100, roll: 0, n: 6, calibratedAt: '2026-11-30' }] },
    { club: 'PW', label: 'PW (45°)', cells: [{ arm: 'Full', pct: '100%', carry: 120, roll: 3, n: 4, calibratedAt: '2026-11-30' }] },
  ];
  const gapRes = sgRenderer.analyzeWedgeGaps(sparseCalibrated, [{ club: 'PW', n: 5, avgCarry: 130 }]);
  assert.equal(gapRes.totalCells, 5, 'totalCells must include carry<=0 cells');
  assert.equal(gapRes.uncalibrated.length, 1);
  assert.ok(gapRes.coverageScore < 100, 'Empty 20-110y buckets must penalize coverageScore below 100');
  assert.equal(gapRes.deadZones.length >= 2, true);
  assert.ok(gapRes.deadZones[0].gapYds >= gapRes.deadZones[1].gapYds, 'deadZones sorted descending by gapYds');
  assert.equal(gapRes.anchorDiffs.length, 1);
  assert.equal(gapRes.anchorDiffs[0].diffYds, 10);
  assert.equal(gapRes.anchorDiffs[0].aligned, false);

  const mockFillTextCalls = [];
  const makeMockCanvas = () => ({
    width: 0,
    height: 0,
    getContext: () => ({
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: 'left',
      createLinearGradient: () => ({ addColorStop: () => {} }),
      fillRect: () => {},
      strokeRect: () => {},
      beginPath: () => {},
      arc: () => {},
      stroke: () => {},
      fill: () => {},
      moveTo: () => {},
      lineTo: () => {},
      closePath: () => {},
      ellipse: () => {},
      save: () => {},
      restore: () => {},
      setLineDash: () => {},
      clearRect: () => {},
      fillText: (...args) => mockFillTextCalls.push(args),
    }),
    toDataURL: () => 'data:image/png;base64,iVBORw0KGgo=',
  });
  assert.ok(sgRenderer.renderPhoneWedgeCardToCanvas(makeMockCanvas(), []));
  assert.ok(mockFillTextCalls.some((c) => String(c[0]).includes('No Wedge Matrix Data Yet')));
  const sixRows = ['LW', 'SW', 'AW', 'GW', 'PW', '9I'].map((club, idx) => ({
    club,
    label: `${club} (${60 - idx * 4}°)`,
    cells: [{ arm: '7:30', pct: '50%', carry: 40 + idx * 8, roll: 2 }, { arm: 'Full', pct: '100%', carry: 80 + idx * 10, roll: 2 }],
  }));
  assert.ok(sgRenderer.renderPhoneWedgeCardToCanvas(makeMockCanvas(), sixRows));

  // 3. golfGame.js production fixes
  const puttExtracted = golfMod.extractGameShot({ isPutt: true, club: 'PT', ball: { speed: 6.5, hla: 0.2, vla: 1.5 }, flight: { totalYds: 4 } });
  assert.equal(puttExtracted.apexFt, 0, 'Putts must have apexFt === 0');

  assert.equal(golfMod.classifyLandingLie(golfMod.LINKS_HOLES[2], -15, 235), 'fairway');

  const gg = golfMod.createGolfGameStore();
  gg.loadHole(0); // Island Par 3
  // 0-distance putt rejected
  gg.state.lie = 'green';
  assert.equal(gg.applyShot({ isPutt: true, ball: { speed: 0 } }).reason, 'no_distance');

  // Carry-first water hazard check: carry 105y lands in lake before 140y roll
  gg.loadHole(0);
  const carrySplash = gg.applyShot({ club: '9I', metrics: { effectiveCarry: 105, totalYds: 140 }, flight: { carryYds: 105, totalYds: 140, offlineYds: 0 } });
  assert.equal(carrySplash.outcome, 'water');

  // aimOffsetDeg reset on advance + remainingFt update + setGimmeFt bounds
  gg.loadHole(2);
  gg.setAim(12);
  const gDrive = gg.simulateTestSwing('good');
  assert.equal(gDrive.recorded, true);
  assert.ok(gDrive.flight.carryYds <= 245, `Hole 3 Par 4 test drive capped <= 245y (got ${gDrive.flight.carryYds})`);
  assert.equal(gg.state.aimOffsetDeg, 0, 'aimOffsetDeg resets after advancing shot');
  assert.ok(gg.state.remainingFt > 0);
  assert.equal(gg.setGimmeFt(99), 20);
  assert.equal(gg.setGimmeFt(-5), 0);

  // simulateTestSwing('water') hits water across all 3 holes
  for (let h = 0; h < 3; h += 1) {
    const wg = golfMod.createGolfGameStore();
    wg.loadHole(h);
    const wRes = wg.simulateTestSwing('water');
    assert.equal(wRes.outcome, 'water', `Hole ${h + 1} simulateTestSwing('water') must hit water`);
    assert.equal(golfMod.renderGolfHoleCanvas(makeMockCanvas(), wg.state, 1.0), true);
  }

  // Zero-apex putt canvas render
  gg.state.lie = 'green';
  gg.state.ballPos = { x: 0, y: 375 };
  gg.state.lastFlight = { from: { x: 0, y: 370 }, to: { x: 0, y: 375 }, apexFt: 0, outcome: 'green', isPutt: true };
  assert.equal(golfMod.renderGolfHoleCanvas(makeMockCanvas(), gg.state, 1.0), true);

  // 4. drillsBridge course metadata
  const hub = engine.loadDrillsHubData(resolveCompanionRoot());
  assert.equal(hub.courseCategories.length, 8);
  assert.equal(hub.courses.length, 66);
  assert.equal(hub.customPracticeRounds.length, 9);
  assert.equal(hub.courses.filter((c) => /OPCD/i.test(c.designer || '')).length, 3);

  // 5. sanitizeStudioState VM test: nullable roundCheckin score, up to 5 validated deduped struggles, gameLab
  const mainSrc = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  const sliceMatch = mainSrc.match(/const VALID_MAT_TYPES[\s\S]+?\nconst runtime = \{/);
  assert.ok(sliceMatch);
  const sanCtx = vm.createContext({ Set, Object, Array, Number, String, Boolean, Math, Date });
  vm.runInContext(`${sliceMatch[0].replace(/\nconst runtime = \{$/, '\n')}; globalThis.__san = sanitizeStudioState; globalThis.__def = defaultStudioState;`, sanCtx);
  const sanRes = sanCtx.__san({
    roundCheckin: {
      score: null,
      struggles: ['driver_ob', 'wedges', 'bogus_key', 'wedges', 'putting_3putt', 'approach_fat', 'pressure_close'],
      ts: '2026-11-30',
    },
    gameLab: {
      activeTrack: 'unreal',
      selectedCourseId: 'whispering_pines_gsp',
      opcdStage: 'osm_splines',
      gimmeFt: 99,
    },
  });
  assert.equal(sanRes.roundCheckin.score, null, 'roundCheckin preserves null score cleanly');
  assert.deepEqual([...sanRes.roundCheckin.struggles], ['driver_ob', 'wedges', 'putting_3putt', 'approach_fat', 'pressure_close']);
  assert.deepEqual({ ...sanRes.gameLab, opcdCompleted: [...sanRes.gameLab.opcdCompleted] }, {
    activeTrack: 'unreal',
    selectedCourseId: 'whispering_pines_gsp',
    opcdStage: 'osm_splines',
    gimmeFt: 20,
    rendererMode: '3d',
    gameMode: 'solo',
    teePreset: 'back',
    cameraMode: 'tee',
    opcdCompleted: [],
    ctpBestFt: null,
  });

  // 6. UI (05 Game Lab), preload IPCs, and docs/GAME_LAB_ROADMAP.md contracts
  const html = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'index.html'), 'utf8');
  assert.ok(html.includes('data-mode="gamelab"'), 'Nav must include 05 Game Lab button');
  assert.ok(html.includes('id="mode-gamelab"'), 'Section #mode-gamelab must exist');
  assert.ok(html.includes('id="gl-track-seg"'), 'Game Lab track switcher must exist');
  assert.ok(html.includes('id="links-canvas"'), 'Persistent #links-canvas must exist');
  assert.ok(!html.includes('id="prac-minigame-panel"'), 'Old Practice #prac-minigame-panel must be removed');

  const preloadSrc = fs.readFileSync(path.join(__dirname, '..', 'preload.js'), 'utf8');
  assert.ok(preloadSrc.includes('getBridgeStatus'));
  assert.ok(preloadSrc.includes('sendBridgeTestShot'));

  if (insideSimWatchCheckout()) {
    const roadmapPath = path.resolve(__dirname, '../../docs/GAME_LAB_ROADMAP.md');
    assert.ok(fs.existsSync(roadmapPath), 'docs/GAME_LAB_ROADMAP.md must exist');
    const roadmap = fs.readFileSync(roadmapPath, 'utf8');
    for (const needle of ['simulateBallFlight', 'p.y / 3', 'LOCAL_ONLY_POST_PATHS', 'Borderless Windowed', 'D.courses', 'validate_data.js']) {
      assert.ok(roadmap.includes(needle), `Roadmap must document ${needle}`);
    }
  }
});

test('Review P0-P2 fixes: synthetic shot firewall, Putts-Out/Right-Slice golfGame, calibrated flag, extracted gameLabController & verified roadmap', () => {
  const { SwingDatabase, isSyntheticRawShot } = require('../engine/swingDb');
  const sgRenderer = require('../renderer/shortGame');
  const golfMod = require('../renderer/golfGame');
  const gameLabMod = require('../renderer/gameLabController');

  // 1. swingDb: isSyntheticRawShot firewall across upsertShot + syncSimWatchSessions + updateShotTags array rejection
  assert.equal(isSyntheticRawShot({ simulated: true, source: 'demo' }), true);
  assert.equal(isSyntheticRawShot({ demo: true }), true);
  assert.equal(isSyntheticRawShot({ simulated: false, source: 'live' }), false);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shotlab-p02-'));
  try {
    const db = new SwingDatabase(path.join(tmpDir, 'db.sqlite'));
    const realBase = DEMO_SHOTS.find((d) => d.id === 'fat_pw');
    const simAnalyzed = engine.analyzeShot({ ...realBase, simulated: true, source: 'demo', ts: '2026-11-30T16:00:00Z' }, { clubOverride: 'PW' });
    simAnalyzed.isDemo = false; // simulate historical raw import path bypassing ingestRawShot isDemo flag
    assert.equal(db.upsertShot(simAnalyzed, { source: 'simwatch_history' }), null, 'upsertShot must block simulated raw shots');

    const sessDir = path.join(tmpDir, 'Sessions', '2026-11-30');
    fs.mkdirSync(sessDir, { recursive: true });
    const simRawLine = JSON.stringify({ ts: '2026-11-30T16:01:00Z', shot_num: 1, simulated: true, source: 'demo', club: '7I', ball: { speed: 118, hla: 0.2, vla: 17.5, spin: 6500, spin_axis: -2, carry: 168, total: 176 } });
    const demoRawLine = JSON.stringify({ ts: '2026-11-30T16:02:00Z', shot_num: 2, demo: true, club: '7I', ball: { speed: 118, hla: 0.2, vla: 17.5, spin: 6500, spin_axis: -2, carry: 168, total: 176 } });
    const realRawLine = JSON.stringify({ ts: '2026-11-30T16:03:00Z', shot_num: 3, club: '7I', ball: { speed: 118, hla: 0.2, vla: 17.5, spin: 6500, spin_axis: -2, carry: 168, total: 176 } });
    fs.writeFileSync(path.join(sessDir, 'shots.jsonl'), `${simRawLine}\n${demoRawLine}\n${realRawLine}\n`);

    const syncRes = db.syncSimWatchSessions(path.join(tmpDir, 'Sessions'), (raw) => engine.analyzeShot(raw));
    assert.equal(syncRes.shotsImported, 1, 'Only non-synthetic real shot must import from shots.jsonl');
    const allImported = db.getRecentShotsWithClips ? db._queryShots({ limit: 20 }) : [];
    assert.equal(allImported.length, 1);

    const rowId = allImported[0].id;
    db.updateShotTags(rowId, { flowRating: 5, contactTag: 'crisp_nipper' });
    assert.equal(db.updateShotTags(rowId, ['bogus_array']), null, 'Array tagsPatch must be rejected cleanly without keeping stale tags');
    assert.equal(db.getShotById(rowId).tags_json, null);
    db.close();
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // 2. golfGame.js: Putts Out (0 ft) drains cup putts, slice goes RIGHT, green slice misses, raw club 'PT' detection
  const rawPt = golfMod.extractGameShot({ club: 'PT', ball: { speed: 6.0, vla: 1.5, hla: 0.2 } });
  assert.equal(rawPt.isPutt, true);
  assert.equal(rawPt.apexFt, 0);

  const gg = golfMod.createGolfGameStore();
  gg.setGimmeFt(0);
  gg.loadHole(0);
  gg.state.lie = 'green';
  gg.state.ballPos = { x: 0, y: 136.6 }; // ~1.2 ft from pin at (0, 137)
  const tapMake = gg.simulateTestSwing('good');
  assert.equal(tapMake.outcome, 'holed', 'Putts Out (0 ft) must drain putts inside 1.5 ft cup radius');

  gg.loadHole(0);
  gg.state.lie = 'green';
  gg.state.ballPos = { x: 0, y: 132 }; // 15 ft
  const puttSlice = gg.simulateTestSwing('slice');
  assert.equal(puttSlice.outcome, 'green', 'Non-good test swing on green must miss instead of draining');

  gg.loadHole(2); // Cape Par 4 (water on left x < -18)
  const rightSlice = gg.simulateTestSwing('slice');
  assert.ok(rightSlice.flight.to.x > 0, `Slice must miss RIGHT (+x), got x=${rightSlice.flight.to.x}`);

  // 3. shortGame.js: recommendWedgeFromMatrix calibrated flag
  const matRec = sgRenderer.recommendWedgeFromMatrix([
    { club: 'SW', label: 'SW (54°)', cells: [{ arm: '7:30', pct: '50%', carry: 48, roll: 3, n: 0 }, { arm: '9:00', pct: '75%', carry: 72, roll: 2, n: 4, calibratedAt: '2026-11-30' }] },
  ], 72);
  assert.equal(matRec.primary.calibrated, true);
  assert.equal(matRec.alternate.calibrated, false);

  // 4. Extracted gameLabController.js: syntax + headless DOM smoke test (0 ReferenceError, preserves #gl-gs-search node)
  new vm.Script(fs.readFileSync(path.join(__dirname, '..', 'renderer', 'gameLabController.js'), 'utf8'));
  const hub = engine.loadDrillsHubData(resolveCompanionRoot());
  const makeEl = (id, tag = 'div', value = '') => ({
    id,
    tagName: tag.toUpperCase(),
    value,
    dataset: {},
    style: {},
    innerHTML: '',
    textContent: '',
    width: 640,
    height: 340,
    clientWidth: 0,
    clientHeight: 0,
    classList: {
      _set: new Set(),
      add(c) { this._set.add(c); },
      remove(c) { this._set.delete(c); },
      toggle(c, force) { if (force === undefined) force = !this._set.has(c); if (force) this._set.add(c); else this._set.delete(c); },
      contains(c) { return this._set.has(c); },
    },
    getContext: () => ({
      fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: 'left',
      createLinearGradient: () => ({ addColorStop: () => {} }),
      fillRect: () => {}, strokeRect: () => {}, beginPath: () => {}, arc: () => {},
      stroke: () => {}, fill: () => {}, moveTo: () => {}, lineTo: () => {}, closePath: () => {},
      ellipse: () => {}, save: () => {}, restore: () => {}, setLineDash: () => {}, clearRect: () => {},
      fillText: () => {}, setTransform: () => {},
    }),
    querySelectorAll: () => [],
  });
  const domIds = [
    'mode-gamelab', 'gl-track-links', 'gl-track-unreal', 'gl-track-gspro', 'links-canvas',
    'gl-links-title', 'gl-links-holes', 'gl-links-hud', 'gl-links-aim', 'gl-links-log',
    'mg-btn-sim', 'mg-btn-sim-slice', 'mg-btn-sim-water', 'mg-btn-reset',
    'gl-ue-ping', 'gl-ue-copy-cfg', 'gl-ue-status-grid', 'gl-ue-shot-club', 'gl-ue-shot-speed',
    'gl-ue-send-shot', 'gl-ue-send-result', 'gl-ue-frame-kicker', 'gl-ue-telemetry-pre',
    'gl-gs-headline', 'gl-gs-cat', 'gl-gs-search', 'gl-gs-course-count', 'gl-gs-opcd-badge',
    'gl-gs-course-list', 'gl-gs-stages', 'gl-gs-detail', 'gl-gs-prep',
  ];
  const domMap = new Map(domIds.map((id) => [id, makeEl(id, id === 'gl-gs-search' ? 'input' : 'div', id === 'gl-ue-shot-club' ? '7I' : '')]));
  const searchNodeRef = domMap.get('gl-gs-search');
  const trackBtns = ['links', 'unreal', 'gspro'].map((t) => Object.assign(makeEl(`btn_${t}`, 'button'), { dataset: { glTrack: t } }));
  const prevDoc = globalThis.document;
  globalThis.document = {
    querySelectorAll: (sel) => (sel === '#gl-track-seg button' ? trackBtns : []),
  };
  try {
    const store = golfMod.createGolfGameStore();
    const snap = {
      simwatchPort: 8765,
      bridgeConnected: false,
      bridgeSourceOk: false,
      bridgeSource: null,
      gsproClub: null,
      settings: { studio: { gameLab: { activeTrack: 'links', opcdStage: 'lidar_dem', selectedCourseId: null, gimmeFt: 8 }, wedgeMatrix: [] } },
      drillsHub: hub,
      currentShot: null,
    };
    const ctrl = gameLabMod.createGameLabController({
      $: (id) => domMap.get(id) || null,
      esc: (s) => String(s ?? ''),
      api: { updateStudioState: async () => snap },
      getState: () => snap,
      openDrawerWithDrill: () => {},
      showToast: () => {},
      golfGameStore: store,
    });
    ctrl.init();
    ctrl.render(snap); // Must NOT throw ReferenceError: gameLabOpcdStage
    trackBtns[1].onclick(); // Switch to Unreal track
    assert.equal(ctrl.getActiveTrack(), 'unreal');
    assert.ok(domMap.get('gl-ue-status-grid').innerHTML.includes('STANDBY'));
    trackBtns[2].onclick(); // Switch to GSPro track
    assert.equal(ctrl.getActiveTrack(), 'gspro');
    assert.ok(domMap.get('gl-gs-opcd-badge').textContent.includes('3 OPCD'));
    // Simulate typing into #gl-gs-search and verify node is preserved + list filters
    searchNodeRef.value = 'Whispering Pines';
    searchNodeRef.oninput({ target: searchNodeRef });
    assert.strictEqual(domMap.get('gl-gs-search'), searchNodeRef);
    assert.equal(domMap.get('gl-gs-course-count').textContent, 'DRILLS HUB COURSE LIBRARY (1 MATCHED)');
  } finally {
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
  }

  // 5. ROADMAP: verify exact 8 courseCategories IDs, 0 fabricated IDs, pytest deps, OpenConnectReceiver
  if (!insideSimWatchCheckout()) return;
  const roadmap = fs.readFileSync(path.resolve(__dirname, '../../docs/GAME_LAB_ROADMAP.md'), 'utf8');
  for (const catId of ['drills-playground', 'short-par3', 'kids-asleep-almost', 'forgiving-scoring', 'bucket-majors', 'links-dunes', 'mountain-desert', 'fantasy-group']) {
    assert.ok(roadmap.includes(`'${catId}'`), `Roadmap must list exact category ${catId}`);
  }
  for (const bogus of ['precision-tight', 'famous-tour', 'links-coastal', 'practice-sim-clubhouse']) {
    assert.ok(!roadmap.includes(bogus), `Roadmap must NOT include fabricated category ${bogus}`);
  }
  for (const needle of ['--with psutil', 'OpenConnectReceiver', 'gameLabController.js', 'shotRoutingMode']) {
    assert.ok(roadmap.includes(needle), `Roadmap must specify ${needle}`);
  }
});

test('Game Lab 3-Track Integration: shotRoutingMode quarantine, extended sanitizeStudioState, 3D/2.5D controller & docs', () => {
  const { SwingDatabase, isQuarantinedGameLabShot } = require('../engine/swingDb');
  const golfMod = require('../renderer/golfGame');
  const gameLabMod = require('../renderer/gameLabController');

  // 1. SwingDatabase quarantines session_id === 'gamelab_arcade' across upsertShot & syncSimWatchSessions
  assert.equal(isQuarantinedGameLabShot({ session_id: 'gamelab_arcade' }), true);
  assert.equal(isQuarantinedGameLabShot({ session_id: 'regular_range' }), false);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shotlab-gl-int-'));
  try {
    const db = new SwingDatabase(path.join(tmpDir, 'gl-int.sqlite'));
    const arcadeRaw = {
      id: 'gl_arcade_1',
      ts: '2026-11-30T19:00:00Z',
      session_id: 'gamelab_arcade',
      club: '7I',
      ball: { speed: 118, vla: 18, hla: 0.5, spin: 6500, spin_axis: -2 },
    };
    const analyzedArcade = engine.analyzeShot(arcadeRaw, { clubOverride: '7I' });
    assert.equal(db.upsertShot(analyzedArcade, { source: 'live' }), null, 'upsertShot must quarantine gamelab_arcade');

    const sessDir = path.join(tmpDir, 'Sessions', '2026-11-30');
    fs.mkdirSync(sessDir, { recursive: true });
    const realLine = JSON.stringify({
      ts: '2026-11-30T19:05:00Z',
      shot_num: 1,
      club: '7I',
      ball: { speed: 119, vla: 17.5, hla: 0.4, spin: 6600, spin_axis: -1.5 },
    });
    const arcadeLine = JSON.stringify({
      ts: '2026-11-30T19:06:00Z',
      shot_num: 2,
      session_id: 'gamelab_arcade',
      club: '7I',
      ball: { speed: 62, vla: 22, hla: 1.0, spin: 4200, spin_axis: 0 },
    });
    fs.writeFileSync(path.join(sessDir, 'shots.jsonl'), `${realLine}\n${arcadeLine}\n`, 'utf8');
    const syncRes = db.syncSimWatchSessions(path.join(tmpDir, 'Sessions'), (raw) => engine.analyzeShot(raw, { clubOverride: '7I' }));
    assert.equal(syncRes.shotsImported, 1, 'syncSimWatchSessions imports real shots while quarantining gamelab_arcade');
    assert.equal(db.getSummary().totalShots, 1);
    db.close();
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // 2. sanitizeStudioState VM isolation handles extended gameLab schema cleanly
  const mainSrc = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  const sliceMatch = mainSrc.match(/const VALID_MAT_TYPES[\s\S]+?\nconst runtime = \{/);
  assert.ok(sliceMatch);
  const sanCtx = vm.createContext({ Set, Object, Array, Number, String, Boolean, Math, Date });
  vm.runInContext(`${sliceMatch[0].replace(/\nconst runtime = \{$/, '\n')}; globalThis.__san = sanitizeStudioState;`, sanCtx);
  const glSan = sanCtx.__san({
    gameLab: {
      rendererMode: '2d',
      gameMode: 'scramble',
      teePreset: 'kid',
      cameraMode: 'chase',
      opcdCompleted: ['lidar_dem', 'bogus_stage', 'osm_splines', 'lidar_dem'],
      ctpBestFt: 4.76,
    },
  }).gameLab;
  assert.equal(glSan.rendererMode, '2d');
  assert.equal(glSan.gameMode, 'scramble');
  assert.equal(glSan.teePreset, 'kid');
  assert.equal(glSan.cameraMode, 'chase');
  assert.deepEqual([...glSan.opcdCompleted], ['lidar_dem', 'osm_splines']);
  assert.equal(glSan.ctpBestFt, 4.8);

  // 3. Upgraded index.html CSP + preload exports + gameLabController routing/OPCD/draft logic
  const html = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'index.html'), 'utf8');
  assert.ok(html.includes('vendor/three.bundle.min.js'));
  assert.ok(html.includes('links3d.js'));
  assert.ok(html.includes('id="links-3d-canvas"'));
  assert.ok(html.includes('id="gl-gs-draft-card"'));
  assert.ok(!/onclick\s*=/.test(html), 'Zero inline onclick allowed in index.html');

  const preloadSrc = fs.readFileSync(path.join(__dirname, '..', 'preload.js'), 'utf8');
  for (const fn of ['setShotRoutingMode', 'getGameLabRounds', 'saveGameLabRound', 'onGameLabShot']) {
    assert.ok(preloadSrc.includes(fn), `preload.js must expose ${fn}`);
  }

  const hub = engine.loadDrillsHubData(resolveCompanionRoot());
  const routedModes = [];
  const makeEl = (id, tag = 'div', value = '') => ({
    id,
    tagName: tag.toUpperCase(),
    value,
    checked: false,
    dataset: {},
    style: {},
    innerHTML: '',
    textContent: '',
    width: 640,
    height: 360,
    clientWidth: 0,
    clientHeight: 0,
    classList: {
      _set: new Set(),
      add(c) { this._set.add(c); },
      remove(c) { this._set.delete(c); },
      toggle(c, force) { if (force === undefined) force = !this._set.has(c); if (force) this._set.add(c); else this._set.delete(c); },
      contains(c) { return this._set.has(c); },
    },
    getContext: () => ({
      fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: 'left',
      createLinearGradient: () => ({ addColorStop: () => {} }),
      fillRect: () => {}, strokeRect: () => {}, beginPath: () => {}, arc: () => {},
      stroke: () => {}, fill: () => {}, moveTo: () => {}, lineTo: () => {}, closePath: () => {},
      ellipse: () => {}, save: () => {}, restore: () => {}, setLineDash: () => {}, clearRect: () => {},
      fillText: () => {}, setTransform: () => {},
    }),
    querySelectorAll: () => [],
  });
  const ids = [
    'mode-gamelab', 'gl-track-links', 'gl-track-unreal', 'gl-track-gspro', 'links-canvas', 'links-3d-canvas',
    'gl-routing-badge', 'gl-mode-select', 'gl-tee-select', 'gl-links-title', 'gl-links-holes',
    'gl-links-hud', 'gl-links-players', 'gl-links-aim', 'gl-links-log', 'gl-links-leaderboard',
    'gl-ue-status-grid', 'gl-ue-send-result', 'gl-ue-frame-kicker', 'gl-ue-telemetry-pre',
    'gl-gs-headline', 'gl-gs-cat', 'gl-gs-search', 'gl-gs-course-count', 'gl-gs-opcd-badge', 'gl-gs-opcd-progress',
    'gl-gs-course-list', 'gl-gs-stages', 'gl-gs-detail', 'gl-gs-prep',
    'gl-gs-draft-name', 'gl-gs-draft-loc', 'gl-gs-draft-designer', 'gl-gs-draft-par',
    'gl-gs-draft-holes', 'gl-gs-draft-diff', 'gl-gs-draft-cats', 'gl-gs-draft-preview', 'gl-gs-copy-snippet',
  ];
  const domMap = new Map(ids.map((id) => [id, makeEl(id)]));
  domMap.get('gl-gs-draft-name').value = 'Half Moon Links';
  domMap.get('gl-gs-draft-designer').value = 'ShotLab-OPCD';
  domMap.get('gl-gs-draft-par').value = '72';
  domMap.get('gl-gs-draft-holes').value = '18';
  domMap.get('gl-gs-draft-diff').value = 'challenging';
  const prevDoc = globalThis.document;
  globalThis.document = { querySelectorAll: () => [] };
  try {
    const store = golfMod.createGolfGameStore();
    const snap = {
      simwatchPort: 8765,
      bridgeConnected: true,
      bridgeSourceOk: true,
      bridgeSource: { ok: true, label: 'Test feed', detail: '1 client' },
      bridgePipeline: { rig_running: false, kinovea_backend: '2025' },
      gsproClub: '7I',
      settings: { studio: { gameLab: { activeTrack: 'links', gameMode: 'scramble', teePreset: 'kid', rendererMode: '3d', opcdCompleted: ['lidar_dem'] }, wedgeMatrix: [] } },
      drillsHub: hub,
      currentShot: null,
    };
    const ctrl = gameLabMod.createGameLabController({
      $: (id) => domMap.get(id) || null,
      esc: (s) => String(s ?? ''),
      api: {
        updateStudioState: async () => snap,
        setShotRoutingMode: async (m) => { routedModes.push(m); return { ok: true, shotRoutingMode: m }; },
        getGameLabRounds: async () => ({ rounds: [] }),
      },
      getState: () => snap,
      openDrawerWithDrill: () => {},
      showToast: () => {},
      golfGameStore: store,
    });
    ctrl.init();
    ctrl.render(snap);
    assert.ok(routedModes.includes('gamelab_arcade'), 'Scramble mode must enable gamelab_arcade quarantine routing');
    assert.ok(domMap.get('gl-routing-badge').textContent.includes('Quarantined'));
    assert.ok(ctrl.buildCourseDraftSnippet().includes('half_moon_links_opcd_gsp'));
    domMap.get('gl-gs-draft-name').oninput();
    assert.ok(domMap.get('gl-gs-draft-preview').textContent.includes('half_moon_links_opcd_gsp'));
    ctrl.resetCamera();
    ctrl.onLeaveMode();
    assert.equal(routedModes[routedModes.length - 1], 'practice', 'Leaving 05 Game Lab restores practice routing mode');
  } finally {
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
  }

  // 4. Manual setup walkthrough & Windows rig testing inbox artifacts exist with verified commands
  if (!insideSimWatchCheckout()) return;
  const manualGuidePath = path.resolve(__dirname, '../../docs/GAME_LAB_MANUAL_SETUP.md');
  const inboxPath = path.resolve(__dirname, '../../manual-testing-inbox/game-lab-three-tracks.md');
  assert.ok(fs.existsSync(manualGuidePath), 'docs/GAME_LAB_MANUAL_SETUP.md must exist');
  assert.ok(fs.existsSync(inboxPath), 'manual-testing-inbox/game-lab-three-tracks.md must exist');
  const guide = fs.readFileSync(manualGuidePath, 'utf8');
  for (const needle of ['verify_physics_parity.py', 'validate_course_pack.py', 'register_drills_course.py', 'FullscreenMode=1']) {
    assert.ok(guide.includes(needle), `Manual setup guide must document ${needle}`);
  }
});
