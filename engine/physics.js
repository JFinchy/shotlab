/**
 * ShotLab — 3D Aerodynamic Golf Ball Flight Physics Engine (UMD: Node + Electron Renderer).
 *
 * Uses RK4 numerical integration of gravity, aerodynamic drag (Cd), and Magnus lift (Cl)
 * with realistic spin decay, based on the published Alan Nathan / Quintavalla dimpled
 * golf-ball aerodynamics model and calibrated against TrackMan Tour & Amateur tables.
 *
 * Coordinate frame (meters internally, yards/feet on output):
 *   x = downrange distance along target line (+)
 *   y = vertical height above datum (+)
 *   z = lateral offset (+ right of target line, - left of target line)
 *
 * Spin axis convention (standard launch monitor RH/GSPro OpenConnect):
 *   SpinAxis < 0  -> tilted left  -> curves LEFT  (draw/hook for RH)
 *   SpinAxis > 0  -> tilted right -> curves RIGHT (fade/slice for RH)
 */
(function (root) {
  'use strict';

  const MPH_TO_MPS = 0.44704;
  const M_TO_YD = 1.0936133;
  const M_TO_FT = 3.2808399;
  const DEG_TO_RAD = Math.PI / 180;
  const RAD_TO_DEG = 180 / Math.PI;

  // Standard USGA golf ball constants
  const BALL_MASS = 0.04593;        // kg
  const BALL_RADIUS = 0.021335;     // m
  const BALL_AREA = Math.PI * BALL_RADIUS * BALL_RADIUS; // 0.001430 m^2
  const GRAVITY = 9.80665;          // m/s^2
  const STD_AIR_DENSITY = 1.225;    // kg/m^3 (sea level, 59°F / 15°C)
  const STD_TEMP_F = 59;

  /**
   * Altitude (ft) that gives the same air density as `altFt` at `tempF` (ideal gas: density ~ 1/T; the model's
   * density falls as exp(-alt/29000)). 59°F returns altFt unchanged; 80°F at sea level is ~ +1,150 ft.
   */
  function densityAltitudeFt(altFt, tempF = STD_TEMP_F) {
    const a = Number.isFinite(Number(altFt)) ? Number(altFt) : 0;
    const t = Number.isFinite(Number(tempF)) ? Math.max(-40, Math.min(130, Number(tempF))) : STD_TEMP_F;
    return a + 29000 * Math.log((t + 459.67) / (STD_TEMP_F + 459.67));
  }

  /**
   * Aerodynamic model coefficients (see aeroCoeffs). DEFAULT_AERO is what ShotLab flies with;
   * simulateBallFlight({ aero: {...} }) overrides any of them for one call (shotlab/tools/fit_flight.js
   * uses that to fit the model to a launch monitor's own carry/apex/descent).
   *   cd0Mid/cd0Slope/cd0Floor: drag at driver speeds (cd0 = max(floor, mid - slope * (v - 26 m/s)))
   *   cdSpin: extra drag per unit spin ratio; clMax/clK: lift = clMax * (1 - exp(-clK * spinRatio))
   *   clSpeed: lift change per m/s away from 45 m/s (Reynolds effect; 0 = none), factor clamped 0.6-1.4
   *   spinTau: spin decay time constant (s)
   *   form: 'shotlab' (above) or 'dimple' (github.com/divotmaker/dimple, fitted to ~1,200 launch-monitor shots):
   *     cd = dCdBase + dCdSpin * SR / (1 + SR / dSrSat); cl = dClMax * (1 - exp(-SR / dSrScale)) + small low-SR bump;
   *     no speed/Reynolds term, and no spin-ratio cap (both curves level off on their own). dimple's published
   *     constants are dCdBase 0.10, dCdSpin 1.69, dSrSat 0.24, dClMax 0.359, dSrScale 0.149, spin decay 4 %/s (tau 25 s);
   *     the values below are refitted.
   *   spinTau is shared by both forms (26.04 here; the original TrackMan-table model used 26).
   */
  // 2026-12-06 (second fit, after review - docs/FLIGHT_MODEL.md): form 'dimple' without the spin-ratio cap,
  // fitted with tools/fit_flight.js --temp 80 --anchor-weight 0 --prior 1 to 46 full FSX Premier shots (Driver,
  // 7i, 58 deg), pulled toward dimple's published constants instead of the TrackMan tour table (which disagrees
  // with Premier on apex/descent). Mean carry error vs Premier 0.9 yds; held-out shots 0.9; leave-one-club-out
  // 1.95 (58 deg 1.8, Dr 2.1, 7i 2.0). Fitted in AERO_CALIBRATION air. The 'shotlab' values are the original
  // TrackMan-table model, so form 'shotlab' reproduces it.
  const DEFAULT_AERO = Object.freeze({
    cd0Low: 0.40, cd0Mid: 0.232, cd0Slope: 0.00095, cd0Floor: 0.188,
    cdSpin: 0.245, clMax: 0.312, clK: 8.6, clSpeed: 0, spinTau: 26.04,
    form: 'dimple',
    dCdBase: 0.1002, dCdSpin: 1.8298, dSrSat: 0.2437, dClMax: 0.3851, dSrScale: 0.1456,
  });
  const AERO = DEFAULT_AERO;

  /**
   * The air DEFAULT_AERO was fitted in (fit_flight.js --alt/--temp = Premier's environment settings that day).
   * Flying in different air is physically right, but ShotLab only matches Premier when its Altitude/Air Temp
   * settings match Premier's. altitudeFt is a *pressure* altitude: Premier reads it from the Launch Pro's
   * barometer, so it moves with the weather (about +/-300 ft day to day, +/-1000 ft in a storm or high).
   */
  const AERO_CALIBRATION = Object.freeze({ altitudeFt: 0, airTempF: 80, source: 'FSX Premier export 2026-12-06' });
  const AERO_NUM_KEYS = ['cd0Low', 'cd0Mid', 'cd0Slope', 'cd0Floor', 'cdSpin', 'clMax', 'clK', 'clSpeed', 'spinTau',
    'dCdBase', 'dCdSpin', 'dSrSat', 'dClMax', 'dSrScale'];

  /** DEFAULT_AERO overlaid with the finite numeric keys of `over` (bad values are ignored, never NaN the flight). */
  function resolveAero(over) {
    if (!over || typeof over !== 'object') return DEFAULT_AERO;
    const out = { ...DEFAULT_AERO };
    for (const k of AERO_NUM_KEYS) {
      const v = Number(over[k]);
      if (over[k] !== undefined && over[k] !== null && Number.isFinite(v)) out[k] = v;
    }
    if (!(out.spinTau > 0)) out.spinTau = DEFAULT_AERO.spinTau;
    if (over.form !== undefined) {
      if (over.form !== 'shotlab' && over.form !== 'dimple') throw new Error(`aero.form must be 'shotlab' or 'dimple', got ${over.form}`);
      out.form = over.form;
    }
    return out;
  }

  /**
   * Calibrated dimpled golf ball aerodynamic coefficients.
   * Matches TrackMan carry, apex, and descent across Driver (167 mph), 7i (120 mph),
   * and PW (102 mph) as well as slower amateur speeds.
   */
  function aeroCoeffs(speed, spinRad, a = AERO) {
    if (speed < 0.5) return { cd: 0.42, cl: 0.0 };
    const rawSr = (spinRad * BALL_RADIUS) / speed;
    if (a.form === 'dimple') {
      const spinRatio = rawSr;  // uncapped: dimple's Cd and Cl saturate by themselves
      const u = (spinRatio / 0.027) ** 4;
      return {
        cd: a.dCdBase + (a.dCdSpin * spinRatio) / (1 + spinRatio / a.dSrSat),
        cl: a.dClMax * (1 - Math.exp(-spinRatio / a.dSrScale)) + 0.0185 * u * Math.exp(1 - u),
      };
    }

    const spinRatio = Math.min(0.65, rawSr);
    // Dimpled golf ball boundary-layer transition (turbulent down to ~16 m/s, Re ~ 45,000)
    let cd0;
    if (speed <= 14.0) {
      cd0 = a.cd0Low;
    } else if (speed < 26.0) {
      const t = (speed - 14.0) / 12.0;
      const smooth = 0.5 - 0.5 * Math.cos(Math.PI * t);
      cd0 = a.cd0Low - smooth * (a.cd0Low - a.cd0Mid);
    } else {
      // High-Reynolds drag drop at driver launch speeds (50-80 m/s)
      cd0 = Math.max(a.cd0Floor, a.cd0Mid - (speed - 26.0) * a.cd0Slope);
    }

    // Empirical spin-drag + Magnus lift saturation (calibrated to TrackMan Driver, 7i, PW)
    const cd = cd0 + a.cdSpin * spinRatio;
    const clRe = a.clSpeed ? Math.min(1.4, Math.max(0.6, 1 - a.clSpeed * (speed - 45))) : 1;
    const cl = a.clMax * (1 - Math.exp(-a.clK * spinRatio)) * clRe;

    return { cd, cl };
  }

  /**
   * Compute acceleration vector [ax, ay, az] given ball velocity [vx, vy, vz],
   * spin vector [wx, wy, wz], airDensity, and optional horizontal wind [windVx, windVz].
   */
  function acceleration(vx, vy, vz, wx, wy, wz, airDensity, windVx = 0, windVz = 0, aero = AERO) {
    const rvx = vx - windVx;
    const rvy = vy;
    const rvz = vz - windVz;
    const v = Math.hypot(rvx, rvy, rvz);
    if (v < 0.1) return [0, -GRAVITY, 0];

    const w = Math.hypot(wx, wy, wz);
    const { cd, cl } = aeroCoeffs(v, w, aero);
    const q = (0.5 * airDensity * BALL_AREA) / BALL_MASS;

    // Drag opposes air-relative velocity
    const dragFactor = -q * cd * v;
    let ax = dragFactor * rvx;
    let ay = dragFactor * rvy - GRAVITY;
    let az = dragFactor * rvz;

    // Magnus lift acts along (omega x vRel) / (|omega| * |vRel|)
    if (w > 1e-4) {
      const cx = wy * rvz - wz * rvy;
      const cy = wz * rvx - wx * rvz;
      const cz = wx * rvy - wy * rvx;
      const cMag = Math.hypot(cx, cy, cz);
      if (cMag > 1e-6) {
        const liftMag = q * cl * v * v;
        ax += (liftMag * cx) / cMag;
        ay += (liftMag * cy) / cMag;
        az += (liftMag * cz) / cMag;
      }
    }

    return [ax, ay, az];
  }

  /**
   * Roll after carry, per ground (docs/FLIGHT_MODEL.md, "Roll after carry"):
   *   roll_yd = exp(a + b*T + c*ln(landing mph) + e*S),  T = ln tan(descent),
   *   S = 0.5*ln(1 + exp((spin_krpm - 4.5) / 0.5))   (a soft "spin above 4,500 rpm")
   * Inputs are ShotLab's own flown landing state. 'premier' is fitted to FSX Premier's total - carry
   * (tools/fit_flight.js --fit-roll). minDescentDeg and maxRollYds bound a preset to the range its data supports.
   */
  const GROUND_PRESETS = Object.freeze({
    premier: Object.freeze({ a: -0.4065, b: -1.084, c: 0.7152, e: -0.085, minDescentDeg: 19, maxRollYds: 40 }),
  });
  const DEFAULT_GROUND = 'premier';

  /** A known GROUND_PRESETS key; anything else (unknown, blank, not a string) is DEFAULT_GROUND. */
  function resolveGround(name) {
    return typeof name === 'string' && Object.hasOwn(GROUND_PRESETS, name) ? name : DEFAULT_GROUND;
  }

  /** The law itself for one coefficient set; 0 for unusable input. Below 19 mph roll fades out with speed^2. */
  function evalRollLaw(landing, k) {
    const speed = toFiniteNum(landing && landing.speedMph);
    const descent = toFiniteNum(landing && landing.descentDeg);
    const spin = toFiniteNum(landing && landing.backSpinRpm);
    if (speed === null || descent === null || spin === null || speed <= 0) return 0;
    const t = Math.log(Math.tan(Math.max(k.minDescentDeg, Math.min(65, descent)) * DEG_TO_RAD));
    const v = Math.max(19, Math.min(75, speed));
    const s = 0.5 * Math.log1p(Math.exp((Math.max(1000, Math.min(11000, spin)) / 1000 - 4.5) / 0.5));
    const yds = Math.min(k.maxRollYds, Math.exp(k.a + k.b * t + k.c * Math.log(v) + k.e * s));
    const fade = Math.min(1, speed / 19);
    return Number.isFinite(yds) ? yds * fade * fade : 0;
  }

  /**
   * Roll in yards (finite, never negative) from landing { speedMph, descentDeg, backSpinRpm }.
   * `ground` is a GROUND_PRESETS key, or a coefficient set (fit_flight.js --fit-roll).
   */
  function rollLawYds(landing, ground) {
    if (ground && typeof ground === 'object') return evalRollLaw(landing, ground);
    return evalRollLaw(landing, GROUND_PRESETS[resolveGround(ground)]);
  }

  /**
   * The whole yards to put on screen for carry, roll and total. Roll is the difference of the two rounded
   * numbers (not the rounded difference), so shown carry + shown roll always equals shown total.
   */
  function shownDistances(totalYds, carryYds) {
    const total = Math.round(totalYds);
    const carry = Math.round(carryYds);
    const roll = total - carry;
    return { carry, total, roll, rollText: `${roll >= 0 ? '+' : ''}${roll} roll` };
  }

  /**
   * The pre-fit rollout guess. Only ground 'classic' uses it: Kids Zone scores totals against stored personal
   * history and tuned star thresholds, so its numbers must not move. Not a user setting.
   */
  function estimateRolloutYds(landingSpeedMps, descentAngleDeg, backSpinRpm) {
    const speedFactor = Math.max(0, landingSpeedMps - 14) / 22;
    const angleFactor = Math.max(0, (50 - descentAngleDeg) / 22);
    const spinBraking = Math.max(0.08, 1 - Math.max(0, backSpinRpm - 1800) / 8500);
    const rawRoll = 36 * speedFactor * angleFactor * spinBraking;
    if (descentAngleDeg >= 52 && backSpinRpm >= 7500) {
      return Math.round(Math.max(0, Math.min(3, rawRoll)) * 10) / 10;
    }
    return Math.round(Math.max(0.5, Math.min(42, rawRoll)) * 10) / 10;
  }

  function toFiniteNum(v) {
    if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }

  /**
   * Convert a physics point { x: downrangeYds, y: heightFt, z: offlineYds }
   * into Three.js right-handed Y-up scene coordinates (1 unit = 1 yard).
   */
  function toThreeVec(p) {
    if (!p || typeof p !== 'object') return { x: 0, y: 0, z: 0 };
    const x = toFiniteNum(p.x) ?? 0;
    const y = toFiniteNum(p.y) ?? 0;
    const z = toFiniteNum(p.z) ?? 0;
    return {
      x: z,
      y: y / 3.0,
      z: -x,
    };
  }

  /**
   * Convert a physics point { x: downrangeYds, y: heightFt, z: offlineYds }
   * into Unreal Engine 5 left-handed Z-up centimeters (1 UU = 1 cm).
   */
  function toUnrealCm(p) {
    if (!p || typeof p !== 'object') return { x: 0, y: 0, z: 0 };
    const x = toFiniteNum(p.x) ?? 0;
    const y = toFiniteNum(p.y) ?? 0;
    const z = toFiniteNum(p.z) ?? 0;
    return {
      x: x * 91.44,
      y: z * 91.44,
      z: y * 30.48,
    };
  }

  /**
   * Simulate 3D golf ball trajectory from launch conditions.
   *
   * @param {object} params
   * @param {number} params.ballSpeedMph
   * @param {number} params.vlaDeg        Vertical launch angle (deg)
   * @param {number} [params.hlaDeg=0]    Horizontal launch angle (deg, + right, - left)
   * @param {number} [params.totalSpinRpm] Total spin (rpm)
   * @param {number} [params.spinAxisDeg=0] Spin axis tilt (deg, + fade/slice right, - draw/hook left)
   * @param {number} [params.backSpinRpm] Optional explicit backspin
   * @param {number} [params.sideSpinRpm] Optional explicit sidespin
   * @param {number} [params.altitudeFt=0] Altitude for air density adjustment
   * @param {number} [params.airTempF=59] Air temperature (°F) for air density adjustment
   * @param {number} [params.windMph=0] Wind speed in mph
   * @param {number} [params.windDirDeg=0] Wind direction clockwise from downrange +x (0=tailwind, 180=headwind, 90=L->R, -90=R->L)
   * @param {function} [params.terrainHeightFn=null] Optional (xM, zM) => groundElevationM
   * @param {number} [params.startElevationM=null] Optional start ground elevation in meters
   * @param {boolean} [params.unroundedPoints=false] Emit unquantized RK4 steps + exact meter coordinates
   * @param {boolean} [params.includePoints=true] Include trajectory points
   * @param {string} [params.ground='premier'] GROUND_PRESETS key for rollYds/totalYds ('classic': Kids Zone only)
   */
  function simulateBallFlight(params = {}) {
    return simulateBallFlightImpl(params);
  }

  function simulateBallFlightImpl(params = {}) {
    const p = params && typeof params === 'object' ? params : {};
    // Coefficients for this call only, passed down explicitly (no module state, so nested calls are unaffected).
    const aero = p.aero && typeof p.aero === 'object' ? resolveAero(p.aero) : AERO;
    const ballSpeedMph = toFiniteNum(p.ballSpeedMph) ?? 0;
    const vlaDeg = toFiniteNum(p.vlaDeg) ?? 0;
    const hlaDeg = toFiniteNum(p.hlaDeg) ?? 0;

    if (ballSpeedMph <= 5 || vlaDeg <= 0) {
      return {
        carryYds: 0, totalYds: 0, rollYds: 0, apexFt: 0, apexYds: 0,
        descentAngleDeg: 0, hangTimeSec: 0, offlineYds: 0,
        startOfflineYds: 0, curveYds: 0, points: [],
        landingState: null,
      };
    }

    let totalSpinRpm = toFiniteNum(p.totalSpinRpm);
    let spinAxisDeg = toFiniteNum(p.spinAxisDeg);
    if (totalSpinRpm === null || totalSpinRpm <= 0) {
      const bs = toFiniteNum(p.backSpinRpm) ?? 0;
      const ss = toFiniteNum(p.sideSpinRpm) ?? 0;
      totalSpinRpm = Math.hypot(bs, ss);
      if (spinAxisDeg === null) {
        spinAxisDeg = totalSpinRpm > 0 ? Math.atan2(ss, bs) * RAD_TO_DEG : 0;
      }
    }
    if (spinAxisDeg === null) spinAxisDeg = 0;

    const altFt = densityAltitudeFt(toFiniteNum(p.altitudeFt) ?? 0, toFiniteNum(p.airTempF) ?? STD_TEMP_F);
    const airDensity = STD_AIR_DENSITY * Math.exp(-altFt / 29000);

    const windMph = toFiniteNum(p.windMph) ?? 0;
    const windDirDeg = toFiniteNum(p.windDirDeg) ?? 0;
    const windMps = windMph * MPH_TO_MPS;
    const windRad = windDirDeg * DEG_TO_RAD;
    const windVx = windMps * Math.cos(windRad);
    const windVz = windMps * Math.sin(windRad);

    const terrainFn = typeof p.terrainHeightFn === 'function' ? p.terrainHeightFn : null;
    const sampleGroundM = (gx, gz) => {
      if (!terrainFn) return 0;
      const val = toFiniteNum(terrainFn(gx, gz));
      return val !== null ? val : 0;
    };
    const startElevOpt = toFiniteNum(p.startElevationM);
    const startElevM = startElevOpt !== null ? startElevOpt : sampleGroundM(0, 0);
    const useCustomTerrain = Boolean(terrainFn || startElevM !== 0);
    const unrounded = Boolean(p.unroundedPoints);

    const v0 = ballSpeedMph * MPH_TO_MPS;
    const vla = Math.max(0.5, Math.min(70, vlaDeg)) * DEG_TO_RAD;
    const hla = hlaDeg * DEG_TO_RAD;

    // Initial velocity
    let vx = v0 * Math.cos(vla) * Math.cos(hla);
    let vy = v0 * Math.sin(vla);
    let vz = v0 * Math.cos(vla) * Math.sin(hla);

    // Spin vector in launch-aligned horizontal frame
    const w0 = (totalSpinRpm * 2 * Math.PI) / 60;
    const axisRad = spinAxisDeg * DEG_TO_RAD;
    const wBack0 = w0 * Math.cos(axisRad);
    const wSide0 = w0 * Math.sin(axisRad);

    const wx0 = -wBack0 * Math.sin(hla);
    const wy0 = -wSide0;
    const wz0 = wBack0 * Math.cos(hla);

    let x = 0;
    let y = startElevM + 0.02; // start 2 cm off mat/tee
    let z = 0;
    let t = 0;
    const dt = 0.02;
    const maxT = 12.0;

    let maxY = y;
    let apexX = 0;
    const includePts = p.includePoints !== false;
    let rawPoints = null;
    if (includePts) {
      const startPt = {
        x: 0,
        y: unrounded ? startElevM * M_TO_FT : Math.round(startElevM * M_TO_FT * 10) / 10,
        z: 0,
        t: 0,
      };
      if (unrounded) {
        startPt.xM = 0;
        startPt.yM = startElevM;
        startPt.zM = 0;
      }
      rawPoints = [startPt];
    }

    let prevX = x, prevY = y, prevZ = z, prevVx = vx, prevVy = vy, prevVz = vz, prevT = t;
    let prevGround = sampleGroundM(x, z);
    let localGround = prevGround;

    while (t < maxT && (!useCustomTerrain ? y >= 0 : (t < 0.04 || vy > 0 || y >= localGround))) {
      prevX = x; prevY = y; prevZ = z;
      prevVx = vx; prevVy = vy; prevVz = vz; prevT = t;
      prevGround = localGround;

      const decay = Math.exp(-t / aero.spinTau);
      const wx = wx0 * decay;
      const wy = wy0 * decay;
      const wz = wz0 * decay;

      // RK4 step
      const [ax1, ay1, az1] = acceleration(vx, vy, vz, wx, wy, wz, airDensity, windVx, windVz, aero);
      const vx2 = vx + 0.5 * dt * ax1, vy2 = vy + 0.5 * dt * ay1, vz2 = vz + 0.5 * dt * az1;
      const [ax2, ay2, az2] = acceleration(vx2, vy2, vz2, wx, wy, wz, airDensity, windVx, windVz, aero);
      const vx3 = vx + 0.5 * dt * ax2, vy3 = vy + 0.5 * dt * ay2, vz3 = vz + 0.5 * dt * az2;
      const [ax3, ay3, az3] = acceleration(vx3, vy3, vz3, wx, wy, wz, airDensity, windVx, windVz, aero);
      const vx4 = vx + dt * ax3, vy4 = vy + dt * ay3, vz4 = vz + dt * az3;
      const [ax4, ay4, az4] = acceleration(vx4, vy4, vz4, wx, wy, wz, airDensity, windVx, windVz, aero);

      x += (dt / 6) * (vx + 2 * vx2 + 2 * vx3 + vx4);
      y += (dt / 6) * (vy + 2 * vy2 + 2 * vy3 + vy4);
      z += (dt / 6) * (vz + 2 * vz2 + 2 * vz3 + vz4);

      vx += (dt / 6) * (ax1 + 2 * ax2 + 2 * ax3 + ax4);
      vy += (dt / 6) * (ay1 + 2 * ay2 + 2 * ay3 + ay4);
      vz += (dt / 6) * (az1 + 2 * az2 + 2 * az3 + az4);
      t += dt;

      localGround = sampleGroundM(x, z);

      if (y > maxY) {
        maxY = y;
        apexX = x;
      }

      if (rawPoints && (unrounded ? (rawPoints.length < 1200 && y > localGround) : (rawPoints.length < 400 && Math.round(t / dt) % 3 === 0 && y > localGround))) {
        if (unrounded) {
          rawPoints.push({
            x: x * M_TO_YD,
            y: y * M_TO_FT,
            z: z * M_TO_YD,
            t,
            xM: x,
            yM: y,
            zM: z,
          });
        } else {
          rawPoints.push({
            x: Math.round(x * M_TO_YD * 10) / 10,
            y: Math.round(y * M_TO_FT * 10) / 10,
            z: Math.round(z * M_TO_YD * 10) / 10,
            t: Math.round(t * 100) / 100,
          });
        }
      }
    }

    // Linear interpolation for exact terrain surface crossing
    const prevGap = prevY - prevGround;
    const curGap = y - localGround;
    const frac = (curGap < 0 && prevGap >= 0 && prevGap > curGap) ? prevGap / (prevGap - curGap) : 1;
    const landX = prevX + frac * (x - prevX);
    const landY = useCustomTerrain ? (prevY + frac * (y - prevY)) : 0;
    const landZ = prevZ + frac * (z - prevZ);
    const landT = prevT + frac * (t - prevT);
    const landVx = prevVx + frac * (vx - prevVx);
    const landVy = prevVy + frac * (vy - prevVy);
    const landVz = prevVz + frac * (vz - prevVz);

    const carryM = Math.hypot(landX, landZ);
    const carryYds = Math.round(carryM * M_TO_YD * 10) / 10;
    const offlineYds = Math.round(landZ * M_TO_YD * 10) / 10;
    const startOfflineYds = Math.round(carryYds * Math.sin(hla) * 10) / 10;
    const curveYds = Math.round((offlineYds - startOfflineYds) * 10) / 10;
    const apexRelM = Math.max(0, maxY - startElevM);
    const apexFt = Math.round(apexRelM * M_TO_FT * 10) / 10;
    const apexYds = Math.round(apexX * M_TO_YD * 10) / 10;

    const horizSpeed = Math.hypot(landVx, landVz);
    const descentAngleDeg = Math.round(Math.atan2(Math.abs(landVy), Math.max(0.1, horizSpeed)) * RAD_TO_DEG * 10) / 10;
    const landSpeed = Math.hypot(landVx, landVy, landVz);
    const spinDecayAtLand = Math.exp(-landT / aero.spinTau);
    const backSpinAtImpact = totalSpinRpm * Math.cos(axisRad) * spinDecayAtLand;
    const sideSpinAtImpact = totalSpinRpm * Math.sin(axisRad) * spinDecayAtLand;
    const exactDescentDeg = Math.atan2(Math.abs(landVy), Math.max(0.1, horizSpeed)) * RAD_TO_DEG;
    const exactRollYds = p.ground === 'classic'
      ? estimateRolloutYds(landSpeed, descentAngleDeg, backSpinAtImpact)
      : rollLawYds({ speedMph: landSpeed / MPH_TO_MPS, descentDeg: exactDescentDeg, backSpinRpm: backSpinAtImpact }, p.ground);
    const rollYds = Math.round(exactRollYds * 10) / 10;
    const totalYds = Math.round((carryYds + rollYds) * 10) / 10;

    if (rawPoints) {
      if (unrounded) {
        rawPoints.push({
          x: landX * M_TO_YD,
          y: landY * M_TO_FT,
          z: landZ * M_TO_YD,
          t: landT,
          xM: landX,
          yM: landY,
          zM: landZ,
        });
      } else {
        rawPoints.push({
          x: Math.round(landX * M_TO_YD * 10) / 10,
          y: useCustomTerrain ? Math.round(landY * M_TO_FT * 10) / 10 : 0,
          z: offlineYds,
          t: Math.round(landT * 100) / 100,
        });
      }
    }

    return {
      carryYds,
      totalYds,
      rollYds,
      apexFt,
      apexYds,
      descentAngleDeg,
      hangTimeSec: Math.round(landT * 100) / 100,
      offlineYds,
      startOfflineYds,
      curveYds,
      points: rawPoints || [],
      // Unrounded flight numbers (fit_flight.js fits on these; the rounded ones put flat steps in the error).
      exact: {
        carryYds: carryM * M_TO_YD,
        offlineYds: landZ * M_TO_YD,
        apexFt: apexRelM * M_TO_FT,
        descentAngleDeg: exactDescentDeg,
        rollYds: exactRollYds,
        totalYds: carryM * M_TO_YD + exactRollYds,
      },
      landingState: {
        xM: landX,
        yM: landY,
        zM: landZ,
        vxMps: landVx,
        vyMps: landVy,
        vzMps: landVz,
        speedMps: landSpeed,
        descentAngleDeg,
        backSpinRpm: backSpinAtImpact,
        sideSpinRpm: sideSpinAtImpact,
        hangTimeSec: landT,
      },
    };
  }

  /**
   * Simulate deterministic post-carry bounce and slope-aware rollout from landingState.
   *
   * The bounce/friction model draws the hops and reacts to slopes; how far the ball goes comes from the roll
   * law. On the fairway the post-landing horizontal speed is scaled so that the same simulation on flat ground
   * ends rollLawYds() further on. Rough is capped at 0.6x the fairway law. Green and bunker are unfitted.
   *
   * @param {object} landingState
   * @param {object} [opts]
   * @param {'fairway'|'rough'|'bunker'|'green'|'water'} [opts.surface='fairway']
   * @param {number} [opts.stimp=10]
   * @param {number} [opts.slopeX=0] Downrange fractional grade (+ uphill, - downhill)
   * @param {number} [opts.slopeZ=0] Lateral fractional grade (+ slopes up toward +z)
   * @param {string} [opts.ground='premier'] GROUND_PRESETS key
   */
  function simulateBounceAndRollout(landingState, opts = {}) {
    if (!landingState || typeof landingState !== 'object') {
      return { rollYds: 0, endOffsetX: 0, endOffsetZ: 0, bouncePoints: [] };
    }
    const surface = String(opts.surface || 'fairway').toLowerCase();
    if (surface === 'water') {
      return { rollYds: 0, endOffsetX: 0, endOffsetZ: 0, bouncePoints: [] };
    }

    const SURFACE_CFG = {
      bunker: { eN: 0.14, eT: 0.16, friction: 3.5, spinBrake: 0.00015, maxRollM: 1.4, bounces: 1 },
      rough: { eN: 0.28, eT: 0.42, friction: 0.95, spinBrake: 0.00022, maxRollM: 14.0, bounces: 2 },
      fairway: { eN: 0.44, eT: 0.68, friction: 0.24, spinBrake: 0.00022, maxRollM: 42.0, bounces: 3 },
      green: {
        eN: 0.48,
        eT: 0.56,
        friction: Math.max(0.05, 0.095 * (10 / Math.max(8, Math.min(13, toFiniteNum(opts.stimp) ?? 10)))),
        spinBrake: 0.00018,
        maxRollM: 38.0,
        bounces: 3,
      },
    };
    const cfg = SURFACE_CFG[surface] || SURFACE_CFG.fairway;

    const x0 = toFiniteNum(landingState.xM) ?? 0;
    const y0 = toFiniteNum(landingState.yM) ?? 0;
    const z0 = toFiniteNum(landingState.zM) ?? 0;
    const vx0 = toFiniteNum(landingState.vxMps) ?? 0;
    const vy0 = toFiniteNum(landingState.vyMps) ?? -12;
    const vz0 = toFiniteNum(landingState.vzMps) ?? 0;
    const horizSpeed = Math.hypot(vx0, vz0);
    if (horizSpeed < 0.25) {
      return { rollYds: 0, endOffsetX: 0, endOffsetZ: 0, bouncePoints: [] };
    }

    const dirX = vx0 / horizSpeed;
    const dirZ = vz0 / horizSpeed;
    const backSpin = Math.max(0, toFiniteNum(landingState.backSpinRpm) ?? 0);
    const descentDeg = Math.max(5, toFiniteNum(landingState.descentAngleDeg) ?? 40);
    const slopeX = Math.max(-0.25, Math.min(0.25, toFiniteNum(opts.slopeX) ?? 0));
    const slopeZ = Math.max(-0.25, Math.min(0.25, toFiniteNum(opts.slopeZ) ?? 0));

    const hasGreenSpinBack = surface === 'green' && backSpin > 6800 && descentDeg >= 46;
    const spinCheck = Math.max(0, backSpin - 2200) * cfg.spinBrake * Math.min(1.4, descentDeg / 45);
    const forwardMult = Math.max(0.06, 1 - spinCheck);
    const hop1Mult = hasGreenSpinBack ? 0.07 : forwardMult;
    const spinBackMult = hasGreenSpinBack
      ? -Math.min(0.55, ((backSpin - 6800) / 1400) * 0.20 * Math.min(1.3, descentDeg / 50))
      : 0;

    const pushPt = (px, py, pz, pt, hopM = 0) => ({
      x: Math.round(px * M_TO_YD * 100) / 100,
      y: Math.round(py * M_TO_FT * 100) / 100,
      z: Math.round(pz * M_TO_YD * 100) / 100,
      t: Math.round(pt * 100) / 100,
      hopFt: Math.round(Math.max(0, hopM) * M_TO_FT * 100) / 100,
    });

    // One bounce-and-roll run with the post-landing horizontal speed scaled by `speedScale`.
    function run(speedScale, slopeX, slopeZ, maxRollM) {
      let vH = horizSpeed * cfg.eT * hop1Mult * speedScale;
      let vVx = dirX * vH;
      let vVz = dirZ * vH;
      let vVert = hasGreenSpinBack ? Math.min(4.5, Math.abs(vy0) * cfg.eN) : (Math.abs(vy0) * cfg.eN);
      let curX = x0;
      let curZ = z0;
      let tCur = toFiniteNum(landingState.hangTimeSec) ?? 0;

      const bouncePoints = [];

      // Parabolic bounce hops (high-backspin wedges hop forward first, then bite backward)
      for (let h = 0; h < cfg.bounces; h += 1) {
        if (vVert < 0.45 && h > 0) break;
        const dtHop = Math.min(0.85, Math.max(0.08, (2 * vVert) / GRAVITY));
        const apexH = Math.min(4.0, (vVert * vVert) / (2 * GRAVITY));
        const dxHop = vVx * dtHop * 0.85;
        const dzHop = vVz * dtHop * 0.85;
        const midY = y0 + (curX + 0.5 * dxHop - x0) * slopeX + (curZ + 0.5 * dzHop - z0) * slopeZ + apexH;
        bouncePoints.push(pushPt(curX + 0.5 * dxHop, midY, curZ + 0.5 * dzHop, tCur + 0.5 * dtHop, apexH));
        curX += dxHop;
        curZ += dzHop;
        tCur += dtHop;
        const landGroundY = y0 + (curX - x0) * slopeX + (curZ - z0) * slopeZ;
        bouncePoints.push(pushPt(curX, landGroundY, curZ, tCur, 0));
        if (h === 0 && hasGreenSpinBack) {
          const backSpd = horizSpeed * cfg.eT * Math.abs(spinBackMult) * speedScale;
          vVx = -dirX * backSpd;
          vVz = -dirZ * backSpd;
        } else {
          vVx *= 0.72;
          vVz *= 0.72;
        }
        vVert *= cfg.eN;
      }

      // Ground rollout under friction + terrain slope
      const slopeMag = Math.hypot(slopeX, slopeZ);
      const dtRoll = 0.05;
      const decel = cfg.friction * GRAVITY;
      for (let step = 0; step < 300; step += 1) {
        const spd = Math.hypot(vVx, vVz);
        const rolledM = Math.hypot(curX - x0, curZ - z0);
        if (rolledM >= maxRollM) break;
        if (spd < 0.14 && slopeMag < cfg.friction) break;
        const axFric = spd >= 1e-4 ? (-(decel * vVx) / spd - GRAVITY * slopeX) : (-GRAVITY * slopeX);
        const azFric = spd >= 1e-4 ? (-(decel * vVz) / spd - GRAVITY * slopeZ) : (-GRAVITY * slopeZ);
        const nextVx = vVx + axFric * dtRoll;
        const nextVz = vVz + azFric * dtRoll;
        // Stop cleanly if friction reversed small rolling velocity on slope below friction threshold
        if (nextVx * vVx + nextVz * vVz <= 0 && slopeMag < cfg.friction) {
          break;
        }
        vVx = nextVx;
        vVz = nextVz;
        curX += vVx * dtRoll;
        curZ += vVz * dtRoll;
        tCur += dtRoll;
        if (step % 3 === 0 || Math.hypot(vVx, vVz) < 0.25) {
          const gY = y0 + (curX - x0) * slopeX + (curZ - z0) * slopeZ;
          bouncePoints.push(pushPt(curX, gY, curZ, tCur, 0));
        }
      }
      return { curX, curZ, bouncePoints };
    }

    // Flat-ground distance along the landing direction, and the speed scale that produces `targetYds` of it.
    const flatYds = (scale, maxRollM) => {
      const r = run(scale, 0, 0, maxRollM);
      return ((r.curX - x0) * dirX + (r.curZ - z0) * dirZ) * M_TO_YD;
    };
    const solveScale = (targetYds, maxRollM) => {
      let lo = 0;
      let hi = 1;
      while (hi < 64 && flatYds(hi, maxRollM) < targetYds) hi *= 2;
      for (let i = 0; i < 30; i += 1) {
        const mid = (lo + hi) / 2;
        if (flatYds(mid, maxRollM) < targetYds) lo = mid; else hi = mid;
      }
      return (lo + hi) / 2;
    };

    let speedScale = 1;
    let maxRollM = cfg.maxRollM;
    if (cfg === SURFACE_CFG.fairway || cfg === SURFACE_CFG.rough) {
      const lawYds = rollLawYds({
        speedMph: (toFiniteNum(landingState.speedMps) ?? Math.hypot(horizSpeed, vy0)) / MPH_TO_MPS,
        // unrounded, from the velocity: the same number simulateBallFlight feeds the law
        descentDeg: toFiniteNum(landingState.vyMps) !== null
          ? Math.atan2(Math.abs(vy0), Math.max(0.1, horizSpeed)) * RAD_TO_DEG
          : descentDeg,
        backSpinRpm: backSpin,
      }, opts.ground);
      if (cfg === SURFACE_CFG.fairway) {
        // the runaway limit (steep downhill) must never cut the law's own distance short
        maxRollM = Math.max(cfg.maxRollM, (1.5 * lawYds) / M_TO_YD);
        speedScale = solveScale(lawYds, maxRollM);
      } else if (flatYds(1, maxRollM) > 0.6 * lawYds) {
        speedScale = solveScale(0.6 * lawYds, maxRollM);
      }
    }

    const { curX, curZ, bouncePoints } = run(speedScale, slopeX, slopeZ, maxRollM);

    const endOffsetX = Math.round((curX - x0) * M_TO_YD * 10) / 10;
    const endOffsetZ = Math.round((curZ - z0) * M_TO_YD * 10) / 10;
    const rollYds = Math.round(Math.hypot(curX - x0, curZ - z0) * M_TO_YD * 10) / 10;
    return {
      rollYds,
      endOffsetX,
      endOffsetZ,
      bouncePoints,
    };
  }

  /**
   * Counterfactual "Distance Left on the Table" physics analysis.
   * Simulates what would have happened with:
   *   1. Center-face strike (optimal smash for the club at the EXACT same club speed)
   *   2. Optimal launch + spin window (at the actual ball speed, straight spin axis)
   *   3. Both combined ("Max Carry at your current club speed")
   *   4. Speed ceiling (+5 mph club speed with optimal strike)
   *
   * Every figure is anchored to the actual shot: the launch monitor's carry plus the physics DIFFERENCE of the
   * counterfactual, never a raw generic-model carry. So Actual <= Center Strike <= Max @ Speed < +5 mph Ceiling.
   * The ceiling scales Max @ Speed by model(v+5)/model(v), the same flight model at both club speeds. (It used
   * to fly a generic ideal-window shot at (v+5) x ideal smash, which reads BELOW actual carry whenever the real
   * shot beat the generic window, e.g. a flush 8I at 1.42 smash: "160 actual, 156 ceiling".)
   * With no club read, club speed for the ceiling is estimated from ball speed at the club's ideal smash and
   * flagged clubSpeedEstimated (shown as "est."); Center Strike stays null because strike loss is unmeasurable.
   */
  function computeDistancePotential(shotMetrics, clubSpec, actualFlight) {
    const { ballSpeed, clubSpeed, vla, totalSpin, spinAxis, smash } = shotMetrics;
    const altitudeFt = toFiniteNum(shotMetrics.altitudeFt) ?? 0;
    const { ground } = shotMetrics;
    const displayCarry = actualFlight.carryYds;
    // Compare all physics counterfactuals apples-to-apples against the physics carry of the actual shot
    const physicsCarry = actualFlight.physicsCarryYds ?? actualFlight.carryYds;
    const idealSmash = clubSpec.smash.ideal;

    // 1. Optimal window at current ball speed
    const optWindowFlight = simulateBallFlight({
      ballSpeedMph: ballSpeed,
      vlaDeg: clubSpec.vla.ideal,
      hlaDeg: 0,
      totalSpinRpm: clubSpec.spin.ideal,
      spinAxisDeg: 0,
      altitudeFt,
      ground,
      includePoints: false,
    });

    // 2. Center-face strike potential (if clubSpeed is known)
    let centerStrikeFlight = null;
    let maxAtSpeedFlight = null;
    let centerBallSpeed = null;
    let strikeLossYds = 0;

    if (clubSpeed && clubSpeed > 30) {
      centerBallSpeed = Math.max(ballSpeed, clubSpeed * idealSmash);
      const smashDeficit = Math.max(0, idealSmash - (smash ?? idealSmash));
      const gearAtten = Math.min(0.65, smashDeficit * 6.0);
      const cleanSpinAxis = spinAxis * (1 - gearAtten);

      centerStrikeFlight = simulateBallFlight({
        ballSpeedMph: centerBallSpeed,
        vlaDeg: vla,
        hlaDeg: 0,
        totalSpinRpm: totalSpin,
        spinAxisDeg: cleanSpinAxis,
        altitudeFt,
        ground,
        includePoints: true,
      });
      maxAtSpeedFlight = simulateBallFlight({
        ballSpeedMph: centerBallSpeed,
        vlaDeg: clubSpec.vla.ideal,
        hlaDeg: 0,
        totalSpinRpm: clubSpec.spin.ideal,
        spinAxisDeg: 0,
        altitudeFt,
        ground,
        includePoints: true,
      });
      strikeLossYds = Math.max(0, Math.round((centerStrikeFlight.carryYds - physicsCarry) * 10) / 10);
    }

    // Straight-line vs curved loss at same ball speed & launch/spin (apples-to-apples vs physicsCarry)
    const straightSameWindow = simulateBallFlight({
      ballSpeedMph: ballSpeed,
      vlaDeg: vla,
      hlaDeg: 0,
      totalSpinRpm: totalSpin,
      spinAxisDeg: 0,
      altitudeFt,
      ground,
      includePoints: false,
    });

    const curveLossYds = Math.max(0, Math.round((straightSameWindow.carryYds - physicsCarry) * 10) / 10);
    const launchSpinLossYds = Math.max(0, Math.round((optWindowFlight.carryYds - straightSameWindow.carryYds) * 10) / 10);

    const physicsMaxCarry = maxAtSpeedFlight
      ? Math.max(physicsCarry, centerStrikeFlight ? centerStrikeFlight.carryYds : 0, maxAtSpeedFlight.carryYds)
      : Math.max(physicsCarry, optWindowFlight.carryYds);
    const totalLeftOnTableYds = Math.max(0, Math.round((physicsMaxCarry - physicsCarry) * 10) / 10);
    const maxCarryAtSpeed = Math.round((displayCarry + totalLeftOnTableYds) * 10) / 10;

    const carryShift = displayCarry - physicsCarry;
    const maxTotalAtSpeed = maxAtSpeedFlight
      ? Math.round(Math.max(actualFlight.totalYds, maxAtSpeedFlight.totalYds + carryShift) * 10) / 10
      : Math.round(Math.max(actualFlight.totalYds, optWindowFlight.totalYds + carryShift) * 10) / 10;

    // 4. +5 mph ceiling, anchored: Max @ Speed x model(v+5)/model(v). model(v) is the exact flight behind Max @ Speed
    // (ideal window at this strike's ball speed); model(v+5) is the same window with ball speed scaled by (v+5)/v,
    // i.e. the same smash. With no club read, v is estimated as ball speed / ideal smash and flagged.
    // clubRead === true with no usable club speed is a real slow chip (< 20 mph): no ceiling, nothing to estimate.
    const clubSpeedEstimated = !(clubSpeed > 0) && shotMetrics.clubRead !== true && ballSpeed >= 30 && clubSpec.code !== 'PT' && shotMetrics.isPutt !== true;
    // (ballSpeed < 30 mph is a putt/short chip: +5 mph on an estimated ~20 mph swing would multiply the carry several-fold)
    const ceilingClubSpeed = maxAtSpeedFlight ? clubSpeed : (clubSpeedEstimated ? ballSpeed / idealSmash : null);
    let speedUpsideCarryYds = null;
    if (ceilingClubSpeed) {
      const baseFlight = maxAtSpeedFlight || optWindowFlight;
      const baseBallSpeed = maxAtSpeedFlight ? centerBallSpeed : ballSpeed;
      const plusFlight = simulateBallFlight({
        ballSpeedMph: baseBallSpeed * ((ceilingClubSpeed + 5) / ceilingClubSpeed),
        vlaDeg: clubSpec.vla.ideal,
        hlaDeg: 0,
        totalSpinRpm: clubSpec.spin.ideal,
        spinAxisDeg: 0,
        altitudeFt,
        ground,
        includePoints: false,
      });
      const ratio = baseFlight.carryYds > 0 ? plusFlight.carryYds / baseFlight.carryYds : 1;
      speedUpsideCarryYds = Math.round(Math.max(maxCarryAtSpeed * ratio, maxCarryAtSpeed) * 10) / 10;
    }

    // Build plain-English rationale
    const reasons = [];
    if (strikeLossYds >= 2.5 && clubSpeed) {
      reasons.push(
        `Off-center strike (${smash ? smash.toFixed(2) : '?'} vs ${idealSmash.toFixed(2)} ideal smash at ${clubSpeed.toFixed(1)} mph) cost ~${Math.round(strikeLossYds)} yds`
      );
    }
    if (launchSpinLossYds >= 2.5) {
      const spinDiff = totalSpin - clubSpec.spin.ideal;
      const vlaDiff = vla - clubSpec.vla.ideal;
      const parts = [];
      if (Math.abs(spinDiff) > 500) parts.push(spinDiff > 0 ? `+${Math.round(spinDiff)} rpm excess spin` : `${Math.round(spinDiff)} rpm too little spin`);
      if (Math.abs(vlaDiff) > 2.0) parts.push(vlaDiff > 0 ? `+${vlaDiff.toFixed(1)}° high launch` : `${vlaDiff.toFixed(1)}° low launch`);
      reasons.push(
        `Launch/spin window (${parts.length ? parts.join(', ') : `${vla.toFixed(1)}° / ${Math.round(totalSpin)} rpm`}) cost ~${Math.round(launchSpinLossYds)} yds`
      );
    }
    if (curveLossYds >= 2.0) {
      reasons.push(`Heavy curve (${Math.abs(actualFlight.curveYds).toFixed(0)} yds sideways) cost ~${Math.round(curveLossYds)} yds downrange`);
    }
    if (!reasons.length) {
      reasons.push(
        clubSpeed
          ? `Maximized efficiency! You captured ${Math.min(100, Math.round((displayCarry / Math.max(1, maxCarryAtSpeed)) * 100))}% of your max carry at ${clubSpeed.toFixed(1)} mph club speed.`
          : `Efficient launch and spin window for ${clubSpec.label}.`
      );
    }

    return {
      actualCarryYds: displayCarry,
      // actual carry + the strike-loss difference (floored at 0), so Center Strike never reads below actual
      centerStrikeCarryYds: centerStrikeFlight ? Math.round((displayCarry + strikeLossYds) * 10) / 10 : null,
      optimalWindowCarryYds: Math.round((optWindowFlight.carryYds + carryShift) * 10) / 10,
      maxCarryAtSpeedYds: maxCarryAtSpeed,
      maxTotalAtSpeedYds: maxTotalAtSpeed,
      speedUpsideCarryYds,
      speedUpsideMph: ceilingClubSpeed ? Math.round((ceilingClubSpeed + 5) * 10) / 10 : null,
      clubSpeedEstimated: Boolean(ceilingClubSpeed) && clubSpeedEstimated,
      strikeLossYds,
      launchSpinLossYds,
      curveLossYds,
      totalLeftOnTableYds,
      efficiencyPct: Math.min(100, Math.round((displayCarry / Math.max(1, maxCarryAtSpeed)) * 100)),
      ghostPoints: maxAtSpeedFlight ? maxAtSpeedFlight.points : [],
      reasons,
    };
  }

  const SPEED_CEILING_TOOLTIP = '+5 mph Ceiling = estimated carry of this same strike with 5 mph more club speed. '
    + 'It scales your Max @ Speed carry (this shot with the strike and launch losses above removed) by the extra speed, '
    + 'so it is never below Max @ Speed. "est." means the club sticker was not read and club speed was estimated '
    + 'from ball speed.';

  /** "+5 mph Ceiling" tile text, e.g. "170 yds (@86.9)" or "170 yds (@91.6 est.)" when club speed is estimated. */
  function formatSpeedCeiling(pot) {
    if (!pot || !pot.speedUpsideCarryYds) return '—';
    return `${Math.round(pot.speedUpsideCarryYds)} yds (@${pot.speedUpsideMph}${pot.clubSpeedEstimated ? ' est.' : ''})`;
  }

  const api = {
    simulateBallFlight,
    computeDistancePotential,
    formatSpeedCeiling,
    SPEED_CEILING_TOOLTIP,
    aeroCoeffs,
    DEFAULT_AERO,
    AERO_CALIBRATION,
    resolveAero,
    densityAltitudeFt,
    toThreeVec,
    toUnrealCm,
    simulateBounceAndRollout,
    GROUND_PRESETS,
    DEFAULT_GROUND,
    resolveGround,
    rollLawYds,
    shownDistances,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof root !== 'undefined' && root) root.ShotLabPhysics = api;
})(typeof window !== 'undefined' ? window : globalThis);
