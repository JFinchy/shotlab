#!/usr/bin/env node
/**
 * Fit ShotLab's ball-flight model to a launch monitor's own results (FSX Premier "Export Data (.csv)").
 *
 * Premier's CSV has, per shot, both the launch inputs (ball speed, launch angle/direction, spin, spin axis)
 * and Premier's computed flight (carry, peak height, offline, descent, hang time). This flies every shot
 * through ShotLab's physics, then tunes the aero coefficients (physics.js DEFAULT_AERO) so ShotLab's flight
 * matches Premier's. Read-only: it prints the result; nothing is changed. Background: docs/FLIGHT_MODEL.md.
 *
 *   node shotlab/tools/fit_flight.js <premier.csv>            fit + validate
 *   node shotlab/tools/fit_flight.js <premier.csv> --check    only compare (current DEFAULT_AERO)
 *   options: --alt <ft> --temp <F>   the air Premier flew the shots in (Shot Analysis Settings > Environment;
 *                                    on Device Barometer, the elevation Premier shows that day). Default:
 *                                    the air DEFAULT_AERO was fitted in (physics.js AERO_CALIBRATION).
 *            --form shotlab|dimple|both   equation set(s) to fit (default both)
 *            --anchor-weight <n>     weight of each TrackMan tour anchor, in shots (default 3; 0 = none)
 *            --anchor-mode full|carry   anchors constrain carry+apex+descent (default) or carry only
 *            --prior <n>             dimple form: pull toward dimple's published constants (a coefficient 10 %
 *                                    away costs n yd^2 of mean error; default 0 = off)
 *            --sweep                 dimple form: compare anchor/prior set-ups on held-out + leave-one-club-out
 *            --fit-roll              refit the Premier roll law (physics.js GROUND_PRESETS.premier: a, b, c, e) to
 *                                    the export's total - carry, with leave-one-out error, and exit
 *            --fixture               print 2 representative full shots per club (launch + Premier result) as JS,
 *                                    for shotlab/tests/premier_fit.test.js, and exit
 *
 * Validation, both printed:
 *   held-out: every 3rd shot is left out of the fit and scored separately;
 *   leave-one-club-out: for each club with 5+ shots, fit on the other clubs and predict it (the honest test
 *   of how the fit extrapolates to clubs and speeds it has not seen).
 * The final coefficients are refit on all full shots.
 *
 * Roll (total - carry) is reported per club next to the carry table, and by --check: ShotLab's roll law on
 * ShotLab's own flown landing state against Premier's, plus the error of ShotLab's total (its own carry + roll).
 * Chips (carry < 30 yds) are left out of the flight fit but included for roll, on their own row. Shots whose
 * modelled roll misses by more than 5 yds are listed (a mishit or a bad record is the usual cause).
 */
'use strict';

const fs = require('fs');
const physics = require('../engine/physics.js');

const args = process.argv.slice(2);
const VALUE_OPTS = ['--alt', '--temp', '--form', '--anchor-weight', '--anchor-mode', '--prior'];
const checkOnly = args.includes('--check');
const sweep = args.includes('--sweep');
const fixtureOnly = args.includes('--fixture');
const fitRoll = args.includes('--fit-roll');
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : def;
};
const CAL = physics.AERO_CALIBRATION;
const COND = { altitudeFt: Number(opt('--alt', CAL.altitudeFt)), airTempF: Number(opt('--temp', CAL.airTempF)) };
const FORMS = (opt('--form', 'both') === 'both' ? ['shotlab', 'dimple'] : [opt('--form')]);
const ANCHOR_COND = { altitudeFt: 0, airTempF: 77 };  // TrackMan tour table: assumed sea level, 25 C (unpublished)
const SETUP = {
  anchorWeight: Number(opt('--anchor-weight', 3)),
  anchorMode: opt('--anchor-mode', 'full'),
  prior: Number(opt('--prior', 0)),
};
if (![COND.altitudeFt, COND.airTempF, SETUP.anchorWeight, SETUP.prior].every(Number.isFinite)
  || FORMS.some((f) => !['shotlab', 'dimple'].includes(f)) || !['full', 'carry'].includes(SETUP.anchorMode)) {
  console.error('bad option: --alt <ft> --temp <F> --form shotlab|dimple|both --anchor-weight <n> --anchor-mode full|carry --prior <n>');
  process.exit(2);
}
// The file is the first argument that is neither an option nor an option's value.
const optVals = new Set(VALUE_OPTS.map((n) => args.indexOf(n) + 1).filter((i) => i > 0));
const file = args.find((a, i) => !a.startsWith('--') && !optVals.has(i));
if (!file || !fs.existsSync(file)) {
  console.error('usage: node shotlab/tools/fit_flight.js <premier export .csv> [--check] [--alt <ft>] [--temp <F>] ...');
  process.exit(2);
}

