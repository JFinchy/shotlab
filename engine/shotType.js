/**
 * ShotLab: what kind of shot was this? One decision (putt / chip / pitch / partial / full) used by grading,
 * history, aggregates and calibration, so they never disagree. Thresholds are explained in docs/SHORT_GAME.md.
 */
'use strict';

const { CLUB_SPECS, taggedWedgeSpec } = require('./constants');

/** Bump when the rules below change, so stored history is classified again at the next start. */
const SHOT_TYPE_MODEL_VERSION = 1;

const USER_SHOT_TYPES = ['chip', 'pitch', 'partial', 'full'];
const SHORT_SHOT_TYPES = ['chip', 'pitch', 'partial'];
const WEDGES = new Set(['PW', 'GW', 'SW', 'LW']);
/** Loft tags offered per wedge family; the first is the default shown in the picker. */
const LOFT_TAGS = { GW: [52], SW: [56, 54], LW: [58, 60] };

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

const isShortType = (type) => SHORT_SHOT_TYPES.includes(type);

/** The loft if it is one offered for this club, else null. */
function validLoftTag(loft, club) {
  const n = Number(loft);
  return Object.hasOwn(LOFT_TAGS, club) && LOFT_TAGS[club].includes(n) ? n : null;
}

/** Club speed at or above this share of the selected club's full speed means a full swing, however far it went. */
const FULL_CLUB_SPEED = 0.86;
/** ...unless it launched this far above the club's normal and went a short way: a lob, not a chunk (those launch low). */
const LOB_LAUNCH_ABOVE_IDEAL = 8;

/** Ball-flight half of the putt rule. With no launch read, only a very slow ball counts. */
function isPuttLaunch(ballSpeed, vla) {
  if (num(ballSpeed) === null) return false;
  if (num(vla) === null) return ballSpeed < 28;
  return (vla < 8 && ballSpeed < 35) || (vla < 4 && ballSpeed < 55);
}

/** A shot carrying less than this is a tap, not a chip, unless it was a full-speed swing or a wedge is in hand. */
const TAP_CARRY_YDS = 3;
/** A club read at this share of the club's full speed is a real swing, however little the ball moved. */
const TAP_CLUB_SPEED = 0.4;

/**
 * A tap is not a swing worth keeping. `selectedClub` is the wedge exception: only a club the user selected,
 * confirmed or GSPro reported counts, never `club` when that was auto-detected.
 */
function isTap(metrics, club, calibration, { selectedClub = null, carryYds = null } = {}) {
  const selected = CLUB_SPECS[selectedClub] ? selectedClub : null;
  const ballSpeed = num(metrics.ballSpeed);
  const carry = num(carryYds);
  if (WEDGES.has(selected) || ballSpeed === null || carry === null) return false;
  if (Math.round(carry * 10) / 10 >= TAP_CARRY_YDS) return false; // as shown and stored
  // a real swing that barely moved the ball, or a topped one, is not a tap
  const spec = CLUB_SPECS[selected] || CLUB_SPECS[club] || CLUB_SPECS['7I'];
  const clubSpeed = num(metrics.smash) > 1.6 ? null : num(metrics.clubSpeed); // misread sticker
  const fullClubSpeed = ((calibration && calibration.driverSpeedMph) || 98) * spec.speedRatio;
  if (clubSpeed !== null && clubSpeed >= TAP_CLUB_SPEED * fullClubSpeed) return false;
  const vla = num(metrics.vla);
  if (vla !== null && vla < 10 && ballSpeed >= 28) return false; // topped: see the putt rule
  const { posteriorForClub } = require('./classifier');
  return ballSpeed <= 1.25 * posteriorForClub(spec.code, calibration).dist.ballSpeed.mean;
}

/**
 * @param {object} metrics      ballSpeed, vla, clubSpeed, smash, aoa, totalSpin
 * @param {string} club         resolved club code
 * @param {object} calibration  player calibration (expected full-swing speeds)
 * @param {object} [opts]       override (user's type), shortGame (sticky toggle), practiceMode, carryYds,
 *                              reportedPutter, clubConfirmed, selectedClub (confirmed, else the one in GSPro), loft,
 *                              keepTap (a shot already in history, or a kids shot, is never re-read as a tap)
 * @returns {{type, source, labelSuspect, lob, thin, fat, strikeJudged, suspectAoa, noClubSpeed, askFull, reasons}}
 */
