/**
 * ShotLab 05 Game Lab Controller (UMD module).
 * Orchestrates Track A (ShotLab Links 3D WebGL + 2.5D Fallback, Solo/CTP/Family Scramble),
 * Track B (Unreal 5.8/5.9 MCP Bridge & OpenConnect :921 Receiver), and
 * Track C (GSPro OPCD Neighborhood Prep & Validated Snippet Generator).
 */
(function (root) {
  'use strict';

  const OPCD_STAGES = [
    { id: 'lidar_dem', label: '1. LiDAR LAS & EPSG Alignment', detail: 'USGS 3DEP 1m LiDAR + LAStools LAScatalog + EPSG projection match' },
    { id: 'osm_splines', label: '2. OpenStreetMap Course Splines', detail: 'Trace tees, fairways, bunkers, greens, carts, and water hazards' },
    { id: 'terrain_sculpt', label: '3. OPCD Terrain & Green Contours', detail: 'Blender smoothing + stimp slope audit (< 3.5% pin zones)' },
    { id: 'unity_materials', label: '4. Unity URP Assets & Flora', detail: 'Coastal cypress / Bay oaks, bunker lip shaders & water planes' },
    { id: 'gspro_package', label: '5. GSPro .gsp Build & Pin Sets', detail: 'Sunday/Tour pins + flyovers + verify in Drills Hub courses list' },
  ];

  const VALID_OPCD_IDS = new Set(OPCD_STAGES.map((s) => s.id));
  const VALID_CATEGORIES = new Set([
    'drills-playground', 'short-par3', 'kids-asleep-almost', 'forgiving-scoring',
    'bucket-majors', 'links-dunes', 'mountain-desert', 'fantasy-group',
  ]);

  const WINDSOR_DRAFT_PRESET = {
    id: 'windsor_golf_club_ca_opcd_gsp',
    name: 'Windsor Golf Club',
    location: 'Windsor, CA',
    designer: 'Fred Bliss (original) / ShotLab-OPCD',
    difficulty: 'moderate',
    holes: 18,
    par: 72,
    altitudeFt: 105,
    tees: { black: 6599, white: 5595, green: 0, red: 5026, junior: 0, par3: 751 },
    holeRange: '160-547y',
    categories: ['forgiving-scoring', 'drills-playground'],
    bestFor: ['Sonoma Oak Tee Windows', 'Wedge Matrix Prep', 'Forced-Carry Par 3s'],
    drillNote: 'Windsor Golf Club (Windsor, CA) OPCD v4 build pairing Fred Bliss Sonoma oak corridors with validated green contours.',
    recommendedDrills: ['driver-startline-fairway-challenge', 'wedge-clock-matrix-calibration'],
    cliPackPath: 'courses/windsor_golf_club',
  };

  const WOODCREEK_DRAFT_PRESET = {
    id: 'woodcreek_golf_club_ca_opcd_gsp',
    name: 'Woodcreek Golf Club',
    location: 'Roseville, CA',
    designer: 'Robert Muir Graves (original) / ShotLab-OPCD',
    difficulty: 'moderate',
    holes: 18,
    par: 72,
    altitudeFt: 125,
    tees: { gold: 6518, blue: 6041, white: 5483, red: 4739, junior: 3750, par3: 2300 },
    holeRange: '133-552y',
    categories: ['forgiving-scoring', 'drills-playground'],
    bestFor: ['Oak Wetlands Corridors', 'Wedge Matrix Prep', 'Creekside Par 4s'],
    drillNote: 'Woodcreek Golf Club (Roseville, CA) OPCD v4 build pairing Robert Muir Graves oak-lined wetlands with validated green contours.',
    recommendedDrills: ['driver-startline-fairway-challenge', 'wedge-clock-matrix-calibration'],
    cliPackPath: 'courses/woodcreek_golf_club',
  };

  const MORGAN_CREEK_DRAFT_PRESET = {
    id: 'morgan_creek_golf_club_ca_opcd_gsp',
    name: 'Morgan Creek Golf Club',
    location: 'Roseville, CA',
    designer: 'Kyle Phillips (original) / ShotLab-OPCD',
    difficulty: 'challenging',
    holes: 18,
    par: 72,
    altitudeFt: 165,
    tees: { black: 6893, gold: 6557, blue: 6163, white: 5441, green: 5309, junior: 3950, par3: 2550 },
    holeRange: '167-569y',
    categories: ['bucket-majors', 'drills-playground'],
    bestFor: ['Kyle Phillips Strategic Bunkers', 'Sierra Foothill Wind Control', 'Wedge Matrix Prep'],
    drillNote: 'Morgan Creek Golf Club (Roseville, CA) OPCD v4 build pairing Kyle Phillips foothill corridors and ponds with validated green contours.',
    recommendedDrills: ['driver-startline-fairway-challenge', 'wedge-clock-matrix-calibration'],
    cliPackPath: 'courses/morgan_creek_golf_club',
  };

  function matchDraftPreset(rawName) {
    if (/^windsor golf club$/i.test(rawName)) return WINDSOR_DRAFT_PRESET;
    if (/^woodcreek golf club$/i.test(rawName)) return WOODCREEK_DRAFT_PRESET;
    if (/^morgan creek golf club$/i.test(rawName)) return MORGAN_CREEK_DRAFT_PRESET;
    return null;
  }

  function createGameLabController(deps = {}) {
    const {
      $,
      esc,
      api = {},
      getState = () => null,
      openDrawerWithDrill = () => {},
      showToast = () => {},
      golfGameStore = null,
      shotDwellMs = null,
      onAim = () => {},
      isRoutingHeld = () => false, // the Start screen routes for its highlighted tile while it is up
    } = deps;

    let activeTrack = 'links';
    let rendererMode = '3d';
    let cameraMode = 'tee';
    let showMinimap = true;
    let greenGridOverride = null;
    let flyoverActive = false;
    let minimapAimTarget = null;
    let lastMinimapTransform = null;
    let scorecardCollapsed = false;
    let opcdStage = 'lidar_dem';
    let opcdCompleted = [];
    let selectedCourseId = null;
    let courseCategory = 'ALL';
    let courseQuery = '';
    let unrealPingStatus = null;
    let unrealPingError = '';
    let unrealLastShotMsg = '';
    let savedRounds = [];
    let roundsLoaded = false;
    let linksAnimRaf = null;
    let linksAnimFlightRef = null;
    let flight3dActive = false;
    let links3d = null;
    let loadedHoleKey3d = null;
    let animatedFlightRef3d = null;
    let lastPushedRouting = null;
    let resizeObserver = null;
    let resizeWindowHandler = null;
    let keydownHandler = null;
    let resizeTimer = null;
    let ctpAdvanceTimer = null;
    // "Last shot": the record on the card, the one still in the air, and any replay in progress.
    let lastShotCard = null;
    let shownShot = null;
    let pendingShot = null;
    let replaying = false;
    let replayKey = '';
    let replay2dRaf = null;
    let replay2dTimer = null;
    let flightDone = null; // completion of the 3D flight in the air
    const handledShotIds = new Set();
    const unscoredShotIds = new Set(); // balls the game ignored (hole already over): Undo leaves the game alone
    let syncedFromStudio = false;
    let initialized = false;

    const TEE_COLOR_FALLBACKS = {
      black: '#1e293b',
      copper: '#d97706',
      gold: '#f59e0b',
      blue: '#3b82f6',
      white: '#f8fafc',
      green: '#22c55e',
      jade: '#14b8a6',
      red: '#ef4444',
      back: '#1e293b',
      middle: '#f8fafc',
      forward: '#ef4444',
      kid: '#00e5ff',
    };

    const TEE_ALIASES = {
      back: ['black', 'gold', 'copper'],
      black: ['gold', 'copper', 'back'],
      copper: ['gold', 'blue', 'black', 'back'],
      gold: ['copper', 'black', 'back'],
      blue: ['back', 'black', 'gold', 'copper'],
      middle: ['white', 'gold'],
      white: ['middle'],
      forward: ['red', 'green', 'jade'],
      red: ['jade', 'green', 'forward'],
      green: ['jade', 'red', 'forward'],
      jade: ['red', 'green', 'forward'],
    };

    const getShortGameApi = () => (typeof window !== 'undefined' ? window.ShotLabShortGame : root.ShotLabShortGame);
    const getGolfGameApi = () => (typeof window !== 'undefined' ? window.ShotLabGolfGame : root.ShotLabGolfGame);
    const getLinks3DApi = () => (typeof window !== 'undefined' ? window.ShotLabLinks3D : root.ShotLabLinks3D);
    const getLastShotApi = () => (typeof window !== 'undefined' ? window.ShotLabLastShot : root.ShotLabLastShot);
    const dwellMs = () => {
      const ms = Number(shotDwellMs ?? getLastShotApi()?.DWELL_MS ?? 0);
      return Number.isFinite(ms) && ms > 0 ? ms : 0;
    };

    /** What the card must not cover, as 0..1 of the course view. */
    function sightPoints() {
      const cvs3d = $('links-3d-canvas');
      const cvs2d = $('links-canvas');
      const use3d = rendererMode === '3d' && Boolean(links3d?.isMounted?.() && links3d.getSightPoints);
      const cvs = use3d ? cvs3d : cvs2d;
      const wrap = cvs?.parentElement;
      if (!wrap?.clientWidth || !wrap.clientHeight) return [];
      const points = use3d
        ? links3d.getSightPoints()
        : getGolfGameApi()?.getHoleSightPoints?.(golfGameStore?.state, cvs.clientWidth, cvs.clientHeight) || [];
      return points.map((p) => ({
        kind: p.kind,
        x: (cvs.offsetLeft + p.x * cvs.clientWidth) / wrap.clientWidth,
        y: (cvs.offsetTop + p.y * cvs.clientHeight) / wrap.clientHeight,
      }));
    }

    /** A flyover or hole reload drops a flight without finishing it; finish it here so nothing stays stuck. */
    function settleDroppedFlight() {
      if (!flight3dActive || !flightDone || links3d?.isFlightActive?.() !== false) return;
      flightDone();
    }

    function ensureLastShotCard() {
      if (lastShotCard) return lastShotCard;
      const CardApi = typeof window !== 'undefined' ? window.ShotLabLastShotCard : root.ShotLabLastShotCard;
      const wrap = ($('links-3d-canvas') || $('links-canvas'))?.parentElement;
      if (!CardApi || !wrap) return null;
      const GG = getGolfGameApi();
      lastShotCard = CardApi.createLastShotCard({
        container: wrap,
        onReplay: () => toggleReplay(),
        env: { heightFt: GG?.getHoleTerrainHeightFt, lieAt: GG?.classifyLandingLie, sightPoints },
      });
      return lastShotCard;
    }

    /** Keep the card on the newest shot that has finished; `rec` is the store's latest recorded shot. */
    function noteShot(rec) {
      if (!rec) {
        shownShot = null;
        pendingShot = null;
        cancelReplay();
        return;
      }
      if (rec === pendingShot || rec === shownShot) return;
      cancelReplay();
      // A newer shot before the last one finished: that one counts as finished now.
      if (pendingShot) shownShot = pendingShot;
      pendingShot = rec;
    }

    function commitShot(rec) {
      if (!rec || pendingShot !== rec) return;
      shownShot = rec;
      pendingShot = null;
    }

    function renderLastShotCard() {
      const LS = getLastShotApi();
      const card = LS ? ensureLastShotCard() : null;
      if (!card) return;
      const gs = golfGameStore?.state;
      if (!shownShot || !gs) {
        card.render(null);
        return;
      }
      const inFlight = Boolean(pendingShot && (flight3dActive || linksAnimRaf));
      const holding = Boolean(ctpAdvanceTimer || links3d?.isDwelling?.());
      const phase = inFlight ? 'flight' : holding ? 'dwell' : 'ready';
      card.render({
        shot: shownShot,
        phase,
        replaying,
        model: LS.buildCard(shownShot, LS.turnFromState(gs), phase, pendingShot),
      });
    }

    function stop2dReplay() {
      if (replay2dRaf !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(replay2dRaf);
      if (replay2dTimer !== null) clearTimeout(replay2dTimer);
      replay2dRaf = null;
      replay2dTimer = null;
    }

    function endReplay() {
      replaying = false;
      replayKey = '';
      renderLastShotCard();
    }

    function cancelReplay() {
      if (!replaying) return false;
      const was2d = replay2dRaf !== null || replay2dTimer !== null;
      stop2dReplay();
      links3d?.cancelReplay?.();
      if (was2d) getGolfGameApi()?.renderGolfHoleCanvas?.($('links-canvas'), golfGameStore?.state, 1.0);
      endReplay();
      return true;
    }

    /** 2.5D fallback: draw the recorded hole and flight, then put the current turn back. */
    function replay2d(rec) {
      const GG = getGolfGameApi();
      const cvs = $('links-canvas');
      if (!GG || !cvs) return false;
      const view = {
        ...golfGameStore.state,
        courseId: rec.courseId,
        holeIdx: rec.holeIdx,
        lastFlight: rec.flight,
        ghostFlight: null,
        ballPos: rec.flight.to,
        lie: rec.flight.lie,
      };
      const finish = () => {
        replay2dTimer = null;
        GG.renderGolfHoleCanvas(cvs, golfGameStore?.state, 1.0);
        endReplay();
      };
      const hold = () => {
        GG.renderGolfHoleCanvas(cvs, view, 1.0);
        replay2dTimer = setTimeout(finish, 2500);
      };
      if (typeof requestAnimationFrame !== 'function') {
        hold();
        return true;
      }
      let t0 = null;
      const step = (now) => {
        if (t0 === null) t0 = now;
        const p = Math.min(1, Math.max(0.06, (now - t0) / 1600));
        GG.renderGolfHoleCanvas(cvs, view, p);
        replay2dRaf = null;
        if (p < 1) replay2dRaf = requestAnimationFrame(step);
        else hold();
      };
      replay2dRaf = requestAnimationFrame(step);
      return true;
    }

    function startReplay() {
      if (!golfGameStore || activeTrack !== 'links' || replaying || flight3dActive || linksAnimRaf) return false;
      // Closest-to-Pin waiting to move on: do that first, so the replay returns to the current turn.
      if (ctpAdvanceTimer) {
        clearTimeout(ctpAdvanceTimer);
        ctpAdvanceTimer = null;
        golfGameStore.advanceCtpHole?.();
        renderLinks(getState(), false);
      }
      const rec = golfGameStore.state.lastShot;
      const LS = getLastShotApi();
      if (!rec || !LS) return false;
      if (flyoverActive) toggleFlyover();
      replaying = true;
      replayKey = LS.turnKey(golfGameStore.state);
      const use3d = rendererMode === '3d' && Boolean(links3d?.isMounted?.() && links3d.replayFlight);
      const started = use3d ? Boolean(links3d.replayFlight(rec, () => endReplay())) : replay2d(rec);
      if (!started) {
        endReplay();
        return false;
      }
      renderLastShotCard();
      return true;
    }

    function toggleReplay() {
      return replaying ? (cancelReplay(), false) : startReplay();
    }

    /** What the hole plays from this tee, where that differs from the card (a tee moved out of water). */
    function playedYardage(GG, hole, preset) {
      const played = Number(GG?.getPlayedYardage?.(hole, typeof preset === 'string' ? preset : preset?.id));
      return played > 0 ? played : resolveHoleYardage(GG, hole, preset);
    }

    function resolveHoleYardage(GG, hole, preset) {
      if (!hole) return 0;
      const presetId = typeof preset === 'string' ? preset : (preset?.id || 'back');
      if (GG && typeof GG.getHoleYardage === 'function') {
        const y = Number(GG.getHoleYardage(hole, presetId));
        if (Number.isFinite(y) && y > 0) return Math.round(y);
      }
      const scale = typeof preset === 'object' && Number.isFinite(Number(preset?.scale))
        ? Number(preset.scale)
        : (GG?.TEE_PRESETS?.[presetId]?.scale ?? 1.0);
      return Math.round((Number(hole.yds) || 0) * scale);
    }

    function getCourseTeePresets(GG, courseId, activeHoles) {
      const holes = Array.isArray(activeHoles) ? activeHoles : [];
      let raw = null;
      if (GG && typeof GG.getTeePresets === 'function') {
        const res = GG.getTeePresets(courseId);
        if (Array.isArray(res) && res.length) raw = res;
      }
      if (!raw) {
        const dict = GG?.TEE_PRESETS || {
          back: { id: 'back', label: 'Back (100%)', shortLabel: 'Back', scale: 1.0 },
          middle: { id: 'middle', label: 'Middle (85%)', shortLabel: 'Mid', scale: 0.85 },
          forward: { id: 'forward', label: 'Forward (65%)', shortLabel: 'Fwd', scale: 0.65 },
          kid: { id: 'kid', label: 'Kid 4–5 (40%)', shortLabel: 'Kid', scale: 0.40 },
        };
        raw = Object.values(dict);
      }
      return raw.map((p) => {
        const id = String(p.id || 'back');
        const scale = Number.isFinite(Number(p.scale)) ? Number(p.scale) : 1.0;
        const computedYds = holes.reduce((acc, h) => acc + resolveHoleYardage(GG, h, { id, scale }), 0);
        const totalYds = holes.length === 9 && computedYds > 0
          ? computedYds
          : (Number.isFinite(Number(p.totalYds)) && Number(p.totalYds) > 0 ? Math.round(Number(p.totalYds)) : computedYds);
        const shortLabel = p.shortLabel || String(p.label || id).split(/\s*[·(]/)[0].trim() || id;
        return {
          id,
          label: String(p.label || shortLabel),
          shortLabel,
          color: p.color || TEE_COLOR_FALLBACKS[id] || '#f8fafc',
          totalYds,
          rating: Number.isFinite(Number(p.rating)) ? Number(p.rating) : null,
          slope: Number.isFinite(Number(p.slope)) ? Number(p.slope) : null,
          scale,
        };
      });
    }

    function findActiveTeePreset(presets, teeId) {
      if (!Array.isArray(presets) || !presets.length) {
        return { id: teeId || 'back', label: 'Back', shortLabel: 'Back', color: '#f59e0b', totalYds: 0, rating: null, slope: null, scale: 1.0 };
      }
      const exact = presets.find((p) => p.id === teeId);
      if (exact) return exact;
      const alias = TEE_ALIASES[teeId];
      if (Array.isArray(alias)) {
        for (const cand of alias) {
          const mapped = presets.find((p) => p.id === cand);
          if (mapped) return mapped;
        }
      } else if (alias) {
        const mapped = presets.find((p) => p.id === alias);
        if (mapped) return mapped;
      }
      return presets[0];
    }

    function formatTeeOptionLabel(preset) {
      if (!preset) return 'Back';
      if (preset.id === 'kid') {
        return preset.label.includes('40%') ? preset.label : `${preset.label} (40%)`;
      }
      if (preset.totalYds > 0) {
        const cleanBase = preset.label.replace(/\s*·\s*[\d,]+y\b/i, '').trim();
        return `${cleanBase} · ${preset.totalYds.toLocaleString()}y`;
      }
      return preset.label;
    }

    function stop2dLinksAnim() {
      if (linksAnimRaf) {
        if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(linksAnimRaf);
        linksAnimRaf = null;
      }
    }

    function stopLinksAnim() {
      cancelReplay();
      stop2dLinksAnim();
      if (ctpAdvanceTimer) {
        clearTimeout(ctpAdvanceTimer);
        ctpAdvanceTimer = null;
      }
      flight3dActive = false;
      flyoverActive = false;
      links3d?.cancelAnimations?.();
    }

    function scheduleCtpAdvance(isWaterShot) {
      if (ctpAdvanceTimer) {
        clearTimeout(ctpAdvanceTimer);
        ctpAdvanceTimer = null;
      }
      const reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      if (typeof requestAnimationFrame !== 'function' || (reducedMotion && !dwellMs())) {
        golfGameStore?.advanceCtpHole?.();
        renderLinks(getState(), false);
        return;
      }
      ctpAdvanceTimer = setTimeout(() => {
        ctpAdvanceTimer = null;
        if (activeTrack === 'links') {
          golfGameStore?.advanceCtpHole?.();
          renderLinks(getState(), false);
        }
      }, Math.max(isWaterShot ? 650 : 550, dwellMs()));
    }

    function dispose3D() {
      cancelReplay();
      flight3dActive = false;
      flyoverActive = false;
      if (links3d) {
        try { links3d.dispose(); } catch {}
        links3d = null;
      }
      loadedHoleKey3d = null;
      animatedFlightRef3d = null;
    }

    function isArcadeRouting(gs, course) {
      const gm = gs?.gameMode || 'solo';
      const activeC = course || getGolfGameApi()?.COURSES?.[gs?.courseId || 'shotlab_links'];
      return gm === 'ctp' || gm === 'scramble' || Boolean(activeC?.isStadiumCourse);
    }

    function getHoleKey2d(gs, hole) {
      return `${gs?.courseId || 'shotlab_links'}:${hole?.id || ''}`;
    }

    function getHoleKey3d(gs, hole) {
      return `${gs?.courseId || 'shotlab_links'}:${hole?.id || ''}:${gs?.pinPreset || 'standard'}:${gs?.windPreset || 'course'}`;
    }

    function syncRoutingMode(snap = getState()) {
      if (snap?.kidsMode || isRoutingHeld()) return;
      const gs = golfGameStore?.state;
      const desired = (activeTrack === 'links' && isArcadeRouting(gs))
        ? 'gamelab_arcade'
        : 'gamelab_solo';
      const authMode = typeof snap?.shotRoutingMode === 'string' ? snap.shotRoutingMode : null;
      if (desired !== lastPushedRouting || (authMode !== null && authMode !== desired)) {
        lastPushedRouting = desired;
        api.setShotRoutingMode?.(desired);
      }
    }

    function onLeaveMode() {
      if (resizeTimer) {
        clearTimeout(resizeTimer);
        resizeTimer = null;
      }
      stopLinksAnim();
      dispose3D();
      const authMode = getState()?.shotRoutingMode;
      if (isRoutingHeld()) return;
      if ((lastPushedRouting && lastPushedRouting !== 'practice') || (authMode && authMode !== 'practice' && authMode !== 'kids')) {
        lastPushedRouting = 'practice';
        if (!getState()?.kidsMode) {
          api.setShotRoutingMode?.('practice');
        }
      }
    }

    function destroy() {
      onLeaveMode();
      lastShotCard?.dispose();
      lastShotCard = null;
      if (resizeObserver) {
        try { resizeObserver.disconnect(); } catch {}
        resizeObserver = null;
      }
      if (resizeWindowHandler && typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('resize', resizeWindowHandler);
        resizeWindowHandler = null;
      }
      if (keydownHandler) {
        if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
          window.removeEventListener('keydown', keydownHandler, true);
        } else if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
          document.removeEventListener('keydown', keydownHandler, true);
        }
        keydownHandler = null;
      }
      initialized = false;
    }

    function renderMinimap(hole, gs) {
      const cvs = $('gl-minimap-canvas');
      if (!cvs || !hole || !gs || typeof cvs.getContext !== 'function') return false;
      const ctx = cvs.getContext('2d');
      if (!ctx) return false;
      const GG = getGolfGameApi();

      const W = Number(cvs.width) || 136;
      const H = Number(cvs.height) || 216;
      ctx.save?.();
      if (typeof ctx.setTransform === 'function') ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const isSonoma = hole.theme === 'sonoma_oak';
      const bgGrad = typeof ctx.createLinearGradient === 'function'
        ? ctx.createLinearGradient(0, 0, 0, H)
        : null;
      if (bgGrad) {
        bgGrad.addColorStop(0, isSonoma ? '#1c3221' : '#0c2334');
        bgGrad.addColorStop(1, isSonoma ? '#112217' : '#0a1c28');
        ctx.fillStyle = bgGrad;
      } else {
        ctx.fillStyle = isSonoma ? '#172b1c' : '#0b2030';
      }
      ctx.fillRect(0, 0, W, H);

      // Compute clean bounding box covering tees, green, fairways, bunkers, ball, and nearby landmarks
      let minX = -32;
      let maxX = 32;
      let minY = -14;
      let maxY = (Number(hole.yds) || 150) + 22;

      const expand = (px, py, pad = 12) => {
        if (!Number.isFinite(px) || !Number.isFinite(py)) return;
        minX = Math.min(minX, px - pad);
        maxX = Math.max(maxX, px + pad);
        minY = Math.min(minY, py - pad);
        maxY = Math.max(maxY, py + pad);
      };
      if (hole.green) {
        expand(hole.green.cx, hole.green.cy, Math.max(hole.green.rx || 14, hole.green.ry || 14) + 8);
      }
      for (const fw of hole.fairways || []) {
        expand(fw.cx, fw.cy, Math.max(fw.rx || 16, fw.ry || 30) + 6);
      }
      for (const b of hole.bunkers || []) {
        expand(b.cx, b.cy, Math.max(b.rx || 5, b.ry || 5) + 6);
      }
      if (gs.ballPos) expand(gs.ballPos.x, gs.ballPos.y, 10);

      const teeOrigins = GG && typeof GG.getAllTeeOrigins === 'function'
        ? (GG.getAllTeeOrigins(hole) || [])
        : [];
      for (const t of teeOrigins) {
        if (t) expand(Number(t.x) || 0, Number(t.y) || 0, 10);
      }

      const landmarks = Array.isArray(hole.landmarks) ? hole.landmarks : [];
      const maxLmY = (Number(hole.yds) || 300) + 95;
      for (const lm of landmarks) {
        if (!lm) continue;
        const pts = [];
        if (lm.x != null && lm.y != null) pts.push([Number(lm.x), Number(lm.y)]);
        if (lm.x1 != null && lm.y1 != null) pts.push([Number(lm.x1), Number(lm.y1)]);
        if (lm.x2 != null && lm.y2 != null) pts.push([Number(lm.x2), Number(lm.y2)]);
        for (const [lx, ly] of pts) {
          if (Number.isFinite(lx) && Number.isFinite(ly) && Math.abs(lx) <= 130 && ly >= -45 && ly <= maxLmY) {
            expand(lx, ly, 12);
          }
        }
      }

      const padX = 11;
      const topPad = 24;
      const botPad = 18;
      const usableW = Math.max(20, W - padX * 2);
      const usableH = Math.max(20, H - topPad - botPad);
      const worldW = Math.max(40, maxX - minX);
      const worldH = Math.max(60, maxY - minY);
      const scale = Math.min(usableW / worldW, usableH / worldH);
      const midWorldX = (minX + maxX) * 0.5;
      const midWorldY = (minY + maxY) * 0.5;
      const cxPx = W * 0.5;
      const cyPx = topPad + usableH * 0.5;

      const mapX = (wx) => cxPx + (wx - midWorldX) * scale;
      const mapY = (wy) => cyPx - (wy - midWorldY) * scale;
      const holeKey = `${gs.courseId || 'shotlab_links'}:${hole.id}`;
      lastMinimapTransform = {
        holeKey,
        W,
        H,
        mapX,
        mapY,
        invX: (px) => midWorldX + (px - cxPx) / scale,
        invY: (py) => midWorldY - (py - cyPx) / scale,
      };

      // Native grass / oak brush / riparian creek ravine zones (subtle underlay)
      for (const nz of hole.nativeZones || []) {
        if (!nz) continue;
        const nx0 = nz.xMin != null ? Number(nz.xMin) : minX;
        const nx1 = nz.xMax != null ? Number(nz.xMax) : maxX;
        const ny0 = nz.yMin != null ? Number(nz.yMin) : minY;
        const ny1 = nz.yMax != null ? Number(nz.yMax) : maxY;
        const px0 = mapX(nx0);
        const px1 = mapX(nx1);
        const py0 = mapY(ny1);
        const py1 = mapY(ny0);
        const rx = Math.min(px0, px1);
        const ry = Math.min(py0, py1);
        const rw = Math.max(2, Math.abs(px1 - px0));
        const rh = Math.max(2, Math.abs(py1 - py0));
        ctx.fillStyle = nz.kind === 'riparian_creek'
          ? 'rgba(38, 66, 36, 0.76)'
          : (nz.kind === 'oak_brush' ? 'rgba(62, 84, 42, 0.56)' : 'rgba(104, 112, 54, 0.44)');
        ctx.fillRect(rx, ry, rw, rh);
        if (nz.kind === 'riparian_creek') {
          ctx.strokeStyle = 'rgba(22, 130, 160, 0.55)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          if (rh >= rw) {
            ctx.moveTo(rx + rw * 0.5, ry + 2);
            ctx.lineTo(rx + rw * 0.5, ry + rh - 2);
          } else {
            ctx.moveTo(rx + 2, ry + rh * 0.5);
            ctx.lineTo(rx + rw - 2, ry + rh * 0.5);
          }
          ctx.stroke();
        }
      }

      // Water zones
      const waterBoxes = Array.isArray(hole.waterZones) && hole.waterZones.length
        ? hole.waterZones
        : (hole.waterZone ? [hole.waterZone] : []);
      ctx.fillStyle = isSonoma ? 'rgba(20, 130, 160, 0.52)' : 'rgba(14, 165, 233, 0.46)';
      if (hole.waterType === 'island') {
        const y0 = mapY(maxY - 6);
        const y1 = mapY(Math.max(26, minY + 10));
        ctx.fillRect(padX * 0.5, Math.min(y0, y1), W - padX, Math.abs(y1 - y0));
      } else {
        for (const wz of waterBoxes) {
          const x0 = wz.xMin != null ? wz.xMin : minX;
          const x1 = wz.xMax != null ? wz.xMax : maxX;
          const y0 = wz.yMin != null ? wz.yMin : minY;
          const y1 = wz.yMax != null ? wz.yMax : maxY;
          const px0 = mapX(x0);
          const px1 = mapX(x1);
          const py0 = mapY(y1);
          const py1 = mapY(y0);
          ctx.fillRect(Math.min(px0, px1), Math.min(py0, py1), Math.max(2, Math.abs(px1 - px0)), Math.max(2, Math.abs(py1 - py0)));
        }
      }

      // Fairways
      const drawEllipse = (cx, cy, rx, ry, fillStyle, strokeStyle = null) => {
        const px = mapX(cx);
        const py = mapY(cy);
        const prx = Math.max(2.5, Math.abs(rx) * scale);
        const pry = Math.max(2.5, Math.abs(ry) * scale);
        ctx.beginPath();
        if (typeof ctx.ellipse === 'function') {
          ctx.ellipse(px, py, prx, pry, 0, 0, Math.PI * 2);
        } else {
          ctx.arc(px, py, Math.max(prx, pry), 0, Math.PI * 2);
        }
        ctx.fillStyle = fillStyle;
        ctx.fill();
        if (strokeStyle) {
          ctx.strokeStyle = strokeStyle;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      };

      for (const fw of hole.fairways || []) {
        drawEllipse(fw.cx, fw.cy, fw.rx, fw.ry, isSonoma ? 'rgba(47, 152, 86, 0.88)' : 'rgba(43, 143, 81, 0.86)');
      }

      // Bunkers
      for (const b of hole.bunkers || []) {
        drawEllipse(b.cx, b.cy, b.rx, b.ry, '#e6d3a0', 'rgba(180, 152, 95, 0.8)');
      }

      // Trees (subtle oak/pine canopies)
      ctx.fillStyle = isSonoma ? 'rgba(92, 138, 65, 0.45)' : 'rgba(34, 108, 60, 0.48)';
      for (const t of hole.trees || []) {
        const tx = mapX(Number(t.x) || 0);
        const ty = mapY(Number(t.y) || 0);
        const tr = Math.max(1.8, (Number(t.r) || 2.8) * scale * (t.hero ? 1.3 : 0.9));
        ctx.beginPath();
        ctx.arc(tx, ty, tr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Green & Pin (draw surface at surfaceCx/surfaceCy if Sunday Pin shifted pin)
      if (hole.green) {
        const gSurfX = hole.green.surfaceCx ?? hole.green.cx;
        const gSurfY = hole.green.surfaceCy ?? hole.green.cy;
        drawEllipse(gSurfX, gSurfY, hole.green.rx, hole.green.ry, '#34d399', '#a7f3d0');
        const pinPx = mapX(hole.green.cx);
        const pinPy = mapY(hole.green.cy);
        ctx.beginPath();
        ctx.arc(pinPx, pinPy, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pinPx, pinPy);
        ctx.lineTo(pinPx, pinPy - 9);
        ctx.stroke();
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.moveTo(pinPx, pinPy - 9);
        ctx.lineTo(pinPx + 6, pinPy - 6.8);
        ctx.lineTo(pinPx, pinPy - 4.6);
        ctx.closePath();
        ctx.fill();
      }

      // Landmarks (fences, bridges, silos, barns, clubhouse) with smart twin-silo grouping & clean short labels
      const silos = [];
      const labeledPoints = [];
      for (const lm of landmarks) {
        if (!lm || !lm.type) continue;
        if (lm.type === 'fence' && lm.x1 != null && lm.x2 != null) {
          ctx.strokeStyle = 'rgba(214, 178, 128, 0.75)';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(mapX(Number(lm.x1) || 0), mapY(Number(lm.y1) || 0));
          ctx.lineTo(mapX(Number(lm.x2) || 0), mapY(Number(lm.y2) || 0));
          ctx.stroke();
          continue;
        }
        const lx = Number(lm.x ?? ((Number(lm.x1) + Number(lm.x2)) * 0.5)) || 0;
        const ly = Number(lm.y ?? ((Number(lm.y1) + Number(lm.y2)) * 0.5)) || 0;
        if (Math.abs(lx) > 155 || ly < -55 || ly > (Number(hole.yds) || 350) + 120) continue;
        const px = mapX(lx);
        const py = mapY(ly);
        if (lm.type === 'silo') {
          silos.push({ px, py, lx, ly });
          ctx.fillStyle = '#e2e8f0';
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(px, py, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (lm.type === 'bridge') {
          ctx.fillStyle = '#d97706';
          ctx.fillRect(px - 3.5, py - 2, 7, 4);
          labeledPoints.push({ type: 'bridge', px, py, text: 'Bridge', color: '#fde68a' });
        } else if (lm.type === 'clubhouse') {
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(px - 4.5, py - 3.5, 9, 7);
          labeledPoints.push({ type: 'clubhouse', px, py, text: 'Clubhouse', color: '#fef3c7' });
        } else if (lm.type === 'barn') {
          ctx.fillStyle = '#f87171';
          ctx.fillRect(px - 3.8, py - 3, 7.6, 6);
          labeledPoints.push({ type: 'barn', px, py, text: 'Barn', color: '#fecaca' });
        } else if (lm.type === 'house') {
          ctx.fillStyle = 'rgba(212, 199, 176, 0.72)';
          ctx.fillRect(px - 2.6, py - 2.2, 5.2, 4.4);
        }
      }
      if (silos.length >= 2) {
        const avgX = silos.reduce((a, s) => a + s.px, 0) / silos.length;
        const avgY = silos.reduce((a, s) => a + s.py, 0) / silos.length;
        labeledPoints.push({ type: 'silo', px: avgX, py: avgY, text: `${silos.length} Silos`, color: '#e2e8f0' });
      } else if (silos.length === 1) {
        labeledPoints.push({ type: 'silo', px: silos[0].px, py: silos[0].py, text: 'Silo', color: '#e2e8f0' });
      }

      // Skip 'Barn' text label when '2 Silos' is already shown on the same hole to prevent label collision
      const finalLabels = silos.length >= 2
        ? labeledPoints.filter((lp) => lp.type !== 'barn')
        : labeledPoints;

      if (finalLabels.length) {
        ctx.font = 'bold 8.5px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'center';
        for (const lp of finalLabels.slice(0, 4)) {
          const txt = String(lp.text);
          const pillW = Math.min(W - 8, Math.max(30, Math.round(txt.length * 5.2 + 8)));
          const halfW = pillW * 0.5;
          const minCx = Math.max(22, halfW + 4);
          const maxCx = Math.min(W - 22, W - halfW - 4);
          const tx = maxCx >= minCx ? Math.max(minCx, Math.min(maxCx, lp.px)) : W * 0.5;
          const ty = Math.max(topPad + 6, Math.min(H - 8, lp.py - 5));
          ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
          ctx.fillRect(tx - halfW, ty - 7.5, pillW, 9.5);
          ctx.fillStyle = lp.color;
          ctx.fillText(txt, tx, ty);
        }
      }

      // Tee boxes
      for (const tee of teeOrigins) {
        if (!tee) continue;
        const tx = mapX(Number(tee.x) || 0);
        const ty = mapY(Number(tee.y) || 0);
        ctx.fillStyle = tee.color || TEE_COLOR_FALLBACKS[tee.id] || '#f8fafc';
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.7)';
        ctx.lineWidth = 0.8;
        ctx.fillRect(tx - 3.5, ty - 2, 7, 4);
        ctx.strokeRect(tx - 3.5, ty - 2, 7, 4);
      }

      // Aim line from ballPos
      const ball = gs.ballPos || { x: 0, y: 0 };
      const pinX = hole.green?.cx ?? 0;
      const pinY = hole.green?.cy ?? hole.yds ?? 137;
      if (gs.lie !== 'holed') {
        const rem = Math.max(1, Math.hypot(pinX - ball.x, pinY - ball.y));
        const baseB = (hole.shapeChallenge && gs.lie === 'tee') ? 0 : Math.atan2(pinX - ball.x, pinY - ball.y);
        const aimRad = baseB + ((Number(gs.aimOffsetDeg) || 0) * Math.PI / 180);
        const ax = ball.x + Math.sin(aimRad) * rem;
        const ay = ball.y + Math.cos(aimRad) * rem;
        ctx.save?.();
        ctx.setLineDash?.([3, 3]);
        ctx.strokeStyle = 'rgba(0, 229, 255, 0.72)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(mapX(ball.x), mapY(ball.y));
        ctx.lineTo(mapX(ax), mapY(ay));
        ctx.stroke();
        ctx.restore?.();
      }

      // Last flight trail
      const fl = gs.lastFlight && gs.lastFlight.holeIdx === gs.holeIdx ? gs.lastFlight : null;
      if (fl && fl.from && fl.to) {
        ctx.strokeStyle = fl.outcome === 'water' ? '#fb7185' : '#22d3ee';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        if (Array.isArray(fl.points3d) && fl.points3d.length >= 2) {
          for (let i = 0; i < fl.points3d.length; i += 1) {
            const pt = fl.points3d[i];
            const px = mapX(Number(pt.z) || 0);
            const py = mapY(Number(pt.x) || 0);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
        } else {
          ctx.moveTo(mapX(fl.from.x), mapY(fl.from.y));
          ctx.lineTo(mapX(fl.to.x), mapY(fl.to.y));
        }
        ctx.stroke();
      }

      // Pulsing ball marker
      if (gs.lie !== 'holed') {
        const bx = mapX(ball.x);
        const by = mapY(ball.y);
        ctx.beginPath();
        ctx.arc(bx, by, 5.4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 229, 255, 0.28)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(bx, by, 3.0, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#00e5ff';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Clicked target crosshair reticle & carry distance pill
      if (minimapAimTarget && minimapAimTarget.holeKey === holeKey && gs.lie !== 'holed') {
        const tx = mapX(minimapAimTarget.x);
        const ty = mapY(minimapAimTarget.y);
        ctx.save?.();
        ctx.strokeStyle = '#00e5ff';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(tx, ty, 5.5, 0, Math.PI * 2);
        ctx.moveTo(tx - 8, ty);
        ctx.lineTo(tx - 3, ty);
        ctx.moveTo(tx + 3, ty);
        ctx.lineTo(tx + 8, ty);
        ctx.moveTo(tx, ty - 8);
        ctx.lineTo(tx, ty - 3);
        ctx.moveTo(tx, ty + 3);
        ctx.lineTo(tx, ty + 8);
        ctx.stroke();

        const aimTxt = `Aim ${minimapAimTarget.carryYds}y`;
        ctx.font = 'bold 8.5px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'center';
        const pillW = Math.min(W - 8, Math.max(42, Math.round(aimTxt.length * 5.2 + 8)));
        const pillX = Math.max(pillW * 0.5 + 4, Math.min(W - pillW * 0.5 - 4, tx));
        const pillY = ty < topPad + 18 ? (ty + 15) : (ty - 8);
        ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
        ctx.fillRect(pillX - pillW * 0.5, pillY - 7.5, pillW, 10);
        ctx.strokeStyle = 'rgba(0, 229, 255, 0.65)';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(pillX - pillW * 0.5, pillY - 7.5, pillW, 10);
        ctx.fillStyle = '#67e8f9';
        ctx.fillText(aimTxt, pillX, pillY);
        ctx.restore?.();
      }

      // Top radar header strip
      ctx.fillStyle = 'rgba(6, 12, 24, 0.86)';
      ctx.fillRect(0, 0, W, 19);
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 9.5px ui-monospace, SFMono-Regular, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`H#${hole.num} RADAR`, 7, 13);
      ctx.fillStyle = '#e2e8f0';
      ctx.textAlign = 'right';
      ctx.fillText(`${gs.remainingYds ?? hole.yds}y`, W - 7, 13);

      // Subtle interactive footer hint
      ctx.fillStyle = 'rgba(6, 12, 24, 0.78)';
      ctx.fillRect(0, H - 13, W, 13);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
      ctx.font = '7.5px ui-monospace, SFMono-Regular, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Click map to aim', W * 0.5, H - 4);

      ctx.restore?.();
      return true;
    }

    function renderScorecard(gs, activeCourse, activeHoles, activeTeePreset, GG) {
      const scEl = $('gl-links-scorecard');
      if (!scEl || !Array.isArray(activeHoles) || !activeHoles.length) return;

      const scores = Array.isArray(gs.holeScores) ? gs.holeScores : [];
      const sig = `${gs.courseId || 'shotlab_links'}|${activeTeePreset?.id || 'back'}|${gs.holeIdx}|${scores.join(',')}|${scorecardCollapsed ? 1 : 0}`;
      if (scEl.dataset.sig === sig) return;
      scEl.dataset.sig = sig;

      const is18 = activeHoles.length > 9;
      const frontHoles = activeHoles.slice(0, 9);
      const backHoles = is18 ? activeHoles.slice(9, 18) : [];

      const ydsFor = (h) => resolveHoleYardage(GG, h, activeTeePreset);
      const sumYds = (arr) => arr.reduce((a, h) => a + ydsFor(h), 0);
      const sumPar = (arr) => arr.reduce((a, h) => a + (Number(h.par) || 4), 0);
      const sumScores = (offset, len) => {
        let total = 0;
        let count = 0;
        for (let k = 0; k < len; k += 1) {
          const v = scores[offset + k];
          if (typeof v === 'number') {
            total += v;
            count += 1;
          }
        }
        return count > 0 ? total : null;
      };

      const frontYds = sumYds(frontHoles);
      const backYds = sumYds(backHoles);
      const totYds = frontYds + backYds;
      const frontPar = sumPar(frontHoles);
      const backPar = sumPar(backHoles);
      const totPar = frontPar + backPar;
      const frontScore = sumScores(0, frontHoles.length);
      const backScore = is18 ? sumScores(9, backHoles.length) : null;
      const totScore = sumScores(0, activeHoles.length);

      const doneCount = scores.filter((s) => typeof s === 'number').length;
      const donePar = activeHoles.reduce((a, h, i) => a + (typeof scores[i] === 'number' ? (Number(h.par) || 4) : 0), 0);
      const toPar = totScore !== null ? (totScore - donePar) : null;
      const toParStr = toPar === null ? 'E' : (toPar === 0 ? 'E' : (toPar > 0 ? `+${toPar}` : `${toPar}`));

      const renderScoreCell = (sc, par, isCur) => {
        const curCls = isCur ? ' gl-sc-cur' : '';
        if (typeof sc !== 'number') {
          return `<td class="${curCls}"><span class="dim">—</span></td>`;
        }
        const diff = sc - par;
        const badgeCls = diff <= -2
          ? 'eagle'
          : diff === -1
            ? 'birdie'
            : diff === 0
              ? 'par'
              : diff === 1
                ? 'bogey'
                : 'double';
        return `<td class="${curCls}"><span class="gl-sc-badge ${badgeCls}">${esc(sc)}</span></td>`;
      };

      const renderHoleCols = (arr, offset) => arr.map((h, i) => {
        const idx = offset + i;
        const isCur = idx === gs.holeIdx;
        return `<th class="${isCur ? 'gl-sc-cur' : ''}"><button type="button" class="gl-sc-hole-btn ${isCur ? 'active' : ''}" data-gl-sc-hole="${idx}" title="Jump to Hole #${esc(h.num)}: ${esc(h.name)}">${esc(h.num)}</button></th>`;
      }).join('');

      const renderYdsCols = (arr, offset) => arr.map((h, i) => {
        const isCur = (offset + i) === gs.holeIdx;
        return `<td class="gl-sc-yds ${isCur ? 'gl-sc-cur' : ''}">${esc(ydsFor(h))}</td>`;
      }).join('');

      const renderParCols = (arr, offset) => arr.map((h, i) => {
        const isCur = (offset + i) === gs.holeIdx;
        return `<td class="gl-sc-par ${isCur ? 'gl-sc-cur' : ''}">${esc(h.par)}</td>`;
      }).join('');

      const renderScoreCols = (arr, offset) => arr.map((h, i) => {
        const idx = offset + i;
        return renderScoreCell(scores[idx], Number(h.par) || 4, idx === gs.holeIdx);
      }).join('');

      const ratingSlopeTxt = (activeTeePreset?.rating != null && activeTeePreset?.slope != null)
        ? ` · ${activeTeePreset.rating}/${activeTeePreset.slope}`
        : '';
      const frontSumLbl = /_back9$/.test(activeCourse?.id || '') ? 'IN' : 'OUT';

      scEl.innerHTML = `
        <div class="gl-sc-head">
          <div class="gl-sc-meta">
            <span class="kicker" style="margin:0;">BROADCAST SCORECARD</span>
            <strong>${esc(activeCourse?.name || 'ShotLab Links')}</strong>
            <span class="mono" style="display:inline-flex;align-items:center;gap:5px;color:#cbd5e1;">
              <span class="gl-tee-dot" style="background:${esc(activeTeePreset?.color || '#f59e0b')};"></span>
              ${esc(activeTeePreset?.shortLabel || 'Back')} · ${esc(totYds.toLocaleString())}y${esc(ratingSlopeTxt)}
            </span>
            <span class="badge ${toPar !== null && toPar < 0 ? 'badge-green' : toPar !== null && toPar > 0 ? 'badge-amber' : 'badge-cyan'}">${doneCount ? `Thru ${doneCount} · ${esc(toParStr)}` : `Par ${esc(totPar)}`}</span>
          </div>
          <button type="button" class="btn btn-xs" id="gl-sc-toggle">${scorecardCollapsed ? '▼ Show Scorecard' : '▲ Hide Card'}</button>
        </div>
        ${scorecardCollapsed ? '' : `
          <div class="gl-sc-scroll">
            <table class="gl-sc-table" aria-label="Course broadcast scorecard">
              <thead>
                <tr>
                  <th class="gl-sc-lbl">HOLE</th>
                  ${renderHoleCols(frontHoles, 0)}
                  <th class="gl-sc-sum">${esc(frontSumLbl)}</th>
                  ${is18 ? `${renderHoleCols(backHoles, 9)}<th class="gl-sc-sum">IN</th><th class="gl-sc-sum">TOT</th>` : ''}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td class="gl-sc-lbl">YDS</td>
                  ${renderYdsCols(frontHoles, 0)}
                  <td class="gl-sc-sum">${esc(frontYds.toLocaleString())}</td>
                  ${is18 ? `${renderYdsCols(backHoles, 9)}<td class="gl-sc-sum">${esc(backYds.toLocaleString())}</td><td class="gl-sc-sum tot">${esc(totYds.toLocaleString())}</td>` : ''}
                </tr>
                <tr>
                  <td class="gl-sc-lbl">PAR</td>
                  ${renderParCols(frontHoles, 0)}
                  <td class="gl-sc-sum">${esc(frontPar)}</td>
                  ${is18 ? `${renderParCols(backHoles, 9)}<td class="gl-sc-sum">${esc(backPar)}</td><td class="gl-sc-sum tot">${esc(totPar)}</td>` : ''}
                </tr>
                <tr>
                  <td class="gl-sc-lbl">SCORE</td>
                  ${renderScoreCols(frontHoles, 0)}
                  <td class="gl-sc-sum">${frontScore !== null ? esc(frontScore) : '—'}</td>
                  ${is18 ? `${renderScoreCols(backHoles, 9)}<td class="gl-sc-sum">${backScore !== null ? esc(backScore) : '—'}</td><td class="gl-sc-sum tot">${totScore !== null ? esc(totScore) : '—'}</td>` : ''}
                </tr>
              </tbody>
            </table>
          </div>`}`;

      const toggleBtn = $('gl-sc-toggle');
      if (toggleBtn) {
        toggleBtn.onclick = () => {
          scorecardCollapsed = !scorecardCollapsed;
          renderLinks(getState(), false);
        };
      }
      scEl.querySelectorAll('[data-gl-sc-hole]').forEach((btn) => {
        btn.onclick = () => {
          stopLinksAnim();
          linksAnimFlightRef = null;
          minimapAimTarget = null;
          golfGameStore.loadHole(Number(btn.dataset.glScHole));
          renderLinks(getState(), false);
        };
      });
    }

    function refreshLeaderboard() {
      if (typeof api.getGameLabRounds !== 'function') return;
      Promise.resolve(api.getGameLabRounds())
        .then((res) => {
          roundsLoaded = true;
          savedRounds = Array.isArray(res?.rounds) ? res.rounds : [];
          renderLeaderboard();
        })
        .catch(() => {});
    }

    function renderLeaderboard() {
      const lbEl = $('gl-links-leaderboard');
      if (!lbEl) return;
      lbEl.innerHTML = `
        <span class="kicker">Saved Game Lab Rounds (${savedRounds.length})</span>
        ${savedRounds.length
          ? savedRounds.slice(0, 5).map((r) => {
              const coursePrefix = r.courseName ? `${r.courseName} · ` : '';
              const title = r.mode === 'ctp'
                ? `${coursePrefix}CTP · Best ${r.bestFt ?? '—'}ft (Avg ${r.avgFt ?? '—'}ft)`
                : r.mode === 'scramble'
                  ? `${coursePrefix}Scramble (${(r.players || []).join(' & ') || 'Team'}) · ${r.totalStrokes ?? '—'}/${r.totalPar ?? '—'}`
                  : r.mode === 'match'
                    ? `${coursePrefix}Match vs Ghost · ${r.totalStrokes ?? '—'}/${r.totalPar ?? '—'}`
                    : r.mode === 'skins'
                      ? `${coursePrefix}Skins vs Ghost · ${r.totalStrokes ?? '—'}/${r.totalPar ?? '—'}`
                      : `${coursePrefix}Solo · ${r.totalStrokes ?? '—'}/${r.totalPar ?? '—'}`;
              return `<div style="font-size:10.5px;margin-top:3px;"><strong>${esc(title)}</strong> <span class="dim">${esc(String(r.ts || '').slice(0, 10))}</span></div>`;
            }).join('')
          : '<div class="muted" style="font-size:10.5px;">Click Save Round to store Solo, CTP-10, or Family Scramble cards in <code>gamelab_rounds.json</code>.</div>'}`;
    }

    function updateViewport3DOr2D(hole, gs, animateNewFlight, webglAvail = null) {
      const GG = getGolfGameApi();
      const L3 = getLinks3DApi();
      const cvs3d = $('links-3d-canvas');
      const cvs2d = $('links-canvas');

      const isWebgl = typeof webglAvail === 'boolean'
        ? webglAvail
        : Boolean((links3d && links3d.isMounted()) || (L3 && typeof L3.isWebGLAvailable === 'function' && L3.isWebGLAvailable()));
      const want3d = rendererMode === '3d' && Boolean(cvs3d && L3 && isWebgl);
      if (want3d && cvs3d) {
        stop2dLinksAnim();
        if (cvs2d) cvs2d.style.display = 'none';
        cvs3d.style.display = 'block';
        if (!links3d) {
          links3d = L3.createLinks3DRenderer(cvs3d);
        }
        if (!links3d.isMounted()) {
          const ok = links3d.mount(cvs3d);
          if (!ok) {
            dispose3D();
          } else {
            links3d.setOnFlightEvent?.((evt) => {
              const audio = typeof window !== 'undefined' ? window.ShotLabAudio : root.ShotLabAudio;
              const curSt = getState();
              if (!audio || curSt?.settings?.impactSound === false) return;
              if (evt.type === 'impact') {
                if (audio.claimImpact?.(evt.shotId) !== false) audio.playClubImpact?.(evt.club, evt.ballSpeed, evt.strikeLocation);
              } else if (evt.type === 'collision' && audio.playLandingFoley) {
                audio.playLandingFoley(evt.kind === 'trunk' ? 'tree_trunk' : 'tree_canopy');
              } else if (evt.type === 'glass_shatter' && audio.playLandingFoley) {
                audio.playLandingFoley('glass_shatter');
              } else if (evt.type === 'landing' && audio.playLandingFoley) {
                if (evt.isWater) audio.playLandingFoley('water');
                else if (evt.outcome === 'holed') {
                  audio.playLandingFoley('holed');
                  audio.playLandingFoley('celebration');
                } else if (evt.stadiumHit?.bullseye || evt.stadiumHit?.rackClear) {
                  audio.playLandingFoley('celebration');
                } else if (!evt.isPutt) {
                  audio.playLandingFoley(evt.lie || 'fairway');
                }
              }
            });
            links3d.setOnViewChange?.(() => lastShotCard?.relayout?.());
            links3d.setOnCourseClick?.((pt) => {
              if (cancelReplay()) return;
              if (!pt || !golfGameStore || activeTrack !== 'links' || golfGameStore.state?.lie === 'holed') return;
              const tgt = golfGameStore.setAimTarget?.(pt.x, pt.y);
              if (tgt) {
                const holeNow = golfGameStore.currentHole?.() || hole;
                minimapAimTarget = {
                  holeKey: getHoleKey2d(golfGameStore.state, holeNow),
                  x: tgt.x,
                  y: tgt.y,
                  carryYds: tgt.carryYds,
                  aimDeg: tgt.aimDeg,
                };
              }
              renderLinks(getState(), false);
            });
          }
        }
        if (links3d && links3d.isMounted()) {
          const hKey = getHoleKey3d(gs, hole);
          const hKey2d = getHoleKey2d(gs, hole);
          if (loadedHoleKey3d !== hKey) {
            const loadGs = (animateNewFlight && gs.lastFlight && gs.lastFlight.from)
              ? { ...gs, ballPos: gs.lastFlight.from }
              : gs;
            greenGridOverride = null;
            links3d.loadHole(hole, loadGs);
            settleDroppedFlight();
            links3d.setGreenGridVisible?.(null);
            loadedHoleKey3d = hKey;
            if (minimapAimTarget && minimapAimTarget.holeKey !== hKey2d) {
              minimapAimTarget = null;
            }
          }
          const atmoSel = $('gl-atmo-select');
          if (atmoSel && links3d.getAtmosphere) {
            atmoSel.value = links3d.getAtmosphere();
          }
          if (links3d.getCameraMode() !== cameraMode) {
            links3d.setCameraMode(cameraMode);
          }
          if (animateNewFlight && gs.lastFlight && gs.lastFlight !== animatedFlightRef3d) {
            if (ctpAdvanceTimer) {
              clearTimeout(ctpAdvanceTimer);
              ctpAdvanceTimer = null;
            }
            animatedFlightRef3d = gs.lastFlight;
            const pendingFlight = gs.lastFlight;
            const hasCtpNext = gs.gameMode === 'ctp' && gs.ctpPendingNextHole !== null && gs.ctpPendingNextHole !== undefined;
            const record = gs.lastShot;
            flight3dActive = true;
            const wrappedOnDone = () => {
              if (flightDone !== wrappedOnDone) return;
              flightDone = null;
              flight3dActive = false;
              commitShot(record);
              if (hasCtpNext) scheduleCtpAdvance(pendingFlight?.outcome === 'water');
              renderLastShotCard();
            };
            flightDone = wrappedOnDone;
            links3d.animateFlight(pendingFlight, wrappedOnDone, { dwellMs: dwellMs(), onSettle: () => renderLastShotCard() });
            const curKey = getHoleKey3d(golfGameStore?.state, golfGameStore?.currentHole?.());
            if (golfGameStore?.state === gs && curKey === hKey) {
              links3d.syncState(gs);
            }
          } else {
            links3d.syncState(gs);
          }
          return;
        }
      }

      // Cleanly dispose any held WebGL VRAM whenever 2.5D fallback is active
      dispose3D();
      if (cvs3d) cvs3d.style.display = 'none';
      if (!cvs2d || !GG) return;
      cvs2d.style.display = 'block';

      if ((linksAnimRaf || ctpAdvanceTimer) && !animateNewFlight && gs.lastFlight && gs.lastFlight === linksAnimFlightRef) {
        return;
      }
      stopLinksAnim();
      const shouldAnim = Boolean(animateNewFlight && gs.lastFlight);
      if (!shouldAnim || typeof requestAnimationFrame !== 'function') {
        linksAnimFlightRef = gs.lastFlight || null;
        GG.renderGolfHoleCanvas(cvs2d, gs, 1.0);
        if (shouldAnim && gs.gameMode === 'ctp' && gs.ctpPendingNextHole !== null && gs.ctpPendingNextHole !== undefined) {
          golfGameStore?.advanceCtpHole?.();
          GG.renderGolfHoleCanvas(cvs2d, gs, 1.0);
        }
        return;
      }
      linksAnimFlightRef = gs.lastFlight;
      const startTs = (typeof performance !== 'undefined' && typeof performance.now === 'function') ? performance.now() : Date.now();
      const durMs = 620;
      const step = (now) => {
        if (activeTrack !== 'links') {
          linksAnimRaf = null;
          return;
        }
        const elapsed = (now || Date.now()) - startTs;
        const p = Math.min(1, Math.max(0.06, elapsed / durMs));
        GG.renderGolfHoleCanvas(cvs2d, gs, p);
        if (p < 1) {
          linksAnimRaf = requestAnimationFrame(step);
        } else {
          linksAnimRaf = null;
          commitShot(pendingShot);
          renderLastShotCard();
          if (gs.gameMode === 'ctp' && gs.ctpPendingNextHole !== null && gs.ctpPendingNextHole !== undefined) {
            ctpAdvanceTimer = setTimeout(() => {
              ctpAdvanceTimer = null;
              if (activeTrack === 'links') {
                golfGameStore?.advanceCtpHole?.();
                renderLinks(getState(), false);
              }
            }, Math.max(450, dwellMs()));
          }
        }
      };
      linksAnimRaf = requestAnimationFrame(step);
    }

    function renderLinks(snap = getState(), animateNewFlight = false) {
      const GG = getGolfGameApi();
      const SG = getShortGameApi();
      const L3 = getLinks3DApi();
      if (!golfGameStore || !GG) return;
      const gs = golfGameStore.state;
      noteShot(gs.lastShot);
      // Closest-to-Pin waiting to move on with nothing left to move it (an undo put back, or the tab was left
      // while the result was held): move on now.
      if (!animateNewFlight && gs.gameMode === 'ctp' && gs.ctpPendingNextHole !== null && gs.ctpPendingNextHole !== undefined
        && !ctpAdvanceTimer && !flight3dActive && !linksAnimRaf && !replaying) {
        golfGameStore.advanceCtpHole?.();
      }
      // Anything that changes the current turn ends a replay before the scene is updated.
      if (replaying && getLastShotApi()?.turnKey(gs) !== replayKey) cancelReplay();
      const hole = golfGameStore.currentHole();
      const studio = snap?.settings?.studio || {};
      const matrix = studio.wedgeMatrix || [];
      const webglAvail = (links3d && links3d.isMounted()) ? true : Boolean(L3?.isWebGLAvailable?.());

      const activeCourse = golfGameStore.getCourse?.()
        || GG.getCourse?.(gs.courseId)
        || { id: 'shotlab_links', name: 'ShotLab Links', holes: GG.LINKS_HOLES };
      const activeHoles = golfGameStore.getCourseHoles?.()
        || GG.getCourseHoles?.(gs.courseId)
        || GG.LINKS_HOLES;
      const teePresets = getCourseTeePresets(GG, gs.courseId || 'shotlab_links', activeHoles);
      const activePresetKey = gs.gameMode === 'scramble'
        ? ((gs.players || [])[gs.activePlayerIdx]?.teePreset || gs.teePreset || teePresets[0]?.id || 'back')
        : (gs.teePreset || teePresets[0]?.id || 'back');
      const activeTeePreset = findActiveTeePreset(teePresets, activePresetKey);
      const selectedTeePreset = findActiveTeePreset(teePresets, gs.teePreset || teePresets[0]?.id || 'back');
      const is3dActive = webglAvail && rendererMode === '3d';

      // Sync top controls
      if (typeof document !== 'undefined' && document.querySelectorAll) {
        document.querySelectorAll('#gl-links-view-seg button').forEach((b) => {
          b.classList.toggle('active', b.dataset.glView === (webglAvail ? rendererMode : '2d'));
        });
        document.querySelectorAll('#gl-cam-seg button').forEach((b) => {
          b.classList.toggle('active', b.dataset.glCam === cameraMode);
        });
      }
      const mapBtn = $('gl-map-toggle');
      if (mapBtn) {
        mapBtn.classList?.toggle?.('btn-cyan', showMinimap);
        mapBtn.textContent = showMinimap ? 'Map [M]' : 'Map: OFF [M]';
      }
      syncGridAndFlyoverButtons(is3dActive);
      const courseSel = $('gl-course-select');
      if (courseSel) courseSel.value = gs.courseId || 'shotlab_links';
      const modeSel = $('gl-mode-select');
      if (modeSel) {
        modeSel.value = gs.gameMode || 'solo';
        const soloOpt = modeSel.querySelector?.('option[value="solo"]')
          || (Array.isArray(modeSel.options) ? modeSel.options.find((o) => o && o.value === 'solo') : null);
        if (soloOpt) soloOpt.textContent = `Solo ${activeHoles.length}H`;
      }
      const teeSel = $('gl-tee-select');
      if (teeSel) {
        const teeSig = `${gs.courseId || 'shotlab_links'}|${activeHoles.length}|${teePresets.map((p) => `${p.id}:${p.totalYds}:${p.label}`).join(',')}`;
        if (teeSel.dataset.sig !== teeSig) {
          teeSel.dataset.sig = teeSig;
          teeSel.innerHTML = teePresets.map((p) => `<option value="${esc(p.id)}">${esc(formatTeeOptionLabel(p))}</option>`).join('');
        }
        teeSel.value = selectedTeePreset.id;
        teeSel.disabled = gs.gameMode === 'scramble';
      }

      const routingBadge = $('gl-routing-badge');
      if (routingBadge) {
        const isArcade = isArcadeRouting(gs, activeCourse);
        routingBadge.textContent = isArcade ? 'Arcade Quarantined · Practice stats safe' : 'Solo · Live Stats';
        routingBadge.className = `badge ${isArcade ? 'badge-amber' : 'badge-green'}`;
      }
      const ghostSel = $('gl-ghost-select');
      if (ghostSel) ghostSel.value = gs.ghostMode || 'off';
      const condSel = $('gl-cond-select');
      if (condSel) condSel.value = gs.windPreset || 'course';
      const sunBtn = $('gl-sunday-pins-btn');
      if (sunBtn) {
        const isSun = gs.pinPreset === 'sunday';
        sunBtn.classList?.toggle?.('btn-amber', isSun);
        sunBtn.textContent = isSun ? '⛳ Sunday Pins: ON' : '⛳ Sunday Pins';
      }

      const isShotShapes = Boolean(activeCourse && activeCourse.isShotShapesCourse);
      if (typeof golfGameStore.setShapeOptions === 'function') {
        const isFoam = (snap?.practiceMode || snap?.settings?.practiceMode) === 'almost';
        const hand = (snap?.handedness || snap?.settings?.handedness) === 'LH' ? 'LH' : 'RH';
        golfGameStore.setShapeOptions({ foamMode: isFoam, handedness: hand });
      }
      const demoBtn = $('gl-shape-demo-btn');
      if (demoBtn && demoBtn.style) demoBtn.style.display = isShotShapes ? '' : 'none';
      const retryBtn = $('gl-shape-retry-btn');
      if (retryBtn && retryBtn.style) retryBtn.style.display = isShotShapes ? '' : 'none';

      const holeTeeYds = playedYardage(GG, hole, activeTeePreset);
      const titleEl = $('gl-links-title');
      if (titleEl) {
        const coursePrefix = activeCourse.id !== 'shotlab_links' ? `${activeCourse.name} · ` : '';
        titleEl.textContent = `${coursePrefix}Hole #${hole.num}: ${hole.name} · Par ${hole.par} · ${holeTeeYds}y (${hole.windLabel})${is3dActive ? '' : ' · 2.5D'}`;
      }

      const holesEl = $('gl-links-holes');
      if (holesEl) {
        const isCompact18 = activeHoles.length > 9;
        const holesSig = `${gs.courseId || 'shotlab_links'}|${activeTeePreset.id}|${gs.holeIdx}|${(gs.holeScores || []).join(',')}`;
        if (holesEl.dataset.sig !== holesSig) {
          holesEl.dataset.sig = holesSig;
          holesEl.innerHTML = activeHoles.map((h, i) => {
            const sc = gs.holeScores[i];
            const hYds = playedYardage(GG, h, activeTeePreset);
            const scoreCls = gs.holeIdx === i
              ? 'btn-cyan'
              : (typeof sc === 'number'
                ? (sc < h.par ? 'btn-score-birdie' : sc === h.par ? 'btn-score-par' : 'btn-score-bogey')
                : '');
            const pillTxt = isCompact18
              ? `#${h.num}${sc != null ? `·${sc}` : ''}`
              : `#${h.num} (${hYds}y)${sc != null ? ` · ${sc}` : ''}`;
            const titleAttr = ` title="Hole #${h.num}: ${esc(h.name)} · Par ${h.par} · ${hYds}y"`;
            const compactStyle = isCompact18 ? ' style="padding:2px 6px;min-width:34px;"' : '';
            return `<button type="button" class="btn btn-xs ${scoreCls}" data-gl-hole="${i}"${titleAttr}${compactStyle}>${pillTxt}</button>`;
          }).join('');
          holesEl.querySelectorAll('[data-gl-hole]').forEach((b) => {
            b.onclick = () => {
              stopLinksAnim();
              linksAnimFlightRef = null;
              minimapAimTarget = null;
              golfGameStore.loadHole(Number(b.dataset.glHole));
              renderLinks(getState(), false);
            };
          });
        }
      }

      const parTotal = activeHoles.reduce((a, h) => a + h.par, 0);
      const doneScores = gs.holeScores.filter((x) => typeof x === 'number');
      const donePar = activeHoles.reduce((a, h, i) => a + (typeof gs.holeScores[i] === 'number' ? h.par : 0), 0);
      const totalStrokes = doneScores.reduce((a, b) => a + b, 0);
      const rel = totalStrokes - donePar;
      const relTxt = doneScores.length ? `${rel === 0 ? 'E' : rel > 0 ? `+${rel}` : rel} (${totalStrokes}/${donePar})` : `Par ${parTotal}`;
      const remTxt = gs.lie === 'green' || gs.remainingYds <= 15
        ? `${gs.remainingFt ?? Math.round(gs.remainingYds * 3)} ft`
        : `${gs.remainingYds}y`;
      const caddyRec = (gs.lie !== 'green' && gs.lie !== 'holed' && gs.remainingYds > 5 && gs.remainingYds <= 115 && SG?.recommendWedgeFromMatrix)
        ? SG.recommendWedgeFromMatrix(matrix, gs.remainingYds)
        : null;

      let modeBannerHtml = '';
      if (hole && hole.stadiumArena && gs.stadium) {
        const st = gs.stadium;
        const winCount = (hole.stadiumArena.glassWindows || []).length;
        const shCount = (st.shatteredIds || []).length;
        const modeExtra = hole.stadiumArena.mode === 'glass'
          ? `Glass: ${shCount}/${winCount} Shattered · Racks: ${st.racksCleared || 0}`
          : hole.stadiumArena.mode === 'longdrive'
            ? `Longest Grid Bomb: ${st.bestDriveYds || 0}y`
            : `2× Bonus Target #${(st.bonusTargetIdx || 0) + 1} · Hits: ${st.hits || 0}`;
        modeBannerHtml = `
          <div class="gl-stadium-card">
            <div class="flex-row" style="justify-content:space-between;align-items:center;">
              <div>
                <span class="kicker" style="margin:0;">STADIUM SCORE</span>
                <div class="gl-stadium-score">${esc(st.score || 0)} PTS</div>
              </div>
              <div class="flex-row" style="gap:6px;">
                <span class="badge ${(st.multiplier || 1) >= 2 ? 'badge-amber' : 'badge-cyan'}">${esc(st.multiplier || 1)}× STREAK (${esc(st.streak || 0)})</span>
                <button type="button" class="btn btn-xs" id="gl-stadium-reset-btn">↻ New Rack</button>
              </div>
            </div>
            <div class="dim mono mt-8" style="font-size:10.5px;">${esc(modeExtra)}</div>
          </div>`;
      } else if (gs.gameMode === 'ctp') {
        modeBannerHtml = `<div class="mt-8"><span class="badge badge-cyan">CTP ${gs.ctpAttempts}/${gs.ctpMaxAttempts}</span> <span class="dim" style="font-size:10.5px;">Best ${gs.ctpBestFt !== null ? `${gs.ctpBestFt}ft` : '—'} · Avg ${gs.ctpAvgFt !== null ? `${gs.ctpAvgFt}ft` : '—'} · GIR ${gs.ctpGirCount}</span></div>`;
      } else if (gs.gameMode === 'scramble') {
        const curPlayer = (gs.players || [])[gs.activePlayerIdx] || gs.players?.[0];
        modeBannerHtml = `<div class="mt-8"><span class="badge badge-cyan">Up Now: ${esc(curPlayer?.name || 'Player 1')}</span> <span class="dim" style="font-size:10.5px;">Shots in turn: ${(gs.scrambleCandidates || []).length}/${(gs.players || []).length}</span></div>`;
      } else if ((gs.gameMode === 'match' || gs.gameMode === 'skins') && gs.match) {
        const m = gs.match;
        const mTxt = gs.gameMode === 'skins'
          ? `Skins: You ${m.skinsWon} · Ghost ${m.ghostSkins}${m.carryover ? ` (+${m.carryover} carry)` : ''}`
          : `Match: ${m.statusText} (${m.holesPlayed}H) · Ghost ${gs.ghostFlight?.label || 'Scratch'}`;
        modeBannerHtml = `<div class="mt-8"><span class="badge badge-amber">${esc(mTxt)}</span></div>`;
      } else if (gs.ghostFlight) {
        modeBannerHtml = `<div class="mt-8"><span class="badge badge-amber">👻 ${esc(gs.ghostFlight.label)} (${esc(gs.ghostFlight.mode)}) Target Par ${esc(gs.ghostFlight.ghostScore)}</span></div>`;
      }

      const showDropZone = gs.gameMode !== 'ctp'
        && gs.lie !== 'holed'
        && gs.lastFlight?.outcome === 'water'
        && gs.lastFlight?.holeIdx === gs.holeIdx
        && !gs.lastFlight?.dropZoneUsed
        && typeof golfGameStore.useDropZone === 'function';

      let shapeEvalHtml = '';
      if (hole && hole.shapeChallenge) {
        const sc = hole.shapeChallenge;
        const fl = gs.lastFlight && gs.lastFlight.holeIdx === gs.holeIdx ? gs.lastFlight : null;
        const ev = fl && fl.shapeEval ? fl.shapeEval : null;
        const isFoam = Boolean(gs.foamMode);
        const ruleTxt = isFoam && sc.foamPassText ? sc.foamPassText : sc.passText;
        if (ev) {
          shapeEvalHtml = `
            <div class="gl-shape-eval-box ${ev.passed ? 'is-pass' : 'is-miss'}">
              <div class="flex-row" style="justify-content:space-between;align-items:center;gap:6px;">
                <strong style="font-size:11.5px;color:${ev.passed ? '#6ee7b7' : '#fda4af'};">${ev.passed ? '✓' : '✗'} ${esc(ev.summary)}</strong>
                ${ev.foamRelaxed ? '<span class="badge badge-cyan">Foam Mode</span>' : ''}
              </div>
              <div class="gl-shape-checks">
                ${ev.checks.map((c) => `<span class="gl-shape-chk ${c.skipped ? 'skip' : (c.passed ? 'pass' : 'fail')}">${c.skipped ? '•' : (c.passed ? '✓' : '✗')} ${esc(c.label)}: ${esc(c.actual)} (${esc(c.target)})</span>`).join('')}
              </div>
            </div>`;
        } else {
          shapeEvalHtml = `
            <div class="gl-shape-eval-box">
              <div class="flex-row" style="justify-content:space-between;align-items:center;gap:6px;">
                <strong style="font-size:11.5px;color:#38bdf8;">🎯 Goal: ${esc(sc.tag)}</strong>
                ${isFoam ? '<span class="badge badge-cyan">Foam-Ball Night</span>' : ''}
              </div>
              <div class="muted" style="font-size:10.5px;margin-top:3px;">${esc(sc.desc)}</div>
              <div class="mono" style="font-size:10px;color:#cbd5e1;margin-top:4px;">Pass: ${esc(ruleTxt)}</div>
            </div>`;
        }
      }

      const hudEl = $('gl-links-hud');
      if (hudEl) {
        const lieColor = gs.lie === 'green' ? '#34d399' : gs.lie === 'bunker' ? '#fde68a' : gs.lie === 'water' ? '#fb7185' : 'var(--cyan)';
        hudEl.innerHTML = `
          <div class="flex-row" style="justify-content:space-between;align-items:center;">
            <div class="gl-hud-hero">
              <span class="gl-hud-num mono">${esc(remTxt)}</span>
              <span class="dim" style="font-size:11.5px;">left · Lie <strong style="color:${lieColor};">${esc(gs.lie.toUpperCase())}</strong></span>
            </div>
            <span class="badge badge-green">Round: ${esc(relTxt)}</span>
          </div>
          <div class="muted mt-8" style="font-size:11.5px;">${esc(gs.statusMessage)}</div>
          ${shapeEvalHtml}
          ${modeBannerHtml}
          ${showDropZone ? '<div class="mt-8"><button type="button" class="btn btn-xs btn-amber" id="gl-btn-dropzone">↗ Use Dry Drop Zone</button></div>' : ''}
          ${caddyRec ? `<div class="mt-8"><span class="badge badge-cyan">Caddie: ${esc(caddyRec.primary.club)} ${esc(caddyRec.primary.arm)} (${caddyRec.primary.carry}y)</span> <span class="dim" style="font-size:10.5px;">${esc(caddyRec.primary.hint)}</span></div>` : ''}`;
        const dzBtn = $('gl-btn-dropzone');
        if (dzBtn) {
          dzBtn.onclick = () => {
            minimapAimTarget = null;
            golfGameStore.useDropZone();
            renderLinks(getState(), false);
          };
        }
        const stResetBtn = $('gl-stadium-reset-btn');
        if (stResetBtn) {
          stResetBtn.onclick = () => {
            stopLinksAnim();
            linksAnimFlightRef = null;
            golfGameStore?.resetStadiumRack?.();
            loadedHoleKey3d = null;
            renderLinks(getState(), false);
          };
        }
      }

      const vpHud = $('gl-viewport-hud');
      if (vpHud) {
        const camLabel = cameraMode === 'chase'
          ? 'Chase Cam'
          : cameraMode === 'pin'
            ? 'Pin Cam'
            : cameraMode === 'broadcast'
              ? 'TV Director'
              : 'Tee Cam';
        const windDeg = Number.isFinite(Number(hole.windDirDeg))
          ? Number(hole.windDirDeg)
          : Math.round(Math.atan2(hole.windVecX || 0, hole.windVecY || 0) * (180 / Math.PI));
        const pinX = hole.green?.cx ?? 0;
        const pinY = hole.green?.cy ?? hole.yds ?? 137;
        const teeOrigin = GG.computeTeeOrigin ? GG.computeTeeOrigin(hole, activeTeePreset.id) : { x: 0, y: 0 };
        const teeElevFt = GG.getHoleTerrainHeightFt
          ? GG.getHoleTerrainHeightFt(hole, teeOrigin.x, teeOrigin.y)
          : (Number(hole.terrainProfile?.teeElevFt) || 0);
        const pinElevFt = GG.getHoleTerrainHeightFt
          ? GG.getHoleTerrainHeightFt(hole, pinX, pinY)
          : (Number(hole.terrainProfile?.greenElevFt) || 0);
        const elevDeltaFt = Math.round(pinElevFt - teeElevFt);
        const elevCls = elevDeltaFt >= 1 ? 'up' : elevDeltaFt <= -1 ? 'down' : '';
        const elevTxt = elevDeltaFt >= 1
          ? `Tee→Pin ↑${elevDeltaFt} ft`
          : elevDeltaFt <= -1
            ? `Tee→Pin ↓${Math.abs(elevDeltaFt)} ft`
            : 'Tee→Pin Level';

        const ratingSlopeTxt = (activeTeePreset.rating != null && activeTeePreset.slope != null)
          ? ` · ${activeTeePreset.rating} / ${activeTeePreset.slope}`
          : '';

        const fl = gs.lastFlight && gs.lastFlight.holeIdx === gs.holeIdx ? gs.lastFlight : null;
        const flOutcomeTxt = fl
          ? (fl.outcome === 'water' ? 'Splash' : fl.outcome === 'holed' ? 'HOLED' : `${fl.proxFt} ft`)
          : '';
        const flTotalTxt = fl && Number.isFinite(Number(fl.totalYds)) ? `${Math.round(Number(fl.totalYds))}y tot` : '';
        const flSpeedRaw = fl ? (fl.ballSpeedMph ?? fl.ballSpeed) : null;
        const flSpeedTxt = Number.isFinite(Number(flSpeedRaw)) && Number(flSpeedRaw) > 0
          ? `${Math.round(Number(flSpeedRaw))} mph`
          : '';
        let flOfflineVal = null;
        if (fl && Number.isFinite(Number(fl.offlineYds))) {
          flOfflineVal = Number(fl.offlineYds);
        } else if (fl && fl.from && fl.to && Number.isFinite(Number(fl.to.x)) && Number.isFinite(Number(fl.from.x))) {
          flOfflineVal = Number(fl.to.x) - Number(fl.from.x);
        }
        const flOfflineTxt = flOfflineVal !== null
          ? (Math.abs(flOfflineVal) < 0.5 ? '0y off' : `${Math.round(Math.abs(flOfflineVal))}y ${flOfflineVal > 0 ? 'R' : 'L'}`)
          : '';
        const flLie = fl ? String(fl.outcome === 'water' ? 'water' : (fl.outcome === 'holed' ? 'holed' : (fl.lie || fl.outcome || gs.lie || 'fairway'))).toLowerCase() : '';

        const banner = getLastShotApi()?.turnBanner(gs);
        const turnHtml = banner ? `
              <div class="gl-vp-turn mono">
                <strong${banner.color ? ` style="color:${esc(banner.color)};"` : ''}>${esc(banner.who)}</strong>
                <span class="gl-vp-stroke">${esc(banner.shot)}</span>
                <span class="gl-vp-aim">${esc(banner.aim)}</span>
                <span class="gl-vp-keys">${esc(banner.hint)}</span>
              </div>` : '';

        const vpLeftTop = is3dActive ? `
          <div class="gl-vp-pill gl-vp-hole">
            <svg width="24" height="24" viewBox="0 0 22 22" aria-hidden="true">
              <circle cx="11" cy="11" r="9.5" fill="rgba(15,23,42,0.88)" stroke="rgba(56,189,248,0.5)" stroke-width="1.2"/>
              <g transform="rotate(${esc(windDeg)} 11 11)">
                <line x1="11" y1="16.5" x2="11" y2="5.5" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
                <polygon points="11,3.5 8.2,8.5 13.8,8.5" fill="#38bdf8"/>
              </g>
            </svg>
            <div>
              <div><strong>#${esc(hole.num)} ${esc(hole.name)}</strong> · Par ${esc(hole.par)} · <span class="mono">${esc(holeTeeYds)}y</span></div>
              <div class="gl-vp-meta-row mono">
                <span class="vp-sub">${esc(remTxt)} left</span>
                <span class="gl-vp-elev ${elevCls}">${esc(elevTxt)}</span>
                <span class="gl-vp-wind">${esc(hole.windLabel)}</span>
              </div>${turnHtml}
            </div>
          </div>` : `
          <div><div class="gl-vp-pill gl-vp-hole gl-vp-turn-only">
            <div><div class="gl-vp-meta-row mono"><span class="vp-sub">${esc(remTxt)} left</span></div>${turnHtml}</div>
          </div></div>`;

        const vpRightTop = `
          <div class="gl-vp-pill gl-vp-tee mono">
            <span class="gl-tee-dot" style="background:${esc(activeTeePreset.color)};"></span>
            <span><strong>${esc(activeTeePreset.shortLabel)}</strong>${esc(ratingSlopeTxt)}</span>
            <span class="vp-sub">${esc(is3dActive ? `3D · ${camLabel}` : '2.5D Fallback')}</span>
          </div>`;

        const vpShotStrip = fl ? `
          <div class="gl-vp-pill ${fl.outcome === 'water' ? 'water' : 'shot'} mono">
            <strong>${esc(fl.club)}</strong>
            <span>${esc(fl.carryYds)}y carry</span>
            ${flTotalTxt ? `<span class="vp-extra">${esc(flTotalTxt)}</span>` : ''}
            <span class="vp-extra">${esc(fl.apexFt)}ft apex</span>
            ${flSpeedTxt ? `<span class="vp-extra">${esc(flSpeedTxt)}</span>` : ''}
            ${flOfflineTxt ? `<span>${esc(flOfflineTxt)}</span>` : ''}
            <span class="gl-vp-lie-badge ${esc(flLie)}">${esc(flLie.toUpperCase())}</span>
            ${flOutcomeTxt ? `<span class="vp-sub">${esc(flOutcomeTxt)}</span>` : ''}
          </div>` : '';

        const vpHint = is3dActive
          ? '<div class="gl-vp-hint mono">Click Course to Aim · [←→↑↓] Move Target · [M] Map · [G] Grid · [F] Flyover · [R] Reset · [I] Replay · [E] Card</div>'
          : '';

        vpHud.innerHTML = `
          <div class="gl-vp-row">${vpLeftTop}${vpRightTop}</div>
          <div class="gl-vp-row bottom"><div class="gl-vp-bot-stack">${vpShotStrip}${vpHint}</div></div>`;
      }

      const playersEl = $('gl-links-players');
      if (playersEl) {
        if (gs.gameMode === 'scramble' && Array.isArray(gs.players)) {
          playersEl.style.display = 'block';
          const playersSig = `${gs.courseId || 'shotlab_links'}|${gs.activePlayerIdx}|${gs.players.map((p) => `${p.id}:${p.name}:${p.teePreset}`).join(',')}|${(gs.scrambleCandidates || []).map((c) => `${c.playerId}:${c.proxFt}:${c.lie}`).join(',')}`;
          if (playersEl.dataset.sig !== playersSig) {
            playersEl.dataset.sig = playersSig;
            const candByPlayer = new Map((gs.scrambleCandidates || []).map((c) => [c.playerId, c]));
            playersEl.innerHTML = `
              <div class="head-row" style="margin-bottom:4px;">
                <span class="kicker" style="margin:0;">Family Scramble Roster (${gs.players.length}/4)</span>
                ${gs.players.length < 4 ? '<button type="button" class="btn btn-xs btn-cyan" id="gl-add-player">+ Player</button>' : ''}
              </div>
              ${gs.players.map((pl, idx) => {
                const cand = candByPlayer.get(pl.id);
                const isTurn = idx === gs.activePlayerIdx;
                const plTee = findActiveTeePreset(teePresets, pl.teePreset);
                return `
                  <div class="gl-player-row ${isTurn ? 'active' : ''}">
                    <span><strong>${esc(pl.name)}</strong> ${cand ? `<span class="badge badge-green">${esc(cand.proxFt)}ft (${esc(cand.lie)})</span>` : (isTurn ? '<span class="badge badge-cyan">HITTING</span>' : '<span class="dim">Waiting</span>')}</span>
                    <span class="flex-row" style="gap:4px;">
                      <select data-gl-ptee="${idx}" aria-label="${esc(pl.name)} tee" style="font-size:10.5px;">
                        ${teePresets.map((tp) => `<option value="${esc(tp.id)}" ${plTee.id === tp.id ? 'selected' : ''}>${esc(tp.shortLabel)}${tp.id === 'kid' ? ' 40%' : (tp.totalYds ? ` · ${tp.totalYds.toLocaleString()}y` : '')}</option>`).join('')}
                      </select>
                      ${gs.players.length > 2 ? `<button type="button" class="btn btn-xs" data-gl-premove="${idx}" title="Remove player">✕</button>` : ''}
                    </span>
                  </div>`;
              }).join('')}`;

            const addBtn = $('gl-add-player');
            if (addBtn) {
              addBtn.onclick = () => {
                const cur = (gs.players || []).map((p) => ({ ...p }));
                if (cur.length >= 4) return;
                const nIdx = cur.length + 1;
                const defaultFwd = teePresets.find((t) => t.id === 'red' || t.id === 'forward')?.id || teePresets[teePresets.length - 1]?.id || 'forward';
                cur.push({ id: `p${nIdx}_${Date.now()}`, name: `Player ${nIdx}`, teePreset: defaultFwd });
                golfGameStore.setPlayers?.(cur);
                renderLinks(getState(), false);
              };
            }
            playersEl.querySelectorAll('[data-gl-ptee]').forEach((sel) => {
              sel.onchange = (e) => {
                const idx = Number(sel.dataset.glPtee);
                const nextPlayers = (gs.players || []).map((p, i) => (i === idx ? { ...p, teePreset: e.target.value } : { ...p }));
                golfGameStore.setPlayers?.(nextPlayers);
                renderLinks(getState(), false);
              };
            });
            playersEl.querySelectorAll('[data-gl-premove]').forEach((btn) => {
              btn.onclick = () => {
                const idx = Number(btn.dataset.glPremove);
                const nextPlayers = (gs.players || []).filter((_, i) => i !== idx);
                golfGameStore.setPlayers?.(nextPlayers);
                renderLinks(getState(), false);
              };
            });
          }
        } else {
          playersEl.style.display = 'none';
          playersEl.dataset.sig = 'hidden';
        }
      }

      const syncMinimapFromStoreAim = () => {
        const curGs = golfGameStore?.state;
        const curHole = golfGameStore?.currentHole?.();
        if (!curGs || !curHole || !curGs.aimTarget || curGs.lie === 'holed') {
          minimapAimTarget = null;
          return;
        }
        minimapAimTarget = {
          holeKey: `${curGs.courseId || 'shotlab_links'}:${curHole.id}`,
          x: curGs.aimTarget.x,
          y: curGs.aimTarget.y,
          carryYds: curGs.aimTarget.carryYds,
          aimDeg: curGs.aimTarget.aimDeg,
        };
      };

      const aimEl = $('gl-links-aim');
      if (aimEl) {
        const aimTgt = gs.aimTarget;
        const onGreen = gs.lie === 'green';
        const isLH = gs.handedness === 'LH';
        const aimSig = `${gs.aimOffsetDeg}|${aimTgt?.x ?? ''}|${aimTgt?.y ?? ''}|${gs.gimmeFt}|${gs.lie}|${isLH ? 'LH' : 'RH'}`;
        if (aimEl.dataset.sig !== aimSig) {
          aimEl.dataset.sig = aimSig;
          let aimTitle = 'Aim: Center Pin (Click 3D Course or Arrows)';
          if (aimTgt) {
            const lat = Number(aimTgt.lateralYds) || 0;
            const latStr = onGreen
              ? (Math.abs(lat) < 0.15 ? 'On Line' : `${(Math.abs(lat) * 3).toFixed(1)}ft ${lat > 0 ? 'R' : 'L'}`)
              : (Math.abs(lat) < 0.4 ? 'On Line' : `${Math.abs(lat).toFixed(0)}y ${lat > 0 ? 'R' : 'L'}`);
            const distStr = onGreen
              ? `${Math.round((Number(aimTgt.carryYds) || 0) * 3)}ft`
              : `${aimTgt.carryYds}y`;
            const playsStr = onGreen
              ? `${Math.round((Number(aimTgt.playsLikeYds) || 0) * 3)}ft`
              : `${aimTgt.playsLikeYds}y`;
            const elevStr = aimTgt.elevDeltaFt === 0 ? '' : (aimTgt.elevDeltaFt > 0 ? ` · ↑${aimTgt.elevDeltaFt}ft` : ` · ↓${Math.abs(aimTgt.elevDeltaFt)}ft`);
            aimTitle = `Aim: ${latStr} (${gs.aimOffsetDeg > 0 ? '+' : ''}${gs.aimOffsetDeg}°) · ${distStr} (Plays ${playsStr}${elevStr})`;
          } else if (gs.aimOffsetDeg !== 0) {
            aimTitle = `Aim: ${gs.aimOffsetDeg > 0 ? `+${gs.aimOffsetDeg}° R` : `${gs.aimOffsetDeg}° L`}`;
          }

          const curLatVal = aimTgt ? (onGreen ? Math.round(aimTgt.lateralYds * 3) : Math.round(aimTgt.lateralYds)) : 0;
          const drawLat = isLH ? -8 : 8;
          const fadeLat = isLH ? 8 : -8;
          const stepLbl = onGreen ? '1ft' : '5y';
          const depthLbl = onGreen ? '3ft' : '10y';
          const presets = onGreen ? [-6, -4, -2, -1, 0, 1, 2, 4, 6] : [-25, -15, -10, -5, 0, 5, 10, 15, 25];
          const unitLbl = onGreen ? 'ft' : 'y';

          aimEl.innerHTML = `
            <div class="flex-row" style="justify-content:space-between;gap:6px;">
              <span class="kicker" style="margin:0;">${esc(aimTitle)}</span>
              <label style="font-size:10.5px;color:var(--text-dim);display:inline-flex;align-items:center;gap:4px;">Gimme:
                <select id="gl-gimme-select" aria-label="Gimme ring feet">
                  ${[0, 3, 5, 8, 10, 12].map((ft) => `<option value="${ft}" ${gs.gimmeFt === ft ? 'selected' : ''}>${ft === 0 ? 'Putts Out (0 ft)' : `${ft} ft`}</option>`).join('')}
                </select>
              </label>
            </div>
            <div class="flex-row mt-8" style="gap:4px;flex-wrap:wrap;">
              ${presets.map((v) => {
                if (v === 0) {
                  return `<button type="button" class="btn btn-xs ${gs.aimOffsetDeg === 0 && !aimTgt ? 'btn-emerald' : ''}" data-gl-aim="0">Pin</button>`;
                }
                const cls = curLatVal === v ? 'btn-cyan' : '';
                const txt = v < 0 ? `◀ ${Math.abs(v)}${unitLbl}` : `${v}${unitLbl} ▶`;
                return `<button type="button" class="btn btn-xs ${cls}" data-gl-aim="${v}">${txt}</button>`;
              }).join('')}
            </div>
            <div class="flex-row mt-8" style="gap:4px;flex-wrap:wrap;align-items:center;">
              <button type="button" class="btn btn-xs" data-gl-nudge="-1,0" title="ArrowLeft">◀ ${stepLbl}</button>
              <button type="button" class="btn btn-xs" data-gl-nudge="0,1" title="ArrowUp">▲ +${depthLbl}</button>
              <button type="button" class="btn btn-xs" data-gl-nudge="0,-1" title="ArrowDown">▼ -${depthLbl}</button>
              <button type="button" class="btn btn-xs" data-gl-nudge="1,0" title="ArrowRight">${stepLbl} ▶</button>
              ${!onGreen ? `
                <button type="button" class="btn btn-xs ${curLatVal === drawLat ? 'btn-cyan' : ''}" data-gl-aim="${drawLat}" title="Aim for stock draw curve">↪ Stock Draw (${Math.abs(drawLat)}y ${drawLat > 0 ? 'R' : 'L'})</button>
                <button type="button" class="btn btn-xs ${curLatVal === fadeLat ? 'btn-cyan' : ''}" data-gl-aim="${fadeLat}" title="Aim for stock fade curve">↩ Stock Fade (${Math.abs(fadeLat)}y ${fadeLat > 0 ? 'R' : 'L'})</button>
              ` : ''}
              ${gs.lie === 'holed' ? '<button type="button" class="btn btn-xs btn-emerald" id="mg-btn-next" style="margin-left:auto;">Next Hole →</button>' : ''}
            </div>`;
          aimEl.querySelectorAll('[data-gl-aim]').forEach((b) => {
            b.onclick = () => {
              if (golfGameStore?.state?.lie === 'holed') return;
              const rawVal = Number(b.dataset.glAim);
              const latYds = onGreen ? (rawVal / 3) : rawVal;
              if (typeof golfGameStore.setAimLateralYards === 'function') {
                golfGameStore.setAimLateralYards(latYds);
                syncMinimapFromStoreAim();
              } else {
                minimapAimTarget = null;
                (golfGameStore.setAimOffset || golfGameStore.setAim)?.(rawVal);
              }
              renderLinks(getState(), false);
            };
          });
          aimEl.querySelectorAll('[data-gl-nudge]').forEach((b) => {
            b.onclick = () => {
              if (golfGameStore?.state?.lie === 'holed') return;
              const [dl, dd] = String(b.dataset.glNudge || '0,0').split(',').map(Number);
              const latStep = onGreen ? (1 / 3) : 5;
              const distStep = onGreen ? 1 : 10;
              golfGameStore?.nudgeAimTarget?.(dl * latStep, dd * distStep);
              syncMinimapFromStoreAim();
              renderLinks(getState(), false);
            };
          });
          const gimmeSel = $('gl-gimme-select');
          if (gimmeSel) {
            gimmeSel.onchange = (e) => {
              const ft = golfGameStore.setGimmeFt(Number(e.target.value));
              api.updateStudioState?.({ gameLab: { gimmeFt: ft } });
              renderLinks(getState(), false);
            };
          }
          const nextBtn = $('mg-btn-next');
          if (nextBtn) nextBtn.onclick = () => goToNextHole();
        }
      }

      const logEl = $('gl-links-log');
      if (logEl) {
        logEl.innerHTML = `
          <span class="kicker">Shot Feed (${esc(hole.windLabel)})</span>
          ${gs.shotLog.length
            ? gs.shotLog.slice(0, 6).map((s) => `<div style="font-size:11px;margin-top:3px;"><strong>#${esc(s.holeNum)}.${esc(s.stroke)}</strong> ${esc(s.club)} ${esc(s.carryYds)}y — ${esc(s.verdict)}</div>`).join('')
            : '<div class="muted" style="font-size:11px;">Hit any ball on Launch Pro (or click Test Shot) to launch flight arc.</div>'}`;
      }

      if (!roundsLoaded) refreshLeaderboard();
      else renderLeaderboard();

      renderScorecard(gs, activeCourse, activeHoles, activeTeePreset, GG);
      renderShotShapesDeck(gs, activeCourse, activeHoles, snap);
      // A replay owns the viewport until it ends.
      if (!replaying) updateViewport3DOr2D(hole, gs, animateNewFlight, webglAvail);
      if (pendingShot && !flight3dActive && !linksAnimRaf) commitShot(pendingShot);
      renderLastShotCard();

      const minimapCvs = $('gl-minimap-canvas');
      if (minimapCvs) {
        const showMapNow = Boolean(showMinimap && links3d && links3d.isMounted());
        if (minimapCvs.style) minimapCvs.style.display = showMapNow ? 'block' : 'none';
        if (showMapNow) {
          renderMinimap(hole, gs);
        }
      }
    }

    function renderShotShapeDiagramSvg(diagramKey, handedness = 'RH') {
      const mirrorAttr = (handedness === 'LH' && (diagramKey === 'dogleg_left' || diagramKey === 'dogleg_right'))
        ? ' transform="translate(240 0) scale(-1 1)"'
        : '';
      if (diagramKey === 'dogleg_left') {
        return `<svg viewBox="0 0 240 135" class="gl-shape-svg" aria-hidden="true"><g${mirrorAttr}>
          <rect width="240" height="135" fill="#133d1f"/>
          <path d="M 88 135 L 88 64 Q 88 26 126 26 L 208 26 L 208 72 L 138 72 Q 126 72 126 84 L 126 135 Z" fill="#3a924a"/>
          <circle cx="48" cy="64" r="12" fill="#0d2a16"/><circle cx="62" cy="40" r="11" fill="#0d2a16"/><circle cx="80" cy="20" r="10" fill="#0d2a16"/>
          <path d="M 107 128 Q 112 52 178 48" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" class="gl-shape-arc-anim"/>
          <circle cx="178" cy="48" r="3.6" fill="#ffffff" class="gl-shape-ball-pulse"/>
        </g></svg>`;
      }
      if (diagramKey === 'punch_woods') {
        return `<svg viewBox="0 0 240 135" class="gl-shape-svg" aria-hidden="true">
          <rect width="240" height="135" fill="#143f20"/>
          <rect x="148" y="0" width="92" height="135" fill="#3b944b"/>
          <circle cx="52" cy="100" r="18" fill="#0d2a16"/><circle cx="96" cy="42" r="22" fill="#0d2a16"/><circle cx="122" cy="108" r="14" fill="#0d2a16"/>
          <rect x="76" y="64" width="54" height="12" rx="4" fill="#7c4a26" opacity="0.92"/>
          <line x1="28" y1="74" x2="188" y2="66" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" class="gl-shape-arc-anim"/>
          <circle cx="28" cy="74" r="3.2" fill="#fbbf24"/>
          <circle cx="188" cy="66" r="3.6" fill="#ffffff" class="gl-shape-ball-pulse"/>
        </svg>`;
      }
      if (diagramKey === 'tree_gate') {
        return `<svg viewBox="0 0 240 135" class="gl-shape-svg" aria-hidden="true">
          <rect width="240" height="135" fill="#133d1f"/>
          <polygon points="80,135 160,135 142,0 98,0" fill="#3a924a"/>
          <circle cx="96" cy="68" r="21" fill="#0c2614"/><circle cx="144" cy="68" r="21" fill="#0c2614"/>
          <line x1="120" y1="130" x2="120" y2="14" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" class="gl-shape-arc-anim"/>
          <circle cx="120" cy="14" r="3.6" fill="#ffffff" class="gl-shape-ball-pulse"/>
        </svg>`;
      }
      if (diagramKey === 'short_chip') {
        return `<svg viewBox="0 0 240 135" class="gl-shape-svg" aria-hidden="true">
          <rect width="240" height="135" fill="#111d29"/>
          <rect x="0" y="96" width="240" height="39" fill="#235c2d"/>
          <rect x="132" y="96" width="108" height="11" fill="#3a924a"/>
          <path d="M 88 96 Q 108 118 128 96 Z" fill="#dfc992"/>
          <line x1="164" y1="96" x2="164" y2="66" stroke="#e2e8f0" stroke-width="1.6"/>
          <polygon points="164,66 179,71 164,77" fill="#ef4444"/>
          <path d="M 24 96 Q 86 24 148 94 L 158 94" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" class="gl-shape-arc-anim"/>
          <circle cx="158" cy="94" r="3.4" fill="#ffffff" class="gl-shape-ball-pulse"/>
        </svg>`;
      }
      if (diagramKey === 'bump_run') {
        return `<svg viewBox="0 0 240 135" class="gl-shape-svg" aria-hidden="true">
          <rect width="240" height="135" fill="#111d29"/>
          <rect x="0" y="96" width="240" height="39" fill="#235c2d"/>
          <rect x="52" y="96" width="188" height="11" fill="#3a924a"/>
          <line x1="208" y1="96" x2="208" y2="66" stroke="#e2e8f0" stroke-width="1.6"/>
          <polygon points="208,66 223,71 208,77" fill="#ef4444"/>
          <path d="M 22 96 Q 52 72 80 95 L 200 95" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" class="gl-shape-arc-anim"/>
          <circle cx="200" cy="95" r="3.4" fill="#ffffff" class="gl-shape-ball-pulse"/>
        </svg>`;
      }
      if (diagramKey === 'dogleg_right') {
        return `<svg viewBox="0 0 240 135" class="gl-shape-svg" aria-hidden="true"><g${mirrorAttr}>
          <rect width="240" height="135" fill="#133d1f"/>
          <path d="M 114 135 L 114 82 Q 114 70 100 70 L 36 70 L 36 28 L 112 28 Q 148 28 148 64 L 148 135 Z" fill="#3a924a"/>
          <path d="M 164 135 L 164 40 Q 198 22 240 34 L 240 135 Z" fill="#144c72"/>
          <path d="M 132 128 Q 124 58 76 48" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" class="gl-shape-arc-anim"/>
          <circle cx="76" cy="48" r="3.6" fill="#ffffff" class="gl-shape-ball-pulse"/>
        </g></svg>`;
      }
      if (diagramKey === 'over_pines') {
        return `<svg viewBox="0 0 240 135" class="gl-shape-svg" aria-hidden="true">
          <rect width="240" height="135" fill="#111d29"/>
          <rect x="0" y="98" width="240" height="37" fill="#235c2d"/>
          <rect x="164" y="98" width="76" height="10" fill="#3a924a"/>
          <polygon points="82,98 96,42 110,98" fill="#164626"/><polygon points="104,98 118,36 132,98" fill="#1b542e"/><polygon points="124,98 138,46 152,98" fill="#164626"/>
          <line x1="204" y1="98" x2="204" y2="70" stroke="#e2e8f0" stroke-width="1.6"/>
          <polygon points="204,70 218,75 204,80" fill="#ef4444"/>
          <path d="M 22 98 Q 112 4 198 96" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" class="gl-shape-arc-anim"/>
          <circle cx="198" cy="96" r="3.4" fill="#ffffff" class="gl-shape-ball-pulse"/>
        </svg>`;
      }
      if (diagramKey === 'wind_stinger') {
        return `<svg viewBox="0 0 240 135" class="gl-shape-svg" aria-hidden="true">
          <rect width="240" height="135" fill="#111d29"/>
          <rect x="0" y="98" width="240" height="37" fill="#235c2d"/>
          <rect x="16" y="98" width="208" height="9" fill="#3a924a"/>
          <line x1="204" y1="26" x2="152" y2="26" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="6 4" opacity="0.7"/>
          <line x1="186" y1="42" x2="128" y2="42" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="6 4" opacity="0.55"/>
          <path d="M 20 97 Q 104 64 176 96 L 216 96" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" class="gl-shape-arc-anim"/>
          <circle cx="216" cy="96" r="3.5" fill="#ffffff" class="gl-shape-ball-pulse"/>
        </svg>`;
      }
      // knockdown_wedge
      return `<svg viewBox="0 0 240 135" class="gl-shape-svg" aria-hidden="true">
        <rect width="240" height="135" fill="#111d29"/>
        <rect x="0" y="98" width="240" height="37" fill="#235c2d"/>
        <rect x="136" y="98" width="104" height="10" fill="#3a924a"/>
        <rect x="92" y="98" width="44" height="14" fill="#144c72"/>
        <line x1="194" y1="28" x2="146" y2="28" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="5 4" opacity="0.65"/>
        <line x1="192" y1="98" x2="192" y2="68" stroke="#e2e8f0" stroke-width="1.6"/>
        <polygon points="192,68 206,73 192,78" fill="#ef4444"/>
        <path d="M 22 98 Q 112 36 186 96" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" class="gl-shape-arc-anim"/>
        <circle cx="186" cy="96" r="3.4" fill="#ffffff" class="gl-shape-ball-pulse"/>
      </svg>`;
    }

    function renderShotShapesDeck(gs, activeCourse, activeHoles, snap) {
      const deckEl = $('gl-shot-shapes-deck');
      if (!deckEl) return;
      const isShapes = Boolean(activeCourse && activeCourse.isShotShapesCourse);
      if (deckEl.style) deckEl.style.display = isShapes ? 'block' : 'none';
      if (!isShapes) return;

      const isFoam = Boolean(gs.foamMode);
      const hand = gs.handedness === 'LH' ? 'LH' : 'RH';
      const results = gs.shapeResults || {};
      const passedCount = activeHoles.filter((h) => results[h.id]?.passed).length;

      deckEl.innerHTML = `
        <div class="gl-shapes-head">
          <div>
            <div class="gl-shapes-kicker">PLAY · SHOT SHAPES CHALLENGE (${passedCount} / ${activeHoles.length} PASSED)</div>
            <h3 class="gl-shapes-title">Shot Shapes Course</h3>
            <p class="gl-shapes-sub">Nine holes, each built so only one kind of shot works. Click any card to load the hole in 3D, watch the green guide arc (or click ▶ Demo Shape), then hit it on Launch Pro.</p>
          </div>
          <div class="flex-row" style="gap:6px;flex-wrap:wrap;">
            ${isFoam ? '<span class="badge badge-cyan">Foam-Ball Night Active</span>' : '<span class="badge badge-green">Real Ball · Full Curve Rules</span>'}
            <button type="button" class="btn btn-xs btn-emerald" id="gl-shapes-play-demo">▶ Animate Hole #${esc(activeHoles[gs.holeIdx]?.num || 1)} Shape</button>
          </div>
        </div>
        <div class="gl-shapes-grid">
          ${activeHoles.map((h, i) => {
            const sc = h.shapeChallenge || {};
            const rec = results[h.id] || null;
            const statusCls = rec ? (rec.passed ? 'is-pass' : 'is-miss') : '';
            const activeCls = gs.holeIdx === i ? 'is-active' : '';
            const passRule = isFoam && sc.foamPassText ? sc.foamPassText : (sc.passText || '');
            const statusBadge = rec
              ? (rec.passed
                ? `<span class="badge badge-green">✓ PASS${rec.bestProxFt !== null ? ` · Best ${rec.bestProxFt} ft` : ''}</span>`
                : `<span class="badge badge-crimson">✗ ${rec.attempts} try</span>`)
              : `<span class="dim">#${h.num} · ${h.yds}y</span>`;
            return `
              <button type="button" class="gl-shape-card ${activeCls} ${statusCls}" data-gl-shape-hole="${i}">
                <div class="gl-shape-svg-wrap">${renderShotShapeDiagramSvg(sc.diagram || 'dogleg_left', hand)}</div>
                <div class="gl-shape-card-top">
                  <span class="gl-shape-card-name">${esc(h.num)}. ${esc(h.name)}</span>
                  <span class="gl-shape-card-tag">${esc(sc.tag || '')}</span>
                </div>
                <div class="gl-shape-card-desc">${esc(sc.desc || h.subtitle || '')}</div>
                <div class="gl-shape-pass-box">Pass: ${esc(passRule)}</div>
                <div class="gl-shape-card-foot">
                  ${statusBadge}
                  <span class="mono" style="color:#38bdf8;">${gs.holeIdx === i ? '● Active in 3D' : 'Load hole →'}</span>
                </div>
              </button>`;
          }).join('')}
        </div>
        <div class="gl-shapes-info-row">
          <div class="gl-shapes-info-box">
            <strong>Score</strong>
            Pass or miss on the shape, plus how close it finished. Tracks personal best proximity per hole alongside Launch Pro rule checks.
          </div>
          <div class="gl-shapes-info-box">
            <strong>Built from what exists</strong>
            Reuses the Links 3D WebGL engine, RK4 physics, and live Launch Pro telemetry with custom 3D obstacles (20 ft canopy, 6-yd tree gate, 48 ft pines).
          </div>
          <div class="gl-shapes-info-box">
            <strong>Foam-ball nights</strong>
            Curve isn't reliable with foam balls, so when Kids Asleep mode is on, curve holes score start line and launch only. Chips and punches still work.
          </div>
        </div>`;

      if (typeof deckEl.querySelectorAll === 'function') {
        deckEl.querySelectorAll('button[data-gl-shape-hole]').forEach((cardBtn) => {
          cardBtn.onclick = () => {
            const idx = Number(cardBtn.dataset.glShapeHole);
            if (!Number.isFinite(idx)) return;
            stopLinksAnim();
            linksAnimFlightRef = null;
            minimapAimTarget = null;
            golfGameStore.loadHole(idx);
            renderLinks(getState(), false);
          };
        });
      }
      const deckDemoBtn = $('gl-shapes-play-demo');
      if (deckDemoBtn) {
        deckDemoBtn.onclick = () => {
          minimapAimTarget = null;
          golfGameStore?.simulateShapeDemo?.('pass');
          renderLinks(getState(), true);
        };
      }
    }

    function renderUnreal(snap = getState()) {
      const st = unrealPingStatus;
      const port = st?.port || snap?.simwatchPort || 8765;
      const online = st ? Boolean(st.online) : Boolean(snap?.bridgeConnected);
      const sourceOk = st ? Boolean(st.sourceOk) : Boolean(snap?.bridgeSourceOk);
      const source = (st && st.source) || snap?.bridgeSource || null;
      const gsClub = (st && 'gsproClub' in st) ? (st.gsproClub || '—') : (snap?.gsproClub || '—');
      const pl = st?.pipeline || snap?.bridgePipeline || null;

      const pingBtn = $('gl-ue-ping');
      if (pingBtn) pingBtn.textContent = `↻ Ping :${port} /api/status`;

      const statusGrid = $('gl-ue-status-grid');
      if (statusGrid) {
        const rigActive = Boolean(pl?.rig_running);
        const kinBackend = pl?.kinovea_backend || '2025';
        const replayState = pl?.replay_state || (pl ? 'ready' : 'idle');
        const sourceLabel = (source && source.label) || 'Launch monitor feed';
        const sourceDetail = (source && source.detail) || (online ? 'Reported by the companion bridge' : 'Or push shots to POST /api/ingest/shot');
        statusGrid.innerHTML = `
          <div class="sub-well">
            <span class="kicker">SimWatch HTTP / SSE</span>
            <strong class="mono" style="color:var(--${online ? 'green' : 'yellow'});">${online ? `ONLINE :${esc(port)}` : `OFFLINE :${esc(port)}`}</strong>
            <div class="dim" style="font-size:10.5px;">${unrealPingError ? esc(unrealPingError) : 'Loopback SSE (max 8 subscribers, 15s heartbeat)'}</div>
          </div>
          <div class="sub-well">
            <span class="kicker">Shot Source</span>
            <strong class="mono" style="color:var(--${sourceOk ? 'green' : 'yellow'});">${esc(sourceLabel)} · ${sourceOk ? 'ACTIVE' : 'STANDBY'}</strong>
            <div class="dim" style="font-size:10.5px;">${esc(sourceDetail)}</div>
          </div>
          <div class="sub-well">
            <span class="kicker">GSPro Club Sync</span>
            <strong class="mono" style="color:var(--cyan);">${esc(gsClub)}</strong>
            <div class="dim" style="font-size:10.5px;">POST /api/gspro/club requires no Origin header</div>
          </div>
          <div class="sub-well">
            <span class="kicker">Video / Kinovea Rig</span>
            <strong class="mono">${esc(rigActive ? `RIG LIVE (${kinBackend})` : `STANDBY (${kinBackend})`)} · ${esc(replayState)}</strong>
            <div class="dim" style="font-size:10.5px;">Run UE5 Borderless Windowed for OBS PiP</div>
          </div>`;
      }

      const sendResult = $('gl-ue-send-result');
      if (sendResult) {
        sendResult.textContent = unrealLastShotMsg || 'Ready.';
      }

      const telPre = $('gl-ue-telemetry-pre');
      const curShot = snap?.currentShot;
      const m = curShot?.metrics || {};
      const f = curShot?.flight || {};
      const samplePts = Array.isArray(f.points) ? f.points.slice(0, 3).map((pt) => ({
        ueX_forwardCm: Math.round((pt.x || 0) * 91.44),
        ueY_rightCm: Math.round((pt.z || 0) * 91.44),
        ueZ_upCm: Math.round((pt.y || 0) * 30.48),
      })) : [];
      if ($('gl-ue-frame-kicker')) {
        $('gl-ue-frame-kicker').textContent = `LIVE UE5 TELEMETRY FRAME (${curShot ? curShot.activeClub : 'NO SHOT'})`;
      }
      if (telPre) {
        telPre.textContent = JSON.stringify({
          club: curShot?.activeClub || null,
          ballSpeedMph: m.ballSpeed ?? null,
          vlaDeg: m.vla ?? null,
          hlaDeg: m.hla ?? null,
          backSpinRpm: m.backSpin ?? null,
          spinAxisDeg: m.spinAxis ?? null,
          carryYds: m.effectiveCarry ?? f.carryYds ?? null,
          offlineYds: f.offlineYds ?? null,
          ue5TrajectoryPreviewCm: samplePts,
        }, null, 2);
      }
    }

    function buildCourseDraftSnippet() {
      const rawName = ($('gl-gs-draft-name')?.value || 'Local Park Course').trim();
      const loc = ($('gl-gs-draft-loc')?.value || 'Your Town, ST').trim();
      const designerRaw = ($('gl-gs-draft-designer')?.value || 'ShotLab-OPCD').trim();
      const designer = /OPCD/i.test(designerRaw) ? designerRaw : `${designerRaw || 'Local'}-OPCD`;
      const rawHoles = Number($('gl-gs-draft-holes')?.value);
      const holes = [9, 18, 27, 36].includes(rawHoles) ? rawHoles : 18;
      const rawPar = Number($('gl-gs-draft-par')?.value);
      const par = Math.max(holes * 3, Math.min(holes * 5, Math.round(Number.isFinite(rawPar) && rawPar > 0 ? rawPar : holes * 4)));
      const diff = ['easy', 'moderate', 'challenging', 'brutal'].includes($('gl-gs-draft-diff')?.value)
        ? $('gl-gs-draft-diff').value
        : 'moderate';
      const checkedCats = [];
      const catWrap = $('gl-gs-draft-cats');
      if (catWrap && typeof catWrap.querySelectorAll === 'function') {
        catWrap.querySelectorAll('input[type="checkbox"]:checked').forEach((inp) => {
          if (VALID_CATEGORIES.has(inp.value)) checkedCats.push(inp.value);
        });
      }
      const categories = checkedCats.length ? checkedCats : ['forgiving-scoring'];
      const matchedPreset = matchDraftPreset(rawName);
      const slugBase = rawName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'neighborhood_course';
      const courseId = matchedPreset ? matchedPreset.id : `${slugBase.slice(0, 40)}_opcd_gsp`;
      const courseObj = {
        id: courseId,
        name: rawName,
        location: loc,
        designer,
        par,
        holes,
        altitudeFt: matchedPreset ? matchedPreset.altitudeFt : 85,
        tees: matchedPreset
          ? { ...matchedPreset.tees }
          : { black: 6720, white: 6180, green: 5440, red: 4860, junior: 0, par3: 1450 },
        holeRange: matchedPreset ? matchedPreset.holeRange : '115-520y',
        favorite: true,
        rating: 5,
        difficulty: diff,
        categories,
        drillFocus: 'wedges',
        bestFor: matchedPreset
          ? matchedPreset.bestFor.slice()
          : ['Driver Start-Line Trees', 'Wedge Matrix Prep', 'Slope Putting'],
        drillNote: matchedPreset
          ? matchedPreset.drillNote
          : `${rawName} OPCD v4 build pairing target tee windows with validated green contours.`,
        recommendedDrills: matchedPreset
          ? matchedPreset.recommendedDrills.slice()
          : ['driver-startline-fairway-challenge', 'wedge-clock-matrix-calibration'],
      };
      const roundObj = {
        id: `crd-${slugBase.slice(0, 28)}`,
        name: `${rawName} Wedge Prep`,
        courseName: rawName,
        courseKey: courseId,
        shots: 6,
        attempts: 18,
        surfaces: ['Fairway', 'Rough', 'Sand Bunker'],
        focus: 'Wedge Matrix & Target Tee Windows',
        drillNote: '6 key scoring holes mapped to your calibrated ShotLab Wedge Clock.',
      };
      return `// 1. Add to D.courses in drills_data.js (SimWatch repo: drills/; standalone ShotLab: companion/drills/)\n${JSON.stringify(courseObj, null, 2)},\n\n// 2. Add to D.customPracticeRounds in the same drills_data.js\n${JSON.stringify(roundObj, null, 2)},\n// Validate (SimWatch repo): node drills/tools/validate_data.js`;
    }

    function updateDraftPreview() {
      const preEl = $('gl-gs-draft-preview');
      if (preEl) {
        preEl.textContent = buildCourseDraftSnippet();
      }
      const cliEl = $('gl-gs-cli-hint');
      if (cliEl) {
        const rawName = ($('gl-gs-draft-name')?.value || '').trim();
        const matchedPreset = matchDraftPreset(rawName);
        cliEl.textContent = matchedPreset && matchedPreset.cliPackPath
          ? `python courses/opcd_toolkit/validate_course_pack.py ${matchedPreset.cliPackPath}`
          : 'python courses/opcd_toolkit/validate_course_pack.py courses/opcd_toolkit/starter_neighborhood_pack';
      }
    }

    function renderGspro(snap = getState()) {
      const hub = snap?.drillsHub || {};
      const courses = Array.isArray(hub.courses) ? hub.courses : [];
      const categories = Array.isArray(hub.courseCategories) ? hub.courseCategories : [];
      const customRounds = Array.isArray(hub.customPracticeRounds) ? hub.customPracticeRounds : [];
      const allDrills = Array.isArray(hub.drills) ? hub.drills : [];
      const drillTitleById = new Map(allDrills.map((d) => [d.id, d.title || d.id]));
      const matrix = snap?.settings?.studio?.wedgeMatrix || [];
      const SG = getShortGameApi();
      const courseKey = (c) => String(c?.id || c?.name || '');
      const opcdCount = courses.filter((c) => /OPCD/i.test(c?.designer || '')).length;

      const headlineEl = $('gl-gs-headline');
      if (headlineEl) {
        headlineEl.textContent = `GSPro Course Prep (${courses.length} Courses · ${categories.length} Categories · ${customRounds.length} Custom Rounds)`;
      }

      const catSel = $('gl-gs-cat');
      if (catSel) {
        const sig = `${courses.length}|${categories.map((c) => `${c.id}:${c.label}`).join(',')}`;
        if (catSel.dataset.sig !== sig) {
          catSel.dataset.sig = sig;
          catSel.innerHTML = `<option value="ALL">All Categories (${courses.length})</option>` +
            categories.map((cat) => `<option value="${esc(cat.id)}">${esc(cat.label || cat.id)}</option>`).join('');
        }
        catSel.value = courseCategory;
      }

      const searchEl = $('gl-gs-search');
      if (searchEl && searchEl.value !== courseQuery) {
        searchEl.value = courseQuery;
      }

      const q = courseQuery.trim().toLowerCase();
      const filtered = courses.filter((c) => {
        const catOk = courseCategory === 'ALL' || (Array.isArray(c.categories) && c.categories.includes(courseCategory));
        const haystack = `${c.name || ''} ${c.location || ''} ${c.designer || ''} ${c.drillNote || ''} ${(Array.isArray(c.bestFor) ? c.bestFor.join(' ') : '')}`.toLowerCase();
        const textOk = !q || haystack.includes(q);
        return catOk && textOk;
      });

      const countEl = $('gl-gs-course-count');
      if (countEl) countEl.textContent = `DRILLS HUB COURSE LIBRARY (${filtered.length} MATCHED)`;
      const opcdBadge = $('gl-gs-opcd-badge');
      if (opcdBadge) opcdBadge.textContent = `${opcdCount} OPCD Builds`;
      const progressEl = $('gl-gs-opcd-progress');
      if (progressEl) progressEl.textContent = `${opcdCompleted.length} / ${OPCD_STAGES.length} Done`;
      const barEl = $('gl-gs-opcd-bar');
      if (barEl) barEl.style.width = `${Math.round((opcdCompleted.length / Math.max(1, OPCD_STAGES.length)) * 100)}%`;

      const activeCourse = filtered.find((c) => courseKey(c) === selectedCourseId || c.name === selectedCourseId)
        || filtered[0]
        || null;
      if (activeCourse) selectedCourseId = courseKey(activeCourse);

      const listEl = $('gl-gs-course-list');
      if (listEl) {
        const listSig = `${courseCategory}|${q}|${activeCourse ? courseKey(activeCourse) : ''}|${filtered.map((c) => `${courseKey(c)}:${c.name}:${c.par}:${c.holes}:${c.difficulty || ''}`).join(',')}`;
        if (listEl.dataset.sig !== listSig) {
          listEl.dataset.sig = listSig;
          listEl.innerHTML = filtered.length ? filtered.map((c) => {
            const cKey = courseKey(c);
            const isOpcd = /OPCD/i.test(c.designer || '');
            const isSel = activeCourse && cKey === courseKey(activeCourse);
            const parVal = Number.isFinite(Number(c.par)) ? Number(c.par) : 72;
            const holesVal = Number.isFinite(Number(c.holes)) ? Number(c.holes) : 18;
            return `
              <button type="button" class="vid-clip-item gl-course-item ${isSel ? 'selected' : ''}" data-gl-course="${esc(cKey)}">
                <div class="flex-row" style="justify-content:space-between;">
                  <strong class="gl-course-name">${esc(c.name)}</strong>
                  <span class="mono gl-course-meta">Par ${esc(parVal)} · ${esc(holesVal)}H${isOpcd ? ' · OPCD' : ''}</span>
                </div>
                <div class="gl-course-sub">${esc(c.location || '')}${c.designer ? ` · ${esc(c.designer)}` : ''} · ${esc(c.difficulty || 'moderate')}</div>
              </button>`;
          }).join('') : `
            <div class="sub-well muted" style="font-size:11.5px;">
              <div>No courses match current search/category filter.</div>
              <button type="button" class="btn btn-xs btn-cyan mt-8" id="gl-gs-clear-filters">↺ Reset Filters</button>
            </div>`;

          listEl.querySelectorAll('[data-gl-course]').forEach((b) => {
            b.onclick = () => {
              selectedCourseId = b.dataset.glCourse;
              api.updateStudioState?.({ gameLab: { selectedCourseId } });
              renderGspro(getState());
            };
          });
          const clearBtn = $('gl-gs-clear-filters');
          if (clearBtn) {
            clearBtn.onclick = () => {
              courseCategory = 'ALL';
              courseQuery = '';
              renderGspro(getState());
            };
          }
        }
      }

      const completedSet = new Set(opcdCompleted);
      const stagesEl = $('gl-gs-stages');
      if (stagesEl) {
        const stagesSig = `${opcdStage}|${opcdCompleted.join(',')}`;
        if (stagesEl.dataset.sig !== stagesSig) {
          stagesEl.dataset.sig = stagesSig;
          stagesEl.innerHTML = OPCD_STAGES.map((st) => {
            const isDone = completedSet.has(st.id);
            return `
              <div class="gl-stage-btn ${opcdStage === st.id ? 'active' : ''} ${isDone ? 'done' : ''}">
                <label style="display:flex;align-items:flex-start;gap:8px;cursor:pointer;flex:1;">
                  <input type="checkbox" data-gl-stage-done="${esc(st.id)}" ${isDone ? 'checked' : ''} aria-label="Mark ${esc(st.label)} complete" />
                  <span><strong>${esc(st.label)}</strong><div class="dim" style="font-size:10.5px;">${esc(st.detail)}</div></span>
                </label>
                <button type="button" class="badge ${opcdStage === st.id ? 'badge-cyan' : ''}" data-gl-stage="${esc(st.id)}" style="cursor:pointer;">${opcdStage === st.id ? 'ACTIVE' : 'Select'}</button>
              </div>`;
          }).join('');
          stagesEl.querySelectorAll('[data-gl-stage]').forEach((b) => {
            b.onclick = () => {
              opcdStage = b.dataset.glStage;
              api.updateStudioState?.({ gameLab: { opcdStage } });
              renderGspro(getState());
            };
          });
          stagesEl.querySelectorAll('[data-gl-stage-done]').forEach((chk) => {
            chk.onchange = (e) => {
              const id = chk.dataset.glStageDone;
              if (!VALID_OPCD_IDS.has(id)) return;
              const nextSet = new Set(opcdCompleted);
              if (e.target.checked) nextSet.add(id);
              else nextSet.delete(id);
              opcdCompleted = OPCD_STAGES.map((s) => s.id).filter((sid) => nextSet.has(sid));
              api.updateStudioState?.({ gameLab: { opcdCompleted } });
              renderGspro(getState());
            };
          });
        }
      }

      const detailEl = $('gl-gs-detail');
      if (detailEl) {
        if (!activeCourse) {
          detailEl.innerHTML = '<div class="muted" style="font-size:11.5px;">Clear filters or select a course on the left to inspect course prep, tees, and linked Drills Hub practice rounds.</div>';
        } else {
          const activeTeePairs = activeCourse.tees && typeof activeCourse.tees === 'object'
            ? Object.entries(activeCourse.tees)
                .filter(([, yds]) => Number(yds) > 0)
                .map(([teeName, yds]) => `${teeName.charAt(0).toUpperCase()}${teeName.slice(1)} ${Number(yds).toLocaleString()}y`)
            : [];
          const matchedRounds = customRounds.filter((r) => r && r.courseKey && activeCourse.id && r.courseKey === activeCourse.id);
          const parVal = Number.isFinite(Number(activeCourse.par)) ? Number(activeCourse.par) : 72;
          const holesVal = Number.isFinite(Number(activeCourse.holes)) ? Number(activeCourse.holes) : 18;
          const altVal = Number.isFinite(Number(activeCourse.altitudeFt)) && Number(activeCourse.altitudeFt) > 0
            ? `${Math.round(Number(activeCourse.altitudeFt))}ft`
            : '';

          detailEl.innerHTML = `
            <div class="head-row" style="margin-bottom:4px;">
              <div>
                <span class="kicker">${esc(activeCourse.location || 'Course Prep')} · ${esc(String(activeCourse.difficulty || '').toUpperCase())}${activeCourse.designer ? ` · ${esc(activeCourse.designer)}` : ''}</span>
                <h4 style="margin:0;color:#fff;font-size:16px;">${esc(activeCourse.name)}</h4>
              </div>
              <span class="badge badge-green">Par ${esc(parVal)} · ${esc(holesVal)}H${altVal ? ` · ${esc(altVal)}` : ''}</span>
            </div>
            <p class="muted" style="font-size:11.5px;margin:6px 0;">${esc(activeCourse.drillNote || 'No course drill note recorded.')}</p>
            ${activeTeePairs.length ? `<div class="dim mono" style="font-size:10.5px;margin-bottom:6px;">Tees: ${esc(activeTeePairs.join(' · '))}${activeCourse.holeRange ? ` · Range ${esc(activeCourse.holeRange)}` : ''}</div>` : ''}
            ${Array.isArray(activeCourse.bestFor) && activeCourse.bestFor.length ? `
              <div class="flex-row" style="gap:5px;flex-wrap:wrap;margin-bottom:6px;">
                ${activeCourse.bestFor.slice(0, 4).map((tag) => `<span class="badge">${esc(tag)}</span>`).join('')}
              </div>` : ''}
            ${matchedRounds.length ? `
              <div class="sub-well" style="padding:6px 8px;margin-bottom:6px;background:rgba(16,185,129,0.08);border-color:var(--green-bd);">
                <span class="kicker" style="margin:0;">LINKED CUSTOM PRACTICE ROUND (${matchedRounds.length})</span>
                ${matchedRounds.map((mr) => `<div style="font-size:11px;margin-top:2px;"><strong>${esc(mr.name)}</strong> (${esc(mr.attempts || mr.shots || 0)} reps · ${esc(mr.focus || '')})</div>`).join('')}
              </div>` : ''}
            ${Array.isArray(activeCourse.recommendedDrills) && activeCourse.recommendedDrills.length ? `
              <div class="flex-row" style="gap:6px;flex-wrap:wrap;margin-top:6px;">
                <span class="dim" style="font-size:10.5px;">Course Prep Drills:</span>
                ${activeCourse.recommendedDrills.slice(0, 3).map((did) => `<button type="button" class="btn btn-xs btn-cyan" data-gl-drill="${esc(did)}">${esc(drillTitleById.get(did) || did)} →</button>`).join('')}
              </div>` : ''}`;
          detailEl.querySelectorAll('[data-gl-drill]').forEach((b) => {
            b.onclick = () => openDrawerWithDrill(b.dataset.glDrill);
          });
        }
      }

      const prepEl = $('gl-gs-prep');
      if (prepEl) {
        const samplePins = [40, 58, 72, 85, 96, 108];
        prepEl.innerHTML = samplePins.map((yds) => {
          const rec = SG?.recommendWedgeFromMatrix ? SG.recommendWedgeFromMatrix(matrix, yds) : null;
          return `
            <div class="gl-hole-card">
              <div class="flex-row" style="justify-content:space-between;">
                <strong class="mono">${esc(yds)}y Window</strong>
                <span class="badge ${rec?.primary?.calibrated ? 'badge-green' : 'badge-cyan'}">${rec ? `${esc(rec.primary.club)} ${esc(rec.primary.arm)}` : '—'}</span>
              </div>
              <div class="muted" style="font-size:10.5px;margin-top:3px;">${rec ? `${esc(rec.primary.carry)}y carry · ${esc(rec.primary.hint)}` : 'No wedge card match'}</div>
            </div>`;
        }).join('');
      }

      updateDraftPreview();
    }

    function render(snap = getState(), animateNewFlight = false) {
      const gl = snap?.settings?.studio?.gameLab;
      if (!syncedFromStudio && gl && typeof gl === 'object') {
        syncedFromStudio = true;
        if (gl.activeTrack) activeTrack = gl.activeTrack;
        if (gl.rendererMode) rendererMode = gl.rendererMode;
        if (gl.cameraMode) cameraMode = gl.cameraMode;
        if (gl.opcdStage) opcdStage = gl.opcdStage;
        if (Array.isArray(gl.opcdCompleted)) {
          opcdCompleted = gl.opcdCompleted.filter((id) => VALID_OPCD_IDS.has(id));
        }
        if (gl.selectedCourseId) selectedCourseId = gl.selectedCourseId;
        if (golfGameStore) {
          if (gl.linksCourseId && gl.linksCourseId !== golfGameStore.state?.courseId) {
            golfGameStore.setCourse?.(gl.linksCourseId);
          }
          if (typeof gl.gimmeFt === 'number') golfGameStore.setGimmeFt(gl.gimmeFt);
          if (gl.teePreset && gl.teePreset !== golfGameStore.state?.teePreset) {
            golfGameStore.setTeePreset?.(gl.teePreset);
          }
          if (gl.gameMode && gl.gameMode !== golfGameStore.state?.gameMode) {
            golfGameStore.setGameMode?.(gl.gameMode);
          }
        }
      }

      if (typeof document !== 'undefined' && document.querySelectorAll) {
        document.querySelectorAll('#gl-track-seg button').forEach((b) => {
          b.classList.toggle('active', b.dataset.glTrack === activeTrack);
        });
      }
      if ($('gl-track-links')) $('gl-track-links').style.display = activeTrack === 'links' ? 'block' : 'none';
      if ($('gl-track-unreal')) $('gl-track-unreal').style.display = activeTrack === 'unreal' ? 'block' : 'none';
      if ($('gl-track-gspro')) $('gl-track-gspro').style.display = activeTrack === 'gspro' ? 'block' : 'none';

      syncRoutingMode(snap);

      if (activeTrack !== 'links') {
        stopLinksAnim();
        dispose3D();
      }
      if (activeTrack === 'links') renderLinks(snap, animateNewFlight);
      else if (activeTrack === 'unreal') renderUnreal(snap);
      else if (activeTrack === 'gspro') renderGspro(snap);
    }

    function handleIncomingShot(shot) {
      if (!golfGameStore || !shot || activeTrack !== 'links') return false;
      // A connector may send a shot again when its club data lands, even after the next shot: score it once.
      const shotId = shot.id === undefined || shot.id === null ? '' : String(shot.id);
      if (shotId) {
        if (handledShotIds.has(shotId)) return false;
        handledShotIds.add(shotId);
        if (handledShotIds.size > 500) handledShotIds.delete(handledShotIds.values().next().value);
      }
      // A real shot always wins: drop any replay and any pending Closest-to-Pin move (scoring does it).
      cancelReplay();
      if (ctpAdvanceTimer) {
        clearTimeout(ctpAdvanceTimer);
        ctpAdvanceTimer = null;
      }
      const snap = getState();
      if (typeof golfGameStore.setShapeOptions === 'function') {
        const isFoam = (shot.practiceMode || snap?.practiceMode || snap?.settings?.practiceMode) === 'almost';
        const hand = (snap?.handedness || snap?.settings?.handedness) === 'LH' ? 'LH' : 'RH';
        golfGameStore.setShapeOptions({ foamMode: isFoam, handedness: hand });
      }
      const curHole = golfGameStore.currentHole?.();
      if (curHole && curHole.shapeChallenge && golfGameStore.state.lie === 'holed') {
        golfGameStore.loadHole(golfGameStore.state.holeIdx, false);
      }
      const mgRes = golfGameStore.applyShot(shot);
      if (mgRes?.recorded) {
        linksAnimFlightRef = null;
        minimapAimTarget = null;
        if (golfGameStore.state.gameMode === 'ctp' && golfGameStore.state.ctpComplete) {
          const nonWater = (golfGameStore.state.ctpResults || []).filter((r) => r && r.outcome !== 'water' && Number.isFinite(r.proxFt));
          if (nonWater.length > 0) {
            const best = Math.min(...nonWater.map((r) => r.proxFt));
            const rawPrev = getState()?.settings?.studio?.gameLab?.ctpBestFt;
            const prevBest = (typeof rawPrev === 'number' && Number.isFinite(rawPrev)) ? rawPrev : null;
            if (prevBest === null || best < prevBest) {
              api.updateStudioState?.({ gameLab: { ctpBestFt: best } });
            }
          }
        }
        return true;
      }
      if (shotId) unscoredShotIds.add(shotId);
      return false;
    }

    /** The stroke Undo would take back in the game, or null. */
    function undoableShot() {
      return activeTrack === 'links' ? golfGameStore?.lastUndoable?.() || null : null;
    }

    /** Undo (or redo) a stroke in the game and bring the screen back in line with it. */
    function rewind(step) {
      if (!golfGameStore?.[step]) return null;
      // Nothing to put back (the round has moved on): leave a ball in the air alone.
      if (step === 'redoShot' ? golfGameStore.canRedo?.() === false : !golfGameStore.lastUndoable?.()) return null;
      // Anything still moving belongs to a turn that is about to change.
      cancelReplay();
      if (ctpAdvanceTimer) {
        clearTimeout(ctpAdvanceTimer);
        ctpAdvanceTimer = null;
      }
      stop2dLinksAnim();
      links3d?.cancelAnimations?.();
      flight3dActive = false;
      flightDone = null;
      const shot = golfGameStore[step]();
      if (!shot) return null;
      pendingShot = null;
      shownShot = null;
      minimapAimTarget = null;
      linksAnimFlightRef = golfGameStore.state.lastFlight;
      animatedFlightRef3d = golfGameStore.state.lastFlight;
      loadedHoleKey3d = null; // reload, so the undone tracer goes too
      renderLinks(getState(), false);
      return shot;
    }

    function goToNextHole() {
      stopLinksAnim();
      linksAnimFlightRef = null;
      minimapAimTarget = null;
      golfGameStore.nextHole();
      renderLinks(getState(), false);
    }

    /** The presentation overlay, when the course is one of the views on it right now. */
    function courseOnBigScreen() {
      const ov = $('present-overlay');
      const open = Boolean(ov?.classList && !ov.classList.contains('hidden'));
      return open && ov.querySelector?.('.links-canvas-wrap') ? ov : null;
    }

    function isGreenGridEffectivelyVisible() {
      const autoOn = Boolean(cameraMode === 'pin' || golfGameStore?.state?.lie === 'green');
      return greenGridOverride !== null ? greenGridOverride : autoOn;
    }

    function syncGridAndFlyoverButtons(is3d = Boolean(links3d && links3d.isMounted())) {
      const gridBtn = $('gl-grid-toggle');
      if (gridBtn) {
        const vis = is3d && isGreenGridEffectivelyVisible();
        gridBtn.classList?.toggle?.('btn-cyan', vis);
        gridBtn.textContent = vis ? 'Grid: ON [G]' : 'Grid [G]';
        gridBtn.disabled = !is3d;
      }
      const flyBtn = $('gl-flyover-btn');
      if (flyBtn) {
        const activeNow = Boolean(flyoverActive && links3d && links3d.isFlyoverActive?.());
        if (!activeNow && flyoverActive) flyoverActive = false;
        flyBtn.classList?.toggle?.('btn-amber', activeNow);
        flyBtn.textContent = activeNow ? '■ Stop [F]' : 'Flyover [F]';
        flyBtn.disabled = !is3d && !activeNow;
      }
    }

    function resetCamera() {
      cancelReplay();
      if (activeTrack === 'links' && links3d && links3d.isMounted()) {
        flyoverActive = false;
        links3d.resetCamera();
        syncGridAndFlyoverButtons(true);
      }
    }

    function toggleMinimap(forceVal = null) {
      showMinimap = typeof forceVal === 'boolean' ? forceVal : !showMinimap;
      if (activeTrack === 'links') {
        renderLinks(getState(), false);
      }
      return showMinimap;
    }

    function toggleGreenGrid(forceVal = null) {
      cancelReplay();
      const is3d = Boolean(links3d && links3d.isMounted());
      if (!is3d) {
        syncGridAndFlyoverButtons(false);
        return false;
      }
      const autoOn = Boolean(cameraMode === 'pin' || golfGameStore?.state?.lie === 'green');
      const curVis = isGreenGridEffectivelyVisible();
      const nextVis = forceVal === null || forceVal === undefined ? !curVis : Boolean(forceVal);
      greenGridOverride = nextVis === autoOn ? null : nextVis;
      links3d.setGreenGridVisible?.(greenGridOverride !== null ? greenGridOverride : nextVis);
      syncGridAndFlyoverButtons(true);
      return isGreenGridEffectivelyVisible();
    }

    function toggleFlyover() {
      cancelReplay();
      if (!links3d || !links3d.isMounted() || activeTrack !== 'links') {
        flyoverActive = false;
        syncGridAndFlyoverButtons(false);
        return false;
      }
      if (flyoverActive || links3d.isFlyoverActive?.()) {
        flyoverActive = false;
        links3d.cancelAnimations?.();
        settleDroppedFlight();
        syncGridAndFlyoverButtons(true);
        return false;
      }
      // Closest-to-Pin waiting to move on: do that first, so the flyover is of the hole that is next.
      if (ctpAdvanceTimer) {
        clearTimeout(ctpAdvanceTimer);
        ctpAdvanceTimer = null;
        golfGameStore.advanceCtpHole?.();
        renderLinks(getState(), false);
      }
      const started = Boolean(links3d.startFlyover?.(() => {
        flyoverActive = false;
        syncGridAndFlyoverButtons(Boolean(links3d && links3d.isMounted()));
      }));
      flyoverActive = started && Boolean(links3d.isFlyoverActive?.());
      settleDroppedFlight();
      syncGridAndFlyoverButtons(Boolean(links3d && links3d.isMounted()));
      return started;
    }

    function handleMinimapClick(ev) {
      if (!ev || !golfGameStore || activeTrack !== 'links') return null;
      const gs = golfGameStore.state;
      const hole = golfGameStore.currentHole?.();
      const cvs = $('gl-minimap-canvas');
      if (!gs || !hole || !cvs || gs.lie === 'holed') return null;
      const holeKey = `${gs.courseId || 'shotlab_links'}:${hole.id}`;
      if (!lastMinimapTransform || lastMinimapTransform.holeKey !== holeKey) {
        renderMinimap(hole, gs);
      }
      const xf = lastMinimapTransform;
      if (!xf || xf.holeKey !== holeKey) return null;

      let px;
      let py;
      if (typeof cvs.getBoundingClientRect === 'function' && Number.isFinite(ev.clientX) && Number.isFinite(ev.clientY)) {
        const rect = cvs.getBoundingClientRect();
        const rw = Math.max(1, Number(rect.width) || xf.W);
        const rh = Math.max(1, Number(rect.height) || xf.H);
        px = ((ev.clientX - rect.left) / rw) * xf.W;
        py = ((ev.clientY - rect.top) / rh) * xf.H;
      } else {
        px = Number(ev.offsetX ?? ev.x);
        py = Number(ev.offsetY ?? ev.y);
      }
      if (!Number.isFinite(px) || !Number.isFinite(py)) return null;
      // Ignore clicks on top radar header strip & bottom footer hint strip
      if (py < 19 || py > xf.H - 13) return null;

      const wx = xf.invX(px);
      const wy = xf.invY(py);
      const ball = gs.ballPos || { x: 0, y: 0 };
      const pinX = hole.green?.cx ?? 0;
      const pinY = hole.green?.cy ?? hole.yds ?? 137;
      const dxTarget = wx - ball.x;
      const dyTarget = wy - ball.y;
      const carryYds = Math.round(Math.hypot(dxTarget, dyTarget));
      if (carryYds < 2) return null;

      const pinAngle = Math.atan2(pinX - ball.x, pinY - ball.y);
      const clickAngle = Math.atan2(dxTarget, dyTarget);
      const rawDeg = Math.atan2(Math.sin(clickAngle - pinAngle), Math.cos(clickAngle - pinAngle)) * (180 / Math.PI);
      let nextAimDeg = Math.max(-35, Math.min(35, Math.round(rawDeg * 10) / 10));
      let nextCarry = carryYds;
      let nextX = wx;
      let nextY = wy;
      if (typeof golfGameStore.setAimTarget === 'function') {
        const tgt = golfGameStore.setAimTarget(wx, wy);
        if (!tgt) return null;
        nextAimDeg = tgt.aimDeg;
        nextCarry = tgt.carryYds;
        nextX = tgt.x;
        nextY = tgt.y;
      } else {
        nextAimDeg = Math.max(-20, Math.min(20, Math.round(rawDeg)));
        (golfGameStore.setAimOffset || golfGameStore.setAim)?.(nextAimDeg);
      }
      minimapAimTarget = {
        holeKey,
        x: nextX,
        y: nextY,
        carryYds: nextCarry,
        aimDeg: nextAimDeg,
      };
      renderLinks(getState(), false);
      return minimapAimTarget;
    }

    /** [I] replays the last shot (or stops the replay), [E] expands or shrinks its card, on the Game Lab course and the presentation slide. */
    function handleReplayKey(ev, k) {
      const tag = String(ev.target?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || ev.target?.isContentEditable || ev.repeat) return;
      if (typeof document !== 'undefined' && document.querySelector?.('dialog[open]')) return;
      if (activeTrack !== 'links') return;
      const shown = (id) => {
        const el = $(id);
        return Boolean(el && el.classList && !el.classList.contains('hidden'));
      };
      if (shown('mat-glance-overlay') || shown('kids-zone-overlay')) return;
      if (shown('present-overlay')) {
        if (!$('present-overlay').querySelector?.('.links-canvas-wrap')) return;
      } else {
        const modeEl = $('mode-gamelab');
        if (modeEl && modeEl.classList && !modeEl.classList.contains('active')) return;
      }
      if (!replaying && !golfGameStore?.state?.lastShot) return;
      ev.preventDefault?.();
      ev.stopImmediatePropagation?.();
      ev.stopPropagation?.();
      if (k === 'i') toggleReplay();
      else if (k === 'e') lastShotCard?.toggleSize?.();
      else cancelReplay();
    }

    function init() {
      if (initialized) return;
      initialized = true;

      if (typeof document !== 'undefined' && document.querySelectorAll) {
        document.querySelectorAll('#gl-track-seg button').forEach((b) => {
          b.onclick = () => {
            activeTrack = b.dataset.glTrack || 'links';
            api.updateStudioState?.({ gameLab: { activeTrack } });
            render(getState(), false);
          };
        });
        document.querySelectorAll('#gl-links-view-seg button').forEach((b) => {
          b.onclick = () => {
            const nextView = b.dataset.glView === '2d' ? '2d' : '3d';
            cancelReplay();
            rendererMode = nextView;
            api.updateStudioState?.({ gameLab: { rendererMode: nextView } });
            renderLinks(getState(), false);
          };
        });
        document.querySelectorAll('#gl-cam-seg button').forEach((b) => {
          b.onclick = () => {
            const nextCam = ['tee', 'chase', 'pin', 'broadcast'].includes(b.dataset.glCam) ? b.dataset.glCam : 'tee';
            cancelReplay();
            cameraMode = nextCam;
            if (links3d && links3d.isMounted()) links3d.setCameraMode(nextCam);
            api.updateStudioState?.({ gameLab: { cameraMode: nextCam } });
            renderLinks(getState(), false);
          };
        });
      }

      if ($('gl-atmo-select')) {
        $('gl-atmo-select').onchange = (e) => {
          const val = String(e.target.value || 'daylight');
          cancelReplay();
          if (links3d && links3d.isMounted() && links3d.setAtmosphere) {
            links3d.setAtmosphere(val);
          }
          renderLinks(getState(), false);
        };
      }
      if ($('gl-ghost-select')) {
        $('gl-ghost-select').onchange = (e) => {
          golfGameStore?.setGhostMode?.(e.target.value);
          renderLinks(getState(), false);
        };
      }
      if ($('gl-cond-select')) {
        $('gl-cond-select').onchange = (e) => {
          golfGameStore?.setConditions?.({ windPreset: e.target.value });
          renderLinks(getState(), false);
        };
      }
      if ($('gl-sunday-pins-btn')) {
        $('gl-sunday-pins-btn').onclick = () => {
          const cur = golfGameStore?.state?.pinPreset || 'standard';
          const next = cur === 'sunday' ? 'standard' : 'sunday';
          golfGameStore?.setConditions?.({ pinPreset: next });
          loadedHoleKey3d = null;
          renderLinks(getState(), false);
        };
      }

      if ($('gl-cam-reset')) {
        $('gl-cam-reset').onclick = () => resetCamera();
      }
      if ($('gl-map-toggle')) {
        $('gl-map-toggle').onclick = () => toggleMinimap();
      }
      if ($('gl-grid-toggle')) {
        $('gl-grid-toggle').onclick = () => toggleGreenGrid();
      }
      if ($('gl-flyover-btn')) {
        $('gl-flyover-btn').onclick = () => toggleFlyover();
      }
      if ($('gl-minimap-canvas')) {
        $('gl-minimap-canvas').onclick = (ev) => handleMinimapClick(ev);
      }
      if (!keydownHandler) {
        keydownHandler = (ev) => {
          if (!ev || ev.metaKey || ev.ctrlKey || ev.altKey) return;
          const k = String(ev.key || '').toLowerCase();
          if (k === 'i' || k === 'e' || (k === 'escape' && replaying)) {
            handleReplayKey(ev, k);
            return;
          }
          const isArrow = k === 'arrowleft' || k === 'arrowright' || k === 'arrowup' || k === 'arrowdown';
          // On the big screen the course takes the arrows (aim). Once the hole is over, Enter is the next hole.
          const bigCourse = courseOnBigScreen();
          const holed = golfGameStore?.state?.lie === 'holed';
          // A button reached by keyboard keeps its own Enter.
          const onButton = /^(BUTTON|A)$/.test(String(ev.target?.tagName || '')) && Boolean(ev.target.matches?.(':focus-visible'));
          const nextKey = k === 'enter' && holed && !ev.repeat && !onButton && golfGameStore.state.gameMode !== 'ctp';
          if (k !== 'm' && k !== 'g' && k !== 'f' && !isArrow && !nextKey) return;
          const tag = String(ev.target?.tagName || '').toUpperCase();
          if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || ev.target?.isContentEditable) return;
          if (typeof document !== 'undefined' && document.querySelector?.('dialog[open]')) return;
          const modeEl = $('mode-gamelab');
          if (!bigCourse && modeEl && modeEl.classList && !modeEl.classList.contains('active')) return;
          if (activeTrack !== 'links') return;
          const mgOv = $('mat-glance-overlay');
          if (mgOv && mgOv.classList && !mgOv.classList.contains('hidden')) return;
          const kzOv = $('kids-zone-overlay');
          if (kzOv && kzOv.classList && !kzOv.classList.contains('hidden')) return;
          const presOv = $('present-overlay');
          if (presOv && presOv.classList && !presOv.classList.contains('hidden')) {
            // Only aim and next-hole reach past the presentation; with the hole over, arrows change view.
            if (!bigCourse || !(nextKey || (isArrow && !holed))) return;
          }
          ev.preventDefault?.();
          ev.stopImmediatePropagation?.();
          ev.stopPropagation?.();
          if (nextKey) {
            goToNextHole();
            return;
          }
          if (bigCourse) onAim();
          if (k === 'm') toggleMinimap();
          else if (k === 'g') toggleGreenGrid();
          else if (k === 'f') toggleFlyover();
          else if (isArrow && golfGameStore && golfGameStore.state?.lie !== 'holed') {
            const onG = golfGameStore.state?.lie === 'green';
            const latStep = onG ? (ev.shiftKey ? 0.25 / 3 : 1 / 3) : (ev.shiftKey ? 1 : 5);
            const distStep = onG ? (ev.shiftKey ? 0.5 : 1) : (ev.shiftKey ? 5 : 10);
            if (k === 'arrowleft') golfGameStore.nudgeAimTarget?.(-latStep, 0);
            else if (k === 'arrowright') golfGameStore.nudgeAimTarget?.(latStep, 0);
            else if (k === 'arrowup') golfGameStore.nudgeAimTarget?.(0, distStep);
            else if (k === 'arrowdown') golfGameStore.nudgeAimTarget?.(0, -distStep);
            const curGs = golfGameStore.state;
            const curH = golfGameStore.currentHole?.();
            if (curGs?.aimTarget && curH) {
              minimapAimTarget = {
                holeKey: `${curGs.courseId || 'shotlab_links'}:${curH.id}`,
                x: curGs.aimTarget.x,
                y: curGs.aimTarget.y,
                carryYds: curGs.aimTarget.carryYds,
                aimDeg: curGs.aimTarget.aimDeg,
              };
            }
            renderLinks(getState(), false);
          }
        };
        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
          window.addEventListener('keydown', keydownHandler, true);
        } else if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
          document.addEventListener('keydown', keydownHandler, true);
        }
      }
      if ($('gl-course-select')) {
        $('gl-course-select').onchange = (e) => {
          const courseId = golfGameStore?.setCourse?.(e.target.value) || 'shotlab_links';
          stopLinksAnim();
          linksAnimFlightRef = null;
          minimapAimTarget = null;
          loadedHoleKey3d = null;
          api.updateStudioState?.({ gameLab: { linksCourseId: courseId } });
          syncRoutingMode(getState());
          renderLinks(getState(), false);
        };
      }
      if ($('gl-mode-select')) {
        $('gl-mode-select').onchange = (e) => {
          const mode = golfGameStore?.setGameMode?.(e.target.value) || 'solo';
          stopLinksAnim();
          linksAnimFlightRef = null;
          minimapAimTarget = null;
          // A round brought back shows as it was: its last result on the card, nothing flying again.
          const gs = golfGameStore?.state;
          if (gs) {
            shownShot = gs.lastShot || null;
            pendingShot = null;
            linksAnimFlightRef = gs.lastFlight;
            animatedFlightRef3d = gs.lastFlight;
            loadedHoleKey3d = null;
          }
          api.updateStudioState?.({ gameLab: { gameMode: mode, ...(gs?.courseId ? { linksCourseId: gs.courseId } : {}) } });
          syncRoutingMode(getState());
          renderLinks(getState(), false);
        };
      }
      if ($('gl-tee-select')) {
        $('gl-tee-select').onchange = (e) => {
          const tee = golfGameStore?.setTeePreset?.(e.target.value) || 'back';
          minimapAimTarget = null;
          api.updateStudioState?.({ gameLab: { teePreset: tee } });
          renderLinks(getState(), false);
        };
      }
      if ($('gl-btn-save-round')) {
        $('gl-btn-save-round').onclick = async () => {
          const sum = golfGameStore?.getScorecardSummary?.();
          if (!sum) return;
          if (sum.mode === 'ctp' ? ((sum.ctp?.attempts || 0) <= 0) : ((sum.holesPlayed || 0) <= 0)) {
            showToast(sum.mode === 'ctp' ? 'Hit at least 1 CTP shot before saving.' : 'Complete at least 1 hole before saving.');
            return;
          }
          const payload = {
            id: `glr_${Date.now()}`,
            ts: new Date().toISOString(),
            courseId: sum.courseId || golfGameStore?.state?.courseId || 'shotlab_links',
            courseName: sum.courseName || golfGameStore?.getCourse?.()?.name || 'ShotLab Links',
            mode: sum.mode,
            teePreset: sum.teePreset,
            holeCount: sum.mode === 'ctp' ? Math.max(1, sum.ctp?.attempts || 1) : sum.holesPlayed,
            totalStrokes: sum.totalStrokes || null,
            totalPar: sum.completedPar || sum.coursePar,
            bestFt: sum.ctp?.bestFt ?? null,
            avgFt: sum.ctp?.avgFt ?? null,
            players: sum.mode === 'scramble' ? (sum.scramble?.players || []).map((p) => p.name) : [],
            holeScores: (sum.scores || []).map((s) => s.strokes),
          };
          const res = await api.saveGameLabRound?.(payload);
          if (res?.ok) {
            savedRounds = Array.isArray(res.rounds) ? res.rounds : savedRounds;
            roundsLoaded = true;
            renderLeaderboard();
            showToast('Saved Game Lab round!');
          } else {
            showToast(res?.error || 'Could not save round');
          }
        };
      }

      if ($('mg-btn-sim')) {
        $('mg-btn-sim').onclick = () => {
          minimapAimTarget = null;
          golfGameStore?.simulateTestSwing('good');
          renderLinks(getState(), true);
        };
      }
      if ($('gl-shape-demo-btn')) {
        $('gl-shape-demo-btn').onclick = () => {
          minimapAimTarget = null;
          golfGameStore?.simulateShapeDemo?.('pass');
          renderLinks(getState(), true);
        };
      }
      if ($('gl-shape-retry-btn')) {
        $('gl-shape-retry-btn').onclick = () => {
          stopLinksAnim();
          linksAnimFlightRef = null;
          minimapAimTarget = null;
          golfGameStore?.loadHole?.(golfGameStore.state.holeIdx);
          renderLinks(getState(), false);
        };
      }
      if ($('mg-btn-sim-slice')) {
        $('mg-btn-sim-slice').onclick = () => {
          minimapAimTarget = null;
          golfGameStore?.simulateTestSwing('slice');
          renderLinks(getState(), true);
        };
      }
      if ($('mg-btn-sim-water')) {
        $('mg-btn-sim-water').onclick = () => {
          minimapAimTarget = null;
          golfGameStore?.simulateTestSwing('water');
          renderLinks(getState(), true);
        };
      }
      if ($('mg-btn-reset')) {
        $('mg-btn-reset').onclick = () => {
          stopLinksAnim();
          linksAnimFlightRef = null;
          minimapAimTarget = null;
          golfGameStore?.resetRound();
          renderLinks(getState(), false);
        };
      }

      // Track B static controls
      if ($('gl-ue-ping')) {
        $('gl-ue-ping').onclick = async () => {
          const res = await api.getBridgeStatus?.();
          unrealPingStatus = res || { online: false, error: 'IPC unavailable' };
          unrealPingError = res?.online ? '' : (res?.error || 'bridge_offline');
          renderUnreal(getState());
          showToast(res?.online ? `Bridge online on :${res.port}` : `Bridge offline (${unrealPingError})`);
        };
      }
      if ($('gl-ue-send-shot')) {
        $('gl-ue-send-shot').onclick = async () => {
          const club = $('gl-ue-shot-club')?.value || '7I';
          const rawSpd = ($('gl-ue-shot-speed')?.value || '').trim();
          const payload = { club, count: 1, replay_delay: 1.0 };
          if (rawSpd !== '' && Number.isFinite(Number(rawSpd))) payload.ball_speed = Number(rawSpd);
          const res = await api.sendBridgeTestShot?.(payload);
          const port = unrealPingStatus?.port || getState()?.simwatchPort || 8765;
          unrealLastShotMsg = res?.ok ? `Injected ${club} via :${port}/api/simulate-shot` : (res?.error || 'Failed');
          if ($('gl-ue-send-result')) $('gl-ue-send-result').textContent = unrealLastShotMsg;
          showToast(res?.ok ? `Sent ${club} test shot to SimWatch Bridge` : (res?.error || 'Bridge offline'));
        };
      }
      if ($('gl-ue-copy-cfg')) {
        $('gl-ue-copy-cfg').onclick = async () => {
          const st = getState();
          const port = unrealPingStatus?.port || st?.simwatchPort || 8765;
          const cfgTxt = JSON.stringify({
            simwatchSseUrl: `http://127.0.0.1:${port}/api/events`,
            shotIngestUrl: `http://127.0.0.1:${st?.obsPort || 8766}/api/ingest/shot`,
            companionPathsNote: 'unreal/ paths are in the optional SimWatch companion repo, not in ShotLab',
            uePluginPath: 'unreal/ShotLabSimWatch/',
            ueMcpCourseScript: 'unreal/mcp_course_gen/ue_editor_build_course.py',
            obsPort: st?.obsPort || 8766,
            kinoveaUdpPort: 8875,
            unrealTarget: '5.8 / 5.9+ (Borderless Windowed for OBS PiP)',
          }, null, 2);
          const ok = await api.copyText?.(cfgTxt);
          showToast(ok === false ? 'Clipboard copy blocked in browser preview.' : 'Copied UE5 / SimWatch MCP config to clipboard!');
        };
      }

      // Track C static filter toolbar + Neighborhood Draft form
      if ($('gl-gs-cat')) {
        $('gl-gs-cat').onchange = (e) => {
          courseCategory = e.target.value || 'ALL';
          renderGspro(getState());
        };
      }
      if ($('gl-gs-search')) {
        $('gl-gs-search').oninput = (e) => {
          courseQuery = e.target.value || '';
          renderGspro(getState());
        };
      }
      for (const draftId of ['gl-gs-draft-name', 'gl-gs-draft-loc', 'gl-gs-draft-designer', 'gl-gs-draft-par']) {
        if ($(draftId)) $(draftId).oninput = () => updateDraftPreview();
      }
      for (const draftSel of ['gl-gs-draft-holes', 'gl-gs-draft-diff']) {
        if ($(draftSel)) $(draftSel).onchange = () => updateDraftPreview();
      }
      if ($('gl-gs-draft-cats') && typeof $('gl-gs-draft-cats').querySelectorAll === 'function') {
        $('gl-gs-draft-cats').querySelectorAll('input[type="checkbox"]').forEach((chk) => {
          chk.onchange = () => updateDraftPreview();
        });
      }
      const applyDraftPreset = (preset, toastMsg) => {
        if (!preset) return;
        if ($('gl-gs-draft-name')) $('gl-gs-draft-name').value = preset.name;
        if ($('gl-gs-draft-loc')) $('gl-gs-draft-loc').value = preset.location;
        if ($('gl-gs-draft-designer')) $('gl-gs-draft-designer').value = preset.designer;
        if ($('gl-gs-draft-diff')) $('gl-gs-draft-diff').value = preset.difficulty;
        if ($('gl-gs-draft-holes')) $('gl-gs-draft-holes').value = String(preset.holes);
        if ($('gl-gs-draft-par')) $('gl-gs-draft-par').value = String(preset.par);
        const catWrap = $('gl-gs-draft-cats');
        if (catWrap && typeof catWrap.querySelectorAll === 'function') {
          const presetCatSet = new Set(preset.categories);
          catWrap.querySelectorAll('input[type="checkbox"]').forEach((chk) => {
            chk.checked = presetCatSet.has(chk.value);
          });
        }
        updateDraftPreview();
        showToast(toastMsg || `Loaded ${preset.name} OPCD draft preset!`);
      };
      if ($('gl-gs-preset-windsor')) {
        $('gl-gs-preset-windsor').onclick = () => {
          applyDraftPreset(WINDSOR_DRAFT_PRESET, 'Loaded Windsor Golf Club OPCD draft preset!');
        };
      }
      if ($('gl-gs-preset-woodcreek')) {
        $('gl-gs-preset-woodcreek').onclick = () => {
          applyDraftPreset(WOODCREEK_DRAFT_PRESET, 'Loaded Woodcreek Golf Club OPCD draft preset!');
        };
      }
      if ($('gl-gs-preset-morgancreek')) {
        $('gl-gs-preset-morgancreek').onclick = () => {
          applyDraftPreset(MORGAN_CREEK_DRAFT_PRESET, 'Loaded Morgan Creek Golf Club OPCD draft preset!');
        };
      }
      if ($('gl-gs-copy-snippet')) {
        $('gl-gs-copy-snippet').onclick = async () => {
          const snippet = buildCourseDraftSnippet();
          updateDraftPreview();
          const ok = await api.copyText?.(snippet);
          showToast(ok === false ? 'Clipboard blocked — copy from preview box.' : 'Copied validated Drills Hub JS course snippet!');
        };
      }

      // Resize handler for 3D WebGL & 2.5D fallback canvas
      const scheduleCanvasRedraw = () => {
        if (activeTrack !== 'links' || linksAnimRaf) return;
        const cvs3d = $('links-3d-canvas');
        const cvs2d = $('links-canvas');
        const modeEl = $('mode-gamelab');
        const inPresent = Boolean((cvs3d || cvs2d)?.closest?.('#present-overlay'));
        if ((!cvs3d && !cvs2d) || (!inPresent && modeEl && !modeEl.classList.contains('active'))) return;
        if (resizeTimer) clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          resizeTimer = null;
          if (activeTrack !== 'links' || linksAnimRaf) return;
          if (links3d && links3d.isMounted() && cvs3d) {
            links3d.resize(cvs3d.clientWidth, cvs3d.clientHeight);
          } else if (cvs2d) {
            getGolfGameApi()?.renderGolfHoleCanvas?.(cvs2d, golfGameStore?.state, 1.0);
          }
        }, 120);
      };
      const wrap = ($('links-3d-canvas') || $('links-canvas'))?.parentElement;
      if (wrap && typeof ResizeObserver === 'function') {
        resizeObserver = new ResizeObserver(scheduleCanvasRedraw);
        resizeObserver.observe(wrap);
      } else if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        resizeWindowHandler = scheduleCanvasRedraw;
        window.addEventListener('resize', resizeWindowHandler);
      }
    }

    return {
      init,
      render,
      stopLinksAnim,
      onLeaveMode,
      destroy,
      resetCamera,
      toggleMinimap,
      toggleGreenGrid,
      toggleFlyover,
      handleMinimapClick,
      renderMinimap,
      handleIncomingShot,
      buildCourseDraftSnippet,
      buildNeighborhoodDraftSnippet: buildCourseDraftSnippet,
      // Also true while the result is held and during a replay, so presentation mode does not move on.
      isFlightAnimating: () => Boolean(linksAnimRaf || replaying || links3d?.isDwelling?.() || (flight3dActive && links3d?.isMounted?.())),
      toggleReplay,
      cancelReplay,
      isReplaying: () => replaying,
      undoableShot,
      undoShot: () => rewind('undoShot'),
      redoShot: () => rewind('redoShot'),
      isUnscoredShot: (id) => unscoredShotIds.has(id),
      getLastShotShown: () => shownShot,
      ensureLinksTrack: () => {
        if (activeTrack !== 'links') activeTrack = 'links';
      },
      forceResize: () => {
        const cvs3d = $('links-3d-canvas');
        const cvs2d = $('links-canvas');
        if (links3d && links3d.isMounted() && cvs3d && cvs3d.clientWidth > 0 && cvs3d.clientHeight > 0) {
          links3d.resize(cvs3d.clientWidth, cvs3d.clientHeight);
        } else if (cvs2d && cvs2d.clientWidth > 0) {
          getGolfGameApi()?.renderGolfHoleCanvas?.(cvs2d, golfGameStore?.state, 1.0);
        }
      },
      getActiveTrack: () => activeTrack,
      getSelectedCourseId: () => selectedCourseId,
      getRendererMode: () => rendererMode,
      getCameraMode: () => cameraMode,
      isMinimapVisible: () => showMinimap,
      isGreenGridVisible: () => isGreenGridEffectivelyVisible(),
      getMinimapAimTarget: () => minimapAimTarget,
      isFlyoverActive: () => Boolean(flyoverActive && links3d && links3d.isFlyoverActive?.()),
      isLinks3DMounted: () => Boolean(links3d && links3d.isMounted()),
    };
  }

  const api = {
    OPCD_STAGES,
    createGameLabController,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof root !== 'undefined' && root) root.ShotLabGameLab = api;
})(typeof window !== 'undefined' ? window : globalThis);
