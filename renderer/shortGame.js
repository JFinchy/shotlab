/**
 * ShotLab — Short Game (<=100y), Live Wedge Clock Matrix & Putting Start-Line / Speed Lab.
 * Single UMD source of truth exposed as `window.ShotLabShortGame` in Electron renderer
 * and required by `shotlab/engine/shortGame.js` in Node.js.
 *
 * Designed specifically for an indoor Fiberbuilt / Launch Pro / GSPro studio:
 *   - Putting Lab: Start-Line HLA (±0.5°/±1.0°, LH-aware) + Ball-Speed-to-Stimp Distance
 *     Calibration (intended for flat stance mat or roll-out strip off Fiberbuilt grain).
 *   - Chip & Pitch Lab: Trajectory Window + Fiberbuilt "Mat-Fat Detector" (spots high-launch /
 *     low-spin bounce traps disguised by thick bristles without false-positives on short LW pitches).
 *   - Live Wedge Matrix Calibrator: Captures 3–10 live shots per (Wedge x Swing Clock),
 *     trims 1 carry outlier when N>=5, computes robust median Carry/Roll (including spin-back)/VLA/Spin/±yd spread.
 *   - 20–100y Scoring Combine: Recommends closest calibrated Matrix swing and grades proximity + SG.
 */
