/**
 * ShotLab: classifies stored history as putt / chip / pitch / partial / full from each row's raw shot.
 * SwingDatabase.retypeShots() runs rowClassifier() over every row once per SHOT_TYPE_MODEL_VERSION.
 * Full shots only gain a type; short shots also get their score and verdicts regraded. A user's choice stays.
 */
'use strict';

const { SHOT_TYPE_MODEL_VERSION, isShortType, isTap } = require('./shotType');
const { normalizeClubCode } = require('./constants');
const { isKidsZoneRawShot } = require('./kids');
const { analyzeShot, normalizeRawShot } = require('./index');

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
      keepTap: true, // stored taps are hidden (reversibly) by the tap pass, never retyped to an unlisted putt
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

/** Bump to run the tap pass over history again. */
const TAP_HIDE_VERSION = 1;

/**
 * { key, matches } for SwingDatabase.hideTapShots(). matches(row): a saved shot the tap rule would not save now.
 * Kids shots and anything the user chose are never matched.
 */
function tapRowMatcher({ calibration = null, quarantineIds = null } = {}) {
  function matches(row) {
    let raw = null;
    try { raw = JSON.parse(row.raw_json); } catch { return false; }
    const norm = raw && normalizeRawShot(raw);
    if (!norm || norm.confirmedClub || row.confirmed_club) return false;
    if (row.shot_type_source === 'user' || row.shot_type_source === 'switch') return false;
    if (row.practice_mode === 'kids' || row.practice_mode === 'almost') return false; // foam balls: left as they were
    if ([row.drill_id, row.feel_id].some((id) => String(id || '').toLowerCase().startsWith('kids-'))) return false;
    if (row.session_id === 'kids_zone' || isKidsZoneRawShot(raw, quarantineIds) || quarantineIds?.has(row.ts)) return false;
    return isTap(norm.metrics, row.club, calibration, {
      selectedClub: normalizeClubCode(norm.reportedClub), // row.club may be a guess
      carryYds: row.carry_yds,
    });
  }

  return { key: String(TAP_HIDE_VERSION), matches };
}

module.exports = { rowClassifier, tapRowMatcher };