// ------------------------------------------------------------------ CSV
function splitRow(line) {
  const out = [];
  let cur = '';
  let inQ = false;
  for (const ch of line) {
    if (ch === '"') { inQ = !inQ; continue; }
    if (ch === ',' && !inQ) { out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  out.push(cur.trim());
  return out;
}

// Units Premier can export, converted to what the fit uses (mph, yds, ft, deg, rpm).
const UNIT_FACTORS = {
  speed: { mph: 1, 'km/h': 1 / 1.609344, kph: 1 / 1.609344, 'm/s': 2.2369363 },
  dist: { yds: 1, yd: 1, yards: 1, m: 1.0936133, meters: 1.0936133, metres: 1.0936133 },
  height: { ft: 1, feet: 1, yds: 3, yd: 3, m: 3.2808399 },
  angle: { deg: 1, degrees: 1, '°': 1 },
  spin: { rpm: 1 },
  time: { sec: 1, s: 1 },
};
const COLS = {
  carry: ['carry', 'dist'], total: ['total', 'dist'], apex: ['peak height', 'height'], offline: ['offline', 'dist'],
  descent: ['descent angle', 'angle'], hang: ['hang time', 'time'], speed: ['ball speed', 'speed'],
  vla: ['launch angle', 'angle'], hla: ['launch direction', 'angle'], side: ['side spin', 'spin'],
  back: ['back spin', 'spin'], spin: ['total spin', 'spin'], axis: ['spin axis', 'angle'],
};
const SIGNED = new Set(['offline', 'hla', 'side', 'axis']);  // may be exported as "2.3 L" / "R 2.3"

function parsePremierCsv(text) {
  const lines = text.split(/\r?\n/);
  const hi = lines.findIndex((l) => /ball speed/i.test(l) && /carry/i.test(l));
  if (hi < 0) throw new Error('no header row with Ball Speed / Carry found');
  const raw = splitRow(lines[hi]).map((h) => h.toLowerCase());
  const headers = raw.map((h) => h.replace(/\(.*?\)/g, '').trim());
  const units = raw.map((h) => ((h.match(/\(([^)]*)\)/) || [])[1] || '').trim());
  const col = (name) => headers.indexOf(name);
  const C = { club: col('club'), shot: col('shot number'), hidden: col('hidden'), deleted: col('deleted') };
  const F = {};
  const warnings = [];
  for (const [k, [name, kind]] of Object.entries(COLS)) {
    C[k] = col(name);
    if (C[k] < 0) continue;
    const u = units[C[k]];
    if (!u) { F[k] = 1; warnings.push(`"${name}" has no unit in its header; assuming ${Object.keys(UNIT_FACTORS[kind])[0]}`); continue; }
    if (!(u in UNIT_FACTORS[kind])) throw new Error(`unsupported unit "${u}" for column "${name}"`);
    F[k] = UNIT_FACTORS[kind][u];
  }
  for (const k of ['carry', 'speed', 'vla', 'spin']) if (C[k] < 0) throw new Error(`missing column: ${k}`);
  const num = (cells, k) => {
    const i = C[k];
    if (i < 0 || i >= cells.length) return null;
    let t = String(cells[i]).trim();
    if (t === '') return null;
    let sign = 1;
    if (SIGNED.has(k) && /[LR]/i.test(t)) { sign = /L/i.test(t) ? -1 : 1; t = t.replace(/[LR]/gi, '').trim(); }
    if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(t)) return null;
    return sign * Number(t) * (F[k] ?? 1);
  };
  const truthy = (v) => /^(true|yes|y|1|x)$/i.test(String(v || '').trim());
  const shots = [];
  const skipped = { hiddenOrDeleted: 0, summaryRow: 0, noLaunchData: 0 };
  for (const line of lines.slice(hi + 1)) {
    if (!line.trim()) continue;
    const c = splitRow(line);
    if (truthy(c[C.hidden]) || truthy(c[C.deleted])) { skipped.hiddenOrDeleted++; continue; }
    const club = c[C.club] || '?';
    const shotNo = C.shot >= 0 ? Number(c[C.shot]) : NaN;
    if (/^(average|avg|mean|median|total|std|stdev|consistency|min|max)\b/i.test(club)
      || (C.shot >= 0 && !(Number.isFinite(shotNo) && String(c[C.shot]).trim() !== ''))) { skipped.summaryRow++; continue; }
    const s = { club, shot: C.shot >= 0 ? shotNo : null };
    for (const k of Object.keys(COLS)) s[k] = num(c, k);
    if (s.speed && s.vla && s.carry !== null) shots.push(s); else skipped.noLaunchData++;
  }
  return { shots, skipped, warnings };
}

