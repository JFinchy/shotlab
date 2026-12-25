/**
 * ShotLab: grading for chips, pitches and partial wedges. Takes the full-swing analysis and replaces every
 * full-swing verdict. Only offline (and carry, when a target is set) can be red; launch, spin, descent, smash
 * and roll are compared with the player's own recent shots. See docs/SHORT_GAME.md.
 */
'use strict';

const { scoreScoringZoneShot } = require('./shortGame');

const BASELINE_MIN = 20;
const BASELINE_WINDOW = 40;
const TYPE_LABELS = { chip: 'Chip', pitch: 'Pitch', partial: 'Partial' };

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const r1 = (v) => Math.round(v * 10) / 10;

function percentile(sorted, p) {
  const at = (sorted.length - 1) * p;
  const lo = Math.floor(at);
  const hi = Math.ceil(at);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (at - lo);
}

const rollRatio = (total, carry) => (num(total) !== null && num(carry) > 0 ? (total - carry) / carry : null);

/** Card key -> how to read it from a stored baseline row, and how to print the range. */
const BASELINE_METRICS = {
  vla: { from: (r) => num(r.vla), fmt: (v) => `${r1(v)}°` },
  backSpin: { from: (r) => num(r.back_spin), fmt: (v) => `${Math.round(v)}` },
  descent: { from: (r) => num(r.descent_deg), fmt: (v) => `${r1(v)}°` },
  smash: { from: (r) => (num(r.smash) !== null && r.smash <= 1.6 ? r.smash : null), fmt: (v) => v.toFixed(2) },
  roll: { from: (r) => rollRatio(r.total_yds, r.carry_yds), fmt: (v) => v.toFixed(2) },
};

/** p10-p90 of the newest 40 rows per metric; `n` below 20 means not ready. Rows are newest first. */
function baselineStats(rows = []) {
  const recent = rows.slice(0, BASELINE_WINDOW);
  const out = {};
  for (const [key, m] of Object.entries(BASELINE_METRICS)) {
    const values = recent.map(m.from).filter((v) => v !== null).sort((a, b) => a - b);
    out[key] = values.length >= BASELINE_MIN
      ? { n: values.length, lo: percentile(values, 0.1), hi: percentile(values, 0.9) }
      : { n: values.length, lo: null, hi: null };
  }
  return out;
}

const WHY_NEUTRAL = {
  ballSpeed: 'not graded', clubSpeed: 'not graded', aoa: 'not graded', path: 'not graded', face: 'not graded',
  faceToPath: 'not graded', spinAxis: 'not graded', shaftLean: 'not graded',
};

