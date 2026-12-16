'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { simulateBallFlight, computeDistancePotential } = require('../engine/physics');
const { getClubSpec } = require('../engine/constants');

// TrackMan tour/amateur averages are SANITY BOUNDS, not targets: the model is fitted to FSX Premier
// (tests/premier_fit.test.js, docs/FLIGHT_MODEL.md). Flown in TrackMan's assumed air (sea level, 77 F; TrackMan
// does not publish it). Premier flies drives ~20 ft higher and tour irons ~3-5% shorter than the table for the
// same launch, so apex/descent/7i windows are wider than the table's own spread.
const TM_AIR = { altitudeFt: 0, airTempF: 77 };

test('TrackMan PGA Driver carry, apex, and descent within realistic tolerances', () => {
  const f = simulateBallFlight({ ballSpeedMph: 167, vlaDeg: 10.9, hlaDeg: 0, totalSpinRpm: 2686, spinAxisDeg: 0, ...TM_AIR });
  assert.ok(f.carryYds >= 265 && f.carryYds <= 290, `expected ~275 yds, got ${f.carryYds}`);
  assert.ok(f.totalYds > f.carryYds, 'driver should roll out');
  assert.ok(f.apexFt >= 85 && f.apexFt <= 130, `expected ~96 ft apex (Premier-fitted model ~120), got ${f.apexFt}`);
  assert.ok(f.descentAngleDeg >= 34 && f.descentAngleDeg <= 46, `expected ~38 deg descent, got ${f.descentAngleDeg}`);
  assert.ok(f.points.length >= 10, 'should produce trajectory points');
});

test('TrackMan Amateur Driver & 7-Iron & PW carry accuracy', () => {
  const amDr = simulateBallFlight({ ballSpeedMph: 145, vlaDeg: 12.5, totalSpinRpm: 2600, ...TM_AIR });
  assert.ok(amDr.carryYds >= 225 && amDr.carryYds <= 246, `Am DR carry=${amDr.carryYds}`);

  const pga7 = simulateBallFlight({ ballSpeedMph: 120, vlaDeg: 16.3, totalSpinRpm: 7097, ...TM_AIR });
  // 7i lower bound 160 (table 172): see TM_AIR note; dimple's author reports the same table-vs-shot-data conflict.
  assert.ok(pga7.carryYds >= 160 && pga7.carryYds <= 179, `PGA 7i carry=${pga7.carryYds}`);
  assert.ok(pga7.descentAngleDeg >= 44 && pga7.descentAngleDeg <= 53, `PGA 7i descent=${pga7.descentAngleDeg}`);

  const pgaPW = simulateBallFlight({ ballSpeedMph: 102, vlaDeg: 24.2, totalSpinRpm: 9304, ...TM_AIR });
  assert.ok(pgaPW.carryYds >= 126 && pgaPW.carryYds <= 142, `PGA PW carry=${pgaPW.carryYds}`);
});

test('Spin axis sign convention: negative curves left (-z), positive curves right (+z)', () => {
  const draw = simulateBallFlight({ ballSpeedMph: 145, vlaDeg: 12, hlaDeg: 0, totalSpinRpm: 2600, spinAxisDeg: -14 });
  const fade = simulateBallFlight({ ballSpeedMph: 145, vlaDeg: 12, hlaDeg: 0, totalSpinRpm: 2600, spinAxisDeg: 14 });
  assert.ok(draw.curveYds < -10, `expected left draw curve < -10, got ${draw.curveYds}`);
  assert.ok(fade.curveYds > 10, `expected right fade curve > 10, got ${fade.curveYds}`);
  assert.ok(Math.abs(draw.curveYds + fade.curveYds) < 1.5, 'symmetric curve magnitudes');
});