// ------------------------------------------------------------------ model
const FORM_KEYS = {
  shotlab: ['cd0Mid', 'cd0Slope', 'cd0Floor', 'cdSpin', 'clMax', 'clK', 'clSpeed', 'spinTau'],
  dimple: ['dCdBase', 'dCdSpin', 'dSrSat', 'dClMax', 'dSrScale', 'spinTau'],
};
const BOUNDS = {
  cd0Mid: [0.15, 0.32], cd0Slope: [0, 0.004], cd0Floor: [0.08, 0.3], cdSpin: [0, 0.8], clMax: [0.15, 0.6], clK: [2, 20],
  clSpeed: [-0.02, 0.03], spinTau: [8, 80],
  rollA: [-8, 6], rollB: [-3, 0], rollC: [0, 3], rollE: [-1.5, 0.2],
  dCdBase: [0.04, 0.3], dCdSpin: [0.3, 3], dSrSat: [0.05, 1], dClMax: [0.2, 0.6], dSrScale: [0.05, 0.4],
};
// github.com/divotmaker/dimple's published constants (fitted to ~1,200 launch-monitor shots); spin decay 4 %/s.
const DIMPLE_PUBLISHED = { dCdBase: 0.10, dCdSpin: 1.69, dSrSat: 0.24, dClMax: 0.359, dSrScale: 0.149, spinTau: 25 };

function fly(s, aero, cond = COND) {
  let axis = s.axis;
  if ((axis === null || axis === 0) && s.side && s.back !== null) axis = Math.atan2(s.side, s.back) * 180 / Math.PI;
  const r = physics.simulateBallFlight({
    ballSpeedMph: s.speed, vlaDeg: s.vla, hlaDeg: s.hla ?? 0, totalSpinRpm: s.spin,
    spinAxisDeg: axis ?? 0, altitudeFt: cond.altitudeFt, airTempF: cond.airTempF, includePoints: false, aero,
  });
  return r.exact ? { ...r, ...r.exact } : r;  // unrounded numbers: no flat steps in the error surface
}

// Weighted squared error per shot: carry (yd) counts most; apex (ft/3 -> yd), descent (deg), offline (yd).
function shotErr(s, f, offSign, carryOnly = false) {
  let e = (f.carryYds - s.carry) ** 2;
  if (carryOnly) return e;
  if (s.apex !== null) e += 0.5 * ((f.apexFt - s.apex) / 3) ** 2;
  if (s.descent !== null) e += 0.5 * (f.descentAngleDeg - s.descent) ** 2;
  if (s.offline !== null) e += 0.5 * (offSign * f.offlineYds - s.offline) ** 2;
  return e;
}

// TrackMan tour averages (the targets ShotLab's model was originally calibrated to, see tests/physics.test.js).
// They keep the fit physically sane outside the speeds in the export (e.g. a 167 mph driver). Caveats in
// docs/FLIGHT_MODEL.md: their conditions are unpublished, and their apex/descent disagree with Premier.
const ANCHORS = [
  { club: 'TM PGA DR', speed: 167, vla: 10.9, spin: 2686, axis: 0, hla: 0, carry: 275, apex: 96, descent: 38, offline: null },
  { club: 'TM PGA 7i', speed: 120, vla: 16.3, spin: 7097, axis: 0, hla: 0, carry: 172, apex: 96, descent: 50, offline: null },
  { club: 'TM PGA PW', speed: 102, vla: 24.2, spin: 9304, axis: 0, hla: 0, carry: 136, apex: 87, descent: 52, offline: null },
];

