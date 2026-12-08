'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const engine = require('../engine');
const { DEMO_SHOTS } = require('../engine/demo_shots');
const charts = require('../renderer/charts');
const PL = require('../engine/practiceLayout');

test('Scorecard & Coupled Lab Matrix top-right Goal tags show goal measurements without echoing raw values', () => {
  const demo = DEMO_SHOTS.find((d) => d.id === 'flipping_floater_7i') || DEMO_SHOTS[0];
  const analysis = engine.analyzeShot(demo, { clubOverride: '7I', tierId: 'low_hcp' });

  for (const c of analysis.scorecard.cards) {
    assert.ok(typeof c.goal === 'string' && c.goal.length > 0, `card ${c.key} should have a goal string`);
    assert.match(c.goal, /^Goal /, `measured card ${c.key} goal should start with "Goal ": got "${c.goal}"`);
    assert.notEqual(c.goal.trim(), String(c.value).trim(), `card ${c.key} goal must not duplicate value`);
    if (c.unit) {
      assert.notEqual(c.goal.trim(), `${c.value} ${c.unit}`.trim(), `card ${c.key} goal must not duplicate value+unit`);
    }
    const pill = PL.formatMetricGoalPill(c);
    const foot = PL.formatMetricFootLeft(c, pill);
    assert.notEqual(foot, pill, `card ${c.key} footer must not duplicate goal pill`);
  }

  // Green ballSpeed & smash tiles must never show contradictory negative deltas in footer
  const pure = engine.analyzeShot(DEMO_SHOTS.find((d) => d.id === 'pure_7i'), { clubOverride: '7I', tierId: 'low_hcp' });
  const pureBs = pure.scorecard.cards.find((c) => c.key === 'ballSpeed');
  const pureSm = pure.scorecard.cards.find((c) => c.key === 'smash');
  if (pureBs.grade === 'green') {
    assert.match(PL.formatMetricFootLeft(pureBs, PL.formatMetricGoalPill(pureBs)), /^\+/, 'green ballSpeed footer should be positive vs target');
  }
  if (pureSm.grade === 'green') {
    assert.match(PL.formatMetricFootLeft(pureSm, PL.formatMetricGoalPill(pureSm)), /^\+/, 'green smash footer should be positive vs greenMin');
  }

  // Every coupled card shows a Goal pill (never echoing VLA/Spin/Smash/Carry raw numbers)
  assert.equal(analysis.coupledSignals.cards.length, 4);
  for (const cc of analysis.coupledSignals.cards) {
    assert.ok(typeof cc.goal === 'string' && cc.goal.startsWith('Goal '), `coupled card ${cc.id} should have Goal measurement, got "${cc.goal}"`);
    assert.equal(cc.delta, cc.goal);
  }

  // Benchmark tier changes the goal measurements on Coupled D-Plane card
  const tour = engine.analyzeShot(demo, { clubOverride: '7I', tierId: 'tour_pro' });
  const mid = engine.analyzeShot(demo, { clubOverride: '7I', tierId: 'mid_hcp' });
  assert.notEqual(
    tour.coupledSignals.cards.find((c) => c.id === 'dplaneShape').goal,
    mid.coupledSignals.cards.find((c) => c.id === 'dplaneShape').goal,
    'Tour Pro and Mid HCP should show different D-Plane goal windows'
  );
});