test('Distance potential quantifies off-center strike loss and +5 mph speed ceiling', () => {
  const spec = getClubSpec('DR');
  // 99 mph club speed with 135 mph ball speed (1.36 smash — toe/heel miss!)
  const actual = simulateBallFlight({ ballSpeedMph: 135, vlaDeg: 12.5, totalSpinRpm: 3500, spinAxisDeg: 14 });
  const pot = computeDistancePotential(
    { ballSpeed: 135, clubSpeed: 99, vla: 12.5, totalSpin: 3500, spinAxis: 14, smash: 1.36 },
    spec,
    actual
  );
  assert.ok(pot.centerStrikeCarryYds > actual.carryYds + 12, `center strike (${pot.centerStrikeCarryYds}) should exceed actual (${actual.carryYds}) by >12 yds`);
  assert.ok(pot.maxCarryAtSpeedYds >= pot.centerStrikeCarryYds, 'max carry >= center strike carry');
  assert.ok(pot.speedUpsideCarryYds > pot.maxCarryAtSpeedYds + 8, '+5 mph upside should add meaningful carry');
  // Anchored to the actual shot (see tests/speed_ceiling.test.js): measured speed, never below actual carry
  assert.equal(pot.speedUpsideMph, 104);
  assert.equal(pot.clubSpeedEstimated, false);
  assert.ok(pot.centerStrikeCarryYds >= pot.actualCarryYds);
  assert.ok(pot.totalLeftOnTableYds >= 15, `expected >=15 yds left on table, got ${pot.totalLeftOnTableYds}`);
  assert.ok(pot.reasons.length >= 1);
});

test('Zero/negative VLA worm-burner and null spinAxis fallback behave cleanly', () => {
  const worm = simulateBallFlight({ ballSpeedMph: 85, vlaDeg: -1.5, hlaDeg: 0, totalSpinRpm: 1200, spinAxisDeg: 0 });
  assert.ok(Number.isFinite(worm.carryYds) && worm.carryYds >= 0);
  assert.ok(Number.isFinite(worm.totalYds) && worm.totalYds >= worm.carryYds);

  const fromSideSpin = simulateBallFlight({
    ballSpeedMph: 145,
    vlaDeg: 12,
    hlaDeg: 0,
    backSpinRpm: 2500,
    sideSpinRpm: 600,
    spinAxisDeg: null,
  });
  assert.ok(fromSideSpin.curveYds > 5, `expected positive right curve from +600 sideSpin when spinAxisDeg is null, got ${fromSideSpin.curveYds}`);
});

test('Altitude increases carry and propagates into computeDistancePotential', () => {
  const sea = simulateBallFlight({ ballSpeedMph: 150, vlaDeg: 12, totalSpinRpm: 2500, altitudeFt: 0 });
  const denver = simulateBallFlight({ ballSpeedMph: 150, vlaDeg: 12, totalSpinRpm: 2500, altitudeFt: 5280 });
  assert.ok(denver.carryYds > sea.carryYds + 8, `Denver (${denver.carryYds}) should carry >8y further than sea level (${sea.carryYds})`);

  const spec = getClubSpec('DR');
  const potDenver = computeDistancePotential(
    { ballSpeed: 146, clubSpeed: 99, vla: 12.2, totalSpin: 2450, spinAxis: 0, smash: 1.47 },
    spec,
    denver,
    { altitudeFt: 5280 }
  );
  assert.ok(potDenver.maxCarryAtSpeedYds >= denver.carryYds - 2, 'Altitude should apply consistently to counterfactual sims');
});


test('aero override applies to one call only and defaults are unchanged', () => {
  const P = require('../engine/physics.js');
  const shot = { ballSpeedMph: 134.9, vlaDeg: 18.1, hlaDeg: -2.9, totalSpinRpm: 3899, spinAxisDeg: 17.2, includePoints: false };
  const base = P.simulateBallFlight(shot);
  const draggy = P.simulateBallFlight({ ...shot, aero: { dCdBase: 0.2, cd0Floor: 0.28, cd0Mid: 0.3 } });
  assert.ok(draggy.carryYds < base.carryYds - 10, `${draggy.carryYds} vs ${base.carryYds}`);
  assert.equal(P.simulateBallFlight(shot).carryYds, base.carryYds);
  assert.ok(Object.isFrozen(P.DEFAULT_AERO));
});

