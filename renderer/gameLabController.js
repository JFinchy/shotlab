/**
 * ShotLab 05 Game Lab Controller (UMD module).
 * Orchestrates Track A (ShotLab Links 3D WebGL + 2.5D Fallback, Solo/CTP/Family Scramble),
 * Track B (Unreal 5.8/5.9 MCP Bridge & live shot-source status), and
 * Track C (GSPro OPCD Course Prep & Validated Snippet Generator).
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
  };

  function createGameLabController(deps = {}) {
    const {
      $,
      esc,
      api = {},
      getState = () => null,
      openDrawerWithDrill = () => {},
      showToast = () => {},
      golfGameStore = null,
    } = deps;

    let activeTrack = 'links';
    let rendererMode = '3d';
    let cameraMode = 'tee';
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
    let links3d = null;
    let loadedHoleKey3d = null;
    let animatedFlightRef3d = null;
    let lastPushedRouting = null;
    let resizeObserver = null;
    let resizeWindowHandler = null;
    let resizeTimer = null;
    let ctpAdvanceTimer = null;
    let syncedFromStudio = false;
    let initialized = false;

    const getShortGameApi = () => (typeof window !== 'undefined' ? window.ShotLabShortGame : root.ShotLabShortGame);
    const getGolfGameApi = () => (typeof window !== 'undefined' ? window.ShotLabGolfGame : root.ShotLabGolfGame);
    const getLinks3DApi = () => (typeof window !== 'undefined' ? window.ShotLabLinks3D : root.ShotLabLinks3D);

    function stop2dLinksAnim() {
      if (linksAnimRaf) {
        if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(linksAnimRaf);
        linksAnimRaf = null;
      }
    }

    function stopLinksAnim() {
      stop2dLinksAnim();
      if (ctpAdvanceTimer) {
        clearTimeout(ctpAdvanceTimer);
        ctpAdvanceTimer = null;
      }
      links3d?.cancelAnimations?.();
    }

    function scheduleCtpAdvance(isWaterShot) {
      if (ctpAdvanceTimer) {
        clearTimeout(ctpAdvanceTimer);
        ctpAdvanceTimer = null;
      }
      const reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      if (typeof requestAnimationFrame !== 'function' || reducedMotion) {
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
      }, isWaterShot ? 650 : 550);
    }

    function dispose3D() {
      if (links3d) {
        try { links3d.dispose(); } catch {}
        links3d = null;
      }
      loadedHoleKey3d = null;
      animatedFlightRef3d = null;
    }

    function syncRoutingMode(snap = getState()) {
      if (snap?.kidsMode) return;
      const gs = golfGameStore?.state;
      const gm = gs?.gameMode || 'solo';
      const desired = (activeTrack === 'links' && (gm === 'ctp' || gm === 'scramble'))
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
      if ((lastPushedRouting && lastPushedRouting !== 'practice') || (authMode && authMode !== 'practice' && authMode !== 'kids')) {
        lastPushedRouting = 'practice';
        if (!getState()?.kidsMode) {
          api.setShotRoutingMode?.('practice');
        }
      }
    }

    function destroy() {
      onLeaveMode();
      if (resizeObserver) {
        try { resizeObserver.disconnect(); } catch {}
        resizeObserver = null;
      }
      if (resizeWindowHandler && typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('resize', resizeWindowHandler);
        resizeWindowHandler = null;
      }
      initialized = false;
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
          }
        }
        if (links3d && links3d.isMounted()) {
          const hKey = `${gs.courseId || 'shotlab_links'}:${hole.id}`;
          if (loadedHoleKey3d !== hKey) {
            const loadGs = (animateNewFlight && gs.lastFlight && gs.lastFlight.from)
              ? { ...gs, ballPos: gs.lastFlight.from }
              : gs;
            links3d.loadHole(hole, loadGs);
            loadedHoleKey3d = hKey;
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
            const onDone = hasCtpNext
              ? () => scheduleCtpAdvance(pendingFlight?.outcome === 'water')
              : undefined;
            links3d.animateFlight(pendingFlight, onDone);
            const curKey = `${golfGameStore?.state?.courseId || 'shotlab_links'}:${golfGameStore?.currentHole?.()?.id}`;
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
      if (!animateNewFlight && gs.gameMode === 'ctp' && gs.ctpPendingNextHole !== null && gs.ctpPendingNextHole !== undefined && !ctpAdvanceTimer) {
        scheduleCtpAdvance(gs.lastFlight?.outcome === 'water');
        GG.renderGolfHoleCanvas(cvs2d, gs, 1.0);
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
          if (gs.gameMode === 'ctp' && gs.ctpPendingNextHole !== null && gs.ctpPendingNextHole !== undefined) {
            ctpAdvanceTimer = setTimeout(() => {
              ctpAdvanceTimer = null;
              if (activeTrack === 'links') {
                golfGameStore?.advanceCtpHole?.();
                renderLinks(getState(), false);
              }
            }, 450);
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

      // Sync top controls
      if (typeof document !== 'undefined' && document.querySelectorAll) {
        document.querySelectorAll('#gl-links-view-seg button').forEach((b) => {
          b.classList.toggle('active', b.dataset.glView === (webglAvail ? rendererMode : '2d'));
        });
        document.querySelectorAll('#gl-cam-seg button').forEach((b) => {
          b.classList.toggle('active', b.dataset.glCam === cameraMode);
        });
      }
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
        teeSel.value = gs.teePreset || 'back';
        teeSel.disabled = gs.gameMode === 'scramble';
      }

      const routingBadge = $('gl-routing-badge');
      if (routingBadge) {
        const isArcade = gs.gameMode === 'ctp' || gs.gameMode === 'scramble';
        routingBadge.textContent = isArcade ? 'Arcade Quarantined · Dad DB Safe' : 'Solo · Live Stats';
        routingBadge.className = `badge ${isArcade ? 'badge-amber' : 'badge-green'}`;
      }

      const titleEl = $('gl-links-title');
      if (titleEl) {
        const coursePrefix = activeCourse.id !== 'shotlab_links' ? `${activeCourse.name} · ` : '';
        titleEl.textContent = `${coursePrefix}Hole #${hole.num}: ${hole.name} · Par ${hole.par} · ${gs.remainingYds}y (${hole.windLabel})${webglAvail && rendererMode === '3d' ? '' : ' · 2.5D'}`;
      }

      const holesEl = $('gl-links-holes');
      if (holesEl) {
        const isCompact18 = activeHoles.length > 9;
        const holesSig = `${gs.courseId || 'shotlab_links'}|${gs.holeIdx}|${(gs.holeScores || []).join(',')}`;
        if (holesEl.dataset.sig !== holesSig) {
          holesEl.dataset.sig = holesSig;
          holesEl.innerHTML = activeHoles.map((h, i) => {
            const sc = gs.holeScores[i];
            const scoreCls = gs.holeIdx === i
              ? 'btn-cyan'
              : (typeof sc === 'number'
                ? (sc < h.par ? 'btn-score-birdie' : sc === h.par ? 'btn-score-par' : 'btn-score-bogey')
                : '');
            const pillTxt = isCompact18
              ? `#${h.num}${sc != null ? `·${sc}` : ''}`
              : `#${h.num} (${h.yds}y)${sc != null ? ` · ${sc}` : ''}`;
            const titleAttr = ` title="Hole #${h.num}: ${esc(h.name)} · Par ${h.par} · ${h.yds}y"`;
            const compactStyle = isCompact18 ? ' style="padding:2px 6px;min-width:34px;"' : '';
            return `<button type="button" class="btn btn-xs ${scoreCls}" data-gl-hole="${i}"${titleAttr}${compactStyle}>${pillTxt}</button>`;
          }).join('');
          holesEl.querySelectorAll('[data-gl-hole]').forEach((b) => {
            b.onclick = () => {
              stopLinksAnim();
              linksAnimFlightRef = null;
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
      if (gs.gameMode === 'ctp') {
        modeBannerHtml = `<div class="mt-8"><span class="badge badge-cyan">CTP ${gs.ctpAttempts}/${gs.ctpMaxAttempts}</span> <span class="dim" style="font-size:10.5px;">Best ${gs.ctpBestFt !== null ? `${gs.ctpBestFt}ft` : '—'} · Avg ${gs.ctpAvgFt !== null ? `${gs.ctpAvgFt}ft` : '—'} · GIR ${gs.ctpGirCount}</span></div>`;
      } else if (gs.gameMode === 'scramble') {
        const curPlayer = (gs.players || [])[gs.activePlayerIdx] || gs.players?.[0];
        modeBannerHtml = `<div class="mt-8"><span class="badge badge-cyan">Up Now: ${esc(curPlayer?.name || 'Player 1')}</span> <span class="dim" style="font-size:10.5px;">Shots in turn: ${(gs.scrambleCandidates || []).length}/${(gs.players || []).length}</span></div>`;
      }

      const showDropZone = gs.gameMode !== 'ctp'
        && gs.lie !== 'holed'
        && gs.lastFlight?.outcome === 'water'
        && gs.lastFlight?.holeIdx === gs.holeIdx
        && !gs.lastFlight?.dropZoneUsed
        && typeof golfGameStore.useDropZone === 'function';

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
          ${modeBannerHtml}
          ${showDropZone ? '<div class="mt-8"><button type="button" class="btn btn-xs btn-amber" id="gl-btn-dropzone">↗ Use Dry Drop Zone</button></div>' : ''}
          ${caddyRec ? `<div class="mt-8"><span class="badge badge-cyan">Caddie: ${esc(caddyRec.primary.club)} ${esc(caddyRec.primary.arm)} (${caddyRec.primary.carry}y)</span> <span class="dim" style="font-size:10.5px;">${esc(caddyRec.primary.hint)}</span></div>` : ''}`;
        const dzBtn = $('gl-btn-dropzone');
        if (dzBtn) {
          dzBtn.onclick = () => {
            golfGameStore.useDropZone();
            renderLinks(getState(), false);
          };
        }
      }

      const vpHud = $('gl-viewport-hud');
      if (vpHud) {
        const is3dActive = webglAvail && rendererMode === '3d';
        const camLabel = cameraMode === 'chase' ? 'Chase Cam' : cameraMode === 'pin' ? 'Pin Cam' : 'Tee Cam';
        const activePresetKey = gs.gameMode === 'scramble'
          ? ((gs.players || [])[gs.activePlayerIdx]?.teePreset || gs.teePreset || 'back')
          : (gs.teePreset || 'back');
        const teeLabel = GG.TEE_PRESETS?.[activePresetKey]?.label || 'Back';
        const windDeg = Number.isFinite(Number(hole.windDirDeg))
          ? Number(hole.windDirDeg)
          : Math.round(Math.atan2(hole.windVecX || 0, hole.windVecY || 0) * (180 / Math.PI));
        const fl = gs.lastFlight && gs.lastFlight.holeIdx === gs.holeIdx ? gs.lastFlight : null;
        const flOutcomeTxt = fl
          ? (fl.outcome === 'water' ? 'Splash' : fl.outcome === 'holed' ? 'HOLED' : `${fl.proxFt} ft`)
          : '';
        const vpLeftTop = is3dActive ? `
          <div class="gl-vp-pill">
            <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
              <circle cx="11" cy="11" r="9.5" fill="rgba(15,23,42,0.85)" stroke="rgba(56,189,248,0.45)" stroke-width="1.2"/>
              <g transform="rotate(${esc(windDeg)} 11 11)">
                <line x1="11" y1="16.5" x2="11" y2="5.5" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
                <polygon points="11,3.5 8.2,8.5 13.8,8.5" fill="#38bdf8"/>
              </g>
            </svg>
            <div>
              <div><strong>#${esc(hole.num)} ${esc(hole.name)}</strong> · Par ${esc(hole.par)}</div>
              <div class="vp-sub mono">${esc(remTxt)} left · ${esc(hole.windLabel)}</div>
            </div>
          </div>` : '<div></div>';
        const vpRightTop = `
          <div class="gl-vp-pill mono">
            <span>${esc(is3dActive ? `3D · ${camLabel}` : '2.5D Fallback')}</span>
            <span class="vp-sub">${esc(teeLabel)} Tee</span>
          </div>`;
        const vpLeftBot = fl ? `
          <div class="gl-vp-pill ${fl.outcome === 'water' ? 'water' : 'shot'} mono">
            <strong>${esc(fl.club)}</strong>
            <span>${esc(fl.carryYds)}y carry</span>
            <span>${esc(fl.apexFt)}ft apex</span>
            <span class="vp-sub">${esc(flOutcomeTxt)}</span>
          </div>` : '<div></div>';
        const vpRightBot = is3dActive
          ? '<div class="gl-vp-hint mono">Drag: Orbit · Scroll: Zoom · [R] Reset</div>'
          : '<div></div>';

        vpHud.innerHTML = `
          <div class="gl-vp-row">${vpLeftTop}${vpRightTop}</div>
          <div class="gl-vp-row bottom">${vpLeftBot}${vpRightBot}</div>`;
      }

      const playersEl = $('gl-links-players');
      if (playersEl) {
        if (gs.gameMode === 'scramble' && Array.isArray(gs.players)) {
          playersEl.style.display = 'block';
          const playersSig = `${gs.activePlayerIdx}|${gs.players.map((p) => `${p.id}:${p.name}:${p.teePreset}`).join(',')}|${(gs.scrambleCandidates || []).map((c) => `${c.playerId}:${c.proxFt}:${c.lie}`).join(',')}`;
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
                return `
                  <div class="gl-player-row ${isTurn ? 'active' : ''}">
                    <span><strong>${esc(pl.name)}</strong> ${cand ? `<span class="badge badge-green">${esc(cand.proxFt)}ft (${esc(cand.lie)})</span>` : (isTurn ? '<span class="badge badge-cyan">HITTING</span>' : '<span class="dim">Waiting</span>')}</span>
                    <span class="flex-row" style="gap:4px;">
                      <select data-gl-ptee="${idx}" aria-label="${esc(pl.name)} tee" style="font-size:10.5px;">
                        <option value="back" ${pl.teePreset === 'back' ? 'selected' : ''}>Back 100%</option>
                        <option value="middle" ${pl.teePreset === 'middle' ? 'selected' : ''}>Mid 85%</option>
                        <option value="forward" ${pl.teePreset === 'forward' ? 'selected' : ''}>Fwd 65%</option>
                        <option value="kid" ${pl.teePreset === 'kid' ? 'selected' : ''}>Kid 40%</option>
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
                cur.push({ id: `p${nIdx}_${Date.now()}`, name: `Player ${nIdx}`, teePreset: 'forward' });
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

      const aimEl = $('gl-links-aim');
      if (aimEl) {
        const aimSig = `${gs.aimOffsetDeg}|${gs.gimmeFt}|${gs.lie === 'holed' ? 1 : 0}`;
        if (aimEl.dataset.sig !== aimSig) {
          aimEl.dataset.sig = aimSig;
          aimEl.innerHTML = `
            <div class="flex-row" style="justify-content:space-between;">
              <span class="kicker" style="margin:0;">Aim (${gs.aimOffsetDeg > 0 ? `+${gs.aimOffsetDeg}° R` : gs.aimOffsetDeg < 0 ? `${gs.aimOffsetDeg}° L` : 'Center Pin'})</span>
              <label style="font-size:10.5px;color:var(--text-dim);display:inline-flex;align-items:center;gap:4px;">Gimme:
                <select id="gl-gimme-select" aria-label="Gimme ring feet">
                  ${[0, 3, 5, 8, 10, 12].map((ft) => `<option value="${ft}" ${gs.gimmeFt === ft ? 'selected' : ''}>${ft === 0 ? 'Putts Out (0 ft)' : `${ft} ft`}</option>`).join('')}
                </select>
              </label>
            </div>
            <div class="flex-row mt-8" style="gap:4px;flex-wrap:wrap;">
              <button type="button" class="btn btn-xs ${gs.aimOffsetDeg === -15 ? 'btn-cyan' : ''}" data-gl-aim="-15">◀ 15°</button>
              <button type="button" class="btn btn-xs ${gs.aimOffsetDeg === -10 ? 'btn-cyan' : ''}" data-gl-aim="-10">◀ 10°</button>
              <button type="button" class="btn btn-xs ${gs.aimOffsetDeg === -5 ? 'btn-cyan' : ''}" data-gl-aim="-5">◀ 5°</button>
              <button type="button" class="btn btn-xs ${gs.aimOffsetDeg === 0 ? 'btn-emerald' : ''}" data-gl-aim="0">Center</button>
              <button type="button" class="btn btn-xs ${gs.aimOffsetDeg === 5 ? 'btn-cyan' : ''}" data-gl-aim="5">5° ▶</button>
              <button type="button" class="btn btn-xs ${gs.aimOffsetDeg === 10 ? 'btn-cyan' : ''}" data-gl-aim="10">10° ▶</button>
              <button type="button" class="btn btn-xs ${gs.aimOffsetDeg === 15 ? 'btn-cyan' : ''}" data-gl-aim="15">15° ▶</button>
              ${gs.lie === 'holed' ? '<button type="button" class="btn btn-xs btn-emerald" id="mg-btn-next" style="margin-left:auto;">Next Hole →</button>' : ''}
            </div>`;
          aimEl.querySelectorAll('[data-gl-aim]').forEach((b) => {
            b.onclick = () => {
              golfGameStore.setAim(Number(b.dataset.glAim));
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
          if (nextBtn) {
            nextBtn.onclick = () => {
              stopLinksAnim();
              linksAnimFlightRef = null;
              golfGameStore.nextHole();
              renderLinks(getState(), false);
            };
          }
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

      updateViewport3DOr2D(hole, gs, animateNewFlight, webglAvail);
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
      const isWindsorDraft = /^windsor golf club$/i.test(rawName);
      const slugBase = rawName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'local_course';
      const courseId = isWindsorDraft ? WINDSOR_DRAFT_PRESET.id : `${slugBase.slice(0, 40)}_opcd_gsp`;
      const courseObj = {
        id: courseId,
        name: rawName,
        location: loc,
        designer,
        par,
        holes,
        altitudeFt: isWindsorDraft ? WINDSOR_DRAFT_PRESET.altitudeFt : 85,
        tees: isWindsorDraft
          ? { ...WINDSOR_DRAFT_PRESET.tees }
          : { black: 6720, white: 6180, green: 5440, red: 4860, junior: 0, par3: 1450 },
        holeRange: isWindsorDraft ? WINDSOR_DRAFT_PRESET.holeRange : '115-520y',
        favorite: true,
        rating: 5,
        difficulty: diff,
        categories,
        drillFocus: 'wedges',
        bestFor: isWindsorDraft
          ? WINDSOR_DRAFT_PRESET.bestFor.slice()
          : ['Driver Start-Line Trees', 'Wedge Matrix Prep', 'Slope Putting'],
        drillNote: isWindsorDraft
          ? WINDSOR_DRAFT_PRESET.drillNote
          : `${rawName} OPCD v4 build pairing target tee windows with validated green contours.`,
        recommendedDrills: isWindsorDraft
          ? WINDSOR_DRAFT_PRESET.recommendedDrills.slice()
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
          if (gl.linksCourseId) golfGameStore.setCourse?.(gl.linksCourseId);
          if (typeof gl.gimmeFt === 'number') golfGameStore.setGimmeFt(gl.gimmeFt);
          if (gl.teePreset) golfGameStore.setTeePreset?.(gl.teePreset);
          if (gl.gameMode) golfGameStore.setGameMode?.(gl.gameMode);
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
      const mgRes = golfGameStore.applyShot(shot);
      if (mgRes?.recorded) {
        linksAnimFlightRef = null;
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
      return false;
    }

    function resetCamera() {
      if (activeTrack === 'links' && links3d && links3d.isMounted()) {
        links3d.resetCamera();
      }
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
            rendererMode = nextView;
            api.updateStudioState?.({ gameLab: { rendererMode: nextView } });
            renderLinks(getState(), false);
          };
        });
        document.querySelectorAll('#gl-cam-seg button').forEach((b) => {
          b.onclick = () => {
            const nextCam = ['tee', 'chase', 'pin'].includes(b.dataset.glCam) ? b.dataset.glCam : 'tee';
            cameraMode = nextCam;
            if (links3d && links3d.isMounted()) links3d.setCameraMode(nextCam);
            api.updateStudioState?.({ gameLab: { cameraMode: nextCam } });
            renderLinks(getState(), false);
          };
        });
      }

      if ($('gl-cam-reset')) {
        $('gl-cam-reset').onclick = () => resetCamera();
      }
      if ($('gl-course-select')) {
        $('gl-course-select').onchange = (e) => {
          const courseId = golfGameStore?.setCourse?.(e.target.value) || 'shotlab_links';
          stopLinksAnim();
          linksAnimFlightRef = null;
          loadedHoleKey3d = null;
          api.updateStudioState?.({ gameLab: { linksCourseId: courseId } });
          renderLinks(getState(), false);
        };
      }
      if ($('gl-mode-select')) {
        $('gl-mode-select').onchange = (e) => {
          const mode = golfGameStore?.setGameMode?.(e.target.value) || 'solo';
          stopLinksAnim();
          linksAnimFlightRef = null;
          api.updateStudioState?.({ gameLab: { gameMode: mode } });
          syncRoutingMode(getState());
          renderLinks(getState(), false);
        };
      }
      if ($('gl-tee-select')) {
        $('gl-tee-select').onchange = (e) => {
          const tee = golfGameStore?.setTeePreset?.(e.target.value) || 'back';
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
          golfGameStore?.simulateTestSwing('good');
          renderLinks(getState(), true);
        };
      }
      if ($('mg-btn-sim-slice')) {
        $('mg-btn-sim-slice').onclick = () => {
          golfGameStore?.simulateTestSwing('slice');
          renderLinks(getState(), true);
        };
      }
      if ($('mg-btn-sim-water')) {
        $('mg-btn-sim-water').onclick = () => {
          golfGameStore?.simulateTestSwing('water');
          renderLinks(getState(), true);
        };
      }
      if ($('mg-btn-reset')) {
        $('mg-btn-reset').onclick = () => {
          stopLinksAnim();
          linksAnimFlightRef = null;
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

      // Track C static filter toolbar + Course Draft form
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
      if ($('gl-gs-preset-windsor')) {
        $('gl-gs-preset-windsor').onclick = () => {
          if ($('gl-gs-draft-name')) $('gl-gs-draft-name').value = WINDSOR_DRAFT_PRESET.name;
          if ($('gl-gs-draft-loc')) $('gl-gs-draft-loc').value = WINDSOR_DRAFT_PRESET.location;
          if ($('gl-gs-draft-designer')) $('gl-gs-draft-designer').value = WINDSOR_DRAFT_PRESET.designer;
          if ($('gl-gs-draft-diff')) $('gl-gs-draft-diff').value = WINDSOR_DRAFT_PRESET.difficulty;
          if ($('gl-gs-draft-holes')) $('gl-gs-draft-holes').value = String(WINDSOR_DRAFT_PRESET.holes);
          if ($('gl-gs-draft-par')) $('gl-gs-draft-par').value = String(WINDSOR_DRAFT_PRESET.par);
          const catWrap = $('gl-gs-draft-cats');
          if (catWrap && typeof catWrap.querySelectorAll === 'function') {
            const presetCatSet = new Set(WINDSOR_DRAFT_PRESET.categories);
            catWrap.querySelectorAll('input[type="checkbox"]').forEach((chk) => {
              chk.checked = presetCatSet.has(chk.value);
            });
          }
          updateDraftPreview();
          showToast('Loaded Windsor Golf Club OPCD draft preset!');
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
        if ((!cvs3d && !cvs2d) || (modeEl && !modeEl.classList.contains('active'))) return;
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
      handleIncomingShot,
      buildCourseDraftSnippet,
      getActiveTrack: () => activeTrack,
      getSelectedCourseId: () => selectedCourseId,
      getRendererMode: () => rendererMode,
      getCameraMode: () => cameraMode,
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