test('Honesty guards: missing ball metrics, missing club read, slow chips, and Kids-Asleep mode', () => {
  const demo = DEMO_SHOTS.find((d) => d.id === 'pure_7i') || DEMO_SHOTS[0];

  // Kids-Asleep (almost) mode: scorecard + coupledSignals stay honest
  const almost = engine.analyzeShot(demo, { clubOverride: '7I', practiceMode: 'almost' });
  const almostCarry = almost.scorecard.cards.find((c) => c.key === 'carry');
  const almostHla = almost.scorecard.cards.find((c) => c.key === 'hla');
  assert.equal(almostCarry.goal, 'Foam N/A');
  assert.equal(PL.formatMetricFootLeft(almostCarry, almostCarry.goal), 'Quiet mode');
  assert.equal(almostHla.goal, 'Goal ±1.5°');
  assert.equal(almost.coupledSignals.cards.find((c) => c.id === 'launchSpin').goal, 'Quiet Mode');
  assert.equal(almost.coupledSignals.cards.find((c) => c.id === 'dplaneShape').goal, 'Goal HLA ±1.5°');
  assert.match(almost.coupledSignals.cards.find((c) => c.id === 'turfStrike').goal, /^Goal AoA /);
  assert.equal(almost.coupledSignals.cards.find((c) => c.id === 'speedEfficiency').goal, 'Quiet Mode');

  // Missing club sticker read: club metrics report "no club read"
  const noClub = engine.analyzeShot({ ball: { speed: 115, vla: 18, hla: 0.5, spin: 6800, spin_axis: -1 } }, { clubOverride: '7I' });
  const noClubSmash = noClub.scorecard.cards.find((c) => c.key === 'smash');
  assert.equal(noClubSmash.goal, 'No Read');
  assert.equal(PL.formatMetricFootLeft(noClubSmash, noClubSmash.goal), 'no club read');
  assert.equal(noClub.coupledSignals.cards.find((c) => c.id === 'turfStrike').goal, 'Need Sticker');

  // Missing BALL metrics with valid club read: must say "Not measured", NEVER "no club read"!
  const missingBall = engine.analyzeShot({
    ball: { speed: 115, vla: null, hla: null, spin: null, spin_axis: null },
    club_data: { speed: 85, path: 1.2, aoa: -4.0 },
  }, { clubOverride: '7I' });
  for (const k of ['vla', 'backSpin', 'hla', 'spinAxis']) {
    const card = missingBall.scorecard.cards.find((c) => c.key === k);
    assert.equal(card.source, 'missing');
    assert.equal(PL.formatMetricFootLeft(card, PL.formatMetricGoalPill(card)), 'Not measured', `${k} must not blame club read`);
  }

  // Slow chip (clubSpeed > 0 so clubRead=true, but < 20 mph so smash=null): turfStrike must NOT show Smash goal
  const slowChip = engine.analyzeShot({
    ball: { speed: 22, vla: 28, hla: 0.4, spin: 3800, spin_axis: 0 },
    club_data: { speed: 18, path: -1.0, aoa: -4.5 },
  }, { clubOverride: 'SW' });
  const chipTurf = slowChip.coupledSignals.cards.find((c) => c.id === 'turfStrike');
  assert.equal(chipTurf.verdict, 'SHORT GAME / CHIP');
  assert.match(chipTurf.goal, /^Goal AoA /, 'slow chip turfStrike goal should not advertise paused Smash Factor');
  const chipSmash = slowChip.scorecard.cards.find((c) => c.key === 'smash');
  assert.equal(PL.formatMetricFootLeft(chipSmash, PL.formatMetricGoalPill(chipSmash)), 'Not measured');
});

test('renderCoupledSignalsGrid renders Goal badges, drag-and-drop attributes, custom order, and hidden filter', () => {
  const demo = DEMO_SHOTS.find((d) => d.id === 'pure_7i') || DEMO_SHOTS[0];
  const analysis = engine.analyzeShot(demo, { clubOverride: '7I' });

  const html = charts.renderCoupledSignalsGrid(analysis.coupledSignals, {
    order: ['speedEfficiency', 'dplaneShape', 'launchSpin', 'turfStrike'],
    hidden: ['turfStrike'],
  });
  assert.ok(html.includes('data-visible-count="3"'), 'should reflect 3 visible coupled cards');
  assert.ok(html.includes('draggable="true"'), 'coupled cards should be draggable');
  assert.ok(!html.includes('data-coupled-id="turfStrike"'), 'hidden card should be excluded');
  const idxSpeed = html.indexOf('data-coupled-id="speedEfficiency"');
  const idxDplane = html.indexOf('data-coupled-id="dplaneShape"');
  const idxLaunch = html.indexOf('data-coupled-id="launchSpin"');
  assert.ok(idxSpeed > 0 && idxSpeed < idxDplane && idxDplane < idxLaunch, 'cards should follow custom drag order');
  assert.ok(html.includes('Goal '), 'top-right badge should render Goal measurement');

  const emptyHtml = charts.renderCoupledSignalsGrid(analysis.coupledSignals, {
    hidden: ['launchSpin', 'turfStrike', 'dplaneShape', 'speedEfficiency'],
  });
  assert.ok(emptyHtml.includes('Tiles &amp; Layout'), 'hiding all coupled cards should show restore hint');
});

