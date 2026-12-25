'use strict';
// The flight model's real target: FSX Premier's own carry/apex/descent for the same launch (docs/FLIGHT_MODEL.md).
// Six typical full shots (2 per club, either side of the median carry) from the 2026-12-06 Premier export,
// printed by `node shotlab/tools/fit_flight.js <export.csv> --temp 80 --fixture`. Premier was set to 80 F;
// ShotLab flies them in physics.js AERO_CALIBRATION air. Fails if a physics change drifts away from Premier.
const test = require('node:test');
const assert = require('node:assert/strict');
const physics = require('../engine/physics.js');

// [ballMph, vlaDeg, hlaDeg, totalSpinRpm, spinAxisDeg, sideSpin, backSpin, premierCarryYds, premierApexFt, premierDescentDeg]
const PREMIER = {
  '58 deg': [[92.9, 21.8, 0.2, 8225, -2.5, -358, 8217, 118.4, 68.2, 44.7], [91.5, 33, 4, 2875, -6.6, -328, 2856, 127.4, 100.6, 50.5]],
  Driver: [[134.9, 18.1, -2.9, 3899, 17.2, 1152, 3725, 206.1, 118.6, 47.5], [131.6, 13.9, -0.6, 3324, 4.7, 272, 3313, 206.6, 88.2, 40.3]],
  '7 iron': [[109.4, 17.9, 0.1, 4950, -10.9, -939, 4860, 153.8, 76.5, 42.4], [111.3, 19.5, 3.4, 5350, -16.6, -1525, 5128, 155.1, 86.1, 45.2]],
};

// Premier's total (carry + roll) for the same six shots, in the same order.
const PREMIER_TOTAL = {
  '58 deg': [127.8, 138.0],
  Driver: [218.4, 221.6],
  '7 iron': [165.7, 166.0],
};

const fly = ([speed, vla, hla, spin, axis]) => physics.simulateBallFlight({
  ballSpeedMph: speed, vlaDeg: vla, hlaDeg: hla, totalSpinRpm: spin, spinAxisDeg: axis,
  altitudeFt: physics.AERO_CALIBRATION.altitudeFt, airTempF: physics.AERO_CALIBRATION.airTempF, includePoints: false,
});

test('ShotLab matches FSX Premier on real shots (carry within 3 yds each, 1.5 yds on average)', () => {
  let sum = 0;
  let n = 0;
  for (const [club, shots] of Object.entries(PREMIER)) {
    for (const s of shots) {
      const f = fly(s);
      const [carry, apex, descent] = s.slice(7);
      assert.ok(Math.abs(f.carryYds - carry) <= 3, `${club} carry ${f.carryYds} vs Premier ${carry}`);
      assert.ok(Math.abs(f.apexFt - apex) <= 8, `${club} apex ${f.apexFt} ft vs Premier ${apex}`);
      assert.ok(Math.abs(f.descentAngleDeg - descent) <= 1.5, `${club} descent ${f.descentAngleDeg} vs Premier ${descent}`);
      sum += Math.abs(f.carryYds - carry);
      n++;
    }
  }
  assert.ok(sum / n <= 1.5, `mean carry error ${(sum / n).toFixed(2)} yds`);
});

test('ShotLab total matches FSX Premier on the same shots (within 3 yds each)', () => {
  for (const [club, shots] of Object.entries(PREMIER)) {
    shots.forEach((s, i) => {
      const f = fly(s);
      const total = PREMIER_TOTAL[club][i];
      assert.ok(Math.abs(f.totalYds - total) <= 3, `${club} total ${f.totalYds} vs Premier ${total}`);
    });
  }
});
