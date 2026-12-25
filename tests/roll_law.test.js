'use strict';
// Roll after carry (docs/FLIGHT_MODEL.md, "Roll after carry"): the law and presets, course-play bounce, how totals are
// chosen in analyzeShot, and the Kids Zone numbers that must not move. The Premier preset's accuracy against
// real shots is in premier_fit.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const physics = require('../engine/physics.js');
const engine = require('../engine/index.js');

const { rollLawYds, resolveGround, GROUND_PRESETS, DEFAULT_GROUND, simulateBallFlight, simulateBounceAndRollout } = physics;
const GROUNDS = Object.keys(GROUND_PRESETS);

// [descentDeg, landingSpeedMph, backSpinRpm, rollYds]
const VECTORS = [
  [11, 55, 2100, 37.148], [25, 58, 2500, 27.764], [36, 62, 2300, 18.011], [40, 60, 3000, 15.027], [42, 56, 4000, 13.103],
  [45, 54, 4500, 11.212], [44, 53, 5500, 10.81], [47, 52, 6500, 8.784], [49, 51, 8000, 7.072], [50, 48, 9500, 5.737],
  [55, 64, 3000, 8.842], [40, 20, 1600, 6.863], [30, 12, 2000, 3.957], [3, 60, 6000, 34.741], [72, 40, 11000, 2.345],
];

test('roll law reproduces the Premier preset vectors', () => {
  for (const [descentDeg, speedMph, backSpinRpm, rollYds] of VECTORS) {
    const got = rollLawYds({ descentDeg, speedMph, backSpinRpm }, 'premier');
    assert.ok(Math.abs(got - rollYds) < 0.0015, `${descentDeg}/${speedMph}/${backSpinRpm}: ${got} vs ${rollYds}`);
  }
});

test('roll falls with descent and spin and rises with speed', () => {
  const descents = [0, 11.4, 15, 19, 22, 28, 34, 40, 46, 52, 58, 65, 80];
  const speeds = [0, 8, 15, 19, 25, 35, 45, 55, 65, 75, 90];
  const spins = [0, 1000, 2000, 3000, 4000, 4500, 5000, 6000, 8000, 11000, 14000];
  const roll = (g, d, v, s) => rollLawYds({ descentDeg: d, speedMph: v, backSpinRpm: s }, g);
  const eps = 1e-9;
  for (const g of GROUNDS) {
    descents.forEach((d, i) => speeds.forEach((v, j) => spins.forEach((s, k) => {
      const y = roll(g, d, v, s);
      assert.ok(Number.isFinite(y) && y >= 0 && y <= GROUND_PRESETS[g].maxRollYds + 16, `${g} ${d}/${v}/${s}: ${y}`);
      if (i) assert.ok(y <= roll(g, descents[i - 1], v, s) + eps, `${g} descent ${d}/${v}/${s}`);
      if (j) assert.ok(y >= roll(g, d, speeds[j - 1], s) - eps, `${g} speed ${d}/${v}/${s}`);
      if (k) assert.ok(y <= roll(g, d, v, spins[k - 1]) + eps, `${g} spin ${d}/${v}/${s}`);
    })));
  }
});

test('roll law and flight are finite for junk input; unknown grounds are the default', () => {
  const junk = [undefined, null, {}, 'x', { speedMph: NaN, descentDeg: 40, backSpinRpm: 3000 },
    { speedMph: Infinity, descentDeg: 40, backSpinRpm: 3000 }, { speedMph: -5, descentDeg: 40, backSpinRpm: 3000 },
    { speedMph: '', descentDeg: null, backSpinRpm: 'abc' }, { speedMph: 1e9, descentDeg: -1e9, backSpinRpm: -1e9 }];
  for (const g of [...GROUNDS, 'classic', '', undefined, 'toString', 42]) {
    for (const landing of junk) {
      const y = rollLawYds(landing, g);
      assert.ok(Number.isFinite(y) && y >= 0, `${String(g)} ${JSON.stringify(landing)}: ${y}`);
    }
    const f = simulateBallFlight({ ballSpeedMph: 140, vlaDeg: 12, totalSpinRpm: 'junk', spinAxisDeg: NaN, ground: g });
    assert.ok(Number.isFinite(f.rollYds) && Number.isFinite(f.totalYds));
  }
  for (const bad of ['', undefined, null, 'classic', 'gspro_soft', 'links', 'toString', '__proto__', 7, {}]) {
    assert.equal(resolveGround(bad), DEFAULT_GROUND);
  }
  for (const g of GROUNDS) assert.equal(resolveGround(g), g);
  assert.equal(DEFAULT_GROUND, 'premier');
});

