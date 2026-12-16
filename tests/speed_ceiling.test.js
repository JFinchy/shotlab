'use strict';
// "+5 mph Ceiling" and the rest of the Clubface Strike & Potential ladder must be anchored to the actual shot:
// Actual Carry <= Center Strike <= Max @ Speed < +5 mph Ceiling, whatever the launch monitor sends.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { simulateBallFlight, computeDistancePotential, formatSpeedCeiling, SPEED_CEILING_TOOLTIP } = require('../engine/physics');
const { getClubSpec } = require('../engine/constants');
const engine = require('../engine');

function potentialFor(clubCode, m, lmCarry) {
  const flight = simulateBallFlight({
    ballSpeedMph: m.ballSpeed, vlaDeg: m.vla, hlaDeg: 0, totalSpinRpm: m.totalSpin, spinAxisDeg: m.spinAxis, includePoints: false,
  });
  const smash = m.clubSpeed ? Math.round((m.ballSpeed / m.clubSpeed) * 100) / 100 : null;
  const pot = computeDistancePotential({ ...m, smash }, getClubSpec(clubCode), {
    ...flight, carryYds: lmCarry ?? flight.carryYds, physicsCarryYds: flight.carryYds,
  });
  return { pot, flight };
}

function assertLadder(pot, label) {
  assert.ok(pot.centerStrikeCarryYds === null || pot.centerStrikeCarryYds >= pot.actualCarryYds,
    `${label}: Center Strike ${pot.centerStrikeCarryYds} < actual ${pot.actualCarryYds}`);
  assert.ok(pot.maxCarryAtSpeedYds >= (pot.centerStrikeCarryYds ?? pot.actualCarryYds),
    `${label}: Max @ Speed ${pot.maxCarryAtSpeedYds} < Center Strike ${pot.centerStrikeCarryYds}`);
  assert.ok(pot.speedUpsideCarryYds > pot.maxCarryAtSpeedYds,
    `${label}: +5 mph Ceiling ${pot.speedUpsideCarryYds} <= Max @ Speed ${pot.maxCarryAtSpeedYds}`);
}

// Screenshot: Center Flush 8I (forged blade), 81.9 mph measured club speed, smash 1.42 (above the 1.34 ideal),
// LM carry 160 and Center/Max both 160, but the old ceiling read "156 yds (@86.9)".
const SCREENSHOT_8I = { ballSpeed: 116, clubSpeed: 81.9, vla: 18, totalSpin: 6500, spinAxis: -15 };

test('Screenshot scenario: flush 8I carrying 160 gets a +5 mph ceiling above 160', () => {
  const { pot } = potentialFor('8I', SCREENSHOT_8I, 160);
  assert.equal(pot.actualCarryYds, 160);
  assert.equal(pot.speedUpsideMph, 86.9);
  assert.equal(pot.clubSpeedEstimated, false);
  assert.ok(pot.speedUpsideCarryYds > 160, `ceiling ${pot.speedUpsideCarryYds} should exceed actual carry 160`);
  assertLadder(pot, 'screenshot');
  // +5 mph on ~82 mph is ~6% more speed: expect a real but sane gain (not 0, not 30 yds)
  const gain = pot.speedUpsideCarryYds - pot.maxCarryAtSpeedYds;
  assert.ok(gain >= 4 && gain <= 18, `ceiling gain over Max @ Speed should be 4-18 yds, got ${gain}`);
});

test('Estimated club speed (sticker missed): ceiling still anchored, speed flagged as estimated', () => {
  const { pot } = potentialFor('8I', { ...SCREENSHOT_8I, clubSpeed: null }, 160);
  assert.equal(pot.clubSpeedEstimated, true);
  assert.equal(pot.centerStrikeCarryYds, null, 'strike loss is unmeasurable without club speed');
  const estSpeed = 116 / getClubSpec('8I').smash.ideal;
  assert.ok(Math.abs(pot.speedUpsideMph - (estSpeed + 5)) < 0.15, `est. +5 speed ${pot.speedUpsideMph} vs ${estSpeed + 5}`);
  assert.ok(pot.speedUpsideCarryYds > 160);
  assertLadder(pot, 'estimated');
});

test('Measured club speed is not flagged as estimated and is used as-is', () => {
  const { pot } = potentialFor('7I', { ballSpeed: 113, clubSpeed: 82.5, vla: 17.8, totalSpin: 6800, spinAxis: -4 });
  assert.equal(pot.clubSpeedEstimated, false);
  assert.equal(pot.speedUpsideMph, 87.5);
  assertLadder(pot, '7I measured');
});

