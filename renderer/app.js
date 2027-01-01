/**
 * ShotLab — Broadcast Coaching OS & Launch Monitor Studio Renderer Controller.
 * Connects 01 Plan, 02 Practice (Live Telemetry + 8 Challenges + Short Game <=100y), 03 Review (Swing DNA,
 * Delivery Faults by Cost, DECADE Dispersion, Real Kinovea Video Compare, Trends/SG),
 * and 04 My Bag (14-Club Sortable Gapping + Filter/Trim/Soft-Delete Shot Manager)
 * to Electron IPC + local SQLite (with clean standalone browser fallback).
 */
(function () {
  'use strict';

  const CLUB_ORDER = ['DR', '3W', '5W', '4H', '4I', '5I', '6I', '7I', '8I', '9I', 'PW', 'GW', 'SW', 'LW'];
  const DEFAULT_LOFTS = {
    DR: 10.5, '3W': 15, '5W': 18, '4H': 21,
    '4I': 22, '5I': 25, '6I': 28, '7I': 31.5, '8I': 35.5, '9I': 40,
    PW: 45, GW: 50, SW: 54, LW: 58,
  };
  const CLUB_LABELS = {
    DR: 'Driver', '3W': '3 Wood', '5W': '5 Wood', '4H': '4 Hybrid',
    '4I': '4 Iron', '5I': '5 Iron', '6I': '6 Iron', '7I': '7 Iron',
    '8I': '8 Iron', '9I': '9 Iron', PW: 'Pitching Wedge', GW: 'Gap Wedge (50°)',
    SW: 'Sand Wedge (54°)', LW: 'Lob Wedge (58°)',
  };

  // ==================== PRACTICE LAYOUT & DRAG-DROP REGISTRY ====================
  const PRACTICE_LAYOUT_STORAGE_KEY = 'shotlab_practice_layout_v1';
  const PL = window.ShotLabPracticeLayout || {};
  const PRACTICE_SECTION_DEFS = PL.PRACTICE_SECTION_DEFS || [];
  const LIVE_BOX_DEFS = PL.LIVE_BOX_DEFS || [];
  const COUPLED_CARD_DEFS = PL.COUPLED_CARD_DEFS || [];
  const KPI_CARD_DEFS = PL.KPI_CARD_DEFS || [];
  const METRIC_TILE_DEFS = PL.METRIC_TILE_DEFS || [];
  const DEFAULT_PRACTICE_LAYOUT = PL.DEFAULT_PRACTICE_LAYOUT || {
    sections: { kpiStrip: true, liveBoxes: true, coupledMatrix: true, scorecardGrid: true, faultCoach: true, shotTape: true },
    liveOrder: ['box-shape', 'box-club', 'box-delivery', 'box-strike'],
    hiddenLive: [],
    coupledOrder: ['launchSpin', 'turfStrike', 'dplaneShape', 'speedEfficiency'],
    hiddenCoupled: [],
    kpiOrder: ['carry', 'offline', 'smash', 'ballSpeed', 'sg'],
    hiddenKpis: [],
    metricOrder: ['carry', 'offline', 'smash', 'ballSpeed', 'clubSpeed', 'aoa', 'path', 'face', 'faceToPath', 'vla', 'backSpin', 'spinAxis', 'hla', 'shaftLean', 'descent'],
    hiddenMetrics: [],
  };
  const PRACTICE_LAYOUT_PRESETS = PL.PRACTICE_LAYOUT_PRESETS || { full: DEFAULT_PRACTICE_LAYOUT };
  const sanitizePracticeLayout = PL.sanitizePracticeLayout || ((x) => ({ ...DEFAULT_PRACTICE_LAYOUT, ...(x || {}) }));
  const reorderKeys = PL.reorderKeys || ((a) => (Array.isArray(a) ? a.slice() : []));
  const moveKeyByStep = PL.moveKeyByStep || ((a) => (Array.isArray(a) ? a.slice() : []));
  const formatMetricGoalPill = PL.formatMetricGoalPill || ((c) => (c?.goal || c?.target || ''));
  const formatMetricFootLeft = PL.formatMetricFootLeft || ((c) => (c?.delta || c?.goalDelta || ''));

  function loadLocalPracticeLayout() {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(PRACTICE_LAYOUT_STORAGE_KEY) : null;
      return raw ? sanitizePracticeLayout(JSON.parse(raw)) : sanitizePracticeLayout(DEFAULT_PRACTICE_LAYOUT);
    } catch (_) {
      return sanitizePracticeLayout(DEFAULT_PRACTICE_LAYOUT);
    }
  }

  function saveLocalPracticeLayout(layout) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(PRACTICE_LAYOUT_STORAGE_KEY, JSON.stringify(layout));
      }
    } catch (_) {}
  }

  let activeSettingsTab = 'general';
  let settingsLayoutDraft = null;

  const HAS_IPC = Boolean(typeof window !== 'undefined' && window.shotlabAPI);
  const $ = (id) => document.getElementById(id);

  function localDateISO(d = new Date()) {
    const dt = d instanceof Date ? d : new Date(d);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  let state = null;
  let activeMode = 'practice';
  let activePracticeSub = 'range'; // 'range' | 'challenge'
  let activeLabMode = 'coupled'; // 'coupled' | 'raw'
  let activeReviewSub = 'dna'; // 'dna' | 'decade' | 'video' | 'trends' | 'highlights'
  let activeTrendMetric = 'avgScore';
  let activeBagView = 'table'; // 'table' | 'warp'
  let matGlanceOpen = false;
  let kidsZoneOpen = false;
  let kidsSafetyExpanded = true;
  let coachSwingCount = 0; // Coach Card: swings seen this session (rotates the say-cue)
  let coachLastTs = null; // last shot object counted (identity)
  let coachTargetId = null; // Coach Card: kid chosen by tapping a name chip (cleared on the next shot)
  let kidsPatchPending = 0; // in-flight kids-state patches (keeps optimistic state from being clobbered)
  let kidsStage = null; // 3D stage (renderer/kids3d); null = the SVG page is the Kids Zone
  let kidsStageFailed = false;
  let kidsDrawerOpen = false; // parent controls slid in over the 3D stage
  let kidsArcade = window.ShotLabKids ? window.ShotLabKids.createKidsArcadeState() : null;
  let localKidsFallback = {
    teamName: 'Team Moon Dinos',
    kids: [{ id: 'k1', name: 'Player 1', age: 4, kind: 'kid' }, { id: 'a1', name: 'Grown-up', kind: 'adult' }],
    activeTurnIdx: 0,
    adultUpId: null,
    autoRotate: true,
    activeGame: 'rocket',
    stars: 0,
    trophies: 0,
    soundOn: true,
    voiceOn: true,
    playerBests: {},
    badges: {},
    coachSkill: null,
    safety: { safeZone: false, parkClub: false, softBalls: false },
    routineDone: { warmup: false, gameA: false, gameB: false, boss: false },
  };
  let missionState = null;

  let initialLoadComplete = false;
  let lastKnownNewestShotId = null;
  let dismissedFaultKey = null;
  let lastHotkeys = [];
  let lastTrajShot = null;
  let clubfaceStage3d = null;
  let deliveryStage3d = null;
  let rangeStage3d = null;
  let rangeViewIs2D = false;
  let lastRangeShotKey = null;
  let last3dShotKey = null;
  let toastTimer = null;
  let lastDropNoticeSeq = null; // last bridgeDropNoticeSeq seen (null until the first snapshot)
  let shownHistoryWarning = null;

  function disposeRange3dStage() {
    try { rangeStage3d?.dispose?.(); } catch (_) {}
    rangeStage3d = null;
    lastRangeShotKey = null;
  }

  function disposeClub3dStages() {
    try { clubfaceStage3d?.dispose?.(); } catch (_) {}
    try { deliveryStage3d?.dispose?.(); } catch (_) {}
    disposeRange3dStage();
    clubfaceStage3d = null;
    deliveryStage3d = null;
    last3dShotKey = null;
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', disposeClub3dStages);
    window.__shotlabClub3d = {
      getClubface: () => clubfaceStage3d,
      getDelivery: () => deliveryStage3d,
      getRange: () => rangeStage3d,
    };
  }
  let tabRefreshTimer = null;

  const reviewFilters = { club: 'ALL', mode: 'real', days: 30, faultsOnly: false };
  let lastReviewData = null;
  let lastPlanData = null;
  let planDurationMin = 20;
  let activePopoverKey = null;
  const shotLogState = {
    open: false,
    scope: 'session',
    sessionId: null,
    sessionLabel: null,
    club: 'ALL',
    page: 1,
    pageSize: 10,
    total: 0,
    totalPages: 1,
    deletedCount: 0,
    reqSeq: 0,
  };
  let sessionModalReqSeq = 0;
  let sessionModalLoadedKey = null;
  let lastShotLogSnapSig = null;

  const bagFilters = {
    mode: 'real',
    days: 90,
    quality: 'all',
    category: 'all',
    trimOutliers: false,
    sortKey: 'club',
    sortDir: 'asc',
    mgrClub: '7I',
    warp: { wind: 0, temp: 70, alt: 0, lie: 'fairway' },
  };
  let lastBagClubs = [];
  let lastBagDeletedCount = 0;

  const videoState = { club: 'ALL', tagFilter: 'all', compareShotId: null, selectedShotId: null, playbackRate: 0.5, data: null, demoMode: false };
  const drawerState = { open: false, section: 'all', fault: 'all', mode: 'all', selectedId: null };
  const flowSession = {
    batchShots: [],
    lastBatchShotId: null,
    batchRevealed: false,
    feelCalls: {},
    processTotal: 0,
    processCommitted: 0,
    breathTick: null,
  };

  const challengeStore = window.ShotLabChallenges ? window.ShotLabChallenges.createChallengeStore() : null;
  let lastChallengeScoredId = null;
  const shortGameStore = window.ShotLabShortGame ? window.ShotLabShortGame.createShortGameStore() : null;
  let lastShortGameShotId = null;
  const golfGameStore = window.ShotLabGolfGame ? window.ShotLabGolfGame.createGolfGameStore() : null;
  let lastGameLabShotId = null;
  let lastPresentedShotId = null;
  let gameLabCtrl = null;
  let presentationCtrl = null;

  // ==================== SAFE IPC / FALLBACK ADAPTER ====================
  const standaloneDb = (() => {
    const demoShots = [
      {
        id: 'demo_1',
        ts: '2026-11-21T20:10:00Z',
        club: '7I',
        carry: 151, total: 158, offline: 6, ballSpeed: 111.2, clubSpeed: 86.1, smash: 1.29,
        vla: 18.2, hla: -2.6, backSpin: 7420, spinAxis: 9.4, aoa: -6.8, path: -3.8,
        face: -2.3, f2p: 1.5, dynLoft: 28.9, lean: 4.1, spinLoft: 25.0, apex: 86, descent: 50, curve: 11,
        shape: 'Pull Fade', sev: 'red', score: 54, sg: -0.28, deliveryId: 'steep_dig', deliveryName: 'Steep Chop / Heavy Dig',
        strikeLoc: 'fat', strikeLabel: 'Heavy / Low Heel', strikeCoords: { x: -0.42, y: -0.22 }, leftYds: 14,
        cues: ['Keep sternum stacked 1" ahead of ball', 'Shallow P5 path'],
      },
      {
        id: 'demo_2',
        ts: '2026-11-21T20:14:00Z',
        club: 'DR',
        carry: 252, total: 274, offline: -6, ballSpeed: 148.4, clubSpeed: 98.4, smash: 1.50,
        vla: 12.6, hla: 1.4, backSpin: 2380, spinAxis: -4.2, aoa: 3.1, path: 2.2,
        face: 1.1, f2p: -1.1, dynLoft: 13.8, lean: -3.3, spinLoft: 10.7, apex: 94, descent: 37, curve: -6,
        shape: 'Tour Push Draw', sev: 'green', score: 93, sg: 0.24, deliveryId: 'tour_sweep', deliveryName: 'Tour Upward Sweep',
        strikeLoc: 'center', strikeLabel: 'Center Flush', strikeCoords: { x: 0.04, y: 0.05 }, leftYds: 1,
        cues: ['Repeat 98 mph smooth cruise transition'],
      },
      {
        id: 'demo_3',
        ts: '2026-11-21T20:18:00Z',
        club: '7I',
        carry: 168, total: 175, offline: -2, ballSpeed: 120.4, clubSpeed: 87.2, smash: 1.38,
        vla: 16.4, hla: 1.6, backSpin: 6420, spinAxis: -4.0, aoa: -4.3, path: 2.4,
        face: 1.5, f2p: -0.9, dynLoft: 26.8, lean: 6.1, spinLoft: 22.5, apex: 94, descent: 48, curve: -5,
        shape: 'Tour Push Draw', sev: 'green', score: 94, sg: 0.29, deliveryId: 'pure_compression', deliveryName: 'Pure Compression',
        strikeLoc: 'center', strikeLabel: 'Center Flush', strikeCoords: { x: 0.02, y: 0.04 }, leftYds: 2,
        cues: ['Lead wrist flat through P6-P7'],
      },
      {
        id: 'demo_4',
        ts: '2026-11-21T20:22:00Z',
        club: 'DR',
        carry: 228, total: 244, offline: -34, ballSpeed: 146.5, clubSpeed: 103.2, smash: 1.42,
        vla: 9.8, hla: -2.8, backSpin: 1920, spinAxis: -19.5, aoa: 1.5, path: 2.1,
        face: -3.9, f2p: -6.0, dynLoft: 8.2, lean: -2.3, spinLoft: 6.7, apex: 62, descent: 31, curve: -26,
        shape: 'Snap Hook', sev: 'red', score: 42, sg: -0.46, deliveryId: 'low_hook_trap', deliveryName: 'Low Hook Trap',
        strikeLoc: 'toe', strikeLabel: 'High Toe Gear Hook', strikeCoords: { x: 0.45, y: 0.16 }, leftYds: 24,
        cues: ['Cap Driver at 98 mph cruise window'],
      },
      {
        id: 'demo_5',
        ts: '2026-11-21T20:26:00Z',
        club: '4H',
        carry: 198, total: 207, offline: 2, ballSpeed: 130.4, clubSpeed: 92.5, smash: 1.41,
        vla: 14.2, hla: 1.5, backSpin: 4380, spinAxis: -3.6, aoa: -2.2, path: 1.9,
        face: 0.8, f2p: -1.1, dynLoft: 18.1, lean: 2.9, spinLoft: 15.9, apex: 91, descent: 45, curve: -5,
        shape: 'Controlled Draw', sev: 'green', score: 89, sg: 0.21, deliveryId: 'pure_compression', deliveryName: 'Pure Compression',
        strikeLoc: 'center', strikeLabel: 'Center Flush', strikeCoords: { x: 0.05, y: 0.02 }, leftYds: 2,
        cues: ['Shallow fairway sweep'],
      },
      {
        id: 'demo_6',
        ts: '2026-11-21T20:30:00Z',
        club: 'SW',
        carry: 99, total: 98, ballSpeed: 82.0, clubSpeed: 67.8, smash: 1.21, offline: 1,
        vla: 29.4, hla: -0.3, backSpin: 10350, spinAxis: 1.1, aoa: -5.6, path: -0.8,
        face: -0.2, f2p: 0.6, dynLoft: 46.5, lean: 7.5, spinLoft: 52.1, apex: 86, descent: 53, curve: 1,
        shape: 'Straight Hop-Stop', sev: 'green', score: 92, sg: 0.24, deliveryId: 'pure_compression', deliveryName: 'Pure Compression',
        strikeLoc: 'center', strikeLabel: '2nd-Groove Center', strikeCoords: { x: 0.0, y: -0.1 }, leftYds: 0,
        cues: ['Rotate chest through on 18/9 tempo'],
      },
      {
        id: 'demo_7',
        ts: '2026-11-21T20:34:00Z',
        club: '7I',
        carry: 149, total: 156, offline: 15, ballSpeed: 113.0, clubSpeed: 86.2, smash: 1.31,
        vla: 23.8, hla: 2.1, backSpin: 8240, spinAxis: 11.2, aoa: 0.8, path: -2.0,
        face: 2.6, f2p: 4.6, dynLoft: 34.0, lean: -2.5, spinLoft: 33.2, apex: 114, descent: 54, curve: 14,
        shape: 'Weak Slice', sev: 'red', score: 48, sg: -0.41, deliveryId: 'flipping_floater', deliveryName: 'Flipping Floater',
        strikeLoc: 'heel', strikeLabel: 'Heel Flip', strikeCoords: { x: -0.35, y: -0.15 }, leftYds: 18,
        cues: ['Lead wrist bowed / motorcycle throttle through P6'],
      },
    ];
    let deletedIds = new Set();
    let settings = {
      tierId: 'low_hcp',
      handedness: 'RH',
      altitudeFt: 0,
      practiceMode: 'real',
      activeFeelId: null,
      activeDrillId: null,
      audioCaddie: false,
      impactSound: true,
      gradeChime: true,
      tempoPreset: 'off',
      tempoSound: 'tones',
      tempoGapSec: 0,
      refLines: ['tour'],
      obsAutoHideSec: 0,
      studio: {
        matType: 'fiberbuilt',
        intendedShape: 'stock',
        showGoalLine: true,
        practiceLayout: loadLocalPracticeLayout(),
        activeCues: [
          { id: 'c1', text: 'Shaft pointed at left thigh at address (P1)', club: 'All' },
          { id: 'c2', text: 'Lead wrist flat through P6–P7 impact zone', club: 'Irons' },
        ],
        parkedIdeas: [{ id: 'p1', text: 'Pause at P4 top transition before firing Driver', ts: 'Today' }],
        bodyCheckin: { hamstrings: 1, ankle: 'ok', energy: 4 },
        roundCheckin: { score: 83, struggles: ['wedges', 'putting_3putt'], ts: localDateISO() },
        wedgeMatrix: [
          { club: 'PW', label: 'PW (45°)', cells: [{ arm: '7:30', pct: '50%', carry: 68, roll: 5 }, { arm: '9:00', pct: '75%', carry: 96, roll: 4 }, { arm: '10:30', pct: '90%', carry: 116, roll: 3 }, { arm: 'Full', pct: '100%', carry: 126, roll: 3 }] },
          { club: 'GW', label: 'GW (50°)', cells: [{ arm: '7:30', pct: '50%', carry: 58, roll: 4 }, { arm: '9:00', pct: '75%', carry: 84, roll: 3 }, { arm: '10:30', pct: '90%', carry: 102, roll: 2 }, { arm: 'Full', pct: '100%', carry: 112, roll: 1 }] },
          { club: 'SW', label: 'SW (54°)', cells: [{ arm: '7:30', pct: '50%', carry: 48, roll: 3 }, { arm: '9:00', pct: '75%', carry: 72, roll: 2 }, { arm: '10:30', pct: '90%', carry: 89, roll: 1 }, { arm: 'Full', pct: '100%', carry: 99, roll: -1 }] },
          { club: 'LW', label: 'LW (58°)', cells: [{ arm: '7:30', pct: '50%', carry: 38, roll: 2 }, { arm: '9:00', pct: '75%', carry: 60, roll: 1 }, { arm: '10:30', pct: '90%', carry: 75, roll: 0 }, { arm: 'Full', pct: '100%', carry: 84, roll: -2 }] },
        ],
        gameLab: {
          activeTrack: 'links',
          selectedCourseId: null,
          opcdStage: 'lidar_dem',
          gimmeFt: 8,
          rendererMode: '3d',
          gameMode: 'solo',
          teePreset: 'back',
          cameraMode: 'tee',
          opcdCompleted: [],
          ctpBestFt: null,
        },
      },
    };
    const faultToDrillIds = {
      flipping_floater: ['hackmotion-shaft-lean-impact'],
      early_cast: ['hackmotion-shaft-lean-impact'],
      over_hold: ['hackmotion-shaft-lean-impact'],
      steep_dig: ['gate-towel-lowpoint'],
      steep_chop: ['gate-towel-lowpoint'],
      pop_up: ['driver-startline-fairway-challenge'],
      low_hook_trap: ['driver-startline-fairway-challenge'],
      hooded_trap: ['driver-startline-fairway-challenge'],
      strike_toe: ['gate-towel-lowpoint'],
      strike_heel: ['gate-towel-lowpoint'],
      strike_fat: ['gate-towel-lowpoint'],
      strike_thin: ['gate-towel-lowpoint'],
    };
    const drills = [
      { id: 'hackmotion-shaft-lean-impact', title: 'Impact Bag Motorcycle Deloft', focus: 'Lead Wrist Bowing', keyFeel: 'Twist motorcycle throttle down into P6', faultTags: ['early-release-scoop', 'early-release'], shotlabFaultIds: ['flipping_floater', 'early_cast', 'over_hold'], modes: ['real', 'almost'], clubs: 'irons', why: 'Eliminates flipping floater by matching lead wrist flexion.', instructions: ['Preset impact alignment with 7I', 'Slow 50% swings finishing waist-high'] },
      { id: 'gate-towel-lowpoint', title: 'Towel-Behind-Ball Low-Point Gate', focus: 'Ball-First Turf Strike', keyFeel: 'Sternum ahead of ball; miss towel 3 inches back', faultTags: ['low-point-control', 'over-the-top'], shotlabFaultIds: ['steep_dig', 'steep_chop', 'strike_fat', 'strike_thin', 'strike_toe', 'strike_heel'], modes: ['real', 'almost'], clubs: 'irons', why: 'Mat bounces mask heavy fat strikes; towel gives honest contact feedback.', instructions: ['Place flat towel 3.5" behind ball', 'Brush front side of ball cleanly'] },
      { id: 'driver-startline-fairway-challenge', title: '98 mph Cruise Gear Fairway Gate', focus: 'Driver Start Line & Tempo', keyFeel: 'Smooth pause at top, keep path < +3°', faultTags: ['driver-hook', 'steep-driver-aoa'], shotlabFaultIds: ['low_hook_trap', 'hooded_trap', 'pop_up'], modes: ['real'], clubs: 'driver', why: 'Prevents over-swing speed cliffs and snap hooks.', instructions: ['Target 96-99 mph cruise window', 'Hit 5 straight drives inside ±15y gate'] },
      { id: 'wedge-clock-matrix-calibration', title: '20–100y Wedge Clock Matrix', focus: 'Arm Clock Yardage Control', keyFeel: 'Match 7:30 / 9:00 / 10:30 chest finish to yardage cards', faultTags: ['distance-control'], shotlabFaultIds: [], modes: ['real', 'almost'], clubs: 'wedges', why: 'Calibrates exact scoring carry rungs across all 4 wedges.', instructions: ['Hit 3+ balls per arm clock position', 'Save live Launch Pro medians to Wedge Matrix'] },
    ];
    const feels = [
      { id: 'the-throw', name: 'The Throw (Trail Hand Release)', club: 'Irons' },
      { id: 'cruise-98', name: '98 mph Cruise Rhythm', club: 'DR' },
      { id: 'sternum-lead', name: 'Sternum 1" Ahead at Impact', club: 'Irons' },
    ];

    function toAnalyzed(d) {
      // Demo / preview shots keep their authored carry and total: they are illustrations, not roll-law output.
      const cat = d.club === 'DR' ? 'driver' : d.club === '4H' ? 'hybrid' : ['PW', 'GW', 'SW', 'LW'].includes(d.club) ? 'wedge' : 'mid_iron';
      const demoSpecs = {
        DR: { carry: 250, off: 16, smashG: 1.45, smashIdeal: 1.48, bsG: 140, cs: 98, aoaLo: 1.0, aoaHi: 5.0, aoaIdeal: 3.0, vlaLo: 10.5, vlaHi: 15.0, vlaIdeal: 12.8, spLo: 2000, spHi: 2950, spIdeal: 2450, leanLo: -6.5, leanHi: -0.5, descLo: 32, descHi: 43 },
        '4H': { carry: 196, off: 13, smashG: 1.38, smashIdeal: 1.41, bsG: 124, cs: 88, aoaLo: -4.2, aoaHi: -0.5, aoaIdeal: -2.5, vlaLo: 12.0, vlaHi: 16.8, vlaIdeal: 14.2, spLo: 4100, spHi: 5450, spIdeal: 4750, leanLo: 0.5, leanHi: 6.5, descLo: 42, descHi: 52 },
        SW: { carry: 99, off: 6, smashG: 1.11, smashIdeal: 1.16, bsG: 78, cs: 68, aoaLo: -7.2, aoaHi: -2.5, aoaIdeal: -5.1, vlaLo: 27.5, vlaHi: 34.2, vlaIdeal: 30.8, spLo: 8800, spHi: 11400, spIdeal: 10000, leanLo: 7.0, leanHi: 16.5, descLo: 50, descHi: 59 },
        '7I': { carry: 166, off: 10, smashG: 1.35, smashIdeal: 1.36, bsG: 114, cs: 85.5, aoaLo: -5.6, aoaHi: -1.8, aoaIdeal: -4.0, vlaLo: 15.8, vlaHi: 20.5, vlaIdeal: 18.0, spLo: 6100, spHi: 7700, spIdeal: 6900, leanLo: 5.0, leanHi: 11.5, descLo: 46, descHi: 54 },
      };
      const demoTiers = {
        tour_pro: { label: 'Tour Pro', path: 2.0, face: 1.5, f2p: 1.5, hla: 1.5, axis: 5.0, offScale: 0.7 },
        scratch: { label: 'Scratch', path: 2.5, face: 1.8, f2p: 2.0, hla: 2.0, axis: 6.5, offScale: 0.85 },
        low_hcp: { label: 'Low HCP', path: 3.0, face: 2.0, f2p: 2.5, hla: 2.5, axis: 8.0, offScale: 1.0 },
        mid_hcp: { label: 'Mid HCP', path: 4.5, face: 3.0, f2p: 3.5, hla: 3.5, axis: 11.0, offScale: 1.35 },
        personal: { label: 'Personal', path: 3.0, face: 2.0, f2p: 2.5, hla: 2.5, axis: 8.0, offScale: 1.0 },
      };
      const tCfg = demoTiers[settings.tierId] || demoTiers.low_hcp;
      const isAlmost = settings.practiceMode === 'almost';
      const isSore = settings.practiceMode === 'sore';
      const sp = demoSpecs[d.club] || demoSpecs['7I'];
      const offLim = Math.max(5, Math.round(sp.off * tCfg.offScale));
      const hlaLim = isAlmost ? 1.5 : tCfg.hla;
      const goalCarry = sp.carry;
      const sgn = (v, digs = 1) => `${v >= 0 ? '+' : ''}${v.toFixed(digs)}`;
      const gradeRng = (v, lo, hi, pad = 2) => (v >= lo && v <= hi ? 'green' : (v >= lo - pad && v <= hi + pad ? 'yellow' : 'red'));
      const curvePts = Array.from({ length: 16 }, (_, i) => {
        const t = i / 15;
        return { x: Math.round(d.carry * t * 10) / 10, y: Math.round(4 * d.apex * t * (1 - t) * 10) / 10 };
      });
      const carryDiff = Math.round(d.carry - goalCarry);
      const smashDiff = d.smash - sp.smashG;
      const bsDiff = d.ballSpeed - sp.bsG;
      const csDiff = d.clubSpeed - sp.cs;
      const aoaDiff = d.aoa - sp.aoaIdeal;
      const vlaDiff = d.vla - sp.vlaIdeal;
      const spinDiff = Math.round(d.backSpin - sp.spIdeal);
      const maxCarryPot = d.carry + d.leftYds + 2;
      const spLoK = (sp.spLo / 1000).toFixed(1);
      const spHiK = (sp.spHi / 1000).toFixed(1);
      const ALMOST_KEYS = new Set(['clubSpeed', 'aoa', 'path', 'face', 'faceToPath', 'hla']);
      const rawCards = [
        { key: 'carry', label: 'Carry', value: `${d.carry}`, raw: d.carry, unit: 'yds', grade: d.sev, source: 'measured', target: `${goalCarry}y`, goal: `Goal ${goalCarry}y`, delta: `${carryDiff >= 0 ? '+' : ''}${carryDiff}y · Tot ${d.total}y`, goalDelta: `${carryDiff >= 0 ? '+' : ''}${carryDiff}y vs ${goalCarry}y`, tooltip: 'Carry distance' },
        { key: 'offline', label: 'Offline', value: `${Math.abs(d.offline)}y ${d.offline < 0 ? 'L' : 'R'}`, raw: d.offline, unit: '', grade: Math.abs(d.offline) <= offLim ? 'green' : Math.abs(d.offline) <= offLim + 8 ? 'yellow' : 'red', source: 'measured', target: `±${offLim}y`, goal: `Goal ±${offLim}y`, delta: Math.abs(d.offline) <= offLim ? 'In Corridor' : `${d.offline < 0 ? 'L' : 'R'} Miss`, goalDelta: Math.abs(d.offline) <= offLim ? 'In Corridor' : `+${Math.abs(d.offline) - offLim}y past ±${offLim}y`, tooltip: 'Lateral miss' },
        { key: 'smash', label: 'Smash Factor', value: d.smash.toFixed(2), raw: d.smash, unit: '', grade: d.smash >= sp.smashG ? 'green' : d.smash >= sp.smashG - 0.05 ? 'yellow' : 'red', source: 'measured', target: `≥${sp.smashG.toFixed(2)}`, goal: `Goal ≥${sp.smashG.toFixed(2)}`, delta: `${smashDiff >= 0 ? '+' : ''}${smashDiff.toFixed(2)} vs ${sp.smashG.toFixed(2)}`, goalDelta: `${smashDiff >= 0 ? '+' : ''}${smashDiff.toFixed(2)} vs ${sp.smashG.toFixed(2)}`, tooltip: 'Ball / Club Speed' },
        { key: 'ballSpeed', label: 'Ball Speed', value: d.ballSpeed.toFixed(1), raw: d.ballSpeed, unit: 'mph', grade: d.ballSpeed >= sp.bsG ? 'green' : d.ballSpeed >= sp.bsG - 6 ? 'yellow' : 'red', source: 'measured', target: `≥${sp.bsG} mph`, goal: `Goal ≥${sp.bsG} mph`, delta: `${sgn(bsDiff)} mph vs target`, goalDelta: `${sgn(bsDiff)} mph vs target`, tooltip: 'Ball Speed' },
        { key: 'clubSpeed', label: 'Club Speed', value: d.clubSpeed.toFixed(1), raw: d.clubSpeed, unit: 'mph', grade: 'green', source: 'measured', target: `~${sp.cs} mph`, goal: `Goal ~${sp.cs} mph`, delta: `${sgn(csDiff)} mph cruise`, goalDelta: `${sgn(csDiff)} mph cruise`, tooltip: 'Club Speed' },
        { key: 'aoa', label: 'Angle of Attack', value: `${d.aoa}°`, raw: d.aoa, unit: '', grade: gradeRng(d.aoa, sp.aoaLo, sp.aoaHi, 2.0), source: 'measured', target: `${sgn(sp.aoaLo)} to ${sgn(sp.aoaHi)}°`, goal: `Goal ${sgn(sp.aoaLo)} to ${sgn(sp.aoaHi)}°`, delta: `${sgn(aoaDiff)}° vs ideal`, goalDelta: `${sgn(aoaDiff)}° vs ideal`, tooltip: 'AoA' },
        { key: 'path', label: 'Club Path', value: `${d.path}°`, raw: d.path, unit: '', grade: Math.abs(d.path) <= tCfg.path ? 'green' : Math.abs(d.path) <= tCfg.path + 2 ? 'yellow' : 'red', source: 'measured', target: `±${tCfg.path.toFixed(1)}°`, goal: `Goal ±${tCfg.path.toFixed(1)}°`, delta: d.path > 0.3 ? 'In-to-Out' : d.path < -0.3 ? 'Out-to-In' : 'Neutral', goalDelta: Math.abs(d.path) <= tCfg.path ? `In ±${tCfg.path.toFixed(1)}°` : `${(Math.abs(d.path) - tCfg.path).toFixed(1)}° past ±${tCfg.path.toFixed(1)}°`, tooltip: 'Path' },
        { key: 'face', label: 'Face to Target', value: `${d.face}°`, raw: d.face, unit: '', grade: Math.abs(d.face) <= tCfg.face ? 'green' : Math.abs(d.face) <= tCfg.face + 1.5 ? 'yellow' : 'red', source: 'estimated', target: `±${tCfg.face.toFixed(1)}°`, goal: `Goal ±${tCfg.face.toFixed(1)}°`, delta: d.face > 0.3 ? 'Open' : d.face < -0.3 ? 'Closed' : 'Square', goalDelta: Math.abs(d.face) <= tCfg.face ? `In ±${tCfg.face.toFixed(1)}°` : `${(Math.abs(d.face) - tCfg.face).toFixed(1)}° past ±${tCfg.face.toFixed(1)}°`, tooltip: 'Face' },
        { key: 'faceToPath', label: 'Face to Path', value: `${d.f2p}°`, raw: d.f2p, unit: '', grade: Math.abs(d.f2p) <= tCfg.f2p ? 'green' : Math.abs(d.f2p) <= tCfg.f2p + 1.5 ? 'yellow' : 'red', source: 'estimated', target: `±${tCfg.f2p.toFixed(1)}°`, goal: `Goal ±${tCfg.f2p.toFixed(1)}°`, delta: d.f2p < -0.4 ? 'Draw bias' : d.f2p > 0.4 ? 'Fade bias' : 'Straight', goalDelta: Math.abs(d.f2p) <= tCfg.f2p ? `In ±${tCfg.f2p.toFixed(1)}°` : `${(Math.abs(d.f2p) - tCfg.f2p).toFixed(1)}° past ±${tCfg.f2p.toFixed(1)}°`, tooltip: 'F2P' },
        { key: 'vla', label: 'Launch (VLA)', value: `${d.vla}°`, raw: d.vla, unit: '', grade: gradeRng(d.vla, sp.vlaLo, sp.vlaHi, 2.5), source: 'measured', target: `${sp.vlaLo}–${sp.vlaHi}°`, goal: `Goal ${sp.vlaLo}–${sp.vlaHi}°`, delta: `${sgn(vlaDiff)}° vs ideal`, goalDelta: `${sgn(vlaDiff)}° vs ideal`, tooltip: 'VLA' },
        { key: 'backSpin', label: 'Backspin', value: String(d.backSpin), raw: d.backSpin, unit: 'rpm', grade: gradeRng(d.backSpin, sp.spLo, sp.spHi, 900), source: 'measured', target: `${spLoK}–${spHiK}k`, goal: `Goal ${spLoK}–${spHiK}k`, delta: `${spinDiff >= 0 ? '+' : ''}${spinDiff} rpm`, goalDelta: `${spinDiff >= 0 ? '+' : ''}${spinDiff} rpm`, tooltip: 'Backspin' },
        { key: 'spinAxis', label: 'Spin Axis', value: `${d.spinAxis}°`, raw: d.spinAxis, unit: '', grade: Math.abs(d.spinAxis) <= tCfg.axis ? 'green' : Math.abs(d.spinAxis) <= tCfg.axis + 5 ? 'yellow' : 'red', source: 'measured', target: `±${tCfg.axis.toFixed(1)}°`, goal: `Goal ±${tCfg.axis.toFixed(1)}°`, delta: d.spinAxis < -1 ? 'Draw/Hook' : d.spinAxis > 1 ? 'Fade/Slice' : 'Flat', goalDelta: Math.abs(d.spinAxis) <= tCfg.axis ? `In ±${tCfg.axis.toFixed(1)}°` : `${(Math.abs(d.spinAxis) - tCfg.axis).toFixed(1)}° past ±${tCfg.axis.toFixed(1)}°`, tooltip: 'Spin Axis' },
        { key: 'hla', label: isAlmost ? 'Start Line Gate' : 'Start Line (HLA)', value: `${d.hla}°`, raw: d.hla, unit: '', grade: Math.abs(d.hla) <= hlaLim ? 'green' : Math.abs(d.hla) <= hlaLim + 1.5 ? 'yellow' : 'red', source: 'measured', target: `±${hlaLim.toFixed(1)}°`, goal: `Goal ±${hlaLim.toFixed(1)}°`, delta: d.hla < -0.4 ? 'Left' : d.hla > 0.4 ? 'Right' : 'On Line', goalDelta: Math.abs(d.hla) <= hlaLim ? `In ±${hlaLim.toFixed(1)}°` : `${(Math.abs(d.hla) - hlaLim).toFixed(1)}° past ±${hlaLim.toFixed(1)}°`, tooltip: 'HLA' },
        { key: 'shaftLean', label: 'Est. Shaft Lean', value: `${d.lean}°`, raw: d.lean, unit: '', grade: gradeRng(d.lean, sp.leanLo, sp.leanHi, 3.0), source: 'estimated', target: `${sgn(sp.leanLo)} to ${sgn(sp.leanHi)}°`, goal: `Goal ${sgn(sp.leanLo)} to ${sgn(sp.leanHi)}°`, delta: `Dyn ${d.dynLoft}°`, goalDelta: `Dyn ${d.dynLoft}°`, tooltip: 'Shaft Lean' },
        { key: 'descent', label: 'Descent Angle', value: `${d.descent}°`, raw: d.descent, unit: '', grade: gradeRng(d.descent, sp.descLo, sp.descHi, 5), source: 'physics', target: `${sp.descLo}–${sp.descHi}°`, goal: `Goal ${sp.descLo}–${sp.descHi}°`, delta: `Apex ${d.apex} ft`, goalDelta: `Apex ${d.apex} ft`, tooltip: 'Descent' },
      ];
      if (isAlmost) {
        for (const c of rawCards) {
          if (!ALMOST_KEYS.has(c.key)) {
            c.grade = 'neutral';
            c.source = 'foam_na';
            c.target = 'Foam N/A';
            c.goal = 'Foam N/A';
            c.delta = 'Quiet mode';
            c.goalDelta = 'Foam N/A';
          }
        }
        rawCards.sort((a, b) => (ALMOST_KEYS.has(b.key) ? 1 : 0) - (ALMOST_KEYS.has(a.key) ? 1 : 0));
      }
      const gCnt = rawCards.filter((c) => c.grade === 'green').length;
      const yCnt = rawCards.filter((c) => c.grade === 'yellow').length;
      const rCnt = rawCards.filter((c) => c.grade === 'red').length;
      return {
        id: d.id,
        ts: d.ts,
        practiceMode: settings.practiceMode,
        feelId: settings.activeFeelId,
        activeClub: d.club,
        activeClubLabel: CLUB_LABELS[d.club] || d.club,
        activeClubSource: 'detected',
        confirmedClub: null,
        isDemo: true,
        metrics: {
          ballSpeed: d.ballSpeed, clubSpeed: d.clubSpeed, smash: d.smash, vla: d.vla, hla: d.hla,
          totalSpin: d.backSpin, backSpin: d.backSpin, spinAxis: d.spinAxis, aoa: d.aoa, path: d.path,
          effectiveCarry: d.carry, totalYds: d.total, faceToTarget: d.face, faceToPath: d.f2p,
          estDynamicLoft: d.dynLoft, estShaftLean: d.lean, spinLoft: d.spinLoft, clubRead: true,
        },
        clubSpec: { code: d.club, label: CLUB_LABELS[d.club] || d.club, category: cat, staticLoft: DEFAULT_LOFTS[d.club] || 31.5, idealSmash: sp.smashIdeal },
        flight: { carryYds: d.carry, totalYds: d.total, rollYds: Math.max(0, d.total - d.carry), apexFt: d.apex, descentAngleDeg: d.descent, curveYds: d.curve, offlineYds: d.offline, points: curvePts },
        potential: { actualCarryYds: d.carry, centerStrikeCarryYds: d.carry + d.leftYds, maxCarryAtSpeedYds: maxCarryPot, speedUpsideCarryYds: d.carry + d.leftYds + 10, speedUpsideMph: Math.round((d.clubSpeed || 90) + 5), clubSpeedEstimated: false, totalLeftOnTableYds: d.leftYds, reasons: [d.cues[0]] },
        references: [],
        dplane: { faceToTarget: d.face, faceToPath: d.f2p, faceSource: 'estimated', faceRationale: 'D-Plane estimate from HLA & Path.', gearEffectResidual: 0 },
        shotShape: { name: d.shape, shortTag: d.shape, heightTag: d.apex > 105 ? 'High Ball' : 'Optimal Height', severity: d.sev, description: `${d.shape} finishing ${Math.abs(d.offline)}y ${d.offline < 0 ? 'L' : 'R'}.`, svgParams: { hlaDeg: d.hla, curveYds: d.curve, offlineYds: d.offline, carryYds: d.carry, severity: d.sev }, rationale: d.cues },
        delivery: { id: d.deliveryId, name: d.deliveryName, severity: d.sev, confidence: 0.86, estDynamicLoft: d.dynLoft, estShaftLean: d.lean, spinLoft: d.spinLoft, tagline: d.cues[0], cues: d.cues, evidence: [d.cues[0]] },
        strike: isAlmost
          ? { location: 'foam_na', label: 'Quiet Mode (Foam Ball)', severity: 'neutral', confidence: 0, coords: { x: 0, y: 0 }, rationale: ['Paused in Kids-Asleep mode.'] }
          : { location: d.strikeLoc, label: d.strikeLabel, severity: d.sev, confidence: 0.85, coords: d.strikeCoords, rationale: [d.cues[0]] },
        scorecard: {
          tierId: settings.tierId,
          tierLabel: isAlmost ? 'Kids-Asleep Quiet Mode' : tCfg.label,
          score: d.score,
          overallGrade: d.sev,
          counts: { green: gCnt, yellow: yCnt, red: rCnt },
          cards: rawCards,
        },
        coupledSignals: {
          cards: [
            { id: 'launchSpin', title: 'Launch × Spin', helpKey: 'vla', severity: isAlmost ? 'neutral' : d.sev, verdict: isAlmost ? 'FOAM BALL · MUTED FLIGHT' : (d.deliveryId === 'flipping_floater' ? 'OVER-LAUNCHED · HIGH SPIN' : 'TOUR LAUNCH WINDOW'), goal: isAlmost ? 'Quiet Mode' : `Goal ${Math.round(sp.vlaLo)}–${Math.round(sp.vlaHi)}° · ${spLoK}–${spHiK}k`, delta: isAlmost ? 'Quiet Mode' : `Goal ${Math.round(sp.vlaLo)}–${Math.round(sp.vlaHi)}° · ${spLoK}–${spHiK}k`, rows: [{ label: 'VLA', value: isAlmost ? '—' : `${d.vla}°` }, { label: 'Spin', value: isAlmost ? '—' : `${d.backSpin} rpm` }], takeaway: isAlmost ? 'Foam ball ballistics paused.' : d.cues[0] },
            { id: 'turfStrike', title: 'Turf × AoA × Smash', helpKey: 'smash', severity: isAlmost ? 'green' : (d.strikeLoc === 'fat' ? 'red' : d.sev), verdict: isAlmost ? 'FOAM · TURF DELIVERY' : (d.strikeLoc === 'fat' ? 'MAT-SAVED FAT RISK' : 'CLEAN TURF STRIKE'), goal: isAlmost ? `Goal AoA ${Math.round(sp.aoaLo)} to ${Math.round(sp.aoaHi)}°` : `Goal ≥${sp.smashG.toFixed(2)} · ${Math.round(sp.aoaLo)} to ${Math.round(sp.aoaHi)}°`, delta: isAlmost ? `Goal AoA ${Math.round(sp.aoaLo)} to ${Math.round(sp.aoaHi)}°` : `Goal ≥${sp.smashG.toFixed(2)} · ${Math.round(sp.aoaLo)} to ${Math.round(sp.aoaHi)}°`, rows: [{ label: 'Smash', value: isAlmost ? '—' : d.smash.toFixed(2) }, { label: 'AoA', value: `${d.aoa}°` }], takeaway: isAlmost ? `Measured AoA ${d.aoa}° and Path ${d.path}°.` : d.strikeLabel },
            { id: 'dplaneShape', title: 'Start Line × F2P', helpKey: 'faceToPath', severity: isAlmost ? (Math.abs(d.hla) <= 1.5 ? 'green' : 'yellow') : (Math.abs(d.f2p) > tCfg.f2p ? 'red' : 'green'), verdict: isAlmost ? (Math.abs(d.hla) <= 1.5 ? 'INSIDE ±1.5° GATE' : 'OUTSIDE QUIET GATE') : (Math.abs(d.f2p) > tCfg.f2p ? 'EXCESS CURVE' : 'ON-TARGET D-PLANE'), goal: isAlmost ? 'Goal HLA ±1.5°' : `Goal HLA ±${tCfg.hla.toFixed(1)}° · F2P ±${tCfg.f2p.toFixed(1)}°`, delta: isAlmost ? 'Goal HLA ±1.5°' : `Goal HLA ±${tCfg.hla.toFixed(1)}° · F2P ±${tCfg.f2p.toFixed(1)}°`, rows: [{ label: 'HLA', value: `${d.hla}°` }, { label: 'Path', value: `${d.path}°` }, { label: 'F2P', value: `${d.f2p}°` }], takeaway: d.shape },
            { id: 'speedEfficiency', title: 'Speed × Potential', helpKey: 'carry', severity: isAlmost ? 'neutral' : (d.leftYds > 10 ? 'red' : 'green'), verdict: isAlmost ? 'DISTANCE PAUSED (FOAM)' : (d.leftYds > 10 ? `LEFT ${d.leftYds}Y ON TABLE` : 'CRUISE EFFICIENCY'), goal: isAlmost ? 'Quiet Mode' : `Goal ${maxCarryPot}y (≤5y)`, delta: isAlmost ? 'Quiet Mode' : `Goal ${maxCarryPot}y (≤5y)`, rows: [{ label: 'Carry', value: isAlmost ? '—' : `${d.carry}y` }, { label: 'Lost', value: isAlmost ? '—' : `${d.leftYds}y` }], takeaway: isAlmost ? 'Carry potential paused in Kids-Asleep mode.' : (isSore ? 'Strokes Gained paused in Gym-Sore mode.' : `Avg SG ${d.sg >= 0 ? '+' : ''}${d.sg.toFixed(2)}`) },
          ],
        },
        faultCoach: {
          headline: d.deliveryName,
          severity: d.sev,
          likelyCauses: d.cues,
          feelsToTry: d.cues.map((c, i) => ({ id: `fc_${i}`, label: c, cue: c })),
          recommendedDrills: drills.slice(0, 2),
        },
        dataQuality: { clubRead: true, basis: 'full', missing: [] },
        strokesGained: (isAlmost || isSore)
          ? { sg: null, sgPga: null, category: d.club === 'DR' ? 'OTT' : 'APP', explanation: isAlmost ? 'Paused in Kids-Asleep mode.' : 'Paused in Gym-Sore recovery mode.' }
          : { sg: d.sg, sgPga: d.sg, category: d.club === 'DR' ? 'OTT' : 'APP', explanation: 'Fallback demo shot.' },
        clubDetection: { predictedClub: d.club, predictedLabel: CLUB_LABELS[d.club], confidencePct: 92, top3: [{ club: d.club, confidencePct: 92 }, { club: '6I', confidencePct: 6 }, { club: '8I', confidencePct: 2 }], summary: 'Prior Bayesian club detector' },
      };
    }

    let shotsList = demoShots.map(toAnalyzed);
    let allShotsList = shotsList.slice();
    let selectedId = shotsList[0].id;
    let demoSeq = 0;
    let sesSeq = 0;
    let sessionsList = [];
    let activeSessionId = null;
    let undoStack = [];
    let cal = { driverSpeedMph: 98, clubs: { DR: { n: 12 }, '7I': { n: 18 }, PW: { n: 9 } }, autoSwitch: { enabled: false, minConfidence: 0.9 }, customLofts: {} };

    function ensureStandaloneSession() {
      if (activeSessionId) {
        const cur = sessionsList.find((s) => s.id === activeSessionId && s.status === 'open');
        if (cur) return cur;
      }
      sesSeq += 1;
      const now = new Date();
      const ses = {
        id: `ses_demo_${sesSeq}`,
        name: `Session #${sesSeq} · ${now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`,
        notes: null,
        practiceMode: settings.practiceMode || 'real',
        status: 'open',
        startedAt: now.toISOString(),
        endedAt: null,
      };
      if (sessionsList.length === 0) {
        shotsList.forEach((s) => { if (!s.sessionId) s.sessionId = ses.id; });
        allShotsList.forEach((s) => { if (!s.sessionId) s.sessionId = ses.id; });
      }
      sessionsList.unshift(ses);
      activeSessionId = ses.id;
      return ses;
    }

    function enrichStandaloneSession(s) {
      if (!s) return null;
      const matching = allShotsList.filter((x) => !deletedIds.has(x.id) && x.sessionId === s.id);
      const scores = matching.map((x) => x.scorecard?.score).filter((v) => typeof v === 'number');
      const carries = matching.map((x) => x.flight?.carryYds).filter((v) => typeof v === 'number');
      const sgs = matching.map((x) => x.strokesGained?.sg).filter((v) => typeof v === 'number');
      const avg = (arr, d = 1) => arr.length ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * (10 ** d)) / (10 ** d) : null;
      return {
        ...s,
        shotCount: matching.length,
        avgScore: avg(scores, 0),
        avgCarry: avg(carries, 1),
        avgSg: avg(sgs, 2),
        clubs: [...new Set(matching.map((x) => x.activeClub))],
      };
    }

    function activeRaw({ club = 'ALL', quality = 'all' } = {}) {
      return demoShots.filter((d) => {
        if (deletedIds.has(d.id)) return false;
        if (club !== 'ALL' && d.club !== club) return false;
        if (quality === 'center' && d.strikeLoc !== 'center') return false;
        return true;
      });
    }

    function computeReview() {
      const list = activeRaw();
      const byDel = new Map();
      for (const r of list) {
        if (!byDel.has(r.deliveryId)) byDel.set(r.deliveryId, { deliveryId: r.deliveryId, deliveryName: r.deliveryName, isFault: r.deliveryId !== 'pure_compression' && r.deliveryId !== 'tour_sweep', count: 0, sgSum: 0, lostSum: 0 });
        const g = byDel.get(r.deliveryId);
        g.count += 1; g.sgSum += r.sg; g.lostSum += r.leftYds;
      }
      const faultLeaks = [...byDel.values()].map((g) => ({
        deliveryId: g.deliveryId,
        deliveryName: g.deliveryName,
        isFault: g.isFault,
        count: g.count,
        pct: Math.round((g.count / Math.max(1, list.length)) * 100),
        avgSg: Math.round((g.sgSum / g.count) * 100) / 100,
        totalSg: Math.round(g.sgSum * 100) / 100,
        avgLostYds: Math.round((g.lostSum / g.count) * 10) / 10,
      })).sort((a, b) => a.totalSg - b.totalSg);

      return {
        summary: { totalShots: list.length, totalSessions: 4, clubsTracked: 4, clipsLinked: 0, backend: 'browser-demo' },
        patterns: {
          n: list.length,
          meanCarry: 179,
          meanOffline: -3.2,
          ellipse80: { cx: -3.2, cy: 179, rx: 14, ry: 12, angleDeg: -8, widthYds: 28, depthYds: 24 },
          twoWayMiss: { detected: true, left80Yds: -24, right80Yds: 14, label: 'Two-Way Miss (−24y to +14y)' },
          cruiseSpeedBuckets: [
            { speedMph: 86, n: 2, avgSg: -0.34, avgScore: 51, bigMissPct: 50 },
            { speedMph: 98, n: 2, avgSg: 0.24, avgScore: 93, bigMissPct: 0 },
            { speedMph: 103, n: 1, avgSg: -0.46, avgScore: 42, bigMissPct: 100 },
          ],
          optimalCruiseMph: 98,
          rootCauseAttribution: [
            { key: 'faceToPath', label: '|Face-to-Path| Control', impactPct: 52, detail: 'Curvature variance vs target' },
            { key: 'smash', label: 'Center Contact (Smash)', impactPct: 26, detail: 'Sweet-spot transfer' },
            { key: 'path', label: 'Club Path Corridor', impactPct: 13, detail: 'In-to-Out vs Out-to-In' },
            { key: 'aoa', label: 'Angle of Attack Window', impactPct: 9, detail: 'Low point depth' },
          ],
          avgSg: 0.01,
          avgScore: 73,
          decadeAdvice: '80% corridor is 28y wide, slightly left biased — favor center-right fairway/green targets.',
          faultLeaks,
          averages: { ballSpeed: 121.6, clubSpeed: 88.8, smash: 1.37, vla: 18.0, backSpin: 6250, aoa: -2.9, path: 0.4, estShaftLean: 2.6, carryYds: 179, apexFt: 90, descentDeg: 45 },
          strikeCounts: { center: 4, fat: 1, toe: 1, heel: 1 },
          points: list.map((r) => ({ id: r.id, carryYds: r.carry, offlineYds: r.offline, score: r.score, sg: r.sg, shotShape: r.shape })),
        },
        feelComparison: [
          { feelId: 'cruise-98', label: '98 mph Cruise Rhythm', n: 3, avgScore: 93, avgSg: 0.25, avgSmash: 1.43, avgCarry: 206, width80Yds: 14, faultPct: 0 },
          { feelId: null, label: 'Baseline (No Feel Tagged)', n: 4, avgScore: 60, avgSg: -0.23, avgSmash: 1.32, avgCarry: 162, width80Yds: 32, faultPct: 75 },
        ],
        trends: [
          { date: '2026-11-15', n: 18, avgScore: 66, avgSmash: 1.31, avgCarry: 158, avgSg: -0.14, faultPct: 48 },
          { date: '2026-11-17', n: 22, avgScore: 71, avgSmash: 1.33, avgCarry: 161, avgSg: -0.05, faultPct: 36 },
          { date: '2026-11-19', n: 24, avgScore: 76, avgSmash: 1.35, avgCarry: 164, avgSg: 0.06, faultPct: 28 },
          { date: '2026-11-21', n: 16, avgScore: 81, avgSmash: 1.37, avgCarry: 166, avgSg: 0.14, faultPct: 19 },
        ],
        fatigue: [
          { id: '1-10', label: 'Warmup (1–10)', n: 10, avgScore: 74, avgSmash: 1.34 },
          { id: '11-25', label: 'Dialed In (11–25)', n: 15, avgScore: 84, avgSmash: 1.37 },
          { id: '26-45', label: 'Peak Window (26–45)', n: 18, avgScore: 82, avgSmash: 1.36 },
          { id: '46-70', label: 'Late Session (46–70)', n: 12, avgScore: 68, avgSmash: 1.30 },
        ],
        sgByCategory: [
          { id: 'OTT', label: 'Off the Tee (Woods)', n: 2, avgSg: -0.11 },
          { id: 'APP', label: 'Approach (Hyb & Irons)', n: 4, avgSg: -0.05 },
          { id: 'WEDGE', label: 'Scoring Wedges', n: 1, avgSg: 0.24 },
        ],
        highlights: list.filter((x) => x.sg >= 0.2).map((d) => ({ id: d.id, ts: d.ts, club: d.club, carryYds: d.carry, score: d.score, sgShot: d.sg, deliveryName: d.deliveryName, shotShape: d.shape })),
        heatmap: Array.from({ length: 91 }, (_, i) => ({ date: `Day ${i + 1}`, count: (i * 7) % 5 === 0 ? 28 : (i % 3 === 0 ? 12 : 0), avgScore: 78 })),
      };
    }

    function snapshot() {
      const cur = shotsList.find((s) => s.id === selectedId) || shotsList[0] || null;
      return {
        bridgeConnected: false,
        bridgeSourceOk: false,
        bridgeSource: null,
        rigHealth: null,
        hotkeys: [],
        gsproClub: '7I',
        obsPort: 8766,
        simwatchPort: 8765,
        settings,
        calibration: cal,
        calibrationStats: { recentExactPct: 91, recentWithinOnePct: 97, highConfExactPct: 95, totalConfirmed: 39, calibratedClubs: ['DR', '7I', 'PW'] },
        currentShot: cur,
        shots: shotsList,
        demoArchetypes: demoShots.map((d) => ({ id: d.id, label: `${d.club} — ${d.shape}`, actualClub: d.club })),
        dbSummary: computeReview().summary,
        activeSession: activeSessionId ? enrichStandaloneSession(sessionsList.find((s) => s.id === activeSessionId)) : null,
        deletedCount: deletedIds.size,
        bridgePipeline: { rig_running: false, kinovea_backend: '2025', replay_state: 'idle' },
        drillsHub: {
          loaded: true,
          drills,
          feels,
          faultToDrillIds,
          courseCategories: [
            { id: 'bay-area', label: 'Bay Area' },
            { id: 'pga-tour', label: 'PGA Tour' },
          ],
          courses: [
            {
              id: 'tpc_harding_park_gsp',
              name: 'TPC Harding Park',
              location: 'San Francisco, CA',
              designer: 'DPR-OPCD',
              par: 72,
              holes: 18,
              altitudeFt: 65,
              tees: { black: 7169, white: 6397, green: 5600, red: 5250, junior: 0, par3: 0 },
              holeRange: '140-495y',
              favorite: true,
              rating: 5,
              difficulty: 'challenging',
              categories: ['bay-area', 'pga-tour'],
              drillFocus: 'driver',
              bestFor: ['Fairway Start-Line Window', '95–125y Wedge Approaches', 'Cool Marine Air Carry'],
              drillNote: 'Cypress-lined parkland benchmark track testing driver start line off the tee and 95–125y wedge trajectory.',
              recommendedDrills: ['driver-startline-fairway-challenge', 'wedge-clock-matrix-calibration'],
            },
          ],
          customPracticeRounds: [],
        },
        faultAlert: null,
        sessionStats: { count: shotsList.length, clubReads: shotsList.length, avgScore: 73, avgCarry: 179, avgSg: 0.01 },
      };
    }

    return {
      getState: async () => snapshot(),
      getHotkeys: async () => [],
      selectShot: async (id) => { selectedId = id; render(snapshot()); return true; },
      fireDemo: async (archetypeId) => {
        const base = (archetypeId && demoShots.find((d) => d.id === archetypeId))
          || demoShots[(demoSeq) % demoShots.length];
        demoSeq += 1;
        const ses = ensureStandaloneSession();
        const shot = toAnalyzed({
          ...base,
          id: `${base.id}#${demoSeq}`,
          ts: new Date().toISOString(),
        });
        shot.sessionId = ses.id;
        shotsList.unshift(shot);
        if (shotsList.length > 60) shotsList = shotsList.slice(0, 60);
        allShotsList.unshift(shot);
        if (allShotsList.length > 400) allShotsList = allShotsList.slice(0, 400);
        selectedId = shot.id;
        render({ ...snapshot(), eventType: 'shot' });
      },
      confirmClub: async (shotId, actualClub) => {
        const updateItem = (cur) => {
          const baseId = String(cur.id || '').split('#')[0];
          const raw = demoShots.find((d) => d.id === baseId);
          if (raw) {
            const next = toAnalyzed({ ...raw, id: cur.id, ts: cur.ts, club: actualClub });
            next.confirmedClub = actualClub;
            next.sessionId = cur.sessionId || null;
            return next;
          }
          return { ...cur, activeClub: actualClub, confirmedClub: actualClub };
        };
        const idx = shotsList.findIndex((s) => s.id === shotId);
        const allIdx = allShotsList.findIndex((s) => s.id === shotId);
        if (idx >= 0) shotsList[idx] = updateItem(shotsList[idx]);
        if (allIdx >= 0) allShotsList[allIdx] = updateItem(allShotsList[allIdx]);
        if (idx >= 0 || allIdx >= 0) {
          render(snapshot());
          return { ok: true, club: actualClub, shotId };
        }
        return { ok: false, reason: 'shot_not_found' };
      },
      clearSession: async () => { shotsList = []; selectedId = null; return snapshot(); },
      updateSettings: async (patch = {}) => {
        const p = patch || {};
        if (typeof p.driverSpeedMph === 'number') cal.driverSpeedMph = p.driverSpeedMph;
        if (p.autoSwitch) cal.autoSwitch = { ...cal.autoSwitch, ...p.autoSwitch };
        if (p.customLofts) cal.customLofts = { ...cal.customLofts, ...p.customLofts };
        const sPatch = { ...p };
        delete sPatch.driverSpeedMph; delete sPatch.autoSwitch; delete sPatch.customLofts;
        settings = { ...settings, ...sPatch };
        const rebuildShot = (s) => {
          const baseId = String(s.id || '').split('#')[0];
          const raw = demoShots.find((d) => d.id === baseId);
          if (!raw) return s;
          const next = toAnalyzed({ ...raw, id: s.id, ts: s.ts, club: s.confirmedClub || raw.club });
          if (s.confirmedClub) next.confirmedClub = s.confirmedClub;
          if (s.sessionId) next.sessionId = s.sessionId;
          return next;
        };
        shotsList = shotsList.map(rebuildShot);
        allShotsList = allShotsList.map(rebuildShot);
        render(snapshot());
        return snapshot();
      },
      setPracticeContext: async (patch) => {
        settings = { ...settings, ...patch };
        const rebuildShot = (s) => {
          const baseId = String(s.id || '').split('#')[0];
          const raw = demoShots.find((d) => d.id === baseId);
          if (!raw) return s;
          const next = toAnalyzed({ ...raw, id: s.id, ts: s.ts, club: s.confirmedClub || raw.club });
          if (s.confirmedClub) next.confirmedClub = s.confirmedClub;
          if (s.sessionId) next.sessionId = s.sessionId;
          return next;
        };
        shotsList = shotsList.map(rebuildShot);
        allShotsList = allShotsList.map(rebuildShot);
        render(snapshot());
        return snapshot();
      },
      updateStudioState: async (patch = {}) => {
        const nextStudio = { ...settings.studio, ...patch };
        if (patch && patch.gameLab && typeof patch.gameLab === 'object' && !Array.isArray(patch.gameLab)) {
          const curGl = (settings.studio && settings.studio.gameLab) || {};
          const mergedGl = { ...curGl, ...patch.gameLab };
          if (typeof mergedGl.gimmeFt === 'number') {
            mergedGl.gimmeFt = Math.max(0, Math.min(20, Math.round(mergedGl.gimmeFt)));
          }
          nextStudio.gameLab = mergedGl;
        }
        if (patch && patch.practiceLayout && typeof patch.practiceLayout === 'object' && !Array.isArray(patch.practiceLayout)) {
          nextStudio.practiceLayout = sanitizePracticeLayout(patch.practiceLayout, settings.studio?.practiceLayout);
          saveLocalPracticeLayout(nextStudio.practiceLayout);
        }
        settings.studio = nextStudio;
        render(snapshot());
        return snapshot();
      },
      getPlanData: async () => { const rev = computeReview(); return { summary: rev.summary, heatmap: rev.heatmap, topLeaks: rev.patterns.faultLeaks.filter((l) => l.isFault !== false), studio: settings.studio }; },
      getReviewData: async () => computeReview(),
      getBagGapping: async ({ category = 'all', mode = 'real', quality = 'all', trimOutliers = false } = {}) => {
        const prevCompute = mode === 'almost' ? [] : activeRaw({ quality });
        const byClub = new Map();
        for (const r of prevCompute) {
          if (!byClub.has(r.club)) byClub.set(r.club, []);
          byClub.get(r.club).push(r);
        }
        const rawAll = CLUB_ORDER.map((c) => {
          let list = byClub.get(c) || [];
          let outliersTrimmed = 0;
          if (trimOutliers && list.length >= 2) {
            const clean = list.filter((x) => !x.deliveryId || x.deliveryId === 'pure_compression' || x.deliveryId === 'tour_sweep');
            if (clean.length > 0 && clean.length < list.length) { outliersTrimmed = list.length - clean.length; list = clean; }
          }
          if (!list.length) return { club: c, label: CLUB_LABELS[c], n: 0, outliersTrimmed: 0, avgCarry: null, avgTotal: null, avgBallSpeed: null, avgSmash: null, avgSpin: null, avgDescent: null, stoppingPower: '—', width80Yds: null, avgSg: null, avgScore: null, gapToNextYds: null, gapAlert: null };
          const mean = (fn) => Math.round((list.reduce((a, x) => a + fn(x), 0) / list.length) * 100) / 100;
          const desc = mean((x) => x.descent);
          return {
            club: c, label: CLUB_LABELS[c], n: list.length, outliersTrimmed,
            avgCarry: Math.round(mean((x) => x.carry) * 10) / 10,
            avgTotal: Math.round(mean((x) => x.total) * 10) / 10,
            avgBallSpeed: Math.round(mean((x) => x.ballSpeed) * 10) / 10,
            avgSmash: mean((x) => x.smash),
            avgSpin: Math.round(mean((x) => x.backSpin)),
            avgDescent: desc,
            stoppingPower: desc >= 47 ? 'Drop & Stop' : desc >= 41 ? 'Holds Green' : 'Runs Out',
            width80Yds: 18,
            avgSg: mean((x) => x.sg),
            avgScore: Math.round(mean((x) => x.score)),
            gapToNextYds: null,
            gapAlert: null,
          };
        });
        const pop = rawAll.filter((c) => c.n >= 2);
        for (let i = 0; i < pop.length - 1; i += 1) pop[i].gapToNextYds = Math.round(pop[i].avgCarry - pop[i + 1].avgCarry);
        const groups = { woods: new Set(['DR', '3W', '5W']), hybrids: new Set(['4H']), irons: new Set(['4I', '5I', '6I', '7I', '8I', '9I']), wedges: new Set(['PW', 'GW', 'SW', 'LW']) };
        const clubs = (category !== 'all' && groups[category]) ? rawAll.filter((c) => groups[category].has(c.club)) : rawAll;
        return { clubs, summary: computeReview().summary, deletedCount: deletedIds.size };
      },
      getBagShots: async ({ club = 'ALL', mode = 'real', quality = 'all' } = {}) => ({
        shots: mode === 'almost' ? [] : activeRaw({ club, quality }).map((r) => ({ id: r.id, ts: r.ts, club: r.club, carry_yds: r.carry, offline_yds: r.offline, smash: r.smash, back_spin: r.backSpin, shot_shape: r.shape, delivery_name: r.deliveryName, sg_shot: r.sg })),
        deletedCount: deletedIds.size,
        globalDeletedCount: deletedIds.size,
      }),
      deleteShot: async (id) => {
        const idx = shotsList.findIndex((s) => s.id === id);
        let removed = null;
        if (idx >= 0) {
          removed = shotsList[idx];
          shotsList.splice(idx, 1);
          undoStack.unshift({ shot: removed, idx });
          if (selectedId === id) selectedId = shotsList[0]?.id || null;
        } else {
          removed = allShotsList.find((s) => s.id === id) || null;
        }
        deletedIds.add(id);
        render(snapshot());
        return {
          ok: true,
          shotId: id,
          shot: removed ? { id: removed.id, club: removed.activeClub, carryYds: removed.flight?.carryYds ?? null } : null,
          deletedCount: deletedIds.size,
        };
      },
      undoLastShot: async () => {
        const target = shotsList.find((s) => !s.isPreviewSeed) || null;
        if (!target) return { ok: false, reason: 'no_shots', deletedCount: deletedIds.size };
        shotsList = shotsList.filter((s) => s.id !== target.id);
        undoStack.unshift({ shot: target });
        deletedIds.add(target.id);
        if (selectedId === target.id) selectedId = shotsList[0]?.id || null;
        render(snapshot());
        return {
          ok: true,
          shot: { id: target.id, club: target.activeClub, carryYds: target.flight?.carryYds ?? null },
          deletedCount: deletedIds.size,
        };
      },
      restoreShot: async (id) => {
        deletedIds.delete(id);
        const uIdx = undoStack.findIndex((u) => u && u.shot && u.shot.id === id);
        let restored = null;
        if (uIdx >= 0) {
          const [u] = undoStack.splice(uIdx, 1);
          restored = u?.shot || null;
        } else {
          restored = allShotsList.find((s) => s.id === id) || null;
        }
        if (restored && (!activeSessionId || !restored.sessionId || restored.sessionId === activeSessionId)) {
          if (!shotsList.some((s) => s.id === id)) {
            shotsList.unshift(restored);
            shotsList.sort((a, b) => String(b.ts).localeCompare(String(a.ts)));
          }
          selectedId = restored.id;
        }
        render(snapshot());
        return { ok: true, shotId: id, deletedCount: deletedIds.size };
      },
      getRecentShots: async ({ scope = 'session', sessionId = null, club = 'ALL', page = 1, pageSize = 10 } = {}) => {
        const inTapeSet = new Set(shotsList.map((s) => s.id));
        let basePool;
        if (scope === 'all' || sessionId) {
          basePool = allShotsList.filter((s) => !deletedIds.has(s.id) && !s.isPreviewSeed && (!sessionId || s.sessionId === sessionId));
        } else {
          const map = new Map();
          for (const s of allShotsList) {
            if (deletedIds.has(s.id) || s.isPreviewSeed) continue;
            if (activeSessionId && s.sessionId === activeSessionId) map.set(s.id, s);
          }
          for (const s of shotsList) {
            if (deletedIds.has(s.id) || s.isPreviewSeed) continue;
            if (!activeSessionId || !s.sessionId || s.sessionId === activeSessionId) map.set(s.id, s);
          }
          basePool = [...map.values()].sort((a, b) => String(b.ts).localeCompare(String(a.ts)));
        }
        const pool = basePool.filter((s) => club === 'ALL' || s.activeClub === club);
        const total = pool.length;
        const totalPages = Math.max(1, Math.ceil(total / pageSize));
        const safePage = Math.max(1, Math.min(page, totalPages));
        const slice = pool.slice((safePage - 1) * pageSize, safePage * pageSize).map((s) => ({
          id: s.id,
          ts: s.ts,
          club: s.activeClub,
          carryYds: s.metrics?.effectiveCarry ?? s.flight?.carryYds ?? null,
          offlineYds: s.flight?.offlineYds ?? null,
          smash: s.metrics?.smash ?? null,
          shotShape: s.shotShape?.name ?? null,
          score: s.scorecard?.score ?? null,
          inTape: inTapeSet.has(s.id),
          sessionId: s.sessionId || null,
        }));
        return { shots: slice, total, page: safePage, pageSize, totalPages, deletedCount: deletedIds.size };
      },
      startSession: async (opts = {}) => {
        if (activeSessionId) {
          const prev = sessionsList.find((s) => s.id === activeSessionId);
          if (prev) {
            const prevCount = allShotsList.filter((s) => !deletedIds.has(s.id) && s.sessionId === prev.id).length;
            prev.status = prevCount > 0 ? 'saved' : 'closed';
            if (opts?.previousName) prev.name = String(opts.previousName).slice(0, 80);
            if (opts?.previousNotes !== undefined) prev.notes = opts.previousNotes || null;
            prev.endedAt = new Date().toISOString();
          }
        }
        activeSessionId = null;
        shotsList = [];
        const nextSes = ensureStandaloneSession();
        if (opts?.name) nextSes.name = String(opts.name).slice(0, 80);
        if (opts?.notes) nextSes.notes = String(opts.notes).slice(0, 400);
        selectedId = null;
        undoStack = [];
        render(snapshot());
        return { ok: true, session: enrichStandaloneSession(nextSes) };
      },
      closeSession: async (opts = {}) => {
        if (activeSessionId) {
          const cur = sessionsList.find((s) => s.id === activeSessionId);
          if (cur) {
            cur.status = opts?.status === 'closed' ? 'closed' : 'saved';
            if (opts?.name) cur.name = String(opts.name).slice(0, 80);
            if (opts?.notes !== undefined) cur.notes = opts.notes || null;
            cur.endedAt = new Date().toISOString();
          }
          activeSessionId = null;
        }
        shotsList = [];
        selectedId = null;
        undoStack = [];
        render(snapshot());
        return { ok: true };
      },
      updateSession: async (opts = {}) => {
        const cur = sessionsList.find((s) => s.id === (opts?.sessionId || activeSessionId));
        if (!cur) return { ok: false };
        if (opts?.name) cur.name = String(opts.name).slice(0, 80);
        if (opts?.notes !== undefined) cur.notes = opts.notes || null;
        render(snapshot());
        return { ok: true, session: enrichStandaloneSession(cur) };
      },
      listSessions: async () => ({
        ok: true,
        activeSessionId,
        sessions: sessionsList.map(enrichStandaloneSession),
      }),
      restoreDeletedShots: async ({ club = null } = {}) => {
        let n = 0;
        for (const id of [...deletedIds]) {
          const s = allShotsList.find((x) => x.id === id);
          if (club && s && s.activeClub !== club) continue;
          deletedIds.delete(id);
          n += 1;
          if (s && (!activeSessionId || !s.sessionId || s.sessionId === activeSessionId) && !shotsList.some((x) => x.id === id)) {
            shotsList.unshift(s);
          }
        }
        shotsList.sort((a, b) => String(b.ts).localeCompare(String(a.ts)));
        selectedId = shotsList[0]?.id || selectedId;
        render(snapshot());
        return { ok: true, restored: n, deletedCount: deletedIds.size };
      },
      getVideoCompare: async () => ({ current: null, best: null, recentWithClips: [] }),
      updateShotTags: async (shotId, tags) => ({ ok: true, shotId, tags }),
      savePngDataUrl: async ({ dataUrl, defaultName } = {}) => {
        if (typeof document === 'undefined' || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/png;base64,')) {
          return { ok: false, canceled: true };
        }
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = defaultName || 'ShotLab_Wedge_Card.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
        return { ok: true, filePath: a.download, canceled: false };
      },
      syncHistory: async () => ({ ok: true, shotsImported: 0, filesScanned: 0 }),
      exportDebrief: async () => ({ ok: false, canceled: true }),
      setChallengeState: async () => true,
      getBridgeStatus: async () => ({ ok: false, online: false, port: 8765, sourceOk: false, source: null, gsproClub: null, rigHealth: null, pipeline: null, hotkeys: [], error: 'Standalone browser preview' }),
      sendBridgeTestShot: async () => ({ ok: false, error: 'Standalone browser preview — launch ShotLab Electron app + python simwatch.py bridge.' }),
      setShotRoutingMode: async (mode) => ({ ok: true, shotRoutingMode: mode || 'practice', kidsMode: mode === 'kids' }),
      getGameLabRounds: async () => ({ rounds: [] }),
      saveGameLabRound: async (r) => ({ ok: true, rounds: [r] }),
      onGameLabShot: () => () => {},
      copyText: async (text) => {
        if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          try {
            await navigator.clipboard.writeText(String(text ?? ''));
            return true;
          } catch {
            return false;
          }
        }
        return false;
      },
      openExternal: async () => false,
      getUpdateStatus: async () => ({
        ok: true,
        gitAvailable: true,
        checkedAt: new Date().toISOString(),
        error: null,
        targets: [
          { id: 'shotlab', label: 'ShotLab', dir: 'shotlab', installed: true, sharedWithShotlab: false, status: 'up_to_date', branch: 'main', upstreamRef: 'origin/main', shortSha: 'preview', ahead: 0, behind: 0, dirtyFiles: [], commits: [], canAutoUpdate: false },
          { id: 'simwatch', label: 'SimWatch', dir: null, installed: false, sharedWithShotlab: false, status: 'not_found', ahead: 0, behind: 0, dirtyFiles: [], commits: [], canAutoUpdate: false, reason: 'Standalone browser preview' },
        ],
        totalBehind: 0,
        anyUpdateAvailable: false,
      }),
      checkUpdates: async () => standaloneDb.getUpdateStatus(),
      applyUpdate: async () => ({
        ok: false,
        updatedTargets: [],
        needsRestart: false,
        simwatchUpdated: false,
        results: [],
        error: 'One-click Git updates run in the ShotLab Electron desktop app.',
      }),
      relaunchApp: async () => false,
    };
  })();

  const api = HAS_IPC ? window.shotlabAPI : standaloneDb;

  // ==================== HELPERS & POPOVERS ====================
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  let lastReplayStatus = null;
  function renderReplayPill(rs) {
    lastReplayStatus = rs || null;
    const pill = $('pill-replay');
    const btn = $('btn-replay-last');
    if (!pill) return;
    const on = Boolean(rs && rs.enabled && rs.mode === 'auto');
    pill.textContent = !rs || !rs.enabled ? 'Replay: —' : (on ? 'Replay: Auto' : 'Replay: Off');
    pill.className = `pill pill-btn ${on ? 'pill-live' : (rs && rs.enabled ? 'pill-cyan' : 'pill-muted')}`;
    pill.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (btn) btn.disabled = !(rs && rs.enabled);
  }

  function showToast(msg, opts = null) {
    const el = $('toast');
    if (!el) return;
    el.textContent = '';
    el.classList.remove('undo-toast');
    const txt = document.createElement('span');
    txt.textContent = String(msg ?? '');
    el.appendChild(txt);
    if (opts && opts.actionLabel && typeof opts.onAction === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-xs btn-cyan toast-action';
      btn.textContent = opts.actionLabel;
      btn.onclick = async (ev) => {
        ev.stopPropagation();
        clearTimeout(toastTimer);
        el.classList.remove('show');
        if (typeof el.hidePopover === 'function') {
          try { if (el.matches(':popover-open')) el.hidePopover(); } catch {}
        }
        await opts.onAction();
      };
      el.appendChild(btn);
    }
    el.classList.add('show');
    if (typeof el.showPopover === 'function') {
      try {
        if (el.matches(':popover-open')) el.hidePopover();
        el.showPopover();
      } catch {}
    }
    clearTimeout(toastTimer);
    const ms = opts && Number(opts.durationMs) > 0 ? Number(opts.durationMs) : (opts?.actionLabel ? 6000 : 3000);
    toastTimer = setTimeout(() => {
      el.classList.remove('show');
      if (typeof el.hidePopover === 'function') {
        try { if (el.matches(':popover-open')) el.hidePopover(); } catch {}
      }
    }, ms);
  }

  function fmtSg(val, { prefix = 'SG ' } = {}) {
    if (typeof val !== 'number' || !Number.isFinite(val)) return '—';
    return `${prefix}${val > 0 ? '+' : val < 0 ? '−' : ''}${Math.abs(val).toFixed(2)}`;
  }

  function sgCol(val) {
    if (typeof val !== 'number' || !Number.isFinite(val)) return 'var(--text-dim)';
    return val >= 0.04 ? 'var(--green)' : val <= -0.1 ? 'var(--red-hi)' : 'var(--text)';
  }

  function feelLabelById(feelId, snap = state) {
    if (!feelId) return 'Baseline';
    const list = snap?.drillsHub?.feels || [];
    const hit = list.find((f) => f && f.id === feelId);
    return hit ? (hit.name || hit.label || hit.id) : feelId;
  }

  let keysReqSeq = 0;

  function openDialog(id) {
    const dlg = $(id);
    if (!dlg) return;
    if (id === 'dlg-obs' && state) renderObsModal(state);
    if (id === 'dlg-settings' && state) renderSettingsModal(state);
    if (id === 'dlg-cal' && state) renderCalModal(state);
    if (id === 'dlg-wedge') renderWedgePrintModal();
    if (id === 'dlg-keys') {
      renderKeysModal();
      if (HAS_IPC && typeof api.getHotkeys === 'function') {
        const seq = ++keysReqSeq;
        Promise.resolve(api.getHotkeys()).then((liveKeys) => {
          if (seq === keysReqSeq && dlg.open && Array.isArray(liveKeys)) {
            lastHotkeys = liveKeys;
            renderKeysModal();
          }
        }).catch(() => {});
      }
    }
    if (id === 'dlg-tempo') syncTempoModal();
    if (id === 'dlg-checkin') syncCheckinModal();
    if (id === 'dlg-session') renderSessionModal({ forceInputs: true });
    if (id === 'dlg-rig-actions') renderRigActionsDialog();
    if (id === 'dlg-updates') {
      renderUpdatesDialog();
      const stale = !updateUiState.status?.fetched
        || !updateUiState.status?.checkedAt
        || (Date.now() - Date.parse(updateUiState.status.checkedAt)) > 60000;
      if (stale && !updateUiState.checking && !updateUiState.applying) {
        runUpdateCheck({ silent: true });
      }
    }
    if (typeof dlg.showModal === 'function') {
      if (!dlg.open) dlg.showModal();
    } else {
      dlg.setAttribute('open', '');
    }
  }

  function closeDialog(id) {
    const dlg = $(id);
    if (!dlg) return;
    if (typeof dlg.close === 'function') {
      if (dlg.open) dlg.close();
    } else {
      dlg.removeAttribute('open');
    }
  }

  // Click-to-explain metric popovers (? buttons)
  function hideMetricPopover() {
    const pop = $('metric-popover');
    activePopoverKey = null;
    if (pop) {
      pop.classList.remove('open');
      pop.setAttribute('aria-hidden', 'true');
    }
  }

  function showMetricPopover(key, triggerEl) {
    const pop = $('metric-popover');
    if (activePopoverKey === key && pop?.classList.contains('open')) {
      hideMetricPopover();
      return;
    }
    const map = (window.ShotLabCharts && window.ShotLabCharts.METRIC_HELP) || {};
    const m = map[key];
    if (!m || !pop) return;
    activePopoverKey = key;
    pop.innerHTML = `
      <div class="flex-row" style="justify-content:space-between;margin-bottom:6px;">
        <strong style="color:#fff;font-size:13px;">${esc(m.title)}</strong>
        <span class="badge badge-cyan">${esc(m.badge)}</span>
      </div>
      <p style="margin:0 0 8px;font-size:11.5px;">${esc(m.def)}</p>
      <div class="sub-well" style="font-size:11px;">
        <div><strong style="color:var(--green);">Goal Window:</strong> ${esc(m.goal)}</div>
        <div style="margin-top:3px;"><strong style="color:var(--yellow);">Why It Matters:</strong> ${esc(m.impact)}</div>
        <div style="margin-top:3px;"><strong style="color:var(--cyan);">Fix Cue:</strong> ${esc(m.cue)}</div>
      </div>
    `;
    pop.classList.add('open');
    pop.setAttribute('aria-hidden', 'false');
    const r = triggerEl.getBoundingClientRect();
    const pw = pop.offsetWidth || 330;
    const ph = pop.offsetHeight || 180;
    const left = Math.max(12, Math.min(window.innerWidth - pw - 12, r.left + r.width / 2 - pw / 2));
    const top = r.bottom + ph + 12 < window.innerHeight ? r.bottom + 8 : Math.max(12, r.top - ph - 8);
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
  }

  const hoverPop = $('hover-popover');
  function hideHoverPopover() { if (hoverPop) hoverPop.classList.add('hidden'); }
  function bindHover(el, getHtml) {
    if (!el || !hoverPop) return;
    const showAt = (x, y) => {
      const html = getHtml();
      if (!html) return;
      hoverPop.innerHTML = html;
      hoverPop.classList.remove('hidden');
      hoverPop.style.left = `${Math.max(12, Math.min(window.innerWidth - 340, x))}px`;
      hoverPop.style.top = `${Math.max(12, Math.min(window.innerHeight - 200, y))}px`;
    };
    el.onmouseenter = (ev) => showAt(ev.clientX + 14, ev.clientY + 12);
    el.onmousemove = (ev) => {
      if (!hoverPop.classList.contains('hidden')) {
        hoverPop.style.left = `${Math.max(12, Math.min(window.innerWidth - 340, ev.clientX + 14))}px`;
        hoverPop.style.top = `${Math.max(12, Math.min(window.innerHeight - 200, ev.clientY + 12))}px`;
      }
    };
    el.onmouseleave = hideHoverPopover;
    el.onclick = (ev) => {
      ev.stopPropagation();
      if (!hoverPop.classList.contains('hidden')) { hideHoverPopover(); return; }
      const r = el.getBoundingClientRect();
      showAt(r.left - 240, r.bottom + 8);
    };
  }

  document.addEventListener('click', (ev) => {
    const qBtn = ev.target.closest ? ev.target.closest('[data-metric-help]') : null;
    if (qBtn) {
      ev.stopPropagation();
      showMetricPopover(qBtn.dataset.metricHelp, qBtn);
      return;
    }
    if ($('metric-popover')?.classList.contains('open') && !(ev.target.closest && ev.target.closest('#metric-popover'))) {
      hideMetricPopover();
    }
    if (shotLogState.open && !(ev.target.closest && (ev.target.closest('#shot-log-popover') || ev.target.closest('#btn-shot-log') || ev.target.closest('#toast')))) {
      closeShotLogPopover();
    }
    if (hoverPop && !hoverPop.classList.contains('hidden') && !(ev.target.closest && ev.target.closest('.q-btn'))) {
      hideHoverPopover();
    }
  });

  // Floating tooltip on SVG data dots
  document.addEventListener('mousemove', (ev) => {
    const tipEl = $('chart-tooltip');
    if (!tipEl) return;
    const dot = ev.target && ev.target.closest ? ev.target.closest('[data-tip]') : null;
    if (dot && dot.dataset.tip) {
      tipEl.textContent = dot.dataset.tip;
      tipEl.classList.add('show');
      tipEl.style.left = `${Math.min(window.innerWidth - 280, ev.clientX + 14)}px`;
      tipEl.style.top = `${Math.max(10, ev.clientY - 34)}px`;
    } else {
      tipEl.classList.remove('show');
    }
  });

  // ==================== NAVIGATION & CHROME ====================
  function stopAllBreathPacers() {
    window.ShotLabAudio?.stopBreathPacer?.();
    flowSession.breathTick = null;
    const halo = $('plan-breath-halo');
    const pStatus = $('plan-breath-status');
    const pBtn = $('plan-btn-breath');
    if (halo) {
      halo.className = 'breath-halo';
      const todayStr = localDateISO();
      const warmDoneToday = state?.settings?.studio?.mindCheckin?.warmupDoneDate === todayStr;
      halo.textContent = warmDoneToday ? '✓' : 'Calm';
    }
    if (pStatus) pStatus.textContent = 'Soft panoramic gaze -> matched breath reset';
    if (pBtn) pBtn.textContent = '▶ Start Breath Pacer';
    const fBtn = $('flow-btn-sigh');
    if (fBtn) {
      fBtn.textContent = '🌬 30s Sigh Reset';
      fBtn.classList.remove('btn-amber');
    }
    const dStatus = $('dlg-breath-status');
    const dBtn = $('btn-dlg-breath-toggle');
    if (dStatus) dStatus.textContent = 'Ready — soften to panoramic peripheral gaze before starting.';
    if (dBtn) dBtn.textContent = '▶ Start Breath Pacer';
  }

  function switchMode(mode) {
    activeMode = mode;
    closeShotLogPopover();
    hideMetricPopover();
    hideHoverPopover();
    stopAllBreathPacers();
    syncShortTarget();
    if (mode !== 'gamelab') gameLabCtrl?.onLeaveMode();
    if (mode !== 'practice') {
      $('tension-vignette')?.classList.remove('active');
    } else if (state) {
      renderChallengePanel(state);
    }
    document.querySelectorAll('#lifecycle-nav .mode-btn').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
    document.querySelectorAll('.mode-panel').forEach((p) => p.classList.toggle('active', p.id === `mode-${mode}`));
    if (mode === 'plan') loadPlanTab();
    else if (mode === 'review') loadReviewTab();
    else if (mode === 'bag') loadBagTab();
    else if (mode === 'gamelab') gameLabCtrl?.render(state);
    syncUndoButton();
  }

  function populateClubFilterSelect(sel, includeAll = true) {
    if (!sel || sel.options.length > 0) return;
    if (includeAll) {
      const allOpt = document.createElement('option');
      allOpt.value = 'ALL';
      allOpt.textContent = 'All Clubs';
      sel.appendChild(allOpt);
    }
    for (const c of CLUB_ORDER) {
      const opt = document.createElement('option');
      opt.value = c;
      opt.textContent = `${c} — ${CLUB_LABELS[c] || c}`;
      sel.appendChild(opt);
    }
  }

  function renderTopbar(snap) {
    const port = snap.simwatchPort || 8765;
    const pillBridge = $('pill-bridge');
    if (snap.bridgeConnected) {
      pillBridge.className = 'pill pill-live';
      pillBridge.innerHTML = `<span class="dot"></span> Bridge :${esc(port)}`;
    } else if (snap.simwatchPill && snap.simwatchPill.kind === 'simwatch-down') {
      pillBridge.className = 'pill pill-warn pill-btn';
      pillBridge.innerHTML = `<span class="dot"></span> ${esc(snap.simwatchPill.label)}`;
      pillBridge.title = snap.simwatchPill.title || '';
      pillBridge.setAttribute('role', 'button');
      pillBridge.tabIndex = 0;
    } else {
      pillBridge.className = 'pill pill-warn';
      pillBridge.innerHTML = `<span class="dot"></span> Bridge Offline`;
    }
    if (!(snap.simwatchPill && snap.simwatchPill.kind === 'simwatch-down') || snap.bridgeConnected) {
      pillBridge.removeAttribute('role');
      pillBridge.removeAttribute('tabindex');
      pillBridge.title = '';
    }
    if (snap.bridgeConnected) closeDialog('dlg-simwatch'); // it started: drop the panel
    if (snap.historyWarning && snap.historyWarning !== shownHistoryWarning) {
      shownHistoryWarning = snap.historyWarning;
      showToast(shownHistoryWarning, { durationMs: 10000 });
    }
    if (snap.bridgeDropNoticeSeq > lastDropNoticeSeq) {
      if (lastDropNoticeSeq !== null) showToast('SimWatch stopped \u2014 shots won\'t be captured.', { durationMs: 8000 });
      lastDropNoticeSeq = snap.bridgeDropNoticeSeq;
    } else if (lastDropNoticeSeq === null) {
      lastDropNoticeSeq = snap.bridgeDropNoticeSeq || 0;
    }
    const pillSource = $('pill-source');
    const sourceOk = Boolean(snap.bridgeConnected && snap.bridgeSourceOk);
    const sourceLabel = (snap.bridgeSource && snap.bridgeSource.label) || 'Shot source';
    pillSource.className = `pill ${sourceOk ? 'pill-live' : 'pill-muted'}`;
    pillSource.textContent = `${sourceLabel}: ${sourceOk ? 'OK' : 'Idle'}`;
    pillSource.title = (snap.bridgeSource && snap.bridgeSource.detail) || 'Launch monitor feed reported by the companion bridge. Shots pushed to POST /api/ingest/shot work without it.';

    const pillRig = $('pill-rig');
    const rh = snap.rigHealth;
    // `paused` is the host watchdog's own marker (it stops refreshing health while paused, so `state` is stale).
    const rigPaused = rh?.paused === true;
    pillRig.textContent = rigPaused ? 'Rig: paused' : rh?.state ? `Rig: ${rh.state}` : 'Rig: —';
    pillRig.className = `pill ${!rigPaused && rh?.state === 'healthy' ? 'pill-live' : rh?.state || rigPaused ? 'pill-warn' : 'pill-muted'}`;
    pillRig.title = Array.isArray(rh?.failing) && rh.failing.length ? rh.failing.join('\n') : '';
    // Host component summary (when offered) wins for the pill state and tooltip; the health logic above is the fallback.
    const rs = snap.rigSummary;
    if (rs && !rigPaused) {
      if (rs.state === 'warn') pillRig.className = 'pill pill-warn';
      else if (rs.state === 'ok') pillRig.className = 'pill pill-live';
      if (rs.lines.length) pillRig.title = rs.lines.join('\n');
    }
    syncRigActions(snap);

    $('pill-gspro-club').textContent = `GSPro: ${snap.gsproClub || '—'}`;
    renderReplayPill(snap.replayStatus);
    lastHotkeys = Array.isArray(snap.hotkeys) ? snap.hotkeys : [];

    const sel = $('demo-select');
    if (sel.options.length === 0 && Array.isArray(snap.demoArchetypes)) {
      const o0 = document.createElement('option'); o0.value = ''; o0.textContent = 'Random Demo Shot'; sel.appendChild(o0);
      for (const d of snap.demoArchetypes) {
        const opt = document.createElement('option');
        opt.value = d.id;
        opt.textContent = d.label;
        sel.appendChild(opt);
      }
    }

    const settings = snap.settings || {};
    window.ShotLabGolfGame?.setAirTempF?.(settings.airTempF); // course play flies in the same air as practice
    window.ShotLabGolfGame?.setRollGround?.(settings.rollGround); // ...and rolls on the same ground
    const pm = settings.practiceMode || 'real';
    document.querySelectorAll('#glob-mode-seg button').forEach((b) => b.classList.toggle('active', b.dataset.pm === pm));
    document.querySelectorAll('#glob-tier-seg button').forEach((b) => b.classList.toggle('active', b.dataset.tier === (settings.tierId || 'low_hcp')));

    const banner = $('glob-mode-banner');
    if (pm === 'almost') {
      banner.className = 'mode-banner show';
      $('glob-mode-banner-text').textContent = 'Kids-Asleep Firewall Active: Grading Start Line Gate (±1.5°) + Path + AoA only. Distance/spin paused.';
      $('glob-mode-banner-tag').textContent = 'QUIET MODE';
    } else if (pm === 'sore') {
      banner.className = 'mode-banner show is-sore';
      $('glob-mode-banner-text').textContent = 'Gym-Sore Recovery Firewall Active: Strokes Gained paused — focus on 75% tempo rehearsal.';
      $('glob-mode-banner-tag').textContent = 'RECOVERY';
    } else {
      banner.className = 'mode-banner';
    }

    // Active feel dropdown
    const feelSel = $('select-active-feel');
    const feels = snap.drillsHub?.feels || [];
    const sig = feels.map((f) => `${f.id}:${f.name || f.label || ''}`).join('|');
    if (feelSel.dataset.sig !== sig) {
      feelSel.dataset.sig = sig;
      feelSel.innerHTML = '<option value="">No Feel Tagged</option>' + feels.map((f) => `<option value="${esc(f.id)}">${esc(f.name || f.label || f.id)}</option>`).join('');
    }
    feelSel.value = settings.activeFeelId || '';

    const btnVoice = $('btn-audio-caddie');
    const voiceOn = Boolean(settings.audioCaddie);
    btnVoice.classList.toggle('btn-voice-on', voiceOn);
    btnVoice.textContent = voiceOn ? '🔊 Voice ON' : '🔇 Voice';

    const db = snap.dbSummary;
    $('pill-db').textContent = db ? `DB: ${db.totalShots} swings` : 'DB: Sync';

    // Topbar Session, Undo & Recent Shots badge
    const realTapeShots = (snap.shots || []).filter((s) => !s.isPreviewSeed);
    const actSes = snap.activeSession;
    const sesCount = Math.max(actSes?.shotCount || 0, realTapeShots.length);
    const sesBtn = $('btn-session-ctrl');
    const sesLbl = $('btn-session-label');
    if (sesBtn && sesLbl) {
      const isOpen = Boolean(actSes || realTapeShots.length > 0);
      sesBtn.classList.toggle('is-open', isOpen);
      sesBtn.title = actSes
        ? `Active session: ${actSes.name} (${sesCount} shots) — click to manage`
        : 'Manage active session: Start New, Save & Close, or view past sessions';
      if (actSes || realTapeShots.length > 0) {
        sesLbl.textContent = `Session (${sesCount})`;
      } else {
        sesLbl.textContent = 'New Session';
      }
    }
    syncUndoButton();
    const slCount = $('shot-log-count');
    if (slCount) slCount.textContent = String(sesCount);

    const csvInd = $('csv-watch-indicator');
    if (snap.watchedCsvPath) {
      csvInd.classList.remove('hidden');
      csvInd.textContent = `Watching: ${snap.watchedCsvPath.split(/[/\\]/).pop()}`;
      $('btn-csv-stop').classList.remove('hidden');
    } else {
      csvInd.classList.add('hidden');
      $('btn-csv-stop').classList.add('hidden');
    }
  }

  function matchDrillForFault(drill, faultKey) {
    if (!faultKey || faultKey === 'all') return true;
    const fMap = state?.drillsHub?.faultToDrillIds || {};
    const mappedIds = Array.isArray(fMap[faultKey]) ? fMap[faultKey] : [];
    return (
      mappedIds.includes(drill.id) ||
      (Array.isArray(drill.shotlabFaultIds) && drill.shotlabFaultIds.includes(faultKey)) ||
      (Array.isArray(drill.faultTags) && drill.faultTags.includes(faultKey))
    );
  }

  function findDrillsForFault(faultKey, limit = 3) {
    const all = (state?.drillsHub?.drills || []).filter((d) => !d.isKidsZone);
    const byId = new Map(all.map((d) => [d.id, d]));
    const fMap = state?.drillsHub?.faultToDrillIds || {};
    const curatedIds = Array.isArray(fMap[faultKey]) ? fMap[faultKey] : [];
    const out = [];
    const seen = new Set();
    for (const id of curatedIds) {
      const hit = byId.get(id);
      if (hit && !seen.has(hit.id)) {
        seen.add(hit.id);
        out.push(hit);
      }
    }
    for (const d of all) {
      if (!seen.has(d.id) && matchDrillForFault(d, faultKey)) {
        seen.add(d.id);
        out.push(d);
      }
    }
    return (out.length ? out : all).slice(0, limit);
  }

  // ==================== 01 PLAN ====================
  async function loadPlanTab() {
    try {
      const data = await api.getPlanData();
      lastPlanData = data;
      const disp = lastReviewData?.patterns?.ellipse80 || data?.patterns30d?.ellipse80 || null;
      if (disp && challengeStore) {
        if (challengeStore.setDispersionRef) challengeStore.setDispersionRef(disp);
        else challengeStore.setDifficulty(state?.settings?.studio?.challengeDifficulty || 'standard', disp);
      }
      renderPlan(data);
    } catch (err) {
      showToast(`Plan load failed: ${err.message || err}`);
    }
  }

  function renderPlan(data = lastPlanData) {
    const studio = state?.settings?.studio || data?.studio || {};
    const body = studio.bodyCheckin || { hamstrings: 1, ankle: 'ok', energy: 4 };
    const mc = studio.mindCheckin || {
      state: 'locked', noise: 2, cue: 'Smooth clubhead sweep to target', modeLock: 'flow',
      warmupDoneDate: null, checklist: { tension: false, waggle: false, quietEye: false },
    };
    const fc = studio.flowConfig || {};
    $('plan-body-ham').value = String(body.hamstrings ?? 1);
    $('plan-body-ankle').value = body.ankle || 'ok';
    $('plan-body-energy').value = String(body.energy ?? 4);
    if ($('plan-mind-state')) $('plan-mind-state').value = mc.state || 'locked';
    if ($('plan-mind-noise')) $('plan-mind-noise').value = String(mc.noise ?? 2);

    const highFatigue = body.hamstrings >= 3 || body.ankle === 'flare' || body.energy <= 2;
    const wiredMind = mc.state === 'wired' || mc.state === 'scattered' || (mc.noise || 2) >= 4;
    $('plan-body-warn').innerHTML = highFatigue
      ? '<strong style="color:var(--yellow);">Recovery Flag:</strong> High soreness or low energy — recommend switching to <strong>Gym-Sore</strong> or tempo wedge work.'
      : wiredMind
        ? '<strong style="color:var(--cyan);">Mind Primer Priority:</strong> Busy or wired arousal detected — run Block 0 breath reset before ball #1.'
        : '<strong style="color:var(--green);">Green Light:</strong> Body &amp; mind cleared for full-speed Cruise Gear calibration.';

    const cues = Array.isArray(studio.activeCues) ? studio.activeCues : [];
    $('plan-cues-list').innerHTML = cues.length
      ? cues.map((c, idx) => `<div class="cue-item"><span><strong style="color:var(--cyan);">Cue ${idx + 1}:</strong> ${esc(c.text)}</span><button type="button" class="btn btn-xs" data-del-cue="${esc(c.id)}">✕</button></div>`).join('')
      : '<div class="sub-well muted">No active cues pinned yet (max 2 cues).</div>';
    $('plan-cues-list').querySelectorAll('[data-del-cue]').forEach((b) => {
      b.onclick = async () => {
        const next = cues.filter((c) => c.id !== b.dataset.delCue);
        await api.updateStudioState({ activeCues: next });
        renderPlan();
      };
    });

    const leaks = (data?.topLeaks || []).filter((l) => l && l.isFault !== false);
    const summary = data?.summary || state?.dbSummary;
    const rc = studio.roundCheckin;
    const struggleMap = window.ShotLabShortGame?.STRUGGLE_LABELS || {};
    const roundBadge = rc
      ? ` · Last Round: ${rc.score != null ? rc.score : 'No Score'} (${(rc.struggles || []).map((k) => struggleMap[k] || k).join(', ') || 'No misses logged'})`
      : '';
    $('plan-summary-pill').textContent = summary ? `${summary.totalShots} stored swings` : 'Ready';
    $('plan-focus-summary').innerHTML = leaks.length
      ? `<strong>#1 Stroke Leak (30d):</strong> ${esc(leaks[0].deliveryName)} (${leaks[0].count} shots · Total SG ${leaks[0].totalSg ?? '—'})${esc(roundBadge)}`
      : `Hit or sync sessions to rank your biggest SQLite stroke leaks.${esc(roundBadge)}`;

    document.querySelectorAll('#plan-dur-seg button').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.min) === planDurationMin);
    });
    const maxBlocks = planDurationMin <= 15 ? 2 : 3;
    const minsPerBlock = Math.max(4, Math.round(planDurationMin / Math.max(1, Math.min(maxBlocks, leaks.length || 1))));
    const repsPerBlock = Math.max(6, Math.round(minsPerBlock * 1.5));

    const todayStr = localDateISO();
    const warmDoneToday = mc.warmupDoneDate === todayStr;
    const audio = window.ShotLabAudio;
    const proto = audio?.protocolForMindState ? audio.protocolForMindState(mc.state) : { id: 'coherent', label: 'Coherent Calm 5-5' };
    const breathRunning = Boolean(audio?.isBreathPacerRunning?.());
    const tick = flowSession.breathTick;
    const cl = mc.checklist || {};
    const mindBlockHtml = `
      <div class="rx-block" style="border-left-color:${warmDoneToday ? 'var(--green)' : 'var(--cyan)'};background:linear-gradient(135deg, rgba(0,229,255,0.06), rgba(6,9,16,0.85));">
        <div class="flex-row" style="justify-content:space-between;">
          <div>
            <strong>Block 0 (2–4m): Get the Mind Right &amp; Sensory Primer</strong>
            <span class="badge ${warmDoneToday ? 'badge-green' : 'badge-cyan'}" style="margin-left:6px;">${warmDoneToday ? '✓ Primed Today' : esc(proto.label)}</span>
          </div>
          <div class="flex-row">
            <button type="button" class="btn btn-xs" id="plan-btn-mind-drawer">Browse Mind Drills</button>
            <button type="button" class="btn btn-xs btn-emerald" id="plan-btn-launch-mind">✓ Complete Warmup &amp; Launch →</button>
          </div>
        </div>
        <div class="mind-grid mt-8">
          <div class="breath-pacer-box">
            <div id="plan-breath-halo" class="breath-halo ${breathRunning && tick ? (/Exhale|Empty/i.test(tick.phase) ? 'exhale' : 'inhale') : ''}">${breathRunning && tick ? esc(tick.phase.split(' ')[0]) : (warmDoneToday ? '✓' : 'Calm')}</div>
            <div style="flex:1;min-width:0;">
              <div id="plan-breath-status" style="font-size:11.5px;font-weight:700;color:#fff;">
                ${breathRunning && tick ? `${esc(tick.phase)} (${tick.cycle}/${tick.totalCycles}) — ${esc(tick.cue)}` : 'Soft panoramic gaze -> matched breath reset'}
              </div>
              <div class="flex-row mt-8" style="gap:6px;">
                <button type="button" class="btn btn-xs btn-cyan" id="plan-btn-breath">${breathRunning ? '■ Stop Breath' : '▶ Start Breath Pacer'}</button>
                <label style="font-size:10.5px;color:var(--text-dim);display:inline-flex;align-items:center;gap:4px;cursor:pointer;">
                  <input type="checkbox" id="chk-plan-breath-audio" ${fc.breathAudio ? 'checked' : ''} /> Chimes
                </label>
              </div>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:5px;">
            <label class="mind-check-item"><input type="checkbox" data-mc-step="tension" ${cl.tension ? 'checked' : ''} /> Grip Tension 8 → 4/10 (wake fingers)</label>
            <label class="mind-check-item"><input type="checkbox" data-mc-step="waggle" ${cl.waggle ? 'checked' : ''} /> Hogan Finger Check &amp; Club Heft Waggle</label>
            <label class="mind-check-item"><input type="checkbox" data-mc-step="quietEye" ${cl.quietEye ? 'checked' : ''} /> Panoramic Gaze → 2s Quiet Eye Dimple</label>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            <div class="flex-row" style="gap:6px;">
              <input type="text" id="plan-mind-cue" value="${esc(mc.cue || '')}" placeholder="Play-Box external or holistic cue..." style="flex:1;min-width:0;" aria-label="Play-Box external cue" />
              <select id="plan-mode-lock" aria-label="Session mode lock">
                <option value="flow" ${(mc.modeLock || 'flow') === 'flow' ? 'selected' : ''}>Mode: Flow Play Box</option>
                <option value="lab" ${mc.modeLock === 'lab' ? 'selected' : ''}>Mode: Lab (2 Metrics)</option>
                <option value="clutch" ${mc.modeLock === 'clutch' ? 'selected' : ''}>Mode: Clutch Challenge</option>
              </select>
            </div>
            <div class="flex-row" style="gap:4px;">
              ${['Smooth clubhead sweep to target', 'Brush turf forward', 'Back-Hit rhythm'].map((p) => `<button type="button" class="btn btn-xs" data-mc-preset="${esc(p)}">${esc(p)}</button>`).join('')}
            </div>
          </div>
        </div>
      </div>`;

    const blocks = leaks.slice(0, maxBlocks).map((leak, idx) => {
      const matched = findDrillsForFault(leak.deliveryId, 1)[0];
      const drill = matched || { id: 'gate-towel-lowpoint', title: 'Towel-Behind-Ball Low-Point Gate', keyFeel: 'Brush turf forward of ball' };
      return `
        <div class="rx-block">
          <div class="flex-row" style="justify-content:space-between;">
            <strong>Block ${idx + 1} (${minsPerBlock}m · ${repsPerBlock} balls): Fix ${esc(leak.deliveryName)}</strong>
            <div class="flex-row">
              <span class="badge badge-cyan">${esc(drill.title)}</span>
              <button type="button" class="btn btn-xs btn-cyan" data-launch-title="${esc(drill.title)}" data-launch-drill="${esc(drill.id)}" data-launch-feel="${esc(drill.keyFeel || 'Target corridor')}">Launch →</button>
            </div>
          </div>
          <div class="muted" style="font-size:11px;margin-top:4px;">Target: ${esc(drill.keyFeel || 'Keep inside green target corridor')} (${leak.pct || 0}% of recent misses)</div>
        </div>`;
    });
    const postRoundPlan = (rc && window.ShotLabShortGame?.buildPostRoundPlan)
      ? window.ShotLabShortGame.buildPostRoundPlan(rc, { durationMin: planDurationMin, wedgeMatrix: studio.wedgeMatrix })
      : null;
    const postRoundHtml = (postRoundPlan && postRoundPlan.blocks.length)
      ? postRoundPlan.blocks.map((b) => `
        <div class="rx-block" style="border-left-color:var(--green);">
          <div class="flex-row" style="justify-content:space-between;">
            <div>
              <strong>Post-Round Rx (${b.mins}m · ${b.reps} reps): ${esc(b.title)}</strong>
              ${b.gapNote ? `<span class="badge badge-amber" style="margin-left:6px;">${esc(b.gapNote)}</span>` : ''}
            </div>
            <button type="button" class="btn btn-xs btn-emerald" data-launch-title="${esc(b.title)}" data-launch-drill="${esc(b.drillId)}" data-launch-feel="${esc(b.target)}" data-launch-sub="${esc(b.practiceSub || 'range')}" data-launch-sg="${esc(b.shortGameSubTab || '')}" data-launch-challenge="${esc(b.challengeId || '')}">Launch Rx →</button>
          </div>
          <div class="muted" style="font-size:11px;margin-top:4px;">${esc(b.why)} — Target: ${esc(b.target)}</div>
        </div>`).join('')
      : '';
    const bodyBlocksHtml = blocks.length
      ? blocks.join('')
      : `<div class="rx-block"><div class="flex-row" style="justify-content:space-between;"><strong>Cruise Gear &amp; Start-Line Warmup (${planDurationMin}m)</strong><button type="button" class="btn btn-xs btn-cyan" data-launch-title="Cruise Gear Warmup" data-launch-drill="driver-startline-fairway-challenge" data-launch-feel="Keep inside ±2° HLA start line gate">Launch →</button></div><div class="muted" style="font-size:11px;margin-top:4px;">${Math.round(planDurationMin * 0.75)} calibration swings with 7I &amp; Driver inside ±2° HLA start line gate.</div></div>`;
    $('plan-rx-blocks').innerHTML = mindBlockHtml + postRoundHtml + bodyBlocksHtml;

    const updatePlanBreathDom = (t) => {
      flowSession.breathTick = t;
      const halo = $('plan-breath-halo');
      const status = $('plan-breath-status');
      const btn = $('plan-btn-breath');
      if (halo) {
        halo.className = `breath-halo ${t.running ? (/Exhale|Empty/i.test(t.phase) ? 'exhale' : 'inhale') : ''}`;
        halo.textContent = t.running ? t.phase.split(' ')[0] : (t.completed ? '✓' : 'Calm');
      }
      if (status) {
        status.textContent = t.running
          ? `${t.phase} (${t.cycle}/${t.totalCycles}) — ${t.cue}`
          : (t.completed ? 'Mind centered — step across Decision Line & lock Quiet Eye' : 'Soft panoramic gaze -> matched breath reset');
      }
      if (btn) btn.textContent = t.running ? '■ Stop Breath' : '▶ Start Breath Pacer';
    };
    if ($('plan-btn-breath')) {
      $('plan-btn-breath').onclick = () => {
        if (!audio?.startBreathPacer) return;
        if (audio.isBreathPacerRunning?.()) {
          audio.stopBreathPacer(updatePlanBreathDom);
        } else {
          const p = audio.protocolForMindState(mc.state || 'locked');
          audio.startBreathPacer(p.id, updatePlanBreathDom, { audio: Boolean(state?.settings?.studio?.flowConfig?.breathAudio) });
        }
      };
    }
    if ($('chk-plan-breath-audio')) {
      $('chk-plan-breath-audio').onchange = (e) => {
        const curFc = state?.settings?.studio?.flowConfig || {};
        api.updateStudioState({ flowConfig: { ...curFc, breathAudio: Boolean(e.target.checked) } });
      };
    }
    $('plan-rx-blocks').querySelectorAll('[data-mc-step]').forEach((cb) => {
      cb.onchange = () => {
        const curMc = state?.settings?.studio?.mindCheckin || mc;
        const nextCl = { ...(curMc.checklist || {}), [cb.dataset.mcStep]: Boolean(cb.checked) };
        const cueInput = $('plan-mind-cue');
        const nextCue = cueInput ? cueInput.value.trim().slice(0, 120) : curMc.cue;
        api.updateStudioState({ mindCheckin: { ...curMc, cue: nextCue, checklist: nextCl } });
      };
    });
    if ($('plan-mind-cue')) {
      $('plan-mind-cue').onchange = (e) => {
        const curMc = state?.settings?.studio?.mindCheckin || mc;
        api.updateStudioState({ mindCheckin: { ...curMc, cue: e.target.value } });
      };
    }
    if ($('plan-mode-lock')) {
      $('plan-mode-lock').onchange = (e) => {
        const curMc = state?.settings?.studio?.mindCheckin || mc;
        api.updateStudioState({ mindCheckin: { ...curMc, modeLock: e.target.value } });
      };
    }
    $('plan-rx-blocks').querySelectorAll('[data-mc-preset]').forEach((b) => {
      b.onclick = () => {
        const curMc = state?.settings?.studio?.mindCheckin || mc;
        if ($('plan-mind-cue')) $('plan-mind-cue').value = b.dataset.mcPreset;
        api.updateStudioState({ mindCheckin: { ...curMc, cue: b.dataset.mcPreset } });
      };
    });
    if ($('plan-btn-mind-drawer')) {
      $('plan-btn-mind-drawer').onclick = () => {
        drawerState.section = 'Mind & Sensory Warmup';
        drawerState.fault = 'all';
        drawerState.selectedId = 'mind-right-breath-reset';
        openDrawerWithDrill('mind-right-breath-reset');
      };
    }
    if ($('plan-btn-launch-mind')) {
      $('plan-btn-launch-mind').onclick = async () => {
        stopAllBreathPacers();
        const curMc = state?.settings?.studio?.mindCheckin || mc;
        const cueVal = ($('plan-mind-cue')?.value || curMc.cue || 'Smooth clubhead sweep to target').trim();
        const lockVal = $('plan-mode-lock')?.value || curMc.modeLock || 'flow';
        await api.updateStudioState({
          mindCheckin: {
            ...curMc,
            cue: cueVal,
            modeLock: lockVal,
            warmupDoneDate: localDateISO(),
            checklist: { tension: true, waggle: true, quietEye: true },
          },
        });
        missionState = { title: 'Mind & Play Box Session', drillId: 'vision54-three-boxes-handoff', badge: lockVal.toUpperCase(), target: cueVal };
        if (lockVal === 'clutch') {
          activePracticeSub = 'challenge';
          activeLabMode = 'coupled';
          if (challengeStore) api.setChallengeState(challengeStore.getObsPayload());
        } else if (lockVal === 'lab') {
          activePracticeSub = 'range';
          activeLabMode = 'coupled';
          api.setChallengeState(null);
        } else {
          activePracticeSub = 'range';
          activeLabMode = 'flow';
          api.setChallengeState(null);
        }
        document.querySelectorAll('#prac-sub-seg button').forEach((x) => x.classList.toggle('active', x.dataset.psub === activePracticeSub));
        document.querySelectorAll('#prac-lab-seg button').forEach((x) => x.classList.toggle('active', x.dataset.lmode === activeLabMode));
        switchMode('practice');
        renderPractice(state);
        showToast(`Mind primed (${lockVal.toUpperCase()}): ${cueVal}`);
      };
    }

    $('plan-rx-blocks').querySelectorAll('[data-launch-title]').forEach((b) => {
      b.onclick = () => {
        missionState = { title: b.dataset.launchTitle, drillId: b.dataset.launchDrill, badge: 'COACHED MISSION', target: b.dataset.launchFeel || 'Stay in green corridor' };
        if (api.setPracticeContext && b.dataset.launchDrill) api.setPracticeContext({ activeDrillId: b.dataset.launchDrill });
        const targetSub = b.dataset.launchSub || '';
        const targetSg = b.dataset.launchSg || '';
        const targetChallenge = b.dataset.launchChallenge || '';
        if (targetSub) {
          activePracticeSub = targetSub;
          document.querySelectorAll('#prac-sub-seg button').forEach((x) => x.classList.toggle('active', x.dataset.psub === activePracticeSub));
        }
        if (targetSub === 'challenge' && challengeStore) {
          if (targetChallenge) challengeStore.setActive(targetChallenge);
          api.setChallengeState(challengeStore.getObsPayload());
        } else {
          api.setChallengeState(null);
        }
        if (targetSub === 'shortgame' && targetSg && shortGameStore) {
          shortGameStore.state.subTab = targetSg;
          if (targetSg === 'combine' && shortGameStore.state.combineIdx >= shortGameStore.state.combineTargets.length) {
            shortGameStore.resetCombine?.(true);
          }
        }
        switchMode('practice');
        renderPractice(state);
        showToast(`Launched session: ${missionState.title}`);
      };
    });

    const hm = data?.heatmap || [];
    const activeDays = hm.filter((d) => d.count > 0).length;
    $('plan-heatmap-badge').textContent = `${activeDays} active days / 91d`;
    $('plan-heatmap-91').innerHTML = window.ShotLabCharts ? window.ShotLabCharts.renderHeatmap91(hm) : '';

    const parked = studio.parkedIdeas || [];
    $('plan-parking-list').innerHTML = parked.length
      ? parked.slice(0, 6).map((p) => `<div class="cue-item"><span>${esc(p.text)} <span class="dim mono">(${esc(p.ts || '')})</span></span><button type="button" class="btn btn-xs" data-del-park="${esc(p.id)}">✕</button></div>`).join('')
      : '<div class="sub-well muted">No parked ideas yet. Capture off-plan swing thoughts with [P] without breaking your current block!</div>';
    $('plan-parking-list').querySelectorAll('[data-del-park]').forEach((b) => {
      b.onclick = async () => {
        await api.updateStudioState({ parkedIdeas: parked.filter((x) => x.id !== b.dataset.delPark) });
        renderPlan();
      };
    });
  }

  // ==================== 02 PRACTICE ====================
  function renderFaultBanner(snap) {
    const banner = $('fault-streak-banner');
    const alert = snap.faultAlert;
    const latestId = snap.shots?.[0]?.id || snap.currentShot?.id || '';
    if (!alert || !alert.faultId || dismissedFaultKey === `${alert.faultId}:${latestId}`) {
      banner.classList.add('hidden');
      return;
    }
    const count = alert.count ?? alert.streak ?? 2;
    const topDrill = (alert.drills || alert.recommendedDrills || [])[0] || null;
    banner.classList.remove('hidden');
    banner.classList.toggle('urgent', count >= 3 || Boolean(alert.urgent));
    banner.innerHTML = `
      <div>
        <div><span class="streak-pill">${esc(count)}× STREAK</span><strong>${esc(alert.faultName || alert.faultId)}</strong> detected</div>
        <div class="muted" style="font-size:11px;">${topDrill ? `Recommended Drill: <strong>${esc(topDrill.title)}</strong> — ${esc(topDrill.keyFeel || '')}` : 'Check Fault Coach cues below.'}</div>
      </div>
      <div class="flex-row">
        ${topDrill ? `<button type="button" class="btn btn-xs btn-cyan" id="btn-tag-fault-drill">Open Drill</button>` : ''}
        <button type="button" class="btn btn-xs" id="btn-dismiss-fault">✕</button>
      </div>`;
    if ($('btn-tag-fault-drill') && topDrill) {
      $('btn-tag-fault-drill').onclick = () => openDrawerWithDrill(topDrill.id, alert.faultId);
    }
    if ($('btn-dismiss-fault')) {
      $('btn-dismiss-fault').onclick = () => { dismissedFaultKey = `${alert.faultId}:${latestId}`; banner.classList.add('hidden'); };
    }
  }

  function computeGoalFlightPoints(shot, intentShape) {
    const refs = Array.isArray(shot.references) ? shot.references : [];
    const tier = state?.settings?.tierId || 'low_hcp';
    const refId = tier === 'tour_pro' ? 'tour' : tier === 'personal' ? 'low_hcp' : tier;
    const refMatch = refs.find((r) => r.id === refId) || refs.find((r) => r.id === 'low_hcp') || refs[0];
    const carry = refMatch ? refMatch.carryYds : (shot.potential?.maxCarryAtSpeedYds || shot.metrics?.effectiveCarry || 165);
    const baseApex = refMatch ? refMatch.apexFt : (shot.flight?.apexFt || 88);
    const apexMult = intentShape === 'stinger' ? 0.65 : intentShape === 'high' ? 1.18 : 1.0;
    const apex = Math.max(24, Math.round(baseApex * apexMult));
    const pts = (refMatch && Array.isArray(refMatch.points) && refMatch.points.length >= 2)
      ? refMatch.points.map((pt) => ({ x: pt.x, y: Math.round(pt.y * apexMult * 10) / 10 }))
      : Array.from({ length: 17 }, (_, i) => {
          const t = i / 16;
          return { x: Math.round(carry * t * 10) / 10, y: Math.round(4 * apex * t * (1 - t) * 10) / 10 };
        });
    return { carryYds: carry, apexFt: apex, points: pts };
  }

  function renderTrajectoryWithRefs() {
    const shot = lastTrajShot;
    const wrap = $('side-traj-wrap');
    if (!wrap) return;
    if (!shot || !shot.flight) {
      disposeRange3dStage();
      wrap.innerHTML = window.ShotLabSVG.renderSideTrajectory(null, null);
      return;
    }
    const studio = state?.settings?.studio || {};
    const showGoal = studio.showGoalLine !== false;
    const isAlmost = (shot.practiceMode || state?.settings?.practiceMode) === 'almost';
    const goalFlight = (showGoal && !isAlmost) ? computeGoalFlightPoints(shot, studio.intendedShape || 'stock') : null;
    const refs = Array.isArray(shot.references) ? shot.references : [];
    const shown = Array.isArray(state?.settings?.refLines) ? state.settings.refLines : ['tour'];
    const canRange3d = Boolean(rangeStage3d) || Boolean(window.ShotLabRange3D && window.ShotLabRange3D.isWebGLAvailable());
    const chipsHtml = refs.map((r) => {
      const on = shown.includes(r.id);
      return `<button type="button" class="ref-chip${on ? ' on' : ''}" data-ref="${esc(r.id)}" style="--ref:${esc(r.color)}"><span class="ref-swatch"></span>${esc(r.label)}${on ? ` <span class="ref-num">${r.carryYds}y</span>` : ''}</button>`;
    }).join('');
    const viewToggleChip = (canRange3d && rangeViewIs2D)
      ? '<button type="button" class="ref-chip on" id="btn-range-3d-on" style="--ref:#22d3ee;">3D Range</button>'
      : '';
    const chips = (chipsHtml || viewToggleChip) ? `<div class="ref-chips">${chipsHtml}${viewToggleChip}</div>` : '';

    if (!rangeViewIs2D && canRange3d) {
      let host = $('range3d-host');
      if (!host || !rangeStage3d) {
        disposeRange3dStage();
        wrap.innerHTML = `<div id="range3d-host" class="range3d-host"></div><div id="range3d-chips-slot"></div>`;
        host = $('range3d-host');
        rangeStage3d = window.ShotLabRange3D.createRangeStage(host, {
          onToggle2D: () => {
            rangeViewIs2D = true;
            renderTrajectoryWithRefs();
          },
        });
      }
      const chipsSlot = $('range3d-chips-slot');
      if (chipsSlot) chipsSlot.innerHTML = chips;
      if (rangeStage3d) {
        const refObjs = [...refs];
        if (goalFlight && goalFlight.points) {
          refObjs.push({ id: '__goal__', label: 'Goal', color: '#34d399', carryYds: goalFlight.carryYds, points: goalFlight.points });
        }
        const shownWithGoal = goalFlight ? [...shown, '__goal__'] : shown;
        const rKey = `${shot.id || ''}|${shot.activeClub || ''}|${shot.flight?.carryYds || ''}`;
        const animateRange = rKey !== lastRangeShotKey;
        lastRangeShotKey = rKey;
        rangeStage3d.update(shot, {
          animate: animateRange && (activeMode === 'practice' || Boolean(presentationCtrl?.isOpen?.())),
          historyShots: state?.shots || [],
          references: refObjs,
          shownRefIds: shownWithGoal,
        });
      } else {
        wrap.innerHTML = window.ShotLabSVG.renderSideTrajectory(
          shot.flight, shot.potential, shot.shotShape?.severity, refs, shown, { goalFlight }
        ) + chips;
      }
    } else {
      disposeRange3dStage();
      const svg = window.ShotLabSVG.renderSideTrajectory(
        shot.flight, shot.potential, shot.shotShape?.severity, refs, shown, { goalFlight }
      );
      wrap.innerHTML = svg + chips;
      const onBtn = $('btn-range-3d-on');
      if (onBtn) {
        onBtn.onclick = () => {
          rangeViewIs2D = false;
          renderTrajectoryWithRefs();
        };
      }
    }

    wrap.querySelectorAll('.ref-chip[data-ref]').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.ref;
        const cur = new Set(Array.isArray(state?.settings?.refLines) ? state.settings.refLines : ['tour']);
        if (cur.has(id)) cur.delete(id); else cur.add(id);
        const next = [...cur];
        if (state?.settings) state.settings.refLines = next;
        api.updateSettings({ refLines: next });
        renderTrajectoryWithRefs();
      };
    });
  }

  function getPracticeLayout(snap = state) {
    const raw = snap?.settings?.studio?.practiceLayout;
    return raw ? sanitizePracticeLayout(raw) : (HAS_IPC ? sanitizePracticeLayout(DEFAULT_PRACTICE_LAYOUT) : loadLocalPracticeLayout());
  }

  async function savePracticeLayout(nextLayout, { toast = null } = {}) {
    const clean = sanitizePracticeLayout(nextLayout, getPracticeLayout());
    if (!HAS_IPC) saveLocalPracticeLayout(clean);
    if (state?.settings?.studio) state.settings.studio.practiceLayout = clean;
    try {
      if (api.updateStudioState) {
        await api.updateStudioState({ practiceLayout: clean });
      } else if (state) {
        renderPractice(state);
      }
      if (toast) showToast(toast);
    } catch (err) {
      showToast(`Could not save tile layout: ${err?.message || err}`);
    }
  }

  function wireSortableGrid(container, { itemSelector, getKey, onReorder, handleSelector = null }) {
    if (!container || container.dataset.dndBound === '1') return;
    container.dataset.dndBound = '1';
    let draggedKey = null;
    let draggedEl = null;
    let downTarget = null;

    const clearOverClasses = () => {
      container.querySelectorAll('.drag-over-before, .drag-over-after, .drag-over-top, .drag-over-bottom').forEach((n) => {
        n.classList.remove('drag-over-before', 'drag-over-after', 'drag-over-top', 'drag-over-bottom');
      });
    };

    const resetDrag = () => {
      clearOverClasses();
      if (draggedEl) draggedEl.classList.remove('is-dragging');
      draggedEl = null;
      draggedKey = null;
      downTarget = null;
    };

    const isStackedVertical = () => {
      const items = Array.from(container.querySelectorAll(itemSelector)).filter((el) => el.offsetParent !== null);
      if (items.length < 2) return false;
      const left0 = items[0].getBoundingClientRect().left;
      return items.every((el) => Math.abs(el.getBoundingClientRect().left - left0) < 4);
    };

    container.addEventListener('pointerdown', (ev) => {
      downTarget = ev.target;
    });

    container.addEventListener('dragstart', (ev) => {
      const origin = downTarget || ev.target;
      if (handleSelector) {
        if (!origin || !origin.closest || !origin.closest(handleSelector)) {
          ev.preventDefault();
          return;
        }
      } else if (origin && origin.closest && origin.closest('button, input, select, textarea, a')) {
        ev.preventDefault();
        return;
      }
      const item = ev.target && ev.target.closest ? ev.target.closest(itemSelector) : null;
      if (!item || !container.contains(item)) return;
      const key = getKey(item);
      if (!key) return;
      draggedKey = key;
      draggedEl = item;
      if (ev.dataTransfer) {
        ev.dataTransfer.effectAllowed = 'move';
        try { ev.dataTransfer.setData('text/plain', key); } catch (_) {}
        if (handleSelector && typeof ev.dataTransfer.setDragImage === 'function') {
          try { ev.dataTransfer.setDragImage(item, 28, 22); } catch (_) {}
        }
      }
      requestAnimationFrame(() => {
        if (draggedEl === item && item.isConnected) item.classList.add('is-dragging');
      });
    });

    container.addEventListener('dragover', (ev) => {
      if (!draggedKey) return;
      if (!draggedEl || !draggedEl.isConnected) {
        resetDrag();
        return;
      }
      ev.preventDefault();
      if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'move';
      const target = ev.target && ev.target.closest ? ev.target.closest(itemSelector) : null;
      if (!target || !container.contains(target) || target === draggedEl) {
        clearOverClasses();
        return;
      }
      clearOverClasses();
      const rect = target.getBoundingClientRect();
      const vertical = isStackedVertical();
      const placeAfter = vertical
        ? (ev.clientY - rect.top) > rect.height * 0.5
        : (ev.clientX - rect.left) > rect.width * 0.5;
      target.classList.add(vertical ? (placeAfter ? 'drag-over-bottom' : 'drag-over-top') : (placeAfter ? 'drag-over-after' : 'drag-over-before'));
    });

    container.addEventListener('dragleave', (ev) => {
      if (!draggedKey) return;
      if (!draggedEl || !draggedEl.isConnected) {
        resetDrag();
        return;
      }
      const target = ev.target && ev.target.closest ? ev.target.closest(itemSelector) : null;
      if (target && (!ev.relatedTarget || !target.contains(ev.relatedTarget))) {
        target.classList.remove('drag-over-before', 'drag-over-after', 'drag-over-top', 'drag-over-bottom');
      }
    });

    container.addEventListener('drop', (ev) => {
      if (!draggedKey) return;
      if (!draggedEl || !draggedEl.isConnected) {
        resetDrag();
        return;
      }
      const target = ev.target && ev.target.closest ? ev.target.closest(itemSelector) : null;
      clearOverClasses();
      if (!target || !container.contains(target) || target === draggedEl) {
        resetDrag();
        return;
      }
      ev.preventDefault();
      const targetKey = getKey(target);
      if (!targetKey || targetKey === draggedKey) {
        resetDrag();
        return;
      }
      const rect = target.getBoundingClientRect();
      const vertical = isStackedVertical();
      const placeAfter = vertical
        ? (ev.clientY - rect.top) > rect.height * 0.5
        : (ev.clientX - rect.left) > rect.width * 0.5;
      const fromKey = draggedKey;
      resetDrag();
      onReorder(fromKey, targetKey, placeAfter);
    });

    container.addEventListener('dragend', resetDrag);
  }

  function applyLiveBoxOrder(layout) {
    const grid = $('prac-live-grid');
    if (!grid) return;
    const desired = layout.liveOrder || DEFAULT_PRACTICE_LAYOUT.liveOrder;
    const current = Array.from(grid.children).map((el) => el.id);
    if (desired.length === current.length && desired.some((id, idx) => current[idx] !== id)) {
      for (const id of desired) {
        const el = $(id);
        if (el && el.parentElement === grid) grid.appendChild(el);
      }
    }
  }

  const LOFT_TAG_CHOICES = { GW: [52], SW: [56, 54], LW: [58, 60] };
  const SHOT_TYPE_NAMES = { putt: 'Putt', chip: 'Chip', pitch: 'Pitch', partial: 'Partial', full: 'Full' };

  function renderShotTypeRow(shot, snap) {
    const row = $('shot-type-row');
    if (!row) return;
    const chip = (attrs, label, on, title = '') => `<button type="button" class="club-chip ${on ? 'active' : ''}" aria-pressed="${on ? 'true' : 'false'}" ${attrs} title="${esc(title)}">${esc(label)}</button>`;
    const info = shot.shotTypeInfo || {};
    const byUser = shot.shotTypeSource === 'user';
    const shortOn = Boolean(snap.settings?.shortGameMode);
    const lofts = LOFT_TAG_CHOICES[shot.activeClub] || [];
    const flags = [info.lob && 'lob', info.labelSuspect && 'club label looks wrong', info.suspectAoa && 'suspect read'].filter(Boolean);
    // the row is rebuilt on every render: keep the keyboard on the same button
    const held = row.contains(document.activeElement) ? document.activeElement : null;
    const heldBy = held && ['data-ask-full', 'data-shot-type', 'data-short-mode', 'data-loft'].find((n) => held.hasAttribute(n));
    const autoLabel = byUser ? 'Auto' : `Auto: ${SHOT_TYPE_NAMES[shot.shotType] || 'Full'}`;
    row.innerHTML = [
      `<span class="shot-type-group" role="group" aria-label="Shot type">${[
        chip('data-shot-type="auto"', autoLabel, !byUser, byUser ? 'Let ShotLab decide' : `Decided by ShotLab: ${(info.reasons || []).join(' · ')}`),
        ...['chip', 'pitch', 'partial', 'full'].map((t) => chip(`data-shot-type="${t}"`, SHOT_TYPE_NAMES[t], byUser && shot.shotType === t, `Grade this shot as a ${t} shot`)),
      ].join('')}</span>`,
      flags.length ? `<span class="muted">${esc(flags.join(' · '))}</span>` : '',
      `<span class="row-gap">${chip('data-short-mode', `Short game mode: ${shortOn ? 'on' : 'off'}`, shortOn, 'When on, new shots under 80 yds are graded as chips, pitches or partials')}</span>`,
      info.askFull ? '<button type="button" class="btn btn-xs btn-amber" data-ask-full data-shot-type="full">Meant as a full swing? Tap to change</button>' : '',
      lofts.length ? `<span class="shot-type-group row-gap" role="group" aria-label="Wedge loft"><span class="muted">Loft</span>${lofts.map((l) => chip(`data-loft="${l}"`, `${l}°`, snap.settings?.activeLofts?.[shot.activeClub] === l, 'Tags your next shots with this wedge. Click again to clear.')).join('')}</span>` : '',
    ].join('');
    if (heldBy) {
      const value = held.getAttribute(heldBy);
      const again = row.querySelector(value ? `[${heldBy}="${value}"]` : `[${heldBy}]`)
        || row.querySelector(`[data-shot-type="full"]`); // the "full swing?" prompt goes away once answered
      again?.focus();
    }
    row.querySelectorAll('[data-shot-type]').forEach((b) => { b.onclick = () => api.setShotType?.(shot.id, b.dataset.shotType); });
    const mode = row.querySelector('[data-short-mode]');
    if (mode) mode.onclick = () => api.updateSettings({ shortGameMode: !shortOn });
    row.querySelectorAll('[data-loft]').forEach((b) => {
      b.onclick = () => {
        const next = { ...(snap.settings?.activeLofts || {}) };
        const loft = Number(b.dataset.loft);
        if (next[shot.activeClub] === loft) delete next[shot.activeClub];
        else next[shot.activeClub] = loft;
        api.updateSettings({ activeLofts: next });
      };
    });
  }

  // The running combine's target goes to the engine, so the next chip or pitch is graded on distance too.
  let sentShortTarget = null;
  function syncShortTarget() {
    const st = shortGameStore?.state;
    const running = activeMode === 'practice' && activePracticeSub === 'shortgame' && st?.subTab === 'combine';
    const target = (running && st.combineTargets[st.combineIdx]) || null;
    if (target === sentShortTarget) return;
    sentShortTarget = target;
    api.setShortTarget?.(target);
  }

  // Strokes-gained colour. On a chip or pitch it is red only when offline or target carry is.
  function sgGrade(shot, sg, redAt) {
    if (sg >= 0.04) return 'green';
    if (sg > redAt) return 'yellow';
    const caused = (shot?.scorecard?.cards || []).some((c) => (c.key === 'offline' || c.key === 'carry') && c.grade === 'red');
    return shot?.isShort && !caused ? 'yellow' : 'red';
  }

  // Matrix rows named after the wedge they were measured with, else the loft tag picked now. Display only.
  function labelLofts(matrix, settings) {
    return (matrix || []).map((row) => {
      const loft = row.loft ?? settings?.activeLofts?.[row.club];
      return loft ? { ...row, label: String(row.label || row.club).replace(/\d+°/, `${loft}°`) } : row;
    });
  }

  function renderPracticeKpis(shot, layout = getPracticeLayout(), snap = state) {
    const el = $('prac-kpi-strip');
    if (!el) return;
    const labelByKey = new Map(KPI_CARD_DEFS.map((d) => [d.key, d.label]));
    const cards = shot?.scorecard?.cards || [];
    const find = (k) => cards.find((c) => c.key === k) || {
      label: labelByKey.get(k) || k,
      value: '—',
      unit: '',
      grade: 'neutral',
      target: '',
      goal: '',
      delta: '',
      goalDelta: '',
    };
    const pm = (shot && shot.practiceMode) || snap?.settings?.practiceMode || 'real';
    const sg = shot?.strokesGained?.sg;
    const hasSg = typeof sg === 'number' && Number.isFinite(sg);
    const sgGoal = pm === 'almost' ? 'Foam N/A' : pm === 'sore' ? 'Recovery' : (hasSg ? 'Goal ≥+0.00' : '');
    const sgDelta = hasSg
      ? `${sg >= 0 ? 'Gain vs Tier' : 'Cost vs Tier'}${shot?.strokesGained?.resultLie ? ` · ${shot.strokesGained.resultLie}` : ''}`
      : (pm === 'almost' ? 'Quiet mode' : pm === 'sore' ? 'SG paused' : shot?.isShort && !shot.targetYds ? 'No target' : (shot ? 'Paused' : ''));
    const byKey = {
      carry: { key: 'carry', ...find('carry') },
      offline: { key: 'offline', ...find('offline') },
      smash: { key: 'smash', ...find('smash') },
      ballSpeed: { key: 'ballSpeed', ...find('ballSpeed') },
      sg: {
        key: 'sg',
        label: 'Strokes Gained',
        value: hasSg ? fmtSg(sg, { prefix: '' }) : '—',
        unit: hasSg ? 'SG' : '',
        grade: hasSg ? sgGrade(shot, sg, -0.15) : 'neutral',
        goal: sgGoal,
        target: shot?.strokesGained?.resultLie || '',
        delta: sgDelta,
        goalDelta: sgDelta,
      },
    };
    const hidden = new Set(layout.hiddenKpis || []);
    const kpis = (layout.kpiOrder || DEFAULT_PRACTICE_LAYOUT.kpiOrder)
      .filter((k) => !hidden.has(k) && byKey[k])
      .map((k) => byKey[k]);
    el.dataset.visibleCount = String(kpis.length);
    if (!kpis.length) {
      el.innerHTML = '';
      return;
    }
    el.innerHTML = kpis.map((k) => {
      const goalPill = formatMetricGoalPill(k);
      const subText = formatMetricFootLeft(k, goalPill);
      return `
      <div class="kpi-card grade-${esc(k.grade)}" draggable="true" data-kpi-key="${esc(k.key)}">
        <div class="flex-row" style="justify-content:space-between;gap:4px;flex-wrap:nowrap;">
          <div class="flex-row" style="gap:4px;min-width:0;flex-wrap:nowrap;">
            <span class="drag-grip" title="Drag to reorder" aria-hidden="true">⋮⋮</span>
            <span class="kicker" style="margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(k.label)}</span>
            <button type="button" class="q-btn" data-metric-help="${esc(k.key)}" aria-label="Explain ${esc(k.label)}">?</button>
          </div>
          ${goalPill ? `<span class="goal-delta sev-pill-${esc(k.grade)}" title="Target goal">${esc(goalPill)}</span>` : ''}
        </div>
        <div class="kpi-val">${esc(k.value)}${k.unit ? ` <span class="muted" style="font-size:12px;">${esc(k.unit)}</span>` : ''}</div>
        <div class="kpi-sub">${esc(subText || '—')}</div>
      </div>
    `;
    }).join('');
    wireSortableGrid(el, {
      itemSelector: '.kpi-card',
      getKey: (node) => node.dataset.kpiKey,
      onReorder: (fromKey, toKey, after) => {
        const cur = getPracticeLayout();
        savePracticeLayout({ ...cur, kpiOrder: reorderKeys(cur.kpiOrder, fromKey, toKey, after) }, { toast: 'KPI order saved' });
      },
    });
  }

  function renderChallengePanel(snap) {
    const panel = $('prac-challenge-panel');
    if (!panel || !challengeStore) return;
    panel.style.display = activePracticeSub === 'challenge' ? 'block' : 'none';
    if (activePracticeSub !== 'challenge') {
      $('tension-vignette')?.classList.remove('active');
      return;
    }

    const st = challengeStore.state;
    const isTension = activeMode === 'practice' && activePracticeSub === 'challenge' && st.activeId === 'pressure5' && st.pressure.streak === 4 && !st.pressure.mutedVignette;
    $('tension-vignette')?.classList.toggle('active', isTension);

    const pills = window.ShotLabChallenges.CHALLENGE_DEFS.map((d) => `
      <button type="button" class="${d.id === st.activeId ? 'active' : ''}" data-chal-id="${esc(d.id)}">${esc(d.short)}</button>
    `).join('');

    let detail = '';
    if (st.activeId === 'pressure5') {
      const tolScale = challengeStore.getToleranceScale ? challengeStore.getToleranceScale() : 1.0;
      const hlaGate = (1.5 * tolScale).toFixed(1);
      const pathGate = (2.5 * tolScale).toFixed(1);
      const smashGate = Math.max(1.28, Math.min(1.38, 1.34 + (1 - tolScale) * 0.04)).toFixed(2);
      const lights = [0, 1, 2, 3, 4].map((i) => `<span class="badge ${i < st.pressure.streak ? 'badge-green' : ''}">Ball ${i + 1}</span>`).join('');
      detail = `
        <div class="sub-well mt-8 flex-row" style="justify-content:space-between;">
          <strong>${esc(challengeStore.getCurrentTargetText())}</strong>
          <div class="flex-row">
            <select id="chal-gate-sel" aria-label="Pressure gate criterion">
              <option value="hla" ${st.pressure.gate === 'hla' ? 'selected' : ''}>Start Line Gate (±${hlaGate}° HLA)</option>
              <option value="path" ${st.pressure.gate === 'path' ? 'selected' : ''}>Path Corridor (±${pathGate}°)</option>
              <option value="smash" ${st.pressure.gate === 'smash' ? 'selected' : ''}>Smash Threshold (≥${smashGate})</option>
            </select>
            ${lights}
            <span class="badge badge-cyan">Clears: ${st.pressure.clears}</span>
          </div>
        </div>`;
    } else if (st.activeId === 'process9') {
      const p9 = st.process9;
      detail = `
        <div class="sub-well mt-8">
          <div class="flex-row" style="justify-content:space-between;">
            <strong>${esc(challengeStore.getCurrentTargetText())}</strong>
            <div class="flex-row">
              <span class="badge badge-cyan">Target Hits: ${p9.targetHits}/${p9.shots}</span>
              <span class="badge badge-green">Committed: ${p9.committedCount}/${p9.shots}</span>
            </div>
          </div>
          ${p9.awaitingProcess ? `
            <div class="flex-row mt-8" style="justify-content:space-between;">
              <span class="muted" style="font-size:11.5px;">Memory Box Check: Did you stay committed to your Play-Box routine without mechanical interference?</span>
              <div class="flex-row">
                <button type="button" class="btn btn-xs btn-emerald" id="chal-p9-yes">✓ Committed to Routine</button>
                <button type="button" class="btn btn-xs btn-amber" id="chal-p9-no">○ Lost Focus</button>
              </div>
            </div>` : ''}
        </div>`;
    } else if (st.activeId === 'course3') {
      detail = `<div class="grid-3 mt-8">${st.course.holes.map((h, i) => `
        <div class="sub-well" style="${i === st.course.holeIdx ? 'border-color:var(--cyan);' : ''}">
          <div class="flex-row" style="justify-content:space-between;"><strong>Hole ${h.num} · Par ${h.par}</strong><span class="mono muted">${esc(h.wind)}</span></div>
          <div class="mono" style="margin-top:4px;">${h.appYds ? `${h.appYds}y left` : `${h.yds}y`}${h.score !== null ? ` → Final ${h.score}` : ''}</div>
        </div>`).join('')}</div>`;
    } else {
      const obs = challengeStore.getObsPayload();
      detail = `<div class="sub-well mt-8 flex-row" style="justify-content:space-between;"><strong>${esc(challengeStore.getCurrentTargetText())}</strong><span class="badge badge-green">Score: ${esc(obs.score)}</span></div>`;
    }

    const curDiff = st.difficulty || state?.settings?.studio?.challengeDifficulty || 'standard';
    panel.innerHTML = `
      <div class="head-row">
        <div>
          <span class="kicker">AUTO-SCORED BY LIVE LAUNCH MONITOR &amp; DEMO SHOTS · BROADCASTS TO OBS ?widget=challenge</span>
          <h3>Challenge Arena</h3>
        </div>
        <div class="flex-row">
          <select id="chal-diff-sel" aria-label="Flow channel difficulty calibration">
            <option value="standard" ${curDiff === 'standard' ? 'selected' : ''}>Difficulty: Standard</option>
            <option value="auto_flow" ${curDiff === 'auto_flow' ? 'selected' : ''}>Difficulty: Auto Flow (~70%)</option>
            <option value="stretch_4" ${curDiff === 'stretch_4' ? 'selected' : ''}>Difficulty: Stretch (+4%)</option>
            <option value="tour" ${curDiff === 'tour' ? 'selected' : ''}>Difficulty: Tour</option>
          </select>
          <button type="button" class="btn btn-xs btn-primary" id="chal-test-cur">Score Current Shot</button>
          <button type="button" class="btn btn-xs" id="chal-reset-btn">Reset Challenge</button>
        </div>
      </div>
      <div class="seg">${pills}</div>
      ${detail}
    `;

    if ($('chal-diff-sel')) {
      $('chal-diff-sel').onchange = (e) => {
        const mode = e.target.value;
        const disp = lastReviewData?.patterns?.ellipse80 || lastPlanData?.patterns30d?.ellipse80 || null;
        challengeStore.setDifficulty(mode, disp);
        api.updateStudioState({ challengeDifficulty: mode });
        api.setChallengeState(challengeStore.getObsPayload());
        renderChallengePanel(snap);
      };
    }
    if ($('chal-p9-yes')) {
      $('chal-p9-yes').onclick = () => {
        const res = challengeStore.markProcessCommitment(true);
        if (res?.bestsChanged && res.bests) api.updateStudioState({ challengeBests: res.bests });
        api.setChallengeState(challengeStore.getObsPayload());
        renderChallengePanel(snap);
      };
    }
    if ($('chal-p9-no')) {
      $('chal-p9-no').onclick = () => {
        const res = challengeStore.markProcessCommitment(false);
        if (res?.bestsChanged && res.bests) api.updateStudioState({ challengeBests: res.bests });
        api.setChallengeState(challengeStore.getObsPayload());
        renderChallengePanel(snap);
      };
    }

    panel.querySelectorAll('[data-chal-id]').forEach((b) => {
      b.onclick = () => {
        challengeStore.setActive(b.dataset.chalId);
        api.setChallengeState(challengeStore.getObsPayload());
        renderChallengePanel(snap);
      };
    });
    if ($('chal-gate-sel')) {
      $('chal-gate-sel').onchange = (e) => {
        challengeStore.setPressureGate(e.target.value);
        api.setChallengeState(challengeStore.getObsPayload());
        renderChallengePanel(snap);
      };
    }
    if ($('chal-test-cur')) {
      $('chal-test-cur').onclick = () => {
        if (snap.currentShot) {
          const r = challengeStore.recordShot(snap.currentShot);
          api.setChallengeState(challengeStore.getObsPayload());
          if (r?.bestsChanged) api.updateStudioState({ challengeBests: r.bests });
          renderChallengePanel(snap);
          showToast(r.message || 'Shot scored');
        }
      };
    }
    if ($('chal-reset-btn')) {
      $('chal-reset-btn').onclick = () => {
        challengeStore.resetActive();
        api.setChallengeState(challengeStore.getObsPayload());
        renderChallengePanel(snap);
      };
    }
  }

  function renderShortGamePanel(snap) {
    const panel = $('prac-shortgame-panel');
    if (!panel || !shortGameStore || !window.ShotLabShortGame) return;
    syncShortTarget();
    panel.style.display = activePracticeSub === 'shortgame' ? 'block' : 'none';
    if (activePracticeSub !== 'shortgame') return;

    const SG = window.ShotLabShortGame;
    const st = shortGameStore.state;
    const matrix = Array.isArray(snap?.settings?.studio?.wedgeMatrix) && snap.settings.studio.wedgeMatrix.length
      ? labelLofts(snap.settings.studio.wedgeMatrix, snap.settings)
      : [];
    const tabs = [
      ['matrix', '📐 Wedge Matrix Calibrator'],
      ['combine', '🎯 20–100y Combine'],
      ['chip', '⛳ Chip & Pitch (Mat-Proof)'],
      ['putt', '🟢 Putting Gate (HLA & Stimp)'],
    ];
    let body = '';

    if (st.subTab === 'matrix') {
      const maxRow = Math.max(0, matrix.length - 1);
      if (st.calClubIdx < 0 || st.calClubIdx > maxRow) st.calClubIdx = 0;
      const row = matrix[st.calClubIdx] || matrix[0];
      const maxCell = Math.max(0, (row?.cells?.length || 1) - 1);
      if (st.calCellIdx < 0 || st.calCellIdx > maxCell) st.calCellIdx = 0;
      const cell = row?.cells?.[st.calCellIdx] || row?.cells?.[0];
      const sum = SG.summarizeCalibrationShots(st.calShots);
      body = `
        <div class="muted" style="font-size:11.5px;margin-top:6px;">
          Select a wedge &amp; clock cell, hit 3–5 real swings on Launch Pro (1 outlier auto-trimmed at ≥5 shots), then save medians directly to your <strong>04 My Bag</strong> pocket card.
        </div>
        <div class="sg-matrix-grid">
          ${matrix.map((r, rIdx) => r.cells.map((c, cIdx) => {
            const isSel = rIdx === st.calClubIdx && cIdx === st.calCellIdx;
            const hasLive = (c.n || 0) > 0 || c.calibratedAt;
            return `
              <button type="button" class="sg-cell-btn ${hasLive ? 'calibrated' : ''} ${isSel ? 'active' : ''}" data-sg-cell="${rIdx}:${cIdx}">
                <div class="flex-row" style="justify-content:space-between;"><strong style="font-size:11.5px;">${esc(r.club)} · ${esc(c.arm)}</strong><span class="mono" style="font-size:10.5px;color:var(--cyan);">${c.carry}y</span></div>
                <div class="muted" style="font-size:10px;">${c.vla != null ? `${c.vla}° VLA · ${c.spin || '—'} rpm` : `${esc(c.pct)} · Roll ${c.roll >= 0 ? '+' : ''}${c.roll}y`}${c.n ? ` (n=${c.n})` : ''}</div>
              </button>`;
          }).join('')).join('')}
        </div>
        ${cell ? `
          <div class="sub-well mt-8" style="border-color:var(--cyan-bd);">
            <div class="head-row" style="margin-bottom:6px;">
              <div>
                <span class="kicker">ACTIVE CALIBRATION TARGET</span>
                <strong style="color:#fff;font-size:14px;">${esc(row.label)} · ${esc(cell.arm)} (${esc(cell.pct)})</strong>
                <span class="badge" style="margin-left:6px;">Current Card: ${cell.carry}y (${cell.roll >= 0 ? '+' : ''}${cell.roll}y)</span>
              </div>
              <div class="flex-row">
                <button type="button" class="btn btn-xs" id="sg-cal-add-cur">+ Capture Current Shot</button>
                <button type="button" class="btn btn-xs" id="sg-cal-clear">Clear (${st.calShots.length})</button>
                <button type="button" class="btn btn-xs btn-emerald" id="sg-cal-save" ${sum ? '' : 'disabled'}>✓ Save Cell to My Bag</button>
              </div>
            </div>
            ${sum ? `
              <div class="grid-4" style="gap:8px;">
                <div class="sub-well"><span class="kicker">Median Carry (${sum.usedN}/${sum.n})</span><strong class="mono">${sum.carry}y</strong></div>
                <div class="sub-well"><span class="kicker">Median Roll / Spread</span><strong class="mono">${sum.roll >= 0 ? '+' : ''}${sum.roll}y (±${sum.spreadYds}y)</strong></div>
                <div class="sub-well"><span class="kicker">Median VLA</span><strong class="mono">${sum.vla != null ? `${sum.vla}°` : '—'}</strong></div>
                <div class="sub-well"><span class="kicker">Median Spin</span><strong class="mono">${sum.spin != null ? `${sum.spin} rpm` : '—'}</strong></div>
              </div>
              <div class="flex-row mt-8">${st.calShots.map((sh, i) => {
                const c = Math.round(sh.metrics?.effectiveCarry ?? sh.flight?.carryYds ?? 0);
                return `<button type="button" class="badge" data-sg-drop="${i}" title="Remove shot">#${i + 1}: ${c}y ✕</button>`;
              }).join('')}</div>` : '<div class="muted" style="font-size:11.5px;">Hit a Launch Pro wedge shot (or click + Capture Current Shot) to start building live medians.</div>'}
          </div>` : ''}`;
    } else if (st.subTab === 'combine') {
      const done = st.combineIdx >= st.combineTargets.length;
      const curTgt = done ? null : st.combineTargets[st.combineIdx];
      const rec = curTgt ? SG.recommendWedgeFromMatrix(matrix, curTgt) : null;
      const avgProx = st.combineResults.length
        ? (st.combineResults.reduce((a, x) => a + x.proxFt, 0) / st.combineResults.length).toFixed(1)
        : '—';
      const totalSg = st.combineResults.reduce((a, x) => a + x.sgEst, 0);
      body = `
        <div class="sub-well mt-8" style="border-color:var(--green-bd);">
          <div class="head-row" style="margin-bottom:6px;">
            <div>
              <span class="kicker">${done ? '20–100Y COMBINE COMPLETE' : `SHOT ${st.combineIdx + 1} OF ${st.combineTargets.length}`}</span>
              <h4 style="margin:0;color:#fff;font-size:17px;">${done ? `Avg Proximity: ${avgProx} ft · Est SG ${totalSg >= 0 ? '+' : ''}${totalSg.toFixed(2)}` : `Target Pin: ${curTgt} Yards`}</h4>
            </div>
            <div class="flex-row">
              <button type="button" class="btn btn-xs btn-primary" id="sg-comb-score">Score Current Shot</button>
              <button type="button" class="btn btn-xs" id="sg-comb-rand">↻ New Random 10</button>
            </div>
          </div>
          ${rec && !done ? `
            <div class="flex-row" style="gap:10px;font-size:12px;">
              <span class="badge badge-cyan">Play: ${esc(rec.primary.club)} ${esc(rec.primary.arm)} (${rec.primary.carry}y)</span>
              <span class="muted">${esc(rec.primary.hint)}</span>
              ${rec.alternate ? `<span class="dim">Alt: ${esc(rec.alternate.club)} ${esc(rec.alternate.arm)} (${rec.alternate.carry}y)</span>` : ''}
            </div>` : ''}
        </div>
        ${st.combineResults.length ? `
          <div class="flex-row mt-8">${st.combineResults.map((r, i) => `
            <span class="badge badge-${esc(r.grade)}" title="${esc(r.verdict)}">#${i + 1} (${r.targetYds}y): ${r.carryYds}y · ${r.proxFt}ft${r.matFatLikely ? ' ⚠Fat' : ''}</span>`).join('')}
          </div>` : ''}`;
    } else if (st.subTab === 'chip') {
      const chip = (snap?.currentShot && !snap.currentShot.isPreviewSeed && !snap.currentShot.isPutt)
        ? SG.analyzeShortGameShot(snap.currentShot, { matType: snap?.settings?.studio?.matType || 'fiberbuilt' })
        : null;
      body = `
        <div class="sub-well mt-8" style="border-color:rgba(245,158,11,0.45);">
          <strong>Fiberbuilt Mat Trap Defense:</strong> Place a folded towel 2.5&quot; behind the ball! High launch (&gt;35°) + low spin (&lt;4300 rpm) triggers a Mat-Fat Bounce alert even when indoor carry looks decent.
        </div>
        <div class="mt-8">${SG.renderChipWindowSvg(chip)}</div>
        ${chip ? `
          <div class="grid-4 mt-8" style="gap:8px;">
            <div class="sub-well"><span class="kicker">Verdict</span><strong class="mono" style="color:var(--${chip.grade === 'green' ? 'green' : chip.grade === 'red' ? 'red-hi' : 'yellow'});">${esc(chip.verdict)}</strong></div>
            <div class="sub-well"><span class="kicker">Carry / Rollout</span><strong class="mono">${chip.carryYds}y + ${chip.rollYds}y roll</strong></div>
            <div class="sub-well"><span class="kicker">VLA / Spin</span><strong class="mono">${chip.vla != null ? `${chip.vla}°` : '—'} · ${chip.backSpin ?? '—'} rpm</strong></div>
            <div class="sub-well"><span class="kicker">Start Line (HLA)</span><strong class="mono">${chip.hla != null ? `${chip.hla > 0 ? '+' : ''}${chip.hla.toFixed(1)}°` : '—'}</strong></div>
          </div>
          <div class="muted mt-8" style="font-size:11.5px;"><strong>Coach Cue:</strong> ${esc(chip.cue)}</div>` : '<div class="muted mt-8">Hit a chip/pitch on Launch Pro to inspect trajectory window &amp; Mat-Fat bounce check.</div>'}`;
    } else {
      const tgtFt = SG.PUTT_LADDER_FT[st.puttIdx % SG.PUTT_LADDER_FT.length];
      const tgtMph = SG.targetPuttSpeedMph(tgtFt, st.stimp);
      const lastPutt = st.displayPutt || null;
      const svgTgtFt = lastPutt ? lastPutt.targetFt : tgtFt;
      const svgGateDeg = lastPutt ? lastPutt.gateDeg : st.gateDeg;
      const autoAdvanced = Boolean(lastPutt && !st.freePuttMode && lastPutt.grade === 'green' && lastPutt.targetFt !== tgtFt);
      const hlaText = (lastPutt && lastPutt.hla !== null && lastPutt.hla !== undefined)
        ? `${lastPutt.hla > 0 ? '+' : ''}${lastPutt.hla.toFixed(1)}°`
        : '—';
      const lineVerdict = (!lastPutt || lastPutt.wouldMakeLine === null)
        ? 'No HLA read'
        : (lastPutt.wouldMakeLine ? '✓ On Cup Line' : `${lastPutt.missAtTargetIn}" off cup`);
      body = `
        <div class="sub-well mt-8" style="border-color:rgba(16,185,129,0.45);">
          <div class="flex-row" style="justify-content:space-between;">
            <span><strong>Stance-Mat / Strip Putting Only:</strong> Put the ball off Fiberbuilt bristles onto your flat mat. Tracks strictly <strong>HLA Start Line</strong> &amp; <strong>Ball Speed → Stimp Feet</strong> (skipping mat roll lies).</span>
            <div class="flex-row" style="gap:6px;">
              <select id="sg-putt-stimp" aria-label="Green Stimp speed">
                ${[9, 10, 11, 12].map((sp) => `<option value="${sp}" ${st.stimp === sp ? 'selected' : ''}>Stimp ${sp}</option>`).join('')}
              </select>
              <select id="sg-putt-gate" aria-label="Start-line gate degrees">
                <option value="0.5" ${st.gateDeg === 0.5 ? 'selected' : ''}>Gate ±0.5°</option>
                <option value="1.0" ${st.gateDeg === 1.0 ? 'selected' : ''}>Gate ±1.0°</option>
              </select>
              <button type="button" class="btn btn-xs ${st.freePuttMode ? 'btn-emerald' : ''}" id="sg-putt-free-toggle">${st.freePuttMode ? 'Free Putt: ON' : 'Ladder Auto'}</button>
              <button type="button" class="btn btn-xs" id="sg-putt-next-ft">Next Cup: ${tgtFt} ft (${tgtMph} mph) →</button>
            </div>
          </div>
        </div>
        <div class="mt-8">${SG.renderPuttGateSvg(lastPutt, svgTgtFt, svgGateDeg)}</div>
        ${lastPutt ? `
          <div class="sub-well mt-8 flex-row" style="justify-content:space-between;border-color:var(--${lastPutt.grade === 'green' ? 'green' : lastPutt.grade === 'red' ? 'red' : 'yellow'}-bd);">
            <span><strong>${lastPutt.ballSpeedMph} mph (${lastPutt.estDistFt} ft)</strong> · Start Line <strong>${hlaText}</strong> · ${lineVerdict}${autoAdvanced ? ` · <strong style="color:var(--green);">✓ Made ${lastPutt.targetFt} ft! Up next: ${tgtFt} ft</strong>` : ''}</span>
            <span class="muted" style="font-size:11.5px;">${esc(lastPutt.cue)}</span>
          </div>` : '<div class="muted mt-8">Roll a putt across the Launch Pro hitting zone (Target: ' + tgtMph + ' mph for ' + tgtFt + ' ft at Stimp ' + st.stimp + ').</div>'}`;
    }

    panel.innerHTML = `
      <div class="head-row">
        <div>
          <span class="kicker">100 YARDS &amp; IN STUDIO · LAUNCH PRO OPTICAL ACCURACY</span>
          <h3>Short Game &amp; Wedge Matrix Lab</h3>
        </div>
        <div class="seg">${tabs.map(([id, lbl]) => `<button type="button" class="${st.subTab === id ? 'active' : ''}" data-sg-tab="${id}">${lbl}</button>`).join('')}</div>
      </div>
      ${body}
    `;

    panel.querySelectorAll('[data-sg-tab]').forEach((b) => {
      b.onclick = () => { st.subTab = b.dataset.sgTab; renderShortGamePanel(snap); };
    });
    panel.querySelectorAll('[data-sg-cell]').forEach((b) => {
      b.onclick = () => {
        const [rIdx, cIdx] = b.dataset.sgCell.split(':').map(Number);
        st.calClubIdx = rIdx;
        st.calCellIdx = cIdx;
        st.calShots = [];
        renderShortGamePanel(snap);
      };
    });
    panel.querySelectorAll('[data-sg-drop]').forEach((b) => {
      b.onclick = () => {
        st.calShots.splice(Number(b.dataset.sgDrop), 1);
        renderShortGamePanel(snap);
      };
    });
    if ($('sg-cal-add-cur')) {
      $('sg-cal-add-cur').onclick = () => {
        if (snap?.currentShot) {
          st.calShots.push(snap.currentShot);
          renderShortGamePanel(snap);
        }
      };
    }
    if ($('sg-cal-clear')) $('sg-cal-clear').onclick = () => { st.calShots = []; renderShortGamePanel(snap); };
    if ($('sg-cal-save')) {
      $('sg-cal-save').onclick = async () => {
        const sum = SG.summarizeCalibrationShots(st.calShots);
        const curMatrix = state?.settings?.studio?.wedgeMatrix || [];
        if (!sum || !curMatrix.length) return;
        const rTarget = Math.max(0, Math.min(curMatrix.length - 1, st.calClubIdx));
        const rowTarget = curMatrix[rTarget];
        const cTarget = Math.max(0, Math.min((rowTarget?.cells?.length || 1) - 1, st.calCellIdx));
        const tags = [...new Set(st.calShots.map((sh) => sh.loft ?? null))];
        const loft = tags.length === 1 ? tags[0] : null; // only when every captured shot used the same wedge
        const nextMatrix = curMatrix.map((r, rIdx) => rIdx !== rTarget ? r : {
          ...r,
          ...(loft && LOFT_TAG_CHOICES[r.club]?.includes(loft)
            ? { loft, label: String(r.label || r.club).replace(/\d+°/, `${loft}°`) }
            : {}),
          cells: r.cells.map((c, cIdx) => cIdx !== cTarget ? c : {
            ...c,
            carry: sum.carry,
            roll: sum.roll,
            vla: sum.vla,
            spin: sum.spin,
            spread: sum.spreadYds,
            n: sum.n,
            calibratedAt: localDateISO(),
          }),
        });
        await api.updateStudioState({ wedgeMatrix: nextMatrix });
        showToast(`Saved ${curMatrix[rTarget]?.club} ${curMatrix[rTarget]?.cells?.[cTarget]?.arm}: ${sum.carry}y (±${sum.spreadYds}y)!`);
        renderShortGamePanel(state);
      };
    }
    if ($('sg-comb-score')) {
      $('sg-comb-score').onclick = () => {
        if (snap?.currentShot) {
          const curMatrix = state?.settings?.studio?.wedgeMatrix || [];
          const res = shortGameStore.recordShot(snap.currentShot, {
            matrix: curMatrix,
            matType: snap?.settings?.studio?.matType || 'fiberbuilt',
            handedness: snap?.settings?.handedness || 'RH',
          });
          if (res && !res.recorded && res.reason === 'missing_carry') {
            showToast('Shot has no carry distance read to score.');
          }
          renderShortGamePanel(snap);
        }
      };
    }
    if ($('sg-comb-rand')) $('sg-comb-rand').onclick = () => { shortGameStore.resetCombine(true); renderShortGamePanel(snap); };
    if ($('sg-putt-stimp')) $('sg-putt-stimp').onchange = (e) => { st.stimp = Number(e.target.value) || 10; st.displayPutt = null; renderShortGamePanel(snap); };
    if ($('sg-putt-gate')) $('sg-putt-gate').onchange = (e) => { st.gateDeg = Number(e.target.value) || 1.0; st.displayPutt = null; renderShortGamePanel(snap); };
    if ($('sg-putt-free-toggle')) $('sg-putt-free-toggle').onclick = () => { st.freePuttMode = !st.freePuttMode; renderShortGamePanel(snap); };
    if ($('sg-putt-next-ft')) $('sg-putt-next-ft').onclick = () => { st.puttIdx = (st.puttIdx + 1) % SG.PUTT_LADDER_FT.length; st.displayPutt = null; renderShortGamePanel(snap); };
  }

  function renderPractice(snap = state) {
    if (!snap) return;
    const shot = snap.currentShot;
    const studio = snap.settings?.studio || {};
    const handedness = snap.settings?.handedness || 'RH';

    const strip = $('prac-mission-strip');
    if (strip) {
      strip.classList.toggle('show', Boolean(missionState));
      if (missionState) {
        $('prac-mission-badge').textContent = missionState.badge || 'ACTIVE BLOCK';
        $('prac-mission-title').textContent = missionState.title;
        $('prac-mission-target').textContent = (activePracticeSub === 'challenge' && challengeStore)
          ? challengeStore.getCurrentTargetText()
          : (missionState.target || 'Stay in green target corridor');
      }
    }

    $('prac-intent-shape').value = studio.intendedShape || 'stock';
    const goalOn = studio.showGoalLine !== false;
    $('prac-goal-toggle').textContent = goalOn ? '◉ Dotted Goal: ON' : '○ Dotted Goal: OFF';
    $('prac-goal-toggle').classList.toggle('btn-emerald', goalOn);

    const matNames = { fiberbuilt: 'Fiberbuilt Strip', divot: 'Divot Action', firm: 'Firm Turf' };
    $('prac-mat-badge').textContent = `Mat: ${matNames[studio.matType || 'fiberbuilt'] || 'Fiberbuilt'}`;

    const layout = getPracticeLayout(snap);
    const secVis = layout.sections || DEFAULT_PRACTICE_LAYOUT.sections;
    const hiddenLiveSet = new Set(layout.hiddenLive || []);
    const liveGrid = $('prac-live-grid');
    applyLiveBoxOrder(layout);
    if (liveGrid) {
      wireSortableGrid(liveGrid, {
        itemSelector: 'article.card[data-live-box]',
        handleSelector: '.card-drag-handle',
        getKey: (node) => node.dataset.liveBox || node.id,
        onReorder: (fromKey, toKey, after) => {
          const cur = getPracticeLayout();
          savePracticeLayout({ ...cur, liveOrder: reorderKeys(cur.liveOrder, fromKey, toKey, after) }, { toast: 'Broadcast box order saved' });
        },
      });
    }

    renderFaultBanner(snap);
    renderPracticeKpis(shot, layout, snap);
    renderChallengePanel(snap);
    renderShortGamePanel(snap);

    const isInPresentOverlay = (id) => {
      const node = $(id);
      return Boolean(node && node.closest && node.closest('#present-overlay'));
    };
    const setCardSeverityClass = (el, sev) => {
      if (!el) return;
      el.classList.remove('sev-green', 'sev-yellow', 'sev-red', 'sev-neutral');
      el.classList.add('card');
      if (sev) el.classList.add(`sev-${sev}`);
    };

    const applyLiveVisibility = ({ isFlowMode, isAux, batchHeld }) => {
      const hideFull = isFlowMode || isAux;
      const showLiveSection = !isAux && (isFlowMode ? !batchHeld : secVis.liveBoxes !== false);
      let visCount = 0;
      const boxShow = {
        'box-shape': (showLiveSection && (isFlowMode ? !batchHeld : !hiddenLiveSet.has('box-shape'))) || isInPresentOverlay('box-shape'),
        'box-club': showLiveSection && !hideFull && !hiddenLiveSet.has('box-club'),
        'box-delivery': (showLiveSection && !hideFull && !hiddenLiveSet.has('box-delivery')) || isInPresentOverlay('box-delivery'),
        'box-strike': (showLiveSection && !hideFull && !hiddenLiveSet.has('box-strike')) || isInPresentOverlay('box-strike'),
      };
      for (const [bid, show] of Object.entries(boxShow)) {
        if ($(bid)) $(bid).style.display = show ? '' : 'none';
        if (show) visCount += 1;
      }
      if (liveGrid) {
        liveGrid.style.display = visCount > 0 ? '' : 'none';
        liveGrid.dataset.visibleCount = String(visCount);
      }
      const kpiHiddenAll = (layout.hiddenKpis || []).length >= KPI_CARD_DEFS.length;
      if ($('prac-kpi-strip')) $('prac-kpi-strip').style.display = (!hideFull && secVis.kpiStrip !== false && !kpiHiddenAll) ? '' : 'none';
      if ($('prac-coupled-rail')) $('prac-coupled-rail').style.display = (!isAux && activeLabMode === 'coupled' && secVis.coupledMatrix !== false) ? 'block' : 'none';
      if ($('prac-scorecard-rail')) $('prac-scorecard-rail').style.display = (!hideFull && secVis.scorecardGrid !== false) ? 'block' : 'none';
      if ($('prac-fault-coach')) $('prac-fault-coach').style.display = (!hideFull && secVis.faultCoach !== false) ? 'block' : 'none';
      if ($('prac-tape-rail')) $('prac-tape-rail').style.display = secVis.shotTape !== false ? '' : 'none';
      return boxShow;
    };

    if (!shot) {
      const isFlowNoShot = activeLabMode === 'flow';
      const isAuxSubNoShot = activePracticeSub === 'shortgame';
      const hideFullSwingNoShot = isFlowNoShot || isAuxSubNoShot;
      $('mode-practice')?.classList.toggle('flow-mode-active', isFlowNoShot && !isAuxSubNoShot);
      if ($('prac-flow-stage')) {
        $('prac-flow-stage').style.display = (isFlowNoShot && !isAuxSubNoShot) ? 'block' : 'none';
        if (isFlowNoShot && !isAuxSubNoShot) renderFlowStage(snap, studio, studio.mindCheckin?.cue || 'Smooth clubhead sweep to target');
      }
      applyLiveVisibility({ isFlowMode: isFlowNoShot, isAux: isAuxSubNoShot, batchHeld: false });
      if (hideFullSwingNoShot && $('fault-streak-banner')) $('fault-streak-banner').classList.add('hidden');
      lastTrajShot = null;
      hideHoverPopover();
      ['shape-why-trigger', 'club-why-trigger', 'delivery-why-trigger', 'strike-why-trigger'].forEach((tid) => {
        const trigger = $(tid);
        if (trigger) {
          trigger.onmouseenter = null;
          trigger.onmousemove = null;
          trigger.onmouseleave = null;
          trigger.onclick = null;
        }
      });
      setCardSeverityClass($('box-shape'), null);
      $('shape-name').textContent = 'Waiting for Shot';
      $('shape-height-tag').textContent = '—';
      $('shape-sg-pill').classList.add('hidden');
      $('shape-quiet-badge').classList.add('hidden');
      $('shape-icon-wrap').innerHTML = '';
      renderTrajectoryWithRefs();
      $('stat-carry').textContent = '—';
      $('stat-total').textContent = 'Total — yds';
      $('stat-curve').textContent = '—';
      $('stat-offline').textContent = '—';
      $('stat-apex').textContent = '—';
      $('shape-desc').textContent = 'Hit a ball or press Test Shot.';
      $('box-club').className = 'card';
      $('club-pred-name').textContent = '—';
      $('club-conf-badge').textContent = '—%';
      $('club-source-tag').textContent = 'AUTO';
      $('club-top3').innerHTML = '';
      $('club-picker-grid').innerHTML = '';
      $('btn-confirm-pred').disabled = true;
      $('btn-confirm-pred').onclick = null;
      $('btn-sync-gspro').disabled = true;
      $('btn-sync-gspro').onclick = null;
      setCardSeverityClass($('box-delivery'), null);
      $('delivery-name').textContent = '—';
      $('delivery-conf').textContent = '—';
      $('delivery-conf').className = 'tag';
      disposeClub3dStages();
      $('dplane-wrap').innerHTML = '';
      $('delivery-tagline').textContent = '—';
      $('val-dynloft').textContent = '—';
      $('val-shaftlean').textContent = '—';
      $('val-spinloft').textContent = '—';
      $('delivery-cues').innerHTML = '';
      setCardSeverityClass($('box-strike'), null);
      $('strike-label').textContent = '—';
      $('strike-conf').textContent = '—';
      $('strike-conf').className = 'tag';
      $('clubface-wrap').innerHTML = '';
      $('pot-actual').textContent = '—';
      $('pot-center').textContent = '—';
      $('pot-max').textContent = '—';
      $('pot-speed').textContent = '—';
      $('pot-reasons').innerHTML = '';
      $('scorecard-tier-label').textContent = '—';
      $('sum-green').textContent = '0 Green';
      $('sum-yellow').textContent = '0 Yellow';
      $('sum-red').textContent = '0 Red';
      $('overall-score-num').textContent = '—';
      $('data-quality-note').classList.add('hidden');
      $('metrics-grid').innerHTML = '';
      $('prac-coupled-wrap').innerHTML = '';
      $('prac-fault-coach').innerHTML = '';
      renderHistory(snap);
      return;
    }

    // Compute layout visibility BEFORE creating/updating 3D WebGL stages so hidden boxes allocate 0 WebGL contexts
    const isFlow = activeLabMode === 'flow';
    const isAuxSub = activePracticeSub === 'shortgame';
    const hideFullSwing = isFlow || isAuxSub;
    const flowCfg = studio.flowConfig || {};
    const mindCue = studio.mindCheckin?.cue || missionState?.target || 'Smooth clubhead sweep to target';
    const batchHold = isFlow && !isAuxSub && Boolean(flowCfg.batchEnabled) && !flowSession.batchRevealed;
    $('mode-practice')?.classList.toggle('flow-mode-active', isFlow && !isAuxSub);
    if ($('prac-flow-stage')) $('prac-flow-stage').style.display = (isFlow && !isAuxSub) ? 'block' : 'none';
    if (hideFullSwing && $('fault-streak-banner')) $('fault-streak-banner').classList.add('hidden');
    const boxShow = applyLiveVisibility({ isFlowMode: isFlow, isAux: isAuxSub, batchHeld: batchHold });

    // Box 1: Shot Shape & Trajectory
    const sh = shot.shotShape;
    const fl = shot.flight;
    setCardSeverityClass($('box-shape'), sh.severity);
    $('shape-name').textContent = sh.name;
    $('shape-height-tag').textContent = sh.heightTag;
    const sg = shot.strokesGained;
    const sgPill = $('shape-sg-pill');
    if (sg && typeof sg.sg === 'number') {
      sgPill.classList.remove('hidden');
      sgPill.className = `tag tag-${sgGrade(shot, sg.sg, -0.1)}`;
      sgPill.textContent = fmtSg(sg.sg);
    } else {
      sgPill.classList.add('hidden');
    }
    $('shape-quiet-badge').classList.toggle('hidden', (shot.practiceMode || snap.settings?.practiceMode) !== 'almost');
    $('shape-icon-wrap').innerHTML = window.ShotLabSVG.renderShotShapeIcon(sh.svgParams, {
      width: 108,
      height: 108,
      intendedShape: studio.showGoalLine !== false ? (studio.intendedShape || 'stock') : null,
      handedness,
    });
    lastTrajShot = shot;
    if (boxShow['box-shape']) {
      renderTrajectoryWithRefs();
    } else {
      disposeRange3dStage();
    }
    const shown = window.ShotLabPhysics.shownDistances(shot.metrics.totalYds, shot.metrics.effectiveCarry);
    $('stat-carry').textContent = `${shown.carry} yds`;
    $('stat-total').textContent = `Total ${shown.total} yds (${shown.rollText})`;
    $('stat-curve').textContent = `${Math.abs(fl.curveYds).toFixed(0)}y ${fl.curveYds < -0.5 ? 'L' : fl.curveYds > 0.5 ? 'R' : ''}`;
    $('stat-offline').textContent = `${Math.abs(fl.offlineYds).toFixed(0)}y ${fl.offlineYds < -0.5 ? 'L' : fl.offlineYds > 0.5 ? 'R' : ''}`;
    $('stat-apex').textContent = `${Math.round(fl.apexFt)} ft`;
    $('shape-desc').textContent = sh.description;
    bindHover($('shape-why-trigger'), () => `<strong>${esc(sh.name)}</strong><ul style="margin:6px 0 0 14px;padding:0;">${(sh.rationale || []).map((r) => `<li>${esc(r)}</li>`).join('')}</ul>`);

    // Box 2: Club Auto-Detector
    const det = shot.clubDetection;
    const calSt = snap.calibrationStats || {};
    // Inferred = relabelled by the session sequence from a nearby confirmed club (engine/clubSequence.js)
    const inferred = !shot.confirmedClub && shot.clubSource === 'inferred' ? (shot.clubInference || {}) : null;
    const confPct = inferred ? Math.round((inferred.confidence || 0) * 100) : (det.confidencePct || 0);
    // on a chip or pitch a low detector confidence says nothing about the shot: no coloured border
    $('box-club').className = shot.isShort ? 'card' : `card sev-${shot.confirmedClub ? 'green' : confPct >= 85 ? 'green' : confPct >= 60 ? 'yellow' : 'red'}`;
    $('club-pred-name').textContent = shot.activeClubLabel;
    $('club-conf-badge').textContent = shot.confirmedClub ? 'CONFIRMED' : inferred ? `INFERRED ${Math.round(confPct)}%` : `${Math.round(confPct)}%`;
    $('club-source-tag').textContent = shot.confirmedClub ? 'VERIFIED' : inferred ? 'INFERRED' : (det.calibrated ? 'CALIBRATED' : 'PRIOR');
    $('club-source-tag').title = inferred
      ? `Inferred ${shot.activeClub} from a nearby shot you confirmed (same club, close in time). Confirm to lock it in, or pick the right club.`
      : '';
    $('club-top3').innerHTML = (det.top3 || []).map((t, i) => `
      <div class="top3-row ${i === 0 ? 'first' : ''}">
        <strong class="mono">${esc(t.club)}</strong>
        <div class="top3-bar"><div class="top3-fill" style="width:${Math.min(100, Number(t.confidencePct) || 0)}%"></div></div>
        <span class="mono muted" style="text-align:right;">${Math.round(Number(t.confidencePct) || 0)}%</span>
      </div>`).join('');
    const btnConfirm = $('btn-confirm-pred');
    const guess = inferred ? shot.activeClub : (det.predictedClub || shot.activeClub);
    btnConfirm.textContent = shot.confirmedClub ? `✓ Confirmed ${shot.confirmedClub}` : `✓ Confirm ${guess}`;
    // a shot that trained nothing and was since set to Full can be confirmed again
    btnConfirm.disabled = Boolean(shot.confirmedClub) && !(!shot.calibrationRecorded && shot.shotTypeSource === 'user' && shot.shotType === 'full');
    btnConfirm.onclick = () => confirmClub(shot.id, guess);
    const btnUnconfirm = $('btn-unconfirm-club');
    if (btnUnconfirm) {
      btnUnconfirm.classList.toggle('hidden', !shot.confirmedClub || !api.unconfirmClub);
      btnUnconfirm.onclick = () => unconfirmClub(shot.id);
    }
    $('btn-sync-gspro').disabled = false;
    $('btn-sync-gspro').onclick = () => syncGsproClub(shot.confirmedClub || guess);
    const chkAuto = $('chk-autoswitch');
    chkAuto.checked = Boolean(snap.calibration?.autoSwitch?.enabled);
    chkAuto.onchange = () => api.updateSettings({ autoSwitch: { enabled: chkAuto.checked } });
    const calClubs = new Set(calSt.calibratedClubs || []);
    $('club-picker-grid').innerHTML = CLUB_ORDER.map((c) => `<button type="button" class="club-chip ${shot.activeClub === c ? 'active' : ''} ${calClubs.has(c) ? 'calibrated' : ''}" data-pick-club="${esc(c)}">${esc(c)}</button>`).join('');
    $('club-picker-grid').querySelectorAll('[data-pick-club]').forEach((b) => { b.onclick = () => confirmClub(shot.id, b.dataset.pickClub); });
    renderShotTypeRow(shot, snap);
    $('cal-exact').textContent = calSt.recentExactPct !== null && calSt.recentExactPct !== undefined ? `${calSt.recentExactPct}%` : '—';
    $('cal-within1').textContent = calSt.recentWithinOnePct !== null && calSt.recentWithinOnePct !== undefined ? `${calSt.recentWithinOnePct}%` : '—';
    $('cal-highconf').textContent = calSt.highConfExactPct !== null && calSt.highConfExactPct !== undefined ? `${calSt.highConfExactPct}%` : '—';
    $('cal-count').textContent = String(calSt.totalConfirmed || 0);
    $('cal-progress-fill').style.width = `${Math.min(100, calSt.recentExactPct || 0)}%`;
    bindHover($('club-why-trigger'), () => `<strong>${esc(det.predictedLabel)}</strong><p style="margin:4px 0 0;">${esc(det.summary || '')}</p>`);

    // Box 3: Delivery & Release (Real-Time 3D PBR Clubhead + D-Plane Studio with SVG fallback)
    const del = shot.delivery;
    const delConf = del.confidence;
    const shot3dKey = `${shot.id || ''}|${shot.activeClub || ''}|${handedness}|${shot.strike?.location || ''}|${shot.strike?.coords?.x ?? ''}|${shot.strike?.coords?.y ?? ''}`;
    const animate3d = shot3dKey !== last3dShotKey;
    last3dShotKey = shot3dKey;
    const can3d = Boolean(window.ShotLabClubhead3D && window.ShotLabClubhead3D.isWebGLAvailable());

    setCardSeverityClass($('box-delivery'), del.severity);
    $('delivery-name').textContent = del.name;
    $('delivery-conf').textContent = (typeof delConf === 'number' && Number.isFinite(delConf) && delConf > 0) ? `${Math.round(delConf * 100)}%` : '—';
    $('delivery-conf').className = `tag tag-${del.severity}`;
    if (!boxShow['box-delivery']) {
      try { deliveryStage3d?.dispose?.(); } catch (_) {}
      deliveryStage3d = null;
    } else if (can3d) {
      if (!deliveryStage3d) {
        deliveryStage3d = window.ShotLabClubhead3D.createDeliveryStage($('dplane-wrap'));
      }
      if (deliveryStage3d) {
        deliveryStage3d.update(shot.metrics, shot.dplane, shot.clubSpec, handedness, { animate: animate3d });
      } else {
        $('dplane-wrap').innerHTML = window.ShotLabSVG.renderDPlaneDiagram(shot.metrics, shot.dplane);
      }
    } else {
      $('dplane-wrap').innerHTML = window.ShotLabSVG.renderDPlaneDiagram(shot.metrics, shot.dplane);
    }
    $('delivery-tagline').textContent = del.tagline;
    $('val-dynloft').textContent = del.estDynamicLoft !== null && del.estDynamicLoft !== undefined ? `${del.estDynamicLoft.toFixed(1)}°` : '—';
    $('val-shaftlean').textContent = del.estShaftLean !== null && del.estShaftLean !== undefined ? `${del.estShaftLean >= 0 ? '+' : ''}${del.estShaftLean.toFixed(1)}°` : '—';
    $('val-spinloft').textContent = del.spinLoft !== null && del.spinLoft !== undefined ? `${del.spinLoft.toFixed(1)}°` : '—';
    $('delivery-cues').innerHTML = `<strong>Focus Cues:</strong> ${(del.cues || []).map((c) => esc(c)).join(' · ')}`;
    $('delivery-cues').classList.toggle('hidden', Boolean(shot.isShort) && !del.cues?.length);
    bindHover($('delivery-why-trigger'), () => `<strong>${esc(del.name)}</strong><ul style="margin:6px 0 0 14px;padding:0;">${(del.evidence || []).map((e) => `<li>${esc(e)}</li>`).join('')}</ul>`);

    // Box 4: Photorealistic 3D Clubface Strike & Ball Contact Studio (with SVG fallback)
    const st = shot.strike;
    const stConf = st.confidence;
    const pot = shot.potential;
    setCardSeverityClass($('box-strike'), st.severity);
    $('strike-label').textContent = st.label;
    $('strike-conf').textContent = (typeof stConf === 'number' && Number.isFinite(stConf) && stConf > 0) ? `${Math.round(stConf * 100)}%` : '—';
    $('strike-conf').className = `tag tag-${st.severity}`;
    if (!boxShow['box-strike']) {
      try { clubfaceStage3d?.dispose?.(); } catch (_) {}
      clubfaceStage3d = null;
    } else if (can3d) {
      if (!clubfaceStage3d) {
        clubfaceStage3d = window.ShotLabClubhead3D.createClubfaceStage($('clubface-wrap'));
      }
      if (clubfaceStage3d) {
        clubfaceStage3d.update(st, shot.clubSpec, handedness, { animate: animate3d });
      } else {
        $('clubface-wrap').innerHTML = window.ShotLabSVG.renderClubfaceMap(st, shot.clubSpec, handedness);
      }
    } else {
      $('clubface-wrap').innerHTML = window.ShotLabSVG.renderClubfaceMap(st, shot.clubSpec, handedness);
    }
    $('pot-actual').textContent = `${Math.round(pot.actualCarryYds)} yds`;
    $('pot-center').textContent = pot.centerStrikeCarryYds ? `${Math.round(pot.centerStrikeCarryYds)} yds` : (shot.isShort ? '—' : 'Need Club Speed');
    $('pot-max').textContent = pot.maxCarryAtSpeedYds ? `${Math.round(pot.maxCarryAtSpeedYds)} yds` : '—';
    $('pot-speed').textContent = window.ShotLabPhysics.formatSpeedCeiling(pot);
    bindHover($('pot-speed-why'), () => esc(window.ShotLabPhysics.SPEED_CEILING_TOOLTIP));
    $('pot-reasons').innerHTML = (pot.reasons || []).map((r) => esc(r)).join(' · ');
    $('pot-reasons').classList.toggle('hidden', !pot.reasons?.length);
    bindHover($('strike-why-trigger'), () => `<strong>${esc(st.label)}</strong><ul style="margin:6px 0 0 14px;padding:0;">${(st.rationale || []).map((r) => `<li>${esc(r)}</li>`).join('')}</ul>`);

    if (isFlow && !isAuxSub && $('prac-flow-stage')) {
      renderFlowStage(snap, studio, mindCue);
    }

    if (((!isAuxSub && activeLabMode === 'coupled' && secVis.coupledMatrix !== false) || isInPresentOverlay('prac-coupled-rail')) && window.ShotLabCharts) {
      const coupledWrap = $('prac-coupled-wrap');
      coupledWrap.innerHTML = window.ShotLabCharts.renderCoupledSignalsGrid(shot.coupledSignals, {
        order: layout.coupledOrder,
        hidden: layout.hiddenCoupled,
      });
      wireSortableGrid(coupledWrap, {
        itemSelector: '.coupled-card[data-coupled-id]',
        getKey: (node) => node.dataset.coupledId,
        onReorder: (fromKey, toKey, after) => {
          const cur = getPracticeLayout();
          savePracticeLayout({ ...cur, coupledOrder: reorderKeys(cur.coupledOrder, fromKey, toKey, after) }, { toast: 'Coupled Matrix order saved' });
        },
      });
    }

    // 15-Metric R/Y/G Scorecard with top-right Goal measurements, drag-and-drop & ? buttons
    const sc = shot.scorecard;
    $('scorecard-tier-label').textContent = `${sc.tierLabel} · ${shot.activeClubLabel}`;
    $('sum-green').textContent = `${sc.counts.green} Green`;
    $('sum-yellow').textContent = `${sc.counts.yellow} Yellow`;
    $('sum-red').textContent = `${sc.counts.red} Red`;
    $('overall-score-num').textContent = sc.score != null ? String(sc.score) : '—';
    $('overall-score-num').style.color = window.ShotLabSVG.gradeColor(sc.overallGrade);

    const dq = shot.dataQuality;
    const dqEl = $('data-quality-note');
    if (dq && !dq.clubRead) {
      const dqClean = String(dq.note || '').replace(/^No club read\s*(?:\([^)]*\))?:\s*/i, '');
      dqEl.classList.remove('hidden');
      dqEl.innerHTML = `<strong>No club read (sticker missed):</strong> ${esc(dqClean)}`;
    } else {
      dqEl.classList.add('hidden');
    }

    const hiddenMetricsSet = new Set(layout.hiddenMetrics || []);
    const isAlmostMode = (shot.practiceMode || snap.settings?.practiceMode) === 'almost';
    const rank = new Map((layout.metricOrder || DEFAULT_PRACTICE_LAYOUT.metricOrder).map((k, idx) => [k, idx]));
    const byLayoutOrder = (a, b) => (rank.has(a.key) ? rank.get(a.key) : 99) - (rank.has(b.key) ? rank.get(b.key) : 99);
    const visibleCards = (sc.cards || []).filter((c) => c && !hiddenMetricsSet.has(c.key));
    const orderedCards = isAlmostMode
      ? [
          ...visibleCards.filter((c) => c.source !== 'foam_na').sort(byLayoutOrder),
          ...visibleCards.filter((c) => c.source === 'foam_na').sort(byLayoutOrder),
        ]
      : visibleCards.slice().sort(byLayoutOrder);

    const metricsGrid = $('metrics-grid');
    if (!orderedCards.length) {
      metricsGrid.innerHTML = '<div class="sub-well muted" style="grid-column:1 / -1;">All priority metric tiles are hidden — click <strong>⚙ Choose Tiles</strong> to enable the ones you want.</div>';
    } else {
      metricsGrid.innerHTML = orderedCards.map((c) => {
        const goalPill = formatMetricGoalPill(c);
        const footLeft = formatMetricFootLeft(c, goalPill);
        return `
        <div class="metric-tile grade-${esc(c.grade)}" draggable="true" data-metric-key="${esc(c.key)}">
          <div class="mt-top">
            <div class="flex-row" style="gap:4px;min-width:0;flex-wrap:nowrap;">
              <span class="drag-grip" title="Drag to reorder" aria-hidden="true">⋮⋮</span>
              <span class="mt-label" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(c.label)}</span>
              <button type="button" class="q-btn" data-metric-help="${esc(c.helpKey || c.key)}" aria-label="Explain ${esc(c.label)}">?</button>
            </div>
            ${goalPill ? `<span class="goal-delta sev-pill-${esc(c.grade)}" title="Target goal">${esc(goalPill)}</span>` : ''}
          </div>
          <div class="mt-value">${esc(c.value)}<span class="mt-unit">${esc(c.unit)}</span></div>
          <div class="mt-foot"><span>${esc(footLeft)}</span><span>${esc(c.source)}</span></div>
        </div>`;
      }).join('');
    }
    wireSortableGrid(metricsGrid, {
      itemSelector: '.metric-tile[data-metric-key]',
      getKey: (node) => node.dataset.metricKey,
      onReorder: (fromKey, toKey, after) => {
        const cur = getPracticeLayout();
        savePracticeLayout({ ...cur, metricOrder: reorderKeys(cur.metricOrder, fromKey, toKey, after) }, { toast: 'Metric tile order saved' });
      },
    });

    // Fault Coach (Best Guesses -> Feels to Try -> Drills Hub Fixes)
    const fc = shot.faultCoach || {};
    const fcDrills = Array.isArray(fc.recommendedDrills) ? fc.recommendedDrills : [];
    $('prac-fault-coach').innerHTML = `
      <div class="head-row">
        <div>
          <span class="kicker">Root-Cause Fault Coach &middot; Anti-Feel-Cycling Safe</span>
          <h3>Likely Fault Reasons &rarr; Feels to Try &rarr; Drills Hub</h3>
        </div>
        <span class="badge badge-${esc(fc.severity === 'green' ? 'green' : fc.severity === 'red' ? 'red' : fc.severity === 'neutral' ? 'cyan' : 'yellow')}">${esc(fc.headline || 'Diagnostics')}</span>
      </div>
      <div class="grid-3">
        <div class="sub-well">
          <span class="kicker" style="color:var(--red-hi);">1. Best Guesses (Why It Happened)</span>
          ${(fc.likelyCauses || []).map((c) => `<div style="margin-top:6px;font-size:11.5px;">&bull; ${esc(c)}</div>`).join('')}
        </div>
        <div class="sub-well">
          <span class="kicker" style="color:var(--yellow);">2. Feels to Try / Park</span>
          ${(fc.feelsToTry || []).map((f) => `
            <div class="flex-row" style="justify-content:space-between;margin-top:6px;flex-wrap:nowrap;">
              <span style="font-size:11.5px;">&ldquo;${esc(f.cue)}&rdquo;</span>
              <button type="button" class="btn btn-xs btn-amber" data-park-feel="${esc(f.cue)}">🅿 Park</button>
            </div>`).join('')}
        </div>
        <div class="sub-well">
          <span class="kicker" style="color:var(--cyan);">3. Matched Drills Hub Fixes</span>
          ${fcDrills.length ? fcDrills.map((d) => `
            <div class="flex-row" style="justify-content:space-between;margin-top:6px;">
              <div><strong>${esc(d.title)}</strong><div class="dim" style="font-size:10px;">${esc(d.keyFeel || d.focus || '')}</div></div>
              <button type="button" class="btn btn-xs btn-cyan" data-open-drill="${esc(d.id)}">Open →</button>
            </div>`).join('') : '<div class="muted" style="margin-top:6px;font-size:11px;">Keep locking in this tempo — open Drills [D] anytime.</div>'}
        </div>
      </div>`;

    $('prac-fault-coach').querySelectorAll('[data-park-feel]').forEach((b) => {
      b.onclick = async () => {
        const cur = Array.isArray(studio.parkedIdeas) ? studio.parkedIdeas : [];
        await api.updateStudioState({ parkedIdeas: [{ id: `pk_${Date.now()}`, text: b.dataset.parkFeel, ts: localDateISO() }, ...cur] });
        showToast('Parked feel into Plan Parking Lot!');
      };
    });
    $('prac-fault-coach').querySelectorAll('[data-open-drill]').forEach((b) => {
      b.onclick = () => openDrawerWithDrill(b.dataset.openDrill, fc.faultKey || 'all');
    });

    renderHistory(snap);
  }

  function renderFlowStage(snap, studio, mindCue) {
    const stage = $('prac-flow-stage');
    if (!stage) return;
    const fc = studio.flowConfig || {};
    const batchSize = fc.batchSize || 5;
    const shot = snap?.currentShot || null;
    const shotsN = flowSession.batchShots.length;
    const batchReady = fc.batchEnabled && (shotsN >= batchSize || flowSession.batchRevealed) && shotsN > 0;
    const feelDoneEntries = Object.values(flowSession.feelCalls);
    const feelMatches = feelDoneEntries.filter((e) => e.matched).length;
    const procPct = flowSession.processTotal ? Math.round((flowSession.processCommitted / flowSession.processTotal) * 100) : null;

    let batchHtml = '';
    if (fc.batchEnabled) {
      if (batchReady) {
        const bList = flowSession.batchShots;
        const fullSwings = bList.filter((s) => !s.isShort); // carry and solid rate are full-swing numbers
        const carries = fullSwings.map((s) => s.metrics?.effectiveCarry).filter((v) => typeof v === 'number' && Number.isFinite(v) && v > 0);
        const avgCarryTxt = carries.length ? `${Math.round(carries.reduce((a, b) => a + b, 0) / carries.length)}y` : '—';
        const offs = bList.map((s) => s.flight?.offlineYds).filter((v) => typeof v === 'number' && Number.isFinite(v));
        const avgOff = offs.length ? offs.reduce((a, b) => a + b, 0) / offs.length : null;
        const widthY = offs.length >= 2 ? Math.round(Math.max(...offs) - Math.min(...offs)) : 0;
        const offTxt = avgOff !== null
          ? `${Math.abs(avgOff) < 0.05 ? 'Center (0.0y)' : `${Math.abs(avgOff).toFixed(1)}y ${avgOff < 0 ? 'L' : 'R'}`}${offs.length >= 2 ? ` (${widthY}y span)` : ''}`
          : '—';
        const sgs = bList.map((s) => s.strokesGained?.sg).filter((v) => typeof v === 'number' && Number.isFinite(v));
        const avgSg = sgs.length ? sgs.reduce((a, b) => a + b, 0) / sgs.length : null;
        const solidN = fullSwings.filter((s) => s.delivery?.severity === 'green' || (s.scorecard?.score || 0) >= 80).length;
        batchHtml = `
          <div class="sub-well mt-8" style="border-color:var(--green-bd);background:rgba(16,242,150,0.06);">
            <div class="head-row" style="margin-bottom:6px;">
              <div><span class="kicker" style="color:var(--green);">WINSTEIN &amp; SCHMIDT BATCHED SUMMARY (${bList.length} SHOTS)</span><h4 style="margin:0;color:#fff;">${batchSize}-Shot Dispersion &amp; Delivery Digest</h4></div>
              <button type="button" class="btn btn-xs btn-emerald" id="flow-btn-next-batch">Start Next ${batchSize}-Shot Batch →</button>
            </div>
            <div class="grid-4" style="gap:8px;">
              <div class="sub-well"><span class="kicker">Avg Carry</span><strong class="mono">${avgCarryTxt}</strong></div>
              <div class="sub-well"><span class="kicker">Avg Offline / Spread</span><strong class="mono">${offTxt}</strong></div>
              <div class="sub-well"><span class="kicker">Solid / Pure Rate</span><strong class="mono">${fullSwings.length ? `${Math.round((solidN / fullSwings.length) * 100)}%` : '—'}</strong></div>
              <div class="sub-well"><span class="kicker">Avg SG</span><strong class="mono" style="color:${sgCol(avgSg)};">${fmtSg(avgSg, { prefix: '' })}</strong></div>
            </div>
          </div>`;
      } else {
        batchHtml = `
          <div class="sub-well mt-8 flex-row" style="justify-content:space-between;">
            <div>
              <strong>Batch Mode Active:</strong> Shot ${shotsN} / ${batchSize} — numbers muted so your PFC stays quiet.
            </div>
            ${shotsN > 0 ? `<button type="button" class="btn btn-xs btn-cyan" id="flow-btn-reveal-batch">Reveal Summary Early (${shotsN})</button>` : ''}
          </div>`;
      }
    }

    let feelCallHtml = '';
    if (fc.feelVsReal && shot) {
      const existing = flowSession.feelCalls[shot.id];
      const rawLoc = String(shot.strike?.location || '').toLowerCase();
      const strikeMeasurable = Boolean(shot.strike && rawLoc && !['foam_na', 'unknown', 'off_center', 'high'].includes(rawLoc) && (shot.strike.confidence || 0) > 0);
      if (existing) {
        feelCallHtml = `
          <div class="sub-well mt-8 flex-row" style="justify-content:space-between;border-color:${existing.matched ? 'var(--green-bd)' : 'var(--yellow-bd)'};">
            <span><strong>Feel-vs-Real (${esc(shot.activeClub)}):</strong> Felt <strong style="color:var(--cyan);">${esc(existing.guess)}</strong> &rarr; Launch Pro Actual: <strong style="color:#fff;">${esc(existing.actual)}</strong> (${existing.matched ? '✓ Match' : 'Adjust Feel'})</span>
            <span class="badge badge-cyan">Accuracy: ${feelMatches}/${feelDoneEntries.length} (${Math.round((feelMatches / feelDoneEntries.length) * 100)}%)</span>
          </div>`;
      } else if (!strikeMeasurable) {
        feelCallHtml = `
          <div class="sub-well mt-8 muted" style="font-size:11.5px;">
            <strong>Feel-vs-Real Paused (${esc(shot.activeClub)}):</strong> Strike location isn&apos;t measurable on this shot (${esc(shot.strike?.label || 'No club read / Quiet Mode')}).
          </div>`;
      } else {
        feelCallHtml = `
          <div class="sub-well mt-8" style="border-color:var(--cyan-bd);">
            <div class="flex-row" style="justify-content:space-between;">
              <span><strong>Feel-vs-Real Strike Call:</strong> From vibration in your fingers, where did that strike land before checking data?</span>
              <div class="flex-row" style="gap:5px;">
                ${['toe', 'center', 'heel', 'fat', 'thin'].map((loc) => `<button type="button" class="btn btn-xs btn-cyan" data-flow-guess="${loc}">${loc.toUpperCase()}</button>`).join('')}
              </div>
            </div>
          </div>`;
      }
    }

    const audio = window.ShotLabAudio;
    const bRun = Boolean(audio?.isBreathPacerRunning?.());
    const bt = flowSession.breathTick;
    stage.innerHTML = `
      <div class="head-row" style="margin-bottom:6px;">
        <div>
          <span class="kicker" style="color:var(--cyan);">TRANSIENT HYPOFRONTALITY GUARDRAIL · PLAY BOX ONLY</span>
          <div class="flow-cue-hero">🎯 ${esc(mindCue)}</div>
          <div class="muted" style="font-size:11.5px;">👁 Quiet Eye: lock 1 back-inside dimple through strike · 🧱 Step behind Decision Line after finish</div>
        </div>
        <div class="flex-row">
          <button type="button" class="btn btn-xs ${fc.batchEnabled ? 'btn-emerald' : ''}" id="flow-tog-batch">${fc.batchEnabled ? `📦 ${batchSize}-Shot Batch: ON` : `📦 ${batchSize}-Shot Batch: OFF`}</button>
          <button type="button" class="btn btn-xs ${fc.feelVsReal ? 'btn-cyan' : ''}" id="flow-tog-fvr">${fc.feelVsReal ? '✋ Feel-vs-Real: ON' : '✋ Feel-vs-Real: OFF'}</button>
          <button type="button" class="btn btn-xs ${bRun ? 'btn-amber' : ''}" id="flow-btn-sigh">${bRun && bt ? `${esc(bt.phase)} (${bt.cycle}/${bt.totalCycles})` : '🌬 30s Sigh Reset'}</button>
          <button type="button" class="btn btn-xs" id="flow-btn-checkin">🧠 Log Flow State</button>
        </div>
      </div>
      <div class="flex-row" style="justify-content:space-between;">
        <div class="flex-row" style="gap:6px;">
          <span class="muted" style="font-size:11px;">Memory Box Check:</span>
          <button type="button" class="btn btn-xs btn-emerald" id="flow-proc-yes">✓ Committed</button>
          <button type="button" class="btn btn-xs" id="flow-proc-no">○ Distracted</button>
          <span class="badge badge-cyan">${flowSession.processTotal ? `Process ${flowSession.processCommitted}/${flowSession.processTotal} (${procPct}%)` : 'Process Score Ready'}</span>
        </div>
        ${feelDoneEntries.length ? `<span class="badge badge-green">Sensory Match: ${feelMatches}/${feelDoneEntries.length}</span>` : ''}
      </div>
      ${batchHtml}
      ${feelCallHtml}
    `;

    if ($('flow-tog-batch')) {
      $('flow-tog-batch').onclick = async () => {
        const nextEn = !fc.batchEnabled;
        flowSession.batchShots = [];
        flowSession.batchRevealed = false;
        await api.updateStudioState({ flowConfig: { ...fc, batchEnabled: nextEn } });
        renderPractice(state);
      };
    }
    if ($('flow-tog-fvr')) {
      $('flow-tog-fvr').onclick = async () => {
        await api.updateStudioState({ flowConfig: { ...fc, feelVsReal: !fc.feelVsReal } });
        renderPractice(state);
      };
    }
    if ($('flow-btn-next-batch')) {
      $('flow-btn-next-batch').onclick = () => {
        flowSession.batchShots = [];
        flowSession.batchRevealed = false;
        renderPractice(state);
      };
    }
    if ($('flow-btn-reveal-batch')) {
      $('flow-btn-reveal-batch').onclick = () => {
        flowSession.batchRevealed = true;
        renderPractice(state);
      };
    }
    if ($('flow-btn-sigh')) {
      $('flow-btn-sigh').onclick = () => {
        if (!audio?.startBreathPacer) return;
        if (audio.isBreathPacerRunning?.()) {
          audio.stopBreathPacer((t) => { flowSession.breathTick = t; renderFlowStage(state, studio, mindCue); });
        } else {
          audio.startBreathPacer('sigh', (t) => {
            flowSession.breathTick = t;
            const b = $('flow-btn-sigh');
            if (b) {
              b.textContent = t.running ? `${t.phase} (${t.cycle}/${t.totalCycles})` : '🌬 30s Sigh Reset';
              b.classList.toggle('btn-amber', Boolean(t.running));
            }
          }, { cycles: 3, audio: Boolean(fc.breathAudio) });
        }
      };
    }
    if ($('flow-btn-checkin')) $('flow-btn-checkin').onclick = () => openDialog('dlg-checkin');
    if ($('flow-proc-yes')) {
      $('flow-proc-yes').onclick = () => {
        flowSession.processTotal += 1;
        flowSession.processCommitted += 1;
        renderFlowStage(state, studio, mindCue);
      };
    }
    if ($('flow-proc-no')) {
      $('flow-proc-no').onclick = () => {
        flowSession.processTotal += 1;
        renderFlowStage(state, studio, mindCue);
      };
    }
    stage.querySelectorAll('[data-flow-guess]').forEach((b) => {
      b.onclick = () => {
        if (!shot) return;
        const guess = b.dataset.flowGuess;
        const actual = String(shot.strike?.location || '').toLowerCase();
        const normActual = actual.includes('toe')
          ? 'toe'
          : actual.includes('heel')
            ? 'heel'
            : actual.includes('fat')
              ? 'fat'
              : actual.includes('thin')
                ? 'thin'
                : actual.includes('high')
                  ? 'high_face'
                  : actual.includes('off')
                    ? 'off_center'
                    : 'center';
        flowSession.feelCalls[shot.id] = { guess, actual: normActual, matched: guess === normActual };
        renderFlowStage(state, studio, mindCue);
      };
    });
  }

  function renderHistory(snap) {
    const tape = $('history-tape');
    if (!tape) return;
    const shots = snap.shots || [];
    if (!shots.length) {
      tape.innerHTML = '<div class="muted">No shots in tape yet — hit a ball or click ⚡ Test Shot.</div>';
      return;
    }
    const curId = snap.currentShot?.id;
    const batchHold = activeLabMode === 'flow' && Boolean(snap.settings?.studio?.flowConfig?.batchEnabled) && !flowSession.batchRevealed;
    if (batchHold) {
      tape.innerHTML = shots.slice(0, 30).map((s, idx) => `
        <div class="hist-item ${s.id === curId ? 'selected' : ''}">
          <div>
            <div class="hist-top"><span>${esc(s.activeClub)}${s.confirmedClub ? ' ✓' : (s.clubSource === 'inferred' ? ' <span class="club-inferred-badge" title="Inferred from a nearby confirmed shot">inferred</span>' : '')}</span><span class="mono muted">#${shots.length - idx}</span></div>
            <div class="hist-sub">Muted (Batch Mode)</div>
          </div>
        </div>`).join('');
      return;
    }
    tape.innerHTML = shots.slice(0, 30).map((s) => `
      <div class="hist-item ${s.id === curId ? 'selected' : ''}" data-shot-id="${esc(s.id)}">
        ${window.ShotLabSVG.renderShotShapeIcon(s.shotShape.svgParams, { width: 38, height: 38, compact: true })}
        <div>
          <div class="hist-top"><span>${esc(s.activeClub)}${s.confirmedClub ? ' ✓' : (s.clubSource === 'inferred' ? ' <span class="club-inferred-badge" title="Inferred from a nearby confirmed shot">inferred</span>' : '')}</span><span class="mono">${Math.round(s.metrics.effectiveCarry)}y</span></div>
          <div class="hist-sub">${esc(s.shotShape.shortTag)} · ${esc(s.scorecard.score)}</div>
        </div>
      </div>`).join('');
    tape.querySelectorAll('[data-shot-id]').forEach((el) => {
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      const pick = () => api.selectShot(el.dataset.shotId);
      el.onclick = pick;
      el.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(); } };
    });
  }

  // ==================== 03 REVIEW ====================
  async function loadReviewTab() {
    try {
      const daysVal = Number(reviewFilters.days);
      const data = await api.getReviewData({
        club: reviewFilters.club,
        mode: reviewFilters.mode,
        days: daysVal > 0 ? daysVal : null,
      });
      lastReviewData = data;
      const disp = data?.patterns?.ellipse80 || lastPlanData?.patterns30d?.ellipse80 || null;
      if (disp && challengeStore) {
        if (challengeStore.setDispersionRef) challengeStore.setDispersionRef(disp);
        else challengeStore.setDifficulty(state?.settings?.studio?.challengeDifficulty || 'standard', disp);
      }
      renderReview(data);
    } catch (err) {
      showToast(`Review error: ${err.message || err}`);
    }
  }

  function renderReview(data = lastReviewData) {
    if (!data) return;
    document.querySelectorAll('#rev-days-seg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.days) === Number(reviewFilters.days)));
    document.querySelectorAll('#rev-sub-seg button').forEach((b) => {
      const isActive = b.dataset.sub === activeReviewSub;
      b.classList.toggle('active', isActive);
      b.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
    ['dna', 'decade', 'video', 'trends', 'highlights'].forEach((s) => {
      const el = $(`rev-view-${s}`);
      if (el) el.style.display = s === activeReviewSub ? 'block' : 'none';
    });

    const p = data.patterns || {};
    const trends = data.trends || [];
    const spark = (k, col) => window.ShotLabCharts ? window.ShotLabCharts.renderSparklineSvg(trends.map((t) => t[k]), col) : '';

    $('rev-exec-kpis').innerHTML = [
      { k: 'Sample & Avg Score', v: `${p.avgScore ?? '—'}`, d: `${p.n || 0} swings`, s: spark('avgScore', '#10f296') },
      { k: 'Avg SG / Shot', v: fmtSg(p.avgSg, { prefix: '' }), d: 'vs Active Tier', s: spark('avgSg', '#00e5ff') },
      { k: 'Avg Smash / Carry', v: `${p.averages?.smash?.toFixed(2) ?? '—'}`, d: p.meanCarry != null ? `${Math.round(p.meanCarry)}y mean` : '—', s: spark('avgSmash', '#00e5ff') },
      { k: 'Optimal Cruise Speed', v: p.optimalCruiseMph ? `${p.optimalCruiseMph} mph` : 'Need 5+', d: p.twoWayMiss?.label || '', s: '' },
    ].map((c) => `
      <div class="sub-well" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div><span class="kicker">${esc(c.k)}</span><div class="mono" style="font-size:19px;font-weight:900;color:#fff;">${esc(c.v)}</div><div class="muted" style="font-size:10.5px;">${esc(c.d)}</div></div>
        ${c.s}
      </div>`).join('');

    if (activeReviewSub === 'dna') {
      $('rev-cruise-pill').textContent = p.optimalCruiseMph ? `Cruise: ${p.optimalCruiseMph} mph` : 'Need 5+ Swings';
      $('rev-cruise-svg').innerHTML = window.ShotLabCharts ? window.ShotLabCharts.renderCruiseSpeedSvg(p.cruiseSpeedBuckets || [], p.optimalCruiseMph) : '';
      const tMiss = p.twoWayMiss || {};
      $('rev-miss-pill').textContent = tMiss.label || 'Dispersion Cone';
      $('rev-miss-pill').className = `badge ${tMiss.detected ? 'badge-red' : 'badge-green'}`;

      const attrs = p.rootCauseAttribution || [];
      $('rev-attr-bars').innerHTML = attrs.length
        ? attrs.map((a, idx) => `
          <div class="leak-cost-row">
            <div class="leak-cost-top"><strong>${esc(a.label)}</strong><span class="mono" style="color:${idx === 0 ? 'var(--red-hi)' : 'var(--cyan)'};">${a.impactPct}% Variance Share</span></div>
            <div class="leak-cost-track"><div class="leak-cost-fill" style="width:${a.impactPct}%;background:${idx === 0 ? 'var(--red)' : 'var(--cyan)'};"></div></div>
            <div class="muted" style="font-size:10.5px;margin-top:3px;">${esc(a.detail)}</div>
          </div>`).join('')
        : '<div class="sub-well muted">Hit 3+ shots with club data to rank root-cause contributors.</div>';

      // DELIVERY FAULTS BY COST
      document.querySelectorAll('#rev-leaks-filter-seg button').forEach((b) => b.classList.toggle('active', (b.dataset.lf === 'faults') === reviewFilters.faultsOnly));
      $('rev-fault-leaks').innerHTML = window.ShotLabCharts
        ? window.ShotLabCharts.renderDeliveryFaultsByCost(p.faultLeaks || [], { faultsOnly: reviewFilters.faultsOnly })
        : '';
      $('rev-fault-leaks').querySelectorAll('[data-fault-id]').forEach((row) => {
        const open = () => openDrawerWithDrill(null, row.dataset.faultId || 'all');
        row.onclick = open;
        row.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(); } };
      });

      // A/B Feels Table
      const feels = data.feelComparison || [];
      $('rev-feels-tbody').innerHTML = feels.length
        ? feels.map((f) => `
          <tr>
            <td><strong>${esc(f.feelId ? feelLabelById(f.feelId) : (f.label || 'Baseline'))}</strong></td>
            <td class="num">${esc(f.n)}</td>
            <td class="num">${esc(f.avgScore ?? '—')}</td>
            <td class="num" style="color:${sgCol(f.avgSg)};">${esc(fmtSg(f.avgSg, { prefix: '' }))}</td>
            <td class="num">${f.avgSmash != null ? f.avgSmash.toFixed(2) : '—'}</td>
            <td class="num">${f.avgCarry != null ? `${Math.round(f.avgCarry)}y` : '—'}</td>
            <td class="num">${f.width80Yds != null ? `${Math.round(f.width80Yds)}y` : '—'}</td>
            <td class="num">${f.faultPct != null ? `${f.faultPct}%` : '—'}</td>
          </tr>`).join('')
        : '<tr><td colspan="8" class="muted">Tag shots with an Active Feel in the top bar to compare feels.</td></tr>';
    } else if (activeReviewSub === 'decade') {
      $('pat-disp-title').textContent = `${reviewFilters.club === 'ALL' ? 'All Clubs' : reviewFilters.club} — 80% DECADE Dispersion Cone`;
      $('pat-disp-n').textContent = `${p.n || 0} shots`;
      $('pat-dispersion-svg').innerHTML = window.ShotLabSVG.renderDispersionPlot(p, { width: 460, height: 320 });
      const off = p.meanOffline;
      const cone = p.ellipse80 ? `${Math.round(p.ellipse80.widthYds)}y × ${Math.round(p.ellipse80.depthYds)}y` : '—';
      $('pat-summary-stats').innerHTML = `
        <div class="sub-well"><span class="kicker">Mean Carry</span><strong class="mono" style="font-size:17px;">${p.meanCarry != null ? `${Math.round(p.meanCarry)}y` : '—'}</strong></div>
        <div class="sub-well"><span class="kicker">Mean Offline</span><strong class="mono" style="font-size:17px;">${typeof off === 'number' ? `${Math.abs(off).toFixed(1)}y ${off < 0 ? 'L' : 'R'}` : '—'}</strong></div>
        <div class="sub-well"><span class="kicker">80% Corridor</span><strong class="mono" style="font-size:17px;">${cone}</strong></div>
        <div class="sub-well"><span class="kicker">Avg SG / Score</span><strong class="mono" style="font-size:17px;color:${sgCol(p.avgSg)};">${fmtSg(p.avgSg, { prefix: '' })} / ${p.avgScore ?? '—'}</strong></div>`;
      $('pat-decade-advice').textContent = p.decadeAdvice || 'Record 5+ shots for DECADE aim guidance.';
      const sc = p.strikeCounts || {};
      $('pat-strike-dist').innerHTML = `<span class="kicker">Inferred Face Strike Distribution</span><div class="flex-row mt-8">${Object.entries(sc).map(([k, v]) => `<span class="badge">${esc(k)}: ${v}</span>`).join('') || '<span class="muted">No strikes logged</span>'}</div>`;
    } else if (activeReviewSub === 'video') {
      loadVideoTab();
    } else if (activeReviewSub === 'trends') {
      $('rev-trend-svg').innerHTML = window.ShotLabCharts ? window.ShotLabCharts.renderSmoothSplineSvg(trends, activeTrendMetric, { width: 680, height: 220 }) : '';
      $('rev-sg-cat-svg').innerHTML = window.ShotLabCharts ? window.ShotLabCharts.renderDivergingSgSvg(data.sgByCategory || []) : '';
      const fat = data.fatigue || [];
      const peakBucket = fat.filter((b) => b.n > 0 && b.avgScore != null && b.id !== '71+').sort((a, b) => b.avgScore - a.avgScore)[0];
      const lateBucket = fat.find((b) => (b.id === '71+' || b.id === '46-70') && b.n > 0 && b.avgScore != null);
      const fatBadge = $('rev-fat-badge');
      if (fatBadge) {
        if (peakBucket && lateBucket && peakBucket !== lateBucket) {
          const drop = Math.round(lateBucket.avgScore - peakBucket.avgScore);
          fatBadge.textContent = `${drop >= 0 ? '+' : ''}${drop} pts late`;
          fatBadge.className = `badge ${drop <= -8 ? 'badge-red' : drop < 0 ? 'badge-yellow' : 'badge-green'}`;
        } else {
          fatBadge.textContent = fat.some((b) => b.n > 0) ? 'Tracking Stamina' : 'No Stamina Data';
          fatBadge.className = 'badge';
        }
      }
      $('pat-fatigue-bars').innerHTML = fat.map((b) => `
        <div class="fatigue-row">
          <span class="muted">${esc(b.label)}</span>
          <div class="fatigue-track"><div class="fatigue-fill ${b.n > 0 && b.avgScore != null && b.avgScore < 65 ? 'fat-warn' : ''}" style="width:${b.n > 0 ? Math.min(100, Math.max(8, b.avgScore ?? 50)) : 0}%"></div></div>
          <span class="mono muted">${b.n > 0 ? `Sc ${b.avgScore ?? '—'} (${b.n})` : '0 shots'}</span>
        </div>`).join('');
      if ($('rev-flow-corr') && window.ShotLabCharts?.renderFlowCorrelationHtml) {
        $('rev-flow-corr').innerHTML = window.ShotLabCharts.renderFlowCorrelationHtml(state?.settings?.studio?.flowLogs || []);
      }
      if ($('rev-btn-log-flow')) {
        $('rev-btn-log-flow').onclick = () => openDialog('dlg-checkin');
      }
    } else if (activeReviewSub === 'highlights') {
      const hls = data.highlights || [];
      $('rev-hl-count').textContent = `${hls.length} highlights`;
      $('rev-highlights-grid').innerHTML = hls.length
        ? hls.map((h) => `
          <div class="sub-well">
            <div class="flex-row" style="justify-content:space-between;">
              <strong>${esc(h.club)} · ${h.carryYds != null ? `${Math.round(h.carryYds)}y` : '—'}</strong>
              <span class="badge badge-${h.score >= 85 ? 'green' : 'cyan'}">Sc ${h.score ?? '—'}</span>
            </div>
            <div class="muted" style="font-size:11px;margin-top:4px;">${esc(h.shotShape || '')} · ${esc(h.deliveryName || '')}</div>
            <div class="flex-row mt-8" style="justify-content:space-between;">
              <span class="mono" style="color:${sgCol(h.sgShot)};">${fmtSg(h.sgShot)}</span>
              ${h.isGoTo ? '<span class="badge badge-green">★ My-Go-To</span>' : ''}
            </div>
          </div>`).join('')
        : '<div class="sub-well muted">Record standout shots to populate highlights.</div>';
    }
  }

  // ==================== REAL KINOVEA VIDEO COMPARE ====================
  function buildMediaUrl(row, angle, mediaBaseUrl) {
    if (!row) return null;
    const hasPreResolved = angle === 'dtl'
      ? ('dtlUrl' in row || 'dtl_url' in row)
      : ('foUrl' in row || 'fo_url' in row);
    const direct = angle === 'dtl' ? (row.dtlUrl ?? row.dtl_url) : (row.foUrl ?? row.fo_url);
    if (typeof direct === 'string' && /^http:\/\/127\.0\.0\.1:\d+\//.test(direct)) return direct;
    if (hasPreResolved) return null;
    const clip = angle === 'dtl' ? (row.clipDtl || row.clip_dtl) : (row.clipFo || row.clip_fo);
    if (!clip) return null;
    const base = mediaBaseUrl || `http://127.0.0.1:${state?.obsPort || 8766}/media`;
    const segs = clip.replace(/\\/g, '/').split('/').filter(Boolean);
    const sDate = row.sessionDate || row.session_date || (row.ts ? String(row.ts).slice(0, 10) : null);
    if (sDate && segs[0] !== sDate) segs.unshift(sDate);
    return `${base}/${segs.map(encodeURIComponent).join('/')}`;
  }

  function setVideoSource(vid, missEl, url) {
    if (!vid) return;
    if (url) {
      if (vid.dataset.srcUrl !== url) {
        vid.pause();
        vid.src = url;
        vid.dataset.srcUrl = url;
        vid.load();
      }
      vid.dataset.loaded = '1';
      vid.playbackRate = videoState.playbackRate;
      vid.classList.remove('hidden');
      missEl?.classList.add('hidden');
    } else {
      vid.pause();
      vid.dataset.srcUrl = '';
      vid.dataset.loaded = '0';
      vid.removeAttribute('src');
      vid.classList.add('hidden');
      missEl?.classList.remove('hidden');
    }
  }

  function getActiveVideos() {
    const out = [];
    const dtl = $('vid-player-dtl');
    const fo = $('vid-player-fo');
    const best = $('vid-player-best');
    if (dtl?.dataset.loaded === '1') out.push(dtl);
    if (fo?.dataset.loaded === '1') out.push(fo);
    if ($('chk-sync-best')?.checked && best?.dataset.loaded === '1') out.push(best);
    return out;
  }

  const demoVideoClips = [
    {
      id: 'demo_sw_nipper',
      ts: '2026-11-30T10:15:00Z',
      sessionDate: '2026-11-30',
      club: 'SW',
      score: 94,
      carryYds: 62,
      ballSpeed: 64.2,
      clubSpeed: 54.0,
      smash: 1.19,
      vla: 30.0,
      backSpin: 6900,
      path: 0.4,
      aoa: -4.2,
      estShaftLean: 4.1,
      deliveryName: 'Pure Compression',
      sgShot: 0.24,
      isGoTo: true,
      tags: { wedgeCell: 'SW 9:00', contactTag: 'crisp_nipper', flowRating: 5, note: 'Pure one-hop check' },
      autoContactTag: 'crisp_nipper',
      effectiveContactTag: 'crisp_nipper',
      dtlUrl: null,
      foUrl: null,
    },
    {
      id: 'demo_sw_fat',
      ts: '2026-11-30T10:18:00Z',
      sessionDate: '2026-11-30',
      club: 'SW',
      score: 56,
      carryYds: 58,
      ballSpeed: 59.5,
      clubSpeed: 56.0,
      smash: 1.06,
      vla: 38.0,
      backSpin: 3100,
      path: -2.1,
      aoa: -1.2,
      estShaftLean: -1.4,
      deliveryName: 'Flipping Floater',
      sgShot: -0.32,
      isGoTo: false,
      tags: { wedgeCell: 'SW 9:00', contactTag: 'mat_fat', flowRating: 2, note: 'Fiberbuilt bristle bounce skip' },
      autoContactTag: 'mat_fat',
      effectiveContactTag: 'mat_fat',
      dtlUrl: null,
      foUrl: null,
    },
    {
      id: 'demo_lw_nipper',
      ts: '2026-11-30T10:22:00Z',
      sessionDate: '2026-11-30',
      club: 'LW',
      score: 89,
      carryYds: 38,
      ballSpeed: 46.8,
      clubSpeed: 42.0,
      smash: 1.11,
      vla: 31.2,
      backSpin: 6100,
      path: 0.2,
      aoa: -3.6,
      estShaftLean: 3.4,
      deliveryName: 'Pure Compression',
      sgShot: 0.16,
      isGoTo: false,
      tags: { wedgeCell: 'LW 7:30', contactTag: 'crisp_nipper', flowRating: 4, note: 'Towel gate cleared' },
      autoContactTag: 'crisp_nipper',
      effectiveContactTag: 'crisp_nipper',
      dtlUrl: null,
      foUrl: null,
    },
    {
      id: 'demo_gw_thin',
      ts: '2026-11-30T10:25:00Z',
      sessionDate: '2026-11-30',
      club: 'GW',
      score: 64,
      carryYds: 76,
      ballSpeed: 74.1,
      clubSpeed: 61.5,
      smash: 1.20,
      vla: 16.0,
      backSpin: 3900,
      path: 1.8,
      aoa: -2.0,
      estShaftLean: 2.2,
      deliveryName: 'Low Groove Strike',
      sgShot: -0.18,
      isGoTo: false,
      tags: { wedgeCell: 'GW 9:00', contactTag: 'thin_skull', flowRating: 3, note: 'Caught low groove' },
      autoContactTag: 'thin_skull',
      effectiveContactTag: 'thin_skull',
      dtlUrl: null,
      foUrl: null,
    },
  ];

  function getDemoVideoCompareResponse({ shotId = null, compareShotId = null, club = 'ALL', tagFilter = 'all' } = {}) {
    let list = demoVideoClips.filter((c) => !club || club === 'ALL' || c.club === club);
    if (tagFilter === 'shortgame') {
      list = list.filter((c) => (c.carryYds != null && c.carryYds <= 105) || Boolean(c.tags?.wedgeCell));
    } else if (tagFilter === 'crisp_nipper') {
      list = list.filter((c) => c.effectiveContactTag === 'crisp_nipper');
    } else if (tagFilter === 'mat_fat') {
      list = list.filter((c) => c.effectiveContactTag === 'mat_fat');
    } else if (tagFilter === 'flow_high') {
      list = list.filter((c) => (c.tags?.flowRating || 0) >= 4);
    }
    const cur = (shotId && list.find((c) => c.id === shotId)) || list[0] || null;
    const best = (compareShotId && demoVideoClips.find((c) => c.id === compareShotId))
      || (cur ? demoVideoClips.filter((c) => c.club === cur.club && c.id !== cur.id).sort((a, b) => (b.score ?? -1) - (a.score ?? -1))[0] : null)
      || null;
    return { current: cur, best, recentWithClips: list };
  }

  function renderDemoLaunchSvg(item, angleLabel = 'DTL LAUNCH WINDOW') {
    if (!item) return `<div class="dim">No clip selected.</div>`;
    const vla = Number.isFinite(Number(item.vla)) ? Math.max(8, Math.min(48, Number(item.vla))) : 28;
    const rad = (vla * Math.PI) / 180;
    const x1 = 36;
    const y1 = 128;
    const len = 148;
    const x2 = Math.round(x1 + Math.cos(rad) * len);
    const y2 = Math.round(y1 - Math.sin(rad) * len);
    const coneLen = 152;
    const coneLoX = Math.round(x1 + Math.cos((22 * Math.PI) / 180) * coneLen);
    const coneLoY = Math.round(y1 - Math.sin((22 * Math.PI) / 180) * coneLen);
    const coneHiX = Math.round(x1 + Math.cos((34 * Math.PI) / 180) * coneLen);
    const coneHiY = Math.round(y1 - Math.sin((34 * Math.PI) / 180) * coneLen);
    const spinTxt = item.backSpin != null && Number.isFinite(Number(item.backSpin)) ? String(Math.round(Number(item.backSpin))) : '—';
    const isFat = item.effectiveContactTag === 'mat_fat' || item.effectiveContactTag === 'thin_skull';
    const strokeCol = item.effectiveContactTag === 'crisp_nipper' ? '#10b981' : isFat ? '#fb7185' : '#00e5ff';
    const tagTxt = item.effectiveContactTag === 'crisp_nipper'
      ? 'CRISP NIPPER · ONE-HOP CHECK'
      : item.effectiveContactTag === 'mat_fat'
        ? 'MAT-FAT BOUNCE FLOATER'
        : item.effectiveContactTag === 'thin_skull'
          ? 'LOW-GROOVE THIN'
          : 'STOCK WEDGE WINDOW';
    return `
      <div class="vid-demo-svg-box">
        <span class="kicker" style="margin:0;">${esc(angleLabel)} · SYNTHETIC TELEMETRY</span>
        <svg viewBox="0 0 230 145" width="220" height="135" aria-label="Launch angle preview">
          <line x1="20" y1="${y1}" x2="215" y2="${y1}" stroke="rgba(148,163,184,0.35)" stroke-width="1.5" />
          <path d="M ${x1} ${y1} L ${coneLoX} ${coneLoY} L ${coneHiX} ${coneHiY} Z" fill="rgba(16,185,129,0.12)" stroke="rgba(16,185,129,0.35)" stroke-dasharray="3 3" />
          <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${strokeCol}" stroke-width="3" stroke-linecap="round" />
          <circle cx="${x1}" cy="${y1}" r="5" fill="#fff" />
          <circle cx="${x2}" cy="${y2}" r="4.5" fill="${strokeCol}" />
          <text x="128" y="30" fill="#e2e8f0" font-size="11" font-family="monospace">VLA ${esc(vla.toFixed(1))}°</text>
          <text x="128" y="46" fill="#94a3b8" font-size="10.5" font-family="monospace">${esc(spinTxt)} rpm</text>
          <text x="128" y="62" fill="${strokeCol}" font-size="10.5" font-family="monospace">${esc(Math.round(Number(item.carryYds) || 0))}y carry</text>
        </svg>
        <span class="badge ${item.effectiveContactTag === 'crisp_nipper' ? 'badge-green' : isFat ? 'badge-red' : 'badge-cyan'}">${esc(tagTxt)}</span>
      </div>`;
  }

  async function loadVideoTab() {
    try {
      const opts = {
        shotId: videoState.selectedShotId,
        compareShotId: videoState.compareShotId,
        club: videoState.club,
        tagFilter: videoState.tagFilter || 'all',
      };
      const res = videoState.demoMode
        ? getDemoVideoCompareResponse(opts)
        : await api.getVideoCompare(opts);
      videoState.data = res;
      if ($('vid-tag-filter')) $('vid-tag-filter').value = videoState.tagFilter || 'all';
      $('vid-demo-banner')?.classList.toggle('hidden', !videoState.demoMode);
      const clips = res?.recentWithClips || [];
      const cur = res?.current || clips[0] || null;
      const best = res?.best || null;
      const emptyEl = $('vid-empty-state');
      const zeroEl = $('vid-zero-match');
      const wsEl = $('vid-workspace');
      const isFiltered = (videoState.club && videoState.club !== 'ALL') || (videoState.tagFilter && videoState.tagFilter !== 'all');
      const hasAny = clips.length > 0 || (cur && (cur.dtlUrl || cur.foUrl || cur.clipDtl || cur.clipFo));
      emptyEl?.classList.toggle('hidden', Boolean(hasAny || isFiltered));
      zeroEl?.classList.toggle('hidden', Boolean(hasAny || !isFiltered));
      wsEl?.classList.toggle('hidden', !hasAny);
      if (!hasAny) {
        setVideoSource($('vid-player-dtl'), $('vid-dtl-missing'), null);
        setVideoSource($('vid-player-fo'), $('vid-fo-missing'), null);
        setVideoSource($('vid-player-best'), $('vid-best-missing'), null);
        if ($('vid-tag-bar')) $('vid-tag-bar').style.display = 'none';
        if ($('vid-time-readout')) $('vid-time-readout').textContent = '0.00s';
        if ($('btn-vid-play')) $('btn-vid-play').textContent = '▶ Play Synced';
        $('btn-promote-goto').disabled = true;
        return;
      }
      if (cur) videoState.selectedShotId = cur.id;
      $('vid-list-count').textContent = String(clips.length);
      const formatContactLbl = (tag) => (tag === 'crisp_nipper' ? 'Crisp Nipper' : tag === 'mat_fat' ? 'Mat-Fat Bounce' : tag === 'thin_skull' ? 'Thin Groove' : tag === 'stock' ? 'Stock Pitch' : '');
      $('vid-clips-list').innerHTML = clips.map((c) => {
        const ct = c.effectiveContactTag || '';
        const ctClass = ct === 'crisp_nipper' ? 'crisp' : (ct === 'mat_fat' || ct === 'thin_skull') ? 'fat' : '';
        const ctBadge = ct ? `<span class="vid-tag-pill ${ctClass}">${esc(formatContactLbl(ct))}</span>` : '';
        const wmBadge = c.tags?.wedgeCell ? `<span class="vid-tag-pill">${esc(c.tags.wedgeCell)}</span>` : '';
        const flBadge = c.tags?.flowRating ? `<span class="vid-tag-pill">Flow ${c.tags.flowRating}/5</span>` : '';
        return `
          <button type="button" class="vid-clip-item ${cur && c.id === cur.id ? 'selected' : ''}" data-vc-id="${esc(c.id)}">
            <div class="flex-row" style="justify-content:space-between;"><strong>${esc(c.club)} · ${c.carryYds != null ? `${Math.round(c.carryYds)}y` : '—'}</strong><span class="mono">Sc ${c.score ?? '—'}</span></div>
            <div class="dim mono" style="font-size:10px;">${esc(c.sessionDate || '')} · ${esc(c.deliveryName || '')}</div>
            ${(wmBadge || ctBadge || flBadge) ? `<div style="margin-top:4px;">${wmBadge}${ctBadge}${flBadge}</div>` : ''}
          </button>`;
      }).join('');
      $('vid-clips-list').querySelectorAll('[data-vc-id]').forEach((b) => {
        b.onclick = () => { videoState.selectedShotId = b.dataset.vcId; videoState.compareShotId = null; loadVideoTab(); };
      });

      const tagBar = $('vid-tag-bar');
      if (tagBar && cur) {
        tagBar.style.display = 'block';
        const matrixCells = (state?.settings?.studio?.wedgeMatrix || []).flatMap((r) => (r.cells || []).map((c) => `${r.club} ${c.arm}`));
        if (cur.tags?.wedgeCell && !matrixCells.includes(cur.tags.wedgeCell)) matrixCells.unshift(cur.tags.wedgeCell);
        const curCell = cur.tags?.wedgeCell || '';
        const curCt = cur.tags?.contactTag || '';
        const curFl = cur.tags?.flowRating ? String(cur.tags.flowRating) : '';
        tagBar.innerHTML = `
          <div class="flex-row" style="justify-content:space-between;flex-wrap:wrap;gap:8px;">
            <span class="kicker" style="margin:0;">CLIP TAGS${cur.autoContactTag ? ` · AUTO: ${esc(formatContactLbl(cur.autoContactTag))}` : ''}</span>
            <div class="flex-row" style="gap:6px;flex-wrap:wrap;">
              <select id="vid-tag-cell" aria-label="Wedge clock cell tag">
                <option value="">Wedge Cell (None)</option>
                ${matrixCells.map((lbl) => `<option value="${esc(lbl)}" ${curCell === lbl ? 'selected' : ''}>${esc(lbl)}</option>`).join('')}
              </select>
              <select id="vid-tag-contact" aria-label="Short-game contact tag">
                <option value="">Contact: Auto</option>
                <option value="crisp_nipper" ${curCt === 'crisp_nipper' ? 'selected' : ''}>Crisp Nipper</option>
                <option value="mat_fat" ${curCt === 'mat_fat' ? 'selected' : ''}>Mat-Fat Bounce</option>
                <option value="thin_skull" ${curCt === 'thin_skull' ? 'selected' : ''}>Thin Groove</option>
                <option value="stock" ${curCt === 'stock' ? 'selected' : ''}>Stock Pitch</option>
              </select>
              <select id="vid-tag-flow" aria-label="Flow state tag">
                <option value="">Flow Rating</option>
                ${[5, 4, 3, 2, 1].map((n) => `<option value="${n}" ${curFl === String(n) ? 'selected' : ''}>Flow ${n}/5</option>`).join('')}
              </select>
              <input type="text" id="vid-tag-note" value="${esc(cur.tags?.note || '')}" placeholder="Note..." style="width:130px;" aria-label="Clip note" />
              <button type="button" class="btn btn-xs btn-cyan" id="btn-save-vid-tag">Save Tag</button>
            </div>
          </div>
        `;
        $('btn-save-vid-tag').onclick = async () => {
          const nextTags = {
            wedgeCell: $('vid-tag-cell')?.value || null,
            contactTag: $('vid-tag-contact')?.value || null,
            flowRating: $('vid-tag-flow')?.value ? Number($('vid-tag-flow').value) : null,
            note: ($('vid-tag-note')?.value || '').trim() || null,
          };
          if (videoState.demoMode) {
            const targetDemo = demoVideoClips.find((c) => c.id === cur.id);
            if (targetDemo) {
              targetDemo.tags = nextTags;
              targetDemo.effectiveContactTag = nextTags.contactTag || targetDemo.autoContactTag || null;
            }
          } else if (api.updateShotTags) {
            await api.updateShotTags(cur.id, nextTags);
          }
          if (videoState.tagFilter && videoState.tagFilter !== 'all') {
            videoState.selectedShotId = null;
          }
          showToast('Updated clip tags!');
          await loadVideoTab();
        };
      } else if (tagBar) {
        tagBar.style.display = 'none';
      }

      $('vid-dtl-title').textContent = cur ? `${cur.club} · ${Math.round(cur.carryYds || 0)}y · ${cur.deliveryName || ''}` : '—';
      $('vid-fo-title').textContent = $('vid-dtl-title').textContent;
      const dtlUrl = buildMediaUrl(cur, 'dtl');
      const foUrl = buildMediaUrl(cur, 'fo');
      const bestUrl = buildMediaUrl(best, 'dtl') || buildMediaUrl(best, 'fo');
      setVideoSource($('vid-player-dtl'), $('vid-dtl-missing'), dtlUrl);
      setVideoSource($('vid-player-fo'), $('vid-fo-missing'), foUrl);
      setVideoSource($('vid-player-best'), $('vid-best-missing'), bestUrl);
      if ($('vid-dtl-missing')) {
        $('vid-dtl-missing').innerHTML = (videoState.demoMode && !dtlUrl && cur)
          ? renderDemoLaunchSvg(cur, 'DEMO · DTL WINDOW')
          : 'No DTL clip linked.';
      }
      if ($('vid-fo-missing')) {
        $('vid-fo-missing').innerHTML = (videoState.demoMode && !foUrl && cur)
          ? renderDemoLaunchSvg(cur, 'DEMO · CONTACT & SPIN')
          : 'No FO clip linked.';
      }
      if ($('vid-best-missing')) {
        $('vid-best-missing').innerHTML = (videoState.demoMode && !bestUrl && best)
          ? renderDemoLaunchSvg(best, videoState.compareShotId ? 'COMPARE CLIP' : 'BENCHMARK CLIP')
          : 'No Personal Best clip available yet.';
      }
      if ($('vid-time-readout')) $('vid-time-readout').textContent = '0.00s';
      if ($('btn-vid-play')) $('btn-vid-play').textContent = '▶ Play Synced';
      $('vid-best-headline').textContent = best
        ? `vs ${videoState.compareShotId ? 'Comparison Clip' : 'Personal Best'} (${best.sessionDate || ''}${best.isGoTo ? ' ★ Go-To' : ''})`
        : 'Personal Best Comparison';
      if ($('vid-compare-col-hdr')) {
        $('vid-compare-col-hdr').textContent = videoState.compareShotId ? 'Compare' : 'Best';
      }
      $('vid-best-meta').textContent = best ? `Compare: ${best.club || ''} ${Math.round(best.carryYds || 0)}y · Sc ${best.score ?? '—'}` : 'No Comparison clip linked yet.';
      $('btn-promote-goto').disabled = !cur || videoState.demoMode;

      const fmtDeltaCell = (val, dec, signed) => {
        if (typeof val !== 'number' || !Number.isFinite(val)) return '—';
        return `${signed && val > 0 ? '+' : ''}${val.toFixed(dec)}`;
      };
      const deltaRows = [
        ['Carry', cur?.carryYds, best?.carryYds, 'y', 1, false],
        ['Ball Speed', cur?.ballSpeed, best?.ballSpeed, ' mph', 1, false],
        ['VLA', cur?.vla, best?.vla, '°', 1, false],
        ['Backspin', cur?.backSpin, best?.backSpin, ' rpm', 0, false],
        ['Smash', cur?.smash, best?.smash, '', 2, false],
        ['Path', cur?.path, best?.path, '°', 1, true],
        ['AoA', cur?.aoa, best?.aoa, '°', 1, true],
        ['SG', cur?.sgShot, best?.sgShot, '', 2, true],
      ];
      $('vid-delta-tbody').innerHTML = deltaRows.map(([lbl, cv, bv, u, dec, signed]) => {
        const hasBoth = typeof cv === 'number' && Number.isFinite(cv) && typeof bv === 'number' && Number.isFinite(bv);
        const diff = hasBoth ? (cv - bv).toFixed(dec) : '—';
        const cStr = typeof cv === 'number' && Number.isFinite(cv) ? `${fmtDeltaCell(cv, dec, signed)}${u}` : '—';
        const bStr = typeof bv === 'number' && Number.isFinite(bv) ? `${fmtDeltaCell(bv, dec, signed)}${u}` : '—';
        return `<tr><td><strong>${esc(lbl)}</strong></td><td class="num">${esc(cStr)}</td><td class="num">${esc(bStr)}</td><td class="num">${diff !== '—' ? `${Number(diff) > 0 ? '+' : ''}${diff}${u}` : '—'}</td></tr>`;
      }).join('');
    } catch (err) {
      showToast(`Video error: ${err.message || err}`);
    }
  }

  // ==================== 04 MY BAG (FILTER / SORT / TRIM / DELETE) ====================
  async function loadBagTab() {
    try {
      const daysVal = Number(bagFilters.days);
      const res = await api.getBagGapping({
        mode: bagFilters.mode,
        days: daysVal > 0 ? daysVal : null,
        quality: bagFilters.quality,
        category: bagFilters.category,
        trimOutliers: bagFilters.trimOutliers,
      });
      lastBagClubs = res?.clubs || [];
      lastBagDeletedCount = Number(res?.deletedCount || 0);
      renderBag();
      await loadBagShotsManager();
    } catch (err) {
      showToast(`My Bag error: ${err.message || err}`);
    }
  }

  async function loadBagShotsManager() {
    try {
      const daysVal = Number(bagFilters.days);
      const res = await api.getBagShots({
        club: bagFilters.mgrClub || 'ALL',
        mode: bagFilters.mode,
        days: daysVal > 0 ? daysVal : null,
        quality: bagFilters.quality,
        limit: 150,
      });
      const list = res?.shots || [];
      lastBagDeletedCount = Number(res?.globalDeletedCount ?? lastBagDeletedCount);
      $('bag-del-count').textContent = String(lastBagDeletedCount);
      $('bag-mgr-title').textContent = `${bagFilters.mgrClub === 'ALL' ? 'All Clubs' : bagFilters.mgrClub} Recorded Shots (${list.length} matching)`;
      $('bag-shots-tbody').innerHTML = list.length
        ? list.map((s) => `
          <tr>
            <td class="mono muted">${esc(String(s.ts || '').replace('T', ' ').slice(0, 16))}</td>
            <td><span class="badge badge-cyan">${esc(s.club)}</span></td>
            <td class="num"><strong>${s.carry_yds != null ? `${Math.round(s.carry_yds)}y` : '—'}</strong></td>
            <td class="num">${s.offline_yds != null ? `${Math.abs(s.offline_yds).toFixed(1)}y ${s.offline_yds < 0 ? 'L' : 'R'}` : '—'}</td>
            <td class="num">${s.smash != null ? Number(s.smash).toFixed(2) : '—'}</td>
            <td class="num">${s.back_spin != null ? Math.round(s.back_spin) : '—'}</td>
            <td>${esc(s.shot_shape || '—')} <span class="muted">(${esc(s.delivery_name || '')})</span></td>
            <td class="num" style="color:${sgCol(s.sg_shot)};">${esc(fmtSg(s.sg_shot, { prefix: '' }))}</td>
            <td class="num"><button type="button" class="btn btn-xs btn-danger" data-del-shot="${esc(s.id)}">✕ Delete</button></td>
          </tr>`).join('')
        : '<tr><td colspan="9" class="muted">No shots match current club/day/quality filters.</td></tr>';

      $('bag-shots-tbody').querySelectorAll('[data-del-shot]').forEach((b) => {
        b.onclick = async (ev) => {
          ev.stopPropagation();
          await api.deleteShot(b.dataset.delShot);
          showToast('Deleted shot from SQLite analytics (use Restore Deleted to undo).');
          await loadBagTab();
        };
      });
    } catch (err) {
      showToast(`Shot manager error: ${err.message || err}`);
    }
  }

  function applyWarpCarry(carry) {
    if (typeof carry !== 'number' || !Number.isFinite(carry)) return null;
    const w = bagFilters.warp;
    const windPct = 1 + (w.wind * 0.0085);
    const tempPct = 1 + ((w.temp - 70) * 0.0011);
    const altPct = 1 + (w.alt / 1000) * 0.015;
    const liePct = w.lie === 'rough' ? 0.94 : w.lie === 'flyer' ? 1.06 : 1.0;
    return Math.round(carry * windPct * tempPct * altPct * liePct * 10) / 10;
  }

  function renderBag() {
    document.querySelectorAll('#bag-view-seg button').forEach((b) => b.classList.toggle('active', b.dataset.bview === activeBagView));
    $('bag-warp-view').style.display = activeBagView === 'warp' ? 'block' : 'none';
    $('bag-trim-btn').textContent = `✂ Trim Outliers (±2σ): ${bagFilters.trimOutliers ? 'ON' : 'OFF'}`;
    $('bag-trim-btn').classList.toggle('is-on', bagFilters.trimOutliers);
    $('bag-del-count').textContent = String(lastBagDeletedCount);

    const tracked = lastBagClubs.filter((c) => c.n > 0).length;
    $('bag-summary-pill').textContent = `${tracked} / ${lastBagClubs.length || 14} clubs`;

    const isWarp = activeBagView === 'warp';
    const cols = [
      { key: 'club', label: 'Club', num: false },
      { key: 'n', label: 'N', num: true },
      { key: 'avgCarry', label: isWarp ? 'Warped Carry' : 'Avg Carry', num: true },
      { key: 'ladder', label: 'Carry Ladder', num: false, nosort: true },
      { key: 'gapToNextYds', label: 'Gap Next', num: true },
      { key: 'avgTotal', label: isWarp ? 'Warped Total' : 'Total', num: true },
      { key: 'avgBallSpeed', label: 'Ball Spd', num: true },
      { key: 'avgSmash', label: 'Smash', num: true },
      { key: 'avgSpin', label: 'Spin', num: true },
      { key: 'avgDescent', label: 'Descent', num: true },
      { key: 'stoppingPower', label: 'Stopping', num: false },
      { key: 'width80Yds', label: '80% W', num: true },
      { key: 'avgSg', label: 'Avg SG', num: true },
    ];
    $('bag-thead').innerHTML = `<tr>${cols.map((col) => {
      const isSort = !col.nosort && bagFilters.sortKey === col.key;
      const arrow = isSort ? (bagFilters.sortDir === 'asc' ? ' ▲' : ' ▼') : '';
      return `<th class="${col.num ? 'num' : ''} ${isSort ? 'sort-active' : ''}" ${col.nosort ? '' : `data-sort="${col.key}" role="button" tabindex="0"`}>${esc(col.label)}${arrow}</th>`;
    }).join('')}</tr>`;
    $('bag-thead').querySelectorAll('[data-sort]').forEach((th) => {
      const doSort = () => {
        const k = th.dataset.sort;
        if (bagFilters.sortKey === k) bagFilters.sortDir = bagFilters.sortDir === 'asc' ? 'desc' : 'asc';
        else { bagFilters.sortKey = k; bagFilters.sortDir = k === 'club' ? 'asc' : 'desc'; }
        renderBag();
      };
      th.onclick = doSort;
      th.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); doSort(); } };
    });

    const enriched = lastBagClubs.map((c) => {
      const carryShown = isWarp ? applyWarpCarry(c.avgCarry) : c.avgCarry;
      const totalShown = isWarp
        ? ((typeof c.avgTotal === 'number' && Number.isFinite(c.avgTotal) && typeof c.avgCarry === 'number' && typeof carryShown === 'number')
            ? Math.round((carryShown + (c.avgTotal - c.avgCarry)) * 10) / 10
            : null)
        : c.avgTotal;
      return {
        ...c,
        _carryShown: carryShown,
        _totalShown: totalShown,
        _gapShown: isWarp ? null : c.gapToNextYds,
        _gapAlertShown: isWarp ? null : c.gapAlert,
      };
    });

    if (isWarp) {
      const pop = enriched.filter((c) => c.n >= 2 && typeof c._carryShown === 'number');
      for (let i = 0; i < pop.length - 1; i += 1) {
        const g = Math.round((pop[i]._carryShown - pop[i + 1]._carryShown) * 10) / 10;
        pop[i]._gapShown = g;
        pop[i]._gapAlertShown = g < 7 ? `Overlap (${g}y gap to ${pop[i + 1].club})` : (g > 22 && pop[i].club !== 'DR' ? `Big gap (${g}y to ${pop[i + 1].club})` : null);
      }
    }

    const sortVal = (row, k) => {
      if (k === 'avgCarry') return row._carryShown;
      if (k === 'avgTotal') return row._totalShown;
      if (k === 'gapToNextYds') return row._gapShown;
      if (k === 'stoppingPower') return (!row.stoppingPower || row.stoppingPower === '—') ? null : row.stoppingPower;
      return row[k];
    };
    const sorted = [...enriched].sort((a, b) => {
      if (bagFilters.sortKey === 'club') {
        const diff = CLUB_ORDER.indexOf(a.club) - CLUB_ORDER.indexOf(b.club);
        return bagFilters.sortDir === 'asc' ? diff : -diff;
      }
      const va = sortVal(a, bagFilters.sortKey);
      const vb = sortVal(b, bagFilters.sortKey);
      const aMissing = va === null || va === undefined;
      const bMissing = vb === null || vb === undefined;
      if (aMissing && bMissing) return 0;
      if (aMissing) return 1;
      if (bMissing) return -1;
      if (typeof va === 'string') return bagFilters.sortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
      return bagFilters.sortDir === 'asc' ? (va - vb) : (vb - va);
    });

    const maxCarry = Math.max(240, ...sorted.map((c) => c._carryShown || 0));
    $('bag-tbody').innerHTML = sorted.map((c) => {
      const carryShown = c._carryShown;
      const totalShown = c._totalShown;
      const barPct = carryShown ? Math.max(4, Math.min(100, Math.round((carryShown / maxCarry) * 100))) : 0;
      const barCat = ['DR', '3W', '5W', '4H'].includes(c.club) ? 'cat-wood' : ['PW', 'GW', 'SW', 'LW'].includes(c.club) ? 'cat-wedge' : '';
      const gapShown = c._gapShown;
      const gapAlert = c._gapAlertShown;
      const gapBadge = gapAlert
        ? `<span class="badge badge-${/overlap/i.test(gapAlert) ? 'red' : 'yellow'}">${esc(gapAlert)}</span>`
        : (gapShown != null ? `<span class="badge badge-green">${gapShown}y</span>` : '—');
      return `
        <tr class="${!c.n ? 'row-empty' : ''} ${c.club === bagFilters.mgrClub ? 'selected-club' : ''}" data-bag-club="${esc(c.club)}" role="button" tabindex="0">
          <td><strong>${esc(c.club)}</strong> <span class="muted">${esc(c.label || '')}</span></td>
          <td class="num">${c.n}${c.outliersTrimmed ? ` <span class="dim">(-${c.outliersTrimmed})</span>` : ''}</td>
          <td class="num"><strong>${carryShown != null ? `${Math.round(carryShown)}y` : '—'}</strong></td>
          <td><div class="gap-bar-wrap"><div class="gap-bar-fill ${barCat}" style="width:${barPct}%"></div></div></td>
          <td class="num">${gapBadge}</td>
          <td class="num">${totalShown != null ? `${Math.round(totalShown)}y` : '—'}</td>
          <td class="num">${c.avgBallSpeed != null ? c.avgBallSpeed.toFixed(1) : '—'}</td>
          <td class="num">${c.avgSmash != null ? c.avgSmash.toFixed(2) : '—'}</td>
          <td class="num">${c.avgSpin != null ? Math.round(c.avgSpin) : '—'}</td>
          <td class="num">${c.avgDescent != null ? `${c.avgDescent.toFixed(1)}°` : '—'}</td>
          <td>${esc(c.stoppingPower || '—')}</td>
          <td class="num">${c.width80Yds != null ? `${Math.round(c.width80Yds)}y` : '—'}</td>
          <td class="num" style="color:${sgCol(c.avgSg)};">${esc(fmtSg(c.avgSg, { prefix: '' }))}</td>
        </tr>`;
    }).join('');
    $('bag-tbody').querySelectorAll('[data-bag-club]').forEach((tr) => {
      const pick = () => {
        bagFilters.mgrClub = tr.dataset.bagClub;
        $('bag-mgr-club').value = bagFilters.mgrClub;
        renderBag();
        loadBagShotsManager();
      };
      tr.onclick = pick;
      tr.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(); } };
    });

    // Wedge Clock Matrix (Editable inline + Live Launch Pro Calibrated VLA / Spin / Spread)
    const matrix = labelLofts(state?.settings?.studio?.wedgeMatrix, state?.settings);
    $('bag-wedge-matrix').innerHTML = matrix.length ? `
      <table class="data-table">
        <thead><tr><th>Wedge</th>${matrix[0].cells.map((c) => `<th class="num">${esc(c.arm)} (${esc(c.pct)})</th>`).join('')}</tr></thead>
        <tbody>${matrix.map((row, rIdx) => `
          <tr><td><strong>${esc(row.label)}</strong></td>${row.cells.map((c, cIdx) => `
            <td class="num">
              <div class="flex-row" style="justify-content:flex-end;gap:4px;flex-wrap:nowrap;">
                <input type="number" class="sg-inline-inp" data-wm-carry="${rIdx}:${cIdx}" min="5" max="200" value="${c.carry}" aria-label="${esc(row.club)} ${esc(c.arm)} carry" />y
                <input type="number" class="sg-inline-inp roll" data-wm-roll="${rIdx}:${cIdx}" min="-15" max="30" value="${c.roll}" aria-label="${esc(row.club)} ${esc(c.arm)} roll" />r
              </div>
              ${(c.vla != null || c.spread != null) ? `<div class="dim mono" style="font-size:9.5px;margin-top:2px;">${c.vla != null ? `${c.vla}°` : ''}${c.spin ? ` · ${c.spin}` : ''}${c.spread != null ? ` · ±${c.spread}y` : ''}${c.n ? ` (${c.n})` : ''}</div>` : ''}
            </td>`).join('')}</tr>`).join('')}
        </tbody>
      </table>` : '';
    $('bag-wedge-matrix').querySelectorAll('[data-wm-carry], [data-wm-roll]').forEach((inp) => {
      inp.onchange = async () => {
        const curMatrix = state?.settings?.studio?.wedgeMatrix || [];
        const isCarry = inp.hasAttribute('data-wm-carry');
        const [rIdx, cIdx] = (inp.getAttribute(isCarry ? 'data-wm-carry' : 'data-wm-roll') || '').split(':').map(Number);
        const val = Math.round(Number(inp.value) || 0);
        const clamped = isCarry ? Math.max(5, Math.min(200, val)) : Math.max(-15, Math.min(30, val));
        inp.value = String(clamped);
        const nextMatrix = curMatrix.map((r, ri) => ri !== rIdx ? r : {
          ...r,
          cells: r.cells.map((c, ci) => ci !== cIdx ? c : {
            ...c,
            carry: isCarry ? clamped : c.carry,
            roll: !isCarry ? clamped : c.roll,
          }),
        });
        const next = await api.updateStudioState({ wedgeMatrix: nextMatrix });
        if (next && typeof next === 'object') state = next;
        renderBagWedgeGapAnalyzer();
        showToast(`Updated ${curMatrix[rIdx]?.club} ${curMatrix[rIdx]?.cells?.[cIdx]?.arm}`);
      };
    });

    renderBagWedgeGapAnalyzer();
  }

  function renderBagWedgeGapAnalyzer() {
    const gapBox = $('bag-wedge-gap-analyzer');
    const matrix = labelLofts(state?.settings?.studio?.wedgeMatrix, state?.settings);
    if (!gapBox || !window.ShotLabShortGame?.analyzeWedgeGaps) return;
    const gap = window.ShotLabShortGame.analyzeWedgeGaps(matrix, lastBagClubs);
    const scoreBadge = gap.coverageScore >= 85 ? 'badge-green' : gap.coverageScore >= 65 ? 'badge-amber' : 'badge-red';
    const anchorWarns = (gap.anchorDiffs || []).filter((a) => !a.aligned);
    gapBox.innerHTML = `
      <div class="sub-well" style="border-color:var(--border-hi);">
        <div class="head-row" style="margin-bottom:4px;">
          <div>
            <span class="kicker">20–110Y SCORING MATRIX HEALTH &amp; DEAD-ZONE ANALYZER</span>
            <strong style="font-size:13px;color:#fff;">Wedge Gap Coverage</strong>
          </div>
          <div class="flex-row" style="gap:6px;">
            <span class="badge ${scoreBadge}">Coverage ${gap.coverageScore}/100</span>
            <span class="badge">${gap.calibratedCount}/${gap.totalCells} Calibrated</span>
          </div>
        </div>
        <div class="gap-strip">
          ${gap.buckets.map((b) => `<div class="gap-pill ${b.count > 0 ? 'covered' : 'empty'}" title="${esc(b.cells.map((x) => `${x.club} ${x.arm}: ${x.carry}y`).join(', ') || 'Uncovered bucket')}"><div>${b.lo}–${b.hi}y</div><strong>${b.count ? `${b.count}×` : '—'}</strong></div>`).join('')}
        </div>
        ${anchorWarns.length ? `<div class="flex-row mt-8" style="gap:6px;flex-wrap:wrap;">${anchorWarns.map((a) => `<span class="badge badge-amber" title="Compare My Bag full wedge avg vs Wedge Card Full swing">${esc(a.note)}</span>`).join('')}</div>` : ''}
        ${gap.deadZones.length ? `<div class="mt-8" style="display:flex;flex-direction:column;gap:4px;">${gap.deadZones.slice(0, 3).map((z) => `
          <div class="flex-row" style="justify-content:space-between;font-size:11.5px;">
            <span><span class="badge badge-${esc(z.severity)}">DEAD ZONE ${z.gapYds}y</span> ${esc(z.recText)}</span>
            <button type="button" class="btn btn-xs btn-emerald" data-gap-cal="${z.to.rIdx}:${z.to.cIdx}">📐 Calibrate ${esc(z.to.club)} ${esc(z.to.arm)} →</button>
          </div>`).join('')}</div>` : '<div class="muted mt-8" style="font-size:11.5px;color:var(--green);">✓ Zero >13y scoring dead zones across your Wedge Card.</div>'}
        ${gap.overlaps.length ? `<div class="muted mt-8" style="font-size:11px;">${gap.overlaps.slice(0, 2).map((o) => `⚠ ${esc(o.recText)}`).join(' · ')}</div>` : ''}
        ${gap.uncalibrated.length ? `
          <div class="flex-row mt-8" style="gap:5px;flex-wrap:wrap;">
            <span class="dim" style="font-size:10.5px;">Uncalibrated slots:</span>
            ${gap.uncalibrated.slice(0, 6).map((u) => `<button type="button" class="badge" data-gap-cal="${u.rIdx}:${u.cIdx}" title="Jump to Launch Pro calibrator">${esc(u.club)} ${esc(u.arm)} (${u.carry > 0 ? `${u.carry}y` : '—'}) →</button>`).join('')}
          </div>` : ''}
      </div>
    `;
    gapBox.querySelectorAll('[data-gap-cal]').forEach((btn) => {
      btn.onclick = () => {
        const [rIdx, cIdx] = (btn.dataset.gapCal || '0:0').split(':').map(Number);
        if (shortGameStore) {
          shortGameStore.state.subTab = 'matrix';
          shortGameStore.state.calClubIdx = Number.isFinite(rIdx) ? rIdx : 0;
          shortGameStore.state.calCellIdx = Number.isFinite(cIdx) ? cIdx : 0;
          shortGameStore.state.calShots = [];
        }
        activePracticeSub = 'shortgame';
        document.querySelectorAll('#prac-sub-seg button').forEach((x) => x.classList.toggle('active', x.dataset.psub === 'shortgame'));
        api.setChallengeState?.(null);
        switchMode('practice');
        renderPractice(state);
        showToast(`Calibrate ${matrix[rIdx]?.club || 'Wedge'} ${matrix[rIdx]?.cells?.[cIdx]?.arm || ''} on Launch Pro!`);
      };
    });
  }

  // ==================== DRILLS DRAWER, MAT GLANCE & MODALS ====================
  function openDrawerWithDrill(drillId = null, faultTag = null) {
    drawerState.open = true;
    const secSel = $('drawer-section-filter');
    const faultSel = $('drawer-fault-filter');
    const modeSel = $('drawer-mode-filter');
    const validOpts = new Set(Array.from(faultSel?.options || []).map((o) => o.value));
    if (faultTag) {
      const nonFaults = new Set(['pure_compression', 'tour_sweep', 'solid_delivery', 'solid_driver', 'neutral_delivery', 'ball_flight_ok', 'no_data', 'unknown']);
      const normalized = nonFaults.has(faultTag) ? 'all' : faultTag;
      drawerState.fault = validOpts.has(normalized) ? normalized : 'all';
      if (faultSel) faultSel.value = drawerState.fault;
      if (!drillId) {
        drawerState.section = 'all';
        if (secSel) secSel.value = 'all';
        drawerState.selectedId = null;
      }
    }
    if (drillId) {
      drawerState.selectedId = drillId;
      const target = (state?.drillsHub?.drills || []).find((d) => d.id === drillId);
      if (target) {
        if (drawerState.section !== 'all' && target.section !== drawerState.section) {
          drawerState.section = 'all';
          if (secSel) secSel.value = 'all';
        }
        if (!matchDrillForFault(target, drawerState.fault)) {
          drawerState.fault = 'all';
          if (faultSel) faultSel.value = 'all';
        }
        if (drawerState.mode !== 'all' && !(target.modes || []).includes(drawerState.mode)) {
          drawerState.mode = 'all';
          if (modeSel) modeSel.value = 'all';
        }
      }
    }
    $('drawer-backdrop').classList.add('open');
    $('drawer-drills').classList.add('open');
    renderDrawer();
  }

  function closeDrawer() {
    drawerState.open = false;
    $('drawer-backdrop').classList.remove('open');
    $('drawer-drills').classList.remove('open');
  }

  function renderDrawer() {
    const all = state?.drillsHub?.drills || [];
    const secSel = $('drawer-section-filter');
    if (secSel) {
      const secs = Array.from(new Set(all.map((d) => d.section).filter(Boolean)));
      const sig = secs.join('|');
      if (secSel.dataset.sig !== sig) {
        secSel.dataset.sig = sig;
        secSel.innerHTML = '<option value="all">All Adult Sections</option>' + secs.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
      }
      secSel.value = drawerState.section || 'all';
    }
    if ($('drawer-fault-filter')) $('drawer-fault-filter').value = drawerState.fault || 'all';
    if ($('drawer-mode-filter')) $('drawer-mode-filter').value = drawerState.mode || 'all';
    const list = all.filter((d) =>
      (drawerState.section === 'all' ? !d.isKidsZone : d.section === drawerState.section) &&
      matchDrillForFault(d, drawerState.fault) &&
      (drawerState.mode === 'all' || (d.modes || []).includes(drawerState.mode))
    );
    const active = list.find((d) => d.id === drawerState.selectedId) || list[0] || null;
    drawerState.selectedId = active ? active.id : null;
    $('drawer-list').innerHTML = list.length
      ? list.map((d) => `<button type="button" class="vid-clip-item ${active && d.id === active.id ? 'selected' : ''}" data-did="${esc(d.id)}" style="width:100%;margin-bottom:6px;"><strong style="color:#fff;">${esc(d.title)}</strong><div class="muted" style="font-size:11px;">${esc(d.section ? `${d.section} · ` : '')}${esc(d.keyFeel || d.focus || '')}</div></button>`).join('')
      : '<div class="muted">No drills match the selected section/fault/mode filter.</div>';
    $('drawer-list').querySelectorAll('[data-did]').forEach((b) => {
      b.onclick = () => { drawerState.selectedId = b.dataset.did; renderDrawer(); };
    });
    if (active) {
      const steps = Array.isArray(active.instructions) ? active.instructions : [];
      $('drawer-detail').innerHTML = `
        <div class="flex-row" style="justify-content:space-between;">
          <span class="kicker">${esc(active.section || active.focus || 'Drill Briefing')}</span>
          <span class="badge badge-cyan">${esc([active.duration, active.reps].filter(Boolean).join(' · ') || 'Practice')}</span>
        </div>
        <h3 style="margin:2px 0 6px;color:#fff;">${esc(active.title)}</h3>
        <p style="margin:0 0 6px;"><strong>Feel:</strong> ${esc(active.keyFeel || '—')}</p>
        <p class="muted" style="margin:0 0 8px;font-size:11.5px;">${esc(active.why || '')}</p>
        ${steps.length ? `<ol style="margin:0 0 8px;padding-left:18px;font-size:11px;color:#cbd5e1;line-height:1.45;">${steps.map((s) => `<li style="margin-bottom:3px;">${esc(s)}</li>`).join('')}</ol>` : ''}
        <div class="flex-row" style="justify-content:flex-end;">
          ${active.isKidsZone
            ? `<button type="button" class="btn btn-xs btn-kids" id="drawer-kids-launch-btn">★ Launch in Kids Zone →</button>`
            : `<button type="button" class="btn btn-xs btn-cyan" id="drawer-tag-btn">Tag Active Drill → Practice</button>`}
        </div>`;
      if (active.isKidsZone && $('drawer-kids-launch-btn')) {
        $('drawer-kids-launch-btn').onclick = () => { closeDrawer(); openKidsZone(); };
      } else if ($('drawer-tag-btn')) {
        $('drawer-tag-btn').onclick = async () => {
          missionState = { title: active.title, drillId: active.id, badge: 'DRILL ACTIVE', target: active.keyFeel || 'Stay in target corridor' };
          if (api.setPracticeContext) await api.setPracticeContext({ activeDrillId: active.id });
          closeDrawer();
          switchMode('practice');
          renderPractice(state);
          showToast(`Active drill tagged: ${active.title}`);
        };
      }
    } else {
      $('drawer-detail').innerHTML = '<div class="muted">No Drills Hub entries loaded.</div>';
    }
  }

  function renderMatGlance(snap) {
    if (!matGlanceOpen || !snap) return;
    const studio = snap.settings?.studio || {};
    const flowOn = Boolean(studio.flowConfig?.matGlanceFlow);
    const btnFlow = $('btn-mg-flow');
    if (btnFlow) {
      btnFlow.textContent = flowOn ? '🧠 Flow View: ON' : '🧠 Flow View: OFF';
      btnFlow.classList.toggle('btn-cyan', flowOn);
    }
    const shot = snap.currentShot;
    const pm = (shot && shot.practiceMode) || snap.settings?.practiceMode || 'real';
    $('mg-mode').textContent = pm === 'almost' ? 'Kids Asleep' : pm === 'sore' ? 'Gym-Sore' : 'Real Balls';
    const feelEl = $('mg-feel');
    const fid = (shot && shot.feelId) || snap.settings?.activeFeelId;
    feelEl.classList.toggle('hidden', !fid);
    if (fid) feelEl.textContent = `Feel: ${feelLabelById(fid, snap)}`;
    if (!shot) {
      $('mg-club').textContent = '—';
      $('mg-shape-svg').innerHTML = '';
      $('mg-shape-name').textContent = 'Waiting for Shot';
      $('mg-shape-sub').textContent = 'Hit a ball on Launch Pro or click Test Shot';
      $('mg-score-ring').innerHTML = '';
      $('mg-stats-grid').innerHTML = '';
      $('mg-del-name').textContent = flowOn ? (studio.mindCheckin?.cue || 'Smooth clubhead sweep to target') : '—';
      $('mg-del-cue').textContent = flowOn ? '👁 Quiet Eye: Steady gaze on 1 dimple through impact · Step behind Decision Line after strike' : '—';
      return;
    }
    const m = shot.metrics;
    const sc = shot.scorecard;
    const handedness = snap.settings?.handedness || 'RH';
    $('mg-club').textContent = shot.activeClubLabel || shot.activeClub;
    $('mg-shape-svg').innerHTML = window.ShotLabSVG.renderShotShapeIcon(shot.shotShape.svgParams, { width: 136, height: 136, handedness });
    $('mg-shape-name').textContent = shot.shotShape.name;
    $('mg-shape-sub').textContent = `${Math.abs(shot.flight.offlineYds || 0).toFixed(0)}y ${shot.flight.offlineYds < 0 ? 'L' : 'R'} · Apex ${Math.round(shot.flight.apexFt || 0)} ft`;
    if (flowOn) {
      $('mg-score-ring').innerHTML = '<span class="badge badge-cyan" style="font-size:14px;padding:6px 12px;">PLAY BOX</span>';
      $('mg-stats-grid').innerHTML = '';
      $('mg-del-name').textContent = `🎯 ${studio.mindCheckin?.cue || 'Smooth clubhead sweep to target'}`;
      $('mg-del-cue').textContent = '👁 Quiet Eye: Steady gaze on 1 dimple through impact · Step behind Decision Line after strike';
      return;
    }
    $('mg-score-ring').innerHTML = `<div class="mono" style="font-size:48px;font-weight:900;color:${window.ShotLabSVG.gradeColor(sc.overallGrade)};">${sc.score != null ? sc.score : '—'}</div>`;
    const cards = [
      { lbl: 'CARRY', val: `${Math.round(m.effectiveCarry)}y`, sub: `Total ${Math.round(m.totalYds)}y` },
      { lbl: 'SMASH', val: m.smash != null ? m.smash.toFixed(2) : '—', sub: m.clubSpeed != null ? `CS ${m.clubSpeed.toFixed(1)}` : 'Ball-only' },
      { lbl: 'START LINE', val: m.hla != null ? `${m.hla.toFixed(1)}°` : '—', sub: `Path ${m.path != null ? `${m.path.toFixed(1)}°` : '—'}` },
      { lbl: 'STROKES GAINED', val: fmtSg(shot.strokesGained?.sg, { prefix: '' }), sub: shot.delivery?.name || '' },
    ];
    if (shot.isShort) {
      cards[1] = { lbl: 'OFFLINE', val: `${Math.abs(shot.flight.offlineYds || 0).toFixed(1)}y`, sub: shot.flight.offlineYds < 0 ? 'Left' : 'Right' };
      cards[2].sub = shot.delivery?.name || 'Short shot';
    }
    $('mg-stats-grid').innerHTML = cards.map((c) => `<div class="mg-stat-card"><span class="mg-stat-lbl">${esc(c.lbl)}</span><span class="mg-stat-val">${esc(c.val)}</span><span class="mg-stat-sub">${esc(c.sub)}</span></div>`).join('');
    $('mg-del-name').textContent = shot.delivery.name;
    $('mg-del-cue').textContent = shot.delivery.cues?.[0] || shot.delivery.tagline || '';
  }

  function renderObsModal(snap) {
    const warn = $('obs-server-warning');
    if (snap.obsServerError) {
      warn.classList.remove('hidden');
      warn.textContent = snap.obsServerError;
    } else {
      warn.classList.add('hidden');
    }
    const base = `http://127.0.0.1:${snap.obsPort || 8766}/obs/overlay.html`;
    const widgets = ['hud', 'shape', 'metrics', 'diagnosis', 'compact', 'club', 'tracer', 'dispersion', 'ticker', 'challenge', 'verdict'];
    $('obs-url-list').innerHTML = widgets.map((w) => `
      <div class="cue-item">
        <code class="mono" style="font-size:11px;color:var(--cyan);">${esc(`${base}?widget=${w}`)}</code>
        <button type="button" class="btn btn-xs btn-cyan" data-copy-obs="${esc(`${base}?widget=${w}`)}">Copy</button>
      </div>`).join('');
    $('obs-url-list').querySelectorAll('[data-copy-obs]').forEach((b) => {
      b.onclick = () => {
        if (api.copyText) api.copyText(b.dataset.copyObs);
        else if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copyObs).catch(() => {});
        showToast('Copied OBS URL!');
      };
    });
  }

  function setSettingsTab(tab = 'general') {
    activeSettingsTab = tab === 'layout' ? 'layout' : 'general';
    const genPane = $('settings-pane-general');
    const layPane = $('settings-pane-layout');
    if (genPane) genPane.classList.toggle('hidden', activeSettingsTab !== 'general');
    if (layPane) layPane.classList.toggle('hidden', activeSettingsTab !== 'layout');
    document.querySelectorAll('#settings-tab-seg button').forEach((b) => {
      const isOn = b.dataset.stab === activeSettingsTab;
      b.classList.toggle('active', isOn);
      b.setAttribute('aria-selected', isOn ? 'true' : 'false');
    });
  }

  function openSettingsAtTab(tab = 'general') {
    setSettingsTab(tab);
    openDialog('dlg-settings');
  }

  function renderSettingsLayoutEditor(focusSelector = null) {
    const mount = $('settings-layout-mount');
    if (!mount) return;
    const dlg = $('dlg-settings');
    const prevScroll = dlg ? dlg.scrollTop : 0;
    if (!settingsLayoutDraft) settingsLayoutDraft = sanitizePracticeLayout(getPracticeLayout());
    const d = settingsLayoutDraft;

    const renderGroup = ({ id, title, kicker, defs, orderKey, hiddenKey, compact = false, quickBtns = [] }) => {
      const labelByKey = new Map(defs.map((x) => [x.key, x.label]));
      const hiddenSet = new Set(d[hiddenKey] || []);
      const order = d[orderKey] || defs.map((x) => x.key);
      const shownCount = order.filter((k) => !hiddenSet.has(k)).length;
      return `
        <div class="layout-group">
          <div class="layout-group-head">
            <div class="layout-group-title">
              <div>
                <span class="kicker" style="margin:0;">${esc(kicker)}</span>
                <strong>${esc(title)}</strong>
              </div>
              <span class="badge badge-cyan">${shownCount} / ${defs.length} shown</span>
            </div>
            <div class="flex-row" style="gap:4px;">
              ${quickBtns.map((qb) => `<button type="button" class="btn btn-xs" data-layout-quick="${esc(qb.id)}">${esc(qb.label)}</button>`).join('')}
            </div>
          </div>
          <div class="layout-chip-grid ${compact ? 'is-compact' : ''}" data-layout-sort="${esc(id)}" data-order-key="${esc(orderKey)}">
            ${order.map((k, idx) => {
              const on = !hiddenSet.has(k);
              const lbl = labelByKey.get(k) || k;
              return `
                <div class="layout-chip ${on ? '' : 'is-off'}" draggable="true" data-chip-key="${esc(k)}">
                  <span class="drag-grip" title="Drag to reorder" aria-hidden="true">⋮⋮</span>
                  <label class="layout-chip-toggle">
                    <input type="checkbox" data-focus-id="tog:${esc(hiddenKey)}:${esc(k)}" data-layout-toggle="${esc(hiddenKey)}" data-tile-key="${esc(k)}" ${on ? 'checked' : ''} />
                    <span class="layout-chip-lbl" title="${esc(lbl)}">${esc(lbl)}</span>
                  </label>
                  <span class="layout-chip-moves">
                    <button type="button" class="layout-move-btn" data-focus-id="mv:${esc(orderKey)}:${esc(k)}:-1" data-layout-move="${esc(orderKey)}" data-move-key="${esc(k)}" data-move-dir="-1" aria-label="Move ${esc(lbl)} earlier" title="Move earlier" ${idx === 0 ? 'disabled' : ''}>‹</button>
                    <button type="button" class="layout-move-btn" data-focus-id="mv:${esc(orderKey)}:${esc(k)}:1" data-layout-move="${esc(orderKey)}" data-move-key="${esc(k)}" data-move-dir="1" aria-label="Move ${esc(lbl)} later" title="Move later" ${idx === order.length - 1 ? 'disabled' : ''}>›</button>
                  </span>
                </div>`;
            }).join('')}
          </div>
        </div>`;
    };

    const secHtml = `
      <div class="layout-group">
        <div class="layout-group-head">
          <div class="layout-group-title">
            <div>
              <span class="kicker" style="margin:0;">SHOW / HIDE PRACTICE SECTIONS</span>
              <strong>Dashboard Sections</strong>
            </div>
            <span class="badge badge-cyan">${PRACTICE_SECTION_DEFS.filter((s) => d.sections[s.key] !== false).length} / ${PRACTICE_SECTION_DEFS.length} active</span>
          </div>
        </div>
        <div class="layout-section-grid">
          ${PRACTICE_SECTION_DEFS.map((s) => {
            const on = d.sections[s.key] !== false;
            return `
              <label class="layout-section-pill ${on ? '' : 'is-off'}">
                <input type="checkbox" data-focus-id="sec:${esc(s.key)}" data-layout-section="${esc(s.key)}" ${on ? 'checked' : ''} />
                <span>${esc(s.label)}</span>
              </label>`;
          }).join('')}
        </div>
      </div>`;

    mount.innerHTML = [
      secHtml,
      renderGroup({
        id: 'live',
        title: '4 Broadcast Telemetry Boxes',
        kicker: 'DRAG OR USE ‹ › TO REORDER · CHECK TO SHOW',
        defs: LIVE_BOX_DEFS,
        orderKey: 'liveOrder',
        hiddenKey: 'hiddenLive',
        quickBtns: [{ id: 'live-all', label: 'All 4' }],
      }),
      renderGroup({
        id: 'coupled',
        title: 'Coupled Lab Matrix Cards',
        kicker: 'DRAG OR USE ‹ › TO REORDER · CHECK TO SHOW',
        defs: COUPLED_CARD_DEFS,
        orderKey: 'coupledOrder',
        hiddenKey: 'hiddenCoupled',
        quickBtns: [{ id: 'coupled-all', label: 'All 4' }],
      }),
      renderGroup({
        id: 'kpi',
        title: 'Top Hero KPI Strip',
        kicker: 'DRAG OR USE ‹ › TO REORDER · CHECK TO SHOW',
        defs: KPI_CARD_DEFS,
        orderKey: 'kpiOrder',
        hiddenKey: 'hiddenKpis',
        compact: true,
        quickBtns: [{ id: 'kpi-all', label: 'All 5' }],
      }),
      renderGroup({
        id: 'metrics',
        title: 'Priority Metrics & Target Goals (15 Tiles)',
        kicker: 'DRAG OR USE ‹ › TO REORDER · CHECK TO SHOW',
        defs: METRIC_TILE_DEFS,
        orderKey: 'metricOrder',
        hiddenKey: 'hiddenMetrics',
        compact: true,
        quickBtns: [
          { id: 'metrics-all', label: 'All 15' },
          { id: 'metrics-core8', label: 'Core 8' },
          { id: 'metrics-none', label: 'Clear' },
        ],
      }),
    ].join('');

    mount.querySelectorAll('[data-layout-section]').forEach((cb) => {
      cb.onchange = () => {
        settingsLayoutDraft.sections[cb.dataset.layoutSection] = Boolean(cb.checked);
        renderSettingsLayoutEditor(`sec:${cb.dataset.layoutSection}`);
      };
    });
    mount.querySelectorAll('[data-layout-toggle]').forEach((cb) => {
      cb.onchange = () => {
        const hiddenKey = cb.dataset.layoutToggle;
        const tileKey = cb.dataset.tileKey;
        const curHidden = new Set(settingsLayoutDraft[hiddenKey] || []);
        if (cb.checked) curHidden.delete(tileKey);
        else curHidden.add(tileKey);
        settingsLayoutDraft[hiddenKey] = [...curHidden];
        renderSettingsLayoutEditor(`tog:${hiddenKey}:${tileKey}`);
      };
    });
    mount.querySelectorAll('[data-layout-move]').forEach((btn) => {
      btn.onclick = () => {
        const orderKey = btn.dataset.layoutMove;
        const moveKey = btn.dataset.moveKey;
        const dir = Number(btn.dataset.moveDir) || 0;
        settingsLayoutDraft[orderKey] = moveKeyByStep(settingsLayoutDraft[orderKey], moveKey, dir);
        renderSettingsLayoutEditor(`mv:${orderKey}:${moveKey}:${dir}`);
      };
    });
    mount.querySelectorAll('[data-layout-quick]').forEach((btn) => {
      btn.onclick = () => {
        const action = btn.dataset.layoutQuick;
        if (action === 'live-all') settingsLayoutDraft.hiddenLive = [];
        else if (action === 'coupled-all') settingsLayoutDraft.hiddenCoupled = [];
        else if (action === 'kpi-all') settingsLayoutDraft.hiddenKpis = [];
        else if (action === 'metrics-all') settingsLayoutDraft.hiddenMetrics = [];
        else if (action === 'metrics-none') settingsLayoutDraft.hiddenMetrics = METRIC_TILE_DEFS.map((m) => m.key);
        else if (action === 'metrics-core8') {
          const core = new Set(['carry', 'offline', 'smash', 'ballSpeed', 'aoa', 'path', 'faceToPath', 'backSpin']);
          settingsLayoutDraft.hiddenMetrics = METRIC_TILE_DEFS.map((m) => m.key).filter((k) => !core.has(k));
        }
        renderSettingsLayoutEditor();
      };
    });
    mount.querySelectorAll('[data-layout-sort]').forEach((grid) => {
      const orderKey = grid.dataset.orderKey;
      wireSortableGrid(grid, {
        itemSelector: '.layout-chip[data-chip-key]',
        getKey: (node) => node.dataset.chipKey,
        onReorder: (fromKey, toKey, after) => {
          settingsLayoutDraft[orderKey] = reorderKeys(settingsLayoutDraft[orderKey], fromKey, toKey, after);
          renderSettingsLayoutEditor();
        },
      });
    });

    if (dlg) dlg.scrollTop = prevScroll;
    if (focusSelector) {
      const targetEl = Array.from(mount.querySelectorAll('[data-focus-id]')).find((n) => n.dataset.focusId === focusSelector);
      if (targetEl && !targetEl.disabled) {
        try { targetEl.focus({ preventScroll: true }); } catch (_) { targetEl.focus(); }
      }
    }
  }

  function renderSettingsModal(snap) {
    $('set-driver-speed').value = snap.calibration?.driverSpeedMph || 98;
    $('set-handedness').value = snap.settings?.handedness || 'RH';
    $('set-altitude').value = snap.settings?.altitudeFt || 0;
    $('set-air-temp').value = snap.settings?.airTempF ?? (window.ShotLabPhysics?.AERO_CALIBRATION?.airTempF ?? 80);
    $('set-mat-type').value = snap.settings?.studio?.matType || 'fiberbuilt';
    $('set-autoswitch-conf').value = Math.round(((snap.calibration?.autoSwitch?.minConfidence) || 0.9) * 100);
    $('set-obs-autohide').value = snap.settings?.obsAutoHideSec || 0;
    $('set-impact-sound').checked = Boolean(snap.settings?.impactSound);
    $('set-grade-chime').checked = Boolean(snap.settings?.gradeChime);
    $('set-audio-caddie').checked = Boolean(snap.settings?.audioCaddie);
    const customLofts = snap.calibration?.customLofts || {};
    $('custom-lofts-grid').innerHTML = CLUB_ORDER.map((c) => `
      <label class="sub-well" style="padding:5px 7px;font-size:10.5px;">
        <span class="kicker">${esc(c)}</span>
        <input type="number" data-loft-club="${esc(c)}" step="0.5" placeholder="${DEFAULT_LOFTS[c]}" value="${customLofts[c] ?? ''}" style="width:100%;" />
      </label>`).join('');
    settingsLayoutDraft = sanitizePracticeLayout(getPracticeLayout(snap));
    setSettingsTab(activeSettingsTab);
    renderSettingsLayoutEditor();
  }

  function renderCalModal(snap) {
    const clubs = snap.calibration?.clubs || {};
    $('cal-clubs-badges').innerHTML = CLUB_ORDER.map((c) => {
      const n = clubs[c] ? clubs[c].n : 0;
      return `<span class="badge ${n >= 3 ? 'badge-green' : n > 0 ? 'badge-yellow' : ''}">${esc(c)}: ${n}</span>`;
    }).join('');
  }

  function renderWedgePrintModal() {
    const matrix = labelLofts(state?.settings?.studio?.wedgeMatrix, state?.settings);
    $('wedge-print-body').innerHTML = matrix.length ? `
      <table class="data-table">
        <thead><tr><th>Wedge</th>${matrix[0].cells.map((c) => `<th class="num">${esc(c.arm)} (${esc(c.pct)})</th>`).join('')}</tr></thead>
        <tbody>${matrix.map((r) => `<tr><td><strong>${esc(r.label)}</strong></td>${r.cells.map((c) => `<td class="num"><strong>${c.carry}y</strong> (${c.roll >= 0 ? '+' : ''}${c.roll}y)${c.vla != null ? `<div class="dim" style="font-size:10px;">${c.vla}°${c.spread != null ? ` ±${c.spread}y` : ''}</div>` : ''}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>` : '<div class="sub-well muted">No Wedge Matrix rows calibrated yet. Add wedges in My Bag or Short Game Lab first.</div>';
    if ($('btn-export-wedge-png')) {
      const validRows = window.ShotLabShortGame?.buildPhoneCardRows ? window.ShotLabShortGame.buildPhoneCardRows(matrix) : [];
      $('btn-export-wedge-png').disabled = !validRows.length;
    }
    const phoneCvs = $('wedge-phone-canvas');
    if (phoneCvs && window.ShotLabShortGame?.renderPhoneWedgeCardToCanvas) {
      window.ShotLabShortGame.renderPhoneWedgeCardToCanvas(phoneCvs, matrix, {
        matType: state?.settings?.studio?.matType || 'fiberbuilt',
        dateStr: localDateISO(),
      });
    }
  }

  // ==================== RIG CONTROLS (generic host actions; docs/RIG_ACTIONS.md) ====================
  const rigUi = {
    actions: [], // last non-empty list (kept while the bridge is down so the dialog can show "Reconnecting")
    connected: false,
    health: null,
    view: null, // host component view model (engine/rigView.js buildRigView), or null for the flat list
    pending: new Set(), // action ids with a POST in flight
    confirmId: null,
    helpOpen: false,
    results: {}, // id -> { ok, message, details } from the latest POST (inline errors too)
  };

  function syncRigActions(snap) {
    const list = Array.isArray(snap?.rigActions) ? snap.rigActions : null;
    rigUi.connected = Boolean(snap?.bridgeConnected);
    rigUi.health = snap?.rigHealth || null;
    rigUi.view = snap?.rigView || null;
    if (list && list.length) rigUi.actions = list;
    const show = Boolean(list && list.length);
    const pill = $('pill-rig');
    if (pill) {
      pill.classList.toggle('pill-clickable', show);
      if (show) {
        pill.setAttribute('role', 'button');
        pill.setAttribute('tabindex', '0');
        pill.setAttribute('aria-haspopup', 'dialog');
      } else {
        pill.removeAttribute('role');
        pill.removeAttribute('tabindex');
        pill.removeAttribute('aria-haspopup');
      }
    }
    $('settings-rig-actions-row')?.classList.toggle('hidden', !show);
    if ($('dlg-rig-actions')?.open) {
      if (!show && rigUi.connected) closeDialog('dlg-rig-actions');
      else renderRigActionsDialog();
    }
  }

  function rigResultHtml(res) {
    if (!res || (!res.message && !(res.details && res.details.length))) return '';
    const rows = (res.details || []).map((d) =>
      `<div class="rig-act-detail"><span class="rig-act-tag st-${esc(d.status)}">${esc(String(d.status).toUpperCase())}</span><span class="rig-act-item">${esc(d.item)}</span><span class="muted">${esc(d.detail)}</span></div>`).join('');
    return `${res.message ? `<div class="rig-act-msg ${res.ok ? 'is-ok' : 'is-bad'}" role="status">${esc(res.message)}</div>` : ''}${rows ? `<div class="rig-act-details">${rows}</div>` : ''}`;
  }

  function rigActionRowHtml(a, offline) {
    const busy = a.running || rigUi.pending.has(a.id);
    const off = offline || busy || !a.enabled;
    const res = rigUi.results[a.id] || (a.lastResult ? a.lastResult : null);
    const cls = a.danger ? 'btn btn-sm btn-danger' : 'btn btn-sm btn-cyan';
    return `<div class="rig-act-row sub-well" data-rig-act="${esc(a.id)}">
          <div class="rig-act-head">
            <button type="button" class="${cls}" data-rig-run="${esc(a.id)}"${off ? ' disabled' : ''}>${busy ? '<span class="rig-act-spin" aria-hidden="true"></span> ' : ''}${esc(a.label)}</button>
            ${a.secondary ? `<button type="button" class="btn btn-sm" data-rig-secondary="${esc(a.id)}"${off ? ' disabled' : ''}>${esc(a.secondary.label)}</button>` : ''}
          </div>
          ${a.description ? `<div class="rig-act-desc muted">${esc(a.description)}</div>` : ''}
          ${!a.enabled && a.disabledReason ? `<div class="rig-act-reason">${esc(a.disabledReason)}</div>` : ''}
          ${rigConfirmHtml(a, offline)}
          ${rigResultHtml(res)}
        </div>`;
  }

  function rigConfirmHtml(a, offline) {
    if (rigUi.confirmId !== a.id) return '';
    return `<div class="rig-act-confirm"><div>${esc(a.confirmText || a.description || `Run "${a.label}"?`)}</div><div class="flex-row mt-8"><button type="button" class="${a.danger ? 'btn btn-sm btn-danger' : 'btn btn-sm btn-primary'}" data-rig-confirm="${esc(a.id)}"${offline ? ' disabled' : ''}>Confirm: ${esc(a.label)}</button><button type="button" class="btn btn-sm" data-rig-cancel="${esc(a.id)}">Cancel</button></div></div>`;
  }

  function rigGroupedHtml(groups, offline) {
    let html = '';
    for (const [group, items] of groups) {
      html += `<div class="rig-act-group"><span class="kicker">${esc(group)}</span>`;
      for (const a of items) html += rigActionRowHtml(a, offline);
      html += '</div>';
    }
    return html;
  }

  /** Top row of primary buttons; confirm prompts and results for them render underneath. */
  function rigPrimaryHtml(actions, offline) {
    const buttons = actions.map((a) => {
      const busy = a.running || rigUi.pending.has(a.id);
      const off = offline || busy || !a.enabled;
      const cls = a.danger ? 'btn btn-danger' : 'btn btn-primary';
      return `<button type="button" class="${cls}" data-rig-run="${esc(a.id)}"${a.description ? ` title="${esc(a.description)}"` : ''}${off ? ' disabled' : ''}>${busy ? '<span class="rig-act-spin" aria-hidden="true"></span> ' : ''}${esc(a.label)}</button>`;
    }).join('');
    const extras = actions.map((a) => {
      const res = rigUi.results[a.id] || (a.lastResult ? a.lastResult : null);
      const reason = !a.enabled && a.disabledReason ? `<div class="rig-act-reason">${esc(a.disabledReason)}</div>` : '';
      const inner = `${reason}${rigConfirmHtml(a, offline)}${rigResultHtml(res)}`;
      return inner ? `<div class="rig-act-extra" data-rig-act="${esc(a.id)}" style="flex-basis:100%;">${inner}</div>` : '';
    }).join('');
    return buttons + extras;
  }

  function rigComponentHtml(c, offline) {
    const state = offline ? 'unknown' : c.state;
    const rows = c.actions.map((a) => rigActionRowHtml(a, offline)).join('');
    return `<div class="rig-comp sub-well" data-rig-comp="${esc(c.id)}">
          <div class="rig-comp-head"><span class="rig-dot st-${esc(state)}" role="img" aria-label="${esc(state)}"></span><span class="rig-comp-label">${esc(c.label)}</span></div>
          ${c.detail ? `<div class="rig-comp-detail muted">${esc(c.detail)}</div>` : ''}
          ${rows ? `<div class="rig-comp-actions">${rows}</div>` : ''}
        </div>`;
  }

  function rigHelpHtml(help) {
    return `<summary>How your rig works</summary>${help.map((h) => `${h.title ? `<div class="rig-help-title">${esc(h.title)}</div>` : ''}<div class="rig-help-body">${esc(h.body)}</div>`).join('')}`;
  }

  function renderRigActionsDialog() {
    const listEl = $('rig-actions-list');
    if (!listEl) return;
    const dlg = $('dlg-rig-actions');
    const offline = !rigUi.connected;
    $('rig-actions-reconnect')?.classList.toggle('hidden', !offline);
    const rh = rigUi.health;
    const failing = Array.isArray(rh?.failing) ? rh.failing : [];
    $('rig-actions-health').innerHTML = offline
      ? '<strong>Rig status:</strong> <span class="muted">unknown</span>'
      : `<strong>Rig status:</strong> ${esc(rh?.paused === true ? 'watchdog paused' : (rh?.state || 'unknown'))}${failing.length ? `<ul style="margin:6px 0 0 18px;">${failing.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}`;

    const view = rigUi.view;
    // Group the flat fallback (also the layout when the host has no component view).
    const groupsFrom = (actions) => {
      const groups = new Map();
      for (const a of actions) {
        if (!groups.has(a.group)) groups.set(a.group, []);
        groups.get(a.group).push(a);
      }
      return groups;
    };
    const primaryEl = $('rig-actions-primary');
    const opEl = $('rig-actions-op');
    const compEl = $('rig-actions-components');
    const helpEl = $('rig-actions-help');
    let listHtml;
    if (view) {
      primaryEl.innerHTML = rigPrimaryHtml(view.primary, offline);
      primaryEl.classList.toggle('hidden', !view.primary.length);
      const op = view.rigOp;
      const running = Boolean(op && op.running && !offline);
      opEl.classList.toggle('hidden', !running);
      opEl.innerHTML = running ? `<span class="rig-act-spin" aria-hidden="true"></span><span>Working… ${esc(op.step)}</span>` : '';
      compEl.innerHTML = view.components.map((c) => rigComponentHtml(c, offline)).join('');
      listHtml = rigGroupedHtml(view.other.map((g) => [g.group, g.actions]), offline);
      const hasHelp = view.help.length > 0;
      helpEl.classList.toggle('hidden', !hasHelp);
      helpEl.innerHTML = hasHelp ? rigHelpHtml(view.help) : '';
      helpEl.open = rigUi.helpOpen;
    } else {
      primaryEl.classList.add('hidden');
      primaryEl.innerHTML = '';
      opEl.classList.add('hidden');
      opEl.innerHTML = '';
      compEl.innerHTML = '';
      helpEl.classList.add('hidden');
      helpEl.innerHTML = '';
      listHtml = rigGroupedHtml(groupsFrom(rigUi.actions), offline);
    }
    // Re-rendering replaces the buttons; keep keyboard focus on the equivalent one.
    const active = document.activeElement;
    let focusSel = null;
    if (active && dlg && dlg.contains(active)) {
      for (const k of ['rigRun', 'rigSecondary', 'rigConfirm', 'rigCancel']) {
        if (active.dataset && active.dataset[k]) {
          focusSel = `[data-${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}="${CSS.escape(active.dataset[k])}"]`;
          break;
        }
      }
    }
    listEl.innerHTML = listHtml;
    if (focusSel) {
      const again = dlg.querySelector(focusSel);
      if (again && !again.disabled) again.focus();
    }
  }

  async function runRigAction(id, { confirmed = false, body = null } = {}) {
    if (!api.runRigAction || rigUi.pending.has(id)) return;
    rigUi.confirmId = null;
    rigUi.pending.add(id);
    delete rigUi.results[id];
    renderRigActionsDialog();
    try {
      const res = await api.runRigAction(id, { confirmed, body });
      // A 202 only says "started": keep a final result that arrived over the event stream meanwhile.
      if (res && !(res.status === 202 && rigUi.results[id])) {
        rigUi.results[id] = { ok: res.ok === true, message: res.message || '', details: res.details || [] };
      }
    } catch (err) {
      rigUi.results[id] = { ok: false, message: 'Action failed to send.', details: [] };
    } finally {
      rigUi.pending.delete(id);
      renderRigActionsDialog();
    }
  }

  function initRigActionsUi() {
    const open = () => { if (rigUi.actions.length) openDialog('dlg-rig-actions'); };
    const pill = $('pill-rig');
    if (pill) {
      pill.addEventListener('click', () => { if (pill.classList.contains('pill-clickable')) open(); });
      pill.addEventListener('keydown', (ev) => {
        if ((ev.key === 'Enter' || ev.key === ' ') && pill.classList.contains('pill-clickable')) { ev.preventDefault(); open(); }
      });
    }
    $('btn-settings-open-rig-actions')?.addEventListener('click', () => { closeDialog('dlg-settings'); open(); });
    const onRigClick = (ev) => {
      const t = ev.target.closest('button');
      if (!t || t.disabled) return;
      const find = (id) => rigUi.actions.find((a) => a.id === id);
      if (t.dataset.rigRun) {
        const a = find(t.dataset.rigRun);
        if (!a) return;
        if (a.confirm) { rigUi.confirmId = a.id; renderRigActionsDialog(); } else runRigAction(a.id);
      } else if (t.dataset.rigSecondary) {
        const a = find(t.dataset.rigSecondary);
        if (a?.secondary) runRigAction(a.id, { confirmed: false, body: a.secondary.body });
      } else if (t.dataset.rigConfirm) {
        runRigAction(t.dataset.rigConfirm, { confirmed: true });
      } else if (t.dataset.rigCancel) {
        rigUi.confirmId = null;
        renderRigActionsDialog();
      }
    };
    for (const id of ['rig-actions-primary', 'rig-actions-components', 'rig-actions-list']) $(id)?.addEventListener('click', onRigClick);
    $('rig-actions-help')?.addEventListener('toggle', () => { rigUi.helpOpen = $('rig-actions-help').open; });
    $('dlg-rig-actions')?.addEventListener('close', () => { rigUi.confirmId = null; });
  }

  // ==================== ONE-CLICK RIG UPDATER ====================
  const updateUiState = {
    status: null,
    checking: false,
    applying: false,
    applyingTarget: null,
    lastApplyResult: null,
    pendingRestart: false,
    relaunchTimer: null,
  };

  function renderUpdateButton(status = updateUiState.status) {
    const btn = $('btn-updates');
    const settingsBtn = $('btn-settings-open-updates');
    const hasUpd = Boolean(status && status.anyUpdateAvailable);
    const count = Number(status?.totalBehind) || 0;
    // A packaged build cannot update itself, so it offers no button that would.
    if (status?.packaged) {
      btn?.classList.add('hidden');
      settingsBtn?.classList.add('hidden');
      return;
    }
    if (btn) {
      btn.classList.remove('has-update', 'is-busy');
      btn.disabled = Boolean(updateUiState.applying);
      if (updateUiState.applying) {
        btn.classList.add('is-busy');
        btn.textContent = '⏳ Updating...';
      } else if (updateUiState.checking) {
        btn.classList.add('is-busy');
        btn.textContent = '↻ Checking...';
      } else if (updateUiState.pendingRestart) {
        btn.classList.add('has-update');
        btn.textContent = '↻ Restart Now';
      } else if (hasUpd) {
        btn.classList.add('has-update');
        btn.textContent = count > 0 ? `⬆ Update (${count})` : '⬆ Update';
      } else {
        btn.textContent = '↻ Update';
      }
      btn.title = hasUpd
        ? `${count || 'New'} update(s) ready on GitHub main — click to inspect & install`
        : 'Check & install latest ShotLab / SimWatch updates from GitHub main';
    }
    if (settingsBtn) {
      settingsBtn.textContent = hasUpd && count > 0
        ? `⬆ Install ${count} Update${count === 1 ? '' : 's'}`
        : '↻ Open Rig Updater';
      settingsBtn.className = hasUpd ? 'btn btn-sm btn-emerald' : 'btn btn-sm btn-cyan';
    }
  }

  function formatUpdTargetStatus(t) {
    if (!t) return { cls: 'badge', text: 'Unknown' };
    if (t.sharedWithShotlab) return { cls: 'badge badge-cyan', text: 'Shared Repo' };
    switch (t.status) {
      case 'update_available':
        return { cls: 'badge badge-green', text: `⬆ ${t.behind} commit${t.behind === 1 ? '' : 's'} behind` };
      case 'up_to_date':
        return { cls: 'badge badge-cyan', text: '✓ Up to date' };
      case 'dirty':
        return { cls: 'badge badge-yellow', text: '⚠ Local edits' };
      case 'diverged':
        return { cls: 'badge badge-red', text: '⚠ Diverged' };
      case 'ahead':
        return { cls: 'badge badge-yellow', text: `↑ ${t.ahead} unpushed` };
      case 'offline':
        return { cls: 'badge badge-yellow', text: 'Offline / Fetch failed' };
      case 'detached':
        return { cls: 'badge badge-yellow', text: 'Detached HEAD' };
      case 'no_upstream':
        return { cls: 'badge badge-yellow', text: 'No upstream' };
      case 'not_git':
        return { cls: 'badge badge-yellow', text: 'Not a git repo' };
      case 'error':
        return { cls: 'badge badge-red', text: 'Git error' };
      case 'not_found':
      default:
        return { cls: 'badge', text: 'Not detected' };
    }
  }

  function renderUpdatesDialog() {
    const st = updateUiState.status;
    const banner = $('upd-summary-banner');
    const sumText = $('upd-summary-text');
    const sumSub = $('upd-summary-sub');
    const btnAll = $('btn-upd-all');
    const btnRestart = $('btn-upd-restart-now');
    const btnCheck = $('btn-upd-check');
    const listEl = $('upd-targets-list');
    const checkedAtEl = $('upd-checked-at');

    if (btnCheck) btnCheck.disabled = Boolean(updateUiState.checking || updateUiState.applying);
    if (btnAll) btnAll.disabled = Boolean(updateUiState.applying);

    if (checkedAtEl) {
      checkedAtEl.textContent = st?.checkedAt
        ? `Last checked ${fmtShortTime(st.checkedAt)}`
        : '';
    }

    if (banner) {
      banner.classList.remove('has-update', 'is-warn', 'is-error');
      if (st && st.gitAvailable === false) banner.classList.add('is-error');
      else if (updateUiState.pendingRestart || st?.anyUpdateAvailable) banner.classList.add('has-update');
      else if (st?.targets?.some((t) => !t.sharedWithShotlab && ['dirty', 'diverged', 'offline'].includes(t.status))) banner.classList.add('is-warn');
    }

    const applyRes = updateUiState.lastApplyResult;
    const resultById = new Map();
    if (applyRes && Array.isArray(applyRes.results)) {
      for (const r of applyRes.results) {
        if (r && r.id) resultById.set(r.id, r);
      }
    }

    if (sumText && sumSub) {
      if (updateUiState.applying) {
        sumText.textContent = 'Installing updates from GitHub...';
        sumSub.textContent = 'Running fast-forward git pull and checking dependencies.';
      } else if (updateUiState.checking) {
        sumText.textContent = 'Checking GitHub main for updates...';
        sumSub.textContent = 'Fetching latest commits for ShotLab and SimWatch.';
      } else if (updateUiState.pendingRestart) {
        const simWarn = (applyRes?.results || []).find((r) => r.depsWarning || (!r.ok && r.error));
        sumText.textContent = 'ShotLab updated — restart required to load the new version';
        sumSub.textContent = simWarn
          ? `Note: ${simWarn.depsWarning || simWarn.error}. Click Restart ShotLab Now when ready.`
          : 'Click Restart ShotLab Now to relaunch onto the updated build.';
      } else if (st && st.gitAvailable === false) {
        sumText.textContent = 'Git not found on this PC';
        sumSub.textContent = st.error || 'Install Git for Windows and clone from GitHub to enable one-click updates.';
      } else if (applyRes && (applyRes.ok === false || applyRes.error)) {
        const firstFail = Array.isArray(applyRes.results) ? applyRes.results.find((r) => !r.ok && r.error) : null;
        sumText.textContent = 'Update did not complete';
        sumSub.textContent = applyRes.error || firstFail?.error || 'Check target details below.';
      } else if (st?.anyUpdateAvailable) {
        const behindN = st.totalBehind || 0;
        const shotlabUpd = st.targets?.some((t) => t.id === 'shotlab' && t.canAutoUpdate && t.behind > 0);
        sumText.textContent = `${behindN} update${behindN === 1 ? '' : 's'} ready from GitHub`;
        sumSub.textContent = shotlabUpd
          ? 'ShotLab will cleanly fast-forward pull and relaunch automatically.'
          : 'SimWatch companion updates are ready to pull.';
      } else if (st?.targets?.some((t) => !t.sharedWithShotlab && ['dirty', 'diverged', 'offline', 'error'].includes(t.status))) {
        sumText.textContent = 'Attention needed on one or more checkouts';
        sumSub.textContent = 'Check target details below before pulling updates.';
      } else if (st && st.fetched === false) {
        sumText.textContent = 'Local checkout inspected (not yet fetched from GitHub)';
        sumSub.textContent = 'Click Check Now to fetch the latest commits for ShotLab & SimWatch.';
      } else if (st) {
        sumText.textContent = 'Everything is up to date';
        sumSub.textContent = applyRes?.simwatchUpdated
          ? 'SimWatch pulled the latest commits. Restart SimWatch if it is running to reload Python.'
          : 'Your rig is running the latest commits pushed to GitHub.';
      } else {
        sumText.textContent = 'Ready to check GitHub main';
        sumSub.textContent = 'Click Check Now to fetch the latest commits for ShotLab & SimWatch.';
      }
    }

    const canUpdateAll = Boolean(st?.anyUpdateAvailable && !updateUiState.pendingRestart && !updateUiState.applying);
    const shotlabNeedsPull = Boolean(st?.targets?.some((t) => t.id === 'shotlab' && t.canAutoUpdate && t.behind > 0));
    if (btnAll) {
      btnAll.classList.toggle('hidden', !(canUpdateAll || updateUiState.applying));
      btnAll.textContent = updateUiState.applying
        ? '⏳ Updating...'
        : (shotlabNeedsPull ? '⬆ Update & Restart' : '⬆ Update Now');
    }
    if (btnRestart) {
      btnRestart.classList.toggle('hidden', !updateUiState.pendingRestart);
    }

    if (!listEl) return;
    const targets = Array.isArray(st?.targets) ? st.targets : [];
    if (!targets.length) {
      listEl.innerHTML = st && st.gitAvailable === false
        ? `<div class="sub-well muted" style="font-size:12px;">${esc(st.error || 'Git unavailable.')}</div>`
        : '<div class="sub-well muted" style="font-size:12px;">Checking repositories...</div>';
      return;
    }

    listEl.innerHTML = targets.map((t) => {
      const badge = formatUpdTargetStatus(t);
      const r = resultById.get(t.id);
      const cardCls = t.canAutoUpdate && t.behind > 0
        ? 'upd-card has-update'
        : (!t.sharedWithShotlab && ['dirty', 'diverged', 'offline', 'error'].includes(t.status) ? 'upd-card is-warn' : 'upd-card');
      const curMeta = t.lastCommit?.subject
        ? `<div class="muted" style="font-size:11px;margin-top:4px;">Current: <strong style="color:#e2e8f0;">${esc(t.lastCommit.subject)}</strong>${t.lastCommit.relDate ? ` · ${esc(t.lastCommit.relDate)}` : ''}</div>`
        : '';
      const commitListHtml = (!t.sharedWithShotlab && Array.isArray(t.commits) && t.commits.length)
        ? `<div class="upd-commit-list">${t.commits.map((c) => `
            <div class="upd-commit-row">
              <span class="upd-commit-sha">${esc(c.sha)}</span>
              <span class="upd-commit-subj" title="${esc(c.subject)}">${esc(c.subject)}</span>
              <span class="upd-commit-meta">${esc(c.relDate || '')}</span>
            </div>`).join('')}</div>`
        : '';
      const dirtyHtml = (!t.sharedWithShotlab && Array.isArray(t.dirtyFiles) && t.dirtyFiles.length)
        ? `<div class="sub-well mt-8" style="border-color:var(--yellow-bd);font-size:11px;">
            <strong style="color:var(--yellow);">Modified tracked files blocking pull:</strong>
            <div class="mono muted" style="margin-top:3px;">${t.dirtyFiles.map((f) => esc(f)).join('<br>')}</div>
          </div>`
        : '';
      const reasonHtml = (t.reason && !dirtyHtml)
        ? `<div class="muted" style="font-size:11px;margin-top:4px;">${esc(t.reason)}</div>`
        : '';
      const resultHtml = r
        ? `<div class="mt-8" style="font-size:11.5px;color:${r.ok && !r.depsWarning ? 'var(--green)' : (r.ok ? 'var(--yellow)' : 'var(--red-hi)')};">
            ${r.ok
              ? (r.updated
                ? `✓ Updated ${r.commitsPulled || ''} commit(s)${r.depsUpdated ? ' + refreshed dependencies' : ''}${r.depsWarning ? ` — ⚠ ${esc(r.depsWarning)}` : ''}`
                : esc(r.message || 'Already up to date'))
              : `✕ ${esc(r.error || 'Update failed')}`}
          </div>`
        : '';
      const actionBtn = (!t.sharedWithShotlab && t.canAutoUpdate && t.behind > 0 && !updateUiState.pendingRestart)
        ? `<button type="button" class="btn btn-xs btn-emerald" data-upd-target="${esc(t.id)}" ${updateUiState.applying ? 'disabled' : ''}>⬆ ${t.id === 'shotlab' ? 'Update & Restart' : `Update ${esc(t.label)}`}</button>`
        : '';

      return `
        <div class="${cardCls}">
          <div class="head-row" style="margin-bottom:0;">
            <div class="flex-row">
              <strong style="color:#fff;font-size:13px;">${esc(t.label)}</strong>
              <span class="${badge.cls}">${esc(badge.text)}</span>
              ${t.branch ? `<span class="badge mono">${esc(t.branch)} @ ${esc(t.shortSha || '—')}</span>` : ''}
            </div>
            <div class="flex-row">${actionBtn}</div>
          </div>
          ${t.dir ? `<div class="upd-path">${esc(t.dir)}</div>` : ''}
          ${curMeta}
          ${reasonHtml}
          ${dirtyHtml}
          ${resultHtml}
          ${commitListHtml}
        </div>
      `;
    }).join('');
  }

  async function runUpdateCheck({ silent = false } = {}) {
    if (updateUiState.checking || updateUiState.applying) return updateUiState.status;
    updateUiState.checking = true;
    updateUiState.lastApplyResult = null;
    renderUpdateButton();
    if ($('dlg-updates')?.open) renderUpdatesDialog();
    try {
      const res = await api.checkUpdates?.({ fetch: true });
      if (res && !res.busy) {
        updateUiState.status = res;
      }
      if (!silent) {
        if (res?.busy) showToast('Update check already in progress.');
        else if (res && res.gitAvailable === false) showToast(res.error || 'Git not found in PATH.');
        else if (res?.anyUpdateAvailable) showToast(`⬆ ${res.totalBehind || ''} update(s) ready from GitHub main.`);
        else showToast('Everything is up to date.');
      }
      return res;
    } catch (err) {
      if (!silent) showToast(`Update check failed: ${err?.message || err}`);
      return null;
    } finally {
      updateUiState.checking = false;
      renderUpdateButton();
      if ($('dlg-updates')?.open) renderUpdatesDialog();
    }
  }

  async function runApplyUpdate(target = 'all') {
    if (updateUiState.applying) return null;
    if (updateUiState.relaunchTimer) {
      clearTimeout(updateUiState.relaunchTimer);
      updateUiState.relaunchTimer = null;
    }
    updateUiState.applying = true;
    updateUiState.applyingTarget = target;
    updateUiState.lastApplyResult = null;
    renderUpdateButton();
    if ($('dlg-updates')?.open) renderUpdatesDialog();
    try {
      const res = await api.applyUpdate?.({ target });
      updateUiState.lastApplyResult = res || null;
      if (res?.status && !res.status.busy) {
        updateUiState.status = res.status;
      }
      if (res?.needsRestart) {
        updateUiState.pendingRestart = true;
      }
      const hasIssue = !res?.ok || (res?.results || []).some((r) => !r.ok || r.depsWarning);
      if (res?.needsRestart && !hasIssue) {
        showToast('Updated ShotLab! Restarting...', {
          durationMs: 4000,
          actionLabel: 'Restart Now',
          onAction: () => { api.relaunchApp?.(); },
        });
        updateUiState.relaunchTimer = setTimeout(() => {
          updateUiState.relaunchTimer = null;
          api.relaunchApp?.();
        }, 900);
      } else if (res?.needsRestart && hasIssue) {
        if (!$('dlg-updates')?.open) openDialog('dlg-updates');
        showToast('ShotLab updated with a notice — review & click Restart ShotLab Now.', { durationMs: 6000 });
      } else if (res?.simwatchUpdated) {
        showToast('SimWatch updated! Restart SimWatch when convenient to reload Python.', { durationMs: 5500 });
      } else if (res && !res.ok) {
        showToast(res.error || 'Update could not complete — check details.');
      } else {
        showToast('Already up to date.');
      }
      return res;
    } catch (err) {
      updateUiState.lastApplyResult = { ok: false, error: err?.message || String(err), results: [] };
      showToast(`Update failed: ${err?.message || err}`);
      return null;
    } finally {
      updateUiState.applying = false;
      updateUiState.applyingTarget = null;
      renderUpdateButton();
      if ($('dlg-updates')?.open) renderUpdatesDialog();
    }
  }

  // ==================== RECENT SHOTS POPOVER, UNDO & SESSION MANAGER ====================
  function fmtShortTime(iso) {
    if (!iso) return '—';
    try {
      const dt = new Date(iso);
      return dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' });
    } catch {
      return String(iso).slice(11, 19);
    }
  }

  function positionShotLogPopover() {
    const pop = $('shot-log-popover');
    const anchor = $('btn-shot-log');
    if (!pop) return;
    const pw = Math.min(760, window.innerWidth - 24);
    if (anchor) {
      const r = anchor.getBoundingClientRect();
      const left = Math.max(12, Math.min(window.innerWidth - pw - 12, r.left - 80));
      const top = Math.min(window.innerHeight - 260, r.bottom + 8);
      pop.style.left = `${left}px`;
      pop.style.top = `${Math.max(12, top)}px`;
    } else {
      pop.style.left = '12px';
      pop.style.top = '72px';
    }
  }

  async function refreshShotLogPopover() {
    const pop = $('shot-log-popover');
    if (!pop || !shotLogState.open) return;
    const seq = ++shotLogState.reqSeq;
    let res = null;
    try {
      res = await api.getRecentShots({
        scope: shotLogState.sessionId ? 'session' : shotLogState.scope,
        sessionId: shotLogState.sessionId || null,
        club: shotLogState.club || 'ALL',
        page: shotLogState.page,
        pageSize: shotLogState.pageSize,
      });
    } catch {
      res = null;
    }
    if (seq !== shotLogState.reqSeq || !shotLogState.open || !res) return;

    shotLogState.page = res.page || 1;
    shotLogState.total = res.total || 0;
    shotLogState.totalPages = res.totalPages || 1;
    shotLogState.deletedCount = res.deletedCount || 0;

    document.querySelectorAll('#shot-log-scope-seg button').forEach((b) => {
      b.classList.toggle('active', !shotLogState.sessionId && b.dataset.slScope === shotLogState.scope);
    });
    const clubSel = $('shot-log-club-filter');
    if (clubSel) clubSel.value = shotLogState.club || 'ALL';

    const banner = $('shot-log-session-banner');
    if (banner) {
      banner.classList.toggle('hidden', !shotLogState.sessionId);
      if (shotLogState.sessionId && $('shot-log-session-label')) {
        $('shot-log-session-label').textContent = `Viewing session: ${shotLogState.sessionLabel || shotLogState.sessionId}`;
      }
    }

    const kicker = $('shot-log-kicker');
    if (kicker) {
      const modeLbl = shotLogState.sessionId
        ? 'ARCHIVED SESSION SHOTS'
        : (shotLogState.scope === 'all' ? 'ALL LOGGED SHOTS (SQLITE)' : 'CURRENT SESSION SHOTS');
      kicker.textContent = `${modeLbl} · 10 PER PAGE`;
    }

    const rows = Array.isArray(res.shots) ? res.shots : [];
    const curSelId = state?.currentShot?.id || null;
    const startIdx = (shotLogState.page - 1) * shotLogState.pageSize;
    const tbody = $('shot-log-tbody');
    const wrapEl = tbody?.closest?.('.sl-table-wrap');
    const prevScrollTop = wrapEl ? wrapEl.scrollTop : 0;
    if (tbody) {
      if (!rows.length) {
        tbody.innerHTML = '<tr><td colspan="8" class="muted" style="text-align:center;padding:18px;">No shots in this view yet. Hit a ball or switch scope to All Logged.</td></tr>';
      } else {
        tbody.innerHTML = rows.map((r, i) => {
          const num = shotLogState.total - (startIdx + i);
          const off = typeof r.offlineYds === 'number'
            ? `${Math.abs(r.offlineYds).toFixed(1)}y ${r.offlineYds < 0 ? 'L' : 'R'}`
            : '—';
          const carry = typeof r.carryYds === 'number' ? `${Math.round(r.carryYds)}y` : '—';
          const smash = typeof r.smash === 'number' ? r.smash.toFixed(2) : '—';
          const sc = r.score ?? '—';
          const scCol = typeof r.score === 'number' ? (r.score >= 82 ? 'var(--green)' : r.score >= 65 ? 'var(--yellow)' : 'var(--red-hi)') : 'var(--text-dim)';
          const extraOpt = (!CLUB_ORDER.includes(r.club) && r.club)
            ? `<option value="${esc(r.club)}" selected>${esc(r.club)}</option>`
            : '';
          const opts = extraOpt + CLUB_ORDER.map((c) => `<option value="${c}"${c === r.club ? ' selected' : ''}>${c}</option>`).join('');
          return `
            <tr class="sl-row${r.id === curSelId ? ' is-selected' : ''}" data-sl-row="${esc(r.id)}" data-sl-intape="${r.inTape ? '1' : '0'}">
              <td class="mono muted">#${num > 0 ? num : (i + 1)} · ${esc(fmtShortTime(r.ts))}</td>
              <td><select class="sl-club-select" data-sl-club="${esc(r.id)}" aria-label="Change club for shot ${esc(r.id)}">${opts}</select></td>
              <td class="num mono"><strong>${carry}</strong></td>
              <td class="num mono">${off}</td>
              <td class="num mono">${smash}</td>
              <td>${esc(r.shotShape || '—')}${['chip', 'pitch', 'partial'].includes(r.shotType) ? ` <span class="muted">${esc(SHOT_TYPE_NAMES[r.shotType])}</span>` : ''}</td>
              <td class="num mono" style="color:${scCol};font-weight:800;">${sc}</td>
              <td class="num"><button type="button" class="btn btn-xs sl-del-btn" data-sl-del="${esc(r.id)}" data-sl-club-lbl="${esc(r.club)}" data-sl-carry-lbl="${carry}" title="Remove shot from logs">🗑</button></td>
            </tr>`;
        }).join('');

        tbody.querySelectorAll('[data-sl-club]').forEach((sel) => {
          sel.onclick = (ev) => ev.stopPropagation();
          sel.onchange = async (ev) => {
            ev.stopPropagation();
            const shotId = sel.dataset.slClub;
            const nextClub = sel.value;
            if (!api.confirmClub) return;
            const upd = await api.confirmClub(shotId, nextClub);
            if (upd?.ok) {
              showToast(`Updated club → ${nextClub}`);
              refreshShotLogPopover();
              if (activeMode === 'bag') loadBagTab();
              else if (activeMode === 'review') loadReviewTab();
            } else {
              showToast(`Could not update club (${upd?.reason || 'error'})`);
            }
          };
        });

        tbody.querySelectorAll('[data-sl-del]').forEach((btn) => {
          btn.onclick = async (ev) => {
            ev.stopPropagation();
            const shotId = btn.dataset.slDel;
            const clubLbl = btn.dataset.slClubLbl || '';
            const carryLbl = btn.dataset.slCarryLbl || '';
            const delRes = await api.deleteShot(shotId);
            if (delRes?.ok) {
              if (rows.length === 1 && shotLogState.page > 1) shotLogState.page -= 1;
              refreshShotLogPopover();
              if (activeMode === 'bag') loadBagTab();
              else if (activeMode === 'review') loadReviewTab();
              showToast(`Removed ${clubLbl} · ${carryLbl}`, {
                actionLabel: 'Restore',
                onAction: async () => {
                  if (api.restoreShot) await api.restoreShot(shotId);
                  else await api.restoreDeletedShots({});
                  if (shotLogState.open) refreshShotLogPopover();
                  if (activeMode === 'bag') loadBagTab();
                  else if (activeMode === 'review') loadReviewTab();
                  showToast('Restored shot');
                },
              });
            }
          };
        });

        tbody.querySelectorAll('[data-sl-row]').forEach((tr) => {
          tr.onclick = async (ev) => {
            if (ev.target.closest('select, button')) return;
            const shotId = tr.dataset.slRow;
            if (tr.dataset.slIntape === '1' && api.selectShot) {
              await api.selectShot(shotId);
              refreshShotLogPopover();
            }
          };
        });
      }
      if (wrapEl) wrapEl.scrollTop = prevScrollTop;
    }

    const fromN = shotLogState.total ? (startIdx + 1) : 0;
    const toN = Math.min(shotLogState.total, startIdx + rows.length);
    if ($('shot-log-range')) {
      $('shot-log-range').textContent = shotLogState.total
        ? `Showing ${fromN}–${toN} of ${shotLogState.total} shot${shotLogState.total === 1 ? '' : 's'}`
        : '0 shots';
    }
    if ($('shot-log-page-info')) {
      $('shot-log-page-info').textContent = `Page ${shotLogState.page} / ${shotLogState.totalPages}`;
    }
    if ($('shot-log-prev')) $('shot-log-prev').disabled = shotLogState.page <= 1;
    if ($('shot-log-next')) $('shot-log-next').disabled = shotLogState.page >= shotLogState.totalPages;
    if ($('shot-log-restore-btn')) {
      $('shot-log-restore-btn').classList.toggle('hidden', shotLogState.deletedCount <= 0);
    }
    if ($('shot-log-del-count')) {
      $('shot-log-del-count').textContent = String(shotLogState.deletedCount);
    }
    if ($('shot-log-undo-btn')) {
      $('shot-log-undo-btn').disabled = Boolean($('btn-undo-shot')?.disabled);
    }
  }

  function openShotLogPopover(opts = {}) {
    const pop = $('shot-log-popover');
    if (!pop) return;
    if (opts.scope) shotLogState.scope = opts.scope;
    if ('sessionId' in opts) shotLogState.sessionId = opts.sessionId;
    if ('sessionLabel' in opts) shotLogState.sessionLabel = opts.sessionLabel;
    if (opts.page) shotLogState.page = opts.page;
    shotLogState.open = true;
    pop.classList.remove('hidden');
    pop.setAttribute('aria-hidden', 'false');
    positionShotLogPopover();
    refreshShotLogPopover();
  }

  function closeShotLogPopover() {
    const pop = $('shot-log-popover');
    shotLogState.open = false;
    if (pop) {
      pop.classList.add('hidden');
      pop.setAttribute('aria-hidden', 'true');
    }
  }

  /** The Game Lab course is what the player is looking at, on the desktop or the big screen. */
  function gameOnScreen() {
    if (kidsZoneOpen || matGlanceOpen) return false;
    if (presentationCtrl?.isOpen?.()) return Boolean($('present-overlay')?.querySelector('.links-canvas-wrap'));
    return activeMode === 'gamelab';
  }

  function syncUndoButton() {
    const btn = $('btn-undo-shot');
    if (!btn) return;
    const game = gameOnScreen() ? gameLabCtrl?.undoableShot?.() : null;
    const newest = (state?.shots || []).find((s) => !s.isPreviewSeed) || null;
    btn.disabled = !(game || newest || state?.activeSession?.shotCount > 0);
    if (game) btn.title = 'Undo the last stroke: turn, score and lie go back [Z]';
    else {
      btn.title = newest
        ? `Undo last shot: ${newest.activeClub} · ${Math.round(newest.flight?.carryYds ?? 0)}y [Z]`
        : 'Undo & remove last shot from logs [Z]';
    }
    if ($('shot-log-undo-btn')) $('shot-log-undo-btn').disabled = btn.disabled;
  }

  /** A new ball moves the round and the session on: a Restore still showing would act on the wrong turn. */
  function dismissUndoToast() {
    const el = $('toast');
    if (!el?.classList.contains('undo-toast')) return;
    clearTimeout(toastTimer);
    el.classList.remove('show', 'undo-toast');
    el.textContent = '';
    try { if (el.matches(':popover-open')) el.hidePopover(); } catch {}
  }

  function afterUndo(text, restore) {
    const refresh = () => {
      if (shotLogState.open) refreshShotLogPopover();
      if (activeMode === 'bag') loadBagTab();
      else if (activeMode === 'review') loadReviewTab();
      syncUndoButton();
    };
    refresh();
    showToast(text, {
      actionLabel: 'Restore',
      onAction: async () => {
        await restore();
        refresh();
        showToast('Restored shot');
      },
    });
    $('toast')?.classList.add('undo-toast');
  }

  const shotText = (club, carryYds) => `${club || 'shot'} · ${typeof carryYds === 'number' ? `${Math.round(carryYds)}y` : '—'}`;

  /**
   * Undo. Looking at the game, it takes back the stroke on screen (and that ball's session record, if it has
   * one). Anywhere else it removes the session's newest shot, and the game's stroke too when it is the same ball.
   */
  async function undoLastShot() {
    if (!api.undoLastShot) return;
    const tape = (state?.shots || []).filter((s) => !s.isPreviewSeed);
    const stroke = gameLabCtrl?.undoableShot?.() || null;
    // A ball hit after the hole was over never became a stroke: undo that ball, not the stroke before it.
    const onStroke = gameOnScreen() && stroke && !gameLabCtrl.isUnscoredShot(tape[0]?.id);

    if (onStroke) {
      const recorded = Boolean(stroke.shotId) && tape.some((s) => s.id === stroke.shotId);
      if (recorded) await api.deleteShot(stroke.shotId);
      gameLabCtrl.undoShot();
      afterUndo(`Undid ${stroke.player ? `${stroke.player} · ` : ''}${shotText(stroke.club, stroke.carryYds)}`, async () => {
        if (recorded) await api.restoreShot(stroke.shotId);
        gameLabCtrl.redoShot();
      });
      return;
    }
    // Scramble and Closest to Pin balls are never session shots: Undo there must not remove a practice shot.
    if (gameOnScreen() && state?.shotRoutingMode === 'gamelab_arcade') {
      showToast('No stroke in this game to undo.');
      return;
    }

    const res = await api.undoLastShot({ allowDbFallback: false });
    if (!res?.ok) {
      showToast('No shot in this session to undo.');
      return;
    }
    const s = res.shot || {};
    const sameBall = Boolean(stroke?.shotId) && stroke.shotId === s.id;
    if (sameBall) gameLabCtrl.undoShot();
    afterUndo(`Undid ${shotText(s.club, s.carryYds)}`, async () => {
      if (api.restoreShot && s.id) await api.restoreShot(s.id);
      if (sameBall) gameLabCtrl.redoShot();
    });
  }

  async function renderSessionModal({ forceInputs = false } = {}) {
    const seq = ++sessionModalReqSeq;
    const ses = state?.activeSession || null;
    const realTapeShots = (state?.shots || []).filter((s) => !s.isPreviewSeed);
    const shotCount = ses ? ses.shotCount : realTapeShots.length;
    const avgScore = ses ? ses.avgScore : (state?.sessionStats?.avgScore ?? null);
    const avgCarry = ses ? ses.avgCarry : (state?.sessionStats?.avgCarry ?? null);
    const avgSg = ses ? ses.avgSg : (state?.sessionStats?.avgSg ?? null);
    const clubs = ses?.clubs?.length
      ? ses.clubs
      : [...new Set(realTapeShots.map((s) => s.activeClub).filter(Boolean))];

    if ($('ses-status-pill')) {
      $('ses-status-pill').textContent = ses ? '● OPEN SESSION' : (realTapeShots.length ? '● DEMO TAPE' : '○ READY');
      $('ses-status-pill').className = `badge ${ses ? 'badge-green' : 'badge-cyan'}`;
    }
    if ($('ses-started-meta')) {
      $('ses-started-meta').textContent = ses?.startedAt
        ? `Started ${fmtShortTime(ses.startedAt)}`
        : 'Auto-starts on first real ball, or start a named session below.';
    }
    if ($('ses-clubs-meta')) {
      $('ses-clubs-meta').textContent = clubs.length ? `Clubs: ${clubs.join(', ')}` : 'No clubs hit yet';
    }
    if ($('ses-kpi-row')) {
      $('ses-kpi-row').innerHTML = `
        <div class="sub-well" style="padding:6px 8px;"><span class="kicker">Shots</span><strong class="mono">${shotCount}</strong></div>
        <div class="sub-well" style="padding:6px 8px;"><span class="kicker">Avg Score</span><strong class="mono">${avgScore != null ? Math.round(avgScore) : '—'}</strong></div>
        <div class="sub-well" style="padding:6px 8px;"><span class="kicker">Avg Carry</span><strong class="mono">${avgCarry != null ? `${Math.round(avgCarry)}y` : '—'}</strong></div>
        <div class="sub-well" style="padding:6px 8px;"><span class="kicker">Avg SG</span><strong class="mono" style="color:${sgCol(avgSg)};">${fmtSg(avgSg, { prefix: '' })}</strong></div>`;
    }
    const nextSesKey = `${ses?.id || 'none'}|${ses?.name || ''}|${ses?.notes || ''}`;
    const nameInp = $('ses-name-input');
    const notesInp = $('ses-notes-input');
    const typingInInputs = Boolean((nameInp && document.activeElement === nameInp) || (notesInp && document.activeElement === notesInp));
    if (forceInputs || (!typingInInputs && sessionModalLoadedKey !== nextSesKey)) {
      sessionModalLoadedKey = nextSesKey;
      if (nameInp) nameInp.value = ses?.name || '';
      if (notesInp) notesInp.value = ses?.notes || '';
    }
    const canCloseOrSave = Boolean(ses || realTapeShots.length > 0);
    if ($('btn-ses-save-meta')) $('btn-ses-save-meta').disabled = !ses;
    if ($('btn-ses-save-close')) $('btn-ses-save-close').disabled = !canCloseOrSave;
    if ($('btn-ses-save-debrief')) $('btn-ses-save-debrief').disabled = !canCloseOrSave;
    if ($('btn-ses-close-only')) $('btn-ses-close-only').disabled = !canCloseOrSave;

    if (api.listSessions) {
      const listRes = await api.listSessions({ limit: 25 });
      if (seq !== sessionModalReqSeq) return;
      const sessions = Array.isArray(listRes?.sessions) ? listRes.sessions : [];
      if ($('ses-history-count')) $('ses-history-count').textContent = `${sessions.length} logged`;
      if ($('ses-history-list')) {
        $('ses-history-list').innerHTML = sessions.length
          ? sessions.map((s) => `
            <div class="ses-row${s.status === 'open' ? ' is-open' : ''}">
              <div>
                <div class="flex-row" style="gap:6px;">
                  <strong style="color:#fff;">${esc(s.name)}</strong>
                  <span class="badge ${s.status === 'open' ? 'badge-green' : s.status === 'saved' ? 'badge-cyan' : ''}">${esc(String(s.status || 'saved').toUpperCase())}</span>
                </div>
                <div class="muted mono" style="font-size:10.5px;margin-top:2px;">
                  ${s.shotCount} shot${s.shotCount === 1 ? '' : 's'}
                  ${s.avgCarry != null ? ` · Avg ${Math.round(s.avgCarry)}y` : ''}
                  ${s.avgScore != null ? ` · Sc ${Math.round(s.avgScore)}` : ''}
                  ${s.clubs?.length ? ` · ${esc(s.clubs.join(', '))}` : ''}
                </div>
                ${s.notes ? `<div class="muted" style="font-size:11px;margin-top:2px;">${esc(s.notes)}</div>` : ''}
              </div>
              <div class="flex-row" style="gap:6px;">
                <button type="button" class="btn btn-xs btn-cyan" data-ses-view="${esc(s.id)}" data-ses-name="${esc(s.name)}">📋 View Shots</button>
              </div>
            </div>`).join('')
          : '<div class="sub-well muted">No saved sessions yet. Hit balls or click Start New Session to organize your logs.</div>';

        $('ses-history-list').querySelectorAll('[data-ses-view]').forEach((btn) => {
          btn.onclick = () => {
            closeDialog('dlg-session');
            openShotLogPopover({
              scope: 'session',
              sessionId: btn.dataset.sesView,
              sessionLabel: btn.dataset.sesName,
              page: 1,
            });
          };
        });
      }
    }
  }

  function renderKeysModal() {
    const baseKeys = [
      ['H / Home', 'Start screen: what are you doing today? (arrows, Enter, 1–6, S save, Esc close). In a Kids Zone game, H shows its picker first'],
      ['T', 'Show / hide quick panel: views, sound, voice, foam balls, replay'],
      ['V', 'Toggle Hands-Free Presentation Mode (Space Pause, ←/→ Slide, S Playlist)'],
      ['Arrows / Enter', 'On the course, big screen too: aim (Shift for fine steps); Enter for the next hole'],
      ['Z / Ctrl+Z', 'Undo the last shot (in Game Lab also the stroke: turn, score and lie)'],
      ['L', 'Toggle Recent Shots Log Popover (10/pg)'],
      ['M', 'Toggle 10-Ft Mat Glance'],
      ['K', 'Toggle Kids Zone (Ages 3–6)'],
      ['Space / Shift+Space', 'Kids Zone: nice hit / super hit for the current player'],
      ['B', 'Kids Zone: current player did the focus skill (3 = badge)'],
      ['D', 'Toggle Drills Hub Drawer'],
      ['P', 'Capture Thought in Park It Vault'],
      ['1–5', 'Switch Plan / Practice / Review / My Bag / Game Lab'],
      ['R', 'Reset 3D Camera in ShotLab Links'],
      ['I', 'Replay Last Shot in ShotLab Links (I or Esc stops)'],
      ['E', 'Expand / Shrink the Last Shot Card'],
      ['Esc', 'Close Popover / Drawer / Mat Glance (hold to leave Kids Zone)'],
    ];
    const simRows = lastHotkeys.map((h) => [h.keys, h.label]);
    $('keys-dlg-body').innerHTML = `<table class="data-table"><tbody>${[...baseKeys, ...simRows].map(([k, l]) => `<tr><td><strong class="mono" style="color:var(--cyan);">${esc(k)}</strong></td><td>${esc(l)}</td></tr>`).join('')}</tbody></table>`;
  }

  // 05 Game Lab UI is mounted via ShotLabGameLab (gameLabController.js)

  // ==================== KIDS ZONE (AGES 3-6) CONTROLLER ====================
  function getKidsStateObj() {
    return (HAS_IPC && state?.kidsState) ? state.kidsState : localKidsFallback;
  }

  // Apply a patch to the in-memory kids state immediately (before the IPC round-trip resolves).
  function applyKidsLocal(patch) {
    const merged = { ...getKidsStateObj(), ...patch };
    if (HAS_IPC && state) state.kidsState = merged;
    else localKidsFallback = merged;
  }

  async function patchKidsState(patch) {
    if (HAS_IPC && typeof api.updateKidsState === 'function') {
      applyKidsLocal(patch);
      kidsPatchPending += 1;
      try {
        const next = await api.updateKidsState(patch);
        // Only adopt the saved copy when nothing newer is in flight (it would revert optimistic edits).
        if (kidsPatchPending === 1 && state && next) state.kidsState = next;
      } finally {
        kidsPatchPending -= 1;
      }
    } else {
      localKidsFallback = { ...localKidsFallback, ...patch };
    }
    if (kidsZoneOpen) renderKidsZone();
  }

  // X, Esc and K leave only when held.
  const kidsExit = window.ShotLabHold.install(() => closeKidsZone());

  // ---- 3D stage: a pure view. It gets a model plus one event per shot; rules and scoring stay above. ----
  function ensureKidsStage() {
    const K3 = window.ShotLabKids3D;
    if (kidsStage || kidsStageFailed || !K3?.isAvailable()) return kidsStage;
    try {
      kidsStage = K3.create({
        onPickGame: (id) => patchKidsState({ activeGame: id }),
        onHit: (tier) => fireKidsManual(tier),
        onTurn: (idx) => patchKidsState({ activeTurnIdx: idx, adultUpId: null }),
        onAdultUp: (id) => patchKidsState({ adultUpId: getKidsStateObj().adultUpId === id ? null : id }),
        onDrawer: () => setKidsDrawer(!kidsDrawerOpen),
        bindExit: (button) => kidsExit.bind(button),
        onFail: () => dropKidsStage(),
        onRestart: () => { disposeKidsStage(); if (kidsZoneOpen) renderKidsZone(); },
        isBlocked: () => Boolean(document.querySelector('dialog[open]')),
        // The strike itself also follows Settings' impact sound; the games' own noises follow Kids Zone "Sound".
        sfx: (name) => { if (!name.startsWith('hit') || state?.settings?.impactSound !== false) window.ShotLabAudio?.playKidsSfx?.(name); },
        speak: (text) => { if (getKidsStateObj().voiceOn) window.ShotLabAudio?.speakKidsCheer?.(text); },
      });
    } catch (err) {
      console.warn('[ShotLab] Kids Zone 3D unavailable:', err);
      kidsStageFailed = true;
      document.getElementById('kids-stage')?.remove();
    }
    return kidsStage;
  }

  function disposeKidsStage() {
    try { kidsStage?.dispose(); } catch (err) { console.warn('[ShotLab] Kids Zone 3D dispose:', err); }
    kidsStage = null;
    kidsDrawerOpen = false;
    $('kids-zone-overlay')?.classList.remove('kz-drawer', 'open');
    document.getElementById('kids-stage')?.remove();
  }

  // The 3D view broke: fall back to the SVG page for the rest of this run.
  function dropKidsStage() {
    kidsStageFailed = true;
    disposeKidsStage();
    if (kidsZoneOpen) renderKidsZone();
  }

  function withKidsStage(fn) {
    if (!kidsStage) return;
    try { fn(kidsStage); } catch (err) { console.warn('[ShotLab] Kids Zone 3D:', err); dropKidsStage(); }
  }

  function setKidsDrawer(open) {
    kidsDrawerOpen = Boolean(open) && Boolean(kidsStage);
    $('kids-zone-overlay')?.classList.toggle('open', kidsDrawerOpen);
  }

  function handleIncomingKidsShot(kidShot) {
    if (!kidsZoneOpen || !kidShot || !window.ShotLabKids) return;
    const KZ = window.ShotLabKids;
    if (!kidsArcade) kidsArcade = KZ.createKidsArcadeState();
    const ks = getKidsStateObj();
    const kidsList = Array.isArray(ks.kids) && ks.kids.length ? ks.kids : localKidsFallback.kids;
    // Auto-detect who hit it: fast (>= 45 mph) = grown-up, slow = the kid whose turn it is,
    // or the grown-up the parent tapped as "up" (adultUpId) for this one shot.
    const who = KZ.resolveSwinger(kidsList, ks.activeTurnIdx || 0, kidShot, ks.adultUpId);
    const swinger = who.player || kidsList[0];
    const gameId = KZ.hasGame(ks.activeGame) ? ks.activeGame : 'rocket';
    const bests = ks.playerBests || {};

    const EV = window.ShotLabKids3DEvents;
    const before = EV?.displayState(gameId, kidsArcade, swinger.id);
    const outcome = KZ.applyKidsShotToGame(kidsArcade, gameId, kidShot, swinger, { playerBest: bests[swinger.id] || 0, players: kidsList });
    const nextStars = (ks.stars || 0) + (outcome.starsEarned || 1);
    const nextTrophies = (ks.trophies || 0) + (outcome.trophyWon ? 1 : 0);
    const nextTurn = KZ.nextTurnIdx(kidsList, who, ks.autoRotate);
    const patch = { stars: nextStars, trophies: nextTrophies, activeTurnIdx: nextTurn };
    if (who.clearAdultUp) patch.adultUpId = null;
    coachTargetId = null;
    const bestNow = outcome.playerStats ? outcome.playerStats.best : 0;
    if (swinger.kind !== 'adult' && bestNow > (bests[swinger.id] || 0)) {
      patch.playerBests = { ...bests, [swinger.id]: bestNow };
    }

    // Optimistically update in-memory state immediately so rapid taps/shots never drop stars
    applyKidsLocal(patch);

    // The 3D stage times its own sound and voice to the animation. Build it before asking: on the shot that
    // opens the Kids Zone it does not exist yet, and both would sound.
    ensureKidsStage();
    const audio = window.ShotLabAudio;
    if (!kidsStage && ks.soundOn && audio) {
      if (outcome.trophyWon) audio.playKidsFanfare?.();
      else {
        if (gameId === 'rocket') audio.playKidsWhoosh?.();
        if (gameId === 'fireworks') audio.playKidsFirework?.(outcome.score?.effort >= 1.1 ? 3 : outcome.score?.effort >= 0.6 ? 2 : 1);
        audio.playKidsStarChime?.(outcome.starsEarned);
      }
    }
    if (!kidsStage && ks.voiceOn && audio?.speakKidsCheer) {
      audio.speakKidsCheer(outcome.headline);
    }

    renderKidsZone();
    withKidsStage((stage) => stage.play(EV.describeShot({ gameId, before, arcade: kidsArcade, outcome, shot: kidShot, player: swinger })));
    patchKidsState(patch);
  }

  // Manual parent hit (button, Space = nice hit, Shift+Space = super hit).
  async function fireKidsManual(tier) {
    const ks = getKidsStateObj();
    const gameId = ks.activeGame || 'rocket';
    if (HAS_IPC && typeof api.fireKidsManualHit === 'function') {
      await api.fireKidsManualHit({ tier, gameId });
    } else {
      handleIncomingKidsShot({
        id: `kids_${Date.now()}_manual`,
        ts: new Date().toISOString(),
        source: 'manual',
        tier,
        isKids: true,
        practiceMode: 'kids',
        ballSpeed: tier === 'super' ? 34 : 18,
        carryYds: tier === 'super' ? 26 : 11,
        totalYds: tier === 'super' ? 36 : 18,
        apexFt: tier === 'super' ? 14 : 5,
        hla: 0,
        starsEarned: tier === 'super' ? 2 : 1,
        cheerLabel: tier === 'super' ? 'SUPER SHOT!!' : 'NICE HIT!',
      });
    }
  }

  async function openKidsZone() {
    stopAllBreathPacers();
    window.ShotLabAudio?.stopTempo?.();
    if (presentationCtrl?.isOpen?.()) presentationCtrl.close();
    closeShotLogPopover();
    if (matGlanceOpen) {
      matGlanceOpen = false;
      $('mat-glance-overlay')?.classList.add('hidden');
    }
    closeDrawer();
    document.activeElement?.blur?.(); // Enter must not press the button hiding under the Kids Zone
    kidsZoneOpen = true;
    $('kids-zone-overlay')?.classList.remove('hidden');
    if (HAS_IPC && typeof api.setKidsMode === 'function') {
      const res = await api.setKidsMode(true);
      if (state && res?.kidsState) state.kidsState = res.kidsState;
    }
    if (kidsZoneOpen) renderKidsZone();
  }

  async function closeKidsZone() {
    if (!kidsZoneOpen) return;
    kidsZoneOpen = false;
    kidsExit.cancel();
    disposeKidsStage();
    kidsStageFailed = false; // try the 3D view again next time
    $('kids-zone-overlay')?.classList.add('hidden');
    window.ShotLabAudio?.stopSpeech?.();
    if (HAS_IPC && typeof api.setKidsMode === 'function') {
      const res = await api.setKidsMode(false);
      // Only the course takes Game Lab shots. Browsing the Start screen's tiles can leave an arcade route to
      // "go back to", which would keep the next practice balls out of the stats.
      if (res?.shotRoutingMode?.startsWith('gamelab') && activeMode !== 'gamelab' && !kidsZoneOpen) {
        await api.setShotRoutingMode?.('practice');
      }
    }
    if (activeMode === 'gamelab' && state) {
      gameLabCtrl?.render(state);
    }
  }

  // ---- Coach Card (side panel): focus skill, rotating say-cue, badge shelf ----
  function kidsPlayerList(ks) {
    return Array.isArray(ks.kids) && ks.kids.length >= 1 ? ks.kids : localKidsFallback.kids;
  }

  // The kid whose turn it is (turn order only rotates among kids).
  function currentKidPlayer(ks, list) {
    return window.ShotLabKids.resolveSwinger(list, ks.activeTurnIdx || 0, { source: 'manual' }, null).player || list[0];
  }

  // "B" / "did it!" target: the chip the parent tapped, else the last credited player if a kid,
  // else the current kid.
  function coachTargetPlayer() {
    const ks = getKidsStateObj();
    const list = kidsPlayerList(ks);
    const isKid = (p) => p && p.kind !== 'adult';
    const picked = list.find((p) => p.id === coachTargetId);
    if (isKid(picked)) return picked;
    const last = kidsArcade && kidsArcade.lastPlayerId ? list.find((p) => p.id === kidsArcade.lastPlayerId) : null;
    return isKid(last) ? last : currentKidPlayer(ks, list);
  }

  function coachFocusSkill(ks) {
    const SK = window.ShotLabKidsSkills;
    const game = window.ShotLabKids?.getGame(ks.activeGame);
    return SK.resolveFocusSkill(ks.coachSkill, game?.skillId);
  }

  function renderCoachCardHtml(KZ, ks, kidsList, gameDef) {
    const SK = window.ShotLabKidsSkills;
    if (!SK) return '';
    const skill = SK.resolveFocusSkill(ks.coachSkill, gameDef?.skillId);
    const who = coachTargetPlayer();
    const badges = ks.badges || {};
    const cnt = SK.getSkillCount(badges, who.id, skill.id);
    return `
      <div class="kz-card kz-coach" id="kz-coach-card">
        <span class="kicker" style="color:#fde047;">COACH CARD &middot; SAY IT OUT LOUD</span>
        <div class="kz-coach-head">
          <h4 style="margin:2px 0 6px;">${esc(skill.icon)} ${esc(skill.name)}</h4>
          <select id="kz-coach-skill" class="kz-coach-pick" aria-label="Focus skill">
            <option value="">Auto (this game)</option>
            ${SK.KIDS_SKILLS.map((s) => `<option value="${esc(s.id)}" ${ks.coachSkill === s.id ? 'selected' : ''}>${esc(s.icon)} ${esc(s.name)}</option>`).join('')}
          </select>
        </div>
        <div class="kz-coach-say" id="kz-coach-say">&ldquo;${esc(SK.cueForSwing(skill, coachSwingCount))}&rdquo;</div>
        <div class="muted kz-coach-line"><strong>Skip:</strong> ${esc(skill.skip)}</div>
        <div class="muted kz-coach-line"><strong>Show:</strong> ${esc(skill.show)}</div>
        <div class="muted kz-coach-line"><strong>Success:</strong> ${esc(skill.successLooksLike)}</div>
        <button type="button" class="kz-hit-btn kz-did-it" id="kz-btn-did-it">${esc(who.name)} did it! &#9733; [B] <span class="muted">(${Math.min(cnt, SK.BADGE_THRESHOLD)}/${SK.BADGE_THRESHOLD})</span></button>
        ${kidsList.filter((k) => k.kind !== 'adult').length > 1 ? `
          <div class="kz-coach-chips" role="group" aria-label="Who did it">
            ${kidsList.filter((k) => k.kind !== 'adult').map((k) => `<button type="button" class="kz-chip ${k.id === who.id ? 'on' : ''}" data-kz-coach-target="${esc(k.id)}">${esc(k.name)}</button>`).join('')}
          </div>` : ''}
        <div class="kz-shelf-title muted">Badge shelf</div>
        ${kidsList.map((k) => `
          <div class="kz-shelf-row">
            <span class="kz-shelf-name">${esc(k.name)}</span>
            ${SK.KIDS_SKILLS.map((s) => {
              const earned = SK.isBadgeEarned(badges, k.id, s.id);
              return `<span class="kz-sticker ${earned ? 'earned' : 'locked'}" title="${esc(s.badgeName)}${earned ? ' badge earned' : ''}">${esc(s.icon)}</span>`;
            }).join('')}
          </div>`).join('')}
      </div>`;
  }

  function wireCoachCard() {
    const pick = $('kz-coach-skill');
    if (pick) pick.onchange = (e) => patchKidsState({ coachSkill: e.target.value || null });
    const btn = $('kz-btn-did-it');
    if (btn) btn.onclick = () => coachDidIt();
    document.querySelectorAll('[data-kz-coach-target]').forEach((chip) => {
      chip.onclick = () => { coachTargetId = chip.dataset.kzCoachTarget; renderKidsZone(); };
    });
  }

  async function coachDidIt() {
    const SK = window.ShotLabKidsSkills;
    if (!kidsZoneOpen || !SK) return;
    const ks = getKidsStateObj();
    const who = coachTargetPlayer();
    const skill = coachFocusSkill(ks);
    const res = SK.addSkillSuccess(ks.badges || {}, who.id, skill.id);
    // Optimistic: later taps build on this copy, not on a stale one still waiting on IPC.
    applyKidsLocal({ badges: res.badges });
    renderKidsZone();
    await patchKidsState({ badges: res.badges });
    if (res.earnedNow) {
      const audio = window.ShotLabAudio;
      if (ks.soundOn) audio?.playKidsFanfare?.();
      if (ks.voiceOn) audio?.speakKidsCheer?.(`${who.name} earned the ${skill.badgeName} badge!`);
    }
  }

  function renderKidsZone() {
    const ov = $('kids-zone-overlay');
    if (!ov || !kidsZoneOpen || !window.ShotLabKids) return;
    if (!kidsArcade) kidsArcade = window.ShotLabKids.createKidsArcadeState();

    const KZ = window.ShotLabKids;
    const ks = getKidsStateObj();
    const kidsList = Array.isArray(ks.kids) && ks.kids.length >= 1 ? ks.kids : localKidsFallback.kids;
    const turnKid = currentKidPlayer(ks, kidsList);
    const turnIdx = Math.max(0, kidsList.indexOf(turnKid));
    const adultUpIdx = ks.adultUpId ? kidsList.findIndex((p) => p.id === ks.adultUpId && p.kind === 'adult') : -1;
    const upIdx = adultUpIdx >= 0 ? adultUpIdx : turnIdx;
    const kidIdxs = kidsList.map((p, i) => (p.kind === 'adult' ? -1 : i)).filter((i) => i >= 0);
    const capIdx = kidIdxs.length > 1 ? kidIdxs[(kidIdxs.indexOf(turnIdx) + 1) % kidIdxs.length] : -1;
    // Canvas shows the last credited player after a shot (the turn has already moved on); else who is up.
    const lastCredited = kidsArcade.lastShot ? kidsList.find((p) => p.id === kidsArcade.lastPlayerId) : null;
    const canvasPlayer = lastCredited || kidsList[upIdx] || null;
    const safe = ks.safety || {};
    const safeCount = [safe.safeZone, safe.parkClub, safe.softBalls].filter(Boolean).length;
    const allSafe = safeCount === 3;
    const activeGame = (KZ.hasGame(ks.activeGame) ? ks.activeGame : KZ.KIDS_GAMES[0]?.id) || 'rocket';
    const gameDef = KZ.getGame(activeGame) || KZ.KIDS_GAMES[0];
    const rDone = ks.routineDone || {};
    const kidsDrills = (state?.drillsHub?.drills || []).filter((d) => d.isKidsZone);
    const ls = kidsArcade.lastShot;
    if (ls && ls !== coachLastTs) { coachLastTs = ls; coachSwingCount += 1; }
    const stage = ensureKidsStage();
    ov.classList.toggle('kz-drawer', Boolean(stage));
    ov.classList.toggle('open', Boolean(stage) && kidsDrawerOpen);

    ov.innerHTML = `
      <div class="kz-shell">
        <header class="kz-header">
          <div class="flex-row" style="gap:10px;">
            <h2 class="kz-title">★ KIDS ZONE (AGES 3–6)</h2>
            <span class="badge badge-green">🛡 Practice Stats Protected</span>
            <span class="badge badge-cyan" id="kz-bridge-badge">${state?.bridgeConnected ? 'Launch Pro Live' : 'Tap Mode Ready'}</span>
          </div>
          <div class="flex-row" style="gap:8px;">
            <label class="sub-well" style="padding:5px 9px;font-size:11.5px;display:inline-flex;align-items:center;gap:5px;cursor:pointer;">
              <input type="checkbox" id="kz-chk-sound" ${ks.soundOn ? 'checked' : ''} /> 🔊 Fanfare Chimes
            </label>
            <label class="sub-well" style="padding:5px 9px;font-size:11.5px;display:inline-flex;align-items:center;gap:5px;cursor:pointer;">
              <input type="checkbox" id="kz-chk-voice" ${ks.voiceOn ? 'checked' : ''} /> 🗣 Cheer Voice
            </label>
            <button type="button" class="btn btn-sm" id="kz-btn-safety-tog">${allSafe ? '🛡 Safety Ready ✓' : `🛡 Safety Gate (${safeCount}/3)`}</button>
            ${stage ? '<button type="button" class="btn btn-sm btn-cyan" id="kz-btn-close-drawer">Close panel ▶</button>' : ''}
            <button type="button" class="btn btn-sm btn-crimson" id="kz-btn-exit" title="Hold to leave Kids Zone">✕ Hold to exit [Esc]</button>
          </div>
        </header>

        <section class="kz-team-bar">
          <div>
            <span class="kicker" style="color:#6ee7b7;">COOPERATIVE FAMILY TEAM (US VS. THE GAME)</span>
            <div class="flex-row mt-8" style="gap:6px;">
              <input type="text" id="kz-team-name" value="${esc(ks.teamName || 'Team Moon Dinos')}" maxlength="40" aria-label="Team name" style="font-weight:800;font-size:14px;flex:1;min-width:140px;" />
              <label style="font-size:11px;display:inline-flex;align-items:center;gap:4px;cursor:pointer;">
                <input type="checkbox" id="kz-chk-autorotate" ${ks.autoRotate ? 'checked' : ''} /> Auto-Swap Turns
              </label>
            </div>
          </div>
          <div class="grid-2" style="gap:8px;">
            ${kidsList.map((k, idx) => {
              const isUp = idx === upIdx;
              const isCap = idx === capIdx;
              const isAdult = k.kind === 'adult';
              return `
                <div class="kz-player-pill ${isUp ? 'up' : isCap ? 'captain' : ''}">
                  <div class="flex-row" style="justify-content:space-between;gap:4px;">
                    ${isAdult
                      ? `<button type="button" class="btn btn-xs ${isUp ? 'btn-amber' : 'btn-cyan'}" data-kz-adult-up="${idx}">${isUp ? '⛳ UP NEXT (tap to undo)' : 'Tap when you putt'}</button>`
                      : `<button type="button" class="btn btn-xs ${isUp ? 'btn-amber' : 'btn-cyan'}" data-kz-turn="${idx}">${isUp ? '⛳ SWINGING NOW' : idx === turnIdx ? '⏭ UP AFTER' : '🚀 SET TURN'}</button>`}
                    ${isAdult ? '<span class="muted" style="font-size:10px;">Grown-up</span>' : `<label class="muted" style="font-size:10px;">Age <input type="number" min="2" max="12" data-kz-kid-age="${idx}" value="${esc(k.age)}" aria-label="Player ${idx + 1} age" style="width:42px;" /></label>`}
                  </div>
                  <input type="text" data-kz-kid-name="${idx}" value="${esc(k.name)}" maxlength="24" aria-label="Player ${idx + 1} name" style="font-weight:800;font-size:13px;margin-top:2px;" />
                  <div class="flex-row" style="justify-content:space-between;gap:4px;">
                    <span class="kz-kind-tog" role="group" aria-label="Player ${idx + 1} type">
                      <button type="button" class="kz-kind-btn ${isAdult ? '' : 'on'}" data-kz-kind="${idx}" data-kz-kind-val="kid">Kid</button>
                      <button type="button" class="kz-kind-btn ${isAdult ? 'on' : ''}" data-kz-kind="${idx}" data-kz-kind-val="adult">Grown-up</button>
                    </span>
                    ${kidsList.length > 1 ? `<button type="button" class="btn btn-xs" data-kz-remove="${idx}" aria-label="Remove player ${idx + 1}">✕</button>` : ''}
                  </div>
                </div>`;
            }).join('')}
            ${kidsList.length < 4 ? '<button type="button" class="btn btn-xs btn-cyan" id="kz-btn-add-player">+ Add player</button>' : ''}
          </div>
          <div class="kz-jar">
            <div style="text-align:center;">
              <div class="kicker">TEAM STARS</div>
              <div class="kz-jar-num">★ ${esc(ks.stars || 0)}</div>
            </div>
            <div style="text-align:center;">
              <div class="kicker">TROPHIES</div>
              <div class="kz-jar-num">🏆 ${esc(ks.trophies || 0)}</div>
            </div>
          </div>
        </section>

        ${(!allSafe || kidsSafetyExpanded) ? `
          <section class="kz-card" style="border-color:${allSafe ? 'var(--green-bd)' : 'var(--yellow-bd)'};">
            <div class="head-row" style="margin-bottom:6px;">
              <div>
                <span class="kicker" style="color:${allSafe ? '#6ee7b7' : '#fde047'};">INDOOR SIM PRE-FLIGHT SAFETY &amp; HEAVY 5–8YO CLUB SETUP</span>
                <strong>${allSafe ? 'All 3 Safety Rules Checked — Cleared for Blastoff!' : 'Tap all 3 safety rules + wrap Rocket Tape 3–5" down grip (DO NOT saw shafts!)'}</strong>
              </div>
              ${allSafe ? '<button type="button" class="btn btn-xs" id="kz-btn-hide-safe">Hide Tips</button>' : ''}
            </div>
            <div class="kz-safe-row">
              <button type="button" class="kz-safe-btn ${safe.safeZone ? 'done' : ''}" data-kz-safe="safeZone">${safe.safeZone ? '✓' : '○'} 1. Waiting sibling stays on Mission Control rug</button>
              <button type="button" class="kz-safe-btn ${safe.parkClub ? 'done' : ''}" data-kz-safe="parkClub">${safe.parkClub ? '✓' : '○'} 2. "Park the Club!" flat before trading + 2 clubs out max</button>
              <button type="button" class="kz-safe-btn ${safe.softBalls ? 'done' : ''}" data-kz-safe="softBalls">${safe.softBalls ? '✓' : '○'} 3. 2" Tall Tee + AlmostGolf/Foam balls (Rocket Tape grip)</button>
            </div>
          </section>` : ''}

        <div class="kz-main-grid">
          <section class="kz-arena">
            <div class="kz-game-tabs">
              ${KZ.KIDS_GAMES.map((g) => `
                <button type="button" class="kz-game-tab ${g.id === activeGame ? 'active' : ''}" data-kz-game="${esc(g.id)}">
                  ${g.icon} ${esc(g.short)}
                </button>`).join('')}
            </div>

            <div class="flex-row" style="justify-content:space-between;">
              <div>
                <strong style="color:#fff;font-size:15px;">${gameDef.icon} ${esc(gameDef.name)}</strong>
                <span class="muted" style="font-size:11.5px;margin-left:8px;">${esc(gameDef.clubTip)}</span>
              </div>
              <button type="button" class="btn btn-xs" id="kz-btn-reset-game">↻ Reset Game</button>
            </div>

            ${stage ? '' : `<div>${KZ.renderKidsGameSvg(activeGame, kidsArcade, ls, { player: canvasPlayer, players: kidsList, score: null, playerStats: kidsArcade.players?.[canvasPlayer?.id] || null })}</div>`}

            <div class="kz-banner">
              <div class="kz-banner-head">${esc(kidsArcade.lastBanner)}</div>
              <div class="kz-banner-sub">${esc(kidsArcade.lastSubBanner)}${ls ? ` · Last Ball: ${Math.round(ls.ballSpeed)} mph · ${Math.round(ls.totalYds)} yds` : ''}</div>
            </div>

            <div class="kz-big-btns">
              <button type="button" class="kz-hit-btn good" id="kz-btn-manual-hit">+1 ★ Nice Hit! (${esc(kidsList[upIdx]?.name || 'Team')}) [Space]</button>
              <button type="button" class="kz-hit-btn super" id="kz-btn-manual-super">+2 ★ SUPER BLAST! (Tap When Foam Misses Sensor) [Shift+Space]</button>
            </div>
          </section>

          <aside class="kz-side">
            <div class="kz-card">
              <span class="kicker" style="color:var(--cyan);">12-MINUTE ROUTINE · STOP WHILE THEY WANT MORE!</span>
              <h4 style="margin:2px 0 8px;">Today&apos;s Mini Mission Plan</h4>
              ${KZ.KIDS_ROUTINE_STEPS.map((st, idx) => {
                const checked = Boolean(rDone[st.id]);
                return `
                  <label class="mind-check-item" style="margin-bottom:5px;border-color:${checked ? 'var(--green-bd)' : 'var(--border)'};">
                    <input type="checkbox" data-kz-step="${esc(st.id)}" ${checked ? 'checked' : ''} />
                    <div>
                      <strong>${idx + 1}. ${esc(st.title)} (${esc(st.mins)})</strong>
                      <div class="muted" style="font-size:10.5px;">${esc(st.hint)}</div>
                    </div>
                  </label>`;
              }).join('')}
            </div>

            ${renderCoachCardHtml(KZ, ks, kidsList, gameDef)}

            <div class="kz-card">
              <span class="kicker" style="color:#c4b5fd;">TOO-HEAVY 5–8YO CLUB FIXES &amp; DRILLS</span>
              <h4 style="margin:2px 0 6px;">Rocket Tape &amp; Games Guide (${kidsDrills.length || KZ.HEAVY_CLUB_TIPS.length})</h4>
              <div style="display:flex;flex-direction:column;gap:5px;max-height:220px;overflow-y:auto;">
                ${(kidsDrills.length ? kidsDrills : KZ.HEAVY_CLUB_TIPS.map((t, i) => ({ id: `tip_${i}`, title: t.title, keyFeel: t.body, duration: '' }))).map((d) => `
                  <div class="sub-well" style="padding:6px 8px;">
                    <strong style="font-size:11.5px;color:#fff;">${esc(d.title)}${d.duration ? ` <span class="muted">(${esc(d.duration)})</span>` : ''}</strong>
                    <div class="muted" style="font-size:10.5px;">${esc(d.keyFeel || d.why || '')}</div>
                  </div>`).join('')}
              </div>
            </div>
          </aside>
        </div>
      </div>
    `;

    kidsExit.bind($('kz-btn-exit'));
    if ($('kz-btn-close-drawer')) $('kz-btn-close-drawer').onclick = () => setKidsDrawer(false);
    wireCoachCard();
    $('kz-chk-sound').onchange = (e) => patchKidsState({ soundOn: Boolean(e.target.checked) });
    $('kz-chk-voice').onchange = (e) => patchKidsState({ voiceOn: Boolean(e.target.checked) });
    $('kz-btn-safety-tog').onclick = () => { kidsSafetyExpanded = !kidsSafetyExpanded; renderKidsZone(); };
    if ($('kz-btn-hide-safe')) $('kz-btn-hide-safe').onclick = () => { kidsSafetyExpanded = false; renderKidsZone(); };
    $('kz-team-name').onchange = async (e) => {
      const val = e.target.value.trim() || ks.teamName;
      await patchKidsState({ teamName: val });
    };
    $('kz-chk-autorotate').onchange = (e) => patchKidsState({ autoRotate: Boolean(e.target.checked) });

    ov.querySelectorAll('[data-kz-turn]').forEach((btn) => {
      btn.onclick = () => patchKidsState({ activeTurnIdx: Number(btn.dataset.kzTurn) || 0, adultUpId: null });
    });
    ov.querySelectorAll('[data-kz-adult-up]').forEach((btn) => {
      btn.onclick = () => {
        const adultId = kidsList[Number(btn.dataset.kzAdultUp)]?.id;
        patchKidsState({ adultUpId: ks.adultUpId === adultId ? null : (adultId || null) });
      };
    });
    ov.querySelectorAll('[data-kz-kid-name]').forEach((inp) => {
      inp.onchange = async () => {
        const idx = Number(inp.dataset.kzKidName);
        const updated = kidsList.map((k, i) => (i === idx ? { ...k, name: inp.value.trim() || k.name } : k));
        await patchKidsState({ kids: updated });
        const hitBtn = $('kz-btn-manual-hit');
        if (hitBtn) hitBtn.textContent = `+1 ★ Nice Hit! (${updated[upIdx]?.name || 'Team'}) [Space]`;
      };
    });
    ov.querySelectorAll('[data-kz-kid-age]').forEach((inp) => {
      inp.onchange = () => {
        const idx = Number(inp.dataset.kzKidAge);
        patchKidsState({ kids: kidsList.map((k, i) => (i === idx ? { ...k, age: Number(inp.value) || k.age } : k)) });
      };
    });
    ov.querySelectorAll('[data-kz-kind]').forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.kzKind);
        const kind = btn.dataset.kzKindVal === 'adult' ? 'adult' : 'kid';
        patchKidsState({
          kids: kidsList.map((k, i) => {
            if (i !== idx) return k;
            const { age, ...rest } = k;
            return kind === 'kid' ? { ...rest, kind, age: Number.isFinite(age) ? age : 4 } : { ...rest, kind };
          }),
        });
      };
    });
    ov.querySelectorAll('[data-kz-remove]').forEach((btn) => {
      btn.onclick = () => {
        if (kidsList.length <= 1) return;
        const idx = Number(btn.dataset.kzRemove);
        const remaining = kidsList.filter((_, i) => i !== idx);
        const nextUp = Math.min(turnIdx > idx ? turnIdx - 1 : turnIdx, remaining.length - 1);
        const upGone = kidsList[idx]?.id === ks.adultUpId;
        patchKidsState({ kids: remaining, activeTurnIdx: Math.max(0, nextUp), ...(upGone ? { adultUpId: null } : {}) });
      };
    });
    if ($('kz-btn-add-player')) {
      $('kz-btn-add-player').onclick = () => {
        if (kidsList.length >= 4) return;
        // Unique id (never reuse a removed player's id: it would inherit their badges and best).
        const ids = new Set(kidsList.map((k) => k.id));
        let id = `k${Date.now().toString(36)}`;
        while (ids.has(id)) id = `k${Date.now().toString(36)}${Math.floor(Math.random() * 36).toString(36)}`.slice(0, 16);
        patchKidsState({ kids: [...kidsList, { id, name: `Player ${kidsList.length + 1}`, age: 4, kind: 'kid' }] });
      };
    }
    ov.querySelectorAll('[data-kz-safe]').forEach((btn) => {
      btn.onclick = () => {
        const k = btn.dataset.kzSafe;
        patchKidsState({ safety: { ...safe, [k]: !safe[k] } });
      };
    });
    ov.querySelectorAll('[data-kz-game]').forEach((btn) => {
      btn.onclick = () => patchKidsState({ activeGame: btn.dataset.kzGame });
    });
    $('kz-btn-reset-game').onclick = () => {
      KZ.resetKidsGame(kidsArcade, activeGame);
      renderKidsZone();
      withKidsStage((s3) => s3.reset());
    };
    ov.querySelectorAll('[data-kz-step]').forEach((cb) => {
      cb.onchange = () => {
        const k = cb.dataset.kzStep;
        patchKidsState({ routineDone: { ...rDone, [k]: Boolean(cb.checked) } });
      };
    });

    $('kz-btn-manual-hit').onclick = () => fireKidsManual('hit');
    $('kz-btn-manual-super').onclick = () => fireKidsManual('super');
    if (stage) window.ShotLabKidsParent?.tidy(ov);

    withKidsStage((s3) => {
      const EV = window.ShotLabKids3DEvents;
      const up = kidsList[upIdx] || kidsList[0];
      s3.setModel({
        games: KZ.KIDS_GAMES.map((g) => ({ id: g.id, short: g.short })),
        activeGame,
        players: kidsList,
        upId: up?.id,
        adultUpId: ks.adultUpId || null,
        stars: ks.stars || 0,
        trophies: ks.trophies || 0,
        safetyOk: allSafe,
        soundOn: ks.soundOn,
        stateOf: (id) => (id === 'bowling' ? EV.bowlingLaneState(kidsArcade, up?.kind) : EV.displayState(id, kidsArcade, up?.id)),
      });
    });
  }

  function syncTempoModal() {
    const settings = state?.settings || {};
    const audio = window.ShotLabAudio;
    const running = Boolean(audio?.isTempoRunning?.());
    $('select-tempo').value = running ? (audio.getTempoPreset?.() || '24/8') : 'off';
    $('select-tempo-sound').value = settings.tempoSound || 'tones';
    $('select-tempo-gap').value = String(settings.tempoGapSec || 0);
    $('tmp-status-txt').textContent = running ? `Running: ${$('select-tempo').value}` : 'Stopped';
    const mc = settings.studio?.mindCheckin || {};
    const fc = settings.studio?.flowConfig || {};
    if ($('chk-breath-audio')) $('chk-breath-audio').checked = Boolean(fc.breathAudio);
    if ($('select-breath-protocol')) {
      const proto = audio?.protocolForMindState?.(mc.state || 'locked');
      $('select-breath-protocol').value = proto?.id || 'coherent';
    }
    const bRun = Boolean(audio?.isBreathPacerRunning?.());
    if ($('btn-dlg-breath-toggle')) $('btn-dlg-breath-toggle').textContent = bRun ? '■ Stop Breath Pacer' : '▶ Start Breath Pacer';
  }

  function syncCheckinModal() {
    const studio = state?.settings?.studio || {};
    const rc = studio.roundCheckin;
    const mc = studio.mindCheckin || {};
    const todayStr = localDateISO();
    const todayLog = Array.isArray(studio.flowLogs) ? studio.flowLogs.find((l) => l && l.date === todayStr) : null;
    const scoreEl = $('chk-round-score');
    if (scoreEl) {
      scoreEl.value = rc?.score ? String(rc.score) : '';
      scoreEl.dataset.initVal = scoreEl.value;
    }
    const selectedStruggles = Array.isArray(rc?.struggles) ? rc.struggles : [];
    document.querySelectorAll('[data-chk-struggle]').forEach((cb) => {
      cb.checked = selectedStruggles.includes(cb.dataset.chkStruggle);
    });
    const stgGroup = document.querySelector('[data-chk-struggle]')?.closest('[role="group"]');
    if (stgGroup) stgGroup.dataset.initVal = JSON.stringify(selectedStruggles.slice().sort());
    if ($('chk-flow-rating')) $('chk-flow-rating').value = String(todayLog?.flowRating ?? 4);
    if ($('chk-process-rating')) $('chk-process-rating').value = String(todayLog?.processRating ?? 4);
    if ($('chk-mind-state')) $('chk-mind-state').value = todayLog?.mindState || mc.state || 'locked';
    if ($('chk-mind-warmup')) $('chk-mind-warmup').checked = todayLog ? Boolean(todayLog.warmupDone) : (mc.warmupDoneDate === todayStr);
  }

  // ==================== ACTIONS ====================
  async function confirmClub(shotId, actualClub) {
    if (!api.confirmClub) {
      showToast(`Confirmed ${actualClub} (demo mode)`);
      return;
    }
    const res = await api.confirmClub(shotId, actualClub);
    if (res?.ok && !res.alreadyConfirmed) {
      const n = Number(res.inferredCount) || 0;
      const inferredNote = n ? ` · ${n} nearby shot${n === 1 ? '' : 's'} inferred ${actualClub}` : '';
      showToast((res.isDemoPreview ? `Confirmed demo club → ${actualClub}` : `Calibrated ${actualClub}!`) + inferredNote);
    }
  }

  async function unconfirmClub(shotId) {
    if (!api.unconfirmClub) return;
    const res = await api.unconfirmClub(shotId);
    if (res?.ok && !res.alreadyUnconfirmed) {
      const n = Number(res.revertedCount) || 0;
      showToast(`Unconfirmed ${res.club}` + (n ? ` · ${n} inferred label${n === 1 ? '' : 's'} reverted` : ''));
    }
  }

  async function syncGsproClub(target) {
    if (!api.switchGsproClub) { showToast(`GSPro Sync skipped (no bridge)`); return; }
    const res = await api.switchGsproClub(target);
    showToast(res?.ok ? `GSPro switched → ${target}` : `GSPro switch: ${res?.reason || 'skipped'}`);
  }

  function maybePlayShotAudio(snap) {
    const newest = snap.shots?.[0] || snap.currentShot;
    const id = newest ? newest.id : null;
    if (!initialLoadComplete) {
      initialLoadComplete = true;
      lastKnownNewestShotId = id;
      return;
    }
    if (!newest || !id || id === lastKnownNewestShotId) return;
    lastKnownNewestShotId = id;
    if (snap.eventType !== 'shot' || newest.isPreviewSeed || newest.isTap) return;
    const audio = window.ShotLabAudio;
    if (!audio) return;
    const fc = snap.settings?.studio?.flowConfig || {};
    if (activeLabMode === 'flow' && fc.batchEnabled) {
      return;
    }
    if (snap.settings?.impactSound && audio.playClubImpact && audio.claimImpact?.(newest.id) !== false) {
      audio.playClubImpact(newest.activeClub, newest.metrics?.ballSpeed, newest.strike?.location);
    }
    if (snap.settings?.gradeChime && audio.playGradeChime) audio.playGradeChime(newest.scorecard?.overallGrade);
    if (snap.settings?.audioCaddie && audio.speakShot) audio.speakShot(newest, { practiceMode: newest.practiceMode || snap.settings.practiceMode, handedness: snap.settings.handedness });
  }

  function render(snap) {
    if (!snap) return;
    window.ShotLabStartUi?.claimSnapshot(snap); // first: the shot may belong to the tile highlighted on Start
    const prevTopId = state?.shots?.[0]?.id || null;
    const nextTopId = snap.shots?.[0]?.id || null;
    if (!state && challengeStore) {
      if (snap.settings?.studio?.challengeBests) challengeStore.setBests(snap.settings.studio.challengeBests);
      const diff = snap.settings?.studio?.challengeDifficulty || 'standard';
      challengeStore.setDifficulty(diff, lastReviewData?.patterns?.ellipse80 || lastPlanData?.patterns30d?.ellipse80 || null);
    }
    state = snap;

    const batchCfg = snap.settings?.studio?.flowConfig || {};
    if (snap.eventType === 'shot' && snap.currentShot && snap.currentShot.id !== flowSession.lastBatchShotId) {
      flowSession.lastBatchShotId = snap.currentShot.id;
      if (activeLabMode === 'flow' && batchCfg.batchEnabled && !snap.currentShot.isPreviewSeed && !snap.currentShot.isTap) {
        if (flowSession.batchRevealed) {
          if (flowSession.batchShots.length >= (batchCfg.batchSize || 5)) flowSession.batchShots = [];
          flowSession.batchRevealed = false;
        }
        flowSession.batchShots.push(snap.currentShot);
        if (flowSession.batchShots.length >= (batchCfg.batchSize || 5)) {
          flowSession.batchRevealed = true;
        }
      }
    }

    maybePlayShotAudio(snap);
    renderTopbar(snap);

    // Feed real live/demo shots into Challenge Arena or Short Game Lab only when 02 Practice is active
    let pendingBests = null;
    if (snap.eventType === 'shot' && snap.currentShot && snap.currentShot.id !== lastChallengeScoredId && challengeStore) {
      lastChallengeScoredId = snap.currentShot.id;
      if (activeMode === 'practice' && activePracticeSub === 'challenge') {
        const res = challengeStore.recordShot(snap.currentShot);
        api.setChallengeState(challengeStore.getObsPayload());
        if (res?.bestsChanged && res.bests) pendingBests = res.bests;
      }
    }
    if (snap.eventType === 'shot' && snap.currentShot && !snap.currentShot.isPreviewSeed && snap.currentShot.id !== lastShortGameShotId && shortGameStore) {
      lastShortGameShotId = snap.currentShot.id;
      if (activeMode === 'practice' && activePracticeSub === 'shortgame' && (!snap.currentShot.isTap || shortGameStore.state.subTab === 'putt')) {
        shortGameStore.recordShot(snap.currentShot, {
          matrix: snap.settings?.studio?.wedgeMatrix || [],
          matType: snap.settings?.studio?.matType || 'fiberbuilt',
          handedness: snap.settings?.handedness || 'RH',
        });
      }
    }
    const isNewShotEvt = Boolean(snap.eventType === 'shot' && snap.currentShot && snap.currentShot.id !== lastPresentedShotId);
    if (isNewShotEvt) {
      lastPresentedShotId = snap.currentShot.id;
      dismissUndoToast();
      if (presentationCtrl?.isOpen?.()) {
        presentationCtrl.onShotArrived(snap.currentShot);
      }
    }

    let gameLabShotApplied = false;
    const gameViewVisible = (activeMode === 'gamelab' && !kidsZoneOpen) || (Boolean(presentationCtrl?.hasGame3dInDeck?.()) && !kidsZoneOpen);
    if (snap.eventType === 'shot' && snap.currentShot && !snap.currentShot.isPreviewSeed && snap.currentShot.id !== lastGameLabShotId && golfGameStore) {
      lastGameLabShotId = snap.currentShot.id;
      if (gameViewVisible) {
        gameLabShotApplied = Boolean(gameLabCtrl?.handleIncomingShot(snap.currentShot));
      }
    }

    renderPractice(snap);
    if (activeMode === 'plan') renderPlan();
    if (gameViewVisible) gameLabCtrl?.render(snap, gameLabShotApplied);
    if (gameViewVisible) syncUndoButton(); // the game may just have scored this shot
    if (matGlanceOpen) renderMatGlance(snap);

    const shotLogSig = `${snap.activeSession?.id || ''}|${snap.activeSession?.shotCount || 0}|${snap.deletedCount || 0}|${snap.currentShot?.id || ''}|${snap.currentShot?.activeClub || ''}|${(snap.shots || []).length}`;
    if (shotLogState.open && shotLogSig !== lastShotLogSnapSig) {
      lastShotLogSnapSig = shotLogSig;
      if (!$('shot-log-tbody')?.contains(document.activeElement)) {
        refreshShotLogPopover();
      }
    } else if (!shotLogState.open) {
      lastShotLogSnapSig = shotLogSig;
    }

    if ($('dlg-session')?.open) renderSessionModal({ forceInputs: false });
    if (presentationCtrl?.isOpen?.()) {
      presentationCtrl.onStateUpdate(snap);
    }
    if (kidsZoneOpen && $('kz-bridge-badge')) {
      $('kz-bridge-badge').textContent = snap.bridgeConnected ? 'Launch Pro Live' : 'Tap Mode Ready';
    }
    if (pendingBests) {
      queueMicrotask(() => { api.updateStudioState({ challengeBests: pendingBests }); });
    }

    if (nextTopId && nextTopId !== prevTopId && activeMode !== 'practice') {
      clearTimeout(tabRefreshTimer);
      tabRefreshTimer = setTimeout(() => {
        if (activeMode === 'plan') loadPlanTab();
        else if (activeMode === 'review') loadReviewTab();
        else if (activeMode === 'bag') loadBagTab();
      }, 300);
    }
  }

  // ==================== EVENT WIRING ====================
  populateClubFilterSelect($('rev-club-filter'), true);
  populateClubFilterSelect($('vid-club'), true);
  populateClubFilterSelect($('bag-mgr-club'), true);
  populateClubFilterSelect($('shot-log-club-filter'), true);
  $('bag-mgr-club').value = bagFilters.mgrClub;

  if ($('btn-session-ctrl')) $('btn-session-ctrl').onclick = () => openDialog('dlg-session');
  if ($('btn-undo-shot')) $('btn-undo-shot').onclick = undoLastShot;
  if ($('btn-shot-log')) {
    $('btn-shot-log').onclick = (ev) => {
      ev.stopPropagation();
      if (shotLogState.open) closeShotLogPopover();
      else openShotLogPopover({ sessionId: null, sessionLabel: null, page: 1 });
    };
  }
  if ($('shot-log-popover')) {
    $('shot-log-popover').addEventListener('click', (ev) => ev.stopPropagation());
  }
  if ($('shot-log-close-btn')) $('shot-log-close-btn').onclick = closeShotLogPopover;
  if ($('shot-log-undo-btn')) $('shot-log-undo-btn').onclick = undoLastShot;
  document.querySelectorAll('#shot-log-scope-seg button').forEach((b) => {
    b.onclick = () => {
      shotLogState.sessionId = null;
      shotLogState.sessionLabel = null;
      shotLogState.scope = b.dataset.slScope === 'all' ? 'all' : 'session';
      shotLogState.page = 1;
      refreshShotLogPopover();
    };
  });
  if ($('shot-log-club-filter')) {
    $('shot-log-club-filter').onchange = (e) => {
      shotLogState.club = e.target.value || 'ALL';
      shotLogState.page = 1;
      refreshShotLogPopover();
    };
  }
  if ($('shot-log-clear-session-filter')) {
    $('shot-log-clear-session-filter').onclick = () => {
      shotLogState.sessionId = null;
      shotLogState.sessionLabel = null;
      shotLogState.scope = 'session';
      shotLogState.page = 1;
      refreshShotLogPopover();
    };
  }
  if ($('shot-log-prev')) {
    $('shot-log-prev').onclick = () => {
      if (shotLogState.page > 1) { shotLogState.page -= 1; refreshShotLogPopover(); }
    };
  }
  if ($('shot-log-next')) {
    $('shot-log-next').onclick = () => {
      if (shotLogState.page < shotLogState.totalPages) { shotLogState.page += 1; refreshShotLogPopover(); }
    };
  }
  if ($('shot-log-restore-btn')) {
    $('shot-log-restore-btn').onclick = async () => {
      const r = await api.restoreDeletedShots({ club: shotLogState.club !== 'ALL' ? shotLogState.club : null });
      showToast(`Restored ${r?.restored || 0} deleted shot(s).`);
      refreshShotLogPopover();
      if (activeMode === 'bag') loadBagTab();
      else if (activeMode === 'review') loadReviewTab();
    };
  }
  window.addEventListener('resize', () => {
    if (shotLogState.open) positionShotLogPopover();
  });

  function resetFlowBatchState() {
    flowSession.batchShots = [];
    flowSession.lastBatchShotId = null;
    flowSession.batchRevealed = false;
    flowSession.feelCalls = {};
    flowSession.processTotal = 0;
    flowSession.processCommitted = 0;
  }

  if ($('btn-ses-new')) {
    $('btn-ses-new').onclick = async () => {
      const curSes = state?.activeSession || null;
      const titleVal = ($('ses-name-input')?.value || '').trim();
      const notesVal = ($('ses-notes-input')?.value || '').trim();
      const isNewCustomTitle = Boolean(titleVal && (!curSes || titleVal !== curSes.name));
      const opts = isNewCustomTitle
        ? { name: titleVal, notes: notesVal || undefined }
        : {};
      const res = await api.startSession?.(opts);
      if (res?.ok) {
        resetFlowBatchState();
        await renderSessionModal({ forceInputs: true });
        showToast(`Started new session: ${res.session?.name || 'Ready'}`);
      }
    };
  }
  if ($('btn-ses-save-meta')) {
    $('btn-ses-save-meta').onclick = async () => {
      const titleVal = ($('ses-name-input')?.value || '').trim();
      const notesVal = ($('ses-notes-input')?.value || '').trim();
      const res = await api.updateSession?.({ name: titleVal || undefined, notes: notesVal });
      if (res?.ok) {
        await renderSessionModal({ forceInputs: true });
        showToast('Updated session details');
      }
    };
  }
  if ($('btn-ses-save-close')) {
    $('btn-ses-save-close').onclick = async () => {
      const hadActive = Boolean(state?.activeSession);
      const titleVal = ($('ses-name-input')?.value || '').trim();
      const notesVal = ($('ses-notes-input')?.value || '').trim();
      await api.closeSession?.({ status: 'saved', name: titleVal || undefined, notes: notesVal });
      resetFlowBatchState();
      await renderSessionModal({ forceInputs: true });
      showToast(hadActive ? 'Session saved & closed' : 'Cleared live tape');
    };
  }
  if ($('btn-ses-save-debrief')) {
    $('btn-ses-save-debrief').onclick = async () => {
      const hadActive = Boolean(state?.activeSession);
      const titleVal = ($('ses-name-input')?.value || '').trim();
      const notesVal = ($('ses-notes-input')?.value || '').trim();
      const exp = await api.exportDebrief?.({ club: 'ALL', days: 1 });
      await api.closeSession?.({ status: 'saved', name: titleVal || undefined, notes: notesVal });
      resetFlowBatchState();
      await renderSessionModal({ forceInputs: true });
      if (exp?.ok) showToast(`Session saved & debrief exported: ${String(exp.filePath || '').split(/[/\\]/).pop()}`);
      else showToast(hadActive ? 'Session saved & closed' : 'Cleared live tape');
    };
  }
  if ($('btn-ses-close-only')) {
    $('btn-ses-close-only').onclick = async () => {
      await api.closeSession?.({ status: 'closed' });
      resetFlowBatchState();
      await renderSessionModal({ forceInputs: true });
      showToast('Session closed');
    };
  }

  document.querySelectorAll('#lifecycle-nav .mode-btn').forEach((b) => { b.onclick = () => switchMode(b.dataset.mode); });
  document.querySelectorAll('#glob-mode-seg button').forEach((b) => {
    b.onclick = () => {
      const fn = api.setPracticeContext || api.updateSettings;
      fn({ practiceMode: b.dataset.pm });
      showToast(`Mode: ${b.textContent}`);
    };
  });
  document.querySelectorAll('#glob-tier-seg button').forEach((b) => {
    b.onclick = () => api.updateSettings({ tierId: b.dataset.tier });
  });
  $('select-active-feel').onchange = (e) => {
    const fn = api.setPracticeContext || api.updateSettings;
    fn({ activeFeelId: e.target.value || null });
  };
  $('btn-fire-demo').onclick = () => api.fireDemo($('demo-select').value || null);
  $('btn-clear-session').onclick = async () => {
    resetFlowBatchState();
    render(await api.clearSession());
  };
  $('btn-audio-caddie').onclick = () => api.updateSettings({ audioCaddie: !state?.settings?.audioCaddie });
  $('btn-mat-glance').onclick = () => {
    closeShotLogPopover();
    matGlanceOpen = !matGlanceOpen;
    $('mat-glance-overlay').classList.toggle('hidden', !matGlanceOpen);
    if (matGlanceOpen) renderMatGlance(state);
  };
  $('btn-mg-close').onclick = () => { matGlanceOpen = false; $('mat-glance-overlay').classList.add('hidden'); };
  $('pill-db').onclick = async () => {
    await api.syncHistory();
    showToast('Synced SimWatch sessions');
    if (activeMode === 'plan') loadPlanTab();
    else if (activeMode === 'review') loadReviewTab();
    else if (activeMode === 'bag') loadBagTab();
  };

  const openSimWatchPanel = () => {
    const pill = $('pill-bridge');
    if (!pill || pill.getAttribute('role') !== 'button') return;
    const btn = $('btn-start-simwatch');
    const msg = $('simwatch-start-msg');
    msg.textContent = '';
    btn.disabled = false;
    btn.hidden = !(state && state.canStartSimWatch && HAS_IPC && typeof api.startSimWatch === 'function');
    if (btn.hidden) msg.textContent = 'Start SimWatch from its folder: run_simwatch.bat';
    openDialog('dlg-simwatch');
  };
  $('pill-bridge').onclick = openSimWatchPanel;
  $('pill-bridge').onkeydown = (ev) => {
    if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openSimWatchPanel(); }
  };
  $('btn-start-simwatch').onclick = async () => {
    const btn = $('btn-start-simwatch');
    const msg = $('simwatch-start-msg');
    btn.disabled = true;
    msg.textContent = 'Starting\u2026';
    try {
      const res = await api.startSimWatch();
      msg.textContent = (res && res.message) || '';
      if (!res || !res.ok) btn.disabled = res && res.reason === 'failed' ? false : btn.disabled;
    } catch {
      msg.textContent = 'Start SimWatch from its folder: run_simwatch.bat';
      btn.disabled = false;
    }
  };

  $('btn-obs').onclick = () => openDialog('dlg-obs');
  $('btn-tempo-dlg').onclick = () => openDialog('dlg-tempo');
  $('bag-cal-btn').onclick = () => openDialog('dlg-cal');
  $('btn-csv').onclick = () => openDialog('dlg-csv');
  $('btn-settings').onclick = () => openSettingsAtTab('general');
  initRigActionsUi();
  if ($('btn-updates')) $('btn-updates').onclick = () => openDialog('dlg-updates');
  if ($('btn-settings-open-updates')) {
    $('btn-settings-open-updates').onclick = () => {
      closeDialog('dlg-settings');
      openDialog('dlg-updates');
    };
  }
  if ($('btn-upd-check')) $('btn-upd-check').onclick = () => runUpdateCheck({ silent: false });
  if ($('btn-upd-all')) $('btn-upd-all').onclick = () => runApplyUpdate('all');
  if ($('btn-upd-restart-now')) $('btn-upd-restart-now').onclick = () => { api.relaunchApp?.(); };
  if ($('upd-targets-list')) {
    $('upd-targets-list').addEventListener('click', (ev) => {
      const btn = ev.target?.closest ? ev.target.closest('[data-upd-target]') : null;
      if (!btn) return;
      const target = btn.getAttribute('data-upd-target');
      if (target) runApplyUpdate(target);
    });
  }
  document.querySelectorAll('[data-open-layout-settings]').forEach((b) => {
    b.onclick = () => openSettingsAtTab('layout');
  });
  document.querySelectorAll('#settings-tab-seg button').forEach((b) => {
    b.onclick = () => setSettingsTab(b.dataset.stab);
  });
  document.querySelectorAll('[data-layout-preset]').forEach((b) => {
    b.onclick = () => {
      const preset = PRACTICE_LAYOUT_PRESETS[b.dataset.layoutPreset] || DEFAULT_PRACTICE_LAYOUT;
      settingsLayoutDraft = sanitizePracticeLayout(preset);
      renderSettingsLayoutEditor();
    };
  });
  if ($('btn-layout-reset')) {
    $('btn-layout-reset').onclick = () => {
      settingsLayoutDraft = sanitizePracticeLayout(DEFAULT_PRACTICE_LAYOUT);
      renderSettingsLayoutEditor();
    };
  }
  $('plan-btn-checkin').onclick = () => openDialog('dlg-checkin');
  $('glob-park-btn').onclick = () => openDialog('dlg-park');
  $('plan-add-park').onclick = () => openDialog('dlg-park');
  $('bag-open-wedge-print').onclick = () => openDialog('dlg-wedge');
  if ($('bag-calibrate-wedges')) {
    $('bag-calibrate-wedges').onclick = () => {
      activePracticeSub = 'shortgame';
      if (shortGameStore) shortGameStore.state.subTab = 'matrix';
      document.querySelectorAll('#prac-sub-seg button').forEach((x) => x.classList.toggle('active', x.dataset.psub === 'shortgame'));
      api.setChallengeState(null);
      switchMode('practice');
      renderPractice(state);
    };
  }
  if ($('bag-reset-wedges')) {
    $('bag-reset-wedges').onclick = async () => {
      const defaults = [
        { club: 'PW', label: 'PW (45°)', cells: [{ arm: '7:30', pct: '50%', carry: 68, roll: 5 }, { arm: '9:00', pct: '75%', carry: 96, roll: 4 }, { arm: '10:30', pct: '90%', carry: 116, roll: 3 }, { arm: 'Full', pct: '100%', carry: 126, roll: 3 }] },
        { club: 'GW', label: 'GW (50°)', cells: [{ arm: '7:30', pct: '50%', carry: 58, roll: 4 }, { arm: '9:00', pct: '75%', carry: 84, roll: 3 }, { arm: '10:30', pct: '90%', carry: 102, roll: 2 }, { arm: 'Full', pct: '100%', carry: 112, roll: 1 }] },
        { club: 'SW', label: 'SW (54°)', cells: [{ arm: '7:30', pct: '50%', carry: 48, roll: 3 }, { arm: '9:00', pct: '75%', carry: 72, roll: 2 }, { arm: '10:30', pct: '90%', carry: 89, roll: 1 }, { arm: 'Full', pct: '100%', carry: 99, roll: -1 }] },
        { club: 'LW', label: 'LW (58°)', cells: [{ arm: '7:30', pct: '50%', carry: 38, roll: 2 }, { arm: '9:00', pct: '75%', carry: 60, roll: 1 }, { arm: '10:30', pct: '90%', carry: 75, roll: 0 }, { arm: 'Full', pct: '100%', carry: 84, roll: -2 }] },
      ];
      await api.updateStudioState({ wedgeMatrix: defaults });
      renderBag();
      showToast('Wedge Yardage Card reset to defaults');
    };
  }
  $('pill-keys').onclick = () => openDialog('dlg-keys');
  $('pill-replay').onclick = async () => {
    const cur = lastReplayStatus;
    if (!cur || !cur.enabled) {
      showToast('Swing replay needs the SimWatch video rig running (python simwatch.py video).');
      return;
    }
    const res = await api.setAutoReplay(cur.mode !== 'auto');
    if (!res || !res.ok) showToast(`Replay toggle failed: ${(res && res.error) || 'SimWatch not reachable'}`);
    else showToast(res.replay && res.replay.mode === 'auto' ? 'Auto replay ON: swing shows over GSPro after each shot' : 'Auto replay OFF: watch swings here in ShotLab (or ▶ Swing)');
  };
  $('btn-replay-last').onclick = async () => {
    const res = await api.replayLastSwing();
    if (!res || !res.ok) showToast(`Replay failed: ${(res && res.error) || 'SimWatch not reachable'}`);
  };
  if ($('btn-kids-zone')) {
    $('btn-kids-zone').onclick = () => (kidsZoneOpen ? closeKidsZone() : openKidsZone());
  }
  $('btn-drills').onclick = () => (drawerState.open ? closeDrawer() : openDrawerWithDrill());
  $('drawer-close').onclick = closeDrawer;
  $('drawer-backdrop').onclick = closeDrawer;
  if ($('drawer-section-filter')) $('drawer-section-filter').onchange = (e) => { drawerState.section = e.target.value; drawerState.selectedId = null; renderDrawer(); };
  $('drawer-fault-filter').onchange = (e) => { drawerState.fault = e.target.value; drawerState.selectedId = null; renderDrawer(); };
  $('drawer-mode-filter').onchange = (e) => { drawerState.mode = e.target.value; drawerState.selectedId = null; renderDrawer(); };
  if ($('btn-mg-flow')) {
    $('btn-mg-flow').onclick = async () => {
      const curFc = state?.settings?.studio?.flowConfig || {};
      await api.updateStudioState({ flowConfig: { ...curFc, matGlanceFlow: !curFc.matGlanceFlow } });
      renderMatGlance(state);
    };
  }

  document.querySelectorAll('[data-close-dlg]').forEach((b) => { b.onclick = () => closeDialog(b.dataset.closeDlg); });

  // Practice controls
  document.querySelectorAll('#prac-sub-seg button').forEach((b) => {
    b.onclick = () => {
      activePracticeSub = b.dataset.psub;
      document.querySelectorAll('#prac-sub-seg button').forEach((x) => x.classList.toggle('active', x.dataset.psub === activePracticeSub));
      if (activePracticeSub === 'challenge' && challengeStore) {
        api.setChallengeState(challengeStore.getObsPayload());
      } else {
        api.setChallengeState(null);
      }
      renderPractice(state);
    };
  });
  document.querySelectorAll('#prac-lab-seg button').forEach((b) => {
    b.onclick = () => {
      stopAllBreathPacers();
      activeLabMode = b.dataset.lmode;
      document.querySelectorAll('#prac-lab-seg button').forEach((x) => x.classList.toggle('active', x.dataset.lmode === activeLabMode));
      renderPractice(state);
    };
  });
  $('prac-intent-shape').onchange = (e) => api.updateStudioState({ intendedShape: e.target.value });
  $('prac-goal-toggle').onclick = () => api.updateStudioState({ showGoalLine: state?.settings?.studio?.showGoalLine === false });
  $('prac-mission-drill').onclick = () => openDrawerWithDrill(missionState?.drillId || null);
  $('prac-mission-clear').onclick = () => { missionState = null; renderPractice(state); };

  // Plan controls
  ['plan-body-ham', 'plan-body-ankle', 'plan-body-energy'].forEach((id) => {
    $(id).onchange = () => api.updateStudioState({
      bodyCheckin: {
        hamstrings: Number($('plan-body-ham').value),
        ankle: $('plan-body-ankle').value,
        energy: Number($('plan-body-energy').value),
      },
    });
  });
  ['plan-mind-state', 'plan-mind-noise'].forEach((id) => {
    if ($(id)) {
      $(id).onchange = () => {
        if (id === 'plan-mind-state') stopAllBreathPacers();
        const curMc = state?.settings?.studio?.mindCheckin || {};
        api.updateStudioState({
          mindCheckin: {
            ...curMc,
            state: $('plan-mind-state')?.value || 'locked',
            noise: Number($('plan-mind-noise')?.value || 2),
          },
        });
      };
    }
  });
  $('plan-swap-cue').onclick = async () => {
    const pool = [
      { id: 'cue_shaft', text: 'Shaft pointed at left thigh at address (P1)', club: 'All' },
      { id: 'cue_wrist', text: 'Lead wrist flat through P6–P7 impact zone', club: 'Irons' },
      { id: 'cue_cruise', text: '98 mph cruise rhythm (no max-effort Driver)', club: 'DR' },
    ];
    const cur = state?.settings?.studio?.activeCues || [];
    const next = cur[0]?.id === 'cue_cruise' ? pool.slice(0, 2) : [pool[2], pool[1]];
    await api.updateStudioState({ activeCues: next });
    renderPlan();
  };
  $('plan-btn-start').onclick = () => {
    missionState = { title: 'Coached Plan Block', drillId: null, badge: 'ACTIVE BLOCK' };
    switchMode('practice');
    renderPractice(state);
  };
  document.querySelectorAll('#plan-dur-seg button').forEach((b) => {
    b.onclick = () => {
      planDurationMin = Number(b.dataset.min) || 20;
      document.querySelectorAll('#plan-dur-seg button').forEach((x) => x.classList.toggle('active', x === b));
      renderPlan();
    };
  });

  // Review controls
  $('rev-club-filter').onchange = (e) => { reviewFilters.club = e.target.value; loadReviewTab(); };
  $('rev-mode-filter').onchange = (e) => { reviewFilters.mode = e.target.value; loadReviewTab(); };
  document.querySelectorAll('#rev-days-seg button').forEach((b) => { b.onclick = () => { reviewFilters.days = Number(b.dataset.days); loadReviewTab(); }; });
  document.querySelectorAll('#rev-sub-seg button').forEach((b) => { b.onclick = () => { activeReviewSub = b.dataset.sub; renderReview(); }; });
  document.querySelectorAll('#rev-leaks-filter-seg button').forEach((b) => { b.onclick = () => { reviewFilters.faultsOnly = b.dataset.lf === 'faults'; renderReview(); }; });
  document.querySelectorAll('#rev-trend-seg button').forEach((b) => {
    b.onclick = () => {
      activeTrendMetric = b.dataset.metric;
      document.querySelectorAll('#rev-trend-seg button').forEach((x) => x.classList.toggle('active', x === b));
      renderReview();
    };
  });
  $('rev-btn-sync').onclick = async () => { await api.syncHistory(); loadReviewTab(); showToast('Synced SimWatch history'); };
  $('rev-export-md').onclick = async () => {
    const r = await api.exportDebrief({ club: reviewFilters.club, days: reviewFilters.days || null });
    if (r?.ok) showToast(`Saved coaching debrief: ${String(r.filePath || '').split(/[/\\]/).pop()}`);
    else if (r && !r.canceled && r.error) showToast(`Export failed: ${r.error}`);
  };

  // Video compare controls
  (function wireVideoSyncHandlers() {
    const dtl = $('vid-player-dtl');
    const fo = $('vid-player-fo');
    const best = $('vid-player-best');
    const playBtn = $('btn-vid-play');
    const readout = $('vid-time-readout');
    const players = [dtl, fo, best].filter(Boolean);
    const progUntil = new WeakMap();
    const markProgrammatic = (el, ms = 300) => { progUntil.set(el, Date.now() + ms); };
    const isProgrammatic = (el) => (progUntil.get(el) || 0) > Date.now();
    const updatePlayLabel = () => {
      const vids = getActiveVideos();
      const anyPlaying = vids.some((v) => !v.paused && !v.ended);
      if (playBtn) playBtn.textContent = anyPlaying ? '❚❚ Pause' : '▶ Play Synced';
    };
    players.forEach((v) => {
      v.addEventListener('timeupdate', () => {
        const active = getActiveVideos();
        if (!active.includes(v)) return;
        if (v === active[0] && readout && Number.isFinite(v.currentTime)) {
          readout.textContent = `${v.currentTime.toFixed(2)}s`;
        }
      });
      v.addEventListener('play', () => {
        const active = getActiveVideos();
        if (!active.includes(v)) return;
        if (!isProgrammatic(v)) {
          active.forEach((other) => {
            if (other !== v && other.paused) {
              markProgrammatic(other, 250);
              other.playbackRate = videoState.playbackRate;
              other.play?.().catch(() => {});
            }
          });
        }
        updatePlayLabel();
      });
      v.addEventListener('pause', () => {
        const active = getActiveVideos();
        if (!active.includes(v)) return;
        if (!isProgrammatic(v) && !v.ended) {
          active.forEach((other) => {
            if (other !== v && !other.paused) {
              markProgrammatic(other, 250);
              other.pause?.();
            }
          });
        }
        updatePlayLabel();
      });
      v.addEventListener('ended', updatePlayLabel);
      v.addEventListener('seeked', () => {
        const active = getActiveVideos();
        if (!active.includes(v)) return;
        if (isProgrammatic(v)) return;
        const t = Number.isFinite(v.currentTime) ? v.currentTime : 0;
        if (readout) readout.textContent = `${t.toFixed(2)}s`;
        active.forEach((other) => {
          if (other === v) return;
          const targetT = (Number.isFinite(other.duration) && other.duration > 0) ? Math.min(t, other.duration) : t;
          if (Math.abs((other.currentTime || 0) - targetT) > 0.04) {
            markProgrammatic(other, 350);
            other.currentTime = targetT;
          }
        });
      });
    });
    if (playBtn) {
      playBtn.onclick = () => {
        const vids = getActiveVideos();
        const playing = vids.some((v) => !v.paused && !v.ended);
        vids.forEach((v) => {
          markProgrammatic(v, 250);
          if (playing) v.pause?.();
          else { v.playbackRate = videoState.playbackRate; v.play?.().catch(() => {}); }
        });
        updatePlayLabel();
      };
    }
    const prevBtn = $('btn-vid-prev-frame');
    const nextBtn = $('btn-vid-next-frame');
    if (prevBtn) {
      prevBtn.onclick = () => {
        const vids = getActiveVideos();
        vids.forEach((v) => {
          markProgrammatic(v, 350);
          v.pause?.();
          v.currentTime = Math.max(0, (v.currentTime || 0) - 1 / 60);
        });
        if (vids[0] && readout && Number.isFinite(vids[0].currentTime)) {
          readout.textContent = `${vids[0].currentTime.toFixed(2)}s`;
        }
        updatePlayLabel();
      };
    }
    if (nextBtn) {
      nextBtn.onclick = () => {
        const vids = getActiveVideos();
        vids.forEach((v) => {
          markProgrammatic(v, 350);
          v.pause?.();
          const nextT = (v.currentTime || 0) + 1 / 60;
          v.currentTime = (Number.isFinite(v.duration) && v.duration > 0) ? Math.min(v.duration, nextT) : nextT;
        });
        if (vids[0] && readout && Number.isFinite(vids[0].currentTime)) {
          readout.textContent = `${vids[0].currentTime.toFixed(2)}s`;
        }
        updatePlayLabel();
      };
    }
  })();
  $('vid-club').onchange = (e) => { videoState.club = e.target.value; videoState.selectedShotId = null; videoState.compareShotId = null; loadVideoTab(); };
  if ($('vid-tag-filter')) {
    $('vid-tag-filter').onchange = (e) => {
      videoState.tagFilter = e.target.value || 'all';
      videoState.selectedShotId = null;
      videoState.compareShotId = null;
      loadVideoTab();
    };
  }
  if ($('btn-vid-nipper-vs-fat')) {
    $('btn-vid-nipper-vs-fat').onclick = async () => {
      const allRes = videoState.demoMode
        ? getDemoVideoCompareResponse({ club: videoState.club, tagFilter: 'all' })
        : await api.getVideoCompare({ club: videoState.club, tagFilter: 'all' });
      const clips = allRes?.recentWithClips || [];
      const nippers = clips.filter((c) => c.effectiveContactTag === 'crisp_nipper');
      const fats = clips.filter((c) => c.effectiveContactTag === 'mat_fat');
      if (!nippers.length || !fats.length) {
        showToast('Need at least 1 Crisp Nipper & 1 Mat-Fat Bounce clip (auto-detected or manually tagged) to compare.');
        return;
      }
      nippers.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
      videoState.tagFilter = 'all';
      videoState.selectedShotId = nippers[0].id;
      videoState.compareShotId = fats[0].id;
      await loadVideoTab();
      showToast('Comparing Best Crisp Nipper vs Latest Mat-Fat Bounce!');
    };
  }
  $('btn-vid-refresh').onclick = () => {
    if (videoState.demoMode) {
      videoState.selectedShotId = null;
      videoState.compareShotId = null;
    }
    videoState.demoMode = false;
    loadVideoTab();
  };
  $('btn-vid-sync-empty').onclick = async () => {
    if (videoState.demoMode) {
      videoState.selectedShotId = null;
      videoState.compareShotId = null;
    }
    videoState.demoMode = false;
    await api.syncHistory();
    loadVideoTab();
  };
  if ($('btn-vid-exit-demo')) {
    $('btn-vid-exit-demo').onclick = () => {
      videoState.demoMode = false;
      videoState.selectedShotId = null;
      videoState.compareShotId = null;
      videoState.tagFilter = 'all';
      if ($('vid-tag-filter')) $('vid-tag-filter').value = 'all';
      loadVideoTab();
      showToast('Returned to synced real swing clips.');
    };
  }
  if ($('btn-vid-reset-filters')) {
    $('btn-vid-reset-filters').onclick = () => {
      videoState.club = 'ALL';
      videoState.tagFilter = 'all';
      videoState.selectedShotId = null;
      videoState.compareShotId = null;
      if ($('vid-club')) $('vid-club').value = 'ALL';
      if ($('vid-tag-filter')) $('vid-tag-filter').value = 'all';
      loadVideoTab();
    };
  }
  if ($('btn-vid-demo-preview')) {
    $('btn-vid-demo-preview').onclick = () => {
      videoState.demoMode = true;
      videoState.club = 'ALL';
      videoState.tagFilter = 'all';
      videoState.selectedShotId = null;
      videoState.compareShotId = null;
      if ($('vid-club')) $('vid-club').value = 'ALL';
      loadVideoTab();
      showToast('Loaded 4 demo wedge clips for tag & Nipper-vs-Mat-Fat preview!');
    };
  }
  document.querySelectorAll('#vid-speed-seg button').forEach((b) => {
    b.onclick = () => {
      videoState.playbackRate = Number(b.dataset.speed) || 0.5;
      document.querySelectorAll('#vid-speed-seg button').forEach((x) => x.classList.toggle('active', x === b));
      getActiveVideos().forEach((v) => { v.playbackRate = videoState.playbackRate; });
    };
  });
  $('btn-promote-goto').onclick = async () => {
    if (videoState.selectedShotId && api.promoteGoTo) {
      const res = await api.promoteGoTo(videoState.selectedShotId);
      showToast(res?.ok ? 'Promoted ★ to My-Go-To!' : (res?.error || 'Could not promote'));
      loadVideoTab();
    }
  };

  // My Bag controls
  document.querySelectorAll('#bag-view-seg button').forEach((b) => { b.onclick = () => { activeBagView = b.dataset.bview; renderBag(); }; });
  $('bag-days').onchange = (e) => { bagFilters.days = Number(e.target.value); loadBagTab(); };
  $('bag-mode-filter').onchange = (e) => { bagFilters.mode = e.target.value; loadBagTab(); };
  $('bag-qual-filter').onchange = (e) => { bagFilters.quality = e.target.value; loadBagTab(); };
  $('bag-cat-filter').onchange = (e) => { bagFilters.category = e.target.value; loadBagTab(); };
  $('bag-mgr-club').onchange = (e) => { bagFilters.mgrClub = e.target.value; renderBag(); loadBagShotsManager(); };
  $('bag-trim-btn').onclick = () => { bagFilters.trimOutliers = !bagFilters.trimOutliers; loadBagTab(); };
  $('bag-restore-btn').onclick = async () => {
    const r = await api.restoreDeletedShots({});
    showToast(`Restored ${r?.restored || 0} deleted shot(s).`);
    loadBagTab();
  };
  $('bag-refresh-btn').onclick = loadBagTab;
  ['bag-wind', 'bag-temp', 'bag-alt', 'bag-lie'].forEach((id) => {
    $(id).oninput = () => {
      bagFilters.warp.wind = Number($('bag-wind').value);
      bagFilters.warp.temp = Number($('bag-temp').value);
      bagFilters.warp.alt = Number($('bag-alt').value);
      bagFilters.warp.lie = $('bag-lie').value;
      $('bag-wind-lbl').textContent = `${bagFilters.warp.wind} mph`;
      $('bag-temp-lbl').textContent = `${bagFilters.warp.temp}°F`;
      $('bag-alt-lbl').textContent = `${bagFilters.warp.alt} ft`;
      renderBag();
    };
  });
  $('bag-warp-reset').onclick = () => {
    bagFilters.warp = { wind: 0, temp: 70, alt: 0, lie: 'fairway' };
    $('bag-wind').value = '0'; $('bag-temp').value = '70'; $('bag-alt').value = '0'; $('bag-lie').value = 'fairway';
    $('bag-wind-lbl').textContent = '0 mph'; $('bag-temp-lbl').textContent = '70°F'; $('bag-alt-lbl').textContent = '0 ft';
    renderBag();
  };

  // Tempo, CSV, Settings, Checkin, Park, Print modal actions
  $('select-tempo').onchange = (e) => {
    const preset = e.target.value;
    const audio = window.ShotLabAudio;
    if (preset === 'off') audio?.stopTempo?.();
    else audio?.startTempo?.(preset, null, { sound: $('select-tempo-sound').value, gapSec: Number($('select-tempo-gap').value) });
    api.updateSettings({ tempoPreset: preset });
    syncTempoModal();
  };
  $('select-tempo-sound').onchange = (e) => {
    window.ShotLabAudio?.setTempoOptions?.({ sound: e.target.value });
    api.updateSettings({ tempoSound: e.target.value });
  };
  $('select-tempo-gap').onchange = (e) => {
    const gapSec = Number(e.target.value) || 0;
    window.ShotLabAudio?.setTempoOptions?.({ gapSec });
    api.updateSettings({ tempoGapSec: gapSec });
  };
  $('btn-tempo-toggle').onclick = () => {
    const next = $('select-tempo').value === 'off' ? '24/8' : 'off';
    $('select-tempo').value = next;
    $('select-tempo').onchange({ target: { value: next } });
  };
  if ($('dlg-tempo')) {
    $('dlg-tempo').addEventListener('close', () => stopAllBreathPacers());
  }
  if ($('chk-breath-audio')) {
    $('chk-breath-audio').onchange = (e) => {
      const curFc = state?.settings?.studio?.flowConfig || {};
      api.updateStudioState({ flowConfig: { ...curFc, breathAudio: Boolean(e.target.checked) } });
    };
  }
  if ($('btn-dlg-breath-toggle')) {
    $('btn-dlg-breath-toggle').onclick = () => {
      const audio = window.ShotLabAudio;
      if (!audio?.startBreathPacer) return;
      const updateDlgBreath = (t) => {
        const st = $('dlg-breath-status');
        const btn = $('btn-dlg-breath-toggle');
        if (st) st.textContent = t.running ? `${t.phase} (${t.cycle}/${t.totalCycles}) — ${t.cue}` : (t.completed ? 'Mind centered — lock Quiet Eye & go' : 'Ready');
        if (btn) btn.textContent = t.running ? '■ Stop Breath Pacer' : '▶ Start Breath Pacer';
      };
      if (audio.isBreathPacerRunning?.()) audio.stopBreathPacer(updateDlgBreath);
      else audio.startBreathPacer($('select-breath-protocol')?.value || 'sigh', updateDlgBreath, { audio: Boolean($('chk-breath-audio')?.checked) });
    };
  }
  $('btn-csv-import-once').onclick = async () => { if (api.importCsv) { const r = await api.importCsv({ watch: false }); $('csv-status-msg').textContent = r.ok ? `Imported ${r.count} shots.` : (r.error || ''); } };
  $('btn-csv-watch').onclick = async () => { if (api.importCsv) { const r = await api.importCsv({ watch: true }); $('csv-status-msg').textContent = r.ok ? `Watching ${r.path}` : (r.error || ''); } };
  $('btn-csv-stop').onclick = async () => { if (api.stopCsvWatch) await api.stopCsvWatch(); };
  $('btn-reset-cal').onclick = async () => { if (api.resetCalibration) await api.resetCalibration(); showToast('Calibration reset'); closeDialog('dlg-cal'); };
  $('btn-save-settings').onclick = async () => {
    const customLofts = {};
    document.querySelectorAll('[data-loft-club]').forEach((inp) => { customLofts[inp.dataset.loftClub] = inp.value.trim() === '' ? null : Number(inp.value); });
    await api.updateSettings({
      driverSpeedMph: Number($('set-driver-speed').value) || 98,
      handedness: $('set-handedness').value,
      altitudeFt: Number($('set-altitude').value) || 0,
      // blank = leave the current temperature alone (undefined is skipped by updateSettings)
      airTempF: $('set-air-temp').value.trim() !== '' && Number.isFinite(Number($('set-air-temp').value)) ? Number($('set-air-temp').value) : undefined,
      obsAutoHideSec: Number($('set-obs-autohide').value) || 0,
      impactSound: $('set-impact-sound').checked,
      gradeChime: $('set-grade-chime').checked,
      audioCaddie: $('set-audio-caddie').checked,
      autoSwitch: { minConfidence: Math.max(0.7, Math.min(0.99, (Number($('set-autoswitch-conf').value) || 90) / 100)) },
      customLofts,
    });
    const studioPatch = { matType: $('set-mat-type').value };
    if (settingsLayoutDraft) {
      studioPatch.practiceLayout = sanitizePracticeLayout(settingsLayoutDraft);
      if (!HAS_IPC) saveLocalPracticeLayout(studioPatch.practiceLayout);
    }
    await api.updateStudioState(studioPatch);
    closeDialog('dlg-settings');
    showToast('Settings & tile layout saved!');
  };
  if ($('btn-clear-round-checkin')) {
    $('btn-clear-round-checkin').onclick = async () => {
      await api.updateStudioState({ roundCheckin: null });
      if ($('chk-round-score')) {
        $('chk-round-score').value = '';
        $('chk-round-score').dataset.initVal = '';
      }
      document.querySelectorAll('[data-chk-struggle]').forEach((cb) => { cb.checked = false; });
      const stgGroup = document.querySelector('[data-chk-struggle]')?.closest('[role="group"]');
      if (stgGroup) stgGroup.dataset.initVal = '[]';
      if (activeMode === 'plan') renderPlan();
      showToast('Cleared last round check-in.');
    };
  }
  $('btn-save-checkin').onclick = async () => {
    const todayStr = localDateISO();
    const scoreEl = $('chk-round-score');
    const stgGroup = document.querySelector('[data-chk-struggle]')?.closest('[role="group"]');
    const checkedStruggles = Array.from(document.querySelectorAll('[data-chk-struggle]:checked'))
      .map((cb) => cb.dataset.chkStruggle)
      .filter(Boolean);
    const curStrugglesStr = JSON.stringify(checkedStruggles.slice().sort());
    const rawScore = Number(scoreEl?.value);
    const hasRoundScore = scoreEl && scoreEl.value.trim() !== '' && Number.isFinite(rawScore) && rawScore >= 55 && rawScore <= 140;
    const strugglesModified = Boolean(stgGroup && curStrugglesStr !== (stgGroup.dataset.initVal || '[]'));
    const roundModified = Boolean(
      (scoreEl && scoreEl.value !== (scoreEl.dataset.initVal || '')) ||
      strugglesModified
    );
    const ss = state?.sessionStats || {};
    const curLogs = Array.isArray(state?.settings?.studio?.flowLogs) ? state.settings.studio.flowLogs.slice() : [];
    const entry = {
      id: `fl_${todayStr}_${Date.now().toString(36)}`,
      date: todayStr,
      ts: new Date().toISOString(),
      warmupDone: Boolean($('chk-mind-warmup')?.checked),
      mindState: $('chk-mind-state')?.value || 'locked',
      flowRating: Number($('chk-flow-rating')?.value || 4),
      processRating: Number($('chk-process-rating')?.value || 4),
      avgScore: typeof ss.avgScore === 'number' ? Math.round(ss.avgScore) : null,
      avgSg: typeof ss.avgSg === 'number' ? Math.round(ss.avgSg * 100) / 100 : null,
      shotsCount: Number(ss.count) || 0,
    };
    const nextLogs = [entry, ...curLogs.filter((l) => l && l.date !== todayStr)].slice(0, 90);
    const patch = { flowLogs: nextLogs };
    if (roundModified) {
      if (!hasRoundScore && !checkedStruggles.length) {
        patch.roundCheckin = null;
      } else {
        patch.roundCheckin = {
          score: hasRoundScore ? Math.round(rawScore) : null,
          struggles: checkedStruggles,
          ts: todayStr,
        };
      }
    }
    await api.updateStudioState(patch);
    closeDialog('dlg-checkin');
    if (activeMode === 'review' && $('rev-flow-corr') && window.ShotLabCharts?.renderFlowCorrelationHtml) {
      $('rev-flow-corr').innerHTML = window.ShotLabCharts.renderFlowCorrelationHtml(nextLogs);
    }
    if (activeMode === 'plan') renderPlan();
    showToast('Mind & Flow Check-In saved!');
  };
  $('btn-save-park').onclick = async () => {
    const txt = ($('park-input').value || '').trim();
    if (!txt) return;
    const cur = state?.settings?.studio?.parkedIdeas || [];
    await api.updateStudioState({ parkedIdeas: [{ id: `pk_${Date.now()}`, text: txt, ts: localDateISO() }, ...cur] });
    $('park-input').value = '';
    closeDialog('dlg-park');
    renderPlan();
    showToast('Captured into Parking Lot!');
  };
  $('btn-print-wedge').onclick = () => window.print();
  if ($('btn-export-wedge-png')) {
    $('btn-export-wedge-png').onclick = async () => {
      const phoneCvs = $('wedge-phone-canvas');
      const matrix = labelLofts(state?.settings?.studio?.wedgeMatrix, state?.settings);
      let dataUrl = null;
      if (phoneCvs && window.ShotLabShortGame?.renderPhoneWedgeCardToCanvas) {
        dataUrl = window.ShotLabShortGame.renderPhoneWedgeCardToCanvas(phoneCvs, matrix, {
          matType: state?.settings?.studio?.matType || 'fiberbuilt',
          dateStr: localDateISO(),
        });
      }
      if (!dataUrl || !api.savePngDataUrl) {
        showToast('Could not render Phone Card PNG.');
        return;
      }
      const res = await api.savePngDataUrl({ dataUrl, defaultName: `ShotLab_Wedge_Card_${localDateISO()}.png` });
      if (res?.ok) showToast(`Saved Phone Card PNG${res.filePath ? `: ${res.filePath}` : '!'}`);
      else if (res && !res.canceled && res.error) showToast(`Save failed: ${res.error}`);
    };
  }

  // 05 Game Lab controller (links/unreal/gspro)
  gameLabCtrl = window.ShotLabGameLab
    ? window.ShotLabGameLab.createGameLabController({
        $,
        esc,
        api,
        getState: () => state,
        openDrawerWithDrill,
        showToast,
        golfGameStore,
        onAim: () => presentationCtrl?.holdSlide?.(),
        isRoutingHeld: () => Boolean(window.ShotLabStartUi?.isOpen()),
      })
    : null;
  gameLabCtrl?.init();
  window.shotlabReplay = { cancel: () => Boolean(gameLabCtrl?.cancelReplay?.()) };
  // The Start screen keeps the course's round and the scramble's apart.
  window.shotlabRounds = golfGameStore && {
    course: () => golfGameStore.courseRound(),
    inProgress: (id) => golfGameStore.roundInProgress(id === 'scramble' ? 'scramble' : golfGameStore.courseRound().gameMode),
    restart: () => $('mg-btn-reset')?.click(),
  };

  presentationCtrl = window.ShotLabPresentation
    ? window.ShotLabPresentation.createPresentationController({
        getState: () => state,
        getReviewData: () => lastReviewData,
        getChallengeSummary: () => challengeStore?.getObsPayload?.() || null,
        onMountGame3d: (snap) => {
          gameLabCtrl?.ensureLinksTrack?.();
          gameLabCtrl?.render?.(snap || state, false);
        },
        onUnmountGame3d: () => {
          if (activeMode !== 'gamelab') gameLabCtrl?.onLeaveMode?.();
        },
        isGameFlightAnimating: () => Boolean(gameLabCtrl?.isFlightAnimating?.()),
        onResizeGame3d: () => { gameLabCtrl?.forceResize?.(); },
        onAfterClose: () => {
          if (activeMode !== 'gamelab') {
            gameLabCtrl?.onLeaveMode?.();
          } else {
            gameLabCtrl?.render?.(state, false);
            gameLabCtrl?.forceResize?.();
          }
          renderPractice(state);
        },
        saveConfig: (presentation) => {
          if (state?.settings?.studio) state.settings.studio.presentation = presentation;
          return api.updateStudioState({ presentation });
        },
        showToast,
        esc,
        fmtSg,
        sgCol,
      })
    : null;

  if ($('btn-present-mode')) {
    $('btn-present-mode').onclick = () => {
      if (kidsZoneOpen) closeKidsZone();
      if (matGlanceOpen) { matGlanceOpen = false; $('mat-glance-overlay')?.classList.add('hidden'); }
      closeShotLogPopover();
      closeDrawer();
      hideMetricPopover();
      hideHoverPopover();
      presentationCtrl?.toggle?.();
    };
  }

  // Space on a focused button fires its click on keyup; stop that while Kids Zone owns Space.
  window.addEventListener('keyup', (ev) => {
    // A dialog over the Kids Zone (Start, Show / hide) keeps Space for its own buttons.
    if (kidsZoneOpen && (ev.key === ' ' || ev.code === 'Space') && !document.querySelector('dialog[open]')) {
      const tag = (ev.target?.tagName || '').toUpperCase();
      if (tag !== 'INPUT' && tag !== 'SELECT' && tag !== 'TEXTAREA') ev.preventDefault();
    }
  });

  window.addEventListener('keydown', (ev) => {
    if (document.querySelector('dialog[open]')) return;
    const tag = (ev.target?.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (presentationCtrl?.isOpen?.()) {
      if (ev.key === 'Escape') { ev.preventDefault(); presentationCtrl.close(); return; }
      const pk = ev.key.toLowerCase();
      if (pk === 'z' && !ev.altKey && !ev.shiftKey && !ev.repeat && gameOnScreen()) { ev.preventDefault(); undoLastShot(); return; }
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
      if (pk === 'v') { ev.preventDefault(); presentationCtrl.close(); return; }
      if (ev.key === ' ') { ev.preventDefault(); presentationCtrl.togglePause(); return; }
      if (ev.key === 'ArrowRight') { ev.preventDefault(); presentationCtrl.nextSlide(); return; }
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); presentationCtrl.prevSlide(); return; }
      if (pk === 's') { ev.preventDefault(); presentationCtrl.toggleSetupDrawer(); return; }
      if (/^[1-9]$/.test(ev.key)) { ev.preventDefault(); presentationCtrl.jumpToSlide(Number(ev.key) - 1); return; }
      return;
    }
    if (ev.key === 'Escape') {
      if (kidsZoneOpen) { if (ev.repeat) return; if (kidsDrawerOpen) setKidsDrawer(false); else kidsExit.key(ev); return; }
      if (matGlanceOpen) { matGlanceOpen = false; $('mat-glance-overlay').classList.add('hidden'); }
      closeShotLogPopover();
      hideMetricPopover();
      hideHoverPopover();
      closeDrawer();
      return;
    }
    const k = ev.key.toLowerCase();
    if ((ev.metaKey || ev.ctrlKey) && !ev.altKey && !ev.shiftKey && k === 'z') {
      if (!ev.repeat && !kidsZoneOpen && !matGlanceOpen && (state?.shotRoutingMode !== 'gamelab_arcade' || gameOnScreen())) {
        ev.preventDefault();
        undoLastShot();
      }
      return;
    }
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (kidsZoneOpen) {
      if (k === 'k') kidsExit.key(ev);
      else if (k === 'b' && !ev.shiftKey) { if (!ev.repeat) coachDidIt(); }
      else if (ev.key === ' ' || ev.code === 'Space') {
        // Parent controls: Space = nice hit, Shift+Space = super hit for the current player.
        ev.preventDefault();
        if (!ev.repeat) fireKidsManual(ev.shiftKey ? 'super' : 'hit');
      }
      return;
    }
    if (matGlanceOpen) {
      if (k === 'm') { $('btn-mat-glance').click(); }
      return;
    }
    if (k === 'm') { $('btn-mat-glance').click(); }
    else if (k === 'v') { $('btn-present-mode')?.click(); }
    else if (k === 'z') { if (!ev.repeat && (state?.shotRoutingMode !== 'gamelab_arcade' || gameOnScreen())) undoLastShot(); }
    else if (k === 'l') { $('btn-shot-log')?.click(); }
    else if (k === 'k') { if (!ev.repeat) openKidsZone(); }
    else if (k === 'd') { $('btn-drills').click(); }
    else if (k === 'p') {
      ev.preventDefault();
      openDialog('dlg-park');
      $('park-input')?.focus();
    }
    else if (k === '1') switchMode('plan');
    else if (k === '2') switchMode('practice');
    else if (k === '3') switchMode('review');
    else if (k === '4') switchMode('bag');
    else if (k === '5') switchMode('gamelab');
    else if (k === 'r' && activeMode === 'gamelab') gameLabCtrl?.resetCamera();
  });

  if (HAS_IPC && typeof api.onState === 'function') {
    api.onState(render);
    api.onKidsShot?.((shot) => {
      window.ShotLabStartUi?.claimLiveShot(shot);
      handleIncomingKidsShot(shot);
    });
    api.onGameLabShot?.((shot) => {
      window.ShotLabStartUi?.claimLiveShot(shot);
      dismissUndoToast();
      if (shot && shot.id !== lastGameLabShotId && ((activeMode === 'gamelab' && !kidsZoneOpen) || (Boolean(presentationCtrl?.hasGame3dInDeck?.()) && !kidsZoneOpen))) {
        lastGameLabShotId = shot.id;
        if (presentationCtrl?.isOpen?.()) presentationCtrl.onShotArrived(shot);
        const applied = Boolean(gameLabCtrl?.handleIncomingShot(shot));
        gameLabCtrl?.render(state, applied);
        syncUndoButton();
      }
    });
    api.onAutoSwitch?.((info) => {
      if (info?.result?.ok) showToast(`Auto-Switched GSPro → ${info.target} (${Math.round(info.confidence)}%)`);
    });
    api.onRigActionProgress?.((evt) => {
      if (!evt || !evt.id) return;
      if (evt.state === 'done' || evt.state === 'error') {
        rigUi.results[evt.id] = { ok: evt.state === 'done', message: evt.message || '', details: evt.details || [] };
      }
      if ($('dlg-rig-actions')?.open) renderRigActionsDialog();
    });
    api.onUpdateStatus?.((st) => {
      if (st && typeof st === 'object' && !st.busy) {
        updateUiState.status = st;
        renderUpdateButton(st);
        if ($('dlg-updates')?.open) renderUpdatesDialog();
      }
    });
  }
  api.getUpdateStatus?.().then((st) => {
    if (st && typeof st === 'object' && !st.busy) {
      updateUiState.status = st;
      renderUpdateButton(st);
    }
  }).catch(() => {});
  api.getState().then(render);
})();