/** Rebuild the scorecard cards, score and verdicts for a short shot. */
function gradeShortCards({ flightCarryYds, scorecard, type, info, metrics, carryYds, totalYds, targetYds, baselineRows }) {
  const label = TYPE_LABELS[type];
  const plural = type === 'chip' ? 'chips' : type === 'pitch' ? 'pitches' : 'partials';
  const stats = baselineStats(baselineRows);
  const roll = rollRatio(totalYds, carryYds);
  const cards = scorecard.cards.map((c) => ({ ...c }));
  cards.push({
    key: 'roll', label: 'Roll / Carry', priority: 3, value: roll === null ? '—' : roll.toFixed(2), raw: roll,
    unit: '', source: 'physics', helpKey: 'roll',
  });

  for (const c of cards) {
    c.goal = ''; // the full-swing goal pill does not apply
    const why = (text) => Object.assign(c, { grade: 'neutral', target: text, delta: null, goalDelta: '' });
    if (c.key === 'offline') {
      // offline comes from the simulated flight, so its window uses that flight's carry, not the monitor's
      const lineCarry = num(flightCarryYds) ?? carryYds;
      const green = Math.max(1.5, 0.07 * lineCarry);
      const yellow = Math.max(3, 0.12 * lineCarry);
      const off = num(c.raw);
      Object.assign(c, {
        grade: off === null ? 'neutral' : Math.abs(off) <= green ? 'green' : Math.abs(off) <= yellow ? 'yellow' : 'red',
        target: `±${r1(green)}y`,
        goal: `Goal ±${r1(green)}y`,
        delta: null,
        goalDelta: off === null ? '' : `${Math.abs(off).toFixed(1)}y${Math.abs(off) >= 0.1 ? (off < 0 ? ' L' : ' R') : ''} / ±${r1(green)}y`,
        tooltip: `Yards off the target line. Green within ${r1(green)} yds, yellow within ${r1(yellow)} yds for this carry.`,
      });
    } else if (c.key === 'hla') {
      const hla = num(c.raw);
      Object.assign(c, {
        grade: hla === null ? 'neutral' : Math.abs(hla) <= 4 ? 'green' : 'yellow',
        target: '±4°',
        goal: 'Goal ±4°',
        delta: null,
        goalDelta: '',
        tooltip: 'Start direction. Shown, not scored: offline already counts this miss.',
      });
    } else if (c.key === 'carry') {
      if (targetYds === null) {
        why('no target');
        c.tooltip = `Carry is not graded on ${plural} without a distance target.`;
        continue;
      }
      const err = carryYds - targetYds;
      const miss = Math.abs(err);
      const green = type === 'chip' ? Math.max(2, 0.15 * targetYds) : type === 'pitch' ? Math.max(3, 0.15 * targetYds) : 0.12 * targetYds;
      const yellow = type === 'chip' ? Infinity : type === 'pitch' ? 0.30 * targetYds : 0.25 * targetYds;
      Object.assign(c, {
        grade: miss <= green ? 'green' : miss <= yellow ? 'yellow' : 'red',
        target: `target ${Math.round(targetYds)}y`,
        goal: `Goal ${Math.round(targetYds)}y`,
        delta: null,
        goalDelta: `${err >= 0 ? '+' : ''}${Math.round(err)}y vs ${Math.round(targetYds)}y`,
        tooltip: `Carry against your ${Math.round(targetYds)} yd target.`,
      });
    } else if (BASELINE_METRICS[c.key]) {
      const base = stats[c.key];
      const value = c.key === 'roll' ? roll : num(c.raw);
      c.tooltip = `Compared with your last ${BASELINE_WINDOW} ${plural} with this club, once there are ${BASELINE_MIN}. It shows what is usual for you, not what is right.`;
      if (c.key === 'smash' && info.noClubSpeed) {
        Object.assign(c, { value: '—', raw: null });
        why('suspect read');
      } else if (value === null) why(c.key === 'smash' && metrics.clubRead === false ? 'no club read' : 'no read');
      else if (info.lob) why('lob: not compared');
      else if (base.lo === null) why(`baseline ${base.n}/${BASELINE_MIN}`);
      else {
        const m = BASELINE_METRICS[c.key];
        const inside = value >= base.lo - 1e-9 && value <= base.hi + 1e-9;
        Object.assign(c, {
          grade: inside ? 'green' : 'yellow',
          target: `your usual ${m.fmt(base.lo)} to ${m.fmt(base.hi)}`,
          delta: null,
          goalDelta: inside ? 'your usual' : 'outside your usual',
        });
      }
    } else if (c.key === 'aoa' && info.suspectAoa) {
      why('suspect read');
    } else {
      if (c.key === 'clubSpeed' && info.noClubSpeed) {
        Object.assign(c, { value: '—', raw: null });
        why('suspect read');
      } else why(`${WHY_NEUTRAL[c.key] || 'not graded'} on ${plural}`);
      c.tooltip = `Shown for reference. Full-swing windows do not apply to ${plural}.`;
    }
    c.helpKey = c.helpKey || c.key;
  }

  const byKey = Object.fromEntries(cards.map((c) => [c.key, c]));
  const points = { green: 1, yellow: 0.55, red: 0 };
  const scored = [byKey.offline, targetYds === null ? null : byKey.carry].filter((c) => c && c.grade !== 'neutral');
  const score = scored.length ? Math.round((scored.reduce((s, c) => s + points[c.grade], 0) / scored.length) * 100) : null;
  let overallGrade = score === null ? 'neutral' : score >= 78 ? 'green' : score >= 52 ? 'yellow' : 'red';
  if ((info.thin || info.fat) && (overallGrade === 'green' || overallGrade === 'neutral')) overallGrade = 'yellow';
  const counts = { green: 0, yellow: 0, red: 0 };
  for (const c of cards) if (c.grade !== 'neutral') counts[c.grade] += 1;

  return {
    ...scorecard,
    tierLabel: `${label}: ${targetYds === null ? 'line' : 'line & distance'}`,
    personalActive: Object.values(stats).some((s) => s.lo !== null),
    score,
    overallGrade,
    counts,
    cards,
    coverage: { graded: counts.green + counts.yellow + counts.red, total: cards.length },
  };
}

function shortStrike(info) {
  const note = info.thin ? ['thin', 'Possible thin', { x: 0, y: -0.6 }, 'Smash or launch suggests the ball was caught low on the face.']
    : info.fat ? ['fat', 'Possible fat or heavy', { x: 0, y: 0.45 }, 'Low smash without a high launch suggests some ground first.']
      : null;
  if (note) {
    return { location: note[0], label: note[1], severity: 'yellow', confidence: 0, coords: note[2], rationale: [note[3]] };
  }
  const label = info.lob ? 'Lob' : info.strikeJudged ? 'No strike flag' : 'Strike not judged';
  const why = info.lob ? 'High launch with low smash is how a lob reads; it is not a fault.'
    : info.strikeJudged ? 'No thin or heavy signal in this read.' : 'No club read, so smash is unknown.';
  const marker = info.lob ? 'lob' : info.strikeJudged ? 'no hit point' : 'no club read'; // text on the clubface drawing
  return { location: 'unknown', label, note: marker, severity: 'neutral', confidence: 0, coords: null, rationale: [why] };
}

/**
 * Replace the full-swing verdicts on an analysed shot with short-game ones.
 * @param {object} a  { type, info, metrics, carryYds, totalYds, targetYds, baselineRows, practiceMode, flight,
 *                      scorecard, delivery, coupledSignals, potential, shotShape, strokesGained }
 */