function priorPenalty(aero, setup) {
  if (!setup.prior || aero.form !== 'dimple') return 0;
  let p = 0;
  for (const [k, v] of Object.entries(DIMPLE_PUBLISHED)) p += (10 * (aero[k] - v) / v) ** 2;
  return setup.prior * p;
}

function loss(shots, aero, offSign, setup = SETUP) {
  let sum = 0;
  for (const s of shots) sum += shotErr(s, fly(s, aero), offSign);
  const w = setup.anchorWeight;
  if (w > 0) for (const a of ANCHORS) sum += w * shotErr(a, fly(a, aero, ANCHOR_COND), 1, setup.anchorMode === 'carry');
  return sum / Math.max(1, shots.length + Math.max(0, w) * ANCHORS.length) + priorPenalty(aero, setup);
}

function anchorMisses(aero) {
  return ANCHORS.map((a) => {
    const f = fly(a, aero, ANCHOR_COND);
    return { club: a.club, carry: f.carryYds - a.carry, apex: f.apexFt - a.apex, descent: f.descentAngleDeg - a.descent, f };
  });
}
function printAnchors(title, aero) {
  console.log(`\n${title}`);
  for (const m of anchorMisses(aero)) {
    const a = ANCHORS.find((x) => x.club === m.club);
    console.log(`  ${a.club.padEnd(10)} carry ${m.f.carryYds.toFixed(1)} (TM ${a.carry})  apex ${m.f.apexFt.toFixed(0)} ft (TM ${a.apex})`
      + `  descent ${m.f.descentAngleDeg.toFixed(1)} (TM ${a.descent})`);
  }
}

function clampVec(x, keys) {
  return x.map((v, i) => Math.min(BOUNDS[keys[i]][1], Math.max(BOUNDS[keys[i]][0], v)));
}

// Nelder-Mead on bounded coefficients.
function nelderMead(f, x0, keys, iters = 400) {
  const n = x0.length;
  let simplex = [x0];
  for (let i = 0; i < n; i++) {
    const x = x0.slice();
    const span = BOUNDS[keys[i]][1] - BOUNDS[keys[i]][0];
    // step inward if x0 sits near the upper bound, so the simplex does not collapse onto the bound
    x[i] = x[i] + (x[i] + span * 0.1 <= BOUNDS[keys[i]][1] ? 1 : -1) * span * 0.1;
    simplex.push(clampVec(x, keys));
  }
  let vals = simplex.map(f);
  for (let it = 0; it < iters; it++) {
    const order = vals.map((v, i) => i).sort((a, b) => vals[a] - vals[b]);
    simplex = order.map((i) => simplex[i]);
    vals = order.map((i) => vals[i]);
    const centroid = Array(n).fill(0);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) centroid[j] += simplex[i][j] / n;
    const worst = simplex[n];
    const pt = (t) => clampVec(centroid.map((c, j) => c + t * (worst[j] - c)), keys);
    const xr = pt(-1); const fr = f(xr);
    if (fr < vals[0]) {
      const xe = pt(-2); const fe = f(xe);
      if (fe < fr) { simplex[n] = xe; vals[n] = fe; } else { simplex[n] = xr; vals[n] = fr; }
    } else if (fr < vals[n - 1]) {
      simplex[n] = xr; vals[n] = fr;
    } else {
      const xc = pt(0.5); const fc = f(xc);
      if (fc < vals[n]) { simplex[n] = xc; vals[n] = fc; } else {
        for (let i = 1; i <= n; i++) {
          simplex[i] = clampVec(simplex[i].map((v, j) => simplex[0][j] + 0.5 * (v - simplex[0][j])), keys);
          vals[i] = f(simplex[i]);
        }
      }
    }
    if (vals[n] - vals[0] < 1e-6 * Math.max(1, Math.abs(vals[0]))) break;
  }
  const best = vals.indexOf(Math.min(...vals));
  return { x: simplex[best], value: vals[best] };
}