test('air temperature changes density like altitude; 59F is unchanged', () => {
  const P = require('../engine/physics.js');
  assert.equal(P.densityAltitudeFt(1000, 59), 1000);
  const hot = P.densityAltitudeFt(0, 80);
  assert.ok(hot > 1100 && hot < 1200, `80F sea level -> ${hot} ft`);
  const shot = { ballSpeedMph: 140, vlaDeg: 14, totalSpinRpm: 2800, includePoints: false };
  const std = P.simulateBallFlight(shot).carryYds;
  const warm = P.simulateBallFlight({ ...shot, airTempF: 80 }).carryYds;
  assert.ok(warm > std + 1, `warm ${warm} vs std ${std}`);
  assert.equal(P.simulateBallFlight({ ...shot, airTempF: 59 }).carryYds, std);
});

test('dimple equation set flies a sane driver', () => {
  const P = require('../engine/physics.js');
  const f = P.simulateBallFlight({ ballSpeedMph: 167, vlaDeg: 10.9, totalSpinRpm: 2686, includePoints: false,
    aero: { form: 'dimple', spinTau: 25 } });
  assert.ok(f.carryYds > 255 && f.carryYds < 300, `dimple DR carry ${f.carryYds}`);
});

test('aero overrides: bad values are ignored, a misspelled form is an error, nested calls keep the defaults', () => {
  const P = require('../engine/physics.js');
  const shot = { ballSpeedMph: 150, vlaDeg: 12, totalSpinRpm: 2900, includePoints: false };
  const def = P.simulateBallFlight(shot).carryYds;
  assert.equal(P.simulateBallFlight({ ...shot, aero: { dCdBase: undefined, spinTau: 0, dClMax: 'x' } }).carryYds, def);
  assert.throws(() => P.simulateBallFlight({ ...shot, aero: { form: 'Dimple' } }), /aero.form/);
  // a terrain callback that itself simulates (no aero) must see the defaults, not the outer override
  let inner = null;
  P.simulateBallFlight({ ...shot, aero: { dCdBase: 0.3 }, terrainHeightFn: () => {
    if (inner === null) inner = P.simulateBallFlight(shot).carryYds;
    return 0;
  } });
  assert.equal(inner, def);
});

test('flight result carries unrounded numbers for fitting', () => {
  const P = require('../engine/physics.js');
  const r = P.simulateBallFlight({ ballSpeedMph: 120, vlaDeg: 16, totalSpinRpm: 7000, includePoints: false });
  assert.ok(Math.abs(r.exact.carryYds - r.carryYds) <= 0.05);
  assert.ok(Math.abs(r.exact.apexFt - r.apexFt) <= 0.05);
  assert.ok(Math.abs(r.exact.descentAngleDeg - r.descentAngleDeg) <= 0.05);
});

test('dimple form has no spin-ratio cap (wedge spin ratios above 0.65 still change Cd/Cl); shotlab form keeps it', () => {
  const P = require('../engine/physics.js');
  const R = 0.021335;
  const at = (sr, form) => P.aeroCoeffs(20, (sr * 20) / R, { ...P.DEFAULT_AERO, form });
  assert.notEqual(at(1.1, 'dimple').cd, at(0.65, 'dimple').cd);
  assert.ok(Number.isFinite(at(50, 'dimple').cd) && Number.isFinite(at(50, 'dimple').cl));
  assert.equal(at(1.1, 'shotlab').cd, at(0.65, 'shotlab').cd);
});

test('AERO_CALIBRATION names the air the coefficients were fitted in', () => {
  const P = require('../engine/physics.js');
  assert.ok(Number.isFinite(P.AERO_CALIBRATION.altitudeFt));
  assert.ok(P.AERO_CALIBRATION.airTempF >= 20 && P.AERO_CALIBRATION.airTempF <= 115);
});
