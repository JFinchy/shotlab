/**
 * ShotLab — Broadcast-Grade Dynamic SVG Visualizers.
 * Shared by the Electron Desktop Dashboard and the OBS Studio Browser Source overlays.
 */
(function (root) {
  'use strict';

  const COLORS = {
    green: '#22c55e',
    yellow: '#f59e0b',
    red: '#ef4444',
    neutral: '#94a3b8',
    cyan: '#38bdf8',
    ghost: '#64748b',
  };

  function gradeColor(sev) {
    return COLORS[sev] || COLORS.cyan;
  }

  /**
   * 1. Top-Down Shot Shape Flight Curve SVG (hero or compact badge).
   */
  function renderShotShapeIcon(svgParams, { width = 140, height = 140, compact = false, intendedShape = null, handedness = 'RH' } = {}) {
    const p = svgParams || { hlaDeg: 0, curveYds: 0, offlineYds: 0, carryYds: 160, severity: 'green' };
    const color = gradeColor(p.severity);
    const w = width;
    const h = height;
    const cx = w / 2;
    const startY = h - (compact ? 10 : 16);
    const endY = compact ? 12 : 20;
    const spanY = startY - endY;

    // Map offline yards into lateral SVG pixels (clamped nicely inside viewport)
    const maxLatYds = Math.max(32, Math.abs(p.offlineYds || 0) * 1.25, Math.abs(p.curveYds || 0) * 1.4);
    const toX = (yds) => cx + (Math.max(-maxLatYds, Math.min(maxLatYds, yds)) / maxLatYds) * (w * 0.40);

    const startLineYds = (p.carryYds || 160) * Math.sin(((p.hlaDeg || 0) * Math.PI) / 180);
    const ctrlX = toX(startLineYds * 0.65);
    const ctrlY = startY - spanY * 0.52;
    const endX = toX(p.offlineYds || 0);
    const startLineEndX = toX(startLineYds);
    const shapeKey = typeof intendedShape === 'string' ? intendedShape.toLowerCase() : '';
    const handSign = handedness === 'LH' ? -1 : 1;
    const goalCurveHtml = !compact && (shapeKey === 'draw' || shapeKey === 'fade')
      ? (() => {
          const goalStart = shapeKey === 'draw' ? toX(9 * handSign) : toX(-9 * handSign);
          const goalEnd = shapeKey === 'draw' ? toX(-3 * handSign) : toX(3 * handSign);
          return `<path d="M ${cx} ${startY} Q ${goalStart.toFixed(1)} ${ctrlY.toFixed(1)} ${goalEnd.toFixed(1)} ${endY}" fill="none" stroke="#10f296" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.65"/>`;
        })()
      : '';

    const strokeW = compact ? 3 : 3.5;
    const dotR = compact ? 4 : 5.5;
    const uid = `sg_${Math.random().toString(36).slice(2, 7)}`;

    return `
      <svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" class="shot-shape-svg" aria-hidden="true">
        <defs>
          <filter id="${uid}_glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="${compact ? 1.8 : 2.6}" result="blur"/>
            <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
          <linearGradient id="${uid}_grad" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stop-color="#e2e8f0" stop-opacity="0.7"/>
            <stop offset="45%" stop-color="${color}" stop-opacity="0.95"/>
            <stop offset="100%" stop-color="${color}" stop-opacity="1"/>
          </linearGradient>
        </defs>
        <!-- Fairway grid arcs -->
        ${compact ? '' : `
          <line x1="${cx}" y1="${startY}" x2="${cx}" y2="${endY - 6}" stroke="#334155" stroke-width="1.2" stroke-dasharray="3 4"/>
          <line x1="${cx - w * 0.22}" y1="${startY}" x2="${cx - w * 0.22}" y2="${endY}" stroke="#1e293b" stroke-width="1"/>
          <line x1="${cx + w * 0.22}" y1="${startY}" x2="${cx + w * 0.22}" y2="${endY}" stroke="#1e293b" stroke-width="1"/>
          <!-- Start line reference -->
          <line x1="${cx}" y1="${startY}" x2="${startLineEndX.toFixed(1)}" y2="${endY}" stroke="#475569" stroke-width="1" stroke-dasharray="2 3" opacity="0.7"/>
        `}
        ${compact ? `<line x1="${cx}" y1="${startY}" x2="${cx}" y2="${endY}" stroke="#475569" stroke-width="1" stroke-dasharray="2 2" opacity="0.65"/>` : ''}
        <!-- Tee dot -->
        <circle cx="${cx}" cy="${startY}" r="${compact ? 2.2 : 3}" fill="#cbd5e1"/>
        ${goalCurveHtml}
        <!-- Ball flight curve -->
        <path d="M ${cx} ${startY} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${endX.toFixed(1)} ${endY}"
              fill="none" stroke="url(#${uid}_grad)" stroke-width="${strokeW}" stroke-linecap="round"
              filter="url(#${uid}_glow)"/>
        <!-- Landing beacon -->
        <circle cx="${endX.toFixed(1)}" cy="${endY}" r="${dotR + 3}" fill="${color}" opacity="0.22"/>
        <circle cx="${endX.toFixed(1)}" cy="${endY}" r="${dotR}" fill="${color}" stroke="#0b0f17" stroke-width="1.5"/>
        ${compact ? '' : `
          <text x="6" y="14" fill="#64748b" font-size="9" font-weight="600">L</text>
          <text x="${w - 13}" y="14" fill="#64748b" font-size="9" font-weight="600">R</text>
        `}
      </svg>
    `;
  }

  /**
   * 2. Side-View Ballistic Trajectory SVG (Actual flight vs Center-Strike Potential ghost arc vs Dotted Goal & Reference Benchmarks).
   */
  function renderSideTrajectory(flight, potential, severity = 'green', references = [], visibleRefs = [], opts = {}) {
    const w = 360;
    const h = 132;
    const padL = 26, padR = 16, padT = 16, padB = 24;
    const pts = (flight && flight.points && flight.points.length >= 2) ? flight.points : [];
    const ghost = (potential && potential.ghostPoints && potential.ghostPoints.length >= 2) ? potential.ghostPoints : [];
    const goalFlight = (opts && opts.goalFlight && Array.isArray(opts.goalFlight.points) && opts.goalFlight.points.length >= 2)
      ? opts.goalFlight
      : null;
    const goalPts = goalFlight ? goalFlight.points : [];
    const shown = new Set(Array.isArray(visibleRefs) ? visibleRefs : []);
    const refs = (Array.isArray(references) ? references : [])
      .filter((r) => r && shown.has(r.id) && Array.isArray(r.points) && r.points.length >= 2);
    const refPts = refs.flatMap((r) => r.points);

    if (!pts.length) {
      return `<svg viewBox="0 0 ${w} ${h}" class="traj-svg"><text x="${w / 2}" y="${h / 2}" text-anchor="middle" fill="#64748b" font-size="12">Waiting for shot data...</text></svg>`;
    }

    const maxX = Math.max(
      100,
      ...pts.map((p) => p.x),
      ...ghost.map((p) => p.x),
      ...goalPts.map((p) => p.x),
      ...refPts.map((p) => p.x)
    ) * 1.07;
    const maxY = Math.max(
      60,
      ...pts.map((p) => p.y),
      ...ghost.map((p) => p.y),
      ...goalPts.map((p) => p.y),
      ...refPts.map((p) => p.y)
    ) * 1.18;

    const sx = (x) => padL + (x / maxX) * (w - padL - padR);
    const sy = (y) => (h - padB) - (y / maxY) * (h - padT - padB);
    const pathOf = (arr) => arr.map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(' ');

    const color = gradeColor(severity);
    const landPt = pts[pts.length - 1];
    const ghostLand = ghost.length ? ghost[ghost.length - 1] : null;
    const apexPt = pts.reduce((best, p) => (p.y > best.y ? p : best), pts[0]);
    const showGhost = ghostLand && potential && potential.totalLeftOnTableYds >= 3;
    const show100Ft = maxY >= 102;
    const landX = sx(landPt.x);
    const ghostX = ghostLand ? Math.min(w - 28, sx(ghostLand.x)) : 0;
    const labelsClose = showGhost && Math.abs(ghostX - landX) < 46;

    const uid = `tr_${Math.random().toString(36).slice(2, 7)}`;

    return `
      <svg viewBox="0 0 ${w} ${h}" class="traj-svg" aria-label="Side-view ball trajectory">
        <defs>
          <linearGradient id="${uid}_fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${color}" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="${color}" stop-opacity="0.01"/>
          </linearGradient>
        </defs>
        <!-- Ground line -->
        <line x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" stroke="#334155" stroke-width="1.2"/>
        <!-- Reference height lines -->
        <line x1="${padL}" y1="${sy(50).toFixed(1)}" x2="${w - padR}" y2="${sy(50).toFixed(1)}" stroke="#1e293b" stroke-dasharray="3 4"/>
        <text x="8" y="${(sy(50) + 3).toFixed(1)}" fill="#475569" font-size="8">50ft</text>
        ${show100Ft ? `
          <line x1="${padL}" y1="${sy(100).toFixed(1)}" x2="${w - padR}" y2="${sy(100).toFixed(1)}" stroke="#1e293b" stroke-dasharray="3 4"/>
          <text x="4" y="${(sy(100) + 3).toFixed(1)}" fill="#475569" font-size="8">100ft</text>
        ` : ''}

        <!-- Benchmark trajectories (toggleable: Tour / Scratch / Low HCP / Mid HCP), drawn under your shot -->
        ${refs.map((r) => {
          const land = r.points[r.points.length - 1];
          const apex = r.points.reduce((b, p) => (p.y > b.y ? p : b), r.points[0]);
          return `
            <path d="${pathOf(r.points)}" fill="none" stroke="${r.color}" stroke-width="1.4" stroke-dasharray="${r.dash || '4 3'}" opacity="0.85"/>
            <circle cx="${sx(apex.x).toFixed(1)}" cy="${sy(apex.y).toFixed(1)}" r="1.8" fill="${r.color}"/>
            <circle cx="${sx(land.x).toFixed(1)}" cy="${(h - padB)}" r="2.2" fill="${r.color}"/>`;
        }).join('')}

        <!-- Toggleable Dotted Goal Trajectory (Intended Shot Shape Target) -->
        ${goalFlight ? (() => {
          const gLand = goalPts[goalPts.length - 1];
          return `
            <path d="${pathOf(goalPts)}" fill="none" stroke="#10f296" stroke-width="1.6" stroke-dasharray="5 3" opacity="0.82"/>
            <circle cx="${sx(gLand.x).toFixed(1)}" cy="${(h - padB)}" r="2.8" fill="#10f296" opacity="0.9"/>`;
        })() : ''}

        <!-- Potential Ghost Arc (Center-Face Optimal) -->
        ${showGhost ? `
          <path d="${pathOf(ghost)}" fill="none" stroke="#38bdf8" stroke-width="1.75" stroke-dasharray="5 4" opacity="0.72"/>
          <circle cx="${sx(ghostLand.x).toFixed(1)}" cy="${(h - padB)}" r="3.2" fill="#38bdf8"/>
          <text x="${ghostX.toFixed(1)}" y="${labelsClose ? (h - padB - 7) : (h - 7)}" text-anchor="middle" fill="#38bdf8" font-size="9" font-weight="700">Max ${Math.round(potential.maxCarryAtSpeedYds)}y</text>
        ` : ''}

        <!-- Actual trajectory fill + stroke -->
        <path d="${pathOf(pts)} L ${landX.toFixed(1)} ${h - padB} L ${padL} ${h - padB} Z" fill="url(#${uid}_fill)"/>
        <path d="${pathOf(pts)}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round"/>

        <!-- Apex marker -->
        <circle cx="${sx(apexPt.x).toFixed(1)}" cy="${sy(apexPt.y).toFixed(1)}" r="2.8" fill="#f8fafc"/>
        <text x="${sx(apexPt.x).toFixed(1)}" y="${Math.max(11, sy(apexPt.y) - 6).toFixed(1)}" text-anchor="middle" fill="#cbd5e1" font-size="9" font-weight="600">${Math.round(flight.apexFt)} ft</text>

        <!-- Actual carry pin -->
        <circle cx="${landX.toFixed(1)}" cy="${h - padB}" r="4" fill="${color}" stroke="#0b0f17" stroke-width="1.5"/>
        <text x="${landX.toFixed(1)}" y="${h - 7}" text-anchor="middle" fill="${color}" font-size="9.5" font-weight="700">${Math.round(flight.carryYds)}y</text>
      </svg>
    `;
  }

  /**
   * 3. Studio-Lit Metallic 3D-Shaded Clubface Strike Map SVG (4 silhouettes: driver | hybrid/wood | iron | wedge).
   * Used by OBS Studio overlays and as the high-precision fallback when WebGL is unavailable.
   * coords: x (-1 heel .. +1 toe), y (-1 low/thin .. +1 high).
   * Mirrors hosel + HEEL/TOE sides automatically for Left-Handed golfers.
   */
  // Wedges drawn with the iron look instead of the wedge design; add 'PW' to move it over
  const IRON_LOOK_WEDGES = [];

  function usesWedgeDesign(clubSpec, ironLook = IRON_LOOK_WEDGES) {
    const cat = clubSpec && clubSpec.category ? String(clubSpec.category).toLowerCase() : '';
    return cat === 'wedge' && !ironLook.includes(String(clubSpec.code || '').toUpperCase());
  }

  function renderClubfaceMap(strike, clubSpec, handedness = 'RH') {
    const w = 216;
    const h = 136;
    const isLH = handedness === 'LH';
    const cat = clubSpec && clubSpec.category ? clubSpec.category : 'mid_iron';
    const kind = cat === 'driver' ? 'driver'
      : (cat === 'wood' || cat === 'hybrid') ? 'hybrid'
      : usesWedgeDesign(clubSpec) ? 'wedge'
      : 'iron';
    const isWood = kind === 'driver' || kind === 'hybrid';
    const isUnknown = Boolean(strike && strike.location === 'unknown');
    const isFoam = Boolean(strike && strike.location === 'foam_na');
    const noHotspot = isUnknown || isFoam; // no club read or foam quiet mode: don't draw a fake hotspot
    const coords = (strike && strike.coords) || { x: 0, y: 0 };
    const color = gradeColor(strike ? strike.severity : 'green');

    // RH view looking at the clubface: Heel (hosel) on LEFT, Toe on RIGHT (mirrored via <g> for LH)
    const cx = w / 2 + 8;
    const cy = h / 2 + 5;
    const labelX = isLH ? (w - cx) : cx;
    const hitX = cx + Math.max(-1, Math.min(1, coords.x || 0)) * (kind === 'driver' ? 50 : isWood ? 44 : 42);
    const hitY = cy - Math.max(-1, Math.min(1, coords.y || 0)) * (kind === 'driver' ? 28 : 25);

    const uid = `cf_${Math.random().toString(36).slice(2, 7)}`;

    let headSvg = '';
    if (kind === 'driver') {
      headSvg = `
        <!-- Adjustable Loft-Sleeve Hosel + Graphite Shaft -->
        <path d="M 24 2 L 34 2 L 42 52 L 30 54 Z" fill="url(#${uid}_hosel_dark)" stroke="#475569" stroke-width="0.9"/>
        <rect x="27.5" y="25" width="11.5" height="6" rx="1.2" fill="#090d16" stroke="#38bdf8" stroke-width="0.7" transform="rotate(-8 33 28)"/>
        <rect x="29" y="38" width="12.5" height="4.5" rx="1" fill="url(#${uid}_chrome)" transform="rotate(-8 35 40)"/>
        <!-- Ground studio reflection shadow -->
        <ellipse cx="${cx}" cy="${h - 14}" rx="68" ry="6" fill="#020617" opacity="0.65"/>
        <!-- 460cc Sculpted Titanium Body Shell + Carbon Crown Rim -->
        <path d="M 38 88 C 30 52, 54 24, 112 20 C 166 16, 196 38, 198 70 C 200 100, 162 115, 110 115 C 64 115, 44 104, 38 88 Z"
              fill="url(#${uid}_ti_shell)" stroke="url(#${uid}_chrome_rim)" stroke-width="2.2" filter="url(#${uid}_shadow)"/>
        <!-- Glossy 3K Carbon Crown Contour -->
        <path d="M 48 44 C 76 23, 156 21, 185 43 C 152 30, 80 31, 48 44 Z" fill="url(#${uid}_carbon)" opacity="0.95"/>
        <path d="M 58 32 C 92 21, 146 21, 174 33" fill="none" stroke="#e2e8f0" stroke-width="1.2" opacity="0.45" stroke-linecap="round"/>
        <!-- Recessed Dark-PVD Milled Titanium Face Insert -->
        <path d="M 52 84 C 46 58, 66 39, 112 36 C 156 33, 180 50, 181 71 C 182 94, 154 106, 112 106 C 72 106, 55 96, 52 84 Z"
              fill="url(#${uid}_pvd_face)" stroke="#94a3b8" stroke-width="1.15" stroke-opacity="0.65"/>
        <!-- Concentric CNC Face-Flex Milling Rings -->
        <ellipse cx="${cx}" cy="${cy}" rx="48" ry="28" fill="none" stroke="#cbd5e1" stroke-width="0.6" opacity="0.14"/>
        <ellipse cx="${cx}" cy="${cy}" rx="34" ry="20" fill="none" stroke="#cbd5e1" stroke-width="0.6" opacity="0.16"/>
        <!-- Split Precision Scorelines -->
        ${[49, 57, 65, 73, 81, 89].map((gy, idx) => {
          const inset = Math.abs(idx - 2.5) * 4;
          return `
            <line x1="${(58 + inset).toFixed(1)}" y1="${gy - 0.8}" x2="90" y2="${gy - 0.8}" stroke="#cbd5e1" stroke-width="0.6" opacity="0.35"/>
            <line x1="${(58 + inset).toFixed(1)}" y1="${gy}" x2="90" y2="${gy}" stroke="#0b1120" stroke-width="1.35" stroke-linecap="round"/>
            <line x1="138" y1="${gy - 0.8}" x2="${(171 - inset).toFixed(1)}" y2="${gy - 0.8}" stroke="#cbd5e1" stroke-width="0.6" opacity="0.35"/>
            <line x1="138" y1="${gy}" x2="${(171 - inset).toFixed(1)}" y2="${gy}" stroke="#0b1120" stroke-width="1.35" stroke-linecap="round"/>
          `;
        }).join('')}
      `;
    } else if (kind === 'hybrid') {
      headSvg = `
        <path d="M 26 4 L 36 4 L 42 56 L 30 58 Z" fill="url(#${uid}_hosel_dark)" stroke="#475569" stroke-width="0.9"/>
        <rect x="28" y="34" width="12" height="5" rx="1" fill="#090d16" stroke="#38bdf8" stroke-width="0.7" transform="rotate(-7 34 36)"/>
        <ellipse cx="${cx}" cy="${h - 14}" rx="64" ry="5.5" fill="#020617" opacity="0.65"/>
        <path d="M 36 90 C 32 62, 50 38, 112 35 C 164 33, 194 50, 196 76 C 198 102, 166 114, 111 114 C 64 114, 40 105, 36 90 Z"
              fill="url(#${uid}_ti_shell)" stroke="url(#${uid}_chrome_rim)" stroke-width="2.1" filter="url(#${uid}_shadow)"/>
        <path d="M 48 48 C 78 35, 152 34, 182 48 C 150 40, 80 41, 48 48 Z" fill="url(#${uid}_carbon)" opacity="0.92"/>
        <path d="M 48 87 C 46 67, 63 48, 112 46 C 156 44, 178 58, 179 76 C 180 94, 156 105, 111 105 C 71 105, 51 98, 48 87 Z"
              fill="url(#${uid}_pvd_face)" stroke="#94a3b8" stroke-width="1.05" stroke-opacity="0.6"/>
        ${[57, 65, 73, 81, 89].map((gy) => `
          <line x1="58" y1="${gy - 0.7}" x2="92" y2="${gy - 0.7}" stroke="#cbd5e1" stroke-width="0.55" opacity="0.35"/>
          <line x1="58" y1="${gy}" x2="92" y2="${gy}" stroke="#0b1120" stroke-width="1.3"/>
          <line x1="136" y1="${gy - 0.7}" x2="170" y2="${gy - 0.7}" stroke="#cbd5e1" stroke-width="0.55" opacity="0.35"/>
          <line x1="136" y1="${gy}" x2="170" y2="${gy}" stroke="#0b1120" stroke-width="1.3"/>
        `).join('')}
      `;
    } else if (kind === 'wedge') {
      headSvg = `
        <!-- Satin Hosel flowing into the heel + Ferrule -->
        <path d="M 27 2 L 38 2 L 52 54 C 55 63, 62 58, 72 49 L 62 98 L 42 96 L 41 74 Z" fill="url(#${uid}_chrome)" stroke="#64748b" stroke-width="0.9"/>
        <rect x="28.5" y="18" width="12" height="10" rx="1.2" fill="#090d16" transform="rotate(-13 34 23)"/>
        <line x1="30" y1="26" x2="41" y2="23.5" stroke="#e2e8f0" stroke-width="1.2"/>
        <ellipse cx="${cx}" cy="${h - 12}" rx="60" ry="4.5" fill="#020617" opacity="0.65"/>
        <!-- Teardrop sand-wedge head: tall round toe, curved leading edge -->
        <path d="M 42 96 L 44 68 C 55 63, 68 53, 83 40 C 106 21, 137 9, 160 12 C 180 15, 189 35, 189 58 C 189 90, 160 120, 112 120 C 80 120, 54 110, 42 96 Z"
              fill="url(#${uid}_wedge_steel)" stroke="url(#${uid}_chrome_rim)" stroke-width="1.8" filter="url(#${uid}_shadow)"/>
        <!-- Specular Topline Glint -->
        <path d="M 84 42 C 107 23, 137 12, 160 14.5 C 175 17, 183 29, 185 44" fill="none" stroke="#ffffff" stroke-width="1.3" opacity="0.55" stroke-linecap="round"/>
        <!-- Milled face with 16 tight scorelines -->
        <clipPath id="${uid}_wedge_face">
          <path d="M 50 95 L 51 69 C 62 63, 72 54, 85 44 C 108 25, 137 14, 159 16 C 165 17, 168 20, 170 24 L 170 98 C 152 108, 132 112, 112 112 C 88 112, 66 106, 50 95 Z"/>
        </clipPath>
        <g clip-path="url(#${uid}_wedge_face)">
          <rect x="44" y="10" width="130" height="106" fill="url(#${uid}_beadblast)" opacity="0.88"/>
          ${Array.from({ length: 15 }, (_, i) => 24 + i * 5.4).map((gy) => `
          <line x1="58" y1="${(gy - 0.7).toFixed(1)}" x2="164" y2="${(gy - 0.7).toFixed(1)}" stroke="#f8fafc" stroke-width="0.5" opacity="0.38"/>
          <line class="wedge-groove" x1="58" y1="${gy.toFixed(1)}" x2="164" y2="${gy.toFixed(1)}" stroke="#1e293b" stroke-width="1.15" stroke-linecap="round"/>
          `).join('')}
          <!-- Highlighted lowest scoreline -->
          <line class="wedge-groove" x1="60" y1="105.5" x2="162" y2="105.5" stroke="#f8fafc" stroke-width="1.8" stroke-linecap="round"/>
        </g>
        <!-- Wide cambered sole with bounce: tapers into the outline at heel and toe -->
        <path d="M 178.8 89.7 C 166.4 107.3, 143.2 120, 112 120 C 80 120, 54 110, 42 96 C 56 106.5, 84 111.5, 112 111.5 C 142 111.5, 165 104, 178.8 89.7 Z"
              fill="url(#${uid}_sole)"/>
        <path d="M 46 99 C 60 107, 85 111.8, 112 111.8 C 141 111.8, 163 105, 176 93" fill="none" stroke="#f8fafc" stroke-width="1.2" opacity="0.45" stroke-linecap="round"/>
      `;
    } else {
      headSvg = `
        <!-- Forged Chrome Hosel + Black Ferrule + Twin Rings -->
        <path d="M 27 2 L 38 2 L 45 80 L 32 82 Z" fill="url(#${uid}_chrome)" stroke="#64748b" stroke-width="0.9"/>
        <rect x="28.5" y="19" width="12" height="10" rx="1.2" fill="#090d16" transform="rotate(-6 34 24)"/>
        <line x1="29" y1="26" x2="40" y2="25" stroke="#e2e8f0" stroke-width="1.2"/>
        <line x1="29.5" y1="28.5" x2="40.5" y2="27.5" stroke="#38bdf8" stroke-width="1"/>
        <ellipse cx="${cx}" cy="${h - 14}" rx="64" ry="5.5" fill="#020617" opacity="0.65"/>
        <!-- Forged Players Iron Silhouette with Satin Chrome Perimeter -->
        <path d="M 36 101 L 43 44 C 46 35, 56 32, 76 31 L 168 22 C 184 21, 193 31, 191 50 L 184 95 C 180 108, 166 112, 140 112 L 51 112 C 39 112, 35 108, 36 101 Z"
              fill="url(#${uid}_iron_steel)" stroke="url(#${uid}_chrome_rim)" stroke-width="2.1" filter="url(#${uid}_shadow)"/>
        <!-- Specular Chrome Topline & Sole Highlights -->
        <path d="M 54 34 L 168 23.5" fill="none" stroke="#ffffff" stroke-width="1.4" opacity="0.58" stroke-linecap="round"/>
        <path d="M 50 110 L 164 110" fill="none" stroke="#cbd5e1" stroke-width="1.1" opacity="0.45" stroke-linecap="round"/>
        <!-- Bead-Blasted Satin Hitting Zone -->
        <rect x="56" y="38" width="116" height="68" rx="3" fill="url(#${uid}_beadblast)" opacity="0.90"/>
        ${[42, 49.5, 57, 64.5, 72, 79.5, 87, 94.5].map((gy) => `
          <line x1="59" y1="${gy - 0.8}" x2="169" y2="${gy - 0.8}" stroke="#f8fafc" stroke-width="0.6" opacity="0.40"/>
          <line x1="59" y1="${gy}" x2="169" y2="${gy}" stroke="#1e293b" stroke-width="1.35"/>
        `).join('')}
        <!-- White Tour Alignment Bottom Groove -->
        <line x1="57" y1="102" x2="169" y2="102" stroke="#f8fafc" stroke-width="1.65" opacity="0.82" stroke-linecap="round"/>
      `;
    }

    const captionY = kind === 'wedge' ? h - 5 : h - 22; // the wedge face and sole run deeper
    const faceGroupOpen = isLH ? `<g transform="translate(${w}, 0) scale(-1, 1)">` : '<g>';

    return `
      <svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" class="clubface-svg" aria-label="Inferred clubface strike location">
        <defs>
          <filter id="${uid}_shadow" x="-12%" y="-12%" width="124%" height="128%">
            <feDropShadow dx="0" dy="4" stdDeviation="3.5" flood-color="#020617" flood-opacity="0.72"/>
          </filter>
          <linearGradient id="${uid}_chrome" x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0%" stop-color="#64748b"/>
            <stop offset="35%" stop-color="#e2e8f0"/>
            <stop offset="68%" stop-color="#94a3b8"/>
            <stop offset="100%" stop-color="#475569"/>
          </linearGradient>
          <linearGradient id="${uid}_chrome_rim" x1="0" y1="0" x2="0.2" y2="1">
            <stop offset="0%" stop-color="#f8fafc"/>
            <stop offset="50%" stop-color="#94a3b8"/>
            <stop offset="100%" stop-color="#475569"/>
          </linearGradient>
          <linearGradient id="${uid}_hosel_dark" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#0f172a"/>
            <stop offset="45%" stop-color="#334155"/>
            <stop offset="100%" stop-color="#0f172a"/>
          </linearGradient>
          <linearGradient id="${uid}_ti_shell" x1="0" y1="0" x2="0.2" y2="1">
            <stop offset="0%" stop-color="#475569"/>
            <stop offset="30%" stop-color="#1e293b"/>
            <stop offset="72%" stop-color="#0f172a"/>
            <stop offset="100%" stop-color="#334155"/>
          </linearGradient>
          <linearGradient id="${uid}_carbon" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#1e293b"/>
            <stop offset="50%" stop-color="#090d16"/>
            <stop offset="100%" stop-color="#1e293b"/>
          </linearGradient>
          <radialGradient id="${uid}_pvd_face" cx="50%" cy="46%" r="55%">
            <stop offset="0%" stop-color="#334155"/>
            <stop offset="65%" stop-color="#1a2333"/>
            <stop offset="100%" stop-color="#0f172a"/>
          </radialGradient>
          <linearGradient id="${uid}_iron_steel" x1="0" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stop-color="#e2e8f0"/>
            <stop offset="38%" stop-color="#94a3b8"/>
            <stop offset="74%" stop-color="#cbd5e1"/>
            <stop offset="100%" stop-color="#64748b"/>
          </linearGradient>
          <linearGradient id="${uid}_wedge_steel" x1="0" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stop-color="#d6dae2"/>
            <stop offset="45%" stop-color="#9ca3af"/>
            <stop offset="80%" stop-color="#bfc5cf"/>
            <stop offset="100%" stop-color="#6b7280"/>
          </linearGradient>
          ${kind !== 'wedge' ? '' : `
          <linearGradient id="${uid}_sole" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#64748b"/>
            <stop offset="55%" stop-color="#e2e8f0"/>
            <stop offset="100%" stop-color="#7c8798"/>
          </linearGradient>`}
          <linearGradient id="${uid}_beadblast" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#94a3b8"/>
            <stop offset="55%" stop-color="#7c8798"/>
            <stop offset="100%" stop-color="#64748b"/>
          </linearGradient>
          ${noHotspot ? '' : `
          <radialGradient id="${uid}_spot" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="${color}" stop-opacity="0.92"/>
            <stop offset="48%" stop-color="${color}" stop-opacity="0.38"/>
            <stop offset="100%" stop-color="${color}" stop-opacity="0"/>
          </radialGradient>`}
        </defs>
        ${faceGroupOpen}
          ${headSvg}
          <!-- Laser-etched sweet spot crosshairs -->
          <line x1="${cx - 9}" y1="${cy}" x2="${cx + 9}" y2="${cy}" stroke="#cbd5e1" stroke-width="0.9" stroke-dasharray="2 2" opacity="0.55"/>
          <line x1="${cx}" y1="${cy - 9}" x2="${cx}" y2="${cy + 9}" stroke="#cbd5e1" stroke-width="0.9" stroke-dasharray="2 2" opacity="0.55"/>
          <circle cx="${cx}" cy="${cy}" r="12" fill="none" stroke="#cbd5e1" stroke-width="0.85" stroke-dasharray="2 2" opacity="0.45"/>
          ${noHotspot ? '' : `<!-- Realistic urethane dimple impact imprint + severity halo -->
          <circle cx="${hitX.toFixed(1)}" cy="${hitY.toFixed(1)}" r="22" fill="url(#${uid}_spot)"/>
          <circle cx="${hitX.toFixed(1)}" cy="${hitY.toFixed(1)}" r="12.5" fill="rgba(248,250,252,0.34)" stroke="${color}" stroke-width="1.6"/>
          <circle cx="${(hitX - 4.5).toFixed(1)}" cy="${(hitY - 3).toFixed(1)}" r="1.4" fill="rgba(255,255,255,0.65)"/>
          <circle cx="${(hitX + 4.5).toFixed(1)}" cy="${(hitY - 3).toFixed(1)}" r="1.4" fill="rgba(255,255,255,0.65)"/>
          <circle cx="${(hitX - 4.5).toFixed(1)}" cy="${(hitY + 3.5).toFixed(1)}" r="1.4" fill="rgba(255,255,255,0.65)"/>
          <circle cx="${(hitX + 4.5).toFixed(1)}" cy="${(hitY + 3.5).toFixed(1)}" r="1.4" fill="rgba(255,255,255,0.65)"/>
          <circle cx="${hitX.toFixed(1)}" cy="${hitY.toFixed(1)}" r="4.4" fill="${color}" stroke="#f8fafc" stroke-width="1.4"/>`}
        </g>
        ${isUnknown ? `<text x="${labelX}" y="${cy + 6}" text-anchor="middle" fill="#e2e8f0" font-size="18" font-weight="800">?</text>
        <text x="${labelX}" y="${captionY}" text-anchor="middle" fill="#cbd5e1" font-size="8.5" font-weight="700">${strike.note || 'no club read'}</text>` : ''}
        ${isFoam ? `<text x="${labelX}" y="${cy + 4}" text-anchor="middle" fill="#c084fc" font-size="9.5" font-weight="800">QUIET</text>
        <text x="${labelX}" y="${captionY}" text-anchor="middle" fill="#cbd5e1" font-size="8.5">foam paused</text>` : ''}
        <!-- Labels -->
        <text x="12" y="${h - 5}" fill="#94a3b8" font-size="8.5" font-weight="800">${isLH ? 'TOE' : 'HEEL'}</text>
        <text x="${w - 12}" y="${h - 5}" text-anchor="end" fill="#94a3b8" font-size="8.5" font-weight="800">${isLH ? 'HEEL' : 'TOE'}</text>
      </svg>
    `;
  }

  /**
   * 4. Studio-Lit Overhead Impact Geometry SVG (Shaded Clubhead + Path + Est. Face + Ball Start HLA).
   */
  function renderDPlaneDiagram(metrics, dplane) {
    const w = 180;
    const h = 128;
    const cx = w / 2;
    const cy = h / 2 + 16;

    // Amplify small angles (x2.6) so 2-5 deg differences are immediately legible at a glance
    const scale = 2.6;
    const rawPath = metrics && typeof metrics.path === 'number' && Number.isFinite(metrics.path) ? metrics.path : null;
    const rawFace = dplane && typeof dplane.faceToTarget === 'number' && Number.isFinite(dplane.faceToTarget) ? dplane.faceToTarget : null;
    const rawHla = metrics && typeof metrics.hla === 'number' && Number.isFinite(metrics.hla) ? metrics.hla : null;
    const pathDeg = rawPath !== null ? Math.max(-14, Math.min(14, rawPath)) : 0;
    const faceDeg = rawFace !== null ? Math.max(-14, Math.min(14, rawFace)) : 0;
    const hlaDeg = rawHla !== null ? Math.max(-14, Math.min(14, rawHla)) : 0;

    const rad = (deg) => (deg * scale * Math.PI) / 180;
    const vec = (deg, len) => {
      const r = rad(deg);
      return { x: cx + Math.sin(r) * len, y: cy - Math.cos(r) * len };
    };

    const pFwd = vec(pathDeg, 54);
    const fFwd = vec(faceDeg, 48);
    const hlaEnd = vec(hlaDeg, 58);
    const faceRotDeg = faceDeg * scale;
    const uid = `dp_${Math.random().toString(36).slice(2, 7)}`;

    return `
      <svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" class="dplane-svg" aria-label="D-Plane overhead impact geometry">
        <defs>
          <linearGradient id="${uid}_head" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#e2e8f0"/>
            <stop offset="50%" stop-color="#94a3b8"/>
            <stop offset="100%" stop-color="#475569"/>
          </linearGradient>
          <radialGradient id="${uid}_ball" cx="38%" cy="32%" r="65%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="70%" stop-color="#e2e8f0"/>
            <stop offset="100%" stop-color="#94a3b8"/>
          </radialGradient>
        </defs>
        <!-- Concentric calibration radar rings -->
        <circle cx="${cx}" cy="${cy - 4}" r="36" fill="none" stroke="#1e293b" stroke-dasharray="3 4"/>
        <circle cx="${cx}" cy="${cy - 4}" r="56" fill="none" stroke="#1e293b" stroke-dasharray="3 4"/>
        <!-- Target line -->
        <line x1="${cx}" y1="${h - 14}" x2="${cx}" y2="12" stroke="#475569" stroke-width="1.2" stroke-dasharray="3 3"/>
        <text x="${cx}" y="10" text-anchor="middle" fill="#94a3b8" font-size="8" font-weight="800">TARGET</text>

        <!-- Club Path vector (cyan) -->
        ${rawPath !== null ? `
          <line x1="${(cx - Math.sin(rad(pathDeg)) * 34).toFixed(1)}" y1="${(cy + Math.cos(rad(pathDeg)) * 34).toFixed(1)}"
                x2="${pFwd.x.toFixed(1)}" y2="${pFwd.y.toFixed(1)}"
                stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round"/>
          <circle cx="${pFwd.x.toFixed(1)}" cy="${pFwd.y.toFixed(1)}" r="3.2" fill="#38bdf8"/>
        ` : ''}

        <!-- Face normal aim ray (amber) -->
        <line x1="${cx}" y1="${cy}" x2="${fFwd.x.toFixed(1)}" y2="${fFwd.y.toFixed(1)}"
              stroke="#f59e0b" stroke-width="1.7" opacity="0.82" stroke-linecap="round"/>

        <!-- Ball start HLA vector (emerald) -->
        <line x1="${cx}" y1="${cy - 5}" x2="${hlaEnd.x.toFixed(1)}" y2="${hlaEnd.y.toFixed(1)}"
              stroke="#10f296" stroke-width="2.1" stroke-dasharray="4 2" stroke-linecap="round"/>

        <!-- 3D-Shaded Overhead Clubhead Profile rotated to Face-to-Target -->
        <g transform="translate(${cx}, ${cy + 2}) rotate(${faceRotDeg.toFixed(1)})">
          <path d="M -26 -2 C -24 -5, 22 -5, 26 -1 C 28 3, 21 9, 4 10 C -14 10, -25 6, -26 -2 Z"
                fill="url(#${uid}_head)" stroke="#f8fafc" stroke-width="1" stroke-opacity="0.7"/>
          <line x1="-24" y1="-3" x2="24" y2="-3" stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round"/>
          <circle cx="-25" cy="1" r="3.4" fill="#334155" stroke="#cbd5e1" stroke-width="1"/>
        </g>

        <!-- Shaded Golf ball -->
        <circle cx="${cx}" cy="${cy - 7}" r="5.5" fill="url(#${uid}_ball)" stroke="#0b0f17" stroke-width="1.1"/>

        <!-- Legend -->
        <text x="6" y="${h - 4}" fill="#38bdf8" font-size="8.5" font-weight="700">Path</text>
        <text x="${cx}" y="${h - 4}" text-anchor="middle" fill="#f59e0b" font-size="8.5" font-weight="700">Face</text>
        <text x="${w - 6}" y="${h - 4}" text-anchor="end" fill="#10f296" font-size="8.5" font-weight="700">Start</text>
      </svg>
    `;
  }

  function escXml(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function scoreColor(score) {
    if (typeof score !== 'number' || !Number.isFinite(score)) return COLORS.cyan;
    if (score >= 78) return COLORS.green;
    if (score >= 52) return COLORS.yellow;
    return COLORS.red;
  }

  /**
   * 5. 2D Bird's-Eye Dispersion Scatter + 80% Confidence Ellipse + DECADE Aim Marker SVG.
   * Accepts output of `computeDispersionStats()` (supports both carryYds/offlineYds and carry/offline points).
   */
  function renderDispersionPlot(pattern, opts = {}) {
    const w = Math.max(180, Number(opts.width) || 360);
    const h = Math.max(140, Number(opts.height) || 260);
    const compact = Boolean(opts.compact);

    const rawPts = (pattern && Array.isArray(pattern.points)) ? pattern.points : [];
    const pts = rawPts
      .map((p) => {
        const rawCarry = p.carryYds ?? p.carry ?? p.carry_yds ?? p.y;
        const rawOffline = p.offlineYds ?? p.offline ?? p.offline_yds ?? p.x;
        const carry = (rawCarry === null || rawCarry === undefined || rawCarry === '') ? NaN : Number(rawCarry);
        const offline = (rawOffline === null || rawOffline === undefined || rawOffline === '') ? NaN : Number(rawOffline);
        const score = (typeof p.score === 'number' && Number.isFinite(p.score)) ? p.score : null;
        const shape = p.shotShape || p.shape || '';
        const club = p.club || (pattern && pattern.club) || '';
        return { carry, offline, score, shape, club };
      })
      .filter((p) => Number.isFinite(p.carry) && Number.isFinite(p.offline));

    const n = (pattern && Number.isFinite(pattern.n)) ? pattern.n : pts.length;
    if (!pattern || n === 0 || pts.length === 0) {
      const msg = compact ? 'Waiting for dispersion shots...' : 'Hit real-ball shots to build your 2D dispersion pattern';
      return `
        <svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" class="dispersion-svg" aria-label="2D Shot Dispersion Plot">
          <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="10" fill="#0b1120" stroke="#1e293b"/>
          <line x1="${(w / 2).toFixed(1)}" y1="16" x2="${(w / 2).toFixed(1)}" y2="${h - 16}" stroke="#1e293b" stroke-dasharray="4 4"/>
          <line x1="20" y1="${(h / 2).toFixed(1)}" x2="${w - 20}" y2="${(h / 2).toFixed(1)}" stroke="#1e293b" stroke-dasharray="4 4"/>
          <text x="${(w / 2).toFixed(1)}" y="${(h / 2 + 4).toFixed(1)}" text-anchor="middle" fill="#64748b" font-size="${compact ? 11 : 12}" font-weight="600">${escXml(msg)}</text>
        </svg>
      `;
    }

    const meanCarry = Number.isFinite(pattern.meanCarry)
      ? pattern.meanCarry
      : pts.reduce((a, p) => a + p.carry, 0) / pts.length;
    const meanOffline = Number.isFinite(pattern.meanOffline)
      ? pattern.meanOffline
      : pts.reduce((a, p) => a + p.offline, 0) / pts.length;

    const ell = pattern.ellipse80 && Number.isFinite(pattern.ellipse80.cx) && Number.isFinite(pattern.ellipse80.cy)
      ? pattern.ellipse80
      : null;

    const padL = compact ? 30 : 38;
    const padR = compact ? 12 : 16;
    const padT = compact ? 16 : 20;
    const padB = compact ? 22 : 26;
    const plotW = Math.max(40, w - padL - padR);
    const plotH = Math.max(40, h - padT - padB);

    const ellHalfW = ell && Number.isFinite(ell.widthYds) ? ell.widthYds * 0.62 : 10;
    const ellHalfD = ell && Number.isFinite(ell.depthYds) ? ell.depthYds * 0.62 : 12;

    const maxAbsOffline = Math.max(
      32,
      Math.abs(meanOffline) + ellHalfW,
      Math.abs(meanOffline) * 1.25,
      ...pts.map((p) => Math.abs(p.offline) * 1.15)
    );
    const maxLat = Math.ceil(maxAbsOffline / 5) * 5;

    const rawMinC = Math.min(meanCarry - ellHalfD, ...pts.map((p) => p.carry));
    const rawMaxC = Math.max(meanCarry + ellHalfD, ...pts.map((p) => p.carry));
    const midC = (rawMinC + rawMaxC) / 2;
    const halfSpanC = Math.max(18, (rawMaxC - rawMinC) * 0.62);
    const minCarry = Math.max(0, Math.floor((midC - halfSpanC) / 5) * 5);
    const maxCarry = Math.ceil((midC + halfSpanC) / 5) * 5;
    const carrySpan = Math.max(10, maxCarry - minCarry);

    const toX = (offYds) => padL + ((offYds + maxLat) / (2 * maxLat)) * plotW;
    const toY = (carryYds) => padT + ((maxCarry - carryYds) / carrySpan) * plotH;
    const scaleX = plotW / (2 * maxLat);
    const scaleY = plotH / carrySpan;

    // Horizontal yardage gridlines (clean rounded steps)
    const carryStep = carrySpan <= 45 ? 10 : carrySpan <= 110 ? 20 : 30;
    const firstGridCarry = Math.ceil(minCarry / carryStep) * carryStep;
    const carryTicks = [];
    for (let c = firstGridCarry; c <= maxCarry; c += carryStep) {
      carryTicks.push(c);
    }

    // Offline yardage ticks (-30y, 0, +30y or adaptive wider ticks)
    const latTick = maxLat <= 35 ? 30 : maxLat <= 55 ? 40 : Math.floor((maxLat * 0.75) / 10) * 10;
    const latTicks = compact ? [-latTick, 0, latTick] : [-latTick, -Math.round(latTick / 2), 0, Math.round(latTick / 2), latTick];

    // Subtle concentric distance arcs anchored at tee below viewport
    const teeX = toX(0);
    const teeY = padT + plotH + Math.min(260, Math.max(70, minCarry * scaleY));
    const ringMarkup = carryTicks.map((c) => {
      const yPos = toY(c);
      const r = Math.max(10, teeY - yPos);
      return `
        <line x1="${padL}" y1="${yPos.toFixed(1)}" x2="${w - padR}" y2="${yPos.toFixed(1)}" stroke="#1e293b" stroke-width="1"/>
        <circle cx="${teeX.toFixed(1)}" cy="${teeY.toFixed(1)}" r="${r.toFixed(1)}" fill="none" stroke="#1e293b" stroke-width="0.9" stroke-dasharray="3 4" opacity="0.65"/>
        <text x="${padL - 5}" y="${(yPos + 3).toFixed(1)}" text-anchor="end" fill="#64748b" font-size="${compact ? 8 : 8.5}" font-family="ui-monospace, Menlo, Consolas, monospace">${c}y</text>
      `;
    }).join('');

    const latGridMarkup = latTicks.map((xVal) => {
      const xPos = toX(xVal);
      const isCenter = xVal === 0;
      const lbl = xVal === 0 ? '0' : `${xVal > 0 ? '+' : ''}${xVal}y`;
      return `
        <line x1="${xPos.toFixed(1)}" y1="${padT}" x2="${xPos.toFixed(1)}" y2="${padT + plotH}"
              stroke="${isCenter ? '#475569' : '#1e293b'}" stroke-width="${isCenter ? 1.25 : 1}"
              stroke-dasharray="${isCenter ? '4 4' : '2 4'}"/>
        <text x="${xPos.toFixed(1)}" y="${h - 6}" text-anchor="middle"
              fill="${isCenter ? '#94a3b8' : '#64748b'}" font-size="${compact ? 8 : 8.5}"
              font-weight="${isCenter ? 700 : 500}" font-family="ui-monospace, Menlo, Consolas, monospace">${lbl}</text>
      `;
    }).join('');

    // Transform rotated 80% ellipse from yard space into SVG pixel space without aspect distortion
    let ellipseMarkup = '';
    if (ell && n >= 2 && Number.isFinite(ell.rx) && Number.isFinite(ell.ry) && ell.rx > 0 && ell.ry > 0) {
      const ecx = toX(ell.cx);
      const ecy = toY(ell.cy);
      const th = ((Number.isFinite(ell.angleDeg) ? ell.angleDeg : 0) * Math.PI) / 180;
      const ax = ell.rx * Math.cos(th) * scaleX;
      const ay = -ell.rx * Math.sin(th) * scaleY;
      const bx = -ell.ry * Math.sin(th) * scaleX;
      const by = -ell.ry * Math.cos(th) * scaleY;

      const m11 = ax * ax + bx * bx;
      const m22 = ay * ay + by * by;
      const m12 = ax * ay + bx * by;
      const tr = m11 + m22;
      const disc = Math.sqrt(Math.max(0, ((m11 - m22) * (m11 - m22)) / 4 + m12 * m12));
      const rxPx = Math.max(4, Math.sqrt(Math.max(1, tr / 2 + disc)));
      const ryPx = Math.max(4, Math.sqrt(Math.max(1, tr / 2 - disc)));
      const angleSvg = (0.5 * Math.atan2(2 * m12, m11 - m22) * 180) / Math.PI;

      ellipseMarkup = `
        <ellipse cx="${ecx.toFixed(1)}" cy="${ecy.toFixed(1)}" rx="${rxPx.toFixed(1)}" ry="${ryPx.toFixed(1)}"
                 transform="rotate(${angleSvg.toFixed(1)} ${ecx.toFixed(1)} ${ecy.toFixed(1)})"
                 fill="rgba(56, 189, 248, 0.14)" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="5 3"/>
      `;
    }

    // Individual shot dots color-coded by score
    const dotR = compact ? 3.2 : 3.8;
    const dotsMarkup = pts.map((p) => {
      const px = toX(p.offline);
      const py = toY(p.carry);
      const col = scoreColor(p.score);
      const dir = Math.abs(p.offline) < 0.5 ? 'center' : `${Math.abs(p.offline).toFixed(1)}y ${p.offline < 0 ? 'L' : 'R'}`;
      const tipParts = [`${Math.round(p.carry)}y carry`, dir];
      if (p.shape) tipParts.push(p.shape);
      if (p.score !== null) tipParts.push(`Score ${Math.round(p.score)}`);
      return `
        <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${dotR}" fill="${col}" fill-opacity="0.88" stroke="#0b0f17" stroke-width="1">
          <title>${escXml(tipParts.join(' · '))}</title>
        </circle>
      `;
    }).join('');

    // Mean landing crosshair
    const mx = toX(meanOffline);
    const my = toY(meanCarry);
    const meanCrosshair = `
      <g class="disp-mean">
        <circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="7" fill="none" stroke="#f8fafc" stroke-width="1.2" opacity="0.65"/>
        <line x1="${(mx - 6).toFixed(1)}" y1="${my.toFixed(1)}" x2="${(mx + 6).toFixed(1)}" y2="${my.toFixed(1)}" stroke="#f8fafc" stroke-width="1.5"/>
        <line x1="${mx.toFixed(1)}" y1="${(my - 6).toFixed(1)}" x2="${mx.toFixed(1)}" y2="${(my + 6).toFixed(1)}" stroke="#f8fafc" stroke-width="1.5"/>
        <title>Mean: ${Math.round(meanCarry)}y carry · ${Math.abs(meanOffline).toFixed(1)}y ${meanOffline < 0 ? 'L' : 'R'}</title>
      </g>
    `;

    // DECADE recommended aim offset marker when |meanOffline| >= 3y
    let decadeMarkup = '';
    const customAim = (typeof pattern.decadeAim === 'number' && Number.isFinite(pattern.decadeAim))
      ? pattern.decadeAim
      : (pattern.decadeAim && Number.isFinite(pattern.decadeAim.aimOffsetYds) ? pattern.decadeAim.aimOffsetYds : null);
    const aimOffsetYds = customAim !== null ? customAim : (Math.abs(meanOffline) >= 3 ? -meanOffline : 0);

    if (n >= 4 && Math.abs(meanOffline) >= 3 && Math.abs(aimOffsetYds) >= 2.5) {
      const x0 = toX(0);
      const xAim = Math.max(padL + 10, Math.min(w - padR - 10, toX(aimOffsetYds)));
      const yAim = padT + 12;
      const aimDir = aimOffsetYds > 0 ? 'R' : 'L';
      const arrowHead = aimOffsetYds > 0
        ? `M ${(xAim - 5).toFixed(1)} ${(yAim - 3.5).toFixed(1)} L ${xAim.toFixed(1)} ${yAim.toFixed(1)} L ${(xAim - 5).toFixed(1)} ${(yAim + 3.5).toFixed(1)}`
        : `M ${(xAim + 5).toFixed(1)} ${(yAim - 3.5).toFixed(1)} L ${xAim.toFixed(1)} ${yAim.toFixed(1)} L ${(xAim + 5).toFixed(1)} ${(yAim + 3.5).toFixed(1)}`;
      const lblX = Math.max(padL + 34, Math.min(w - padR - 34, xAim));
      decadeMarkup = `
        <g class="disp-decade">
          <line x1="${x0.toFixed(1)}" y1="${yAim.toFixed(1)}" x2="${xAim.toFixed(1)}" y2="${yAim.toFixed(1)}"
                stroke="#f59e0b" stroke-width="1.8" stroke-dasharray="3 2"/>
          <path d="${arrowHead}" fill="none" stroke="#f59e0b" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
          <polygon points="${xAim.toFixed(1)},${(yAim - 4.5).toFixed(1)} ${(xAim + 4.5).toFixed(1)},${yAim.toFixed(1)} ${xAim.toFixed(1)},${(yAim + 4.5).toFixed(1)} ${(xAim - 4.5).toFixed(1)},${yAim.toFixed(1)}"
                   fill="#f59e0b" stroke="#0b0f17" stroke-width="1"/>
          <text x="${lblX.toFixed(1)}" y="${(yAim + 13).toFixed(1)}" text-anchor="middle" fill="#fde68a" font-size="${compact ? 8 : 8.5}" font-weight="700">Aim ${Math.round(Math.abs(aimOffsetYds))}y ${aimDir}</text>
          <title>DECADE Aim: Aim ${Math.round(Math.abs(aimOffsetYds))}y ${aimDir} of target to center your 80% dispersion cone</title>
        </g>
      `;
    }

    const uid = `dp_${Math.random().toString(36).slice(2, 7)}`;

    return `
      <svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" class="dispersion-svg" aria-label="2D Bird's-Eye Dispersion Plot">
        <defs>
          <clipPath id="${uid}_clip">
            <rect x="${padL}" y="${padT}" width="${plotW}" height="${plotH}" rx="4"/>
          </clipPath>
        </defs>
        <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="10" fill="#0b1120" stroke="#1e293b"/>
        <!-- Target & Yardage Grid -->
        ${ringMarkup}
        ${latGridMarkup}
        <g clip-path="url(#${uid}_clip)">
          ${ellipseMarkup}
          ${dotsMarkup}
          ${meanCrosshair}
          ${decadeMarkup}
        </g>
        <!-- Left / Right orientation markers -->
        <text x="${padL + 4}" y="${padT - 5}" fill="#64748b" font-size="8" font-weight="700">LEFT</text>
        <text x="${w - padR - 4}" y="${padT - 5}" text-anchor="end" fill="#64748b" font-size="8" font-weight="700">RIGHT</text>
      </svg>
    `;
  }

  /**
   * 6. Multi-Session Trend Sparkline Area + Line Chart SVG.
   * Accepts output of `swingDb.getSessionTrends()`.
   */
  function renderTrendSparkline(trends, metricKey = 'avgScore', opts = {}) {
    const w = Math.max(160, Number(opts.width) || 320);
    const h = Math.max(64, Number(opts.height) || 104);

    const defaultsByMetric = {
      avgScore: { color: COLORS.green, digits: 0, unit: '', signed: false, label: 'Score' },
      avgSmash: { color: COLORS.cyan, digits: 2, unit: '', signed: false, label: 'Smash' },
      avgCarry: { color: COLORS.cyan, digits: 0, unit: 'y', signed: false, label: 'Carry' },
      avgSg: { color: COLORS.green, digits: 2, unit: '', signed: true, label: 'SG' },
      faultPct: { color: COLORS.yellow, digits: 0, unit: '%', signed: false, label: 'Fault %' },
    };
    const meta = defaultsByMetric[metricKey] || { color: COLORS.cyan, digits: 1, unit: '', signed: false, label: metricKey };
    const color = opts.color || meta.color;
    const digits = typeof opts.digits === 'number' ? opts.digits : meta.digits;
    const unit = opts.unit !== undefined ? opts.unit : meta.unit;
    const signed = opts.signed !== undefined ? Boolean(opts.signed) : meta.signed;

    const valid = (Array.isArray(trends) ? trends : [])
      .filter((row) => row && typeof row[metricKey] === 'number' && Number.isFinite(row[metricKey]));

    if (valid.length < 2) {
      return `
        <svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" class="trend-svg" aria-label="Session trend sparkline">
          <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="8" fill="#0b1120" stroke="#1e293b"/>
          <text x="${(w / 2).toFixed(1)}" y="${(h / 2 + 4).toFixed(1)}" text-anchor="middle" fill="#64748b" font-size="11" font-weight="600">Log 2+ sessions to view trend</text>
        </svg>
      `;
    }

    const fmtVal = (v) => {
      const prefix = signed && v > 0 ? '+' : '';
      return `${prefix}${v.toFixed(digits)}${unit}`;
    };

    const vals = valid.map((r) => r[metricKey]);
    const rawMin = Math.min(...vals);
    const rawMax = Math.max(...vals);
    const span = rawMax - rawMin;
    const padVal = span < 1e-6 ? Math.max(0.1, Math.abs(rawMax) * 0.1 || 1) : span * 0.14;
    const yMin = rawMin - padVal;
    const yMax = rawMax + padVal;
    const ySpan = Math.max(1e-6, yMax - yMin);

    const padL = 36;
    const padR = 44;
    const padT = 14;
    const padB = 18;
    const plotW = Math.max(40, w - padL - padR);
    const plotH = Math.max(24, h - padT - padB);

    const toX = (idx) => padL + (idx / Math.max(1, valid.length - 1)) * plotW;
    const toY = (v) => padT + ((yMax - v) / ySpan) * plotH;

    const coords = valid.map((row, i) => ({
      x: toX(i),
      y: toY(row[metricKey]),
      val: row[metricKey],
      date: row.date || `#${i + 1}`,
      n: row.n ?? null,
    }));

    const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
    const baseY = padT + plotH;
    const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baseY.toFixed(1)} L ${coords[0].x.toFixed(1)} ${baseY.toFixed(1)} Z`;

    const last = coords[coords.length - 1];
    const uid = `sp_${Math.random().toString(36).slice(2, 7)}`;

    const dots = coords.map((c, i) => {
      const isLast = i === coords.length - 1;
      const tip = `${c.date}${c.n !== null ? ` (${c.n} shots)` : ''}: ${fmtVal(c.val)}`;
      return `
        <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${isLast ? 4 : 2.6}"
                fill="${isLast ? color : '#e2e8f0'}" stroke="#0b0f17" stroke-width="${isLast ? 1.5 : 1}">
          <title>${escXml(tip)}</title>
        </circle>
      `;
    }).join('');

    const fmtDate = (d) => (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d) ? d.slice(5) : String(d || ''));
    const firstDate = fmtDate(coords[0].date);
    const lastDate = fmtDate(last.date);

    return `
      <svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" class="trend-svg" aria-label="Session trend sparkline">
        <defs>
          <linearGradient id="${uid}_area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${color}" stop-opacity="0.32"/>
            <stop offset="100%" stop-color="${color}" stop-opacity="0.02"/>
          </linearGradient>
        </defs>
        <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="8" fill="#0b1120" stroke="#1e293b"/>
        <!-- Min / Max reference lines -->
        <line x1="${padL}" y1="${toY(rawMax).toFixed(1)}" x2="${padL + plotW}" y2="${toY(rawMax).toFixed(1)}" stroke="#1e293b" stroke-dasharray="3 3"/>
        <text x="${padL - 5}" y="${(toY(rawMax) + 3).toFixed(1)}" text-anchor="end" fill="#64748b" font-size="8" font-family="ui-monospace, Menlo, Consolas, monospace">${escXml(fmtVal(rawMax))}</text>
        ${span >= 1e-6 ? `
          <line x1="${padL}" y1="${toY(rawMin).toFixed(1)}" x2="${padL + plotW}" y2="${toY(rawMin).toFixed(1)}" stroke="#1e293b" stroke-dasharray="3 3"/>
          <text x="${padL - 5}" y="${(toY(rawMin) + 3).toFixed(1)}" text-anchor="end" fill="#64748b" font-size="8" font-family="ui-monospace, Menlo, Consolas, monospace">${escXml(fmtVal(rawMin))}</text>
        ` : ''}

        <!-- Area + Line -->
        <path d="${areaPath}" fill="url(#${uid}_area)"/>
        <path d="${linePath}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>

        <!-- Latest callout glow + dots -->
        <circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="8" fill="${color}" opacity="0.24"/>
        ${dots}
        <text x="${(last.x + 8).toFixed(1)}" y="${(last.y + 3.5).toFixed(1)}" fill="${color}" font-size="10" font-weight="800" font-family="ui-monospace, Menlo, Consolas, monospace">${escXml(fmtVal(last.val))}</text>

        <!-- Date range labels -->
        <text x="${padL}" y="${h - 4}" fill="#475569" font-size="8" font-family="ui-monospace, Menlo, Consolas, monospace">${escXml(firstDate)}</text>
        <text x="${padL + plotW}" y="${h - 4}" text-anchor="end" fill="#475569" font-size="8" font-family="ui-monospace, Menlo, Consolas, monospace">${escXml(lastDate)}</text>
      </svg>
    `;
  }

  const api = {
    gradeColor,
    renderShotShapeIcon,
    renderSideTrajectory,
    renderClubfaceMap,
    usesWedgeDesign,
    renderDPlaneDiagram,
    renderDispersionPlot,
    renderTrendSparkline,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (typeof root !== 'undefined' && root) {
    root.ShotLabSVG = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