// Fit `form` on `shots`; restarts once from the result (a fresh simplex escapes a collapsed one).
function fit(form, shots, start, offSign, setup = SETUP) {
  const keys = FORM_KEYS[form];
  const toAero = (x) => ({ ...start, form, ...Object.fromEntries(keys.map((k, i) => [k, x[i]])) });
  const f = (x) => loss(shots, toAero(x), offSign, setup);
  let r = nelderMead(f, keys.map((k) => start[k]), keys);
  r = nelderMead(f, r.x, keys, 150);
  const atBound = keys.filter((k, i) => r.x[i] <= BOUNDS[k][0] + 1e-9 || r.x[i] >= BOUNDS[k][1] - 1e-9);
  return { aero: toAero(r.x), atBound };
}

// ------------------------------------------------------------------ report
function stats(shots, aero, offSign) {
  const by = new Map();
  const add = (k, s, f) => {
    if (!by.has(k)) by.set(k, { n: 0, dCarry: 0, aCarry: 0, aApex: 0, nApex: 0, aDesc: 0, nDesc: 0, aOff: 0, nOff: 0 });
    const b = by.get(k);
    b.n++; b.dCarry += f.carryYds - s.carry; b.aCarry += Math.abs(f.carryYds - s.carry);
    if (s.apex !== null) { b.aApex += Math.abs(f.apexFt - s.apex); b.nApex++; }
    if (s.descent !== null) { b.aDesc += Math.abs(f.descentAngleDeg - s.descent); b.nDesc++; }
    if (s.offline !== null) { b.aOff += Math.abs(offSign * f.offlineYds - s.offline); b.nOff++; }
  };
  for (const s of shots) { const f = fly(s, aero); add(s.club, s, f); add('ALL', s, f); }
  return by;
}

function printStats(title, by) {
  console.log(`\n${title}`);
  console.log('club        n   carry bias  carry err  apex err(ft)  descent err  offline err');
  const r1 = (v) => (Math.round(v * 10) / 10).toFixed(1);
  for (const [k, b] of [...by.entries()].sort((a, b) => (a[0] === 'ALL') - (b[0] === 'ALL'))) {
    console.log(`${k.padEnd(10)} ${String(b.n).padStart(3)}   ${r1(b.dCarry / b.n).padStart(9)}  ${r1(b.aCarry / b.n).padStart(9)}`
      + `  ${(b.nApex ? r1(b.aApex / b.nApex) : '-').padStart(12)}  ${(b.nDesc ? r1(b.aDesc / b.nDesc) : '-').padStart(11)}`
      + `  ${(b.nOff ? r1(b.aOff / b.nOff) : '-').padStart(11)}`);
  }
}

// ------------------------------------------------------------------ roll
const CHIP_CARRY = 30;
const ROLL_OUTLIER_YDS = 5;

// Shots with a Premier total: ShotLab's own flown landing state + carry, and Premier's roll.
function rollSamples(list) {
  const out = [];
  for (const s of list) {
    if (s.total === null) continue;
    const f = fly(s, physics.DEFAULT_AERO);
    const land = f.landingState;
    out.push({
      s,
      carryYds: f.exact ? f.exact.carryYds : f.carryYds,
      roll: s.total - s.carry,
      landing: land
        ? { speedMph: land.speedMps / 0.44704, descentDeg: f.descentAngleDeg, backSpinRpm: land.backSpinRpm }
        : null, // did not fly (no launch): no roll
    });
  }
  return out;
}

const mean = (list, f) => list.reduce((t, x) => t + f(x), 0) / list.length;
const lawRoll = (x, ground) => physics.rollLawYds(x.landing, ground);
const rollName = (x) => `${x.s.club}${x.s.shot === null ? '' : ` shot ${x.s.shot}`}`;

