/**
 * ShotLab: session club inference (hidden-Markov sequence over clubs).
 *
 * Golfers hit runs of the same club, and when they change they almost always jump 2+ clubs. So one model
 * handles both directions after a confirmation:
 *   - forward: right after a confirmed 8I, a shot ambiguous between 8I and 9I is very likely still 8I;
 *   - retroactive: earlier unconfirmed shots that plausibly were also 8I get relabelled "inferred 8I".
 *
 * Hidden state = the club actually swung. Emission = the classifier's evidence-only per-club probabilities
 * (classifyClub().clubProbabilities). Transition = sticky (see CLUB_SEQUENCE_CONFIG), decaying toward a flat
 * prior as the time gap between shots grows; a long gap breaks the chain. Confirmed shots are clamped to
 * their club. Forward-backward gives each shot a smoothed posterior.
 *
 * Inferred labels are display/analysis labels only: they never train the classifier (only confirmed clubs
 * reach recordConfirmation), and they are recomputed from the confirmations every time, so unconfirming a
 * club reverts every label inferred from it.
 */
'use strict';

const { CLUB_ORDER } = require('./constants');

/** All tunables in one place. */
const CLUB_SEQUENCE_CONFIG = Object.freeze({
  // P(next shot is the same club) for back-to-back shots.
  stayProb: 0.75,
  // TOTAL P(switching to a club one step away in bag order, e.g. 8I -> 7I or 9I). Kept low on purpose:
  // golfers who change clubs almost always jump 2+ clubs, so an 8I/9I toss-up after an 8I stays 8I.
  // The remainder (1 - stayProb - adjacentSwitchProb) is shared equally by clubs 2+ steps away.
  adjacentSwitchProb: 0.03,
  // The sticky structure above fades toward a flat prior with this half-life (minutes between shots).
  stayHalfLifeMin: 5,
  // A gap longer than this (minutes) starts a new chain: nothing is inferred across it.
  chainBreakMin: 20,
  // An unconfirmed shot is labelled "inferred C" only while its smoothed P(C) is above this.
  inferMinPosterior: 0.6,
  // Share of a flat distribution mixed into every emission, so a club the classifier gave ~0 can still be
  // recovered from context and confirmed clubs never meet a zero.
  emissionFloor: 0.002,
});

const MS_PER_MIN = 60 * 1000;

function cfgOf(config) {
  return config ? { ...CLUB_SEQUENCE_CONFIG, ...config } : CLUB_SEQUENCE_CONFIG;
}

/**
 * Transition matrix T[from][to] for a gap of `gapMin` minutes between shots, over `bag` in bag order.
 */
function buildTransition(bag, gapMin, config) {
  const cfg = cfgOf(config);
  const k = bag.length;
  const flat = 1 / k;
  const w = Math.pow(0.5, Math.max(0, gapMin || 0) / cfg.stayHalfLifeMin);
  const rows = [];
  for (let a = 0; a < k; a += 1) {
    const adj = [];
    const far = [];
    for (let b = 0; b < k; b += 1) {
      if (b === a) continue;
      (Math.abs(b - a) === 1 ? adj : far).push(b);
    }
    const sticky = new Array(k).fill(0);
    sticky[a] = cfg.stayProb;
    let leftover = 1 - cfg.stayProb;
    const adjTotal = adj.length ? Math.min(cfg.adjacentSwitchProb, leftover) : 0;
    const farTotal = far.length ? leftover - adjTotal : 0;
    for (const b of adj) sticky[b] = (far.length ? adjTotal : leftover) / adj.length;
    for (const b of far) sticky[b] = farTotal / far.length;
    if (!adj.length && !far.length) sticky[a] = 1;
    rows.push(sticky.map((p) => w * p + (1 - w) * flat));
  }
  return rows;
}

function tsMs(ts) {
  const n = Date.parse(ts);
  return Number.isFinite(n) ? n : 0;
}