test('practiceLayout module: sanitization, partial patches, prototype safety, presets, reorderKeys & moveKeyByStep', () => {
  const def = PL.defaultPracticeLayout();
  assert.equal(def.metricOrder.length, 15);
  assert.equal(def.liveOrder.length, 4);
  assert.equal(def.coupledOrder.length, 4);
  assert.equal(def.kpiOrder.length, 5);
  assert.equal(def.sections.faultCoach, true);

  // Full custom patch with bogus, duplicate, and prototype-pollution keys
  const protoPayload = JSON.parse('{"sections":{"faultCoach":false,"__proto__":{"polluted":true},"constructor":false,"bogus":false},"metricOrder":["smash","aoa","bogus","smash"],"hiddenMetrics":["descent","shaftLean","fakeMetric","descent"],"liveOrder":["box-strike","box-shape"],"hiddenLive":["box-club"],"coupledOrder":["dplaneShape","launchSpin"],"hiddenCoupled":["speedEfficiency"],"kpiOrder":["sg","smash"],"hiddenKpis":["ballSpeed","bogus"]}');
  const updated = PL.sanitizePracticeLayout(protoPayload, def);

  assert.equal(updated.sections.faultCoach, false);
  assert.equal(updated.sections.liveBoxes, true);
  assert.equal(Object.hasOwn(updated.sections, 'bogus'), false);
  assert.equal(Object.hasOwn(updated.sections, 'constructor'), false);
  assert.equal(({}).polluted, undefined, 'Object.prototype must not be polluted');

  assert.equal(updated.metricOrder[0], 'smash');
  assert.equal(updated.metricOrder[1], 'aoa');
  assert.equal(updated.metricOrder.length, 15);
  assert.ok(!updated.metricOrder.includes('bogus'));
  assert.deepEqual(updated.hiddenMetrics, ['descent', 'shaftLean']);

  assert.equal(updated.liveOrder[0], 'box-strike');
  assert.equal(updated.liveOrder[1], 'box-shape');
  assert.equal(updated.liveOrder.length, 4);
  assert.deepEqual(updated.hiddenLive, ['box-club']);

  assert.equal(updated.coupledOrder[0], 'dplaneShape');
  assert.equal(updated.coupledOrder[1], 'launchSpin');
  assert.deepEqual(updated.hiddenCoupled, ['speedEfficiency']);

  assert.equal(updated.kpiOrder[0], 'sg');
  assert.equal(updated.kpiOrder[1], 'smash');
  assert.equal(updated.kpiOrder.length, 5);
  assert.deepEqual(updated.hiddenKpis, ['ballSpeed']);

  // Partial / null / non-array patch must preserve existing saved lists!
  const partial = PL.sanitizePracticeLayout({
    sections: { faultCoach: true },
    hiddenMetrics: null,
    metricOrder: 'not-an-array',
    kpiOrder: undefined,
  }, updated);
  assert.equal(partial.sections.faultCoach, true);
  assert.equal(partial.metricOrder[0], 'smash');
  assert.deepEqual(partial.hiddenMetrics, ['descent', 'shaftLean']);
  assert.equal(partial.kpiOrder[0], 'sg');
  assert.deepEqual(partial.hiddenKpis, ['ballSpeed']);

  // Non-plain input (array) falls back to prev safely
  const arrInput = PL.sanitizePracticeLayout(['bad'], updated);
  assert.deepEqual(arrInput, updated);

  // Every preset validates cleanly with zero unknown keys
  for (const [name, preset] of Object.entries(PL.PRACTICE_LAYOUT_PRESETS)) {
    const clean = PL.sanitizePracticeLayout(preset);
    assert.equal(clean.metricOrder.length, 15, `preset ${name} metricOrder`);
    assert.equal(clean.liveOrder.length, 4, `preset ${name} liveOrder`);
    assert.equal(clean.coupledOrder.length, 4, `preset ${name} coupledOrder`);
    assert.equal(clean.kpiOrder.length, 5, `preset ${name} kpiOrder`);
  }

  // reorderKeys & moveKeyByStep
  assert.deepEqual(PL.reorderKeys(['a', 'b', 'c', 'd'], 'c', 'a', false), ['c', 'a', 'b', 'd']);
  assert.deepEqual(PL.reorderKeys(['a', 'b', 'c', 'd'], 'a', 'c', true), ['b', 'c', 'a', 'd']);
  assert.deepEqual(PL.moveKeyByStep(['a', 'b', 'c'], 'b', -1), ['b', 'a', 'c']);
  assert.deepEqual(PL.moveKeyByStep(['a', 'b', 'c'], 'b', 1), ['a', 'c', 'b']);
  assert.deepEqual(PL.moveKeyByStep(['a', 'b', 'c'], 'a', -1), ['a', 'b', 'c']);
});

test('main.js & renderer/index.html wire shared practiceLayout module, strict CSP, and ARIA tabs', () => {
  const mainSrc = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  assert.ok(mainSrc.includes("require('./engine/practiceLayout')"), 'main.js should import shared practiceLayout module');

  const html = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'index.html'), 'utf8');
  assert.ok(!/\sonclick\s*=/.test(html), 'strict CSP: zero inline onclick handlers');
  assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html), 'strict CSP: zero inline <script> blocks');
  assert.ok(html.includes('<script src="../engine/practiceLayout.js"></script>'), 'index.html should load shared practiceLayout.js');
  assert.ok(html.includes('id="settings-tab-seg"') && html.includes('aria-controls="settings-pane-layout"'), 'Settings dialog should expose accessible tabs');
  assert.ok(html.includes('id="settings-pane-layout"') && html.includes('role="tabpanel"'), 'Settings dialog should expose tabpanel role');
  assert.ok(html.includes('data-open-layout-settings="1"'), 'Practice view should include Customize Tiles shortcut');
  assert.ok(html.includes('class="card-drag-handle" draggable="true"'), 'Broadcast boxes should have drag handles');
  assert.ok(html.includes('id="prac-tape-rail"'), 'Session Shot Tape should have toggleable rail id');
});
