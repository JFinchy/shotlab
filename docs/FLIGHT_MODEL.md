# ShotLab's ball-flight model

ShotLab flies every shot itself (`engine/physics.js`, RK4 integration with drag, lift and spin decay). It
uses this to estimate carry when the launch monitor doesn't send one, and to draw the 3D curves, the
dispersion plot and Game Lab.

## Two equation sets

- **`shotlab`** is the original model, calibrated to TrackMan's published tour averages (Driver, 7-iron, PW).
- **`dimple`** (the default) uses drag and lift curves shaped like published dimpled-ball measurements, with
  the coefficients refitted to real shots.

You choose with `aero.form`, and any coefficient can be overridden per call (`p.aero`). `resolveAero` ignores
bad values, so they can never turn a flight into NaN.

## How the default was fitted

The current `DEFAULT_AERO` was fitted on 2026-12-06 to **46 full shots** (Driver, 7-iron, 58° wedge) exported
from Foresight **FSX Premier**. Premier's CSV lists each shot's launch inputs next to Premier's own computed
carry, apex, descent and offline, so ShotLab can fly the same launch and be compared directly.

- Fitted with `node tools/fit_flight.js <export.csv> --temp 80 --anchor-weight 0 --prior 1`. The fit is pulled
  toward the dimple model's published constants rather than the TrackMan tour table, because that table's
  test conditions are unpublished and its apex and descent disagree with Premier's.
- Mean carry error against Premier: **0.9 yds**, also 0.9 on held-out shots. Leaving one whole club out of
  the fit gives 1.95 yds (58° 1.8, Driver 2.1, 7-iron 2.0).
- Fitted air: `AERO_CALIBRATION` (altitude 0 ft, 80 °F). Match Premier's temperature setting in ShotLab's
  Settings (Air Temp / Altitude) for like-for-like carries.

`tests/premier_fit.test.js` keeps six of those shots as a regression check: any physics change that drifts more
than 3 yds on a shot, or 1.5 yds on average, fails. `tests/physics.test.js` and `tests/benchmarks.test.js` only
sanity-check the TrackMan tour table, within wide windows, in TrackMan's assumed air (sea level, 77 °F). The
Premier fit deliberately departs from TrackMan's averages: it flies a tour driver about 9 yds longer (283.9 vs
275) and a 7-iron about 8 yds shorter (163.7 vs 172).

## Refitting to your own launch monitor

`tools/fit_flight.js` reads FSX Premier's "Export Data (.csv)", which holds per-shot launch data next to the
monitor's own flight results. Another monitor's export needs its columns mapped in `parsePremierCsv`. It is read-only: it prints suggested coefficients and their
errors, and you paste them into `DEFAULT_AERO` yourself. The header comment in `tools/fit_flight.js` lists every
option (`--check`, `--alt`, `--temp`, `--form`, `--sweep`, ...).

Never commit the CSV itself: exports usually carry your name and session details.