const SHOTS = [
  { ballSpeedMph: 150, vlaDeg: 9, totalSpinRpm: 2200 },
  { ballSpeedMph: 134, vlaDeg: 14, totalSpinRpm: 3300, hlaDeg: 4, spinAxisDeg: 8 },
  { ballSpeedMph: 110, vlaDeg: 18, totalSpinRpm: 5000 },
  { ballSpeedMph: 90, vlaDeg: 30, totalSpinRpm: 8200 },
  { ballSpeedMph: 45, vlaDeg: 25, totalSpinRpm: 3000 },
];

test('flight totals are carry plus the law, for every ground', () => {
  for (const ground of GROUNDS) {
    for (const s of SHOTS) {
      const f = simulateBallFlight({ ...s, ground, airTempF: 80 });
      assert.equal(f.totalYds, Math.round((f.carryYds + f.rollYds) * 10) / 10);
      assert.ok(Math.abs(f.exact.totalYds - f.exact.carryYds - f.exact.rollYds) < 1e-9);
      assert.ok(Math.abs(f.rollYds - f.exact.rollYds) <= 0.05 + 1e-9);
    }
  }
  assert.equal(simulateBallFlight(SHOTS[0]).totalYds, simulateBallFlight({ ...SHOTS[0], ground: 'premier' }).totalYds);
});

test('fairway bounce on flat ground rolls what the law says, and further downhill than uphill', () => {
  for (const ground of GROUNDS) {
    for (const s of SHOTS) {
      const f = simulateBallFlight({ ...s, ground, airTempF: 80 });
      const at = (slopeX) => simulateBounceAndRollout(f.landingState, { surface: 'fairway', ground, slopeX });
      const flat = at(0);
      assert.ok(Math.abs(flat.rollYds - f.exact.rollYds) <= 0.2,
        `${ground} ${s.ballSpeedMph}: bounce ${flat.rollYds} vs law ${f.exact.rollYds}`);
      assert.ok(flat.bouncePoints.length > 0);
      // Only the rolling phase feels the slope (hops do not), so short rolls can tie at 0.1 yd.
      const [down, up] = [at(-0.05).rollYds, at(0.05).rollYds];
      assert.ok(down >= flat.rollYds && flat.rollYds >= up, `${ground} ${s.ballSpeedMph}: ${down} ${flat.rollYds} ${up}`);
      if (f.exact.rollYds > 8) assert.ok(down > flat.rollYds && flat.rollYds > up, `${ground} ${s.ballSpeedMph} slope`);
    }
  }
});

test('rough rolls no more than 0.6 x the fairway law on flat ground', () => {
  for (const ground of GROUNDS) {
    for (const s of SHOTS) {
      const f = simulateBallFlight({ ...s, ground, airTempF: 80 });
      const rough = simulateBounceAndRollout(f.landingState, { surface: 'rough', ground });
      assert.ok(rough.rollYds <= 0.6 * f.exact.rollYds + 0.2, `${ground} ${rough.rollYds} vs ${f.exact.rollYds}`);
    }
  }
});

