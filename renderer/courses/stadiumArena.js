/**
 * ShotLab Stadium Arena (UMD: Node + Electron Renderer).
 * Floodlit Topgolf-style 3D Night/Twilight Stadium with 3 distinct flagship games:
 *   1. Bullseye Blitz (multi-ring Neon Targets + Rotating 2x Bonus + Streak Multiplier)
 *   2. Glass Break Gauntlet (suspended 3D Glass Windows shattered in flight)
 *   3. Long Drive Championship Grid (360y lit grid + Personal Best laser stake)
 *
 * Exposes `window.ShotLabStadiumArena` and `window.ShotLabCourses.stadium_arena`.
 */
(function (root) {
  'use strict';

  const STADIUM_HOLES = [
    {
      id: 'stadium_bullseye',
      num: 1,
      name: 'Bullseye Blitz',
      par: 3,
      yds: 285,
      windMph: 2,
      windDirDeg: 0,
      windLabel: '2 mph Arena Calm',
      windVecX: 0,
      windVecY: 0.2,
      stimp: 11,
      theme: 'neon_stadium',
      defaultAtmosphere: 'night',
      dropZone: { x: 0, y: 0 },
      subtitle: 'Topgolf Neon Targets · Hit Any Glowing Ring · Chain Combos & 2× Bonus',
      fairways: [
        { cx: 0, cy: 145, rx: 38, ry: 120 },
      ],
      green: { cx: 0, cy: 145, rx: 14, ry: 12 },
      bunkers: [],
      trees: [
        { x: -46, y: 80, r: 3.2, h: 11 },
        { x: 46, y: 80, r: 3.2, h: 11 },
        { x: -48, y: 205, r: 3.4, h: 12 },
        { x: 48, y: 205, r: 3.4, h: 12 },
      ],
      terrainProfile: { type: 'flat', teeElevFt: 4.5, greenElevFt: 0, waterLevelFt: -4, fairwayMoundFt: 0 },
      stadiumArena: {
        mode: 'bullseye',
        bullseyes: [
          { id: 'b_55', label: '55y Wedge Pit', x: 0, y: 55, outerR: 11, midR: 6.5, innerR: 3.0, colorHex: '#22d3ee' },
          { id: 'b_85l', label: '85y Left Pit', x: -15, y: 85, outerR: 12, midR: 7.0, innerR: 3.2, colorHex: '#34d399' },
          { id: 'b_115r', label: '115y Right Pit', x: 15, y: 115, outerR: 13, midR: 7.6, innerR: 3.5, colorHex: '#a78bfa' },
          { id: 'b_145', label: '145y Center Arena', x: 0, y: 145, outerR: 15, midR: 8.8, innerR: 4.0, colorHex: '#facc15' },
          { id: 'b_175l', label: '175y Deep Left', x: -17, y: 175, outerR: 16, midR: 9.2, innerR: 4.2, colorHex: '#38bdf8' },
          { id: 'b_210r', label: '210y Deep Right', x: 17, y: 210, outerR: 17, midR: 10.0, innerR: 4.5, colorHex: '#f472b6' },
          { id: 'b_245', label: '245y Gold Jackpot', x: 0, y: 245, outerR: 19, midR: 11.0, innerR: 5.0, colorHex: '#facc15' },
          { id: 'b_285', label: '285y Bomb Zone', x: 0, y: 285, outerR: 22, midR: 12.5, innerR: 5.5, colorHex: '#fb7185' },
        ],
      },
    },
    {
      id: 'stadium_glass',
      num: 2,
      name: 'Glass Break Gauntlet',
      par: 3,
      yds: 195,
      windMph: 2,
      windDirDeg: 0,
      windLabel: '2 mph Arena Calm',
      windVecX: 0,
      windVecY: 0.2,
      stimp: 11,
      theme: 'neon_stadium',
      defaultAtmosphere: 'night',
      dropZone: { x: 0, y: 0 },
      subtitle: 'Shatter All 6 Floating 3D Glass Windows by Controlling Launch & Start Line',
      fairways: [
        { cx: 0, cy: 110, rx: 32, ry: 95 },
      ],
      green: { cx: 0, cy: 165, rx: 14, ry: 12 },
      bunkers: [],
      trees: [
        { x: -42, y: 65, r: 3.0, h: 10 },
        { x: 42, y: 65, r: 3.0, h: 10 },
        { x: -42, y: 155, r: 3.2, h: 11 },
        { x: 42, y: 155, r: 3.2, h: 11 },
      ],
      terrainProfile: { type: 'flat', teeElevFt: 2.0, greenElevFt: 0, waterLevelFt: -4, fairwayMoundFt: 0 },
      stadiumArena: {
        mode: 'glass',
        glassWindows: [
          { id: 'gw_stinger', label: 'Low Stinger Window (68y)', x: 0, y: 68, elevFt: 28, wYds: 13, hFt: 16, points: 150, colorHex: '#22d3ee', demo: { club: '4I', ballSpeed: 136, vla: 7.4, hla: 0, backSpin: 3200, spinAxis: 0 } },
          { id: 'gw_left', label: 'Left Draw Window (96y)', x: -12, y: 96, elevFt: 56, wYds: 13, hFt: 18, points: 200, colorHex: '#34d399', demo: { club: '5I', ballSpeed: 126, vla: 11.2, hla: -6.8, backSpin: 4800, spinAxis: 0 } },
          { id: 'gw_center', label: 'Center Rifle Pane (112y)', x: 0, y: 112, elevFt: 76, wYds: 14, hFt: 18, points: 175, colorHex: '#38bdf8', demo: { club: '6I', ballSpeed: 128, vla: 12.2, hla: 0, backSpin: 5200, spinAxis: 0 } },
          { id: 'gw_right', label: 'Right Fade Window (96y)', x: 12, y: 96, elevFt: 56, wYds: 13, hFt: 18, points: 200, colorHex: '#facc15', demo: { club: '5I', ballSpeed: 126, vla: 11.2, hla: 6.8, backSpin: 4800, spinAxis: 0 } },
          { id: 'gw_wedge', label: 'High Wedge Skylight (78y)', x: 0, y: 78, elevFt: 88, wYds: 14, hFt: 20, points: 225, colorHex: '#a78bfa', demo: { club: 'PW', ballSpeed: 102, vla: 24.5, hla: 0, backSpin: 7800, spinAxis: 0 } },
          { id: 'gw_deep', label: 'Deep Driver Bomb Pane (162y)', x: 0, y: 162, elevFt: 96, wYds: 16, hFt: 22, points: 300, colorHex: '#f472b6', demo: { club: 'DR', ballSpeed: 156, vla: 10.5, hla: 0, backSpin: 2500, spinAxis: 0 } },
        ],
      },
    },
    {
      id: 'stadium_longdrive',
      num: 3,
      name: 'Long Drive Grid',
      par: 4,
      yds: 350,
      windMph: 4,
      windDirDeg: 0,
      windLabel: '4 mph Helping Grid',
      windVecX: 0,
      windVecY: 1.0,
      stimp: 12,
      theme: 'neon_stadium',
      defaultAtmosphere: 'night',
      dropZone: { x: 0, y: 0 },
      subtitle: 'World Long Drive 50y-Wide Arena · Stay Inside the Neon Rails & Smash Your PB',
      fairways: [
        { cx: 0, cy: 195, rx: 25, ry: 170 },
      ],
      green: { cx: 0, cy: 325, rx: 16, ry: 16 },
      bunkers: [],
      trees: [
        { x: -38, y: 120, r: 3.2, h: 12 },
        { x: 38, y: 120, r: 3.2, h: 12 },
        { x: -38, y: 240, r: 3.4, h: 13 },
        { x: 38, y: 240, r: 3.4, h: 13 },
      ],
      terrainProfile: { type: 'flat', teeElevFt: 4.0, greenElevFt: 0, waterLevelFt: -4, fairwayMoundFt: 0 },
      stadiumArena: {
        mode: 'longdrive',
        longDriveGrid: { halfWidthYds: 25, lengthYds: 360 },
      },
    },
  ];

  function createInitialStadiumState() {
    return {
      score: 0,
      streak: 0,
      multiplier: 1,
      hits: 0,
      shotsTaken: 0,
      bestDriveYds: 0,
      bonusTargetIdx: 3, // 145y center glowing 2x target on start
      shatteredIds: [],
      racksCleared: 0,
      lastEvent: null,
      playerScores: {},
    };
  }

  /**
   * Evaluate a Stadium Arena shot against active targets, glass windows, or long-drive grid.
   * Pure function: returns `{ hit, nextStadiumState }` without mutating caller objects.
   */
  function evaluateStadiumShot(hole, ev, totalYds, prevStadium = null) {
    const prev = { ...createInitialStadiumState(), ...(prevStadium || {}) };
    prev.shatteredIds = Array.isArray(prev.shatteredIds) ? prev.shatteredIds.slice() : [];
    const sa = hole && hole.stadiumArena;
    if (!sa) return { hit: null, nextState: prev };

    const next = { ...prev, shotsTaken: (prev.shotsTaken || 0) + 1 };
    const pts3d = Array.isArray(ev?.points3d) ? ev.points3d : [];
    const carryPos = ev?.carryPos || ev?.landingPos || { x: 0, y: 0 };
    const landPos = ev?.landingPos || carryPos;

    if (sa.mode === 'bullseye' && Array.isArray(sa.bullseyes)) {
      const targets = sa.bullseyes;
      let hitTarget = null;
      let hitRing = null;
      let basePts = 0;
      let bestEffectivePts = 0;

      targets.forEach((b, idx) => {
        const dCarry = Math.hypot(carryPos.x - b.x, carryPos.y - b.y);
        const dLand = Math.hypot(landPos.x - b.x, landPos.y - b.y);
        const d = Math.min(dCarry, dLand);
        if (d <= b.outerR) {
          let rName = 'outer';
          let pts = 25;
          if (d <= b.innerR) {
            rName = 'bullseye';
            pts = 100;
          } else if (d <= b.midR) {
            rName = 'mid';
            pts = 50;
          }
          const effPts = pts * (idx === prev.bonusTargetIdx ? 2 : 1);
          if (effPts >= bestEffectivePts) {
            hitTarget = { ...b, idx };
            hitRing = rName;
            basePts = pts;
            bestEffectivePts = effPts;
          }
        }
      });

      if (hitTarget) {
        next.streak = (prev.streak || 0) + 1;
        next.hits = (prev.hits || 0) + 1;
        next.multiplier = Math.min(4, 1 + Math.floor(next.streak / 2));
        const bonusMult = hitTarget.idx === prev.bonusTargetIdx ? 2 : 1;
        const awarded = basePts * next.multiplier * bonusMult;
        next.score = (prev.score || 0) + awarded;
        // Rotate golden 2x target after hitting it
        if (bonusMult > 1) {
          next.bonusTargetIdx = (hitTarget.idx + 2) % targets.length;
        }
        const hit = {
          kind: 'bullseye',
          bullseye: hitRing === 'bullseye' || bonusMult > 1,
          ring: hitRing,
          targetId: hitTarget.id,
          points: awarded,
          multiplier: next.multiplier,
          bonus2x: bonusMult > 1,
          label: `${hitRing.toUpperCase()} · ${hitTarget.label}${bonusMult > 1 ? ' (2× BONUS!)' : ''}`,
        };
        next.lastEvent = hit;
        return { hit, nextState: next };
      }

      next.streak = 0;
      next.multiplier = 1;
      const missHit = { kind: 'miss', bullseye: false, points: 0, multiplier: 1, label: 'Target Miss · Streak Reset' };
      next.lastEvent = missHit;
      return { hit: missHit, nextState: next };
    }

    if (sa.mode === 'glass' && Array.isArray(sa.glassWindows)) {
      const shSet = new Set(prev.shatteredIds);
      if (shSet.size >= sa.glassWindows.length) {
        shSet.clear();
        next.shatteredIds = [];
      }
      let broken = null;
      let progressFrac = 0.45;

      // Test trajectory segment intersection against every intact suspended window
      for (let i = 0; i < pts3d.length - 1 && !broken; i += 1) {
        const p0 = pts3d[i];
        const p1 = pts3d[i + 1];
        const y0 = Number(p0.x) || 0; // downrange yds
        const y1 = Number(p1.x) || 0;
        const dy = y1 - y0;
        if (Math.abs(dy) < 1e-4) continue;

        for (const gw of sa.glassWindows) {
          if (shSet.has(gw.id)) continue;
          const crossU = (gw.y - y0) / dy;
          if (crossU < -0.02 || crossU > 1.02) continue;
          const u = Math.max(0, Math.min(1, crossU));
          const xLat = (Number(p0.z) || 0) + ((Number(p1.z) || 0) - (Number(p0.z) || 0)) * u;
          const hFt = (Number(p0.y) || 0) + ((Number(p1.y) || 0) - (Number(p0.y) || 0)) * u;
          const halfW = (Number(gw.wYds) || 12) * 0.56;
          const halfH = (Number(gw.hFt) || 14) * 0.56;
          if (Math.abs(xLat - gw.x) <= halfW && Math.abs(hFt - gw.elevFt) <= halfH) {
            broken = gw;
            progressFrac = Math.max(0.08, Math.min(0.92, (i + u) / Math.max(1, pts3d.length - 1)));
            break;
          }
        }
      }

      if (broken) {
        shSet.add(broken.id);
        next.shatteredIds = [...shSet];
        next.hits = (prev.hits || 0) + 1;
        next.streak = (prev.streak || 0) + 1;
        next.multiplier = Math.min(4, 1 + Math.floor(next.streak / 2));
        const rackClear = sa.glassWindows.every((w) => shSet.has(w.id));
        const clearBonus = rackClear ? 500 : 0;
        const awarded = (Number(broken.points) || 150) * next.multiplier + clearBonus;
        next.score = (prev.score || 0) + awarded;
        if (rackClear) {
          next.racksCleared = (prev.racksCleared || 0) + 1;
        }
        const hit = {
          kind: 'glass',
          windowId: broken.id,
          progressFrac,
          points: awarded,
          multiplier: next.multiplier,
          rackClear,
          label: rackClear ? `RACK CLEARED! +500 Bonus` : `SHATTERED ${broken.label}`,
        };
        next.lastEvent = hit;
        return { hit, nextState: next };
      }

      next.streak = 0;
      next.multiplier = 1;
      const missHit = { kind: 'miss', points: 0, multiplier: 1, label: 'Glass Missed — Check Launch & Start Line' };
      next.lastEvent = missHit;
      return { hit: missHit, nextState: next };
    }

    if (sa.mode === 'longdrive' && sa.longDriveGrid) {
      const halfW = Number(sa.longDriveGrid.halfWidthYds) || 25;
      const inGrid = Math.abs(landPos.x) <= halfW && landPos.y >= 120;
      const dist = Math.round(Number(totalYds) || landPos.y || 0);
      if (inGrid) {
        const isPb = dist > (prev.bestDriveYds || 0);
        next.bestDriveYds = Math.max(prev.bestDriveYds || 0, dist);
        next.hits = (prev.hits || 0) + 1;
        next.streak = (prev.streak || 0) + 1;
        next.multiplier = Math.min(4, 1 + Math.floor(next.streak / 2));
        const tierBonus = dist >= 300 ? 200 : dist >= 270 ? 100 : 0;
        const awarded = dist + tierBonus;
        next.score = (prev.score || 0) + awarded;
        const hit = {
          kind: 'longdrive',
          bullseye: isPb || dist >= 285,
          inGrid: true,
          isPb,
          points: awarded,
          multiplier: next.multiplier,
          label: isPb ? `NEW PB BOMB: ${dist}y IN GRID!` : `${dist}y IN THE GRID`,
        };
        next.lastEvent = hit;
        return { hit, nextState: next };
      }

      next.streak = 0;
      next.multiplier = 1;
      const obHit = {
        kind: 'miss',
        inGrid: false,
        points: 0,
        multiplier: 1,
        label: `GRID OB (${Math.abs(Math.round(landPos.x))}y wide · No Score)`,
      };
      next.lastEvent = obHit;
      return { hit: obHit, nextState: next };
    }

    return { hit: null, nextState: prev };
  }

  function buildStadiumDemoShot(hole, stadiumState = null, quality = 'good') {
    const sa = hole && hole.stadiumArena;
    if (!sa) return null;
    if (quality === 'slice') {
      return { club: 'DR', ballSpeed: 152, vla: 12.5, hla: 9.0, backSpin: 3100, spinAxis: 18 };
    }
    if (sa.mode === 'glass' && Array.isArray(sa.glassWindows)) {
      const shSet = new Set(Array.isArray(stadiumState?.shatteredIds) ? stadiumState.shatteredIds : []);
      const nextWin = sa.glassWindows.find((w) => !shSet.has(w.id)) || sa.glassWindows[0];
      if (nextWin && nextWin.demo) {
        return { ...nextWin.demo };
      }
    }
    if (sa.mode === 'bullseye' && Array.isArray(sa.bullseyes)) {
      const bIdx = Number.isInteger(stadiumState?.bonusTargetIdx) ? stadiumState.bonusTargetIdx : 3;
      const b = sa.bullseyes[bIdx] || sa.bullseyes[0];
      const dist = Math.hypot(b.x, b.y);
      const hla = Math.atan2(b.x, b.y) * (180 / Math.PI);
      let speed = 109;
      let vla = 20.0;
      let spin = 6800;
      let club = '7I';
      if (dist <= 65) { speed = 64; vla = 31; spin = 7600; club = 'SW'; }
      else if (dist <= 95) { speed = 77; vla = 29; spin = 7400; club = 'GW'; }
      else if (dist <= 125) { speed = 94; vla = 25; spin = 7200; club = 'PW'; }
      else if (dist <= 155) { speed = 106; vla = 21.5; spin = 7100; club = '8I'; }
      else if (dist <= 190) { speed = 126; vla = 17.0; spin = 5800; club = '6I'; }
      else if (dist <= 225) { speed = 140; vla = 15.0; spin = 4500; club = '4I'; }
      else if (dist <= 260) { speed = 151; vla = 13.5; spin = 2800; club = '3W'; }
      else { speed = 165; vla = 13.0; spin = 2450; club = 'DR'; }
      return { club, ballSpeed: speed, vla, hla, backSpin: spin, spinAxis: 0 };
    }
    if (sa.mode === 'longdrive') {
      return { club: 'DR', ballSpeed: 164, vla: 13.2, hla: 0.4, backSpin: 2350, spinAxis: -1.5 };
    }
    return null;
  }

  const courseExport = {
    meta: {
      id: 'shotlab_stadium',
      name: 'ShotLab Neon Stadium',
      location: 'Night / Twilight Broadcast Arena',
      altitudeFt: 0,
      theme: 'neon_stadium',
      isStadiumCourse: true,
    },
    holes: STADIUM_HOLES,
    STADIUM_HOLES,
    createInitialStadiumState,
    evaluateStadiumShot,
    buildStadiumDemoShot,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = courseExport;
  if (typeof root !== 'undefined' && root) {
    root.ShotLabStadiumArena = courseExport;
    root.ShotLabCourses = root.ShotLabCourses || {};
    root.ShotLabCourses.stadium_arena = courseExport;
  }
})(typeof window !== 'undefined' ? window : globalThis);