function printRoll(samples) {
  if (!samples.length) { console.log('\nROLL: no "Total" column in the export, nothing to compare'); return; }
  console.log('\nROLL vs Premier (total - carry), ground "premier"; total error = (ShotLab carry + roll) - Premier total');
  console.log('club        n   roll bias   roll err  total err');
  const by = new Map();
  for (const x of samples) {
    const key = x.s.carry < CHIP_CARRY ? 'chips' : x.s.club;
    if (!by.has(key)) by.set(key, []);
    by.get(key).push(x);
  }
  by.set('ALL', samples);
  for (const [club, list] of by) {
    const bias = mean(list, (x) => lawRoll(x, 'premier') - x.roll);
    const err = mean(list, (x) => Math.abs(lawRoll(x, 'premier') - x.roll));
    const total = mean(list, (x) => Math.abs(x.carryYds + lawRoll(x, 'premier') - x.s.total));
    console.log(`${club.padEnd(10)} ${String(list.length).padStart(3)}   ${bias.toFixed(2).padStart(9)}  ${err.toFixed(2).padStart(9)}  ${total.toFixed(2).padStart(9)}`);
  }
  for (const x of samples) {
    const miss = lawRoll(x, 'premier') - x.roll;
    if (Math.abs(miss) > ROLL_OUTLIER_YDS) console.log(`  outlier: ${rollName(x)}: Premier rolled ${x.roll.toFixed(1)}, ShotLab ${lawRoll(x, 'premier').toFixed(1)}`);
  }
}

// Huber loss (square up to 1 yd, linear beyond), so one odd shot cannot bend the law.
function fitRollLaw(samples) {
  const keys = ['rollA', 'rollB', 'rollC', 'rollE'];
  const toLaw = ([a, b, c, e]) => ({ ...physics.GROUND_PRESETS.premier, a, b, c, e });
  const f = (v) => {
    const k = toLaw(v);
    return mean(samples, (x) => {
      const d = Math.abs(lawRoll(x, k) - x.roll);
      return d <= 1 ? 0.5 * d * d : d - 0.5;
    });
  };
  let r = nelderMead(f, [0, -1, 0.5, -0.1], keys, 800); // a neutral start, not today's constants
  for (let i = 0; i < 3; i++) r = nelderMead(f, r.x, keys, 800);
  return toLaw(r.x);
}

function runFitRoll(samples) {
  if (samples.length < 6) { console.error('Need at least 6 shots with a Total to fit roll.'); process.exit(1); }
  const fitted = fitRollLaw(samples);
  const loo = samples.map((x, i) => Math.abs(lawRoll(x, fitRollLaw(samples.filter((_, j) => j !== i))) - x.roll));
  const clean = loo.filter((_, i) => Math.abs(lawRoll(samples[i], fitted) - samples[i].roll) <= ROLL_OUTLIER_YDS);
  console.log(`\nFIT ROLL (Premier law, ${samples.length} shots, chips included)`);
  console.log(`  roll error vs Premier: current ${mean(samples, (x) => Math.abs(lawRoll(x, 'premier') - x.roll)).toFixed(2)} yds, `
    + `fitted ${mean(samples, (x) => Math.abs(lawRoll(x, fitted) - x.roll)).toFixed(2)} yds`);
  console.log(`  leave-one-out: ${mean(loo, (v) => v).toFixed(2)} yds (${clean.length ? mean(clean, (v) => v).toFixed(2) : '-'} without the `
    + `${loo.length - clean.length} outlier(s))`);
  for (const x of samples) {
    if (Math.abs(lawRoll(x, fitted) - x.roll) > ROLL_OUTLIER_YDS) console.log(`  outlier: ${rollName(x)}: Premier rolled ${x.roll.toFixed(1)}, fit ${lawRoll(x, fitted).toFixed(1)}`);
  }
  const { a, b, c, e } = fitted;
  console.log('  fitted constants (paste into physics.js GROUND_PRESETS.premier):');
  console.log(`  ${JSON.stringify(Object.fromEntries(Object.entries({ a, b, c, e }).map(([key, v]) => [key, Math.round(v * 1e4) / 1e4])))}`);
}

const parsed = parsePremierCsv(fs.readFileSync(file, 'utf8'));
const all = parsed.shots;
const shots = all.filter((s) => s.carry >= 30);  // chips/putts fly in a different drag regime; report them, don't fit them
console.log(`${file}: ${all.length} shots (${shots.length} with carry >= 30 yds used for fitting)`);
const sk = parsed.skipped;
if (sk.hiddenOrDeleted + sk.summaryRow + sk.noLaunchData) {
  console.log(`skipped rows: ${sk.hiddenOrDeleted} hidden/deleted, ${sk.summaryRow} summary/no shot number, ${sk.noLaunchData} without launch data`);
}
for (const w of parsed.warnings) console.log(`warning: ${w}`);
if (fitRoll) { runFitRoll(rollSamples(all)); process.exit(0); }
if (shots.length < 6) { console.error('Need at least 6 full shots to fit.'); process.exit(1); }

