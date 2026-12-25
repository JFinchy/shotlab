/**
 * ShotLab — keeps stored shot history on one roll model.
 *
 * total_yds (and, off the tee, sg_shot) in swings.sqlite depend on the roll law and the roll ground (physics.js).
 * SwingDatabase.retotalShots() runs rowRetotaler() over every row when either changes. Carry is never touched.
 */
'use strict';

const { simulateBallFlight, resolveGround } = require('./physics');
const { getClubSpec } = require('./constants');
const { computeShotStrokesGained } = require('./strokesGained');
const { isKidsZoneRawShot } = require('./kids');
const { normalizeRawShot, reportedTotalYds } = require('./index');

/** Bump when the roll law or its constants change, so stored totals are recomputed at the next start. */
const ROLL_MODEL_VERSION = 1;

/**
 * { key, compute } for SwingDatabase.retotalShots(). compute(row) returns
 * { status: 'update', total_yds, sg_shot } or { status: 'reported' | 'unusable' | 'kids' }.
 */
function rowRetotaler({ rollGround, altitudeFt = 0, tierId = 'low_hcp', customLofts = null } = {}) {
  const ground = resolveGround(rollGround);

  function compute(row) {
    let raw = null;
    try { raw = JSON.parse(row.raw_json); } catch { /* counted as unusable below */ }
    if (row.practice_mode === 'kids' || String(row.drill_id || '').toLowerCase().startsWith('kids-')
      || (raw && isKidsZoneRawShot(raw))) return { status: 'kids' };
    const norm = normalizeRawShot(raw);
    const carry = row.carry_yds;
    if (!norm || !Number.isFinite(carry)) return { status: 'unusable' };
    const m = norm.metrics;
    if (reportedTotalYds(m.total, m.carry) !== null) return { status: 'reported' };

    const clubSpec = getClubSpec(row.club, customLofts);
    const flight = simulateBallFlight({
      ballSpeedMph: m.ballSpeed,
      vlaDeg: m.vla ?? clubSpec.vla.ideal,
      hlaDeg: m.hla ?? 0,
      totalSpinRpm: m.totalSpin ?? clubSpec.spin.ideal,
      spinAxisDeg: m.spinAxis ?? 0,
      altitudeFt,
      ground,
      includePoints: false,
    });
    const totalYds = Math.round((carry + flight.rollYds) * 10) / 10;

    // Only tee shots are scored on total. Apply the change the new total makes, at one tier, to the stored value,
    // so a tier or target picked when the shot was hit is not rewritten here.
    let sg = row.sg_shot;
    if (Number.isFinite(sg) && (clubSpec.category === 'driver' || clubSpec.category === 'wood')) {
      const at = (total) => computeShotStrokesGained({
        clubSpec, carryYds: carry, totalYds: total, offlineYds: row.offline_yds, tierId,
      }).sg;
      const after = at(totalYds);
      const before = at(row.total_yds);
      if (after !== null && before !== null) sg = Math.round((sg + after - before) * 100) / 100;
    }
    return { status: 'update', total_yds: totalYds, sg_shot: sg };
  }

  return { key: `${ROLL_MODEL_VERSION}:${ground}`, compute };
}

module.exports = { ROLL_MODEL_VERSION, rowRetotaler };