function classifyShotType(metrics = {}, club = '7I', calibration = null, opts = {}) {
  // Type against the club the player selected: a fat 7-iron must not be judged as the wedge it resembles.
  const selected = CLUB_SPECS[opts.selectedClub] ? opts.selectedClub : null;
  const ballSpeed = num(metrics.ballSpeed);
  const vla = num(metrics.vla);
  const aoa = num(metrics.aoa);
  const spin = num(metrics.totalSpin);
  const rawSmash = num(metrics.smash);
  const noClubSpeed = rawSmash !== null && rawSmash > 1.6; // no club does this: the sticker was misread
  const smash = noClubSpeed ? null : rawSmash;
  const clubSpeed = noClubSpeed ? null : num(metrics.clubSpeed);
  const almost = opts.practiceMode === 'almost';

  let highLob = false; // full club speed, but launched far too high to be a full swing
  const done = (type, reason, { source = 'auto', labelSuspect = false } = {}) => {
    const short = isShortType(type);
    const lob = short && (highLob || (vla !== null && vla >= 40 && smash !== null && smash < 0.85));
    const carry = num(opts.carryYds);
    // without a club read a chunked full swing looks like a short shot: ask when launch or spin is unusual for one
    const askFull = short && source === 'auto' && clubSpeed === null && vla !== null
      && (vla < 18 || vla > 45 || (spin !== null && spin < 2500));
    return {
      type,
      source,
      labelSuspect,
      lob,
      thin: short && ((smash !== null && smash >= 1.25) || (vla !== null && vla < 20 && carry !== null && carry >= 10)),
      fat: short && smash !== null && smash < 0.75 && vla !== null && vla < 40,
      strikeJudged: short && smash !== null,
      suspectAoa: aoa !== null && (aoa > 5 || aoa < -15),
      noClubSpeed,
      askFull,
      reasons: [reason],
    };
  };

  if (USER_SHOT_TYPES.includes(opts.override)) return done(opts.override, 'set by you', { source: 'user' });

  if (!opts.clubConfirmed) {
    if (opts.reportedPutter) return done('putt', 'putter selected');
    const lowSpin = spin === null || spin < 1500;
    const lowClubSpeed = num(metrics.clubSpeed) === null || metrics.clubSpeed < 25;
    // Faster putts only with a wedge or the putter selected. With any other club (or none) a ball at 28 mph or
    // more may be a topped full swing, which must not be dropped as a putt.
    const fasterPutts = selected === 'PT' || WEDGES.has(selected);
    const launch = ballSpeed !== null && (almost ? ballSpeed < 28 : isPuttLaunch(ballSpeed, vla) && (fasterPutts || ballSpeed < 28));
    if (launch && lowSpin && lowClubSpeed) return done('putt', 'slow, low-launching ball');
  }
  if (almost) return done('full', 'foam-ball mode');

  const spec = CLUB_SPECS[selected] || CLUB_SPECS[club] || CLUB_SPECS['7I'];
  const carry = num(opts.carryYds);
  if (ballSpeed === null || carry === null) return done('full', 'not enough data');
  // Typed as a putt, so it is handled like a live putt: shown, never saved or counted.
  // with "Short game" on, the user has said these are chips
  if (!opts.keepTap && !opts.shortGame && isTap(metrics, club, calibration, { selectedClub: selected, carryYds: carry })) {
    return { ...done('putt', 'tap: carried under 3 yd'), tap: true };
  }
  const { posteriorForClub } = require('./classifier'); // late: classifier uses isPuttLaunch from here
  const ratio = ballSpeed / posteriorForClub(spec.code, calibration).dist.ballSpeed.mean;
  const fullClubSpeed = ((calibration && calibration.driverSpeedMph) || 98) * spec.speedRatio;
  const wedge = WEDGES.has(spec.code);

  if (ratio > 1.25) return done('full', `too fast for ${spec.code}: club label looks wrong`, { labelSuspect: true });
  // only for a selected club: an auto-detected one is itself a guess from this ball
  if (selected && clubSpeed !== null && clubSpeed >= FULL_CLUB_SPEED * fullClubSpeed) {
    const loft = validLoftTag(opts.loft, spec.code);
    const normalVla = (loft === null ? spec : taggedWedgeSpec(spec.code, loft)).vla.ideal;
    highLob = vla !== null && vla >= normalVla + LOB_LAUNCH_ABOVE_IDEAL && carry < (wedge ? 55 : 30);
    if (!highLob) return done('full', 'full club speed');
  }
  if (!wedge && vla !== null && vla < 10 && ballSpeed >= 35) return done('full', 'topped full swing');

  const chipMax = wedge ? 20 : 30;
  if (opts.shortGame && carry < 80) {
    const type = carry < chipMax ? 'chip' : carry < 55 ? 'pitch' : 'partial';
    return done(type, 'short game switch', { source: 'switch' }); // kept on re-analysis, but not the user's own pick
  }
  if (carry < chipMax) return done('chip', `carry under ${chipMax} yd`);
  if (wedge && carry < 55 && ratio < 0.9) return done('pitch', 'wedge, carry under 55 yd');
  if (wedge && carry < 80 && ratio < 0.85) return done('partial', 'wedge, less than a full swing');
  return done('full', 'full swing');
}

module.exports = {
  SHOT_TYPE_MODEL_VERSION,
  USER_SHOT_TYPES,
  SHORT_SHOT_TYPES,
  LOFT_TAGS,
  validLoftTag,
  isShortType,
  isPuttLaunch,
  FULL_CLUB_SPEED,
  TAP_CARRY_YDS,
  TAP_CLUB_SPEED,
  isTap,
  classifyShotType,
};