if (fixtureOnly) {
  // per club: the shots just below and above the median carry (typical, not outliers)
  for (const club of [...new Set(shots.map((s) => s.club))]) {
    const list = shots.filter((s) => s.club === club).sort((a, b) => a.carry - b.carry);
    const m = Math.floor(list.length / 2);
    for (const s of [list[Math.max(0, m - 1)], list[m]]) {
      const r = (v, d = 1) => (v === null ? 'null' : String(Math.round(v * 10 ** d) / 10 ** d));
      console.log(`[${r(s.speed)},${r(s.vla)},${r(s.hla ?? 0)},${r(s.spin, 0)},${r(s.axis ?? 0)},${r(s.side ?? 0, 0)},${r(s.back ?? 0, 0)},${r(s.carry)},${r(s.apex)},${r(s.descent)}],`);
    }
  }
  process.exit(0);
}

const cond = (c) => `${Math.round(c.altitudeFt)} ft, ${c.airTempF} F`;
console.log(`conditions: Premier shots flown at ${cond(COND)}${args.includes('--alt') || args.includes('--temp') ? '' : ' (default = physics.js AERO_CALIBRATION; pass --alt/--temp if Premier used other air)'}`);
console.log(`TrackMan anchors at ${cond(ANCHOR_COND)}, weight ${SETUP.anchorWeight}, ${SETUP.anchorMode}; prior ${SETUP.prior}`);

// Offline sign: Premier's CSV may use + = left. Pick the sign that fits the current model best.
const base = { ...physics.DEFAULT_AERO };
const offSign = loss(shots, base, 1) <= loss(shots, base, -1) ? 1 : -1;
console.log(`offline sign: ${offSign === 1 ? '+ = right (same as ShotLab)' : '+ = left (flipped to compare)'}`);

printStats(`CURRENT ShotLab model (${base.form}) vs Premier (all shots, chips included)`, stats(all, base, offSign));
printStats(`CURRENT ShotLab model (${base.form}) vs Premier (full shots only)`, stats(shots, base, offSign));
printRoll(rollSamples(all));
printAnchors('CURRENT model vs TrackMan tour averages (sanity anchors)', base);
if (checkOnly) process.exit(0);

const train = shots.filter((_, i) => i % 3 !== 2);
const test = shots.filter((_, i) => i % 3 === 2);
const carryErr = (list, aero) => list.reduce((t, sh) => t + Math.abs(fly(sh, aero).carryYds - sh.carry), 0) / list.length;
const round = (v) => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v);
const clubs = [...new Set(shots.map((s) => s.club))].filter((c) => shots.filter((s) => s.club === c).length >= 5);

const startFor = (form) => (form === 'dimple' ? { ...base, form, ...DIMPLE_PUBLISHED } : { ...base, form });

// Leave-one-club-out: fit on the other clubs, predict this one. Returns per-club carry error/bias + mean.
function loco(form, setup) {
  if (clubs.length < 2) return null;
  const rows = clubs.map((club) => {
    const held = shots.filter((s) => s.club === club);
    const { aero } = fit(form, shots.filter((s) => s.club !== club), startFor(form), offSign, setup);
    const bias = held.reduce((t, s) => t + fly(s, aero).carryYds - s.carry, 0) / held.length;
    return { club, n: held.length, err: carryErr(held, aero), bias };
  });
  return { rows, mean: rows.reduce((t, r) => t + r.err, 0) / rows.length };
}
const locoLine = (l) => (l ? l.rows.map((r) => `${r.club} ${r.err.toFixed(1)} (bias ${r.bias >= 0 ? '+' : ''}${r.bias.toFixed(1)})`).join(', ') : 'n/a (one club)');