function emissionVector(shot, bag, cfg) {
  const k = bag.length;
  if (shot.confirmedClub) return bag.map((c) => (c === shot.confirmedClub ? 1 : 0));
  const p = shot.probabilities || null;
  const raw = bag.map((c) => {
    const v = p ? Number(p[c]) : NaN;
    return Number.isFinite(v) && v > 0 ? v : 0;
  });
  const sum = raw.reduce((s, v) => s + v, 0);
  if (!(sum > 0)) return new Array(k).fill(1 / k);
  return raw.map((v) => (1 - cfg.emissionFloor) * (v / sum) + cfg.emissionFloor / k);
}

/** Scaled forward-backward over one chain. Returns posterior vectors (each sums to 1). */
function forwardBackward(chain, bag, cfg) {
  const k = bag.length;
  const n = chain.length;
  const E = chain.map((s) => emissionVector(s, bag, cfg));
  const T = [null];
  for (let i = 1; i < n; i += 1) {
    T.push(buildTransition(bag, (tsMs(chain[i].ts) - tsMs(chain[i - 1].ts)) / MS_PER_MIN, cfg));
  }
  const alpha = [];
  let prev = E[0].map((e) => e / k);
  let z = prev.reduce((s, v) => s + v, 0) || 1;
  alpha.push(prev.map((v) => v / z));
  for (let i = 1; i < n; i += 1) {
    const cur = new Array(k).fill(0);
    for (let b = 0; b < k; b += 1) {
      let acc = 0;
      for (let a = 0; a < k; a += 1) acc += alpha[i - 1][a] * T[i][a][b];
      cur[b] = acc * E[i][b];
    }
    z = cur.reduce((s, v) => s + v, 0) || 1;
    alpha.push(cur.map((v) => v / z));
  }
  const beta = new Array(n);
  beta[n - 1] = new Array(k).fill(1);
  for (let i = n - 2; i >= 0; i -= 1) {
    const cur = new Array(k).fill(0);
    for (let a = 0; a < k; a += 1) {
      let acc = 0;
      for (let b = 0; b < k; b += 1) acc += T[i + 1][a][b] * E[i + 1][b] * beta[i + 1][b];
      cur[a] = acc;
    }
    z = cur.reduce((s, v) => s + v, 0) || 1;
    beta[i] = cur.map((v) => v / z);
  }
  return alpha.map((al, i) => {
    const g = al.map((v, a) => v * beta[i][a]);
    const s = g.reduce((x, y) => x + y, 0) || 1;
    return g.map((v) => v / s);
  });
}

/**
 * Smooth one session's shots.
 * @param {Array<{id, ts, probabilities: Object|null, confirmedClub: string|null}>} shots any order
 * @param {{bag?: string[], config?: Object}} [opts]
 * @returns {Array<{id, source: 'confirmed'|'inferred'|'guess', club: string|null, confidence: number,
 *   smoothedClub: string, posterior: Object, inferredFrom: string|null}>} chronological.
 *   `club` is the label to apply: the confirmed or inferred club, or null for a guess (keep the classifier's
 *   own pick). smoothedClub / confidence are the smoothed top club and its posterior.
 */