test('Mishit 8I (low smash): center strike recovers distance, ceiling builds on Max @ Speed', () => {
  const { pot, flight } = potentialFor('8I', { ballSpeed: 100, clubSpeed: 81.9, vla: 21, totalSpin: 8400, spinAxis: 9 });
  assert.ok(pot.strikeLossYds > 5, `expected a real strike loss, got ${pot.strikeLossYds}`);
  assert.ok(pot.centerStrikeCarryYds > flight.carryYds + 5);
  assertLadder(pot, 'mishit');
});

test('Ladder holds across a sweep of clubs, smash, launch and LM-vs-physics carry offsets', () => {
  const cases = [];
  for (const [club, cs] of [['DR', 100], ['5I', 86], ['7I', 82], ['8I', 80], ['PW', 74]]) {
    const spec = getClubSpec(club);
    for (const smashMul of [0.88, 0.96, 1.0, 1.06]) {
      for (const dVla of [-4, 0, 4]) {
        for (const spinMul of [0.75, 1.0, 1.25]) {
          for (const lmOffset of [-8, 0, 8]) {
            cases.push({ club, m: {
              ballSpeed: cs * spec.smash.ideal * smashMul, clubSpeed: cs, vla: spec.vla.ideal + dVla,
              totalSpin: spec.spin.ideal * spinMul, spinAxis: 8,
            }, lmOffset });
          }
        }
      }
    }
  }
  for (const { club, m, lmOffset } of cases) {
    const base = simulateBallFlight({ ballSpeedMph: m.ballSpeed, vlaDeg: m.vla, totalSpinRpm: m.totalSpin, spinAxisDeg: m.spinAxis, includePoints: false });
    const { pot } = potentialFor(club, m, Math.round((base.carryYds + lmOffset) * 10) / 10);
    assertLadder(pot, `${club} ${JSON.stringify(m)} lm${lmOffset}`);
  }
});

test('Engine analyzeShot: no club read shows an estimated ceiling instead of a blank', () => {
  const ball = { speed: 116, vla: 18, hla: 1, spin: 6500, spin_axis: -15, carry: 160 };
  const read = engine.analyzeShot({ ts: 't', shot_num: 1, club: '8I', ball, club_data: { speed: 81.9, aoa: -4, path: 1 } }, { clubOverride: '8I' });
  assert.equal(read.potential.clubSpeedEstimated, false);
  assert.ok(read.potential.speedUpsideCarryYds > read.potential.maxCarryAtSpeedYds);
  const miss = engine.analyzeShot({ ts: 't', shot_num: 2, club: '8I', ball }, { clubOverride: '8I' });
  assert.equal(miss.metrics.clubSpeed, null, 'measured club speed is never invented');
  assert.equal(miss.potential.clubSpeedEstimated, true);
  assert.ok(miss.potential.speedUpsideCarryYds > miss.potential.maxCarryAtSpeedYds);
});

test('Ceiling tile text marks estimated club speed "est." and the tile explains itself', () => {
  assert.equal(formatSpeedCeiling({ speedUpsideCarryYds: 170.4, speedUpsideMph: 86.9, clubSpeedEstimated: false }), '170 yds (@86.9)');
  assert.equal(formatSpeedCeiling({ speedUpsideCarryYds: 170.4, speedUpsideMph: 91.6, clubSpeedEstimated: true }), '170 yds (@91.6 est.)');
  assert.equal(formatSpeedCeiling({ speedUpsideCarryYds: null }), '—');
  assert.equal(formatSpeedCeiling(null), '—');
  assert.match(SPEED_CEILING_TOOLTIP, /^\+5 mph Ceiling = estimated carry of this same strike with 5 mph more club speed/);

  const html = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'index.html'), 'utf8');
  assert.match(html, /id="pot-speed-why"/, 'ceiling tile needs a "?" help button');
  const app = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'app.js'), 'utf8');
  assert.match(app, /formatSpeedCeiling\(pot\)/, 'renderer must use the shared formatter');
  assert.match(app, /SPEED_CEILING_TOOLTIP/, 'renderer must bind the shared tooltip');
});

test('Putts and tiny ball-only shots get no estimated +5 mph ceiling', () => {
  const putt = engine.analyzeShot({ ts: 't', shot_num: 3, club: 'PT', ball: { speed: 8, vla: 2, hla: 0, spin: 300, spin_axis: 0, carry: 5 } }, { clubOverride: 'PT' });
  assert.ok(!putt.potential.speedUpsideCarryYds, 'no ceiling for a putt');
  assert.equal(putt.potential.clubSpeedEstimated, false);
});