// ---- analyzeShot totals
const packet = (ball = {}) => ({
  ShotNumber: 1,
  BallData: { Speed: 134, VLA: 14, HLA: 0, TotalSpin: 3300, SpinAxis: 0, CarryDistance: 0, TotalDistance: 0, ...ball },
});
const carryCard = (shot) => shot.scorecard.cards.find((c) => c.key === 'carry');
const assertRollText = (shot) => {
  const { totalYds, effectiveCarry, rollYds } = shot.metrics;
  assert.ok(Math.abs(totalYds - effectiveCarry - rollYds) < 0.051);
  const card = carryCard(shot);
  assert.equal(card.target, `Total ${Math.round(totalYds)} yds`);
  assert.equal(Number.parseInt(card.delta, 10), Math.round(totalYds) - Math.round(effectiveCarry));
};

test('TotalDistance 0 (a monitor that sends no total) gives carry + modelled roll, never 0', () => {
  const shot = engine.analyzeShot(packet());
  assert.equal(shot.metrics.total, null);
  assert.ok(shot.metrics.totalYds > shot.metrics.effectiveCarry);
  assert.equal(shot.metrics.totalYds, shot.flight.totalYds);
  assertRollText(shot);
});

test('a reported carry with no total is extended by the modelled roll', () => {
  const shot = engine.analyzeShot(packet({ CarryDistance: 230 }));
  assert.equal(shot.metrics.totalYds, Math.round((230 + shot.flight.rollYds) * 10) / 10);
  assertRollText(shot);
});

test('a reported total is used only when it is a positive plausible number', () => {
  const good = engine.analyzeShot(packet({ CarryDistance: 207, TotalDistance: 219.4 }));
  assert.equal(good.metrics.totalYds, 219.4);
  assertRollText(good);
  const spunBack = engine.analyzeShot(packet({ CarryDistance: 100, TotalDistance: 96 }));
  assert.equal(spunBack.metrics.totalYds, 96);
  assert.equal(carryCard(spunBack).delta, '-4 roll');
  for (const bad of [0, -12, 3, 99999, 'n/a', '']) {
    const shot = engine.analyzeShot(packet({ CarryDistance: 207, TotalDistance: bad }));
    assert.equal(shot.metrics.totalYds, Math.round((207 + shot.flight.rollYds) * 10) / 10, `total ${bad}`);
  }
});

test('an unknown saved rollGround gives the Premier totals', () => {
  const at = (rollGround) => engine.analyzeShot(packet(), { rollGround }).metrics;
  const premier = at('premier');
  for (const bad of [undefined, '', 'classic', 'gspro_soft', 'mud']) assert.equal(at(bad).totalYds, premier.totalYds);
});

test('the rollGround setting is sanitised on load and update, and reaches every re-analysis', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  assert.match(src, /rollGround: DEFAULT_GROUND/);
  assert.match(src, /settings\.rollGround = resolveGround\(runtime\.settings\.rollGround\)/);
  assert.match(src, /typeof patch\.rollGround === 'string'/);
  const count = (re) => (src.match(re) || []).length;
  assert.equal(count(/rollGround: runtime\.settings\.rollGround/g), count(/altitudeFt: flightAltitudeFt\(\)/g));
  const html = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'index.html'), 'utf8');
  assert.doesNotMatch(html, /set-roll-ground/, 'with one preset there is nothing to choose');
});

// ---- Kids Zone: totals are compared with stored history and star thresholds, so these are pre-change numbers.
test('Kids Zone totals are unchanged', () => {
  // [ballMph, vlaDeg, spinRpm, carry, total, roll, stars]
  const rows = [
    [12, 12, 1800, 1.4, 1.9, 0.5, 1],
    [24, 18, 2500, 7.9, 8.4, 0.5, 2],
    [34, 24, 3000, 19.8, 20.3, 0.5, 2],
    [55, 20, 2500, 47.9, 57, 9.1, 3],
    [90, 14, 2800, 111.5, 128.1, 16.6, 3],
    [30, 0, 0, 0, 27, 27, 2],
  ];
  for (const [speed, vla, spin, carry, total, roll, stars] of rows) {
    const r = engine.analyzeKidsShot({ ts: 't', ball: { speed, vla, spin } });
    assert.deepEqual([r.carryYds, r.totalYds, r.rollYds, r.starsEarned], [carry, total, roll, stars], `${speed} mph`);
  }
});