function smoothClubSequence(shots, opts = {}) {
  const cfg = cfgOf(opts.config);
  const list = (Array.isArray(shots) ? shots : []).filter((s) => s && s.id);
  if (!list.length) return [];
  const sorted = [...list].sort((a, b) => tsMs(a.ts) - tsMs(b.ts));

  const bag = [...(Array.isArray(opts.bag) && opts.bag.length ? opts.bag : CLUB_ORDER)]
    .filter((c) => CLUB_ORDER.includes(c));
  for (const s of sorted) {
    if (s.confirmedClub && !bag.includes(s.confirmedClub) && CLUB_ORDER.includes(s.confirmedClub)) bag.push(s.confirmedClub);
  }
  bag.sort((a, b) => CLUB_ORDER.indexOf(a) - CLUB_ORDER.indexOf(b));
  const norm = sorted.map((s) => ({ ...s, confirmedClub: bag.includes(s.confirmedClub) ? s.confirmedClub : null }));

  // Split into chains at long gaps
  const chains = [];
  let chain = [];
  for (const s of norm) {
    if (chain.length && (tsMs(s.ts) - tsMs(chain[chain.length - 1].ts)) / MS_PER_MIN > cfg.chainBreakMin) {
      chains.push(chain);
      chain = [];
    }
    chain.push(s);
  }
  if (chain.length) chains.push(chain);

  const out = [];
  for (const ch of chains) {
    const post = forwardBackward(ch, bag, cfg);
    const results = ch.map((s, i) => {
      const posterior = Object.fromEntries(bag.map((c, j) => [c, post[i][j]]));
      let top = 0;
      for (let j = 1; j < bag.length; j += 1) if (post[i][j] > post[i][top]) top = j;
      return {
        id: s.id,
        source: s.confirmedClub ? 'confirmed' : 'guess',
        club: s.confirmedClub || null,
        confidence: s.confirmedClub ? 1 : post[i][top],
        smoothedClub: s.confirmedClub || bag[top],
        posterior,
        inferredFrom: null,
      };
    });
    // Walk out from each confirmed shot in both directions: label consecutive unconfirmed shots while their
    // smoothed P(club) stays above the threshold. Pass through confirmations of the same club; stop at a
    // confirmation of a different club (and the chain ends at a long gap).
    ch.forEach((s, j) => {
      if (!s.confirmedClub) return;
      const club = s.confirmedClub;
      for (const step of [-1, 1]) {
        for (let i = j + step; i >= 0 && i < ch.length; i += step) {
          const other = ch[i];
          if (other.confirmedClub) {
            if (other.confirmedClub !== club) break;
            continue;
          }
          const p = results[i].posterior[club];
          if (!(p > cfg.inferMinPosterior)) break;
          if (results[i].source === 'inferred' && results[i].confidence >= p) continue;
          results[i].source = 'inferred';
          results[i].club = club;
          results[i].confidence = p;
          results[i].inferredFrom = s.id;
        }
      }
    });
    out.push(...results);
  }
  return out;
}

function isEligible(shot) {
  if (!shot || !shot.id || shot.isPutt || shot.activeClub === 'PT') return false;
  // A chip's or pitch's ball data says nothing about which club it was; only a confirmed one is evidence.
  if (shot.isShort && !shot.confirmedClub) return false;
  const p = shot.clubDetection && shot.clubDetection.clubProbabilities;
  return Boolean(p && typeof p === 'object') || Boolean(shot.confirmedClub);
}

/**
 * Run the sequence model over analyzed shots (e.g. runtime.shots, any order), one chain set per session
 * (demo shots form their own group). Putts and shots with no classifier probabilities are skipped.
 * @returns {Map<string, ReturnType<typeof smoothClubSequence>[number]>} by shot id
 */
function inferSessionClubs(analyzedShots, opts = {}) {
  const groups = new Map();
  for (const s of Array.isArray(analyzedShots) ? analyzedShots : []) {
    if (!isEligible(s)) continue;
    const key = s.isDemo || s.isPreviewSeed ? '__demo__' : (s.sessionId || '__nosession__');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({
      id: s.id,
      ts: s.ts,
      probabilities: (s.clubDetection && s.clubDetection.clubProbabilities) || null,
      confirmedClub: s.confirmedClub || null,
    });
  }
  const out = new Map();
  for (const shots of groups.values()) {
    for (const r of smoothClubSequence(shots, opts)) out.set(r.id, r);
  }
  return out;
}

module.exports = {
  CLUB_SEQUENCE_CONFIG,
  buildTransition,
  smoothClubSequence,
  inferSessionClubs,
};
