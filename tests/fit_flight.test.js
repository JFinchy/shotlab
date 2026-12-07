'use strict';
// tools/fit_flight.js: Premier CSV parsing (units, L/R, summary rows) and the --check report, on synthetic exports.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const physics = require('../engine/physics.js');

const TOOL = path.join(__dirname, '..', 'tools', 'fit_flight.js');

// Synthetic "Premier" shots flown by ShotLab's own current model, so --check must report ~0 error.
function makeCsv({ units = 'imperial', lr = false, extraRows = [] } = {}) {
  const launches = [
    ['Driver', 150, 12, 1.5, 2900, 4], ['Driver', 142, 14, -2, 3300, -6], ['Driver', 155, 11, 0, 2600, 2],
    ['7 Iron', 112, 17, 1, 6500, 3], ['7 Iron', 108, 18.5, -1, 7000, -2], ['7 Iron', 115, 16, 0.5, 6200, 5],
    ['58 Wedge', 72, 30, 0, 9500, 1], ['58 Wedge', 66, 32, -1.5, 9000, -3], ['58 Wedge', 30, 38, 0, 6000, 0],
  ];
  const metric = units === 'metric';
  const head = metric
    ? 'Club,Shot Number,Hidden,Deleted,Carry (m),Peak Height (m),Offline (m),Descent Angle (deg),Ball Speed (km/h),Launch Angle (deg),Launch Direction (deg),Total Spin (rpm),Spin Axis (deg)'
    : 'Club,Shot Number,Hidden,Deleted,Carry (yds),Peak Height (ft),Offline (yds),Descent Angle (deg),Ball Speed (mph),Launch Angle (deg),Launch Direction (deg),Total Spin (rpm),Spin Axis (deg)';
  const sideTxt = (v) => (lr ? `${Math.abs(v).toFixed(1)} ${v < 0 ? 'L' : 'R'}` : v.toFixed(1));
  const rows = launches.map(([club, speed, vla, hla, spin, axis], i) => {
    const f = physics.simulateBallFlight({ ballSpeedMph: speed, vlaDeg: vla, hlaDeg: hla, totalSpinRpm: spin, spinAxisDeg: axis,
      altitudeFt: physics.AERO_CALIBRATION.altitudeFt, airTempF: physics.AERO_CALIBRATION.airTempF, includePoints: false });
    const carry = metric ? f.carryYds / 1.0936133 : f.carryYds;
    const apex = metric ? f.apexFt / 3.2808399 : f.apexFt;
    const off = metric ? f.offlineYds / 1.0936133 : f.offlineYds;
    const spd = metric ? speed * 1.609344 : speed;
    return [club, i + 1, 'false', 'false', carry.toFixed(2), apex.toFixed(2), sideTxt(off), f.descentAngleDeg.toFixed(1),
      spd.toFixed(2), vla, sideTxt(hla), spin, sideTxt(axis)].join(',');
  });
  return ['Session Date,2026-12-06', head, ...rows, ...extraRows].join('\r\n');
}

function runCheck(csv) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fitflight-'));
  const file = path.join(dir, 'export.csv');
  fs.writeFileSync(file, csv);
  try {
    return execFileSync(process.execPath, [TOOL, file, '--check'], { encoding: 'utf8' });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const allRow = (out) => out.split('\n').find((l) => /^ALL\s/.test(l)).trim().split(/\s+/);

test('fit_flight --check: current model reproduces its own synthetic export (~0 carry/offline error)', () => {
  const out = runCheck(makeCsv());
  assert.match(out, /9 shots \(8 with carry >= 30 yds/);
  const r = allRow(out);  // ALL n bias err apex descent offline
  assert.ok(Number(r[3]) <= 0.1, `carry err ${r[3]}`);
  assert.ok(Number(r[6]) <= 0.1, `offline err ${r[6]}`);
});

test('fit_flight: metric units are converted, not read as yards/mph', () => {
  const r = allRow(runCheck(makeCsv({ units: 'metric' })));
  assert.ok(Number(r[3]) <= 0.1, `carry err ${r[3]}`);
  assert.ok(Number(r[4]) <= 0.5, `apex err ${r[4]}`);
});

test('fit_flight: "2.3 L" / "1.5 R" direction values keep their sign', () => {
  const r = allRow(runCheck(makeCsv({ lr: true })));
  assert.ok(Number(r[6]) <= 0.1, `offline err ${r[6]}`);
});

test('fit_flight: summary, hidden and deleted rows are skipped and counted', () => {
  const out = runCheck(makeCsv({ extraRows: [
    'Average,,,,150.0,80,0,40,120,15,0,5000,0',
    '7 Iron,99,TRUE,false,500,80,0,40,120,15,0,5000,0',
    '7 Iron,100,false,yes,500,80,0,40,120,15,0,5000,0',
  ] }));
  assert.match(out, /9 shots/);
  assert.match(out, /skipped rows: 2 hidden\/deleted, 1 summary/);
});

test('fit_flight: an unsupported unit aborts instead of being misread', () => {
  const csv = makeCsv().replace('Carry (yds)', 'Carry (furlongs)');
  assert.throws(() => runCheck(csv), /unsupported unit "furlongs"/);
});