function gradeShortShot(a) {
  const { type, info, targetYds } = a;
  const label = TYPE_LABELS[type];
  const name = info.lob ? 'Lob' : label;
  const scorecard = gradeShortCards({ ...a, flightCarryYds: a.flight.carryYds });
  const card = (key) => scorecard.cards.find((c) => c.key === key);
  const targetText = targetYds === null ? null : Math.round(targetYds);
  const strike = shortStrike(info);
  const delivery = {
    ...a.delivery,
    id: 'short_game',
    name,
    severity: info.thin || info.fat ? 'yellow' : 'neutral',
    confidence: 0,
    tagline: targetYds === null ? `${label}: graded on line.` : `${label}: graded on line and distance.`,
    cues: [],
    evidence: [...info.reasons, ...strike.rationale],
    alternates: [],
  };

  const offline = card('offline').grade;
  const off = num(a.flight.offlineYds);
  const side = off === null || offline === 'green' ? 'On line' : off < 0 ? 'Left' : 'Right';
  const shotShape = {
    ...a.shotShape,
    name: `${name} · ${side}`,
    shortTag: name.toUpperCase(),
    severity: offline,
    heightTag: name,
    description: delivery.tagline,
    svgParams: { ...a.shotShape.svgParams, severity: offline },
  };

  const hla = card('hla').grade;
  const carry = card('carry').grade;
  const verdicts = {
    launchSpin: ['neutral', `NOT GRADED ON ${label.toUpperCase()}`, 'Launch and spin vary widely between good short shots.'],
    turfStrike: [strike.severity, strike.label.toUpperCase(), strike.rationale[0]],
    dplaneShape: [hla, hla === 'yellow' ? 'START LINE WIDE' : hla === 'green' ? 'START LINE OK' : 'NO START LINE READ', 'Start line is shown, not scored.'],
    speedEfficiency: [carry, targetYds === null ? 'NO DISTANCE TARGET' : `TARGET ${targetText}Y`, targetYds === null ? 'Distance is graded only with a target.' : 'Carry against the target.'],
  };
  const coupledSignals = {
    turfCarryRange: null,
    cards: a.coupledSignals.cards.map((c) => {
      const [severity, verdict, takeaway] = verdicts[c.id];
      if (c.id === 'speedEfficiency') {
        return { ...c, title: 'Distance', severity, verdict, takeaway, goal: targetYds === null ? '' : `Goal ${targetText}y`, delta: `${Math.round(a.carryYds)}y`, rows: [{ label: 'Carry', value: `${Math.round(a.carryYds)} yds` }, { label: 'Target', value: targetYds === null ? '—' : `${targetText} yds` }] };
      }
      if (c.id === 'turfStrike') {
        // the full-swing panel guesses a strike and a turf carry range; neither applies here
        const rows = c.rows.map((row) => (row.label === 'Inferred Strike' ? { ...row, value: strike.label } : row));
        return { ...c, title: 'Strike', severity, verdict, takeaway, goal: '', delta: card('smash').value, rows };
      }
      // the full-swing goal windows do not apply
      const goal = c.id === 'dplaneShape' ? 'Goal HLA ±4°' : 'Not graded';
      return { ...c, severity, verdict, takeaway, goal, delta: goal };
    }),
  };

  // "Yards left" compares with a full swing, which means nothing here.
  const potential = {
    ...a.potential,
    centerStrikeCarryYds: null, optimalWindowCarryYds: null, maxCarryAtSpeedYds: null, maxTotalAtSpeedYds: null,
    speedUpsideCarryYds: null, speedUpsideMph: null, strikeLossYds: null, launchSpinLossYds: null,
    curveLossYds: null, totalLeftOnTableYds: null, efficiencyPct: null, clubSpeedEstimated: false, ghostPoints: [], reasons: [],
  };

  let strokesGained = a.strokesGained;
  if (a.practiceMode !== 'sore') { // sore mode already pauses strokes gained
    const est = targetYds === null ? null
      : scoreScoringZoneShot({ metrics: { effectiveCarry: a.carryYds }, flight: { offlineYds: a.flight.offlineYds } }, targetYds);
    strokesGained = {
      sg: est ? est.sgEst : null,
      sgPga: est ? est.sgEst : null,
      category: 'APP',
      resultLie: est ? 'est.' : null,
      targetCarryYds: est ? targetYds : null,
      proximityYds: est ? Math.round(est.proxYds) : null,
      explanation: est ? `Estimate from ${est.proxFt} ft proximity.` : 'No distance target, so no strokes gained.',
    };
  }

  return {
    scorecard,
    delivery,
    strike,
    shotShape,
    coupledSignals,
    potential,
    strokesGained,
    faultCoach: {
      headline: delivery.name,
      severity: delivery.severity,
      faultKey: null,
      likelyCauses: info.thin || info.fat ? strike.rationale : ['Nothing flagged. Full-swing fault checks are off for short shots.'],
      feelsToTry: [],
      recommendedDrills: [],
    },
  };
}

module.exports = { BASELINE_MIN, BASELINE_WINDOW, TYPE_LABELS, percentile, baselineStats, gradeShortShot };
