/**
 * ShotLab — Hands-Free Broadcast Presentation Mode (UMD).
 * Cycles or splits checked views (3D Course/Range/Clubhead, Synced Swing Video,
 * 10-Ft Hero KPIs, Scorecard Grid, Fault Coach, DECADE Dispersion) without needing
 * a mouse between swings.
 */
(function (root) {
  'use strict';

  const PRESENTATION_SLIDES = [
    { id: 'game_3d', label: '3D Course & Stadium', group: 'games', liveSelector: '.links-canvas-wrap', desc: 'ShotLab Links, Windsor, Roseville & Neon Stadium 3D' },
    { id: 'range_3d', label: '3D TopTracer Range', group: 'games', liveSelector: '#box-shape', desc: 'Interactive 3D ball flight & shot shape arc' },
    { id: 'challenge_arena', label: 'Challenge Arena & Short Game', group: 'games', desc: 'Active challenge mode target, score & streak' },
    { id: 'swing_video', label: 'Swing Video (DTL + FO)', group: 'video', liveSelector: '#shot-video-inspector', desc: 'Synced DTL & Face-On slow-mo replay + P1–P10' },
    { id: 'hero_kpis', label: '10-Ft Hero KPIs', group: 'tiles', desc: 'Giant broadcast carry, offline, smash, spin & SG' },
    { id: 'clubface_3d', label: '3D Clubface Strike', group: 'tiles', liveSelector: '#box-strike', desc: '3D anatomical clubhead strike & carry potential' },
    { id: 'delivery_3d', label: '3D Delivery & D-Plane', group: 'tiles', liveSelector: '#box-delivery', desc: '3D face/path/AoA delivery coach' },
    { id: 'metric_tiles', label: 'Priority Metric Grid', group: 'tiles', liveSelector: '#prac-scorecard-rail', desc: 'R/Y/G 15-metric scorecard tiles' },
    { id: 'coupled_matrix', label: 'Coupled Lab Matrix', group: 'tiles', liveSelector: '#prac-coupled-rail', desc: 'Launch × Spin, Turf × AoA, D-Plane pairings' },
    { id: 'fault_coach', label: 'Active Cues & Fault Coach', group: 'tiles', desc: 'Strict 2-cue cap + root-cause feels & drill' },
    { id: 'dispersion', label: 'DECADE Dispersion & Scores', group: 'session', desc: '80% dispersion cone + session & scorecard log' },
  ];

  const SLIDE_BY_ID = Object.fromEntries(PRESENTATION_SLIDES.map((s) => [s.id, s]));
  const VALID_SLIDE_IDS = new Set(PRESENTATION_SLIDES.map((s) => s.id));
  const GROUP_LABELS = {
    games: 'Games & 3D Views',
    video: 'Swing Videos',
    tiles: '10-Ft Tiles & 3D Studio',
    session: 'Session & Analytics',
  };

  const PRESENTATION_PRESETS = {
    range_loop: { label: 'Range Loop', slides: ['range_3d', 'clubface_3d', 'delivery_3d', 'swing_video', 'hero_kpis'] },
    sim_round: { label: 'Sim Round', slides: ['game_3d', 'clubface_3d', 'swing_video', 'hero_kpis', 'dispersion'] },
    swing_fix: { label: 'Swing Fix', slides: ['swing_video', 'clubface_3d', 'delivery_3d', 'fault_coach', 'metric_tiles'] },
    attract: { label: 'Attract Loop', slides: ['game_3d', 'range_3d', 'hero_kpis', 'dispersion'] },
  };

  const DEFAULT_PRESENTATION_CONFIG = {
    enabledSlides: ['range_3d', 'clubface_3d', 'delivery_3d', 'swing_video', 'hero_kpis'],
    layoutMode: 'full',
    anchorSlide: 'game_3d',
    dwellSec: 8,
    triggerMode: 'storyboard',
    videoLoops: 2,
    skipEmptyVideo: true,
    pauseOnInteract: true,
    transition: 'fade',
  };

  function isPlainObj(v) {
    return Boolean(v && typeof v === 'object' && !Array.isArray(v));
  }

  function sanitizePresentationConfig(raw = {}, fallback = DEFAULT_PRESENTATION_CONFIG) {
    const def = DEFAULT_PRESENTATION_CONFIG;
    const base = isPlainObj(fallback) ? fallback : def;
    const p = isPlainObj(raw) ? raw : {};

    const cleanList = (arr, fb) => {
      if (!Array.isArray(arr)) return [...fb];
      const out = [];
      const seen = new Set();
      for (const id of arr) {
        if (typeof id === 'string' && VALID_SLIDE_IDS.has(id) && !seen.has(id)) {
          seen.add(id);
          out.push(id);
        }
      }
      return out.length ? out : [...fb];
    };

    const numOr = (v, min, max, fb) => {
      if (v === null || v === undefined || v === '' || typeof v === 'boolean') return fb;
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.round(n))) : fb;
    };

    const validLayouts = new Set(['full', 'split']);
    const validTriggers = new Set(['storyboard', 'timer']);
    const validTransitions = new Set(['fade', 'slide', 'instant']);

    return {
      enabledSlides: 'enabledSlides' in p ? cleanList(p.enabledSlides, def.enabledSlides) : cleanList(base.enabledSlides, def.enabledSlides),
      layoutMode: validLayouts.has(p.layoutMode) ? p.layoutMode : (validLayouts.has(base.layoutMode) ? base.layoutMode : def.layoutMode),
      anchorSlide: VALID_SLIDE_IDS.has(p.anchorSlide) ? p.anchorSlide : (VALID_SLIDE_IDS.has(base.anchorSlide) ? base.anchorSlide : def.anchorSlide),
      dwellSec: numOr('dwellSec' in p ? p.dwellSec : base.dwellSec, 4, 60, def.dwellSec),
      triggerMode: validTriggers.has(p.triggerMode) ? p.triggerMode : (validTriggers.has(base.triggerMode) ? base.triggerMode : def.triggerMode),
      videoLoops: numOr('videoLoops' in p ? p.videoLoops : base.videoLoops, 1, 4, def.videoLoops),
      skipEmptyVideo: typeof p.skipEmptyVideo === 'boolean' ? p.skipEmptyVideo : (typeof base.skipEmptyVideo === 'boolean' ? base.skipEmptyVideo : def.skipEmptyVideo),
      pauseOnInteract: typeof p.pauseOnInteract === 'boolean' ? p.pauseOnInteract : (typeof base.pauseOnInteract === 'boolean' ? base.pauseOnInteract : def.pauseOnInteract),
      transition: validTransitions.has(p.transition) ? p.transition : (validTransitions.has(base.transition) ? base.transition : def.transition),
    };
  }

  function resolveDeck(cfg) {
    const clean = sanitizePresentationConfig(cfg);
    if (clean.layoutMode === 'split') {
      const rotating = clean.enabledSlides.filter((id) => id !== clean.anchorSlide);
      if (rotating.length > 0) {
        return {
          layoutMode: 'split',
          anchorSlide: clean.anchorSlide,
          rotatingSlides: rotating,
        };
      }
    }
    return {
      layoutMode: 'full',
      anchorSlide: null,
      rotatingSlides: clean.enabledSlides.slice(),
    };
  }

  function createPresentationController(deps = {}) {
    const {
      getState = () => null,
      getReviewData = () => null,
      getChallengeSummary = () => null,
      onMountGame3d = null,
      onUnmountGame3d = null,
      isGameFlightAnimating = () => false,
      onResizeGame3d = null,
      onAfterClose = null,
      saveConfig = () => {},
      showToast = () => {},
      esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
      fmtSg = (v) => (typeof v === 'number' && Number.isFinite(v) ? `SG ${v >= 0 ? '+' : ''}${v.toFixed(2)}` : '—'),
      sgCol = (v) => (typeof v === 'number' && Number.isFinite(v) ? (v >= 0.04 ? 'var(--green)' : v <= -0.1 ? 'var(--red-hi)' : 'var(--text)') : 'var(--text-dim)'),
    } = deps;

    let open = false;
    let paused = false;
    let setupOpen = false;
    let currentIdx = 0;
    let renderedAnchorId = null;
    let renderedMainId = null;
    let tickTimer = null;
    let slideStartMs = 0;
    let elapsedPausedMs = 0;
    let pauseStartedMs = 0;
    let flightHoldActive = false;
    let flightHoldStartMs = 0;
    let skippedVideoForShotId = null;
    let queuedSlideId = null;
    let videoCleanupFns = [];
    let videoLoopsDone = 0;
    let videoDomObserver = null;
    let lastStageClickPauseMs = 0;
    let localConfig = null;
    let lastAdvanceDir = 1;
    let skipVisitedCount = 0;

    // Track live DOM elements teleported into stage slots so they are ALWAYS returned cleanly
    const mountedNodes = new Map(); // slideId -> { el, marker, wasCollapsed }

    const $ = (id) => (typeof document !== 'undefined' ? document.getElementById(id) : null);

    function currentConfig() {
      if (localConfig) return sanitizePresentationConfig(localConfig);
      const studio = getState()?.settings?.studio || {};
      return sanitizePresentationConfig(studio.presentation || {});
    }

    function applyConfigPatch(patch) {
      const next = sanitizePresentationConfig({ ...currentConfig(), ...patch });
      localConfig = next;
      saveConfig(next);
      return next;
    }

    function setPaused(nextVal) {
      const val = Boolean(nextVal);
      if (val === paused) return;
      paused = val;
      if (paused) {
        pauseStartedMs = Date.now();
      } else {
        if (pauseStartedMs > 0) {
          elapsedPausedMs += Math.max(0, Date.now() - pauseStartedMs);
        }
        pauseStartedMs = 0;
      }
      updateControlsUi();
    }

    function restoreNodeEntry(slideId) {
      const entry = mountedNodes.get(slideId);
      if (!entry) return;
      const { el, marker, wasCollapsed } = entry;
      mountedNodes.delete(slideId);
      el.classList.remove('pres-live-mounted');
      if (wasCollapsed && slideId === 'swing_video') {
        const colBtn = el.querySelector('[data-sv="collapse"][aria-expanded="true"]');
        if (colBtn) colBtn.click();
      }
      if (marker && marker.parentNode) {
        marker.parentNode.insertBefore(el, marker);
        marker.remove();
      }
      if (slideId === 'game_3d' && open) {
        const deck = resolveDeck(currentConfig());
        if (deck.anchorSlide !== 'game_3d' && !deck.rotatingSlides.includes('game_3d')) {
          onUnmountGame3d?.();
        }
      }
    }

    function restoreSlotNodes(slotEl) {
      if (!slotEl) return;
      for (const [slideId, entry] of [...mountedNodes.entries()]) {
        if (entry?.el && slotEl.contains(entry.el)) {
          restoreNodeEntry(slideId);
        }
      }
    }

    function restoreAllMounted() {
      clearVideoListeners();
      for (const slideId of [...mountedNodes.keys()]) {
        restoreNodeEntry(slideId);
      }
      renderedAnchorId = null;
      renderedMainId = null;
    }

    function clearVideoListeners() {
      if (videoDomObserver) {
        try { videoDomObserver.disconnect(); } catch {}
        videoDomObserver = null;
      }
      for (const fn of videoCleanupFns) {
        try { fn(); } catch {}
      }
      videoCleanupFns = [];
      videoLoopsDone = 0;
    }

    function mountLiveEl(slideId, slotEl) {
      const def = SLIDE_BY_ID[slideId];
      if (!def || !def.liveSelector || !slotEl || typeof document === 'undefined') return false;
      const el = document.querySelector(def.liveSelector);
      if (!el || !el.parentNode) return false;

      if (mountedNodes.has(slideId)) {
        const prev = mountedNodes.get(slideId);
        if (prev.el === el && prev.el.parentNode === slotEl) return true;
        restoreNodeEntry(slideId);
      }

      const marker = document.createComment(`pres-placeholder:${slideId}`);
      el.parentNode.insertBefore(marker, el);
      let wasCollapsed = false;
      if (slideId === 'swing_video') {
        const colBtn = el.querySelector('[data-sv="collapse"][aria-expanded="false"]');
        if (colBtn) {
          wasCollapsed = true;
          colBtn.click();
        }
      }
      el.classList.add('pres-live-mounted');
      slotEl.innerHTML = '';
      slotEl.appendChild(el);
      mountedNodes.set(slideId, { el, marker, wasCollapsed });
      return true;
    }

    function triggerSlideTransition(slotEl, transition) {
      if (!slotEl) return;
      slotEl.classList.remove('pres-enter-fade', 'pres-enter-slide');
      if (transition === 'instant') return;
      void slotEl.offsetWidth;
      slotEl.classList.add(transition === 'slide' ? 'pres-enter-slide' : 'pres-enter-fade');
    }

    function getPlayableVideos() {
      const box = $('shot-video-inspector');
      if (!box) return [];
      return [...box.querySelectorAll('video[data-angle]')].filter((v) => Boolean(v.currentSrc || v.getAttribute('src')));
    }

    function autoplayAnchorVideos() {
      const vids = getPlayableVideos();
      for (const v of vids) {
        try {
          v.muted = true;
          v.currentTime = 0;
          v.play?.().catch(() => {});
        } catch {}
      }
    }

    function bindVideoSlideLifecycle() {
      clearVideoListeners();
      const vids = getPlayableVideos();
      const box = $('shot-video-inspector');
      if (box && typeof MutationObserver === 'function') {
        let lastLeadEl = vids[0] || null;
        videoDomObserver = new MutationObserver(() => {
          if (!open) return;
          const nowVids = getPlayableVideos();
          const nowLead = nowVids[0] || null;
          if (nowLead && nowLead !== lastLeadEl) {
            lastLeadEl = nowLead;
            bindVideoSlideLifecycle();
            updateControlsUi();
          }
        });
        videoDomObserver.observe(box, { childList: true, subtree: true });
      }
      if (!vids.length) return false;
      const lead = vids[0];
      let prevTime = 0;

      const finishCycle = () => {
        const cfgNow = currentConfig();
        const targetLoops = Math.max(1, cfgNow.videoLoops || 2);
        videoLoopsDone += 1;
        if (open && !paused && cfgNow.triggerMode === 'storyboard' && videoLoopsDone >= targetLoops) {
          const deck = resolveDeck(cfgNow);
          if (deck.rotatingSlides.length > 1) advanceSlide(1);
        } else {
          updateControlsUi();
        }
        return targetLoops;
      };

      const onTimeUpdate = () => {
        const t = lead.currentTime || 0;
        if (prevTime > 0.35 && t + 0.25 < prevTime) {
          finishCycle();
        }
        prevTime = t;
      };
      const onEnded = () => {
        prevTime = 0;
        const cfgNow = currentConfig();
        const targetLoops = finishCycle();
        if (open && (!lead.loop || videoLoopsDone < targetLoops) && cfgNow.triggerMode === 'storyboard' && videoLoopsDone < targetLoops) {
          for (const v of getPlayableVideos()) {
            try {
              v.currentTime = 0;
              v.play?.().catch?.(() => {});
            } catch {}
          }
        }
      };

      lead.addEventListener('timeupdate', onTimeUpdate);
      lead.addEventListener('ended', onEnded);
      videoCleanupFns.push(() => {
        lead.removeEventListener('timeupdate', onTimeUpdate);
        lead.removeEventListener('ended', onEnded);
      });

      autoplayAnchorVideos();
      return true;
    }

    function renderHeroKpisHtml(snap) {
      const shot = snap?.currentShot;
      if (!shot) {
        return '<div class="pres-empty-card"><h2>Waiting for Shot</h2><p class="muted">Hit a ball on your Launch Pro or press Test Shot to launch telemetry.</p></div>';
      }
      const m = shot.metrics || {};
      const fl = shot.flight || {};
      const shape = shot.shotShape || {};
      const del = shot.delivery || {};
      const sc = shot.scorecard || {};
      const sg = shot.strokesGained || {};
      const svgApi = typeof window !== 'undefined' ? window.ShotLabSVG : root.ShotLabSVG;
      const handedness = snap?.settings?.handedness || 'RH';
      const shapeSvg = svgApi?.renderShotShapeIcon
        ? svgApi.renderShotShapeIcon(shape.svgParams || {}, { width: 132, height: 132, handedness })
        : '';
      const gradeCol = svgApi?.gradeColor ? svgApi.gradeColor(sc.overallGrade) : '#10b981';
      const scoreRing = `
        <div class="pres-score-ring-badge" style="border-color:${esc(gradeCol)};">
          <span class="kicker" style="margin:0;">SCORE</span>
          <span class="pres-score-num">${esc(sc.score ?? '—')}</span>
        </div>`;
      const off = fl.offlineYds;
      const offStr = typeof off === 'number' ? `${Math.abs(off).toFixed(1)}y ${off < 0 ? 'L' : 'R'}` : '—';
      const spinVal = m.backSpin ?? m.totalSpin;
      // the same numbers as the practice header: monitor carry and total when reported, rounded to agree
      const carryNum = m.effectiveCarry ?? fl.carryYds;
      const totalNum = m.totalYds ?? fl.totalYds;
      const shown = {
        carry: carryNum != null ? Math.round(carryNum) : null,
        total: totalNum != null ? Math.round(totalNum) : null,
      };
      const cards = [
        { k: 'CARRY', v: shown.carry != null ? `${shown.carry}y` : '—', sub: shown.total != null ? `Total ${shown.total}y` : '' },
        { k: 'OFFLINE', v: offStr, sub: shape.name || '' },
        { k: 'SMASH', v: m.smash != null ? m.smash.toFixed(2) : '—', sub: shot.strike?.label || '' },
        { k: 'BALL / CLUB', v: m.ballSpeed != null ? `${m.ballSpeed.toFixed(1)} mph` : '—', sub: m.clubSpeed != null ? `Club ${m.clubSpeed.toFixed(1)} mph` : 'Ball-only read' },
        { k: 'LAUNCH / SPIN', v: m.vla != null ? `${m.vla.toFixed(1)}°` : '—', sub: spinVal != null ? `${Math.round(spinVal)} rpm` : '' },
        { k: 'PATH / F2P', v: m.path != null ? `${m.path >= 0 ? '+' : ''}${m.path.toFixed(1)}°` : '—', sub: m.faceToPath != null ? `F2P ${m.faceToPath >= 0 ? '+' : ''}${m.faceToPath.toFixed(1)}°` : '' },
        { k: 'APEX / DESCENT', v: fl.apexFt != null ? `${Math.round(fl.apexFt)} ft` : '—', sub: fl.descentAngleDeg != null ? `${Math.round(fl.descentAngleDeg)}° land` : '' },
        { k: 'STROKES GAINED', v: fmtSg(sg.sg, { prefix: '' }), sub: del.name || '', col: sgCol(sg.sg) },
      ];
      return `
        <div class="pres-hero-board">
          <div class="pres-hero-top">
            <div class="flex-row" style="gap:14px;">
              <div class="pres-club-pill">${esc(shot.activeClub || '—')}</div>
              <div>
                <div class="kicker">SHOT SHAPE &amp; DELIVERY</div>
                <div class="pres-hero-title">${esc(shape.name || 'Shot Logged')}</div>
                <div class="muted" style="font-size:13px;">${esc(shape.description || del.tagline || '')}</div>
              </div>
            </div>
            <div class="flex-row" style="gap:14px;">
              ${shapeSvg}
              ${scoreRing}
            </div>
          </div>
          <div class="pres-hero-grid">
            ${cards.map((c) => `
              <div class="pres-hero-tile">
                <span class="kicker">${esc(c.k)}</span>
                <div class="pres-hero-val mono"${c.col ? ` style="color:${c.col};"` : ''}>${esc(c.v)}</div>
                <div class="muted mono" style="font-size:12px;">${esc(c.sub)}</div>
              </div>`).join('')}
          </div>
        </div>`;
    }

    function renderFaultCoachHtml(snap) {
      const studio = snap?.settings?.studio || {};
      const cues = Array.isArray(studio.activeCues) ? studio.activeCues : [];
      const shot = snap?.currentShot;
      const fc = shot?.faultCoach;
      const del = shot?.delivery;
      return `
        <div class="pres-stage-panel">
          <div class="head-row">
            <div>
              <span class="kicker">MAT FOCUS · STRICT 2-CUE CAP &amp; ROOT-CAUSE COACH</span>
              <h2 style="margin:2px 0 0;">${esc(fc?.headline || del?.name || 'Ready on the Mat')}</h2>
            </div>
            ${shot ? `<span class="badge badge-cyan">${esc(shot.activeClub)} · Sc ${esc(shot.scorecard?.score ?? '—')}</span>` : ''}
          </div>
          <div class="grid-2 mt-12">
            <div class="sub-well" style="border-color:var(--cyan-bd);">
              <span class="kicker" style="color:var(--cyan);">ACTIVE SWING CUES</span>
              ${cues.length
                ? cues.map((c, idx) => `<div class="pres-cue-big"><span class="badge badge-cyan">Cue ${idx + 1}</span> <strong>${esc(c.text)}</strong></div>`).join('')
                : '<p class="muted">No active swing cues pinned in 01 Plan yet.</p>'}
            </div>
            <div class="sub-well">
              <span class="kicker">FEELS TO TRY</span>
              ${(fc?.feelsToTry || []).slice(0, 3).map((f) => `<div class="pres-cue-big">• <strong>${esc(f.label || f.cue || '')}</strong></div>`).join('') || `<p class="muted">${esc(del?.cues?.[0] || 'Keep 98 mph cruise rhythm.')}</p>`}
            </div>
          </div>
          ${(fc?.recommendedDrills || []).length ? `
            <div class="sub-well mt-12">
              <span class="kicker">RECOMMENDED DRILLS</span>
              <div class="grid-2 mt-8">
                ${fc.recommendedDrills.slice(0, 2).map((d) => `
                  <div class="sub-well">
                    <strong style="color:#fff;font-size:14px;">${esc(d.title)}</strong>
                    <div class="muted" style="font-size:12px;margin-top:4px;">${esc(d.keyFeel || d.focus || '')}</div>
                  </div>`).join('')}
              </div>
            </div>` : ''}
        </div>`;
    }

    function renderDispersionHtml(snap) {
      const svgApi = typeof window !== 'undefined' ? window.ShotLabSVG : root.ShotLabSVG;
      const rev = getReviewData();
      const pat = rev?.patterns;
      const realShots = (snap?.shots || []).filter((s) => !s.isPreviewSeed && !s.isPutt);
      const fullShots = realShots.filter((s) => !s.isShort); // chips and pitches stay out of dispersion
      const dispData = pat && pat.n ? pat : {
        n: fullShots.length,
        points: fullShots.map((s) => ({
          id: s.id,
          carryYds: s.metrics?.effectiveCarry ?? s.flight?.carryYds,
          offlineYds: s.flight?.offlineYds,
          score: s.scorecard?.score,
          shotShape: s.shotShape?.name,
        })).filter((p) => typeof p.carryYds === 'number' && typeof p.offlineYds === 'number'),
      };
      const svgPlot = svgApi?.renderDispersionPlot ? svgApi.renderDispersionPlot(dispData, { width: 520, height: 340 }) : '';
      const ss = snap?.sessionStats || {};
      return `
        <div class="pres-stage-panel">
          <div class="head-row">
            <div>
              <span class="kicker">SESSION DISPERSION &amp; SCORING SNAPSHOT</span>
              <h2 style="margin:2px 0 0;">DECADE Shot Dispersion (${esc(dispData.n || 0)} shots)</h2>
            </div>
            <div class="flex-row">
              <span class="badge badge-cyan">Session: ${esc(ss.count || 0)} shots</span>
              <span class="badge badge-green">Avg Sc: ${esc(ss.avgScore != null ? Math.round(ss.avgScore) : '—')}</span>
              <span class="badge">Avg Carry: ${esc(ss.avgCarry != null ? `${Math.round(ss.avgCarry)}y` : '—')}</span>
            </div>
          </div>
          <div class="grid-2 mt-12" style="align-items:center;">
            <div class="disp-svg-wrap" style="display:flex;justify-content:center;">${svgPlot}</div>
            <div class="sub-well">
              <span class="kicker">RECENT TAPE HIGHLIGHTS</span>
              <div style="display:flex;flex-direction:column;gap:6px;margin-top:8px;">
                ${realShots.slice(0, 6).map((s) => `
                  <div class="flex-row" style="justify-content:space-between;border-bottom:1px solid var(--border);padding-bottom:4px;">
                    <span><strong class="mono">${esc(s.activeClub)}</strong> · ${esc(s.shotShape?.name || '—')}</span>
                    <span class="mono">${Math.round(s.flight?.carryYds || 0)}y · Sc <strong>${esc(s.scorecard?.score ?? '—')}</strong></span>
                  </div>`).join('') || '<div class="muted">No shots recorded yet.</div>'}
              </div>
            </div>
          </div>
        </div>`;
    }

    function renderChallengeHtml() {
      const ch = getChallengeSummary();
      if (!ch) {
        return `
          <div class="pres-stage-panel">
            <span class="kicker">CHALLENGE ARENA &amp; SHORT GAME</span>
            <h2>No Challenge Active</h2>
            <p class="muted">Switch Practice → Challenge Arena (8 Modes) to stream live Pressure-5, Tight Window, or Combine targets here.</p>
          </div>`;
      }
      return `
        <div class="pres-stage-panel">
          <span class="kicker">CHALLENGE ARENA · LIVE STATUS</span>
          <h2>${esc(ch.name || 'Challenge Mode')}</h2>
          <div class="grid-3 mt-12">
            <div class="pres-hero-tile"><span class="kicker">SCORE</span><div class="pres-hero-val mono">${esc(ch.score ?? '—')}</div></div>
            <div class="pres-hero-tile"><span class="kicker">STREAK</span><div class="pres-hero-val mono">${esc(ch.streak ?? 0)}</div></div>
            <div class="pres-hero-tile"><span class="kicker">TARGET</span><div class="pres-hero-val mono" style="font-size:22px;">${esc(ch.target || '—')}</div></div>
          </div>
          ${ch.status ? `<div class="sub-well mt-12">${esc(ch.status)}</div>` : ''}
        </div>`;
    }

    function renderSlideIntoSlot(slideId, slotEl, snap, cfg, isNewSlide, isAnchorSlot = false) {
      if (!slotEl || !slideId) return;
      const def = SLIDE_BY_ID[slideId];
      if (!def) return;

      if (def.liveSelector) {
        const entry = mountedNodes.get(slideId);
        const alreadyInSlot = entry?.el?.parentNode === slotEl;
        if (!alreadyInSlot) {
          restoreSlotNodes(slotEl);
          const ok = mountLiveEl(slideId, slotEl);
          if (!ok) {
            slotEl.innerHTML = `<div class="pres-stage-panel"><h3>${esc(def.label)}</h3><p class="muted">View unavailable right now.</p></div>`;
          } else {
            if (slideId === 'game_3d') {
              onMountGame3d?.(snap);
              if (typeof requestAnimationFrame === 'function') {
                requestAnimationFrame(() => {
                  onResizeGame3d?.();
                  if (typeof window !== 'undefined') window.dispatchEvent(new Event('resize'));
                });
              }
            } else if (typeof window !== 'undefined') {
              if (typeof requestAnimationFrame === 'function') {
                requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
              }
            }
          }
          if (isNewSlide) triggerSlideTransition(slotEl, cfg.transition);
        } else {
          entry.el.classList.add('pres-live-mounted');
        }
        if (slideId === 'swing_video' && isNewSlide) {
          if (isAnchorSlot) autoplayAnchorVideos();
          else bindVideoSlideLifecycle();
        }
        return;
      }

      restoreSlotNodes(slotEl);
      if (slideId === 'hero_kpis') slotEl.innerHTML = renderHeroKpisHtml(snap);
      else if (slideId === 'fault_coach') slotEl.innerHTML = renderFaultCoachHtml(snap);
      else if (slideId === 'dispersion') slotEl.innerHTML = renderDispersionHtml(snap);
      else if (slideId === 'challenge_arena') slotEl.innerHTML = renderChallengeHtml(snap);
      if (isNewSlide) triggerSlideTransition(slotEl, cfg.transition);
    }

    function ensureShellMarkup() {
      const ov = $('present-overlay');
      if (!ov || ov.dataset.built === '1') return ov;
      ov.dataset.built = '1';
      ov.innerHTML = `
        <header class="pres-topbar">
          <div class="flex-row" style="gap:10px;">
            <span class="badge badge-green" id="pres-live-badge">● PRESENTATION</span>
            <span class="mono muted" id="pres-shot-ticker" style="font-size:12px;">Waiting for shot…</span>
          </div>
          <div class="flex-row" style="gap:6px;">
            <button type="button" class="btn btn-xs" id="pres-btn-prev" title="Previous Slide [←]">◀ Prev</button>
            <button type="button" class="btn btn-xs btn-cyan" id="pres-btn-pause" title="Pause / Resume Cycling [Space]">❚❚ Pause</button>
            <button type="button" class="btn btn-xs" id="pres-btn-next" title="Next Slide [→]">Next ▶</button>
            <button type="button" class="btn btn-xs btn-amber" id="pres-btn-setup" title="Choose checked tiles, videos &amp; games [S]">⚙ Playlist</button>
            <button type="button" class="btn btn-xs btn-crimson" id="pres-btn-close" title="Exit Presentation Mode [Esc / V]">✕ Exit [Esc]</button>
          </div>
        </header>
        <div class="pres-body" id="pres-body">
          <div class="pres-stage-slot pres-anchor-slot hidden" id="pres-anchor-slot"></div>
          <div class="pres-stage-slot pres-main-slot" id="pres-main-slot"></div>
          <aside class="pres-setup-drawer hidden" id="pres-setup-drawer" aria-label="Presentation Playlist Settings"></aside>
        </div>
        <footer class="pres-footer">
          <div class="pres-dots" id="pres-dots"></div>
          <div class="muted mono" id="pres-status-txt" style="font-size:11px;">Ready</div>
          <div class="pres-progress-track"><div class="pres-progress-bar" id="pres-progress-bar" style="width:0%;"></div></div>
        </footer>`;

      $('pres-btn-prev').onclick = () => advanceSlide(-1);
      $('pres-btn-next').onclick = () => advanceSlide(1);
      $('pres-btn-pause').onclick = () => togglePause();
      $('pres-btn-setup').onclick = () => toggleSetupDrawer();
      $('pres-btn-close').onclick = () => close();

      const pauseOnUserClick = (ev) => {
        const cfg = currentConfig();
        if (!cfg.pauseOnInteract || paused) return;
        // Ignore clicks on setup drawer or header buttons
        if (ev.target.closest('#pres-setup-drawer, .pres-topbar, .pres-footer')) return;
        const now = Date.now();
        if (now - lastStageClickPauseMs < 250) return;
        lastStageClickPauseMs = now;
        setPaused(true);
      };
      $('pres-anchor-slot').addEventListener('pointerdown', pauseOnUserClick);
      $('pres-main-slot').addEventListener('pointerdown', pauseOnUserClick);
      return ov;
    }

    function renderSetupDrawer() {
      const drawer = $('pres-setup-drawer');
      if (!drawer || !setupOpen) return;
      const cfg = currentConfig();
      const deck = resolveDeck(cfg);
      const enabledSet = new Set(cfg.enabledSlides);

      const groupsHtml = ['games', 'video', 'tiles', 'session'].map((gKey) => {
        const items = PRESENTATION_SLIDES.filter((s) => s.group === gKey);
        return `
          <div class="pres-set-group">
            <span class="kicker">${esc(GROUP_LABELS[gKey])}</span>
            ${items.map((s) => {
              const on = enabledSet.has(s.id);
              const idx = cfg.enabledSlides.indexOf(s.id);
              return `
                <div class="pres-check-row${on ? ' is-on' : ''}">
                  <label class="pres-check-lbl">
                    <input type="checkbox" data-pres-toggle="${esc(s.id)}" ${on ? 'checked' : ''} />
                    <div>
                      <strong>${on ? `<span class="pres-order-num">#${idx + 1}</span>` : ''}${esc(s.label)}</strong>
                      <div class="muted" style="font-size:10px;">${esc(s.desc)}</div>
                    </div>
                  </label>
                  ${on ? `
                    <div class="pres-order-btns">
                      <button type="button" class="layout-move-btn" data-pres-move="-1" data-pres-id="${esc(s.id)}" ${idx <= 0 ? 'disabled' : ''} title="Move earlier">‹</button>
                      <button type="button" class="layout-move-btn" data-pres-move="1" data-pres-id="${esc(s.id)}" ${idx >= cfg.enabledSlides.length - 1 ? 'disabled' : ''} title="Move later">›</button>
                    </div>` : ''}
                </div>`;
            }).join('')}
          </div>`;
      }).join('');

      drawer.innerHTML = `
        <div class="head-row" style="margin-bottom:8px;">
          <div>
            <span class="kicker" style="margin:0;">CHECKBOX PLAYLIST &amp; TIMING</span>
            <h4 style="margin:2px 0 0;color:#fff;">Broadcast Stage Setup</h4>
          </div>
          <button type="button" class="btn btn-xs" id="pres-setup-close">✕</button>
        </div>
        <div class="sub-well" style="margin-bottom:8px;">
          <span class="kicker">QUICK PRESETS</span>
          <div class="flex-row mt-8" style="gap:5px;flex-wrap:wrap;">
            ${Object.entries(PRESENTATION_PRESETS).map(([k, p]) => `<button type="button" class="btn btn-xs" data-pres-preset="${esc(k)}">${esc(p.label)}</button>`).join('')}
          </div>
        </div>
        <div class="sub-well" style="margin-bottom:8px;">
          <span class="kicker">LAYOUT &amp; ADVANCE MODE</span>
          <div class="grid-2 mt-8" style="gap:6px;">
            <label style="font-size:11px;">Stage Layout
              <select id="pres-cfg-layout" style="width:100%;margin-top:3px;">
                <option value="full"${cfg.layoutMode === 'full' ? ' selected' : ''}>Full Stage (1 View)</option>
                <option value="split"${cfg.layoutMode === 'split' ? ' selected' : ''}>Split (Anchor + Cycle)</option>
              </select>
            </label>
            <label style="font-size:11px;">Pinned Anchor (Split)
              <select id="pres-cfg-anchor" style="width:100%;margin-top:3px;" ${cfg.layoutMode !== 'split' ? 'disabled' : ''}>
                ${PRESENTATION_SLIDES.map((s) => `<option value="${esc(s.id)}"${s.id === cfg.anchorSlide ? ' selected' : ''}>${esc(s.label)}</option>`).join('')}
              </select>
            </label>
            <label style="font-size:11px;">Cycling Mode
              <select id="pres-cfg-trigger" style="width:100%;margin-top:3px;">
                <option value="storyboard"${cfg.triggerMode === 'storyboard' ? ' selected' : ''}>Shot-Triggered Storyboard</option>
                <option value="timer"${cfg.triggerMode === 'timer' ? ' selected' : ''}>Fixed Timer Carousel</option>
              </select>
            </label>
            <label style="font-size:11px;">Slide Dwell
              <select id="pres-cfg-dwell" style="width:100%;margin-top:3px;">
                ${[4, 6, 8, 12, 15, 20, 30].map((s) => `<option value="${s}"${cfg.dwellSec === s ? ' selected' : ''}>${s} sec</option>`).join('')}
              </select>
            </label>
            <label style="font-size:11px;">Video Loops
              <select id="pres-cfg-vloops" style="width:100%;margin-top:3px;">
                ${[1, 2, 3, 4].map((n) => `<option value="${n}"${cfg.videoLoops === n ? ' selected' : ''}>${n}× loop${n > 1 ? 's' : ''}</option>`).join('')}
              </select>
            </label>
            <label style="font-size:11px;">Transition
              <select id="pres-cfg-trans" style="width:100%;margin-top:3px;">
                <option value="fade"${cfg.transition === 'fade' ? ' selected' : ''}>Smooth Crossfade</option>
                <option value="slide"${cfg.transition === 'slide' ? ' selected' : ''}>Slide In</option>
                <option value="instant"${cfg.transition === 'instant' ? ' selected' : ''}>Instant Cut</option>
              </select>
            </label>
          </div>
          <div class="flex-row mt-8" style="gap:10px;flex-wrap:wrap;font-size:11px;">
            <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" id="pres-cfg-skipvid" ${cfg.skipEmptyVideo ? 'checked' : ''} /> Skip video if no clip</label>
            <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" id="pres-cfg-pauseclick" ${cfg.pauseOnInteract ? 'checked' : ''} /> Pause on stage click</label>
          </div>
          ${cfg.layoutMode === 'split' && deck.layoutMode === 'full' ? '<div class="muted" style="font-size:10.5px;margin-top:6px;">Check at least 1 other view besides the Pinned Anchor to activate Split layout.</div>' : ''}
        </div>
        <div class="pres-groups-scroll">${groupsHtml}</div>`;

      $('pres-setup-close').onclick = () => toggleSetupDrawer(false);
      drawer.querySelectorAll('[data-pres-preset]').forEach((b) => {
        b.onclick = () => {
          const pr = PRESENTATION_PRESETS[b.dataset.presPreset];
          if (!pr) return;
          applyConfigPatch({ enabledSlides: pr.slides.slice() });
          currentIdx = 0;
          renderStage(true);
          renderSetupDrawer();
        };
      });
      drawer.querySelectorAll('[data-pres-toggle]').forEach((cb) => {
        cb.onchange = () => {
          const id = cb.dataset.presToggle;
          const cur = currentConfig().enabledSlides.slice();
          let next;
          if (cb.checked) {
            next = cur.includes(id) ? cur : [...cur, id];
          } else {
            if (cur.length <= 1) {
              cb.checked = true;
              showToast('Keep at least 1 view checked in Presentation Mode.');
              return;
            }
            next = cur.filter((x) => x !== id);
          }
          applyConfigPatch({ enabledSlides: next });
          currentIdx = 0;
          renderStage(true);
          renderSetupDrawer();
        };
      });
      drawer.querySelectorAll('[data-pres-move]').forEach((btn) => {
        btn.onclick = () => {
          const id = btn.dataset.presId;
          const dir = Number(btn.dataset.presMove);
          const arr = currentConfig().enabledSlides.slice();
          const idx = arr.indexOf(id);
          const swap = idx + dir;
          if (idx < 0 || swap < 0 || swap >= arr.length) return;
          [arr[idx], arr[swap]] = [arr[swap], arr[idx]];
          applyConfigPatch({ enabledSlides: arr });
          renderStage(true);
          renderSetupDrawer();
        };
      });
      $('pres-cfg-layout').onchange = (e) => { applyConfigPatch({ layoutMode: e.target.value }); currentIdx = 0; renderStage(true); renderSetupDrawer(); };
      $('pres-cfg-anchor').onchange = (e) => { applyConfigPatch({ anchorSlide: e.target.value }); currentIdx = 0; renderStage(true); renderSetupDrawer(); };
      $('pres-cfg-trigger').onchange = (e) => { applyConfigPatch({ triggerMode: e.target.value }); resetSlideClock(); updateControlsUi(); };
      $('pres-cfg-dwell').onchange = (e) => { applyConfigPatch({ dwellSec: Number(e.target.value) }); resetSlideClock(); updateControlsUi(); };
      $('pres-cfg-vloops').onchange = (e) => { applyConfigPatch({ videoLoops: Number(e.target.value) }); updateControlsUi(); };
      $('pres-cfg-trans').onchange = (e) => { applyConfigPatch({ transition: e.target.value }); };
      $('pres-cfg-skipvid').onchange = (e) => { applyConfigPatch({ skipEmptyVideo: Boolean(e.target.checked) }); };
      $('pres-cfg-pauseclick').onchange = (e) => { applyConfigPatch({ pauseOnInteract: Boolean(e.target.checked) }); };
    }

    function updateControlsUi() {
      const cfg = currentConfig();
      const deck = resolveDeck(cfg);
      const slideId = deck.rotatingSlides[currentIdx % Math.max(1, deck.rotatingSlides.length)];
      const shot = getState()?.currentShot;

      const ticker = $('pres-shot-ticker');
      if (ticker) {
        if (shot) {
          const off = shot.flight?.offlineYds;
          const offTxt = typeof off === 'number' ? `${Math.abs(off).toFixed(1)}y ${off < 0 ? 'L' : 'R'}` : '—';
          ticker.textContent = `${shot.activeClub} · ${Math.round(shot.flight?.carryYds ?? 0)}y · ${offTxt} · Smash ${shot.metrics?.smash?.toFixed?.(2) ?? '—'} · Sc ${shot.scorecard?.score ?? '—'}`;
        } else {
          ticker.textContent = 'Ready — hit a ball or press Test Shot';
        }
      }

      const pauseBtn = $('pres-btn-pause');
      if (pauseBtn) {
        pauseBtn.textContent = paused ? '▶ Resume' : '❚❚ Pause';
        pauseBtn.classList.toggle('btn-amber', paused);
        pauseBtn.classList.toggle('btn-cyan', !paused);
      }
      const badge = $('pres-live-badge');
      if (badge) {
        badge.textContent = paused ? '❚❚ PAUSED' : (deck.layoutMode === 'split' ? '● SPLIT STAGE' : '● PRESENTATION');
        badge.className = `badge ${paused ? 'badge-yellow' : 'badge-green'}`;
      }

      const dotsWrap = $('pres-dots');
      if (dotsWrap) {
        dotsWrap.innerHTML = deck.rotatingSlides.map((id, idx) => {
          const s = SLIDE_BY_ID[id];
          return `<button type="button" class="pres-dot${idx === currentIdx ? ' active' : ''}" data-pres-dot="${idx}">${esc(s?.label || id)}</button>`;
        }).join('');
        dotsWrap.querySelectorAll('[data-pres-dot]').forEach((b) => {
          b.onclick = () => jumpToSlide(Number(b.dataset.presDot) || 0);
        });
      }

      const st = $('pres-status-txt');
      if (st) {
        const name = SLIDE_BY_ID[slideId]?.label || slideId;
        if (paused) st.textContent = `${name} · Paused [Space to resume]`;
        else if (flightHoldActive) st.textContent = `${name} · Following ball flight…`;
        else if (slideId === 'swing_video' && cfg.triggerMode === 'storyboard') {
          st.textContent = `${name} · Loop ${Math.min(cfg.videoLoops, videoLoopsDone + 1)}/${cfg.videoLoops}`;
        } else {
          st.textContent = `${name} · ${cfg.dwellSec}s ${cfg.triggerMode === 'storyboard' ? 'Storyboard' : 'Timer'}`;
        }
      }
    }

    function resetSlideClock() {
      slideStartMs = Date.now();
      elapsedPausedMs = 0;
      pauseStartedMs = paused ? slideStartMs : 0;
      const bar = $('pres-progress-bar');
      if (bar) bar.style.width = '0%';
    }

    function advanceSlide(delta = 1) {
      const cfg = currentConfig();
      const deck = resolveDeck(cfg);
      if (deck.rotatingSlides.length <= 1) {
        resetSlideClock();
        return;
      }
      lastAdvanceDir = delta < 0 ? -1 : 1;
      if (delta > 0 && queuedSlideId && deck.rotatingSlides.includes(queuedSlideId)) {
        currentIdx = deck.rotatingSlides.indexOf(queuedSlideId);
        queuedSlideId = null;
      } else {
        const len = deck.rotatingSlides.length;
        currentIdx = ((currentIdx + delta) % len + len) % len;
      }
      flightHoldActive = false;
      renderStage(true);
    }

    function jumpToSlide(idx) {
      const deck = resolveDeck(currentConfig());
      if (!deck.rotatingSlides.length) return;
      skipVisitedCount = 0;
      lastAdvanceDir = 1;
      currentIdx = Math.max(0, Math.min(deck.rotatingSlides.length - 1, idx));
      flightHoldActive = false;
      renderStage(true);
    }

    function renderStage(forceSlideReset = false) {
      if (!open) return;
      const ov = ensureShellMarkup();
      if (!ov) return;
      const snap = getState();
      const cfg = currentConfig();
      const deck = resolveDeck(cfg);

      if (currentIdx >= deck.rotatingSlides.length) currentIdx = 0;
      const mainId = deck.rotatingSlides[currentIdx];
      const anchorId = deck.layoutMode === 'split' ? deck.anchorSlide : null;

      const body = $('pres-body');
      const anchorSlot = $('pres-anchor-slot');
      const mainSlot = $('pres-main-slot');
      if (body) body.classList.toggle('is-split', Boolean(anchorId));
      if (anchorSlot) {
        if (anchorId) {
          anchorSlot.classList.remove('hidden');
          const isNewAnchor = renderedAnchorId !== anchorId;
          renderedAnchorId = anchorId;
          renderSlideIntoSlot(anchorId, anchorSlot, snap, cfg, isNewAnchor, true);
        } else {
          restoreSlotNodes(anchorSlot);
          anchorSlot.innerHTML = '';
          anchorSlot.classList.add('hidden');
          renderedAnchorId = null;
        }
      }

      const isNewMain = forceSlideReset || renderedMainId !== mainId;
      if (mainSlot && mainId) {
        if (isNewMain && mainId !== 'swing_video') clearVideoListeners();
        renderedMainId = mainId;
        renderSlideIntoSlot(mainId, mainSlot, snap, cfg, isNewMain, false);
        if (isNewMain) {
          resetSlideClock();
          if (
            mainId === 'swing_video' &&
            cfg.skipEmptyVideo &&
            deck.rotatingSlides.length > 1 &&
            !getPlayableVideos().length &&
            skipVisitedCount < deck.rotatingSlides.length
          ) {
            skipVisitedCount += 1;
            skippedVideoForShotId = snap?.currentShot?.id || '__none__';
            advanceSlide(lastAdvanceDir);
            return;
          }
          skipVisitedCount = 0;
        }
      }

      updateControlsUi();
    }

    function onTick() {
      if (!open) return;
      if (paused) return;
      const cfg = currentConfig();
      const deck = resolveDeck(cfg);
      const slideId = deck.rotatingSlides[currentIdx];
      const bar = $('pres-progress-bar');

      if (flightHoldActive && cfg.triggerMode === 'storyboard') {
        const holdElapsed = Date.now() - flightHoldStartMs;
        const stillFlying = (slideId === 'game_3d' && isGameFlightAnimating()) || (slideId === 'range_3d' && holdElapsed < 2400);
        if (stillFlying && holdElapsed < 9000) {
          if (bar) bar.style.width = '10%';
          return;
        }
        flightHoldActive = false;
        resetSlideClock();
        updateControlsUi();
      }

      const elapsed = Math.max(0, Date.now() - slideStartMs - elapsedPausedMs);
      const maxWaitMs = (slideId === 'swing_video' && cfg.triggerMode === 'storyboard' && getPlayableVideos().length)
        ? Math.max(cfg.dwellSec * 2, 16) * 1000
        : cfg.dwellSec * 1000;
      const pct = Math.min(100, (elapsed / Math.max(1000, maxWaitMs)) * 100);
      if (bar) bar.style.width = `${pct.toFixed(1)}%`;

      // Do not rotate away from the course while a result is held or a replay is running; afterwards the
      // next turn gets the slide's full time.
      if (slideId === 'game_3d' && isGameFlightAnimating()) {
        resetSlideClock();
        return;
      }

      if (elapsed >= maxWaitMs && deck.rotatingSlides.length > 1) {
        advanceSlide(1);
      }
    }

    function openOverlay() {
      const ov = ensureShellMarkup();
      if (!ov) return;
      open = true;
      paused = false;
      pauseStartedMs = 0;
      localConfig = null;
      skipVisitedCount = 0;
      lastAdvanceDir = 1;
      flightHoldActive = false;
      queuedSlideId = null;
      skippedVideoForShotId = null;
      ov.classList.remove('hidden');
      renderStage(true);
      if (tickTimer) clearInterval(tickTimer);
      tickTimer = setInterval(onTick, 100);
    }

    function close() {
      if (!open) return;
      open = false;
      paused = false;
      pauseStartedMs = 0;
      localConfig = null;
      setupOpen = false;
      flightHoldActive = false;
      if (tickTimer) {
        clearInterval(tickTimer);
        tickTimer = null;
      }
      restoreAllMounted();
      const drawer = $('pres-setup-drawer');
      if (drawer) drawer.classList.add('hidden');
      const ov = $('present-overlay');
      if (ov) ov.classList.add('hidden');
      onAfterClose?.();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('resize'));
      }
    }

    function togglePause() {
      setPaused(!paused);
    }

    function toggleSetupDrawer(forceVal) {
      setupOpen = typeof forceVal === 'boolean' ? forceVal : !setupOpen;
      const drawer = $('pres-setup-drawer');
      if (drawer) {
        drawer.classList.toggle('hidden', !setupOpen);
        if (setupOpen) renderSetupDrawer();
      }
    }

    function onShotArrived(shot) {
      if (!open || !shot) return;
      setPaused(false);
      skipVisitedCount = 0;
      lastAdvanceDir = 1;
      skippedVideoForShotId = null;
      queuedSlideId = null;
      const cfg = currentConfig();
      const deck = resolveDeck(cfg);
      if (cfg.triggerMode === 'storyboard') {
        currentIdx = 0;
        const firstId = deck.rotatingSlides[0];
        if (firstId === 'game_3d' || firstId === 'range_3d') {
          flightHoldActive = true;
          flightHoldStartMs = Date.now();
        }
        renderStage(true);
      } else {
        renderStage(false);
      }
    }

    function onStateUpdate(snap) {
      if (!open) return;
      if (localConfig && snap?.settings?.studio?.presentation) {
        localConfig = sanitizePresentationConfig(snap.settings.studio.presentation);
      }
      if (skippedVideoForShotId && snap?.currentShot?.id === skippedVideoForShotId) {
        const cfg = currentConfig();
        const deck = resolveDeck(cfg);
        if (deck.rotatingSlides.includes('swing_video') && getPlayableVideos().length) {
          queuedSlideId = 'swing_video';
          skippedVideoForShotId = null;
        }
      }
      renderStage(false);
      const drawer = $('pres-setup-drawer');
      if (setupOpen && drawer && typeof document !== 'undefined' && !drawer.contains(document.activeElement)) {
        renderSetupDrawer();
      }
    }

    return {
      open: openOverlay,
      close,
      toggle: () => (open ? close() : openOverlay()),
      isOpen: () => open,
      isPaused: () => paused,
      isGame3dActive: () => {
        if (!open) return false;
        const deck = resolveDeck(currentConfig());
        return deck.anchorSlide === 'game_3d' || deck.rotatingSlides[currentIdx] === 'game_3d';
      },
      hasGame3dInDeck: () => {
        if (!open) return false;
        const deck = resolveDeck(currentConfig());
        return deck.anchorSlide === 'game_3d' || deck.rotatingSlides.includes('game_3d');
      },
      nextSlide: () => advanceSlide(1),
      prevSlide: () => advanceSlide(-1),
      jumpToSlide,
      togglePause,
      toggleSetupDrawer,
      onShotArrived,
      onStateUpdate,
      getActiveSlideId: () => resolveDeck(currentConfig()).rotatingSlides[currentIdx] || null,
    };
  }

  const exported = {
    PRESENTATION_SLIDES,
    PRESENTATION_PRESETS,
    DEFAULT_PRESENTATION_CONFIG,
    sanitizePresentationConfig,
    resolveDeck,
    createPresentationController,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (root) {
    root.ShotLabPresentation = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