printStats(`HELD-OUT shots (${test.length}, never seen by any fit): current model`, stats(test, base, offSign));
const results = [];
for (const form of FORMS) {
  const start = startFor(form);
  if (form === 'dimple') printStats('dimple AS PUBLISHED (no fitting) vs Premier (full shots)', stats(shots, start, offSign));
  const trainFit = fit(form, train, start, offSign);
  printStats(`HELD-OUT shots (${test.length}): ${form} equations fitted on the other shots`, stats(test, trainFit.aero, offSign));
  const l = loco(form, SETUP);
  console.log(`  leave-one-club-out carry error: ${locoLine(l)}`);
  const finalFit = fit(form, shots, trainFit.aero, offSign);
  printStats(`FINAL ${form} fit on all full shots`, stats(shots, finalFit.aero, offSign));
  printAnchors(`FINAL ${form} fit vs TrackMan tour averages (sanity anchors)`, finalFit.aero);
  if (finalFit.atBound.length) console.log(`  note: hit the allowed limit: ${finalFit.atBound.join(', ')} (the model wants to go further; treat with care)`);
  results.push({ form, heldOut: carryErr(test, trainFit.aero), loco: l && l.mean, all: carryErr(shots, finalFit.aero), aero: finalFit.aero });
}

if (sweep) {
  const setups = [
    { name: 'no anchors', anchorWeight: 0, anchorMode: 'full', prior: 0 },
    { name: 'anchors w1 full', anchorWeight: 1, anchorMode: 'full', prior: 0 },
    { name: 'anchors w3 full', anchorWeight: 3, anchorMode: 'full', prior: 0 },
    { name: 'anchors w3 carry', anchorWeight: 3, anchorMode: 'carry', prior: 0 },
    { name: 'prior 0.3, no anch', anchorWeight: 0, anchorMode: 'full', prior: 0.3 },
    { name: 'prior 1, no anch', anchorWeight: 0, anchorMode: 'full', prior: 1 },
  ];
  console.log('\nSWEEP (dimple form): mean carry error vs Premier, yds; TrackMan misses = ShotLab - TM at 77 F');
  console.log('setup                held-out  club-out  all   | TM DR carry/apex ft/desc   TM 7i carry   TM PW carry');
  for (const st of setups) {
    const tr = fit('dimple', train, startFor('dimple'), offSign, st);
    const l = loco('dimple', st);
    const fin = fit('dimple', shots, tr.aero, offSign, st);
    const m = anchorMisses(fin.aero);
    const sg = (v, d = 1) => `${v >= 0 ? '+' : ''}${v.toFixed(d)}`;
    console.log(`${st.name.padEnd(20)} ${carryErr(test, tr.aero).toFixed(2).padStart(8)}  ${(l ? l.mean.toFixed(2) : '-').padStart(8)}  ${carryErr(shots, fin.aero).toFixed(2).padStart(4)}  |`
      + ` ${sg(m[0].carry)}/${sg(m[0].apex, 0)}/${sg(m[0].descent)}`.padEnd(27) + `${sg(m[1].carry).padStart(9)}   ${sg(m[2].carry).padStart(9)}`
      + (fin.atBound.length ? `   [limit: ${fin.atBound.join(',')}]` : ''));
  }
}

console.log('\nSUMMARY (mean carry error vs Premier on full shots, yds)');
console.log(`  current model       held-out ${carryErr(test, base).toFixed(2)}   all ${carryErr(shots, base).toFixed(2)}`);
for (const r of results) {
  console.log(`  ${(r.form + ' fit').padEnd(18)}  held-out ${r.heldOut.toFixed(2)}   leave-one-club-out ${r.loco === null ? '-' : r.loco.toFixed(2)}   all ${r.all.toFixed(2)}`);
}
const best = results.slice().sort((a, b) => a.heldOut - b.heldOut)[0];
console.log(`\nBest on held-out shots: ${best.form}. Fitted aero (paste into physics.js DEFAULT_AERO, mirror in SimWatchPhysicsCore.h):`);
console.log(JSON.stringify(Object.fromEntries(Object.entries(best.aero).map(([k, v]) => [k, round(v)]))));
console.log(`Then set physics.js AERO_CALIBRATION to { altitudeFt: ${Math.round(COND.altitudeFt)}, airTempF: ${COND.airTempF} } and ShotLab Settings to the same air.`);
