/**
 * ShotLab: classifies stored history as putt / chip / pitch / partial / full from each row's raw shot.
 * SwingDatabase.retypeShots() runs rowClassifier() over every row once per SHOT_TYPE_MODEL_VERSION.
 * Full shots only gain a type; short shots also get their score and verdicts regraded. A user's choice stays.
 */
'use strict';

const { SHOT_TYPE_MODEL_VERSION, isShortType } = require('./shotType');
const { isKidsZoneRawShot } = require('./kids');
const { analyzeShot } = require('./index');

/**
 * { key, compute } for SwingDatabase.retypeShots(). compute(row) returns
 * { status: 'update', fields } or { status: 'user' | 'unusable' | 'kids' }.
 */
function rowClassifier({ calibration = null, altitudeFt = 0, tierId = 'low_hcp', handedness = 'RH', rollGround } = {}) {
  function compute(row) {
    if (row.shot_type_source === 'user') return { status: 'user' };
    let raw = null;
    try { raw = JSON.parse(row.raw_json); } catch { /* counted as unusable below */ }
    if (row.practice_mode === 'kids' || String(row.drill_id || '').toLowerCase().startsWith('kids-')
      || (raw && isKidsZoneRawShot(raw))) return { status: 'kids' };
    const a = raw && analyzeShot(raw, {
      calibration,
      altitudeFt,
      tierId,
      handedness,
      rollGround,
      practiceMode: row.practice_mode || 'real',
      shortGame: row.shot_type_source === 'switch',
      clubOverride: row.club, // putts are never stored, so every row is a swing with a known club
      loft: row.loft_deg,
      targetYds: row.target_yds,
    });
    if (!a) return { status: 'unusable' };
    const fields = { shot_type: a.shotType, shot_type_source: a.shotTypeSource };
    if (isShortType(a.shotType) && row.practice_mode !== 'almost') {
      Object.assign(fields, {
        score: a.scorecard.score,
        sg_shot: a.strokesGained.sg,
        delivery_id: a.delivery.id,
        delivery_name: a.delivery.name,
        strike_location: a.strike.location,
        left_on_table_yds: null,
      });
    }
    return { status: 'update', fields };
  }

  return { key: String(SHOT_TYPE_MODEL_VERSION), compute };
}

module.exports = { rowClassifier };