(function (root) {
  'use strict';

  const PUTT_LADDER_FT = [6, 10, 15, 22, 30];
  const DEFAULT_SCORING_TARGETS = [28, 64, 45, 82, 35, 73, 52, 94, 40, 67];

  function toNum(v) {
    if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }

  function medianOf(arr) {
    const clean = arr.filter((x) => typeof x === 'number' && Number.isFinite(x)).sort((a, b) => a - b);
    if (!clean.length) return null;
    const mid = Math.floor(clean.length / 2);
    return clean.length % 2 === 1 ? clean[mid] : (clean[mid - 1] + clean[mid]) / 2;
  }

  function extractFields(shotOrRaw = {}) {
    const s = shotOrRaw && typeof shotOrRaw === 'object' ? shotOrRaw : {};
    const m = s.metrics || {};
    const f = s.flight || {};
    const b = s.ball || {};
    const ocb = s.BallData || {};
    const cd = s.club_data || {};

    const ballSpeed = toNum(m.ballSpeed ?? b.speed ?? ocb.Speed ?? s.ballSpeed ?? s.ball_speed);
    const vla = toNum(m.vla ?? b.vla ?? ocb.VLA ?? s.vla);
    const hla = toNum(m.hla ?? b.hla ?? ocb.HLA ?? s.hla);
    const backSpin = toNum(m.backSpin ?? b.back_spin ?? ocb.BackSpin ?? m.totalSpin ?? b.spin ?? ocb.TotalSpin);
    const carryRaw = toNum(m.effectiveCarry ?? f.carryYds ?? b.carry ?? ocb.CarryDistance ?? s.carryYds ?? s.carry);
    const totalRaw = toNum(m.totalYds ?? f.totalYds ?? b.total ?? ocb.TotalDistance ?? s.totalYds ?? s.total);
    const hasCarry = carryRaw !== null || totalRaw !== null;
    const carryYds = carryRaw !== null
      ? Math.round(carryRaw * 10) / 10
      : (totalRaw !== null ? Math.round(Math.max(0, totalRaw) * 0.85 * 10) / 10 : 0);
    const totalYds = totalRaw !== null
      ? Math.round(Math.max(0, totalRaw) * 10) / 10
      : (carryYds > 0 ? Math.round((carryYds + 3) * 10) / 10 : 0);
    const rollYds = (hasCarry && carryYds > 0) ? Math.round((totalYds - carryYds) * 10) / 10 : 0;
    const offlineRaw = toNum(f.offlineYds ?? s.offlineYds);
    const offlineYds = offlineRaw !== null
      ? Math.round(offlineRaw * 10) / 10
      : (hla !== null ? Math.round(carryYds * Math.sin((hla * Math.PI) / 180) * 10) / 10 : 0);
    const smash = toNum(m.smash);
    const aoa = toNum(m.aoa ?? cd.aoa);

    return {
      club: s.activeClub || s.club || 'SW',
      ballSpeed,
      vla,
      hla,
      backSpin,
      carryYds,
      totalYds,
      rollYds,
      offlineYds,
      smash,
      aoa,
      hasCarry,
    };
  }

  /**
   * Convert initial Launch Pro putt ball speed (mph) to roll distance (feet) at a Stimp rating.
   * Empirically derived from Pelz / Quintic flat-green deceleration (~0.29 * mph^2 * (stimp / 10)).
   */
  function ballSpeedMphToPuttFt(mph, stimp = 10) {
    const spd = toNum(mph);
    if (spd === null || spd <= 0) return 0;
    const st = Math.max(7, Math.min(14, toNum(stimp) ?? 10));
    return Math.round(0.29 * spd * spd * (st / 10) * 10) / 10;
  }

  /**
   * Target initial putt ball speed (mph) for a given distance in feet & Stimp speed.
   */
  function targetPuttSpeedMph(targetFt, stimp = 10) {
    const ft = Math.max(1, toNum(targetFt) ?? 10);
    const st = Math.max(7, Math.min(14, toNum(stimp) ?? 10));
    return Math.round(Math.sqrt(ft / (0.29 * (st / 10))) * 10) / 10;
  }

  /**
   * Analyze a Launch Pro putt strictly on Start Line (HLA) + Initial Ball Speed -> Stimp feet.
   * Preserves nullable HLA, guards non-positive speed, and mirrors open/closed cues for LH golfers.
   */
  function analyzePuttShot(shotOrRaw, { stimp = 10, targetFt = 12, gateDeg = 1.0, handedness = 'RH' } = {}) {
    const f = extractFields(shotOrRaw);
    const st = Math.max(7, Math.min(14, toNum(stimp) ?? 10));
    const tgtFt = Math.max(2, Math.min(60, toNum(targetFt) ?? 12));
    const gate = Math.max(0.3, Math.min(3.0, toNum(gateDeg) ?? 1.0));
    const isLH = String(handedness || 'RH').toUpperCase() === 'LH';

    const validSpeed = f.ballSpeed !== null && f.ballSpeed > 0;
    const mph = validSpeed ? f.ballSpeed : 0;
    const hasHla = f.hla !== null;
    const hla = hasHla ? Math.round(f.hla * 10) / 10 : null;
    const estDistFt = validSpeed ? ballSpeedMphToPuttFt(mph, st) : 0;
    const targetMph = targetPuttSpeedMph(tgtFt, st);
    const distErrFt = validSpeed ? Math.round((estDistFt - tgtFt) * 10) / 10 : null;
    const missAtTargetIn = (validSpeed && hasHla)
      ? Math.round(Math.tan((Math.min(45, Math.abs(hla)) * Math.PI) / 180) * tgtFt * 12 * 10) / 10
      : null;
    const wouldMakeLine = (validSpeed && hasHla) ? missAtTargetIn <= 2.125 : null;
    const linePass = (validSpeed && hasHla) ? Math.abs(hla) <= gate : null;
    const speedPass = validSpeed && Math.abs(distErrFt) <= Math.max(1.2, tgtFt * 0.14);

    const dirLabel = hasHla
      ? (hla > 0
          ? (isLH ? 'RIGHT (closed face)' : 'RIGHT (open face)')
          : (isLH ? 'LEFT (open face)' : 'LEFT (closed face)'))
      : '';

    let grade = 'red';
    let cue = 'No valid putt ball speed read — roll across Launch Pro optical zone.';
    if (validSpeed && !hasHla) {
      grade = speedPass ? 'yellow' : 'red';
      cue = speedPass
        ? 'Speed on window — no start-line (HLA) read.'
        : (distErrFt > 0
            ? `${Math.abs(distErrFt).toFixed(1)} ft fast (${mph.toFixed(1)} vs ${targetMph.toFixed(1)} mph) — shorten stroke.`
            : `${Math.abs(distErrFt).toFixed(1)} ft short (${mph.toFixed(1)} vs ${targetMph.toFixed(1)} mph) — hold pendulum tempo.`);
    } else if (validSpeed && linePass && speedPass) {
      grade = 'green';
      cue = 'Pure start line & die-in speed!';
    } else if (validSpeed && (linePass || speedPass)) {
      grade = 'yellow';
      if (!linePass) {
        cue = `Started ${Math.abs(hla).toFixed(1)}° ${dirLabel} — roll over tee gate 12" ahead.`;
      } else {
        cue = distErrFt > 0
          ? `${Math.abs(distErrFt).toFixed(1)} ft fast (${mph.toFixed(1)} vs ${targetMph.toFixed(1)} mph) — shorten stroke.`
          : `${Math.abs(distErrFt).toFixed(1)} ft short (${mph.toFixed(1)} vs ${targetMph.toFixed(1)} mph) — hold pendulum tempo.`;
      }
    } else if (validSpeed) {
      grade = 'red';
      cue = `Started ${Math.abs(hla).toFixed(1)}° ${dirLabel} & ${Math.abs(distErrFt).toFixed(1)} ft ${distErrFt > 0 ? 'fast' : 'short'} — square face through tee gate.`;
    }

    return {
      ballSpeedMph: Math.round(mph * 10) / 10,
      hla,
      stimp: st,
      targetFt: tgtFt,
      gateDeg: gate,
      handedness: isLH ? 'LH' : 'RH',
      targetMph,
      estDistFt,
      distErrFt,
      missAtTargetIn,
      wouldMakeLine,
      linePass,
      speedPass,
      grade,
      cue,
    };
  }

  /**
   * Analyze a 5–100y chip, pitch, or partial wedge shot, including Fiberbuilt Mat-Fat detection.
   */
  function analyzeShortGameShot(shotOrRaw, { matType = 'fiberbuilt', targetYds = null } = {}) {
    const f = extractFields(shotOrRaw);
    const { carryYds, totalYds, rollYds, vla, hla, backSpin, offlineYds, smash, aoa } = f;
    // On a chip or pitch one launch-monitor read is a hint, not a failure; only line and target distance can fail.
    const short = Boolean(shotOrRaw && shotOrRaw.isShort);
    const fail = short ? 'yellow' : 'red';

    let win = 'stock_pitch';
    let windowLabel = 'Stock Mid Pitch (27–34°)';
    if (vla !== null && vla < 18 && carryYds >= 10) {
      win = 'thin_skull';
      windowLabel = 'Low Skulled / Thin Groove (<18°)';
    } else if (vla !== null && vla < 27) {
      win = 'low_spinner';
      windowLabel = 'Low Nipper / Hop-Check (<27°)';
    } else if (vla !== null && vla > 34) {
      win = 'high_soft';
      windowLabel = 'High Soft Lob (>34°)';
    }

    // Fiberbuilt bristle mat trap: hitting behind the ball skips cleanly off thick bristles,
    // ballooning launch upward while robbing face friction/spin. Gate on fiberbuilt matType
    // and scale floors so crisp 15–25y LW pitches aren't falsely flagged.
    const isFiberbuilt = String(matType || 'fiberbuilt') === 'fiberbuilt';
    const isHighLoftWedge = /^(LW|SW|58|60|56)$/i.test(String(f.club || '').trim());
    const spinTooLowForCarry = backSpin !== null && carryYds >= 25 && backSpin < Math.min(4300, Math.max(2800, carryYds * 115));
    const smashTooLow = smash !== null && carryYds >= 20 && smash < (isHighLoftWedge ? 0.62 : 0.70) && vla !== null && vla >= 33;
    const matFatLikely = Boolean(isFiberbuilt && ((vla !== null && vla >= 35 && spinTooLowForCarry) || smashTooLow));

    const crispNipper = Boolean(
      !matFatLikely &&
      carryYds >= 10 &&
      vla !== null &&
      vla >= 22 &&
      vla <= 33 &&
      backSpin !== null &&
      backSpin >= 4800
    );

    const absHla = hla !== null ? Math.abs(hla) : null;
    const hlaGrade = absHla === null ? 'neutral' : absHla <= 1.5 ? 'green' : absHla <= 3.0 ? 'yellow' : fail;
    const carryErrYds = (targetYds !== null && Number.isFinite(Number(targetYds)))
      ? Math.round((carryYds - Number(targetYds)) * 10) / 10
      : null;

    let grade = 'green';
    let verdict = crispNipper ? 'Crisp One-Hop Contact' : 'Clean Trajectory Window';
    let cue = 'Hold soft chest pivot & keep bounce gliding.';

    if (matFatLikely) {
      grade = fail;
      verdict = `Mat-Fat Bounce Warning (${matType})`;
      cue = 'High VLA + low spin: place folded towel 2–3" behind ball so trailing turf grabs before cheating contact.';
    } else if (win === 'thin_skull') {
      grade = fail;
      verdict = 'Low Thin / Groove Strike';
      cue = 'Feel soft arms & let the trailing bounce thump the mat under the ball.';
    } else if (absHla !== null && absHla > 3.0) {
      grade = 'yellow';
      verdict = 'Start Line Off Corridor';
      cue = `Start line ${absHla.toFixed(1)}° ${hla > 0 ? 'R' : 'L'} — aim chest & clubface together.`;
    } else if (carryErrYds !== null && Math.abs(carryErrYds) > Math.max(4, Number(targetYds) * 0.10)) {
      grade = 'yellow';
      verdict = carryErrYds > 0 ? `Flew ${carryErrYds}y Long` : `Came Up ${Math.abs(carryErrYds)}y Short`;
      cue = 'Commit to swing-clock length without decelerating through impact.';
    }

    return {
      club: f.club,
      carryYds,
      totalYds,
      rollYds,
      vla: vla !== null ? Math.round(vla * 10) / 10 : null,
      hla: hla !== null ? Math.round(hla * 10) / 10 : null,
      backSpin: backSpin !== null ? Math.round(backSpin) : null,
      offlineYds,
      aoa: aoa !== null ? Math.round(aoa * 10) / 10 : null,
      window: win,
      windowLabel,
      matFatLikely,
      crispNipper,
      hlaGrade,
      carryErrYds,
      grade,
      verdict,
      cue,
    };
  }

  /**
   * Compute robust medians for a Wedge Matrix cell from N captured Launch Pro swings.
   * When >=5 shots are recorded, trims the single furthest carry outlier automatically.
   */
  function summarizeCalibrationShots(shots = []) {
    const parsed = (Array.isArray(shots) ? shots : []).map(extractFields).filter((f) => f.carryYds > 0);
    if (!parsed.length) return null;

    let active = parsed;
    if (parsed.length >= 5) {
      const rawMed = medianOf(parsed.map((x) => x.carryYds));
      let maxIdx = 0;
      let maxDev = -1;
      parsed.forEach((x, idx) => {
        const dev = Math.abs(x.carryYds - rawMed);
        if (dev > maxDev) { maxDev = dev; maxIdx = idx; }
      });
      active = parsed.filter((_, idx) => idx !== maxIdx);
    }

    const carries = active.map((x) => x.carryYds);
    const rolls = active.map((x) => x.rollYds);
    const vlas = active.map((x) => x.vla).filter((v) => v !== null);
    const spins = active.map((x) => x.backSpin).filter((v) => v !== null);
    return {
      n: parsed.length,
      usedN: active.length,
      carry: Math.round(medianOf(carries)),
      roll: Math.round(medianOf(rolls)),
      vla: vlas.length ? Math.round(medianOf(vlas) * 10) / 10 : null,
      spin: spins.length ? Math.round(medianOf(spins)) : null,
      spreadYds: Math.round(((Math.max(...carries) - Math.min(...carries)) / 2) * 10) / 10,
    };
  }

  /**
   * Recommend the best matching (Wedge x Swing Clock) from the calibrated Matrix for a positive target yardage.
   */
  function recommendWedgeFromMatrix(matrix = [], targetYds) {
    const tgt = toNum(targetYds);
    if (tgt === null || tgt <= 0 || !Array.isArray(matrix) || !matrix.length) return null;

    const entries = [];
    for (const row of matrix) {
      if (!row || !Array.isArray(row.cells)) continue;
      for (const cell of row.cells) {
        const carry = toNum(cell?.carry);
        if (carry === null || carry <= 0) continue;
        const cellN = toNum(cell?.n) ?? 0;
        entries.push({
          club: row.club,
          label: row.label || row.club,
          arm: cell.arm,
          pct: cell.pct,
          carry,
          roll: toNum(cell.roll) ?? 0,
          vla: toNum(cell.vla),
          spin: toNum(cell.spin),
          n: cellN,
          calibrated: cellN > 0 || Boolean(cell?.calibratedAt),
          deltaYds: Math.round(tgt - carry),
          absDiff: Math.abs(tgt - carry),
        });
      }
    }
    if (!entries.length) return null;
    entries.sort((a, b) => a.absDiff - b.absDiff || b.carry - a.carry);
    const decorate = (e) => {
      let hint = 'Stock clock swing';
      if (e.deltaYds <= -3) hint = `Take ${Math.abs(e.deltaYds)}y off (choke down 1/2" & smooth)`;
      else if (e.deltaYds >= 3) hint = `Add +${e.deltaYds}y (slightly firmer pivot)`;
      return { ...e, hint };
    };
    return {
      primary: decorate(entries[0]),
      alternate: entries[1] ? decorate(entries[1]) : null,
    };
  }

  /**
   * Grade a 10–100y scoring-zone shot against PGA Tour proximity benchmarks.
   * Returns null if the shot lacks carry/total flight data so missing reads don't score as 0y misses.
   */
  function scoreScoringZoneShot(shotOrRaw, targetYds, { matType = 'fiberbuilt' } = {}) {
    const f = extractFields(shotOrRaw);
    if (!f.hasCarry || f.carryYds <= 0) return null;

    const tgt = Math.max(5, Math.min(130, toNum(targetYds) ?? 50));
    const carry = f.carryYds;
    const offline = f.offlineYds;
    const carryErrYds = Math.round((carry - tgt) * 10) / 10;
    const proxYds = Math.round(Math.hypot(carryErrYds, offline) * 10) / 10;
    const proxFt = Math.round(proxYds * 3 * 10) / 10;
    const tourProxFt = Math.round((7.5 + tgt * 0.165) * 10) / 10;
    const sgEst = Math.round(Math.max(-1.2, Math.min(0.65, (tourProxFt - proxFt) * 0.018)) * 100) / 100;
    const grade = proxFt <= tourProxFt * 1.15 ? 'green' : proxFt <= tourProxFt * 1.85 ? 'yellow' : 'red';
    const shortAnalysis = analyzeShortGameShot(shotOrRaw, { matType, targetYds: tgt });

    return {
      targetYds: tgt,
      carryYds: carry,
      offlineYds: offline,
      carryErrYds,
      proxYds,
      proxFt,
      tourProxFt,
      sgEst,
      grade,
      matFatLikely: shortAnalysis.matFatLikely,
      vla: shortAnalysis.vla,
      backSpin: shortAnalysis.backSpin,
      verdict: `${proxFt} ft from pin (Tour avg ${tourProxFt} ft)`,
    };
  }

  function generateRandomCombineTargets(count = 10) {
    const out = [];
    let prev = -100;
    const buckets = [24, 34, 44, 54, 64, 74, 84, 94];
    for (let i = 0; i < count; i += 1) {
      const base = buckets[(i * 3 + Math.floor(Math.random() * buckets.length)) % buckets.length];
      let val = Math.max(20, Math.min(100, base + Math.floor(Math.random() * 9) - 4));
      if (Math.abs(val - prev) < 8) val = Math.max(20, Math.min(100, val + (val > 60 ? -12 : 12)));
      prev = val;
      out.push(val);
    }
    return out;
  }

  function renderPuttGateSvg(puttRes = null, targetFt = 12, gateDeg = 1.0) {
    const tgt = Math.max(2, Math.min(60, Number(targetFt) || 12));
    const gate = Math.max(0.3, Math.min(3.0, Number(gateDeg) || 1.0));
    const w = 540;
    const h = 156;
    const startX = 48;
    const cy = Math.round(h / 2);
    const holeX = Math.round(startX + (tgt / Math.max(tgt * 1.22, 18)) * 410);
    const gateRad = (gate * Math.PI) / 180;
    const coneHalfPx = Math.max(6, Math.min(48, Math.round(Math.tan(gateRad) * (holeX - startX) * 4.5)));

    const hasShot = Boolean(puttRes && puttRes.ballSpeedMph > 0);
    const hasHla = Boolean(hasShot && puttRes.hla !== null && puttRes.hla !== undefined && Number.isFinite(Number(puttRes.hla)));
    const hla = hasHla ? Math.max(-45, Math.min(45, Number(puttRes.hla))) : 0;
    const dist = hasShot ? Math.max(1, Math.min(tgt * 1.35, Number(puttRes.estDistFt) || 0)) : tgt;
    const endX = hasShot ? Math.max(startX + 16, Math.min(w - 22, Math.round(startX + (dist / Math.max(tgt * 1.22, 18)) * 410))) : holeX;
    const endY = Math.max(20, Math.min(h - 24, Math.round(cy + Math.tan((hla * Math.PI) / 180) * (endX - startX) * 4.5)));
    const labelX = Math.max(76, Math.min(w - 76, endX));
    const labelY = endY > h - 32 ? endY - 12 : endY + 18;
    const dotCol = !hasShot ? '#38bdf8' : puttRes.grade === 'green' ? '#10b981' : puttRes.grade === 'yellow' ? '#f59e0b' : '#ef233c';

    return `
      <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;border-radius:10px;" role="img" aria-label="Putting Start-Line Gate">
        <rect width="${w}" height="${h}" rx="10" fill="#07120e" stroke="#1e293b"/>
        <polygon points="${startX},${cy} ${holeX},${cy - coneHalfPx} ${holeX},${cy + coneHalfPx}" fill="rgba(16,185,129,0.14)" stroke="rgba(16,185,129,0.45)" stroke-dasharray="4 4"/>
        <line x1="${startX}" y1="${cy}" x2="${w - 20}" y2="${cy}" stroke="#334155" stroke-dasharray="5 5"/>
        <circle cx="${holeX}" cy="${cy}" r="9" fill="#020617" stroke="#e2e8f0" stroke-width="2"/>
        <text x="${holeX}" y="${cy - 15}" fill="#94a3b8" font-size="10" font-weight="700" text-anchor="middle">${tgt} ft Cup</text>
        <circle cx="${startX + 36}" cy="${cy - 8}" r="3" fill="#f59e0b"/><circle cx="${startX + 36}" cy="${cy + 8}" r="3" fill="#f59e0b"/>
        ${hasShot ? `
          <line x1="${startX}" y1="${cy}" x2="${endX}" y2="${endY}" stroke="${dotCol}" stroke-width="3.5" stroke-linecap="round"/>
          <circle cx="${endX}" cy="${endY}" r="6" fill="#ffffff" stroke="${dotCol}" stroke-width="2.5"/>
          <text x="${labelX}" y="${labelY}" fill="#f8fafc" font-size="10" font-weight="800" text-anchor="middle">${puttRes.estDistFt} ft · ${hasHla ? `${hla > 0 ? '+' : ''}${hla.toFixed(1)}°` : 'No HLA'}</text>
        ` : `<circle cx="${startX}" cy="${cy}" r="5.5" fill="#ffffff"/>`}
      </svg>`;
  }

  function renderChipWindowSvg(chipRes = null) {
    const w = 540;
    const h = 156;
    const ox = 44;
    const oy = 128;
    const hasVla = Boolean(chipRes && chipRes.vla !== null && chipRes.vla !== undefined && Number.isFinite(Number(chipRes.vla)));
    const vla = hasVla ? Math.max(6, Math.min(55, Number(chipRes.vla))) : 30;
    const rad = (vla * Math.PI) / 180;
    const maxLenY = (oy - 22) / Math.max(0.18, Math.sin(rad));
    const rayLen = Math.min(185, maxLenY);
    const rx = Math.round(ox + Math.cos(rad) * rayLen);
    const ry = Math.max(22, Math.round(oy - Math.sin(rad) * rayLen));
    const lblX = Math.min(w - 78, rx + 8);
    const lblY = Math.max(18, ry + 4);
    const endX27 = Math.round(ox + Math.cos((27 * Math.PI) / 180) * 180);
    const endY27 = Math.round(oy - Math.sin((27 * Math.PI) / 180) * 180);
    const endX34 = Math.round(ox + Math.cos((34 * Math.PI) / 180) * 180);
    const endY34 = Math.round(oy - Math.sin((34 * Math.PI) / 180) * 180);
    const col = !chipRes ? '#38bdf8' : chipRes.grade === 'green' ? '#10b981' : chipRes.grade === 'yellow' ? '#f59e0b' : '#ef233c';

    return `
      <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;border-radius:10px;" role="img" aria-label="Chip and Pitch Launch Window">
        <rect width="${w}" height="${h}" rx="10" fill="#090f1c" stroke="#1e293b"/>
        <line x1="20" y1="${oy}" x2="${w - 20}" y2="${oy}" stroke="#334155" stroke-width="2"/>
        <polygon points="${ox},${oy} ${endX34},${endY34} ${endX27},${endY27}" fill="rgba(16,185,129,0.16)" stroke="rgba(16,185,129,0.45)"/>
        <text x="275" y="42" fill="#6ee7b7" font-size="10.5" font-weight="700">Stock Window (27–34°)</text>
        <text x="275" y="64" fill="#7dd3fc" font-size="10">Low Checker (&lt;27°)</text>
        <text x="275" y="22" fill="${chipRes?.matFatLikely ? '#fb7185' : '#cbd5e1'}" font-size="10">${chipRes?.matFatLikely ? '⚠ High Mat-Fat Bounce Zone (>35° + low spin)' : 'High Soft (>34° + high spin)'}</text>
        ${hasVla ? `<line x1="${ox}" y1="${oy}" x2="${rx}" y2="${ry}" stroke="${col}" stroke-width="3.5" stroke-linecap="round"/><text x="${lblX}" y="${lblY}" fill="#ffffff" font-size="11" font-weight="800">${vla.toFixed(1)}° VLA</text>` : ''}
        <circle cx="${ox}" cy="${oy - 4}" r="4.5" fill="#ffffff"/>
      </svg>`;
  }

  function createShortGameStore() {
    const state = {
      subTab: 'matrix', // 'matrix' | 'combine' | 'chip' | 'putt'
      calClubIdx: 2, // default SW
      calCellIdx: 1, // default 9:00
      calShots: [],
      combineTargets: DEFAULT_SCORING_TARGETS.slice(),
      combineIdx: 0,
      combineResults: [],
      stimp: 10,
      gateDeg: 1.0,
      puttIdx: 1, // 10 ft
      freePuttMode: false,
      displayPutt: null,
      puttLog: [],
    };

    function resetCombine(randomize = true) {
      state.combineTargets = randomize ? generateRandomCombineTargets(10) : DEFAULT_SCORING_TARGETS.slice();
      state.combineIdx = 0;
      state.combineResults = [];
    }

    function recordShot(shot, { matrix = [], matType = 'fiberbuilt', handedness = 'RH' } = {}) {
      if (!shot) return { recorded: false };
      if (state.subTab === 'matrix') {
        state.calShots.push(shot);
        return { recorded: true, subTab: 'matrix', summary: summarizeCalibrationShots(state.calShots) };
      }
      if (state.subTab === 'combine') {
        if (state.combineIdx >= state.combineTargets.length) return { recorded: false, done: true };
        const tgt = state.combineTargets[state.combineIdx];
        const scored = scoreScoringZoneShot(shot, tgt, { matType });
        if (!scored) return { recorded: false, reason: 'missing_carry' };
        state.combineResults.push(scored);
        state.combineIdx += 1;
        return { recorded: true, subTab: 'combine', scored, rec: recommendWedgeFromMatrix(matrix, tgt) };
      }
      if (state.subTab === 'chip') {
        return { recorded: true, subTab: 'chip', chip: analyzeShortGameShot(shot, { matType }) };
      }
      if (state.subTab === 'putt') {
        const tgtFt = PUTT_LADDER_FT[state.puttIdx % PUTT_LADDER_FT.length];
        const res = analyzePuttShot(shot, { stimp: state.stimp, targetFt: tgtFt, gateDeg: state.gateDeg, handedness });
        if (res.ballSpeedMph <= 0) return { recorded: false, reason: 'no_speed', putt: res };
        state.displayPutt = res;
        state.puttLog.unshift(res);
        if (state.puttLog.length > 25) state.puttLog = state.puttLog.slice(0, 25);
        if (!state.freePuttMode && res.grade === 'green') {
          state.puttIdx = (state.puttIdx + 1) % PUTT_LADDER_FT.length;
        }
        return { recorded: true, subTab: 'putt', putt: res };
      }
      return { recorded: false };
    }

    return {
      state,
      resetCombine,
      recordShot,
    };
  }

  const STRUGGLE_LABELS = {
    driver_ob: 'Driver OB / Start Line',
    approach_fat: 'Approach Fat / Thin',
    wedges: 'Wedge Yardages (20–100y)',
    putting_3putt: 'Putting / 3-Putts',
    pressure_close: 'Closing Holes / Pressure',
  };

  function analyzeWedgeGaps(matrix = [], bagClubs = []) {
    const entries = [];
    const missingCells = [];
    let totalCellCount = 0;
    if (Array.isArray(matrix)) {
      matrix.forEach((row, rIdx) => {
        if (!row || !Array.isArray(row.cells)) return;
        row.cells.forEach((c, cIdx) => {
          if (!c || typeof c !== 'object') return;
          totalCellCount += 1;
          const carry = toNum(c.carry);
          const club = String(row.club || '');
          const label = String(row.label || row.club || '');
          const arm = String(c.arm || '');
          const pct = String(c.pct || '');
          if (carry === null || carry <= 0) {
            missingCells.push({
              club,
              label,
              arm,
              pct,
              carry: 0,
              roll: toNum(c.roll) ?? 0,
              vla: toNum(c.vla),
              spin: toNum(c.spin),
              spread: toNum(c.spread),
              n: toNum(c.n) ?? 0,
              calibratedAt: c.calibratedAt || null,
              calibrated: false,
              uncalibratedReason: 'missing_carry',
              rIdx,
              cIdx,
            });
            return;
          }
          const n = toNum(c.n) ?? 0;
          const calibrated = n > 0 || Boolean(c.calibratedAt);
          entries.push({
            club,
            label,
            arm,
            pct,
            carry: Math.round(carry),
            roll: toNum(c.roll) ?? 0,
            vla: toNum(c.vla),
            spin: toNum(c.spin),
            spread: toNum(c.spread),
            n,
            calibratedAt: c.calibratedAt || null,
            calibrated,
            rIdx,
            cIdx,
          });
        });
      });
    }

    const wedgeSet = new Set(['PW', 'GW', 'SW', 'LW']);
    const bagAnchors = (Array.isArray(bagClubs) ? bagClubs : [])
      .filter((b) => b && wedgeSet.has(String(b.club || '').toUpperCase()) && (b.n || 0) >= 2 && toNum(b.avgCarry) > 0)
      .map((b) => ({ club: String(b.club).toUpperCase(), carry: Math.round(b.avgCarry), n: b.n }));

    const anchorDiffs = [];
    if (Array.isArray(matrix) && bagAnchors.length) {
      for (const anchor of bagAnchors) {
        const matRow = matrix.find((r) => String(r?.club || '').toUpperCase() === anchor.club);
        const cells = Array.isArray(matRow?.cells) ? matRow.cells : [];
        const fullCell = cells.find((c) => /full|100%/i.test(`${c?.arm || ''} ${c?.pct || ''}`)) || cells[cells.length - 1];
        const matrixCarry = toNum(fullCell?.carry);
        if (matrixCarry !== null && matrixCarry > 0) {
          const roundedMatrix = Math.round(matrixCarry);
          const diffYds = anchor.carry - roundedMatrix;
          anchorDiffs.push({
            club: anchor.club,
            bagCarry: anchor.carry,
            matrixCarry: roundedMatrix,
            diffYds,
            n: anchor.n,
            aligned: Math.abs(diffYds) < 6,
            note: Math.abs(diffYds) >= 6
              ? `${anchor.club} Launch Pro avg (${anchor.carry}y) is ${Math.abs(diffYds)}y ${diffYds > 0 ? 'longer' : 'shorter'} than Full matrix (${roundedMatrix}y).`
              : `${anchor.club} matches bag average within ${Math.abs(diffYds)}y.`,
          });
        }
      }
    }

    const buckets = [];
    for (let lo = 20; lo < 110; lo += 10) {
      const hi = lo + 10;
      const inBin = entries.filter((e) => (hi === 110 ? (e.carry >= lo && e.carry <= hi) : (e.carry >= lo && e.carry < hi)));
      buckets.push({ lo, hi, count: inBin.length, cells: inBin });
    }
    const emptyBuckets = buckets.filter((b) => b.count === 0);

    if (!entries.length) {
      return {
        entries: [],
        bagAnchors,
        anchorDiffs,
        deadZones: [],
        overlaps: [],
        uncalibrated: missingCells,
        calibratedCount: 0,
        totalCells: totalCellCount,
        emptyBuckets,
        minCarry: null,
        maxCarry: null,
        coverageScore: 0,
        buckets,
      };
    }

    const sorted = entries.slice().sort((a, b) => a.carry - b.carry);
    const deadZones = [];
    const overlaps = [];
    for (let i = 0; i < sorted.length - 1; i += 1) {
      const a = sorted[i];
      const b = sorted[i + 1];
      const gap = b.carry - a.carry;
      if (gap > 13) {
        deadZones.push({
          from: a,
          to: b,
          gapYds: gap,
          midpointYds: Math.round((a.carry + b.carry) / 2),
          severity: gap >= 18 ? 'red' : 'yellow',
          recText: `Dead zone ${a.carry}→${b.carry}y (${gap}y): dial ${b.club} ${b.arm} choke-down or ${a.club} firmer.`,
        });
      } else if (gap <= 3 && (a.club !== b.club || a.arm !== b.arm)) {
        overlaps.push({
          a,
          b,
          gapYds: gap,
          recText: `Overlap (${gap}y apart): ${a.club} ${a.arm} (${a.carry}y) & ${b.club} ${b.arm} (${b.carry}y).`,
        });
      }
    }
    deadZones.sort((a, b) => b.gapYds - a.gapYds || a.from.carry - b.from.carry);

    const positiveUncalibrated = entries.filter((e) => !e.calibrated);
    const uncalibrated = [...missingCells, ...positiveUncalibrated];
    const calibratedCount = entries.length - positiveUncalibrated.length;
    const denom = Math.max(1, totalCellCount || entries.length);
    let penalty = 0;
    for (const z of deadZones) penalty += z.severity === 'red' ? 18 : 12;
    penalty += overlaps.length * 4;
    penalty += emptyBuckets.length * 6;
    penalty += Math.round((uncalibrated.length / denom) * 25);
    const coverageScore = Math.max(0, Math.min(100, 100 - penalty));

    return {
      entries: sorted,
      bagAnchors,
      anchorDiffs,
      deadZones,
      overlaps,
      uncalibrated,
      calibratedCount,
      totalCells: totalCellCount || entries.length,
      emptyBuckets,
      minCarry: sorted[0].carry,
      maxCarry: sorted[sorted.length - 1].carry,
      coverageScore,
      buckets,
    };
  }

  function buildPostRoundPlan(roundCheckin, { durationMin = 25, wedgeMatrix = [] } = {}) {
    if (!roundCheckin || typeof roundCheckin !== 'object' || !Array.isArray(roundCheckin.struggles) || !roundCheckin.struggles.length) {
      return null;
    }
    const defs = {
      driver_ob: {
        key: 'driver_ob',
        title: 'Driver Start-Line & Cruise Gear',
        drillId: 'driver-startline-fairway-challenge',
        practiceSub: 'challenge',
        challengeId: 'driver_fairway',
        shortGameSubTab: null,
        badge: 'POST-ROUND RX',
        target: 'Hit 6/10 inside ±14y fairway corridor',
        why: 'Cuts tee penalties & two-way misses',
      },
      approach_fat: {
        key: 'approach_fat',
        title: 'Low-Point Towel Gate (Mid Irons)',
        drillId: 'chip-towel-behind-ball-gate',
        practiceSub: 'range',
        challengeId: null,
        shortGameSubTab: null,
        badge: 'POST-ROUND RX',
        target: 'Brush turf forward of ball (0 mat-fat skips)',
        why: 'Fixes heavy iron strikes & thin/fat dispersion',
      },
      wedges: {
        key: 'wedges',
        title: '20–100y Wedge Combine & Matrix',
        drillId: 'wedge-clock-matrix-calibration',
        practiceSub: 'shortgame',
        challengeId: null,
        shortGameSubTab: 'combine',
        badge: 'POST-ROUND RX',
        target: 'Beat Tour proximity across 10 random pins',
        why: 'Dials scoring-zone carry control',
      },
      putting_3putt: {
        key: 'putting_3putt',
        title: 'Stance-Mat Putting Gate (HLA & Stimp)',
        drillId: 'putt-startline-speed-ladder',
        practiceSub: 'shortgame',
        challengeId: null,
        shortGameSubTab: 'putt',
        badge: 'POST-ROUND RX',
        target: 'Clear 6–30 ft speed ladder inside ±1.0° HLA',
        why: 'Eliminates 3-putts via pure start line & pace',
      },
      pressure_close: {
        key: 'pressure_close',
        title: 'Process 9 & 5/5 Closing Pressure',
        drillId: 'vision54-three-boxes-handoff',
        practiceSub: 'challenge',
        challengeId: 'process9',
        shortGameSubTab: null,
        badge: 'POST-ROUND RX',
        target: '9/9 committed Play-Box routines',
        why: 'Builds trust & calm on closing holes',
      },
    };

    const seen = new Set();
    const picked = [];
    for (const rawKey of roundCheckin.struggles) {
      const k = String(rawKey || '').trim();
      if (!Object.hasOwn(defs, k) || seen.has(k)) continue;
      seen.add(k);
      picked.push(defs[k]);
      if (picked.length >= 3) break;
    }
    if (!picked.length) return null;

    const totalDur = Math.max(10, Math.min(90, toNum(durationMin) ?? 25));
    const mins = Math.max(4, Math.round(totalDur / picked.length));
    const reps = Math.max(5, Math.round(mins * 1.4));
    const gapInfo = analyzeWedgeGaps(wedgeMatrix);
    const topDz = gapInfo.deadZones[0] || null;

    const blocks = picked.map((b) => {
      const gapNote = (b.key === 'wedges' && topDz)
        ? `Closes ${topDz.gapYds}y dead zone (${topDz.from.carry}→${topDz.to.carry}y)`
        : null;
      return { ...b, struggleLabel: STRUGGLE_LABELS[b.key] || b.title, mins, reps, gapNote };
    });

    const scoreNum = toNum(roundCheckin.score);
    return {
      score: scoreNum,
      ts: roundCheckin.ts || null,
      blocks,
      summaryText: `Round${scoreNum ? ` (${scoreNum})` : ''} → ${blocks.map((b) => b.title).join(' + ')}`,
    };
  }

  function buildPhoneCardRows(matrix = []) {
    if (!Array.isArray(matrix)) return [];
    return matrix
      .filter((r) => r && Array.isArray(r.cells) && r.cells.length > 0)
      .map((r) => ({
        club: String(r.club || ''),
        label: String(r.label || r.club || ''),
        cells: r.cells.map((c) => {
          const n = toNum(c?.n) ?? 0;
          return {
            arm: String(c?.arm || ''),
            pct: String(c?.pct || ''),
            carry: Math.round(toNum(c?.carry) ?? 0),
            roll: Math.round(toNum(c?.roll) ?? 0),
            vla: toNum(c?.vla),
            spread: toNum(c?.spread),
            n,
            calibrated: n > 0 || Boolean(c?.calibratedAt),
          };
        }),
      }));
  }

  function renderPhoneWedgeCardToCanvas(canvas, matrix = [], { matType = 'fiberbuilt', dateStr = '' } = {}) {
    if (!canvas || typeof canvas.getContext !== 'function') return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const w = 1080;
    const h = 1920;
    canvas.width = w;
    canvas.height = h;
    const rows = buildPhoneCardRows(matrix);

    // Dark lock-screen gradient preserving top y=0..400 clean for iOS/Android clock widget
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#040814');
    bg.addColorStop(0.28, '#081326');
    bg.addColorStop(1, '#040914');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle top ambient ring
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(w / 2, 200, 145, 0, Math.PI * 2); ctx.stroke();

    // Main Card Panel (y=410..1760)
    const cx = 56;
    const cy = 410;
    const cw = w - 112;
    const ch = 1340;
    ctx.fillStyle = 'rgba(11, 18, 34, 0.94)';
    ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(cx, cy, cw, ch);

    ctx.fillStyle = '#00e5ff';
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.fillText('SHOTLAB · ON-COURSE POCKET CARD', cx + 44, cy + 72, cw - 88);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 50px system-ui, sans-serif';
    ctx.fillText('Wedge Clock Yardages', cx + 44, cy + 134, cw - 88);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 24px monospace';
    ctx.fillText(`CARRY YDS (+ROLL) · ${String(matType || 'fiberbuilt').toUpperCase()}${dateStr ? ` · ${dateStr}` : ''}`, cx + 44, cy + 178, cw - 88);

    if (!rows.length) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 36px system-ui, sans-serif';
      ctx.fillText('No Wedge Matrix Data Yet', cx + cw / 2, cy + 560, cw - 120);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 25px system-ui, sans-serif';
      ctx.fillText('Calibrate 7:30 – Full wedges in My Bag to populate your pocket card.', cx + cw / 2, cy + 616, cw - 120);
      ctx.textAlign = 'left';
    } else {
      const arms = rows[0]?.cells || [];
      const colStart = cx + 240;
      const colSpan = arms.length ? (cw - 270) / arms.length : 180;
      const maxCellWidth = Math.max(80, colSpan - 16);

      // Column Headers
      arms.forEach((c, idx) => {
        const tx = colStart + idx * colSpan + colSpan * 0.5;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#7dd3fc';
        ctx.font = '800 32px monospace';
        ctx.fillText(c.arm, tx, cy + 258, maxCellWidth);
        ctx.fillStyle = '#64748b';
        ctx.font = '600 22px system-ui, sans-serif';
        ctx.fillText(c.pct, tx, cy + 290, maxCellWidth);
      });

      // Club Rows (adaptive scaling for 4, 5, or 6+ wedges)
      const rowStart = cy + 330;
      const availRowArea = ch - 330 - 92;
      const rowH = Math.max(96, Math.min(220, Math.floor(availRowArea / rows.length)));
      const rowScale = Math.max(0.58, Math.min(1.0, rowH / 168));
      const clubFontPx = Math.round(44 * rowScale);
      const subFontPx = Math.round(23 * rowScale);
      const numFontPx = Math.round(52 * rowScale);
      const detFontPx = Math.round(22 * rowScale);
      const line1Y = Math.round(rowH * 0.44);
      const line2Y = Math.round(rowH * 0.74);

      rows.forEach((r, rIdx) => {
        const yTop = rowStart + rIdx * rowH;
        const boxH = Math.max(76, rowH - 14);
        ctx.fillStyle = rIdx % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,229,255,0.03)';
        ctx.fillRect(cx + 28, yTop, cw - 56, boxH);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#ffffff';
        ctx.font = `800 ${clubFontPx}px system-ui, sans-serif`;
        ctx.fillText(r.club, cx + 52, yTop + line1Y, 170);
        ctx.fillStyle = '#94a3b8';
        ctx.font = `600 ${subFontPx}px system-ui, sans-serif`;
        ctx.fillText(r.label.replace(r.club, '').trim() || 'Wedge', cx + 52, yTop + line2Y, 170);

        r.cells.forEach((c, cIdx) => {
          const tx = colStart + cIdx * colSpan + colSpan * 0.5;
          ctx.textAlign = 'center';
          ctx.fillStyle = c.calibrated ? '#10b981' : '#00e5ff';
          ctx.font = `900 ${numFontPx}px monospace`;
          ctx.fillText(c.carry > 0 ? `${c.carry}` : '—', tx, yTop + line1Y + 4, maxCellWidth);
          ctx.fillStyle = '#cbd5e1';
          ctx.font = `600 ${detFontPx}px monospace`;
          const rollTxt = c.carry > 0 ? `${c.roll >= 0 ? '+' : ''}${c.roll}y${c.vla != null ? ` · ${c.vla}°` : ''}` : 'uncalibrated';
          ctx.fillText(rollTxt, tx, yTop + line2Y, maxCellWidth);
        });
      });
    }

    // Footer Cheat Keys
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fde047';
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillText('COURSE KEYS:  Choke 1/2" = -3y  ·  Soft chest pivot  ·  Green = Launch Pro Calibrated', cx + 44, cy + ch - 44, cw - 88);

    try {
      return canvas.toDataURL('image/png');
    } catch {
      return null;
    }
  }

  const api = {
    PUTT_LADDER_FT,
    DEFAULT_SCORING_TARGETS,
    STRUGGLE_LABELS,
    ballSpeedMphToPuttFt,
    targetPuttSpeedMph,
    analyzePuttShot,
    analyzeShortGameShot,
    summarizeCalibrationShots,
    recommendWedgeFromMatrix,
    scoreScoringZoneShot,
    analyzeWedgeGaps,
    buildPostRoundPlan,
    buildPhoneCardRows,
    renderPhoneWedgeCardToCanvas,
    generateRandomCombineTargets,
    renderPuttGateSvg,
    renderChipWindowSvg,
    createShortGameStore,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof root !== 'undefined' && root) root.ShotLabShortGame = api;
})(typeof window !== 'undefined' ? window : globalThis);
