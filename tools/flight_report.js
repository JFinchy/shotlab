#!/usr/bin/env node
/**
 * Flight report: what the Launch Pro chain sent for each shot of a day, and what ShotLab's physics made of it.
 * Use it to line ShotLab up against FSX Premier / GSPro: the input columns should match Premier's table exactly
 * (if they don't, the data is being changed on the way); the ShotLab columns show the physics difference.
 *
 *   node shotlab/tools/flight_report.js                 (today, all clubs)
 *   node shotlab/tools/flight_report.js 2026-12-05 dr   (a date, and a club filter)
 *
 * Reads <repo>/Swings/Sessions/<date>/shots.jsonl (SimWatch's shot log). Read-only.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const physics = require('../engine/physics.js');

const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2);
const dateArg = args.find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a));
const clubArg = (args.find((a) => !/^\d{4}-\d{2}-\d{2}$/.test(a)) || '').toUpperCase();
const d = new Date();
const date = dateArg || `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function sessionsDir() {
  for (const name of ['config.local.json', 'config.json']) {
    try {
      const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, name), 'utf8'));
      const dir = cfg && cfg.bridge && cfg.bridge.sessions_dir;
      if (dir) return path.isAbsolute(dir) ? dir : path.join(ROOT, dir);
    } catch {}
  }
  return path.join(ROOT, 'Swings', 'Sessions');
}

const file = path.join(sessionsDir(), date, 'shots.jsonl');
if (!fs.existsSync(file)) {
  console.error(`No shot log for ${date}: ${file}`);
  process.exit(1);
}

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const f1 = (v, w) => (v === null || v === undefined ? '-' : Number(v).toFixed(1)).padStart(w);
const f0 = (v, w) => (v === null || v === undefined ? '-' : String(Math.round(v))).padStart(w);

const shots = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean).map((l) => {
  try { return JSON.parse(l); } catch { return null; }
}).filter((s) => s && s.ball && num(s.ball.speed));

console.log(`${file}  (${shots.length} shots)`);
console.log('inputs as received (HLA/axis: + = right)            | ShotLab physics (sea level)');
console.log('time      #   club   ball   VLA    HLA   spin  axis | carry  total  offline  apex  desc');
for (const s of shots) {
  if (s.simulated) continue;
  const club = String(s.club || '').toUpperCase();
  if (clubArg && !club.startsWith(clubArg)) continue;
  const b = { ...s.ball };
  // Same repair as ShotLab's normalizeRawShot: a SpinAxis 0 placeholder next to real side spin -> from back/side spin.
  if ((num(b.spin_axis) === null || (b.spin_axis === 0 && num(b.side_spin))) && num(b.back_spin) !== null && num(b.side_spin) !== null) {
    b.spin_axis = Math.round((Math.atan2(b.side_spin, b.back_spin) * 180) / Math.PI * 10) / 10;
  }
  const fl = physics.simulateBallFlight({
    ballSpeedMph: b.speed,
    vlaDeg: num(b.vla) ?? 12,
    hlaDeg: num(b.hla) ?? 0,
    totalSpinRpm: num(b.spin) ?? 2500,
    spinAxisDeg: num(b.spin_axis) ?? 0,
    altitudeFt: 0,
    includePoints: false,
  });
  const time = String(s.ts || '').slice(11, 19);
  console.log(
    `${time.padEnd(8)} ${f0(s.shot_num, 3)} ${club.padEnd(5).slice(0, 5)} ${f1(b.speed, 6)} ${f1(b.vla, 5)} ${f1(b.hla, 6)}`
    + ` ${f0(b.spin, 6)} ${f1(b.spin_axis, 5)} | ${f1(fl.carryYds, 5)} ${f1(fl.totalYds, 6)} ${f1(fl.offlineYds, 8)}`
    + ` ${f1(fl.apexFt, 5)} ${f1(fl.descentAngleDeg, 5)}`
    + (num(b.carry) ? `   (monitor carry ${b.carry})` : '')
  );
}
