/**
 * ShotLab — Electron Main Process + Local OBS Overlay HTTP/SSE Server + SimWatch Bridge Client.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { app, BrowserWindow, Menu, ipcMain, dialog, shell, clipboard, screen } = require('electron');

const engine = require('./engine');
const rigActionsLib = require('./engine/rigActions');
const rigViewLib = require('./engine/rigView');
const { densityAltitudeFt, AERO_CALIBRATION, DEFAULT_GROUND, resolveGround } = require('./engine/physics');

// Altitude may be negative: it is a pressure altitude, and on a high-pressure day the Launch Pro's barometer
// (which FSX Premier uses) reads below the rig's real elevation.
const ALT_MIN_FT = -2000;
const ALT_MAX_FT = 10000;
const TEMP_MIN_F = 20;
const TEMP_MAX_F = 115;
// A setting value as a finite number, or null for missing/blank/null (Number(null) and Number('') are 0).
function settingNum(v) {
  if (v === null || v === undefined || (typeof v === 'string' && v.trim() === '')) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}
const clampNum = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Altitude handed to the flight model: the configured altitude adjusted for air temperature (same air density).
function flightAltitudeFt() {
  const s = runtime.settings || {}; // only called after startup, once runtime exists
  return Math.round(densityAltitudeFt(settingNum(s.altitudeFt) ?? 0, settingNum(s.airTempF) ?? AERO_CALIBRATION.airTempF));
}
const { sanitizeShotTags, parseShotTags, isQuarantinedGameLabShot } = require('./engine/swingDb');
const { rowRetotaler } = require('./engine/rollHistory');
const { rowClassifier, tapRowMatcher } = require('./engine/shotTypeHistory');
const { DEMO_SHOTS, makeDemoShot } = require('./engine/demo_shots');
const { defaultPracticeLayout, sanitizePracticeLayout } = require('./engine/practiceLayout');
const { sanitizeStartState } = require('./engine/startScreen');
const { createReplayOverlay } = require('./replayOverlay');
const { createShotVideoService } = require('./shotVideoService');
const { APP_USER_MODEL_ID, WINDOW_TITLE, isDevMode, menuPolicy } = require('./windowPolicy');
const { DEFAULT_REPLAY_SETTINGS, sanitizeReplaySettings, shouldFocusOnSecondInstance } = require('./replay');
const { checkIngestHeaders, parseIngestBody, ingestBallSpeed, MAX_INGEST_BYTES } = require('./ingest');
const { createRigUpdater, createPackagedUpdater } = require('./engine/rigUpdater');

const SIMWATCH_HOST = '127.0.0.1';
// Optional host action token for the generic "Rig controls" panel (docs/RIG_ACTIONS.md). The host publishes it in a
// file whose path arrives in SIMWATCH_ACTION_TOKEN_FILE and rewrites it whenever it restarts; we cache it and
// re-read once on a 401. Read here only: never placed in a snapshot, sent to the renderer or logged.
// When the env var is absent (ShotLab opened from a desktop shortcut, not launched by SimWatch) and a SimWatch
// companion is detected, fall back to the default file SimWatch writes, if it exists.
const COMPANION_DETECTED = require('./companionRoot').companionIsSimWatch(process.env);
const companionStatus = require('./engine/companionStatus');
const rigTokenSource = rigActionsLib.createTokenSource(rigActionsLib.resolveTokenFile({
  env: process.env,
  companionDetected: COMPANION_DETECTED,
}));
const RIG_ACTIONS_MIN_INTERVAL_MS = 2000;
const ENV_SIMWATCH_PORT = process.env.SIMWATCH_PORT ? Number(process.env.SIMWATCH_PORT) : null;
const ENV_OBS_PORT = process.env.SHOTLAB_OBS_PORT ? Number(process.env.SHOTLAB_OBS_PORT) : null;
const SIMWATCH_PORT = Number.isFinite(ENV_SIMWATCH_PORT) && ENV_SIMWATCH_PORT > 0 ? ENV_SIMWATCH_PORT : 8765;
const OBS_PORT = Number.isFinite(ENV_OBS_PORT) && ENV_OBS_PORT > 0 ? ENV_OBS_PORT : 8766;

const { resolveCompanionRoot } = require('./companionRoot');
const REPO_ROOT = resolveCompanionRoot();
// A packaged build's own folder (app.asar) is read-only, so what a checkout keeps next to its code
// goes in the user's profile instead.
const PACKAGED = Boolean(app && app.isPackaged);
const MEDIA_ROOT = PACKAGED && !process.env.SHOTLAB_COMPANION_ROOT ? app.getPath('userData') : REPO_ROOT;
const SWINGS_DIR = path.join(MEDIA_ROOT, 'Swings');
const SESSIONS_DIR = path.join(SWINGS_DIR, 'Sessions');
const GOTO_DIR = path.join(SWINGS_DIR, 'My-Go-To');
const DATA_DIR = PACKAGED ? path.join(app.getPath('userData'), 'data') : path.join(__dirname, 'data');
const STATE_PATH = path.join(DATA_DIR, 'state.json');
const KIDS_STATE_PATH = path.join(DATA_DIR, 'kids_state.json');
const GAMELAB_ROUNDS_PATH = path.join(DATA_DIR, 'gamelab_rounds.json');
const DB_PATH = path.join(DATA_DIR, 'swings.sqlite');

const VALID_SHOT_ROUTING_MODES = new Set(['practice', 'kids', 'gamelab_solo', 'gamelab_arcade']);

const VALID_PRACTICE_MODES = new Set(['real', 'almost', 'sore']);
const VALID_TEMPO_PRESETS = new Set(['off', '24/8', '27/9', '21/7', '18/9']);
const VALID_TEMPO_SOUNDS = new Set(['tones', 'woodblock', 'click', 'beep', 'soft', 'swoosh']);
const MAX_TEMPO_GAP_SEC = 120;
const VALID_REF_LINES = new Set(['tour', 'scratch', 'low_hcp', 'mid_hcp']);

function sanitizeRefLines(v) {
  return Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === 'string' && VALID_REF_LINES.has(x)))] : ['tour'];
}

function sanitizeTempoGap(v) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.min(n, MAX_TEMPO_GAP_SEC) : 0;
}
const CONTEXT_ID_RE = /^[A-Za-z0-9_-]{1,80}$/;
const SESSION_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

const VIDEO_MIME_TYPES = {
  '.mp4': 'video/mp4',
  '.mkv': 'video/x-matroska',
  '.avi': 'video/x-msvideo',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
};

const IMAGE_MIME_TYPES = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

let mainWindow = null;
let obsServer = null;
let swingDb = null;
let shuttingDown = false;
let lastUpdateStatus = null;
let updateCheckTimer = null;
const sseClients = new Set();

// The updater pulls a git checkout; a packaged build has none.
const rigUpdater = PACKAGED
  ? createPackagedUpdater()
  : createRigUpdater({ shotlabDir: __dirname, companionRoot: REPO_ROOT });

function broadcastUpdateStatus(status) {
  if (status && typeof status === 'object') {
    lastUpdateStatus = status;
  }
  if (mainWindow && !mainWindow.isDestroyed()) {
    try {
      mainWindow.webContents.send('shotlab:update-status', status);
    } catch {
      // ignore if window closing
    }
  }
}

function cleanupResourcesOnExit() {
  shuttingDown = true;
  clearRigActionsTimer();
  clearRigViewTimer();
  if (bridgeDownTimer) { clearTimeout(bridgeDownTimer); bridgeDownTimer = null; }
  if (updateCheckTimer) {
    clearTimeout(updateCheckTimer);
    updateCheckTimer = null;
  }
  stopCsvWatcher();
  shotVideo.dispose();
  if (replayOverlay) {
    replayOverlay.destroy();
    replayOverlay = null;
  }
  if (bridgeRetryTimer) {
    clearTimeout(bridgeRetryTimer);
    bridgeRetryTimer = null;
  }
  if (bridgeReq) {
    try { bridgeReq.destroy(); } catch {}
    bridgeReq = null;
  }
  for (const res of [...sseClients]) {
    try { res.end(); } catch {}
    sseClients.delete(res);
  }
  if (obsServer) {
    try { obsServer.close(); } catch {}
    obsServer = null;
  }
  if (swingDb) {
    try { swingDb.close(); } catch {}
    swingDb = null;
  }
}

const VALID_MAT_TYPES = new Set(['fiberbuilt', 'divot', 'firm']);
const VALID_INTENDED_SHAPES = new Set(['stock', 'draw', 'fade', 'stinger', 'high']);

function defaultWedgeMatrix() {
  return [
    { club: 'PW', label: 'PW (45°)', cells: [{ arm: '7:30', pct: '50%', carry: 68, roll: 5 }, { arm: '9:00', pct: '75%', carry: 96, roll: 4 }, { arm: '10:30', pct: '90%', carry: 116, roll: 3 }, { arm: 'Full', pct: '100%', carry: 126, roll: 3 }] },
    { club: 'GW', label: 'GW (50°)', cells: [{ arm: '7:30', pct: '50%', carry: 58, roll: 4 }, { arm: '9:00', pct: '75%', carry: 84, roll: 3 }, { arm: '10:30', pct: '90%', carry: 102, roll: 2 }, { arm: 'Full', pct: '100%', carry: 112, roll: 1 }] },
    { club: 'SW', label: 'SW (54°)', cells: [{ arm: '7:30', pct: '50%', carry: 48, roll: 3 }, { arm: '9:00', pct: '75%', carry: 72, roll: 2 }, { arm: '10:30', pct: '90%', carry: 89, roll: 1 }, { arm: 'Full', pct: '100%', carry: 99, roll: -1 }] },
    { club: 'LW', label: 'LW (58°)', cells: [{ arm: '7:30', pct: '50%', carry: 38, roll: 2 }, { arm: '9:00', pct: '75%', carry: 60, roll: 1 }, { arm: '10:30', pct: '90%', carry: 75, roll: 0 }, { arm: 'Full', pct: '100%', carry: 84, roll: -2 }] },
  ];
}

function defaultStudioState() {
  return {
    matType: 'fiberbuilt',
    intendedShape: 'stock',
    showGoalLine: true,
    practiceLayout: typeof defaultPracticeLayout === 'function' ? defaultPracticeLayout() : undefined,
    activeCues: [
      { id: 'cue_shaft', text: 'Shaft pointed at left thigh at address (P1)', club: 'All' },
      { id: 'cue_wrist', text: 'Lead wrist flat through P6–P7 impact zone', club: 'Irons' },
    ],
    parkedIdeas: [],
    bodyCheckin: { hamstrings: 1, ankle: 'ok', energy: 4 },
    mindCheckin: {
      state: 'locked',
      noise: 2,
      cue: 'Smooth clubhead sweep to target',
      modeLock: 'flow',
      warmupDoneDate: null,
      checklist: { tension: false, waggle: false, quietEye: false },
    },
    flowConfig: {
      batchSize: 5,
      batchEnabled: false,
      feelVsReal: false,
      breathAudio: false,
      matGlanceFlow: false,
    },
    challengeDifficulty: 'standard',
    flowLogs: [],
    roundCheckin: null,
    wedgeMatrix: defaultWedgeMatrix(),
    challengeBests: {},
    presentation: defaultPresentationConfig(),
    startScreen: null, // filled by sanitizeStudioState, seeded from the saved presentation playlist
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
  };
}

const VALID_MIND_STATES = new Set(['wired', 'scattered', 'locked', 'flat']);
const VALID_MODE_LOCKS = new Set(['lab', 'flow', 'clutch']);
const VALID_CHALLENGE_DIFFICULTIES = new Set(['standard', 'auto_flow', 'stretch_4', 'tour']);
const VALID_STRUGGLE_KEYS = new Set(['driver_ob', 'approach_fat', 'wedges', 'putting_3putt', 'pressure_close']);
const VALID_GAMELAB_TRACKS = new Set(['links', 'unreal', 'gspro']);
const VALID_LINKS_COURSES = new Set([
  'shotlab_links',
  'shotlab_stadium',
  'shot_shapes_9',
  'windsor_front9', 'windsor_back9', 'windsor_18',
  'woodcreek_front9', 'woodcreek_back9', 'woodcreek_18',
  'morgan_creek_front9', 'morgan_creek_back9', 'morgan_creek_18',
  'timber_creek_front9', 'timber_creek_back9', 'timber_creek_18', 'sierra_pines_9',
  'darkhorse_front9', 'darkhorse_back9', 'darkhorse_18',
]);
const VALID_OPCD_STAGES = new Set(['lidar_dem', 'osm_splines', 'terrain_sculpt', 'unity_materials', 'gspro_package']);
const VALID_GAMELAB_RENDERERS = new Set(['3d', '2d']);
const VALID_GAMELAB_MODES = new Set(['solo', 'ctp', 'scramble', 'match', 'skins']);
const VALID_TEE_PRESETS = new Set(['black', 'copper', 'gold', 'blue', 'white', 'green', 'jade', 'red', 'back', 'middle', 'forward', 'kid']);
const VALID_CAMERA_MODES = new Set(['tee', 'chase', 'pin', 'broadcast']);
const VALID_PRESENTATION_SLIDES = new Set([
  'game_3d', 'range_3d', 'challenge_arena', 'swing_video',
  'hero_kpis', 'clubface_3d', 'delivery_3d', 'metric_tiles', 'coupled_matrix', 'fault_coach', 'dispersion',
]);
const VALID_PRESENTATION_LAYOUTS = new Set(['full', 'split']);
const VALID_PRESENTATION_TRIGGERS = new Set(['storyboard', 'timer']);
const VALID_PRESENTATION_TRANSITIONS = new Set(['fade', 'slide', 'instant']);

function defaultPresentationConfig() {
  return {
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
}

function sanitizePresentationConfig(patch = {}, prev = defaultPresentationConfig()) {
  const def = defaultPresentationConfig();
  const base = isPlainObj(prev) ? prev : def;
  const p = isPlainObj(patch) ? patch : {};
  const cleanList = (raw, fallback) => {
    if (!Array.isArray(raw)) return [...fallback];
    const out = [];
    const seen = new Set();
    for (const id of raw) {
      if (typeof id === 'string' && VALID_PRESENTATION_SLIDES.has(id) && !seen.has(id)) {
        seen.add(id);
        out.push(id);
      }
    }
    return out.length ? out : [...fallback];
  };
  const dwellRaw = toFiniteNumOrNull(p.dwellSec);
  const prevDwell = toFiniteNumOrNull(base.dwellSec) ?? def.dwellSec;
  const loopsRaw = toFiniteNumOrNull(p.videoLoops);
  const prevLoops = toFiniteNumOrNull(base.videoLoops) ?? def.videoLoops;
  return {
    enabledSlides: 'enabledSlides' in p ? cleanList(p.enabledSlides, def.enabledSlides) : cleanList(base.enabledSlides, def.enabledSlides),
    layoutMode: VALID_PRESENTATION_LAYOUTS.has(p.layoutMode) ? p.layoutMode : (VALID_PRESENTATION_LAYOUTS.has(base.layoutMode) ? base.layoutMode : def.layoutMode),
    anchorSlide: VALID_PRESENTATION_SLIDES.has(p.anchorSlide) ? p.anchorSlide : (VALID_PRESENTATION_SLIDES.has(base.anchorSlide) ? base.anchorSlide : def.anchorSlide),
    dwellSec: Math.max(4, Math.min(60, Math.round(dwellRaw ?? prevDwell))),
    triggerMode: VALID_PRESENTATION_TRIGGERS.has(p.triggerMode) ? p.triggerMode : (VALID_PRESENTATION_TRIGGERS.has(base.triggerMode) ? base.triggerMode : def.triggerMode),
    videoLoops: Math.max(1, Math.min(4, Math.round(loopsRaw ?? prevLoops))),
    skipEmptyVideo: typeof p.skipEmptyVideo === 'boolean' ? p.skipEmptyVideo : (typeof base.skipEmptyVideo === 'boolean' ? base.skipEmptyVideo : def.skipEmptyVideo),
    pauseOnInteract: typeof p.pauseOnInteract === 'boolean' ? p.pauseOnInteract : (typeof base.pauseOnInteract === 'boolean' ? base.pauseOnInteract : def.pauseOnInteract),
    transition: VALID_PRESENTATION_TRANSITIONS.has(p.transition) ? p.transition : (VALID_PRESENTATION_TRANSITIONS.has(base.transition) ? base.transition : def.transition),
  };
}
const BLOCKED_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function toFiniteNumOrNull(v) {
  if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

const isPlainObj = (v) => Boolean(v && typeof v === 'object' && !Array.isArray(v));
// Companion bridge `status.source`: { ok, label?, detail? } = is the launch monitor feed delivering shots.
function sanitizeBridgeSource(raw) {
  if (!isPlainObj(raw)) return null;
  const text = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
  return { ok: Boolean(raw.ok), label: text(raw.label, 32), detail: text(raw.detail, 80) };
}

function sanitizeStudioState(patch = {}, prev = defaultStudioState()) {
  const defaults = defaultStudioState();
  const base = { ...defaults, ...(isPlainObj(prev) ? prev : {}) };
  base.bodyCheckin = { ...defaults.bodyCheckin, ...(isPlainObj(base.bodyCheckin) ? base.bodyCheckin : {}) };
  base.mindCheckin = {
    ...defaults.mindCheckin,
    ...(isPlainObj(base.mindCheckin) ? base.mindCheckin : {}),
    checklist: {
      ...defaults.mindCheckin.checklist,
      ...(isPlainObj(base.mindCheckin?.checklist) ? base.mindCheckin.checklist : {}),
    },
  };
  base.flowConfig = { ...defaults.flowConfig, ...(isPlainObj(base.flowConfig) ? base.flowConfig : {}) };
  base.gameLab = { ...defaults.gameLab, ...(isPlainObj(base.gameLab) ? base.gameLab : {}) };
  if (typeof sanitizePracticeLayout === 'function') {
    base.practiceLayout = sanitizePracticeLayout(base.practiceLayout, defaults.practiceLayout);
  }
  if (!Array.isArray(base.flowLogs)) base.flowLogs = [];
  if (!Array.isArray(base.wedgeMatrix) || !base.wedgeMatrix.length) base.wedgeMatrix = defaults.wedgeMatrix;
  const p = isPlainObj(patch) ? patch : {};
  const next = { ...base };
  if (typeof p.matType === 'string' && VALID_MAT_TYPES.has(p.matType)) next.matType = p.matType;
  if (typeof p.intendedShape === 'string' && VALID_INTENDED_SHAPES.has(p.intendedShape)) next.intendedShape = p.intendedShape;
  if (typeof p.showGoalLine === 'boolean') next.showGoalLine = p.showGoalLine;
  if (Array.isArray(p.activeCues)) {
    next.activeCues = p.activeCues
      .filter((c) => c && typeof c.text === 'string' && c.text.trim())
      .slice(0, 2)
      .map((c, i) => ({
        id: String(c.id || `cue_${i + 1}`).slice(0, 48),
        text: c.text.trim().slice(0, 140),
        club: String(c.club || 'All').slice(0, 24),
      }));
  }
  if (Array.isArray(p.parkedIdeas)) {
    const stamp = Date.now();
    next.parkedIdeas = p.parkedIdeas
      .filter((x) => x && typeof x.text === 'string' && x.text.trim())
      .slice(0, 30)
      .map((x, i) => ({
        id: String(x.id || `park_${stamp}_${i}`).slice(0, 48),
        text: x.text.trim().slice(0, 180),
        ts: String(x.ts || new Date().toISOString().slice(0, 10)).slice(0, 32),
      }));
  }
  if (p.bodyCheckin && typeof p.bodyCheckin === 'object' && !Array.isArray(p.bodyCheckin)) {
    const numHam = toFiniteNumOrNull(p.bodyCheckin.hamstrings);
    const prevHam = toFiniteNumOrNull(base.bodyCheckin.hamstrings);
    const numEnergy = toFiniteNumOrNull(p.bodyCheckin.energy);
    const prevEnergy = toFiniteNumOrNull(base.bodyCheckin.energy);
    next.bodyCheckin = {
      hamstrings: Math.max(0, Math.min(3, Math.round(numHam ?? prevHam ?? 1))),
      ankle: ['ok', 'sore', 'flare'].includes(p.bodyCheckin.ankle) ? p.bodyCheckin.ankle : base.bodyCheckin.ankle,
      energy: Math.max(1, Math.min(5, Math.round(numEnergy ?? prevEnergy ?? 4))),
    };
  }
  if (p.mindCheckin && typeof p.mindCheckin === 'object' && !Array.isArray(p.mindCheckin)) {
    const mc = p.mindCheckin;
    const prevMc = base.mindCheckin;
    const clPatch = mc.checklist && typeof mc.checklist === 'object' && !Array.isArray(mc.checklist) ? mc.checklist : {};
    const numNoise = toFiniteNumOrNull(mc.noise);
    const prevNoise = toFiniteNumOrNull(prevMc.noise);
    next.mindCheckin = {
      state: VALID_MIND_STATES.has(mc.state) ? mc.state : (VALID_MIND_STATES.has(prevMc.state) ? prevMc.state : 'locked'),
      noise: Math.max(1, Math.min(5, Math.round(numNoise ?? prevNoise ?? 2))),
      cue: typeof mc.cue === 'string' ? mc.cue.trim().slice(0, 120) : prevMc.cue,
      modeLock: VALID_MODE_LOCKS.has(mc.modeLock) ? mc.modeLock : (VALID_MODE_LOCKS.has(prevMc.modeLock) ? prevMc.modeLock : 'flow'),
      warmupDoneDate: mc.warmupDoneDate === null
        ? null
        : (typeof mc.warmupDoneDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(mc.warmupDoneDate) ? mc.warmupDoneDate : prevMc.warmupDoneDate),
      checklist: {
        tension: typeof clPatch.tension === 'boolean' ? clPatch.tension : Boolean(prevMc.checklist?.tension),
        waggle: typeof clPatch.waggle === 'boolean' ? clPatch.waggle : Boolean(prevMc.checklist?.waggle),
        quietEye: typeof clPatch.quietEye === 'boolean' ? clPatch.quietEye : Boolean(prevMc.checklist?.quietEye),
      },
    };
  }
  if (p.flowConfig && typeof p.flowConfig === 'object' && !Array.isArray(p.flowConfig)) {
    const fc = p.flowConfig;
    const prevFc = base.flowConfig;
    const bSize = toFiniteNumOrNull(fc.batchSize);
    next.flowConfig = {
      batchSize: Math.max(3, Math.min(10, Math.round(bSize ?? prevFc.batchSize ?? 5))),
      batchEnabled: typeof fc.batchEnabled === 'boolean' ? fc.batchEnabled : Boolean(prevFc.batchEnabled),
      feelVsReal: typeof fc.feelVsReal === 'boolean' ? fc.feelVsReal : Boolean(prevFc.feelVsReal),
      breathAudio: typeof fc.breathAudio === 'boolean' ? fc.breathAudio : Boolean(prevFc.breathAudio),
      matGlanceFlow: typeof fc.matGlanceFlow === 'boolean' ? fc.matGlanceFlow : Boolean(prevFc.matGlanceFlow),
    };
  }
  if (typeof p.challengeDifficulty === 'string' && VALID_CHALLENGE_DIFFICULTIES.has(p.challengeDifficulty)) {
    next.challengeDifficulty = p.challengeDifficulty;
  } else if (!VALID_CHALLENGE_DIFFICULTIES.has(next.challengeDifficulty)) {
    next.challengeDifficulty = 'standard';
  }
  if (Array.isArray(p.flowLogs)) {
    next.flowLogs = p.flowLogs
      .filter((x) => x && typeof x === 'object' && !Array.isArray(x))
      .slice(0, 90)
      .map((x, idx) => {
        const sc = toFiniteNumOrNull(x.avgScore);
        const sg = toFiniteNumOrNull(x.avgSg);
        const nShots = toFiniteNumOrNull(x.shotsCount);
        const fr = toFiniteNumOrNull(x.flowRating);
        const pr = toFiniteNumOrNull(x.processRating);
        const dt = typeof x.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.date) ? x.date : new Date().toISOString().slice(0, 10);
        return {
          id: String(x.id || `fl_${dt}_${idx}`).slice(0, 48),
          date: dt,
          ts: String(x.ts || new Date().toISOString()).slice(0, 32),
          warmupDone: Boolean(x.warmupDone),
          mindState: VALID_MIND_STATES.has(x.mindState) ? x.mindState : 'locked',
          flowRating: Math.max(1, Math.min(5, Math.round(fr ?? 3))),
          processRating: Math.max(1, Math.min(5, Math.round(pr ?? 3))),
          avgScore: sc !== null ? Math.max(0, Math.min(100, Math.round(sc))) : null,
          avgSg: sg !== null ? Math.max(-5, Math.min(5, Math.round(sg * 100) / 100)) : null,
          shotsCount: Math.max(0, Math.min(999, Math.round(nShots ?? 0))),
        };
      });
  }
  if ('roundCheckin' in p) {
    if (p.roundCheckin && typeof p.roundCheckin === 'object' && !Array.isArray(p.roundCheckin)) {
      const scNum = toFiniteNumOrNull(p.roundCheckin.score);
      const cleanStruggles = [];
      const seenStruggles = new Set();
      if (Array.isArray(p.roundCheckin.struggles)) {
        for (const rawKey of p.roundCheckin.struggles) {
          const k = String(rawKey || '').trim();
          if (!VALID_STRUGGLE_KEYS.has(k) || seenStruggles.has(k)) continue;
          seenStruggles.add(k);
          cleanStruggles.push(k);
          if (cleanStruggles.length >= 5) break;
        }
      }
      next.roundCheckin = {
        score: scNum !== null ? Math.max(55, Math.min(140, Math.round(scNum))) : null,
        struggles: cleanStruggles,
        ts: String(p.roundCheckin.ts || new Date().toISOString().slice(0, 10)).slice(0, 32),
      };
    } else {
      next.roundCheckin = null;
    }
  }
  if (Array.isArray(p.wedgeMatrix) && p.wedgeMatrix.length) {
    const validRows = p.wedgeMatrix.filter((row) => isPlainObj(row) && Array.isArray(row.cells) && row.cells.some((c) => isPlainObj(c)));
    if (validRows.length) {
      next.wedgeMatrix = validRows.slice(0, 5).map((row) => ({
        club: String(row.club || '').slice(0, 8),
        label: String(row.label || row.club || '').slice(0, 24),
        ...([52, 54, 56, 58, 60].includes(row.loft) ? { loft: row.loft } : {}), // wedge loft tag the yardages were taken with
        cells: row.cells
          .filter((c) => isPlainObj(c))
          .slice(0, 4)
          .map((c) => {
            const vlaNum = toFiniteNumOrNull(c.vla);
            const spinNum = toFiniteNumOrNull(c.spin);
            const sprNum = toFiniteNumOrNull(c.spread);
            const nNum = toFiniteNumOrNull(c.n);
            return {
              arm: String(c.arm || '').slice(0, 12),
              pct: String(c.pct || '').slice(0, 8),
              carry: Math.max(5, Math.min(200, Math.round(toFiniteNumOrNull(c.carry) ?? 60))),
              roll: Math.max(-15, Math.min(30, Math.round(toFiniteNumOrNull(c.roll) ?? 0))),
              vla: vlaNum !== null ? Math.max(5, Math.min(65, Math.round(vlaNum * 10) / 10)) : null,
              spin: spinNum !== null ? Math.max(500, Math.min(14000, Math.round(spinNum))) : null,
              spread: sprNum !== null ? Math.max(0, Math.min(30, Math.round(sprNum * 10) / 10)) : null,
              n: nNum !== null ? Math.max(0, Math.min(999, Math.round(nNum))) : 0,
              calibratedAt: (typeof c.calibratedAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(c.calibratedAt)) ? c.calibratedAt : null,
            };
          }),
      }));
    }
  }
  if (p.challengeBests && typeof p.challengeBests === 'object' && !Array.isArray(p.challengeBests)) {
    const merged = Object.create(null);
    if (base.challengeBests && typeof base.challengeBests === 'object' && !Array.isArray(base.challengeBests)) {
      for (const [k, v] of Object.entries(base.challengeBests)) {
        if (!BLOCKED_OBJECT_KEYS.has(k) && typeof v === 'number' && Number.isFinite(v)) merged[k] = v;
      }
    }
    for (const [k, v] of Object.entries(p.challengeBests).slice(0, 24)) {
      const cleanK = String(k).slice(0, 32);
      if (!BLOCKED_OBJECT_KEYS.has(cleanK) && typeof v === 'number' && Number.isFinite(v)) {
        merged[cleanK] = v;
      }
    }
    const capped = {};
    for (const k of Object.keys(merged).slice(0, 24)) {
      capped[k] = merged[k];
    }
    next.challengeBests = capped;
  }
  const glPatch = isPlainObj(p.gameLab) ? p.gameLab : {};
  const prevGl = isPlainObj(base.gameLab) ? base.gameLab : defaults.gameLab;
  const gimmeNum = toFiniteNumOrNull(glPatch.gimmeFt);
  const prevGimme = toFiniteNumOrNull(prevGl.gimmeFt);
  const sanitizeOpcdCompleted = (arr) => {
    const out = [];
    const seen = new Set();
    if (!Array.isArray(arr)) return out;
    for (const rawItem of arr) {
      const k = typeof rawItem === 'string' ? rawItem.trim() : '';
      if (!VALID_OPCD_STAGES.has(k) || seen.has(k)) continue;
      seen.add(k);
      out.push(k);
      if (out.length >= 5) break;
    }
    return out;
  };
  const ctpNum = 'ctpBestFt' in glPatch ? toFiniteNumOrNull(glPatch.ctpBestFt) : toFiniteNumOrNull(prevGl.ctpBestFt);
  const hasLinksCourseId = ('linksCourseId' in glPatch) || ('linksCourseId' in prevGl);
  const linksCourseId = VALID_LINKS_COURSES.has(glPatch.linksCourseId)
    ? glPatch.linksCourseId
    : (VALID_LINKS_COURSES.has(prevGl.linksCourseId) ? prevGl.linksCourseId : 'shotlab_links');
  next.gameLab = {
    activeTrack: VALID_GAMELAB_TRACKS.has(glPatch.activeTrack)
      ? glPatch.activeTrack
      : (VALID_GAMELAB_TRACKS.has(prevGl.activeTrack) ? prevGl.activeTrack : 'links'),
    ...(hasLinksCourseId ? { linksCourseId } : {}),
    selectedCourseId: 'selectedCourseId' in glPatch
      ? ((typeof glPatch.selectedCourseId === 'string' && glPatch.selectedCourseId.trim()) ? glPatch.selectedCourseId.trim().slice(0, 64) : null)
      : ((typeof prevGl.selectedCourseId === 'string' && prevGl.selectedCourseId.trim()) ? prevGl.selectedCourseId.trim().slice(0, 64) : null),
    opcdStage: VALID_OPCD_STAGES.has(glPatch.opcdStage)
      ? glPatch.opcdStage
      : (VALID_OPCD_STAGES.has(prevGl.opcdStage) ? prevGl.opcdStage : 'lidar_dem'),
    gimmeFt: Math.max(0, Math.min(20, Math.round(gimmeNum ?? prevGimme ?? 8))),
    rendererMode: VALID_GAMELAB_RENDERERS.has(glPatch.rendererMode)
      ? glPatch.rendererMode
      : (VALID_GAMELAB_RENDERERS.has(prevGl.rendererMode) ? prevGl.rendererMode : '3d'),
    gameMode: VALID_GAMELAB_MODES.has(glPatch.gameMode)
      ? glPatch.gameMode
      : (VALID_GAMELAB_MODES.has(prevGl.gameMode) ? prevGl.gameMode : 'solo'),
    teePreset: VALID_TEE_PRESETS.has(glPatch.teePreset)
      ? glPatch.teePreset
      : (VALID_TEE_PRESETS.has(prevGl.teePreset) ? prevGl.teePreset : 'back'),
    cameraMode: VALID_CAMERA_MODES.has(glPatch.cameraMode)
      ? glPatch.cameraMode
      : (VALID_CAMERA_MODES.has(prevGl.cameraMode) ? prevGl.cameraMode : 'tee'),
    opcdCompleted: 'opcdCompleted' in glPatch
      ? sanitizeOpcdCompleted(glPatch.opcdCompleted)
      : sanitizeOpcdCompleted(prevGl.opcdCompleted),
    ctpBestFt: ctpNum !== null ? Math.max(0, Math.min(300, Math.round(ctpNum * 10) / 10)) : null,
  };
  if (typeof sanitizePracticeLayout === 'function') {
    next.practiceLayout = Object.hasOwn(p, 'practiceLayout')
      ? sanitizePracticeLayout(p.practiceLayout, base.practiceLayout)
      : sanitizePracticeLayout(base.practiceLayout, defaults.practiceLayout);
  }
  next.presentation = Object.hasOwn(p, 'presentation')
    ? sanitizePresentationConfig(p.presentation, base.presentation)
    : sanitizePresentationConfig(base.presentation, defaults.presentation);
  if (typeof sanitizeStartState === 'function') {
    next.startScreen = sanitizeStartState(Object.hasOwn(p, 'startScreen') ? p.startScreen : base.startScreen, { presentation: next.presentation });
  }
  return next;
}

const runtime = {
  bridgeConnected: false,
  bridgeDownSince: Date.now(), // ms epoch the bridge last went (or started) offline; null while connected
  bridgeConnectedAt: null,
  bridgeEverConnected: false,
  bridgeDropNoticeSeq: 0, // bumped when the renderer should toast that SimWatch stopped
  lastDropToastAt: null,
  lastSimWatchStartAt: null,
  bridgeSource: null, // companion bridge's shot-source status (see sanitizeBridgeSource)
  bridgePipeline: null,
  rigHealth: null, // SimWatch watchdog verdict: { state, all_ok, failing[], ts }
  rigActions: null, // host-advertised rig actions (sanitized); null = none/hidden
  rigDoc: null, // sanitized GET /api/rig payload (components/help/rigOp); null = absent (older host) or bridge down
  hotkeys: [], // SimWatch global hotkeys: [{ action, keys, label, state }] (from /api/status)
  replayStatus: null, // SimWatch post-shot replay: { mode: 'auto'|'off', enabled } (from /api/status + `replay` events)
  gsproClub: null,
  obsServerError: null,
  drillsHub: null,
  challengeState: null,
  kidsMode: false, // Ephemeral: ALWAYS boots false so Dad's mode is default
  shotRoutingMode: 'practice', // Ephemeral: 'practice' | 'kids' | 'gamelab_solo' | 'gamelab_arcade'
  preKidsRoutingMode: 'practice', // Restored when exiting Kids Zone
  startRoute: null, // Ephemeral: where the Start screen's highlighted tile would send the next ball
  beforeStartClaim: null, // Ephemeral: what that ball changed, until the Start screen has followed it
  gameLabQuarantineIds: [], // Persisted timestamps of gamelab_arcade shots
  kidsState: null, // Persisted separately in shotlab/data/kids_state.json
  settings: {
    tierId: 'low_hcp',
    handedness: 'RH',
    altitudeFt: 0,
    airTempF: AERO_CALIBRATION.airTempF, // the air the flight model was fitted in; match FSX Premier's temperature setting
    rollGround: DEFAULT_GROUND, // which software's roll modelled totals follow (physics.js GROUND_PRESETS)
    activeLofts: {}, // sticky wedge loft tags, e.g. { SW: 54 }; empty = stock loft
    shortGameMode: false, // sticky "Short game" switch
    simwatchPort: SIMWATCH_PORT,
    obsPort: OBS_PORT,
    obsAutoHideSec: 0, // 0 = stay visible
    practiceMode: 'real',
    activeFeelId: null,
    activeDrillId: null,
    audioCaddie: false,
    impactSound: true, // club-on-ball strike and course sound effects
    gradeChime: true, // red / yellow / green chime
    tempoPreset: 'off',
    tempoSound: 'tones',
    tempoGapSec: 0, // rest between swings; 0 = non-stop loop
    refLines: ['tour'], // benchmark trajectories shown on the flight chart
    studio: defaultStudioState(),
    replay: { ...DEFAULT_REPLAY_SETTINGS }, // swing replay overlay (see replay.js)
  },
  calibration: engine.createEmptyCalibration(98),
  shortTargetYds: null, // distance target of the running short-game combine, if any
  shots: [],          // newest first, max 200 analyzed shots
  selectedShotId: null,
  activeSessionId: null,
  undoStack: [],      // last 15 removed shots for 1-click Restore
  demoCounter: 0,
  watchedCsvPath: null,
  csvWatcher: null,
  csvDebounceTimer: null,
  lastCsvLineCount: 0,
  lastCsvSingleFingerprint: null,
};

function sanitizeContextId(val) {
  if (val === null || val === undefined || val === '') return null;
  const s = String(val).trim();
  return CONTEXT_ID_RE.test(s) ? s : null;
}

function sanitizeLocalFeelId(val) {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  return s ? s.slice(0, 120) : null;
}

// Kids Zone defaults + sanitizers live in engine/kids_state.js (pure, unit-tested without Electron).
const {
  defaultKidsState, sanitizeKidsState, migrateKidsState, openKidsWindow, closeKidsWindow, isInKidsWindow, csvPrint,
  MAX_QUARANTINE, MAX_CSV_PRINTS, KIDS_EXIT_GRACE_MS,
} = require('./engine/kids_state');

function loadKidsState() {
  try {
    if (!fs.existsSync(KIDS_STATE_PATH)) {
      runtime.kidsState = defaultKidsState();
      return;
    }
    const raw = JSON.parse(fs.readFileSync(KIDS_STATE_PATH, 'utf8'));
    runtime.kidsState = sanitizeKidsState(migrateKidsState(raw), defaultKidsState());
    // Quit or crashed with Kids Zone on: its window ends at the last thing it saved.
    const lastSave = fs.statSync(KIDS_STATE_PATH).mtimeMs;
    runtime.kidsState.windows = closeKidsWindow(runtime.kidsState.windows, lastSave + KIDS_EXIT_GRACE_MS);
  } catch (err) {
    console.warn('[ShotLab] Could not load kids_state.json:', err.message);
    runtime.kidsState = defaultKidsState();
  }
}

function saveKidsState() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = `${KIDS_STATE_PATH}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(runtime.kidsState || defaultKidsState(), null, 2), 'utf8');
    fs.renameSync(tmp, KIDS_STATE_PATH);
  } catch (err) {
    console.warn('[ShotLab] Could not save kids_state.json:', err.message);
  }
}

function isQuarantinedKidsShot(raw) {
  const qSet = new Set(runtime.kidsState?.quarantineIds || []);
  // A CSV row's time is made up by the parser (`syntheticTs`), so it says nothing about when Kids Zone was on.
  return engine.isKidsZoneRawShot(raw, qSet)
    || Boolean(raw && !raw.syntheticTs && isInKidsWindow(runtime.kidsState?.windows, raw.ts || raw.timestamp));
}

/** The one place Kids Zone is switched on or off, so the time it was on is always on record. */
function setKidsFlag(on, { exitAt } = {}) {
  runtime.kidsMode = on;
  if (on) shotVideo.controller.hide('kids'); // a swing replay still up would cover the Kids Zone
  if (!runtime.kidsState) runtime.kidsState = defaultKidsState();
  const prev = runtime.kidsState.windows;
  const next = on ? openKidsWindow(prev, Date.now()) : closeKidsWindow(prev, exitAt ?? Date.now() + KIDS_EXIT_GRACE_MS);
  if (next !== prev) {
    runtime.kidsState.windows = next;
    saveKidsState();
  }
}

/** Kids state as the renderer sees it: without the bookkeeping, which can run to thousands of entries. */
function publicKidsState() {
  const { quarantineIds, windows, csvPrints, ...rest } = runtime.kidsState || defaultKidsState();
  return rest;
}

/** A Kids Zone row from a watched CSV: remember it, so re-reading the file never imports it as practice. */
function handleKidsCsvRow(row) {
  if (!runtime.kidsState) runtime.kidsState = defaultKidsState();
  runtime.kidsState.csvPrints = [...(runtime.kidsState.csvPrints || []), csvPrint(row)].slice(-MAX_CSV_PRINTS);
  saveKidsState();
  return handleKidsShot(row);
}

function recordKidsQuarantineTs(ts) {
  if (typeof ts !== 'string' || !ts) return;
  if (!runtime.kidsState) runtime.kidsState = defaultKidsState();
  const prev = Array.isArray(runtime.kidsState.quarantineIds) ? runtime.kidsState.quarantineIds : [];
  if (!prev.includes(ts)) {
    runtime.kidsState.quarantineIds = [...prev, ts].slice(-MAX_QUARANTINE);
    saveKidsState();
  }
}

// ts of kids shots already handled this run: a source may re-send a shot (same ts) when club data arrives after
// the ball data, and that must not award stars / advance the turn a second time.
const kidsHandledTs = new Set();

function handleKidsShot(rawDoc) {
  const kidsTs = rawDoc && typeof rawDoc === 'object' && typeof rawDoc.ts === 'string' && rawDoc.source !== 'manual'
    ? rawDoc.ts : '';
  if (kidsTs) {
    if (kidsHandledTs.has(kidsTs)) return null;
  }
  if (rawDoc && typeof rawDoc === 'object' && rawDoc.source !== 'manual' && typeof rawDoc.ts === 'string' && rawDoc.ts) {
    recordKidsQuarantineTs(rawDoc.ts);
  }
  const kidShot = engine.analyzeKidsShot(rawDoc);
  // Only a shot that could be scored counts as handled: a fuller re-send of a partial one still gets through.
  if (kidShot && kidsTs) {
    kidsHandledTs.add(kidsTs);
    if (kidsHandledTs.size > 500) kidsHandledTs.delete(kidsHandledTs.values().next().value);
  }
  if (kidShot && mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('shotlab:kids-shot', kidShot);
  }
  return kidShot;
}

function sanitizeGameLabRoundEntry(rawRound) {
  if (!isPlainObj(rawRound)) return null;
  const mode = VALID_GAMELAB_MODES.has(rawRound.mode) ? rawRound.mode : 'solo';
  const teePreset = VALID_TEE_PRESETS.has(rawRound.teePreset) ? rawRound.teePreset : 'back';
  const holeCount = Math.max(1, Math.min(18, Math.round(toFiniteNumOrNull(rawRound.holeCount) ?? 9)));
  const totalStrokes = toFiniteNumOrNull(rawRound.totalStrokes);
  const totalPar = toFiniteNumOrNull(rawRound.totalPar);
  const bestFt = toFiniteNumOrNull(rawRound.bestFt);
  const avgFt = toFiniteNumOrNull(rawRound.avgFt);
  const players = Array.isArray(rawRound.players)
    ? rawRound.players.slice(0, 4).map((p) => String(p || '').trim().slice(0, 24)).filter(Boolean)
    : [];
  const holeScores = Array.isArray(rawRound.holeScores)
    ? rawRound.holeScores.slice(0, 18).map((s) => (typeof s === 'number' && Number.isFinite(s) ? Math.max(1, Math.min(20, Math.round(s))) : null))
    : [];
  const rawCourseId = typeof rawRound.courseId === 'string' ? rawRound.courseId.trim().slice(0, 48) : '';
  const rawCourseName = typeof rawRound.courseName === 'string' ? rawRound.courseName.trim().slice(0, 64) : '';
  return {
    id: String(rawRound.id || `glr_${Date.now()}`).slice(0, 48),
    ts: String(rawRound.ts || new Date().toISOString()).slice(0, 32),
    ...(rawCourseId ? { courseId: rawCourseId } : {}),
    ...(rawCourseName ? { courseName: rawCourseName } : {}),
    mode,
    teePreset,
    holeCount,
    totalStrokes: totalStrokes !== null ? Math.max(1, Math.min(200, Math.round(totalStrokes))) : null,
    totalPar: totalPar !== null ? Math.max(3, Math.min(120, Math.round(totalPar))) : null,
    bestFt: bestFt !== null ? Math.max(0, Math.min(300, Math.round(bestFt * 10) / 10)) : null,
    avgFt: avgFt !== null ? Math.max(0, Math.min(300, Math.round(avgFt * 10) / 10)) : null,
    players,
    holeScores,
  };
}

function readGameLabDataRaw() {
  try {
    if (!fs.existsSync(GAMELAB_ROUNDS_PATH)) return { rounds: [], quarantineIds: [] };
    const data = JSON.parse(fs.readFileSync(GAMELAB_ROUNDS_PATH, 'utf8'));
    const rounds = Array.isArray(data?.rounds)
      ? data.rounds.slice(0, 100).map(sanitizeGameLabRoundEntry).filter(Boolean)
      : [];
    const quarantineIds = Array.isArray(data?.quarantineIds)
      ? [...new Set(data.quarantineIds.filter((x) => typeof x === 'string' && x.length > 0))].slice(-500)
      : [];
    return { rounds, quarantineIds };
  } catch {
    return { rounds: [], quarantineIds: [] };
  }
}

function writeGameLabData({ rounds, quarantineIds }) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${GAMELAB_ROUNDS_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify({
    rounds: Array.isArray(rounds) ? rounds.slice(0, 100) : [],
    quarantineIds: Array.isArray(quarantineIds) ? quarantineIds.slice(-500) : [],
  }, null, 2), 'utf8');
  fs.renameSync(tmp, GAMELAB_ROUNDS_PATH);
}

function loadGameLabData() {
  const data = readGameLabDataRaw();
  runtime.gameLabQuarantineIds = data.quarantineIds;
  if (swingDb && typeof swingDb.setGameLabQuarantineIds === 'function') {
    swingDb.setGameLabQuarantineIds(runtime.gameLabQuarantineIds);
  }
  return data;
}

function loadGameLabRounds() {
  return readGameLabDataRaw().rounds;
}

function getGameLabQuarantineSet() {
  return new Set(Array.isArray(runtime.gameLabQuarantineIds) ? runtime.gameLabQuarantineIds : []);
}

function recordGameLabQuarantineTs(ts) {
  if (typeof ts !== 'string' || !ts) return;
  const prev = Array.isArray(runtime.gameLabQuarantineIds) ? runtime.gameLabQuarantineIds : [];
  if (prev.includes(ts)) return;
  const nextQ = [...prev, ts].slice(-500);
  runtime.gameLabQuarantineIds = nextQ;
  if (swingDb && typeof swingDb.setGameLabQuarantineIds === 'function') {
    swingDb.setGameLabQuarantineIds(nextQ);
  }
  try {
    const existing = readGameLabDataRaw();
    const mergedQ = [...new Set([...existing.quarantineIds, ...nextQ])].slice(-500);
    runtime.gameLabQuarantineIds = mergedQ;
    writeGameLabData({ rounds: existing.rounds, quarantineIds: mergedQ });
  } catch (err) {
    console.warn('[ShotLab] Could not save gamelab_rounds.json quarantineIds:', err.message);
  }
}

function saveGameLabRound(rawRound) {
  const entry = sanitizeGameLabRoundEntry(rawRound);
  if (!entry) {
    return { ok: false, error: 'invalid_round', rounds: loadGameLabRounds() };
  }
  const existing = readGameLabDataRaw();
  const next = [entry, ...existing.rounds.filter((r) => r && r.id !== entry.id)].slice(0, 100);
  const qIds = Array.isArray(runtime.gameLabQuarantineIds) && runtime.gameLabQuarantineIds.length
    ? [...new Set([...existing.quarantineIds, ...runtime.gameLabQuarantineIds])].slice(-500)
    : existing.quarantineIds;
  try {
    writeGameLabData({ rounds: next, quarantineIds: qIds });
    return { ok: true, entry, rounds: next };
  } catch (err) {
    return { ok: false, error: err.message, rounds: existing.rounds };
  }
}

const gameLabHandledTs = new Set();

function handleGameLabArcadeShot(rawDoc) {
  if (!rawDoc || typeof rawDoc !== 'object') return null;
  const isManualOrDemo = Boolean(rawDoc.simulated || rawDoc.demo || rawDoc.source === 'demo' || rawDoc.source === 'manual');
  const rawTs = (typeof rawDoc.ts === 'string' && rawDoc.ts)
    ? rawDoc.ts
    : (typeof rawDoc.timestamp === 'string' && rawDoc.timestamp ? rawDoc.timestamp : '');
  if (!isManualOrDemo && rawTs) {
    if (gameLabHandledTs.has(rawTs)) return null;
    gameLabHandledTs.add(rawTs);
    if (gameLabHandledTs.size > 500) gameLabHandledTs.delete(gameLabHandledTs.values().next().value);
    recordGameLabQuarantineTs(rawTs);
  }
  const enrichedRaw = {
    ...rawDoc,
    ts: rawDoc.ts || rawDoc.timestamp || new Date().toISOString(),
    club: rawDoc.club || runtime.gsproClub || null,
    session_id: 'gamelab_arcade',
  };
  let shot = null;
  try {
    shot = engine.analyzeShot(enrichedRaw, {
      calibration: runtime.calibration,
      tierId: runtime.settings.tierId,
      handedness: runtime.settings.handedness,
      altitudeFt: flightAltitudeFt(),
      rollGround: runtime.settings.rollGround,
      practiceMode: runtime.settings.practiceMode,
      drills: runtime.drillsHub?.drills || [],
      matType: runtime.settings.studio?.matType || 'fiberbuilt',
      ...shortGameOptions(),
      keepTap: true,
    });
  } catch {
    shot = null;
  }
  if (!shot || ((shot.flight?.totalYds ?? 0) <= 0 && (shot.metrics?.effectiveCarry ?? 0) <= 0)) {
    const kid = engine.analyzeKidsShot(enrichedRaw);
    if (!kid) {
      if (!shot) return null;
      shot.isGameLabArcade = true;
    } else {
      const isPutt = Boolean(kid.vla < 5 && kid.ballSpeed < 28);
      shot = {
        id: kid.id || shot?.id || `gl_${Date.now()}`,
        ts: kid.ts || enrichedRaw.ts,
        activeClub: enrichedRaw.club || shot?.activeClub || (isPutt ? 'PT' : 'SW'),
        isPutt,
        isGameLabArcade: true,
        isArcadeKidFallback: true,
        metrics: {
          ballSpeed: kid.ballSpeed,
          vla: kid.vla,
          hla: kid.hla,
          totalSpin: 1800,
          spinAxis: 0,
          effectiveCarry: kid.carryYds,
          totalYds: kid.totalYds,
          apexFt: kid.apexFt,
        },
        flight: {
          carryYds: kid.carryYds,
          totalYds: kid.totalYds,
          offlineYds: kid.offlineYds,
          apexFt: kid.apexFt,
        },
        ball: {
          speed: kid.ballSpeed,
          vla: kid.vla,
          hla: kid.hla,
          carry: kid.carryYds,
          total: kid.totalYds,
          spin: 1800,
          spin_axis: 0,
        },
      };
    }
  } else {
    shot.isGameLabArcade = true;
  }
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('shotlab:gamelab-shot', shot);
  }
  return shot;
}

function isValidLoopbackHost(hostHeader, expectedPort) {
  if (hostHeader === undefined || hostHeader === null || String(hostHeader).trim() === '') {
    return true;
  }
  const m = /^(127\.0\.0\.1|localhost)(?::(\d+))?$/i.exec(String(hostHeader).trim());
  if (!m) return false;
  if (m[2] !== undefined && Number(m[2]) !== Number(expectedPort)) {
    return false;
  }
  return true;
}

function checkRealpathContainment(baseDir, targetPath) {
  let realBase;
  try {
    realBase = fs.realpathSync(baseDir);
  } catch {
    return { ok: false, notFound: true, realPath: null };
  }
  let realTarget;
  try {
    realTarget = fs.realpathSync(targetPath);
  } catch (err) {
    if (err && (err.code === 'ENOENT' || err.code === 'ENOTDIR')) {
      return { ok: false, notFound: true, realPath: null };
    }
    return { ok: false, notFound: false, realPath: null };
  }
  const rel = path.relative(realBase, realTarget);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    return { ok: false, notFound: false, realPath: null };
  }
  return { ok: true, notFound: false, realPath: realTarget };
}

function resolveFeelLabel(feelId) {
  if (!feelId) return null;
  const feels = runtime.drillsHub?.feels || [];
  const hit = feels.find((f) => f.id === feelId);
  return hit ? hit.name : feelId;
}

function syncHistoricalSessions() {
  if (!swingDb) return { filesScanned: 0, shotsImported: 0 };
  try {
    const glQSet = getGameLabQuarantineSet();
    if (typeof swingDb.setGameLabQuarantineIds === 'function') {
      swingDb.setGameLabQuarantineIds(glQSet);
    }
    return swingDb.syncSimWatchSessions(SESSIONS_DIR, (raw) => {
      if (isQuarantinedKidsShot(raw) || isQuarantinedGameLabShot(raw, glQSet)) return null;
      return engine.analyzeShot(raw, {
        calibration: runtime.calibration,
        tierId: runtime.settings.tierId,
        handedness: runtime.settings.handedness,
        altitudeFt: flightAltitudeFt(),
        rollGround: runtime.settings.rollGround,
        practiceMode: raw.practice_mode || 'real',
        feelId: raw.feel_id || null,
        drillId: raw.drill_id || null,
        drills: runtime.drillsHub?.drills || [],
        matType: runtime.settings.studio?.matType || 'fiberbuilt',
        ...shortGameOptions({}),
      });
    }, { quarantineIds: glQSet });
  } catch (err) {
    console.warn('[ShotLab] Historical session sync failed:', err.message);
    return { filesScanned: 0, shotsImported: 0, error: err.message };
  }
}

/**
 * analyzeShot options for chips and pitches. `stored` is a shot already analysed (its choices are kept and the
 * sticky controls ignored); leave it out for a new shot.
 */
function shortGameOptions(stored = null) {
  const shortHistory = swingDb ? (query) => swingDb.getShortBaselineRows(query) : null;
  if (!stored) {
    return {
      shortHistory,
      shortGame: runtime.settings.shortGameMode,
      loftTags: runtime.settings.activeLofts,
      targetYds: runtime.shortTargetYds,
    };
  }
  return {
    shortHistory,
    shotType: stored.shotTypeSource === 'user' ? stored.shotType : null,
    shortGame: stored.shotTypeSource === 'switch', // it was hit with the "Short game" switch on
    loft: stored.loft ?? null,
    targetYds: stored.targetYds ?? null,
    // already in history (or accepted as a swing): the tap rule does not take it back
    keepTap: Boolean(stored.saved || (stored.shotType && stored.shotType !== 'putt')),
  };
}

const storedChoices = (row) => ({ saved: true, shotType: row.shot_type, shotTypeSource: row.shot_type_source, loft: row.loft_deg, targetYds: row.target_yds });

function sanitizeLoftTags(raw) {
  const out = {};
  for (const club of Object.keys(engine.LOFT_TAGS)) {
    const loft = engine.validLoftTag(raw?.[club], club);
    if (loft !== null) out[club] = loft;
  }
  return out;
}

// Shown once by the renderer as a toast.
function warnHistoryNotUpdated() {
  runtime.historyWarning = 'Shot history was not updated (backup or save failed). It is unchanged; ShotLab retries at next start.';
  notifyAll('state');
}

// Classify stored history as full / chip / pitch ... once per rule version, after totals are up to date.
async function refreshShotTypes() {
  if (!swingDb) return null;
  const res = await swingDb.retypeShots({
    ...rowClassifier({
      calibration: runtime.calibration,
      altitudeFt: flightAltitudeFt(),
      tierId: runtime.settings.tierId,
      handedness: runtime.settings.handedness,
      rollGround: runtime.settings.rollGround,
    }),
    shouldAbort: () => shuttingDown,
  });
  if (res.status === 'failed') {
    console.warn('[ShotLab] Shot-type classification of history failed; history unchanged:', res.error);
    warnHistoryNotUpdated();
  } else if (res.status === 'done') {
    console.log(`[ShotLab] History shot types: ${res.updated} classified${res.backup ? `; backup at ${res.backup}` : ''}`);
    if (res.updated) notifyAll('state');
  }
  return res;
}

// Hide taps saved by earlier versions, once. Shots -> Restore Deleted brings them back.
function hideStoredTaps() {
  if (!swingDb || shuttingDown) return;
  const quarantineIds = new Set([...(runtime.kidsState?.quarantineIds || []), ...getGameLabQuarantineSet()]);
  const res = swingDb.hideTapShots(tapRowMatcher({ calibration: runtime.calibration, quarantineIds }));
  if (res.status === 'failed') {
    console.warn('[ShotLab] Could not hide taps in history; history unchanged:', res.error);
    warnHistoryNotUpdated();
  } else if (res.hidden) {
    console.log(`[ShotLab] Hid ${res.hidden} taps in history${res.backup ? `; backup at ${res.backup}` : ''}`);
    const hidden = new Set(res.ids);
    runtime.shots = runtime.shots.filter((s) => !hidden.has(s.id));
    runtime.historyWarning = `Hid ${res.hidden} tap${res.hidden === 1 ? '' : 's'} (under 3 yd) from history. To bring them back: Shots, then Restore Deleted (this also restores shots you deleted by hand).`;
    notifyAll('state');
  }
}

// Bring stored history onto the current roll law and ground (no-op when it already is).
let rollHistoryRun = 0;
async function refreshRollHistory() {
  if (!swingDb) return null;
  const run = ++rollHistoryRun; // a later ground change supersedes this run
  const res = await swingDb.retotalShots({
    ...rowRetotaler({
      rollGround: runtime.settings.rollGround,
      altitudeFt: flightAltitudeFt(),
      tierId: runtime.settings.tierId,
      customLofts: runtime.calibration?.customLofts,
    }),
    shouldAbort: () => run !== rollHistoryRun || shuttingDown,
  });
  if (res.status === 'failed') {
    console.warn('[ShotLab] Roll re-analysis of history failed; stored totals unchanged:', res.error);
    warnHistoryNotUpdated();
  } else if (res.status === 'done') {
    console.log(`[ShotLab] History totals: ${res.updated} updated, ${res.reported} monitor-reported kept, `
      + `${res.unusable} without usable raw data left as they were${res.backup ? `; backup at ${res.backup}` : ''}`);
    if (res.updated) notifyAll('state');
  }
  return res;
}

function resolveClipFileOnDisk(sessionDate, clipName) {
  if (!sessionDate || !SESSION_DATE_RE.test(sessionDate)) return null;
  if (!clipName || typeof clipName !== 'string') return null;
  const base = path.basename(clipName.trim());
  if (!base) return null;
  const ext = path.extname(base).toLowerCase();
  if (!VIDEO_MIME_TYPES[ext]) return null;
  const resolvedBase = path.resolve(SESSIONS_DIR);
  const subs = ['DTL', 'FO', ''];
  for (const sub of subs) {
    const fullPath = sub
      ? path.resolve(resolvedBase, sessionDate, sub, base)
      : path.resolve(resolvedBase, sessionDate, base);
    const rel = path.relative(resolvedBase, fullPath);
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) continue;
    try {
      const check = checkRealpathContainment(resolvedBase, fullPath);
      if (check.ok && fs.statSync(check.realPath).isFile()) {
        return { fullPath: check.realPath, sub, base, ext };
      }
    } catch {
      // ignore fs access errors
    }
  }
  return null;
}

function resolveClipMediaUrl(sessionDate, clipName) {
  const hit = resolveClipFileOnDisk(sessionDate, clipName);
  if (!hit) return null;
  const encoded = encodeURIComponent(hit.base);
  const urlPath = hit.sub
    ? `/media/${sessionDate}/${hit.sub}/${encoded}`
    : `/media/${sessionDate}/${encoded}`;
  return `http://127.0.0.1:${runtime.settings.obsPort}${urlPath}`;
}

// --------------------------------------------------------------------------- Swing video: proxies, replay overlay

let replayOverlay = null; // created after app ready (see createWindow)
const shotVideo = createShotVideoService({
  sessionsDir: SESSIONS_DIR,
  refRoots: { sessions: SESSIONS_DIR, goto: GOTO_DIR, pros: path.join(SWINGS_DIR, 'Pros') },
  getObsPort: () => runtime.settings.obsPort,
  getRuntime: () => runtime,
  findShotById: (id) => findShotById(id),
  resolveClipFileOnDisk,
  resolveClipMediaUrl,
  isQuarantined: (doc) =>
    isQuarantinedKidsShot(doc) ||
    runtime.shotRoutingMode === 'gamelab_arcade' ||
    isQuarantinedGameLabShot(doc, getGameLabQuarantineSet()),
  isKidsShot: (doc) => isQuarantinedKidsShot(doc),
  notify: (evt) => notifyAll(evt),
  overlay: {
    show: (payload) => (replayOverlay ? replayOverlay.show(payload) : false),
    hide: () => replayOverlay && replayOverlay.hide(),
    pin: (pinned) => replayOverlay && replayOverlay.pin(pinned),
  },
  shell,
  proxyJsonPath: path.join(DATA_DIR, 'proxies.json'),
  postSimwatch: (urlPath, body) => postSimwatchJson(urlPath, body),
});

/** POST JSON to SimWatch's bridge (local only). Resolves {ok, status, body} or {ok: false, error}. */
function postSimwatchJson(urlPath, payload, timeoutMs = 15000) {
  return new Promise((resolve) => {
    const body = JSON.stringify(payload);
    const req = http.request(
      {
        hostname: SIMWATCH_HOST,
        port: runtime.settings.simwatchPort,
        path: urlPath,
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
        timeout: timeoutMs,
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          let parsed = null;
          try { parsed = JSON.parse(data); } catch { parsed = null; }
          resolve({ ok: res.statusCode === 200, status: res.statusCode, body: parsed });
        });
      }
    );
    req.on('error', (err) => resolve({ ok: false, error: err.message }));
    req.on('timeout', () => { req.destroy(); resolve({ ok: false, error: 'SimWatch did not answer (timeout)' }); });
    req.write(body);
    req.end();
  });
}

function toDispersionShot(s) {
  return {
    id: s.id,
    ts: s.ts,
    club: s.activeClub,
    carryYds: s.metrics?.effectiveCarry ?? s.flight?.carryYds ?? null,
    offlineYds: s.flight?.offlineYds ?? null,
    score: s.scorecard?.score ?? null,
    sg: s.strokesGained?.sg ?? null,
    deliveryId: s.delivery?.id ?? null,
    deliveryName: s.delivery?.name ?? null,
    leftOnTableYds: s.potential?.totalLeftOnTableYds ?? null,
    strikeLocation: s.strike?.location ?? null,
    shotShape: s.shotShape?.name ?? null,
    feelId: s.feelId ?? null,
  };
}

function computeSessionStats(shots) {
  const real = (shots || []).filter((s) => !s.isPreviewSeed && !s.isPutt && s.activeClub !== 'PT');
  const count = real.length;
  const full = real.filter((s) => !s.isShort); // chips and pitches are counted, not averaged
  const avgOf = (vals, digits = 1) => {
    const nums = vals.filter((v) => typeof v === 'number' && Number.isFinite(v));
    if (!nums.length) return null;
    const p = 10 ** digits;
    return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * p) / p;
  };
  const sgVals = full
    .map((s) => s.strokesGained && s.strokesGained.sg)
    .filter((v) => typeof v === 'number' && Number.isFinite(v));
  const totalSg = sgVals.length
    ? Math.round(sgVals.reduce((a, b) => a + b, 0) * 100) / 100
    : null;
  const avgSg = sgVals.length
    ? Math.round((totalSg / sgVals.length) * 100) / 100
    : null;

  // Shots with no club read are graded on fewer metrics (no smash/path/AoA), so they'd inflate the average:
  // average full reads only, and report how often the club sticker was read.
  const clubReads = real.filter((s) => !s.dataQuality || s.dataQuality.clubRead).length;
  const fullReadShots = full.filter((s) => !s.dataQuality || s.dataQuality.clubRead);
  return {
    count,
    shortGame: count - full.length,
    clubReads,
    avgScore: avgOf((fullReadShots.length ? fullReadShots : full).map((s) => s.scorecard && s.scorecard.score), 0),
    avgCarry: avgOf(
      full.map((s) => s.metrics && (s.metrics.effectiveCarry ?? (s.flight && s.flight.carryYds))),
      1
    ),
    avgSmash: avgOf(full.map((s) => s.metrics && s.metrics.smash), 2),
    totalSg,
    avgSg,
  };
}

// --------------------------------------------------------------------------- persistence

function loadPersistedState() {
  try {
    if (!fs.existsSync(STATE_PATH)) return;
    const raw = JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'));
    if (raw.settings && typeof raw.settings === 'object') {
      runtime.settings = { ...runtime.settings, ...raw.settings };
      if (typeof runtime.settings.tierId !== 'string' || !Object.hasOwn(engine.BENCHMARK_TIERS, runtime.settings.tierId)) {
        runtime.settings.tierId = 'low_hcp';
      }
      if (runtime.settings.handedness !== 'RH' && runtime.settings.handedness !== 'LH') {
        runtime.settings.handedness = 'RH';
      }
      runtime.settings.altitudeFt = clampNum(settingNum(runtime.settings.altitudeFt) ?? 0, ALT_MIN_FT, ALT_MAX_FT);
      runtime.settings.airTempF = clampNum(settingNum(runtime.settings.airTempF) ?? AERO_CALIBRATION.airTempF, TEMP_MIN_F, TEMP_MAX_F);
      runtime.settings.rollGround = resolveGround(runtime.settings.rollGround);
      runtime.settings.activeLofts = sanitizeLoftTags(runtime.settings.activeLofts);
      runtime.settings.shortGameMode = runtime.settings.shortGameMode === true;
      runtime.settings.obsAutoHideSec = Number.isFinite(Number(runtime.settings.obsAutoHideSec))
        ? Math.max(0, Math.min(300, Math.round(Number(runtime.settings.obsAutoHideSec))))
        : 0;
      if (!VALID_PRACTICE_MODES.has(runtime.settings.practiceMode)) {
        runtime.settings.practiceMode = 'real';
      }
      runtime.settings.activeFeelId = sanitizeLocalFeelId(runtime.settings.activeFeelId);
      runtime.settings.activeDrillId = engine.sanitizeAdultDrillId(runtime.settings.activeDrillId);
      runtime.settings.audioCaddie = Boolean(runtime.settings.audioCaddie);
      // One `audioChimes` switch used to cover both sounds: carry the player's choice to each.
      for (const key of ['impactSound', 'gradeChime']) {
        runtime.settings[key] = typeof raw.settings[key] === 'boolean' ? raw.settings[key] : raw.settings.audioChimes !== false;
      }
      delete runtime.settings.audioChimes;
      if (typeof runtime.settings.tempoPreset !== 'string' || !VALID_TEMPO_PRESETS.has(runtime.settings.tempoPreset)) {
        runtime.settings.tempoPreset = 'off';
      }
      if (typeof runtime.settings.tempoSound !== 'string' || !VALID_TEMPO_SOUNDS.has(runtime.settings.tempoSound)) {
        runtime.settings.tempoSound = 'tones';
      }
      runtime.settings.tempoGapSec = sanitizeTempoGap(runtime.settings.tempoGapSec);
      runtime.settings.refLines = sanitizeRefLines(runtime.settings.refLines);
      runtime.settings.studio = sanitizeStudioState(raw.settings.studio, defaultStudioState());
      runtime.settings.replay = sanitizeReplaySettings(raw.settings.replay);
      const swPort = toFiniteNumOrNull(runtime.settings.simwatchPort);
      runtime.settings.simwatchPort = (swPort !== null && swPort >= 1024 && swPort <= 65535)
        ? Math.round(swPort)
        : SIMWATCH_PORT;
      const oPort = toFiniteNumOrNull(runtime.settings.obsPort);
      runtime.settings.obsPort = (oPort !== null && oPort >= 1024 && oPort <= 65535)
        ? Math.round(oPort)
        : OBS_PORT;
      // Explicit environment overrides always take precedence over saved ports
      if (Number.isFinite(ENV_SIMWATCH_PORT) && ENV_SIMWATCH_PORT > 0) {
        runtime.settings.simwatchPort = ENV_SIMWATCH_PORT;
      }
      if (Number.isFinite(ENV_OBS_PORT) && ENV_OBS_PORT > 0) {
        runtime.settings.obsPort = ENV_OBS_PORT;
      }
    }
    if (raw.calibration && typeof raw.calibration === 'object') {
      const defaults = engine.createEmptyCalibration(98);
      const rawLofts = (raw.calibration.customLofts && typeof raw.calibration.customLofts === 'object') ? raw.calibration.customLofts : {};
      const cleanLofts = {};
      for (const [club, val] of Object.entries(rawLofts)) {
        if (!Object.hasOwn(engine.CLUB_SPECS, club)) continue;
        const num = Number(val);
        if (Number.isFinite(num) && num >= 5 && num <= 70) cleanLofts[club] = Number(num.toFixed(1));
      }
      const rawDriverSpd = toFiniteNumOrNull(raw.calibration.driverSpeedMph);
      const validDriverSpd = (rawDriverSpd !== null && rawDriverSpd >= 60 && rawDriverSpd <= 140)
        ? rawDriverSpd
        : 98;
      runtime.calibration = {
        ...defaults,
        ...raw.calibration,
        driverSpeedMph: validDriverSpd,
        autoSwitch: {
          ...defaults.autoSwitch,
          ...(raw.calibration.autoSwitch || {}),
        },
        customLofts: cleanLofts,
      };
    }
  } catch (err) {
    console.warn('[ShotLab] Could not load persisted state:', err.message);
  }
}

function savePersistedState() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = `${STATE_PATH}.tmp`;
    fs.writeFileSync(
      tmp,
      JSON.stringify({ settings: runtime.settings, calibration: runtime.calibration }, null, 2),
      'utf8'
    );
    fs.renameSync(tmp, STATE_PATH);
  } catch (err) {
    console.warn('[ShotLab] Could not save state:', err.message);
  }
}

// --------------------------------------------------------------------------- shot ingestion & fan-out

function ensureActiveSession(practiceMode = runtime.settings.practiceMode) {
  if (!swingDb || typeof swingDb.startSession !== 'function') return null;
  if (runtime.activeSessionId && typeof swingDb.getSessionById === 'function') {
    const existing = swingDb.getSessionById(runtime.activeSessionId);
    if (existing && existing.status === 'open') return existing;
    runtime.activeSessionId = null;
  }
  const openSes = typeof swingDb.getActiveSession === 'function' ? swingDb.getActiveSession() : null;
  if (openSes && openSes.status === 'open') {
    runtime.activeSessionId = openSes.id;
    return openSes;
  }
  const created = swingDb.startSession({ practiceMode: practiceMode || 'real' });
  if (created) runtime.activeSessionId = created.id;
  return created;
}

function pushUndoEntry(entry) {
  if (!entry || !entry.shot) return;
  runtime.undoStack = [entry, ...runtime.undoStack.filter((x) => x && x.shot?.id !== entry.shot.id)].slice(0, 15);
}

function summarizeShotBrief(s) {
  if (!s) return null;
  const isAnalyzed = Boolean(s.metrics && s.activeClub);
  return {
    id: s.id,
    ts: s.ts || null,
    club: isAnalyzed ? s.activeClub : (s.club || '7I'),
    carryYds: isAnalyzed ? (s.metrics?.effectiveCarry ?? s.flight?.carryYds ?? null) : (s.carry_yds ?? null),
    offlineYds: isAnalyzed ? (s.flight?.offlineYds ?? null) : (s.offline_yds ?? null),
    shotShape: isAnalyzed ? (s.shotShape?.name ?? null) : (s.shot_shape ?? null),
    score: isAnalyzed ? (s.scorecard?.score ?? null) : (s.score ?? null),
    isDemo: Boolean(s.isDemo),
  };
}

function rawFromDbRow(row) {
  if (!row || typeof row !== 'object') return null;
  let raw = null;
  if (row.raw_json) {
    try { raw = JSON.parse(row.raw_json); } catch { raw = null; }
  }
  if (!raw || typeof raw !== 'object') {
    raw = {
      ts: row.ts,
      club: row.club,
      clip: row.clip_dtl || row.clip_fo || null,
      feel_id: row.feel_id || null,
      drill_id: row.drill_id || null,
      source: row.source || 'live',
      ball: {
        speed: row.ball_speed,
        vla: row.vla,
        hla: row.hla,
        spin: row.back_spin ?? row.total_spin,
        spin_axis: row.spin_axis,
        carry: row.carry_yds,
        // total_yds may be ShotLab's own estimate: leave it out so it follows the current roll model
      },
      club_data: row.club_speed != null ? { speed: row.club_speed, aoa: row.aoa, path: row.path } : undefined,
    };
  }
  return raw;
}

function formatRecentShotRow(item, inTapeSet = null) {
  if (!item) return null;
  const isAnalyzed = Boolean(item.metrics && item.activeClub);
  const id = item.id;
  return {
    id,
    ts: item.ts || null,
    club: isAnalyzed ? item.activeClub : (item.club || '7I'),
    predictedClub: isAnalyzed ? (item.clubDetection?.predictedClub || null) : (item.predicted_club || null),
    confirmedClub: isAnalyzed ? (item.confirmedClub || null) : (item.confirmed_club || null),
    carryYds: isAnalyzed ? (item.metrics?.effectiveCarry ?? item.flight?.carryYds ?? null) : (item.carry_yds ?? null),
    offlineYds: isAnalyzed ? (item.flight?.offlineYds ?? null) : (item.offline_yds ?? null),
    smash: isAnalyzed ? (item.metrics?.smash ?? null) : (item.smash ?? null),
    ballSpeed: isAnalyzed ? (item.metrics?.ballSpeed ?? null) : (item.ball_speed ?? null),
    shotShape: isAnalyzed ? (item.shotShape?.name ?? null) : (item.shot_shape ?? null),
    shotType: (isAnalyzed ? item.shotType : item.shot_type) ?? null,
    score: isAnalyzed ? (item.scorecard?.score ?? null) : (item.score ?? null),
    sgShot: isAnalyzed ? (item.strokesGained?.sg ?? null) : (item.sg_shot ?? null),
    practiceMode: isAnalyzed ? (item.practiceMode || 'real') : (item.practice_mode || 'real'),
    sessionId: isAnalyzed ? (item.sessionId || null) : (item.session_id || null),
    isDemo: Boolean(item.isDemo),
    inTape: inTapeSet instanceof Set ? inTapeSet.has(id) : isAnalyzed,
  };
}

function reanalyzeDbRowWithClub(row, clubOverride) {
  const raw = rawFromDbRow(row);
  if (!raw) return null;
  const nextRaw = clubOverride ? { ...raw, confirmed_club: clubOverride } : raw;
  const analyzed = engine.analyzeShot(nextRaw, {
    calibration: runtime.calibration,
    tierId: runtime.settings.tierId,
    handedness: runtime.settings.handedness,
    altitudeFt: flightAltitudeFt(),
    rollGround: runtime.settings.rollGround,
    clubOverride: clubOverride || row.confirmed_club || null,
    practiceMode: row.practice_mode || 'real',
    feelId: row.feel_id || null,
    drillId: row.drill_id || null,
    drills: runtime.drillsHub?.drills || [],
    matType: runtime.settings.studio?.matType || 'fiberbuilt',
    ...shortGameOptions(storedChoices(row)),
    // a new club has its own loft tag
    loftTags: clubOverride && clubOverride !== row.club ? runtime.settings.activeLofts : null,
  });
  if (!analyzed) return null;
  if (row.id) analyzed.id = row.id;
  const effConfirmed = clubOverride || row.confirmed_club || null;
  if (effConfirmed && !analyzed.confirmedClub) analyzed.confirmedClub = effConfirmed;
  analyzed.clipDtl = row.clip_dtl || analyzed.clipDtl || null;
  analyzed.clipFo = row.clip_fo || analyzed.clipFo || null;
  if (row.is_goto) analyzed.isGoTo = true;
  if (row.tags_json) {
    const parsedTags = parseShotTags(row.tags_json);
    if (parsedTags) analyzed.tags = parsedTags;
  }
  analyzed.sessionId = row.session_id || null;
  shotVideo.decorateShot(analyzed);
  return analyzed;
}

// --------------------------------------------------------------------------- Session club inference
// engine/clubSequence.js smooths each session's club labels (hidden-Markov, forward-backward). Unconfirmed
// shots near a confirmed club get relabelled "inferred <club>" (re-analyzed with that club, never recorded as
// confirmed, never fed to recordConfirmation). Labels are recomputed from the confirmations on every call, so
// unconfirming or deleting a confirmed shot reverts what was inferred from it.
/** A tap was never saved, so it has no session: give one to a shot the user rescues. */
function joinSession(shot) {
  if (!swingDb || shot.isPutt || shot.isDemo || shot.isPreviewSeed || shot.sessionId) return;
  shot.sessionId = ensureActiveSession(shot.practiceMode || runtime.settings.practiceMode)?.id || null;
}

function persistShotToDb(shot) {
  if (!swingDb || !shot || shot.isDemo || shot.isPreviewSeed) return;
  try {
    swingDb.upsertShot(shot, {
      clip: shot.clipDtl,
      clipDtl: shot.clipDtl,
      clipFo: shot.clipFo,
      isGoTo: Boolean(shot.isGoTo),
      tags: shot.tags || undefined,
      feelId: shot.feelId,
      drillId: shot.drillId,
      sessionId: shot.sessionId || null,
    });
  } catch (err) {
    console.warn('[ShotLab] Failed to persist shot club label:', err.message);
  }
}

function recentClubsBefore(idx) {
  const shot = runtime.shots[idx];
  if (!shot || shot.isDemo || shot.isPreviewSeed) return [];
  return runtime.shots
    .slice(idx + 1)
    .filter((s) => !s.isDemo && !s.isPreviewSeed && s.activeClub && s.activeClub !== 'PT')
    .slice(0, 6)
    .map((s) => s.activeClub);
}

/** Re-analyze runtime.shots[idx] in place with the given confirmed/inferred club (or neither). */
function reanalyzeRuntimeShot(idx, { confirmedClub = null, inferredClub = null } = {}) {
  const shot = runtime.shots[idx];
  if (!shot) return null;
  const { confirmed_club: _dropConfirmed, ...rawBase } = shot.raw || {};
  const nextRaw = confirmedClub ? { ...rawBase, confirmed_club: confirmedClub } : rawBase;
  const next = engine.analyzeShot(nextRaw, {
    calibration: runtime.calibration,
    tierId: runtime.settings.tierId,
    handedness: runtime.settings.handedness,
    altitudeFt: flightAltitudeFt(),
    rollGround: runtime.settings.rollGround,
    clubOverride: confirmedClub,
    inferredClub: confirmedClub ? null : inferredClub,
    recentClubs: recentClubsBefore(idx),
    practiceMode: shot.practiceMode || 'real',
    feelId: shot.feelId,
    drillId: shot.drillId,
    drills: runtime.drillsHub?.drills || [],
    matType: runtime.settings.studio?.matType || 'fiberbuilt',
    ...shortGameOptions(shot),
  });
  if (!next) return null;
  next.isDemo = Boolean(shot.isDemo);
  next.isPreviewSeed = Boolean(shot.isPreviewSeed);
  next.calibrationRecorded = Boolean(shot.calibrationRecorded);
  next.clipDtl = shot.clipDtl || next.clipDtl || null;
  next.clipFo = shot.clipFo || next.clipFo || null;
  next.sessionId = shot.sessionId || null;
  if (shot.isGoTo) next.isGoTo = true;
  if (shot.tags) next.tags = sanitizeShotTags(shot.tags);
  shotVideo.decorateShot(next, shot);
  runtime.shots[idx] = next;
  return next;
}

/**
 * Re-run the session sequence model over runtime.shots and apply it: relabel shots whose inferred club changed,
 * and attach `clubInference` ({ source, club, confidence, smoothedClub, inferredFrom }) to every eligible shot.
 * @returns {number} how many shots were relabelled
 */
function applyClubSequence() {
  let results;
  try {
    results = engine.inferSessionClubs(runtime.shots, { bag: runtime.calibration?.bagClubs });
  } catch (err) {
    console.warn('[ShotLab] Club sequence inference failed:', err.message);
    return 0;
  }
  let relabelled = 0;
  for (let i = 0; i < runtime.shots.length; i += 1) {
    let shot = runtime.shots[i];
    const r = results.get(shot.id);
    if (!r) {
      // A chip or pitch never carries an inferred label (e.g. a relabelled shot the user then marked short).
      if (shot.isShort && !shot.confirmedClub && shot.inferredClub) {
        const next = reanalyzeRuntimeShot(i, {});
        if (next) {
          relabelled += 1;
          persistShotToDb(next);
        }
      }
      continue;
    }
    const nextInferred = !shot.confirmedClub && r.source === 'inferred' ? r.club : null;
    if (!shot.confirmedClub && (shot.inferredClub || null) !== nextInferred) {
      const next = reanalyzeRuntimeShot(i, { inferredClub: nextInferred });
      if (next && nextInferred && next.isShort) {
        runtime.shots[i] = shot; // the label would turn it into a short shot: leave it as it was
      } else if (next) {
        shot = next;
        relabelled += 1;
        persistShotToDb(next);
      }
    }
    shot.clubInference = {
      source: r.source,
      club: r.club,
      confidence: Math.round(r.confidence * 1000) / 1000,
      smoothedClub: r.smoothedClub,
      inferredFrom: r.inferredFrom,
    };
  }
  return relabelled;
}

function countInferredFrom(shotId) {
  return runtime.shots.filter((s) => s.clubInference && s.clubInference.source === 'inferred' && s.clubInference.inferredFrom === shotId).length;
}

function getSnapshot() {
  const current = runtime.shots.find((s) => s.id === runtime.selectedShotId) || runtime.shots[0] || null;
  const rawDrills = runtime.drillsHub?.drills || [];
  const adultDrills = rawDrills.filter((d) => !d.isKidsZone);
  // a chip must neither break nor start a full-swing fault streak
  const sessionShots = runtime.shots.filter((s) => !s.isPreviewSeed && !s.isPutt && !s.isShort && s.activeClub !== 'PT');
  const streak = engine.detectFaultStreak(sessionShots, adultDrills, {
    practiceMode: runtime.settings.practiceMode,
    club: current?.activeClub,
    limit: 3,
  });
  const faultAlert = streak
    ? {
        ...streak,
        drills: Array.isArray(streak.recommendedDrills)
          ? streak.recommendedDrills
          : engine.recommendDrillsForFault(streak.faultId, adultDrills, {
              practiceMode: runtime.settings.practiceMode,
              club: current?.activeClub,
              limit: 3,
            }),
      }
    : null;

  let dbSummary = null;
  let activeSession = null;
  let deletedCount = 0;
  if (swingDb) {
    try {
      dbSummary = swingDb.getSummary();
      deletedCount = typeof swingDb.getDeletedCount === 'function' ? swingDb.getDeletedCount() : 0;
      if (runtime.activeSessionId && typeof swingDb.getSessionById === 'function') {
        const ses = swingDb.getSessionById(runtime.activeSessionId);
        if (ses && ses.status === 'open') {
          activeSession = ses;
        } else {
          runtime.activeSessionId = null;
        }
      }
    } catch {
      dbSummary = null;
    }
  }

  return {
    bridgeConnected: runtime.bridgeConnected,
    companionDetected: COMPANION_DETECTED,
    bridgeDownSince: runtime.bridgeDownSince,
    bridgeEverConnected: runtime.bridgeEverConnected,
    bridgeDropNoticeSeq: runtime.bridgeDropNoticeSeq,
    simwatchPill: companionStatus.computePillState({
      companionDetected: COMPANION_DETECTED,
      bridgeConnected: runtime.bridgeConnected,
      downSinceMs: runtime.bridgeDownSince,
      nowMs: Date.now(),
      everConnected: runtime.bridgeEverConnected,
    }),
    canStartSimWatch: COMPANION_DETECTED && companionStatus.buildStartCommand() !== null,
    bridgeSourceOk: Boolean(runtime.bridgeSource && runtime.bridgeSource.ok),
    bridgeSource: runtime.bridgeSource,
    rigHealth: runtime.bridgeConnected ? runtime.rigHealth : null,
    rigActions: runtime.bridgeConnected && runtime.rigActions && runtime.rigActions.length ? runtime.rigActions : null,
    rigView: runtime.bridgeConnected ? rigViewLib.buildRigView(runtime.rigDoc, runtime.rigActions) : null,
    rigSummary: runtime.bridgeConnected ? rigViewLib.summarizeRig(runtime.rigDoc) : null,
    hotkeys: runtime.bridgeConnected ? runtime.hotkeys : [],
    replayStatus: runtime.bridgeConnected ? runtime.replayStatus : null,
    gsproClub: runtime.gsproClub,
    obsPort: runtime.settings.obsPort,
    obsServerError: runtime.obsServerError,
    simwatchPort: runtime.settings.simwatchPort,
    settings: runtime.settings,
    calibration: runtime.calibration,
    calibrationStats: engine.getCalibrationStats(runtime.calibration),
    currentShot: current,
    historyWarning: runtime.historyWarning || null,
    shots: runtime.shots.slice(0, 60),
    demoArchetypes: DEMO_SHOTS.map((d) => ({ id: d.id, label: d.label, actualClub: d.actualClub })),
    watchedCsvPath: runtime.watchedCsvPath,
    dbSummary,
    activeSession,
    deletedCount,
    drillsHub: {
      loaded: Boolean(runtime.drillsHub?.loaded),
      modes: runtime.drillsHub?.modes || [],
      feels: runtime.drillsHub?.feels || [],
      drills: rawDrills.map((d) => ({
        id: d.id,
        title: d.title,
        section: d.section || '',
        audience: d.audience || 'adult',
        isKidsZone: Boolean(d.isKidsZone),
        swingPhase: d.swingPhase || '',
        duration: d.duration || '',
        reps: d.reps || '',
        pacing: d.pacing || 'either',
        days: d.days || [],
        modePlans: d.modePlans || null,
        focus: d.focus,
        keyFeel: d.keyFeel,
        faultTags: d.faultTags || [],
        shotlabFaultIds: d.shotlabFaultIds || [],
        modes: d.modes,
        clubs: d.clubs,
        video: d.video,
        why: d.why,
        instructions: d.instructions || [],
      })),
      faultToDrillIds: runtime.drillsHub?.faultToDrillIds || engine.FAULT_TO_DRILL_IDS || {},
      driverDial: runtime.drillsHub?.driverDial || null,
      personalChecklist: runtime.drillsHub?.personalChecklist || [],
      courseCategories: runtime.drillsHub?.courseCategories || [],
      courses: runtime.drillsHub?.courses || [],
      customPracticeRounds: runtime.drillsHub?.customPracticeRounds || [],
    },
    bridgePipeline: runtime.bridgeConnected ? runtime.bridgePipeline : null,
    kidsMode: Boolean(runtime.kidsMode),
    shotRoutingMode: runtime.shotRoutingMode,
    kidsState: publicKidsState(),
    faultAlert,
    sessionStats: computeSessionStats(runtime.shots),
  };
}

function buildObsPayload(snap) {
  const rawActiveClub = snap.currentShot?.activeClub || null;
  const activeClub = (snap.currentShot?.isPutt || rawActiveClub === 'PT') ? null : rawActiveClub;
  let dispersion = null;
  if (activeClub) {
    if (swingDb) {
      try {
        dispersion = swingDb.getClubPatterns({ club: activeClub, mode: 'real', days: 30 });
      } catch {
        dispersion = null;
      }
    }
    if (!dispersion || (dispersion.n || 0) < 2) {
      const matching = runtime.shots
        .filter((s) => !s.isPreviewSeed && !s.isPutt && !s.isShort && (s.practiceMode || 'real') !== 'almost' && s.activeClub === activeClub)
        .map(toDispersionShot);
      if (matching.length > 0) {
        dispersion = engine.computeDispersionStats(matching, { club: activeClub });
      } else if (!dispersion) {
        dispersion = engine.computeDispersionStats([], { club: activeClub });
      }
    }
  }

  const activeFeelLabel = resolveFeelLabel(snap.settings.activeFeelId);

  return {
    shot: snap.currentShot,
    calibrationStats: snap.calibrationStats,
    settings: snap.settings,
    bridgeConnected: snap.bridgeConnected,
    dispersion,
    challengeState: runtime.challengeState,
    sessionTicker: {
      count: snap.sessionStats.count,
      sessionShots: snap.sessionStats.count,
      avgScore: snap.sessionStats.avgScore,
      avgCarry: snap.sessionStats.avgCarry,
      avgSg: snap.sessionStats.avgSg,
      practiceMode: snap.settings.practiceMode,
      activeFeelLabel,
      activeFeel: activeFeelLabel,
      activeClub,
      dbTotalShots: snap.dbSummary?.totalShots || 0,
    },
  };
}

function broadcastSse(eventName, payload) {
  const frame = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of [...sseClients]) {
    try {
      res.write(frame);
    } catch {
      sseClients.delete(res);
    }
  }
}

function notifyAll(eventName = 'state') {
  const snap = getSnapshot();
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('shotlab:state', { ...snap, eventType: eventName });
  }
  const obsPayload = buildObsPayload(snap);
  if (eventName === 'shot' && snap.currentShot) {
    broadcastSse('shot', obsPayload);
  } else {
    broadcastSse('state', obsPayload);
  }
}

function pushContextToSimWatch(patch = {}) {
  if (!patch || typeof patch !== 'object') {
    return Promise.resolve({ ok: false, reason: 'empty_patch' });
  }
  const payload = {};
  if ('feelId' in patch) {
    const rawFeel = patch.feelId;
    if (rawFeel === null || rawFeel === undefined || String(rawFeel).trim() === '') {
      payload.feel_id = null;
    } else {
      const cleanFeel = sanitizeContextId(rawFeel);
      if (cleanFeel) {
        payload.feel_id = cleanFeel;
      }
    }
  }
  if ('drillId' in patch) {
    const rawDrill = patch.drillId;
    if (rawDrill === null || rawDrill === undefined || String(rawDrill).trim() === '') {
      payload.drill_id = null;
    } else {
      const cleanDrill = sanitizeContextId(rawDrill);
      if (cleanDrill) {
        payload.drill_id = cleanDrill;
      }
    }
  }
  if ('sessionId' in patch) {
    const rawSess = patch.sessionId;
    if (rawSess === null || rawSess === undefined || String(rawSess).trim() === '') {
      payload.session_id = null;
    } else {
      const cleanSess = sanitizeContextId(rawSess);
      if (cleanSess) {
        payload.session_id = cleanSess;
      }
    }
  }
  if (Object.keys(payload).length === 0) {
    return Promise.resolve({ ok: true, skipped: true });
  }
  const body = JSON.stringify(payload);
  return new Promise((resolve) => {
    const req = http.request(
      {
        hostname: SIMWATCH_HOST,
        port: runtime.settings.simwatchPort,
        path: '/api/context',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
        },
        timeout: 2000,
      },
      (res) => {
        res.resume();
        res.on('end', () => {
          resolve({ ok: res.statusCode === 200, status: res.statusCode });
        });
      }
    );
    req.on('error', () => resolve({ ok: false, reason: 'bridge_offline' }));
    req.on('timeout', () => {
      req.destroy();
      resolve({ ok: false, reason: 'timeout' });
    });
    req.write(body);
    req.end();
  });
}

// GSPro reports its new club asynchronously (OpenConnect Code 201 -> SimWatch SSE `club` event).
// Until it does, runtime.gsproClub is stale, so a second switch planned from it would overshoot.
// Hold a lock from send until the club event lands (or a short timeout if GSPro ignored the keys).
const GSPRO_SWITCH_SETTLE_MS = 3000;
let gsproSwitchLock = null; // { timer, target } while a switch is in flight / settling

function releaseGsproSwitchLock() {
  if (!gsproSwitchLock) return;
  if (gsproSwitchLock.timer) clearTimeout(gsproSwitchLock.timer);
  gsproSwitchLock = null;
}

function triggerGsproClubSwitch(targetClub) {
  if (!runtime.bridgeConnected) {
    return Promise.resolve({ ok: false, reason: 'bridge_offline', plan: null });
  }
  if (gsproSwitchLock) {
    return Promise.resolve({ ok: false, reason: 'switch_in_progress', plan: null });
  }
  const current = runtime.gsproClub;
  const plan = engine.planGsproClubSwitch(current, targetClub, runtime.calibration.bagClubs);
  if (!plan.key || plan.steps <= 0) {
    return Promise.resolve({ ok: false, reason: plan.reason || 'no_steps', plan });
  }

  const lock = { timer: null, target: plan.to };
  gsproSwitchLock = lock;
  let settled = false;
  const settle = (result) => {
    if (settled) return result; // timeout -> destroy() also fires 'error'; settle once
    settled = true;
    if (gsproSwitchLock === lock) {
      if (result.ok) {
        lock.timer = setTimeout(() => { if (gsproSwitchLock === lock) releaseGsproSwitchLock(); }, GSPRO_SWITCH_SETTLE_MS);
      } else {
        releaseGsproSwitchLock();
      }
    }
    return result;
  };

  return new Promise((rawResolve) => {
    const resolve = (r) => rawResolve(settle(r));
    const body = JSON.stringify({
      club: targetClub,
      from_club: current,
      key: plan.key,
      steps: plan.steps,
    });
    const req = http.request(
      {
        hostname: SIMWATCH_HOST,
        port: runtime.settings.simwatchPort,
        path: '/api/gspro/club',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
        },
        timeout: 2500,
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          try {
            resolve({ ok: res.statusCode === 200, status: res.statusCode, body: JSON.parse(data), plan });
          } catch {
            resolve({ ok: res.statusCode === 200, status: res.statusCode, plan });
          }
        });
      }
    );
    req.on('error', (err) => resolve({ ok: false, error: err.message, plan }));
    req.on('timeout', () => { req.destroy(); resolve({ ok: false, error: 'timeout', plan }); });
    req.write(body);
    req.end();
  });
}

function ingestRawShot(
  rawShot,
  { select = true, allowAutoSwitch = true, silent = false, isDemo = false, isPreviewSeed = false, isResend = false } = {}
) {
  if (!rawShot || typeof rawShot !== 'object') return null;
  if (!isDemo && !isPreviewSeed && !isResend && (runtime.kidsMode || isQuarantinedKidsShot(rawShot) || runtime.shotRoutingMode === 'gamelab_arcade' || isQuarantinedGameLabShot(rawShot, getGameLabQuarantineSet()))) {
    return null;
  }
  const stableTs = rawShot.ts || rawShot.timestamp || new Date().toISOString();
  const isDemoFlag = Boolean(isDemo || isPreviewSeed || rawShot.simulated || rawShot.demo || rawShot.source === 'demo');
  const enrichedRaw = {
    ...rawShot,
    ts: stableTs,
    club: rawShot.club || (!isDemoFlag ? runtime.gsproClub : null) || null,
  };

  // Dedupe by timestamp + ball speed if re-fetched from /api/shots
  const probeSpeed = Number(
    (enrichedRaw.ball && enrichedRaw.ball.speed) ??
    enrichedRaw.ball_speed ??
    enrichedRaw.ballSpeed ??
    (enrichedRaw.BallData && enrichedRaw.BallData.Speed)
  );
  const existingIdx = runtime.shots.findIndex(
    (s) => s.ts === stableTs && Number.isFinite(probeSpeed) && Math.abs((s.metrics.ballSpeed ?? -999) - probeSpeed) < 0.05
  );
  const prev = existingIdx >= 0 ? runtime.shots[existingIdx] : null;
  if (prev && prev.confirmedClub && !enrichedRaw.confirmed_club) {
    enrichedRaw.confirmed_club = prev.confirmedClub;
  }

  const recentClubs = isDemoFlag
    ? []
    : runtime.shots
        .filter((s, i) => i !== existingIdx && !s.isDemo && !s.isPreviewSeed && !s.isPutt && s.activeClub && s.activeClub !== 'PT')
        .slice(0, 6)
        .map((s) => s.activeClub);

  const effectivePracticeMode = rawShot.practice_mode || (prev && prev.practiceMode) || runtime.settings.practiceMode;
  let analyzed = engine.analyzeShot(enrichedRaw, {
    calibration: runtime.calibration,
    tierId: runtime.settings.tierId,
    handedness: runtime.settings.handedness,
    altitudeFt: flightAltitudeFt(),
    rollGround: runtime.settings.rollGround,
    clubOverride: prev ? prev.confirmedClub : null,
    recentClubs,
    practiceMode: effectivePracticeMode,
    feelId: rawShot.feel_id ?? (prev ? prev.feelId : undefined) ?? runtime.settings.activeFeelId,
    drillId: rawShot.drill_id ?? (prev ? prev.drillId : undefined) ?? runtime.settings.activeDrillId,
    drills: runtime.drillsHub?.drills || [],
    matType: runtime.settings.studio?.matType || 'fiberbuilt',
    ...shortGameOptions(prev),
  });
  if (!analyzed) return null;
  let existedInDb = false;
  if (!isDemoFlag && !isPreviewSeed && swingDb) {
    try {
      const dbRow = typeof swingDb.getShotById === 'function'
        ? swingDb.getShotById(analyzed.id, { includeDeleted: true })
        : null;
      if (dbRow?.deleted || (typeof swingDb.isDeleted === 'function' && swingDb.isDeleted(analyzed.id))) {
        return null;
      }
      if (dbRow) existedInDb = true;
      if (!prev && dbRow) {
        const dbConfirmed = dbRow.confirmed_club || null;
        const dbMode = rawShot.practice_mode || dbRow.practice_mode || effectivePracticeMode;
        const dbFeel = rawShot.feel_id ?? dbRow.feel_id ?? runtime.settings.activeFeelId;
        const dbDrill = rawShot.drill_id ?? dbRow.drill_id ?? runtime.settings.activeDrillId;
        const choicesDiffer = (dbRow.loft_deg ?? null) !== analyzed.loft
          || (dbRow.target_yds ?? null) !== analyzed.targetYds
          || (dbRow.shot_type_source === 'user' && dbRow.shot_type !== analyzed.shotType)
          || analyzed.isTap; // it is in history (restored): keep it as it was saved
        if ((dbConfirmed && dbConfirmed !== analyzed.confirmedClub) || dbMode !== effectivePracticeMode || choicesDiffer) {
          const reanalyzed = engine.analyzeShot(
            { ...enrichedRaw, confirmed_club: dbConfirmed || enrichedRaw.confirmed_club },
            {
              calibration: runtime.calibration,
              tierId: runtime.settings.tierId,
              handedness: runtime.settings.handedness,
              altitudeFt: flightAltitudeFt(),
              rollGround: runtime.settings.rollGround,
              clubOverride: dbConfirmed,
              recentClubs,
              practiceMode: dbMode,
              feelId: dbFeel,
              drillId: dbDrill,
              drills: runtime.drillsHub?.drills || [],
              matType: runtime.settings.studio?.matType || 'fiberbuilt',
              ...shortGameOptions(storedChoices(dbRow)),
            }
          );
          if (reanalyzed) analyzed = reanalyzed;
        }
        if (dbConfirmed && !analyzed.confirmedClub) analyzed.confirmedClub = dbConfirmed;
        if (!analyzed.clipDtl && dbRow.clip_dtl) analyzed.clipDtl = dbRow.clip_dtl;
        if (!analyzed.clipFo && dbRow.clip_fo) analyzed.clipFo = dbRow.clip_fo;
        if (dbRow.is_goto) analyzed.isGoTo = true;
        if (!analyzed.sessionId && dbRow.session_id) analyzed.sessionId = dbRow.session_id;
        if (!analyzed.tags && dbRow.tags_json) {
          const parsedDbTags = parseShotTags(dbRow.tags_json);
          if (parsedDbTags) analyzed.tags = parsedDbTags;
        }
      }
    } catch {
      // ignore DB lookup error during ingestion
    }
  }

  analyzed.isDemo = prev ? Boolean(prev.isDemo) : isDemoFlag;
  analyzed.isPreviewSeed = prev ? Boolean(prev.isPreviewSeed) : Boolean(isPreviewSeed);
  analyzed.calibrationRecorded = prev ? Boolean(prev.calibrationRecorded) : false;
  if (prev) {
    if (!analyzed.clipDtl && prev.clipDtl) analyzed.clipDtl = prev.clipDtl;
    if (!analyzed.clipFo && prev.clipFo) analyzed.clipFo = prev.clipFo;
    if (prev.isGoTo) analyzed.isGoTo = true;
    if (!analyzed.sessionId && prev.sessionId) analyzed.sessionId = prev.sessionId;
    if (!analyzed.tags && prev.tags) analyzed.tags = sanitizeShotTags(prev.tags);
    if (prev.confirmedClub && !analyzed.confirmedClub) analyzed.confirmedClub = prev.confirmedClub;
    if (prev.practiceMode && !rawShot.practice_mode) analyzed.practiceMode = prev.practiceMode;
  }
  shotVideo.decorateShot(analyzed, prev);

  // Strip initial startup preview seed as soon as any real shot arrives
  if (!analyzed.isDemo && !analyzed.isPreviewSeed) {
    const hadSeedSelected = runtime.shots.some((s) => s.id === runtime.selectedShotId && s.isPreviewSeed);
    runtime.shots = runtime.shots.filter((s) => !s.isPreviewSeed);
    if (hadSeedSelected) runtime.selectedShotId = null;

    if (swingDb && !analyzed.isPutt && analyzed.activeClub !== 'PT') {
      try {
        if (!analyzed.sessionId && !existedInDb) {
          const activeSes = ensureActiveSession(analyzed.practiceMode || runtime.settings.practiceMode);
          analyzed.sessionId = activeSes ? activeSes.id : null;
        }
        swingDb.upsertShot(analyzed, {
          source: rawShot.source || 'live',
          clip: rawShot.clip || analyzed.clipDtl || null,
          clipDtl: analyzed.clipDtl || null,
          clipFo: analyzed.clipFo || null,
          isGoTo: Boolean(analyzed.isGoTo),
          tags: analyzed.tags || undefined,
          feelId: analyzed.feelId,
          drillId: analyzed.drillId,
          sessionId: analyzed.sessionId || null,
        });
      } catch (err) {
        console.warn('[ShotLab] Failed to upsert shot to SwingDatabase:', err.message);
      }
    }
  }

  const refreshIdx = runtime.shots.findIndex(
    (s) => s.ts === analyzed.ts && Math.abs((s.metrics.ballSpeed ?? -999) - analyzed.metrics.ballSpeed) < 0.05
  );
  if (refreshIdx >= 0) {
    runtime.shots[refreshIdx] = analyzed;
  } else {
    runtime.shots.unshift(analyzed);
  }
  runtime.shots.sort((a, b) => String(b.ts).localeCompare(String(a.ts)));
  if (runtime.shots.length > 200) runtime.shots = runtime.shots.slice(0, 200);
  applyClubSequence();
  analyzed = runtime.shots.find((s) => s.id === analyzed.id) || analyzed;
  if (select) {
    runtime.selectedShotId = analyzed.id;
  }

  if (!silent) {
    notifyAll('shot');
  }

  // `prev` = this shot was already ingested (a source may re-send a shot when its club data lands after the
  // ball data): GSPro's club was already switched for it, never switch twice.
  // The session sequence outranks a single-shot guess: don't switch GSPro away from a club inferred from a
  // nearby confirmation.
  const inferredHolds = analyzed.clubSource === 'inferred'
    && analyzed.inferredClub !== analyzed.clubDetection?.predictedClub;
  if (allowAutoSwitch && !prev && !analyzed.isDemo && analyzed.shouldAutoSwitch && !inferredHolds) {
    triggerGsproClubSwitch(analyzed.clubDetection.predictedClub).then((res) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('shotlab:autoswitch', {
          target: analyzed.clubDetection.predictedClub,
          confidence: analyzed.clubDetection.confidencePct,
          result: res,
        });
      }
    });
  }

  return analyzed;
}

/**
 * Route a live shot (from the companion bridge's SSE stream or POST /api/ingest/shot) to whichever mode
 * owns it: Kids Zone, the Game Lab arcade, or the adult analysis pipeline.
 */
/** A source sends a shot again (same time, same ball) when club data arrives after the ball data. */
function isResendOfPracticeShot(doc) {
  const ts = doc?.ts;
  if (!ts) return false;
  const speed = Number(doc.ball?.speed ?? doc.ball_speed ?? doc.ballSpeed ?? doc.BallData?.Speed);
  return runtime.shots.some((s) => !s.isDemo && !s.isPreviewSeed && s.ts === ts && Math.abs((s.metrics.ballSpeed ?? -999) - speed) < 0.05);
}

/** Send shots to `mode` from now on. `exitAt` ends a Kids Zone window without the usual exit grace. */
function setShotRouting(mode, { exitAt } = {}) {
  const nextMode = VALID_SHOT_ROUTING_MODES.has(mode) ? mode : 'practice';
  if (nextMode === 'kids' && !runtime.kidsMode && runtime.shotRoutingMode !== 'kids') {
    runtime.preKidsRoutingMode = VALID_SHOT_ROUTING_MODES.has(runtime.shotRoutingMode) ? runtime.shotRoutingMode : 'practice';
  } else if (nextMode !== 'kids') {
    runtime.preKidsRoutingMode = 'practice';
  }
  runtime.shotRoutingMode = nextMode;
  setKidsFlag(nextMode === 'kids', { exitAt });
  if (nextMode === 'kids') {
    pushContextToSimWatch({ sessionId: 'kids_zone', drillId: 'kids-zone', feelId: null });
  } else if (nextMode === 'gamelab_arcade') {
    pushContextToSimWatch({ sessionId: 'gamelab_arcade', drillId: null, feelId: null });
  } else {
    pushContextToSimWatch({
      sessionId: null,
      drillId: runtime.settings.activeDrillId || null,
      feelId: runtime.settings.activeFeelId || null,
    });
  }
}

/* The Start screen's highlighted tile is only a preview (`runtime.startRoute`): nothing changes until a new ball
   arrives. That ball takes the tile's routing, with its sound and foam-ball switches, before it is recorded. */
const START_SETTINGS = ['practiceMode', 'impactSound', 'gradeChime', 'audioCaddie'];
const START_KIDS = ['soundOn', 'voiceOn'];

function cleanStartRoute(route) {
  if (!route || !VALID_SHOT_ROUTING_MODES.has(route.mode)) return null;
  const pick = (from, keys, ok) => Object.fromEntries(keys.filter((k) => ok(from?.[k])).map((k) => [k, from[k]]));
  return {
    mode: route.mode,
    settings: pick(route.settings, START_SETTINGS, (v) => typeof v === 'boolean' || VALID_PRACTICE_MODES.has(v)),
    kids: pick(route.kids, START_KIDS, (v) => typeof v === 'boolean'),
  };
}

function applyStartSwitches({ settings, kids }) {
  if (Object.keys(settings).length) {
    Object.assign(runtime.settings, settings);
    savePersistedState();
  }
  if (Object.keys(kids).length) {
    runtime.kidsState = sanitizeKidsState(kids, runtime.kidsState || defaultKidsState());
    saveKidsState();
  }
}

/** A new ball while the Start screen is up: switch to the highlighted tile. Returns the ball to route. */
/** A reloaded page starts on the practice screen, so nothing else may keep taking the balls. */
function resetRoutingForNewPage() {
  runtime.startRoute = null;
  runtime.beforeStartClaim = null;
  if (runtime.kidsMode) applyKidsMode(false);
  if (runtime.shotRoutingMode !== 'practice') setShotRouting('practice');
}

function claimStartRoute(doc, at = Date.parse(doc?.ts)) {
  const route = runtime.startRoute;
  if (!route) return doc;
  const before = runtime.beforeStartClaim || {
    mode: runtime.shotRoutingMode,
    settings: Object.fromEntries(Object.keys(route.settings).map((k) => [k, runtime.settings[k]])),
    kids: Object.fromEntries(Object.keys(route.kids).map((k) => [k, runtime.kidsState?.[k]])),
  };
  runtime.beforeStartClaim = before;
  applyStartSwitches(route);
  const moved = route.mode !== runtime.shotRoutingMode || (route.mode === 'kids') !== runtime.kidsMode;
  // This ball belongs to the new tile, so a Kids Zone window ends just before it.
  if (moved) setShotRouting(route.mode, { exitAt: Math.min(Date.now(), Number.isFinite(at) ? at : Date.now()) - 1 });
  notifyAll('state');
  // The source may still tag the ball with the mode it was in.
  const stale = (doc?.session_id === 'kids_zone' && route.mode !== 'kids')
    || (doc?.session_id === 'gamelab_arcade' && route.mode !== 'gamelab_arcade');
  if (!stale) return doc;
  const { session_id, drill_id, ...rest } = doc;
  return String(drill_id || '').startsWith('kids-') || drill_id === undefined ? rest : { ...rest, drill_id };
}

/** Club data for a ball already handled arrives again with the same time: it must not claim anything. */
function isHandledShot(doc) {
  const ts = doc?.ts;
  return typeof ts === 'string' && (kidsHandledTs.has(ts) || gameLabHandledTs.has(ts) || isResendOfPracticeShot(doc));
}

function routeIncomingShot(incoming) {
  const doc = isHandledShot(incoming) ? incoming : claimStartRoute(incoming);
  // Club data for a practice shot hit just before switching modes still belongs to that shot.
  if ((runtime.kidsMode || runtime.shotRoutingMode === 'gamelab_arcade') && isResendOfPracticeShot(doc)) {
    return { route: 'analysis', result: ingestRawShot(doc, { select: false, allowAutoSwitch: false, isResend: true }) };
  }
  // The same for a course shot: it was already scored there, and must not count again as a Kids Zone hit.
  if (typeof doc?.ts === 'string' && gameLabHandledTs.has(doc.ts)) {
    return { route: 'gamelab', result: handleGameLabArcadeShot(doc) };
  }
  if (runtime.kidsMode || isQuarantinedKidsShot(doc)) {
    return { route: 'kids', result: handleKidsShot(doc) };
  }
  if (runtime.shotRoutingMode === 'gamelab_arcade' || isQuarantinedGameLabShot(doc, getGameLabQuarantineSet())) {
    return { route: 'gamelab', result: handleGameLabArcadeShot(doc) };
  }
  return { route: 'analysis', result: ingestRawShot(doc, { select: true, allowAutoSwitch: true }) };
}

// POST /api/ingest/shot: a connector pushes one shot straight into ShotLab (format: docs/SHOT_INGEST.md).
function handleIngestShotRequest(req, res) {
  const reply = (status, doc) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(doc));
  };
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    reply(405, { ok: false, error: 'Use POST.' });
    return;
  }
  const head = checkIngestHeaders(req.headers);
  if (!head.ok) {
    reply(head.status, { ok: false, error: head.error });
    req.resume();
    return;
  }
  let size = 0;
  let tooBig = false;
  const chunks = [];
  req.on('data', (chunk) => {
    if (tooBig) return;
    size += chunk.length;
    if (size > MAX_INGEST_BYTES) {
      tooBig = true;
      reply(413, { ok: false, error: `Body over ${MAX_INGEST_BYTES} bytes.` });
      return;
    }
    chunks.push(chunk);
  });
  req.on('end', () => {
    if (tooBig) return;
    const parsed = parseIngestBody(Buffer.concat(chunks).toString('utf8'));
    if (!parsed.ok) {
      reply(parsed.status, { ok: false, error: parsed.error });
      return;
    }
    if (parsed.heartbeat) {
      reply(200, { ok: true, heartbeat: true });
      return;
    }
    const speed = ingestBallSpeed(parsed.shot);
    const updated = Boolean(parsed.shot.ts) && runtime.shots.some(
      (s) => s.ts === parsed.shot.ts && Math.abs((s.metrics.ballSpeed ?? -999) - speed) < 0.05
    );
    const { route, result } = routeIncomingShot(parsed.shot);
    if (route === 'analysis' && !result) {
      reply(422, { ok: false, error: 'Shot was not recorded: it could not be analyzed (check units) or matches a shot you deleted.' });
      return;
    }
    reply(200, { ok: true, route, id: (result && result.id) || null, ts: (result && result.ts) || parsed.shot.ts || null, updated });
  });
  req.on('error', () => {});
}

function reanalyzeAllShots() {
  const prevSelectedId = runtime.selectedShotId;
  const chronological = [...runtime.shots].reverse();
  const recentRealClubs = []; // newest first
  const nextChronological = [];

  for (const s of chronological) {
    const isDemo = Boolean(s.isDemo);
    const isPreviewSeed = Boolean(s.isPreviewSeed);
    const recentClubs = (isDemo || isPreviewSeed) ? [] : recentRealClubs.slice(0, 6);
    const next = engine.analyzeShot(s.raw, {
      calibration: runtime.calibration,
      tierId: runtime.settings.tierId,
      handedness: runtime.settings.handedness,
      altitudeFt: flightAltitudeFt(),
      rollGround: runtime.settings.rollGround,
      clubOverride: s.confirmedClub,
      inferredClub: s.confirmedClub ? null : (s.inferredClub || null),
      recentClubs,
      practiceMode: s.practiceMode || 'real',
      feelId: s.feelId,
      drillId: s.drillId,
      drills: runtime.drillsHub?.drills || [],
      matType: runtime.settings.studio?.matType || 'fiberbuilt',
      ...shortGameOptions(s),
    });
    if (!next) continue;
    next.isDemo = isDemo;
    next.isPreviewSeed = isPreviewSeed;
    next.calibrationRecorded = Boolean(s.calibrationRecorded);
    next.clipDtl = s.clipDtl || next.clipDtl || null;
    next.clipFo = s.clipFo || next.clipFo || null;
    shotVideo.decorateShot(next, s);
    if (s.isGoTo) next.isGoTo = true;
    if (s.tags) next.tags = sanitizeShotTags(s.tags);
    if (s.sessionId) next.sessionId = s.sessionId;
    nextChronological.push(next);
    if (!isDemo && !isPreviewSeed && next.activeClub) {
      recentRealClubs.unshift(next.activeClub);
      if (recentRealClubs.length > 6) recentRealClubs.pop();
    }
  }

  runtime.shots = nextChronological.reverse();
  applyClubSequence();
  if (prevSelectedId && runtime.shots.some((s) => s.id === prevSelectedId)) {
    runtime.selectedShotId = prevSelectedId;
  } else {
    runtime.selectedShotId = runtime.shots[0] ? runtime.shots[0].id : null;
  }
  notifyAll('state');
}

// --------------------------------------------------------------------------- SimWatch Bridge SSE client

let bridgeReq = null;
let bridgeRetryTimer = null;
const BRIDGE_IDLE_TIMEOUT_MS = 45000; // 3x SimWatch's 15s SSE heartbeat
let hasSyncedBridgeContext = false;
let bridgeWasKidsZone = false;
let bridgeWasGameLabArcade = false;

function fetchTodaysShotsFromBridge() {
  if (runtime.kidsMode || runtime.shotRoutingMode === 'gamelab_arcade') return;
  const req = http.get(
    {
      hostname: SIMWATCH_HOST,
      port: runtime.settings.simwatchPort,
      path: '/api/shots',
      timeout: 3000,
    },
    (res) => {
      if (res.statusCode !== 200) {
        res.resume();
        return;
      }
      let buf = '';
      res.on('data', (c) => { buf += c; });
      res.on('end', () => {
        try {
          const doc = JSON.parse(buf);
          const list = Array.isArray(doc.shots) ? doc.shots : [];
          const glQSet = getGameLabQuarantineSet();
          for (const s of list.slice(-40)) {
            if (isQuarantinedKidsShot(s) || isQuarantinedGameLabShot(s, glQSet)) continue;
            ingestRawShot(s, { select: false, allowAutoSwitch: false, silent: true });
          }
          if (runtime.shots.length && !runtime.selectedShotId) {
            runtime.selectedShotId = runtime.shots[0].id;
          }
          notifyAll('state');
        } catch {
          // ignore malformed payload
        }
      });
    }
  );
  req.on('timeout', () => req.destroy());
  req.on('error', () => {});
}

function sanitizeHotkeys(list) {
  return list
    .filter((h) => h && typeof h === 'object' && typeof h.keys === 'string')
    .slice(0, 40)
    .map((h) => ({
      action: String(h.action || '').slice(0, 40),
      keys: String(h.keys).slice(0, 24),
      label: String(h.label || '').slice(0, 80),
      state: String(h.state || 'unknown').slice(0, 20),
    }));
}

function sanitizeReplayStatus(r) {
  if (!r || typeof r !== 'object') return null;
  const mode = r.mode === 'auto' || r.mode === 'off' ? r.mode : null;
  return { mode, enabled: r.enabled !== false && mode !== null };
}

// POST /api/replay on SimWatch: { auto: bool } (auto replay after each shot) or { action: 'show' } (last swing now).
function postReplayControl(body) {
  return new Promise((resolve) => {
    const text = JSON.stringify(body);
    const req = http.request(
      {
        hostname: SIMWATCH_HOST,
        port: runtime.settings.simwatchPort,
        path: '/api/replay',
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(text) },
        timeout: 2500,
      },
      (res) => {
        let data = '';
        res.on('data', (c) => { if (data.length < 65536) data += c; });
        res.on('end', () => {
          let doc = null;
          try { doc = JSON.parse(data); } catch { doc = null; }
          if (doc && doc.replay) runtime.replayStatus = sanitizeReplayStatus(doc.replay);
          notifyAll('state');
          resolve({ ok: res.statusCode === 200, status: res.statusCode, error: doc && doc.error, replay: runtime.replayStatus });
        });
      }
    );
    req.on('error', (err) => resolve({ ok: false, error: err.message }));
    req.on('timeout', () => { req.destroy(); resolve({ ok: false, error: 'SimWatch did not answer' }); });
    req.write(text);
    req.end();
  });
}

// Re-read SimWatch's hotkeys (registration finishes after the bridge connects, and config can change).
function refreshHotkeysFromBridge() {
  if (!runtime.bridgeConnected) return Promise.resolve(runtime.hotkeys);
  return new Promise((resolve) => {
    const req = http.get(
      { hostname: SIMWATCH_HOST, port: runtime.settings.simwatchPort, path: '/api/status', timeout: 1500 },
      (res) => {
        let buf = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { if (buf.length < 262144) buf += c; });
        res.on('end', () => {
          try {
            const doc = JSON.parse(buf);
            if (Array.isArray(doc.hotkeys)) runtime.hotkeys = sanitizeHotkeys(doc.hotkeys);
            if ('replay' in doc) runtime.replayStatus = sanitizeReplayStatus(doc.replay);
          } catch {
            // keep the cached list
          }
          resolve(runtime.hotkeys);
        });
      }
    );
    req.on('timeout', () => req.destroy());
    req.on('error', () => resolve(runtime.hotkeys));
  });
}

let rigActionsFetchedAt = 0;
let rigActionsFetchTimer = null;
let rigActionsAuthRetries = 0; // consecutive 401s that were re-tried on a timer (host may still be writing its token)
let rigActionsUnsupported = false; // host answered 404 to GET /api/actions (older host): stop asking until reconnect

function clearRigActionsTimer() {
  if (rigActionsFetchTimer) { clearTimeout(rigActionsFetchTimer); rigActionsFetchTimer = null; }
}

function broadcastRigActionProgress(evt) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    try { mainWindow.webContents.send('shotlab:rig-action-progress', evt); } catch { /* window closing */ }
  }
}

/** Small JSON request helper for the action endpoints. Resolves { status, doc } or { status: 0 } on network error. */
function rigActionRequest({ options, payload }) {
  return new Promise((resolve) => {
    let settled = false;
    const settle = (v) => { if (!settled) { settled = true; resolve(v); } };
    const req = http.request(options, (res) => {
      let raw = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { if (raw.length < 1_000_000) raw += c; });
      res.on('error', () => settle({ status: 0, doc: null }));
      res.on('end', () => {
        let doc = null;
        try { doc = raw ? JSON.parse(raw) : null; } catch { doc = null; }
        settle({ status: res.statusCode || 0, doc });
      });
    });
    req.on('error', () => settle({ status: 0, doc: null }));
    req.on('timeout', () => { settle({ status: 0, doc: null }); req.destroy(); });
    if (payload !== null && payload !== undefined) req.write(payload);
    req.end();
  });
}

/** Send an action request with the current token (re-reading the token file once on a 401). */
function rigActionCall(make) {
  return rigActionsLib.callWithTokenRetry(rigTokenSource, rigActionRequest, make);
}

/** Fetch the host's action list. Throttled; no-op without a token file or bridge. */
function refreshRigActions({ force = false } = {}) {
  if (!rigTokenSource.enabled || shuttingDown || !runtime.bridgeConnected) return;
  if (rigActionsUnsupported && !force) return;
  const wait = RIG_ACTIONS_MIN_INTERVAL_MS - (Date.now() - rigActionsFetchedAt);
  if (!force && wait > 0) {
    if (!rigActionsFetchTimer) {
      rigActionsFetchTimer = setTimeout(() => { rigActionsFetchTimer = null; refreshRigActions({ force: true }); }, wait);
    }
    return;
  }
  rigActionsFetchedAt = Date.now();
  rigActionCall((token) => rigActionsLib.buildActionRequest({ host: SIMWATCH_HOST, port: runtime.settings.simwatchPort, token })).then(({ status, doc }) => {
    if (!runtime.bridgeConnected) return;
    rigActionsUnsupported = status === 404;
    if (status === 401 && rigActionsAuthRetries < 5 && !rigActionsFetchTimer) {
      // The host may not have published its new token yet (it starts serving a moment before it writes it).
      rigActionsAuthRetries += 1;
      rigActionsFetchTimer = setTimeout(() => { rigActionsFetchTimer = null; refreshRigActions({ force: true }); }, 3000);
    } else if (status !== 401) {
      rigActionsAuthRetries = 0;
    }
    const next = status === 200 ? rigActionsLib.sanitizeActionList(doc) : [];
    const prev = JSON.stringify(runtime.rigActions);
    runtime.rigActions = next;
    if (JSON.stringify(next) !== prev) notifyAll('state');
  });
}

let rigViewFetchedAt = 0;
let rigViewFetchTimer = null;
let rigViewUnsupported = false; // host answered 404 to GET /api/rig (older host): stop asking until reconnect

function clearRigViewTimer() {
  if (rigViewFetchTimer) { clearTimeout(rigViewFetchTimer); rigViewFetchTimer = null; }
}

function setRigDoc(next) {
  const prev = JSON.stringify(runtime.rigDoc);
  runtime.rigDoc = next;
  if (JSON.stringify(next) !== prev) notifyAll('state');
}

/** Fetch the host's component view (GET /api/rig). Throttled like refreshRigActions; 404 => flat actions UI. */
function refreshRigView({ force = false } = {}) {
  if (!rigTokenSource.enabled || shuttingDown || !runtime.bridgeConnected) return;
  if (rigViewUnsupported && !force) return;
  const wait = RIG_ACTIONS_MIN_INTERVAL_MS - (Date.now() - rigViewFetchedAt);
  if (!force && wait > 0) {
    if (!rigViewFetchTimer) {
      rigViewFetchTimer = setTimeout(() => { rigViewFetchTimer = null; refreshRigView({ force: true }); }, wait);
    }
    return;
  }
  rigViewFetchedAt = Date.now();
  rigActionCall((token) => rigViewLib.buildRigRequest({ host: SIMWATCH_HOST, port: runtime.settings.simwatchPort, token })).then(({ status, doc }) => {
    if (!runtime.bridgeConnected) return;
    rigViewUnsupported = status === 404;
    if (status === 200) setRigDoc(rigViewLib.sanitizeRigDoc(doc));
    else if (status === 404) setRigDoc(null); // older host: flat actions UI. A transient failure keeps the last view.
  });
}

let bridgeDownTimer = null;

function handleBridgeDisconnect() {
  releaseGsproSwitchLock();
  const wasConnected = runtime.bridgeConnected;
  runtime.bridgeConnected = false;
  if (wasConnected || runtime.bridgeDownSince == null) {
    runtime.bridgeDownSince = Date.now();
    const nowMs = Date.now();
    if (wasConnected && !shuttingDown && companionStatus.shouldToastDrop({
      connectedAtMs: runtime.bridgeConnectedAt, nowMs, lastToastMs: runtime.lastDropToastAt,
    })) {
      runtime.lastDropToastAt = nowMs;
      runtime.bridgeDropNoticeSeq += 1;
    }
  }
  runtime.bridgeConnectedAt = null;
  // Re-render once the "down long enough" threshold passes (no other event fires while the bridge stays down).
  // Reconnect attempts call this repeatedly while the bridge stays down: keep the first timer (resetting it on every
  // failed attempt could postpone the re-render forever).
  if (!bridgeDownTimer) {
    const remaining = Math.max(0, companionStatus.DOWN_NOTICE_AFTER_MS - (Date.now() - runtime.bridgeDownSince));
    bridgeDownTimer = setTimeout(() => {
      bridgeDownTimer = null;
      if (!runtime.bridgeConnected && !shuttingDown) notifyAll('state');
    }, remaining + 500);
  }
  runtime.bridgeSource = null;
  runtime.bridgePipeline = null;
  runtime.rigHealth = null;
  runtime.rigActions = null;
  runtime.rigDoc = null;
  rigViewFetchedAt = 0;
  rigViewUnsupported = false;
  clearRigViewTimer();
  rigActionsFetchedAt = 0;
  rigActionsUnsupported = false;
  rigActionsAuthRetries = 0;
  clearRigActionsTimer();
  runtime.gsproClub = null;
  runtime.replayStatus = null;
  hasSyncedBridgeContext = false;
  bridgeWasKidsZone = false;
  bridgeWasGameLabArcade = false;
  if (!shuttingDown) {
    notifyAll('state');
    scheduleBridgeReconnect();
  }
}

function syncContextFromBridge(ctx, { allowClear = false } = {}) {
  if (!ctx || typeof ctx !== 'object') return false;
  if (ctx.session_id === 'kids_zone' || ctx.session_id === 'gamelab_arcade') return false;
  let changed = false;
  if ('feel_id' in ctx) {
    const nextFeel = sanitizeLocalFeelId(ctx.feel_id);
    if ((nextFeel || allowClear) && nextFeel !== runtime.settings.activeFeelId) {
      runtime.settings.activeFeelId = nextFeel;
      changed = true;
    }
  }
  if ('drill_id' in ctx) {
    const nextDrill = engine.sanitizeAdultDrillId(ctx.drill_id);
    if ((nextDrill || allowClear) && nextDrill !== runtime.settings.activeDrillId) {
      runtime.settings.activeDrillId = nextDrill;
      changed = true;
    }
  }
  if (changed) savePersistedState();
  return changed;
}

function connectToSimWatchBridge() {
  if (shuttingDown) return;
  if (bridgeRetryTimer) {
    clearTimeout(bridgeRetryTimer);
    bridgeRetryTimer = null;
  }
  if (bridgeReq) {
    try { bridgeReq.destroy(); } catch {}
    bridgeReq = null;
  }
  hasSyncedBridgeContext = false;
  bridgeWasKidsZone = false;
  bridgeWasGameLabArcade = false;

  // SimWatch writes an SSE heartbeat every 15s; if nothing arrives for 3 beats the socket is
  // half-open (bridge hung, sleep/resume, network stack reset) and we must reconnect ourselves.
  let idleTimer = null;
  const armIdleTimer = () => {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      console.warn('[ShotLab] SimWatch bridge SSE idle for 45s, reconnecting');
      try { req.destroy(); } catch {}
      onDrop();
    }, BRIDGE_IDLE_TIMEOUT_MS);
  };
  // Ignore end/close/error from a request we've already replaced or torn down, so one disconnect
  // never schedules more than one reconnect or flips a newer healthy connection offline.
  const onDrop = () => {
    if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; }
    if (bridgeReq !== req) return;
    bridgeReq = null;
    handleBridgeDisconnect();
  };

  const req = http.request(
    {
      hostname: SIMWATCH_HOST,
      port: runtime.settings.simwatchPort,
      path: '/api/events',
      method: 'GET',
      headers: { Accept: 'text/event-stream' },
    },
    (res) => {
      if (res.statusCode !== 200) {
        res.resume();
        onDrop();
        return;
      }
      armIdleTimer();

      runtime.bridgeConnected = true;
      runtime.bridgeEverConnected = true;
      runtime.bridgeDownSince = null;
      runtime.bridgeConnectedAt = Date.now();
      if (bridgeDownTimer) { clearTimeout(bridgeDownTimer); bridgeDownTimer = null; }
      hasSyncedBridgeContext = false;
      bridgeWasKidsZone = false;
      bridgeWasGameLabArcade = false;
      notifyAll('state');
      fetchTodaysShotsFromBridge();
      refreshHotkeysFromBridge().then(() => notifyAll('state'));
      refreshRigActions({ force: true });
      refreshRigView({ force: true });

      let buffer = '';
      let currentEvent = 'message';
      let currentData = [];

      const applyAdultBridgeContext = (ctx, defaultAllowClear) => {
        if (!ctx || typeof ctx !== 'object') return;
        hasSyncedBridgeContext = true;
        if (ctx.session_id === 'kids_zone') {
          bridgeWasKidsZone = true;
          return;
        }
        if (ctx.session_id === 'gamelab_arcade') {
          bridgeWasGameLabArcade = true;
          return;
        }
        if (bridgeWasKidsZone || bridgeWasGameLabArcade) {
          bridgeWasKidsZone = false;
          bridgeWasGameLabArcade = false;
          syncContextFromBridge(ctx, { allowClear: false });
          if (
            (runtime.settings.activeFeelId && !ctx.feel_id) ||
            (runtime.settings.activeDrillId && !ctx.drill_id)
          ) {
            pushContextToSimWatch({
              drillId: runtime.settings.activeDrillId || null,
              feelId: runtime.settings.activeFeelId || null,
            });
          }
          return;
        }
        syncContextFromBridge(ctx, { allowClear: defaultAllowClear });
      };

      const flushEvent = () => {
        const evt = currentEvent;
        currentEvent = 'message';
        if (!currentData.length) return;
        const payloadText = currentData.join('\n');
        currentData = [];
        try {
          const doc = JSON.parse(payloadText);
          if (evt === 'status') {
            runtime.bridgeSource = sanitizeBridgeSource(doc.source);
            if ('pipeline' in doc) {
              runtime.bridgePipeline = isPlainObj(doc.pipeline) ? doc.pipeline : null;
            }
            runtime.rigHealth = isPlainObj(doc.health) ? doc.health : null;
            if (Array.isArray(doc.hotkeys)) runtime.hotkeys = sanitizeHotkeys(doc.hotkeys);
            if ('current_club' in doc) {
              runtime.gsproClub = doc.current_club
                ? (engine.normalizeGsproClubCode(doc.current_club) || doc.current_club)
                : null;
            }
            if (runtime.kidsMode) {
              if (engine.shouldPushKidsContextOnStatus(true, doc.context)) {
                pushContextToSimWatch({ sessionId: 'kids_zone', drillId: 'kids-zone', feelId: null });
              }
            } else if (runtime.shotRoutingMode === 'gamelab_arcade') {
              if (doc.context?.session_id !== 'gamelab_arcade') {
                pushContextToSimWatch({ sessionId: 'gamelab_arcade', drillId: null, feelId: null });
              }
            } else if (doc.context && typeof doc.context === 'object') {
              applyAdultBridgeContext(doc.context, hasSyncedBridgeContext);
            }
            notifyAll('state');
            refreshRigActions();
            refreshRigView();
          } else if (evt === 'rig') {
            // Same payload as GET /api/rig: apply it directly, or re-fetch if it is unusable.
            const next = rigViewLib.sanitizeRigDoc(doc);
            if (next) { rigViewUnsupported = false; setRigDoc(next); } else refreshRigView({ force: true });
          } else if (evt === 'action') {
            const aevt = rigActionsLib.sanitizeActionEvent(doc);
            if (aevt) {
              runtime.rigActions = rigActionsLib.applyActionEvent(runtime.rigActions, aevt);
              broadcastRigActionProgress(aevt);
              notifyAll('state');
              if (aevt.state === 'done' || aevt.state === 'error') refreshRigActions();
              refreshRigView();
            }
          } else if (evt === 'context') {
            if (!runtime.kidsMode && runtime.shotRoutingMode !== 'gamelab_arcade') {
              const ctx = (doc && doc.context && typeof doc.context === 'object') ? doc.context : doc;
              applyAdultBridgeContext(ctx, true);
            }
            notifyAll('state');
          } else if (evt === 'clip') {
            if (runtime.kidsMode || isQuarantinedKidsShot(doc) || runtime.shotRoutingMode === 'gamelab_arcade' || isQuarantinedGameLabShot(doc, getGameLabQuarantineSet())) return;
            if (doc && doc.ts && doc.clip) {
              if (swingDb) {
                try {
                  swingDb.updateClipByTs(doc.ts, doc.clip);
                } catch {
                  // ignore DB update errors
                }
              }
              const { dtl, fo } = engine.deriveSiblingClips(doc.clip);
              for (const shot of runtime.shots) {
                if (shot.ts === doc.ts) {
                  if (dtl) shot.clipDtl = dtl;
                  if (fo) shot.clipFo = fo;
                  if (shot.raw && typeof shot.raw === 'object') {
                    shot.raw.clip = doc.clip;
                  }
                }
              }
              notifyAll('state');
            }
          } else if (evt === 'replay' && doc && doc.action === 'mode') {
            runtime.replayStatus = sanitizeReplayStatus({ mode: doc.mode, enabled: true });
            notifyAll('state');
          } else if (evt === 'proxy' || evt === 'replay' || evt === 'phases') {
            shotVideo.handleBridgeEvent(evt, doc);
          } else if (evt === 'health') {
            runtime.rigHealth = (doc && typeof doc === 'object') ? doc : null;
            notifyAll('state');
          } else if (evt === 'club') {
            runtime.gsproClub = doc.club
              ? (engine.normalizeGsproClubCode(doc.club) || doc.club)
              : null;
            // Each I/K press makes GSPro report the club it passed through; only the target club means done.
            if (gsproSwitchLock && runtime.gsproClub === gsproSwitchLock.target) releaseGsproSwitchLock();
            notifyAll('state');
          } else if (evt === 'shot') {
            routeIncomingShot(doc);
          }
        } catch {
          // ignore non-JSON comments/heartbeats
        }
      };

      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        armIdleTimer();
        buffer += chunk;
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (line === '') {
            flushEvent();
          } else if (line.startsWith('event:')) {
            currentEvent = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            currentData.push(line.slice(5).trim());
          }
        }
      });

      res.on('end', onDrop);
      res.on('close', onDrop);
      res.on('error', onDrop);
    }
  );

  req.on('error', onDrop);
  req.end();
  bridgeReq = req;
}

function scheduleBridgeReconnect() {
  if (shuttingDown || bridgeRetryTimer) return;
  bridgeRetryTimer = setTimeout(() => {
    bridgeRetryTimer = null;
    connectToSimWatchBridge();
  }, 4000);
}

// --------------------------------------------------------------------------- Local OBS HTTP + SSE server

function serveStaticFile(res, baseDir, relPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(relPath);
  } catch {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }
  const resolvedBase = path.resolve(baseDir);
  const fullPath = path.resolve(resolvedBase, decoded);
  const rel = path.relative(resolvedBase, fullPath);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  const check = checkRealpathContainment(resolvedBase, fullPath);
  if (!check.ok) {
    res.writeHead(check.notFound ? 404 : 403);
    res.end(check.notFound ? 'Not Found' : 'Forbidden');
    return;
  }
  fs.readFile(check.realPath, (err, content) => {
    if (err) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    const ext = path.extname(check.realPath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(content);
  });
}

function serveMediaFile(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405);
    res.end('Method Not Allowed');
    return;
  }
  const rawParts = pathname.slice('/media/'.length).split('/').filter(Boolean);
  if (rawParts.length < 2 || rawParts.length > 3) {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }
  const segments = [];
  for (const part of rawParts) {
    let dec;
    try {
      dec = decodeURIComponent(part);
    } catch {
      res.writeHead(400);
      res.end('Bad Request');
      return;
    }
    if (!dec || dec === '.' || dec === '..' || dec.includes('/') || dec.includes('\\')) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    segments.push(dec);
  }

  const sessionDate = segments[0];
  if (!SESSION_DATE_RE.test(sessionDate)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (segments.length === 3 && !/^(DTL|FO|proxy|phases)$/i.test(segments[1])) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  const fileName = segments[segments.length - 1];
  const ext = path.extname(fileName).toLowerCase();
  // <date>/phases/ holds SimWatch's P-position stills (JPEG only); everything else is video.
  const isPhases = segments.length === 3 && segments[1].toLowerCase() === 'phases';
  const contentType = isPhases ? IMAGE_MIME_TYPES[ext] : VIDEO_MIME_TYPES[ext];
  if (!contentType) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  const resolvedBase = path.resolve(SESSIONS_DIR);
  const fullPath = path.resolve(resolvedBase, ...segments);
  const rel = path.relative(resolvedBase, fullPath);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  const check = checkRealpathContainment(resolvedBase, fullPath);
  if (!check.ok) {
    res.writeHead(check.notFound ? 404 : 403);
    res.end(check.notFound ? 'Not Found' : 'Forbidden');
    return;
  }

  fs.stat(check.realPath, (err, stat) => {
    if (err || !stat || !stat.isFile()) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    const fileSize = stat.size;
    const rangeHeader = req.headers.range;

    // Ignore multi-range requests and fall through to 200 OK (RFC 9110 §14.2)
    if (rangeHeader && !String(rangeHeader).includes(',')) {
      const m = /^bytes=(\d*)-(\d*)$/i.exec(String(rangeHeader).trim());
      if (!m || (m[1] === '' && m[2] === '') || fileSize === 0) {
        res.writeHead(416, { 'Content-Range': `bytes */${fileSize}` });
        res.end();
        return;
      }
      let start;
      let end;
      if (m[1] === '' && m[2] !== '') {
        const suffix = Number.parseInt(m[2], 10);
        start = Math.max(0, fileSize - suffix);
        end = fileSize - 1;
      } else {
        start = m[1] ? Number.parseInt(m[1], 10) : 0;
        end = m[2] ? Math.min(Number.parseInt(m[2], 10), fileSize - 1) : fileSize - 1;
      }
      if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= fileSize || start > end) {
        res.writeHead(416, { 'Content-Range': `bytes */${fileSize}` });
        res.end();
        return;
      }

      const chunkSize = end - start + 1;
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': contentType,
        'Cache-Control': 'no-cache',
      });
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      const stream = fs.createReadStream(check.realPath, { start, end });
      stream.on('error', () => {
        if (!res.headersSent) {
          res.writeHead(500);
          res.end();
        } else {
          res.destroy();
        }
      });
      res.on('close', () => {
        if (!stream.destroyed) stream.destroy();
      });
      stream.pipe(res);
      return;
    }

    res.writeHead(200, {
      'Accept-Ranges': 'bytes',
      'Content-Length': fileSize,
      'Content-Type': contentType,
      'Cache-Control': 'no-cache',
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    const stream = fs.createReadStream(check.realPath);
    stream.on('error', () => {
      if (!res.headersSent) {
        res.writeHead(500);
        res.end();
      } else {
        res.destroy();
      }
    });
    res.on('close', () => {
      if (!stream.destroyed) stream.destroy();
    });
    stream.pipe(res);
  });
}

function startObsHttpServer() {
  const obsDir = path.join(__dirname, 'obs');
  const rendererDir = path.join(__dirname, 'renderer');

  obsServer = http.createServer((req, res) => {
    // DNS rebinding guard: allow only loopback Host headers matching our port (or empty)
    if (!isValidLoopbackHost(req.headers.host, runtime.settings.obsPort)) {
      res.writeHead(421, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Misdirected Request');
      return;
    }

    let urlObj;
    try {
      urlObj = new URL(req.url || '/', `http://127.0.0.1:${runtime.settings.obsPort}`);
    } catch {
      res.writeHead(400);
      res.end('Bad Request');
      return;
    }
    const pathname = urlObj.pathname;

    // Restrict CORS to local loopback origins only (OBS Browser Source is same-origin on 127.0.0.1)
    const origin = req.headers.origin;
    if (origin && /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    if (pathname === '/api/health') {
      // Liveness probe for SimWatch's ShotLab supervisor (and `simwatch.py doctor`).
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({
        app: 'shotlab',
        version: app.getVersion(),
        pid: process.pid,
        uptimeSec: Math.round(process.uptime()),
        bridgeConnected: runtime.bridgeConnected,
        sourceOk: Boolean(runtime.bridgeSource && runtime.bridgeSource.ok),
        obsClients: sseClients.size,
        shots: runtime.shots.length,
        replay: { ...shotVideo.healthBlock(), render: replayOverlay ? replayOverlay.renderState() : null },
      }));
      return;
    }

    if (pathname === '/api/ingest/shot') {
      handleIngestShotRequest(req, res);
      return;
    }

    if (pathname === '/api/state') {
      const obsPayload = buildObsPayload(getSnapshot());
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(obsPayload));
      return;
    }

    if (pathname === '/api/events') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      });
      sseClients.add(res);
      const obsPayload = buildObsPayload(getSnapshot());
      res.write(`event: state\ndata: ${JSON.stringify(obsPayload)}\n\n`);

      const cleanup = () => {
        clearInterval(hb);
        sseClients.delete(res);
      };

      const hb = setInterval(() => {
        try {
          res.write(': heartbeat\n\n');
        } catch {
          cleanup();
        }
      }, 15000);

      req.on('close', cleanup);
      res.on('close', cleanup);
      res.on('error', cleanup);
      return;
    }

    if (pathname.startsWith('/media/')) {
      serveMediaFile(req, res, pathname);
      return;
    }

    if (pathname.startsWith('/refmedia/')) {
      // Reference proxies for compare replays (Swings/Pros, My-Go-To, Sessions only)
      const hit = shotVideo.resolveRefMedia(pathname);
      if (!hit.ok) {
        res.writeHead(hit.status);
        res.end();
        return;
      }
      shotVideo.streamVideoFile(req, res, hit.fullPath);
      return;
    }

    if (pathname === '/' || pathname === '/obs' || pathname === '/obs/') {
      serveStaticFile(res, obsDir, 'overlay.html');
      return;
    }
    if (pathname.startsWith('/obs/')) {
      serveStaticFile(res, obsDir, pathname.slice(5));
      return;
    }
    if (pathname === '/svg.js') {
      serveStaticFile(res, rendererDir, 'svg.js');
      return;
    }

    res.writeHead(404);
    res.end('Not Found');
  });

  obsServer.on('error', (err) => {
    runtime.obsServerError = `OBS server failed on :${runtime.settings.obsPort} (${err.code || err.message})`;
    console.warn(`[ShotLab] ${runtime.obsServerError}`);
    notifyAll('state');
  });

  obsServer.listen(runtime.settings.obsPort, '127.0.0.1', () => {
    runtime.obsServerError = null;
    console.log(`[ShotLab] OBS Browser Source server listening at http://127.0.0.1:${runtime.settings.obsPort}/obs/overlay.html`);
  });
}

// --------------------------------------------------------------------------- FSX CSV import & watch

function stopCsvWatcher() {
  if (runtime.csvDebounceTimer) {
    clearTimeout(runtime.csvDebounceTimer);
    runtime.csvDebounceTimer = null;
  }
  if (runtime.csvWatcher) {
    try { runtime.csvWatcher.close(); } catch {}
    runtime.csvWatcher = null;
  }
  runtime.watchedCsvPath = null;
  runtime.lastCsvSingleFingerprint = null;
}

/** A row just added to the watched CSV. It has no time of its own: it was hit now. */
function routeCsvRow(row, opts) {
  claimStartRoute(row, Date.now());
  if (runtime.kidsMode || isQuarantinedKidsShot(row) || isInKidsWindow(runtime.kidsState?.windows, Date.now())) handleKidsCsvRow(row);
  else if (runtime.shotRoutingMode === 'gamelab_arcade') handleGameLabArcadeShot(row);
  else ingestRawShot(row, opts);
}

function importFsxCsvFile(filePath, watch = false) {
  const text = fs.readFileSync(filePath, 'utf8');
  const parsed = engine.parseFsxCsv(text);
  const kidsRows = new Set(runtime.kidsState?.csvPrints || []);
  for (const s of parsed) {
    if (kidsRows.has(csvPrint(s))) continue;
    ingestRawShot(s, { select: true, allowAutoSwitch: false, silent: true });
  }
  runtime.lastCsvLineCount = parsed.length;
  runtime.lastCsvSingleFingerprint = parsed.length === 1 ? csvPrint(parsed[0]) : null;
  notifyAll('state');

  if (watch) {
    stopCsvWatcher();
    runtime.watchedCsvPath = filePath;
    runtime.lastCsvSingleFingerprint = parsed.length === 1 ? csvPrint(parsed[0]) : null;
    const watchDir = path.dirname(filePath);
    const targetName = path.basename(filePath).toLowerCase();

    runtime.csvWatcher = fs.watch(watchDir, (_eventType, filename) => {
      if (filename && String(filename).toLowerCase() !== targetName) return;
      if (runtime.csvDebounceTimer) clearTimeout(runtime.csvDebounceTimer);
      runtime.csvDebounceTimer = setTimeout(() => {
        runtime.csvDebounceTimer = null;
        try {
          if (!fs.existsSync(filePath)) return;
          const fresh = engine.parseFsxCsv(fs.readFileSync(filePath, 'utf8'));
          if (fresh.length === 0) {
            runtime.lastCsvLineCount = 0;
            return;
          }
          if (fresh.length > runtime.lastCsvLineCount) {
            const added = fresh.slice(runtime.lastCsvLineCount);
            for (let i = 0; i < added.length; i += 1) {
              routeCsvRow(added[i], { select: true, allowAutoSwitch: false, silent: i < added.length - 1 });
            }
          } else if (fresh.length === 1) {
            // FSX 2020 LastShot.csv overwrites with a single row every strike; fingerprint to avoid dupes
            const fp = csvPrint(fresh[0]);
            if (fp !== runtime.lastCsvSingleFingerprint) {
              runtime.lastCsvSingleFingerprint = fp;
              routeCsvRow(fresh[0], { select: true, allowAutoSwitch: false });
            }
          } else if (fresh.length < runtime.lastCsvLineCount) {
            // File was truncated / rotated into a new session
            routeCsvRow(fresh[fresh.length - 1], { select: true, allowAutoSwitch: false });
          }
          runtime.lastCsvLineCount = fresh.length;
        } catch {
          // file may be mid-write
        }
      }, 300);
    });
    runtime.csvWatcher.on('error', (err) => {
      console.warn('[ShotLab] CSV watcher error:', err.message);
      stopCsvWatcher();
      notifyAll('state');
    });
    notifyAll('state');
  }
  return parsed.length;
}

/** Switch Kids Zone on or off; off goes back to whatever was routing shots before. */
function applyKidsMode(next) {
  if (next) {
    if (!runtime.kidsMode && runtime.shotRoutingMode !== 'kids') {
      runtime.preKidsRoutingMode = VALID_SHOT_ROUTING_MODES.has(runtime.shotRoutingMode) ? runtime.shotRoutingMode : 'practice';
    }
    setKidsFlag(true);
    runtime.shotRoutingMode = 'kids';
    pushContextToSimWatch({ sessionId: 'kids_zone', drillId: 'kids-zone', feelId: null });
  } else {
    const prevMode = (runtime.preKidsRoutingMode && VALID_SHOT_ROUTING_MODES.has(runtime.preKidsRoutingMode) && runtime.preKidsRoutingMode !== 'kids')
      ? runtime.preKidsRoutingMode
      : 'practice';
    runtime.preKidsRoutingMode = 'practice';
    setKidsFlag(false);
    runtime.shotRoutingMode = runtime.shotRoutingMode === 'kids' ? prevMode : runtime.shotRoutingMode;
    if (runtime.shotRoutingMode === 'gamelab_arcade') {
      pushContextToSimWatch({ sessionId: 'gamelab_arcade', drillId: null, feelId: null });
    } else {
      pushContextToSimWatch({
        sessionId: null,
        drillId: runtime.settings.activeDrillId || null,
        feelId: runtime.settings.activeFeelId || null,
      });
    }
  }
  notifyAll('state');
  return {
    ok: true,
    kidsMode: runtime.kidsMode,
    shotRoutingMode: runtime.shotRoutingMode,
    kidsState: publicKidsState(),
  };
}

// --------------------------------------------------------------------------- ShotLab v2 helpers

function findShotById(shotId) {
  if (!shotId || typeof shotId !== 'string') return null;
  const inMem = runtime.shots.find((s) => s.id === shotId);
  if (inMem) return inMem;
  if (!swingDb) return null;
  try {
    if (typeof swingDb.getShotById === 'function') {
      return swingDb.getShotById(shotId) || null;
    }
    if (typeof swingDb._queryShots === 'function') {
      const rows = swingDb._queryShots({ limit: 5000 });
      return rows.find((r) => r && r.id === shotId) || null;
    }
  } catch {
    return null;
  }
  return null;
}

function formatVideoCompareItem(item) {
  if (!item) return null;
  const isAnalyzed = Boolean(item.metrics && item.activeClub);
  const ts = item.ts || null;
  const sessionDate = item.session_date || (ts ? String(ts).slice(0, 10) : null);
  const clipDtl = isAnalyzed ? (item.clipDtl || null) : (item.clip_dtl || null);
  const clipFo = isAnalyzed ? (item.clipFo || null) : (item.clip_fo || null);
  const carryYds = isAnalyzed
    ? (item.metrics?.effectiveCarry ?? item.flight?.carryYds ?? null)
    : (item.carry_yds ?? null);
  const vla = isAnalyzed ? (item.metrics?.vla ?? null) : (item.vla ?? null);
  const backSpin = isAnalyzed ? (item.metrics?.backSpin ?? item.metrics?.totalSpin ?? null) : (item.back_spin ?? item.total_spin ?? null);
  let tags = null;
  if (isAnalyzed && item.tags && typeof item.tags === 'object') {
    tags = sanitizeShotTags(item.tags);
  } else if (item.tags_json) {
    tags = parseShotTags(item.tags_json);
  }
  let autoContactTag = null;
  const itemPracticeMode = isAnalyzed ? item.practiceMode : item.practice_mode;
  if (
    itemPracticeMode !== 'almost' &&
    typeof carryYds === 'number' &&
    Number.isFinite(carryYds) &&
    carryYds >= 10 &&
    carryYds <= 105 &&
    typeof engine.analyzeShortGameShot === 'function'
  ) {
    const sg = engine.analyzeShortGameShot(
      {
        activeClub: isAnalyzed ? item.activeClub : item.club,
        metrics: { effectiveCarry: carryYds, vla, backSpin, smash: isAnalyzed ? item.metrics?.smash : item.smash, hla: isAnalyzed ? item.metrics?.hla : item.hla },
      },
      { matType: runtime.settings.studio?.matType || 'fiberbuilt' }
    );
    if (sg.matFatLikely) autoContactTag = 'mat_fat';
    else if (sg.crispNipper) autoContactTag = 'crisp_nipper';
    else if (sg.window === 'thin_skull') autoContactTag = 'thin_skull';
  }
  const effectiveContactTag = tags?.contactTag || autoContactTag || null;
  return {
    id: item.id,
    ts,
    sessionDate,
    club: isAnalyzed ? item.activeClub : item.club,
    score: isAnalyzed ? (item.scorecard?.score ?? null) : (item.score ?? null),
    carryYds,
    ballSpeed: isAnalyzed ? (item.metrics?.ballSpeed ?? null) : (item.ball_speed ?? null),
    clubSpeed: isAnalyzed ? (item.metrics?.clubSpeed ?? null) : (item.club_speed ?? null),
    smash: isAnalyzed ? (item.metrics?.smash ?? null) : (item.smash ?? null),
    vla,
    backSpin,
    path: isAnalyzed ? (item.metrics?.path ?? null) : (item.path ?? null),
    aoa: isAnalyzed ? (item.metrics?.aoa ?? null) : (item.aoa ?? null),
    estShaftLean: isAnalyzed
      ? (item.delivery?.estShaftLean ?? item.metrics?.estShaftLean ?? null)
      : (item.est_shaft_lean ?? null),
    shotShape: isAnalyzed ? (item.shotShape?.name ?? null) : (item.shot_shape ?? null),
    deliveryName: isAnalyzed ? (item.delivery?.name ?? null) : (item.delivery_name ?? null),
    sgShot: isAnalyzed ? (item.strokesGained?.sg ?? null) : (item.sg_shot ?? null),
    shotType: (isAnalyzed ? item.shotType : item.shot_type) ?? null,
    isGoTo: isAnalyzed ? Boolean(item.isGoTo) : Boolean(item.is_goto),
    tags,
    autoContactTag,
    effectiveContactTag,
    clipDtl,
    clipFo,
    // Prefer browser-playable H.264 proxies (slow motion baked in); fall back to the original clips.
    ...(shotVideo.videoCompareUrls(item) || {
      dtlUrl: resolveClipMediaUrl(sessionDate, clipDtl),
      foUrl: resolveClipMediaUrl(sessionDate, clipFo),
    }),
  };
}

function clubToGoToCategory(clubCode) {
  const code = String(clubCode || '').toUpperCase();
  if (code === 'DR' || code === '3W' || code === '5W') return 'Driver';
  if (code === 'PW' || code === 'GW' || code === 'SW' || code === 'LW') return 'Wedge';
  return 'Iron';
}

function fmtSigned(v, digits = 2) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return '—';
  return `${v >= 0 ? '+' : ''}${v.toFixed(digits)}`;
}

function fmtVal(v, suffix = '', digits = 1) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return '—';
  return `${digits === 0 ? Math.round(v) : v.toFixed(digits)}${suffix}`;
}

function buildCoachingDebriefMarkdown({ club = 'ALL', days = 30 } = {}) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const snap = getSnapshot();
  const dbSummary = snap.dbSummary || { totalShots: 0, totalSessions: 0, clubsTracked: 0, firstDate: null, lastDate: null, clipsLinked: 0 };
  const ss = snap.sessionStats || { count: 0, avgScore: null, avgCarry: null, avgSmash: null, totalSg: null, avgSg: null };

  const patterns = swingDb
    ? swingDb.getClubPatterns({ club, mode: 'real', days })
    : engine.computeDispersionStats([], { club });
  const feelComparison = swingDb
    ? swingDb.getFeelComparison({ club, mode: 'real', days }).map((f) => ({
        ...f,
        label: f.feelId ? resolveFeelLabel(f.feelId) : f.label,
      }))
    : [];
  const bagDays = days === null ? null : Math.max(days, 180);
  const bagClubs = swingDb ? swingDb.getBagGapping({ mode: 'real', days: bagDays }) : [];

  const windowLabel = days === null ? '**All Time**' : `Last **${days} days**`;
  const emptyWindow = days === null ? 'all time' : `the last ${days} days`;

  const lines = [];
  lines.push(`# ShotLab Coaching Debrief — ${todayStr}`);
  lines.push('');
  lines.push(`- **Filter:** Club \`${club}\` · ${windowLabel} (Real-Ball shots)`);
  lines.push(`- **Profile:** Tier \`${snap.settings.tierId}\` · Handedness \`${snap.settings.handedness}\` · Mode \`${snap.settings.practiceMode}\` · Active Feel: ${resolveFeelLabel(snap.settings.activeFeelId) || 'None'}`);
  lines.push('');

  lines.push('## 1. Database & Current Session Summary');
  lines.push('');
  lines.push(`- **Swing DB:** ${dbSummary.totalShots} shots across ${dbSummary.totalSessions} session(s), ${dbSummary.clubsTracked} club(s) tracked, ${dbSummary.clipsLinked} video clip(s) linked (${dbSummary.firstDate || '—'} to ${dbSummary.lastDate || '—'})`);
  lines.push(`- **Live Session:** ${ss.count} shot(s) · Avg Score **${fmtVal(ss.avgScore, '', 0)}** · Avg Carry **${fmtVal(ss.avgCarry, ' yds', 1)}** · Avg Smash **${fmtVal(ss.avgSmash, '', 2)}** · Session SG **${fmtSigned(ss.totalSg, 2)}** (${fmtSigned(ss.avgSg, 2)}/shot)`);
  lines.push('');

  lines.push(`## 2. Strokes Gained, 2D Dispersion & DECADE Aim (${club})`);
  lines.push('');
  if (patterns && patterns.n > 0) {
    const e80 = patterns.ellipse80;
    const av = patterns.averages || {};
    lines.push(`- **Sample Size:** ${patterns.n} shots · Avg Score **${fmtVal(patterns.avgScore, '', 0)}** · Total SG **${fmtSigned(patterns.totalSg, 2)}** · Avg SG **${fmtSigned(patterns.avgSg, 2)}/shot**`);
    lines.push(`- **Carry / Offline:** Mean Carry **${fmtVal(patterns.meanCarry, ' yds', 1)}** (σ ${fmtVal(patterns.stdCarry, 'y', 1)}) · Mean Offline **${fmtSigned(patterns.meanOffline, 1)} yds** (σ ${fmtVal(patterns.stdOffline, 'y', 1)})`);
    if (e80) {
      lines.push(`- **80% Dispersion Cone:** **${e80.widthYds}y wide × ${e80.depthYds}y deep**`);
    }
    lines.push(`- **Key Averages:** Ball Speed ${fmtVal(av.ballSpeed, ' mph', 1)} · Club Speed ${fmtVal(av.clubSpeed, ' mph', 1)} · Smash ${fmtVal(av.smash, '', 2)} · VLA ${fmtVal(av.vla, '°', 1)} · Backspin ${fmtVal(av.backSpin, ' rpm', 0)} · Path ${fmtSigned(av.path, 1)}° · AoA ${fmtSigned(av.aoa, 1)}° · Est. Shaft Lean ${fmtVal(av.estShaftLean, '°', 1)}`);
    lines.push(`- **DECADE Aim Advice:** ${patterns.decadeAdvice}`);
  } else {
    lines.push(`_No real-ball shots recorded in ${emptyWindow} for \`${club}\`._`);
  }
  lines.push('');

  lines.push('## 3. Root-Cause Delivery Fault Leaks');
  lines.push('');
  if (patterns && Array.isArray(patterns.faultLeaks) && patterns.faultLeaks.length) {
    lines.push('| Delivery Pattern | Count | Share | Total SG | Avg SG | Avg Lost Carry |');
    lines.push('|---|---:|---:|---:|---:|---:|');
    for (const f of patterns.faultLeaks) {
      lines.push(`| ${f.deliveryName} | ${f.count} | ${f.pct}% | ${fmtSigned(f.totalSg, 2)} | ${fmtSigned(f.avgSg, 2)} | ${fmtVal(f.avgLostYds, ' yds', 1)} |`);
    }
  } else {
    lines.push('_Not enough delivery data yet._');
  }
  lines.push('');

  lines.push('## 4. Active Feel A/B Verdicts');
  lines.push('');
  if (feelComparison.length) {
    lines.push('| Feel | Shots | Avg Score | Avg SG | Avg Smash | Avg Carry | 80% Width | Fault % |');
    lines.push('|---|---:|---:|---:|---:|---:|---:|---:|');
    for (const f of feelComparison) {
      lines.push(`| ${f.label} | ${f.n} | ${fmtVal(f.avgScore, '', 0)} | ${fmtSigned(f.avgSg, 2)} | ${fmtVal(f.avgSmash, '', 2)} | ${fmtVal(f.avgCarry, 'y', 1)} | ${fmtVal(f.width80Yds, 'y', 1)} | ${f.faultPct}% |`);
    }
  } else {
    lines.push('_Tag shots with an Active Feel to unlock head-to-head feel verdicts._');
  }
  lines.push('');

  lines.push('## 5. Bag Gapping & Stopping Power');
  lines.push('');
  const populated = bagClubs.filter((c) => c.n > 0);
  if (populated.length) {
    const alerts = populated.filter((c) => c.gapAlert);
    if (alerts.length) {
      lines.push('**Gapping Alerts:**');
      for (const a of alerts) {
        lines.push(`- **${a.club} (${a.label}):** ${a.gapAlert}`);
      }
      lines.push('');
    }
    lines.push('| Club | Shots | Carry | Total | Gap to Next | Descent | Stopping Power | 80% Width | Avg SG |');
    lines.push('|---|---:|---:|---:|---:|---:|---|---:|---:|');
    for (const c of populated) {
      lines.push(`| ${c.club} | ${c.n} | ${fmtVal(c.avgCarry, 'y', 1)} | ${fmtVal(c.avgTotal, 'y', 1)} | ${c.gapToNextYds !== null ? `${c.gapToNextYds}y` : '—'} | ${fmtVal(c.avgDescent, '°', 1)} | ${c.stoppingPower} | ${fmtVal(c.width80Yds, 'y', 1)} | ${fmtSigned(c.avgSg, 2)} |`);
    }
  } else {
    lines.push('_No club gapping data recorded yet._');
  }
  lines.push('');

  const flowLogs = Array.isArray(snap.settings?.studio?.flowLogs) ? snap.settings.studio.flowLogs : [];
  if (flowLogs.length) {
    const primed = flowLogs.filter((l) => l.warmupDone);
    const cold = flowLogs.filter((l) => !l.warmupDone);
    const avgOf = (arr, k, d = 1, signed = false) => {
      const vals = arr.map((x) => x[k]).filter((v) => typeof v === 'number' && Number.isFinite(v));
      if (!vals.length) return '—';
      const m = vals.reduce((a, b) => a + b, 0) / vals.length;
      const numStr = d === 0 ? String(Math.round(m)) : m.toFixed(d);
      return signed && m > 0 ? `+${numStr}` : numStr;
    };
    const warmRate = Math.round((primed.length / flowLogs.length) * 100);
    lines.push('## 6. Mental Readiness & Flow Summary');
    lines.push('');
    lines.push(`- **Check-Ins Logged:** ${flowLogs.length} · **Mind Warmup Completion:** ${warmRate}% (${primed.length}/${flowLogs.length}) · **Avg Flow:** ${avgOf(flowLogs, 'flowRating', 1)}/5 · **Avg Process:** ${avgOf(flowLogs, 'processRating', 1)}/5`);
    if (primed.length && cold.length) {
      lines.push(`- **Warmed-Up vs. Cold:** Primed Avg Score **${avgOf(primed, 'avgScore', 0)}** (Avg SG ${avgOf(primed, 'avgSg', 2, true)}) vs. Cold Avg Score **${avgOf(cold, 'avgScore', 0)}** (Avg SG ${avgOf(cold, 'avgSg', 2, true)})`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

// --------------------------------------------------------------------------- IPC handlers

function setupIpc() {
  ipcMain.handle('shotlab:get-state', () => getSnapshot());
  shotVideo.registerIpc(ipcMain);

  ipcMain.handle('shotlab:select-shot', (_e, shotId) => {
    if (typeof shotId !== 'string') return false;
    runtime.selectedShotId = shotId;
    notifyAll('state');
    return true;
  });

  ipcMain.handle('shotlab:clear-session', () => {
    runtime.shots = [];
    runtime.selectedShotId = null;
    notifyAll('state');
    return getSnapshot();
  });

  ipcMain.handle('shotlab:fire-demo', (_e, archetypeId) => {
    runtime.demoCounter += 1;
    const raw = makeDemoShot(archetypeId || null, runtime.demoCounter, true);
    if (runtime.shotRoutingMode === 'gamelab_arcade') {
      return handleGameLabArcadeShot(raw);
    }
    return ingestRawShot(raw, { select: true, allowAutoSwitch: false, isDemo: true });
  });

  ipcMain.handle('shotlab:confirm-club', (_e, payload = {}) => {
    const { shotId, actualClub } = payload || {};
    const normClub = engine.normalizeClubCode(actualClub);
    if (!normClub) return { ok: false, reason: 'invalid_club' };

    const idx = runtime.shots.findIndex((s) => s.id === shotId);
    if (idx < 0) {
      const dbRow = (swingDb && typeof swingDb.getShotById === 'function' && typeof shotId === 'string')
        ? swingDb.getShotById(shotId, { includeDeleted: false })
        : null;
      if (!dbRow) return { ok: false, reason: 'shot_not_found' };
      if (dbRow.confirmed_club === normClub) {
        return {
          ok: true,
          alreadyConfirmed: true,
          fromDb: true,
          club: normClub,
          shotId,
          calibrationStats: engine.getCalibrationStats(runtime.calibration),
        };
      }
      const raw = rawFromDbRow(dbRow);
      const reanalyzed = reanalyzeDbRowWithClub(dbRow, normClub);
      if (!reanalyzed) {
        return { ok: false, reason: 'reanalyze_failed', shotId };
      }
      if (!dbRow.confirmed_club && raw) {
        runtime.calibration = engine.recordConfirmation(
          runtime.calibration,
          raw,
          normClub,
          { predictedClub: dbRow.predicted_club, confidencePct: dbRow.confidence },
          { typed: { shotType: dbRow.shot_type, source: dbRow.shot_type_source } } // a shot marked short does not train
        );
        savePersistedState();
      }
      if (swingDb) {
        try {
          swingDb.upsertShot(reanalyzed, {
            clip: reanalyzed.clipDtl,
            clipDtl: reanalyzed.clipDtl,
            clipFo: reanalyzed.clipFo,
            isGoTo: Boolean(reanalyzed.isGoTo),
            tags: reanalyzed.tags || undefined,
            feelId: reanalyzed.feelId,
            drillId: reanalyzed.drillId,
            sessionId: reanalyzed.sessionId || null,
          });
        } catch (err) {
          console.warn('[ShotLab] Failed to update DB shot club:', err.message);
        }
      }
      notifyAll('state');
      return {
        ok: true,
        fromDb: true,
        club: normClub,
        shotId,
        calibrationStats: engine.getCalibrationStats(runtime.calibration),
      };
    }
    const shot = runtime.shots[idx];

    // Prevent double-counting if user clicks Confirm repeatedly on the same shot
    // The one exception: a shot that trained nothing and was since set to Full may be confirmed again.
    const retrain = !shot.calibrationRecorded && shot.shotTypeSource === 'user' && shot.shotType === 'full';
    if (shot.confirmedClub === normClub && !retrain) {
      return {
        ok: true,
        alreadyConfirmed: true,
        club: normClub,
        shotId,
        isDemoPreview: Boolean(shot.isDemo || shot.isPreviewSeed),
        calibrationStats: engine.getCalibrationStats(runtime.calibration),
      };
    }

    const isDemoShot = Boolean(shot.isDemo || shot.isPreviewSeed);
    let recordedNow = false;
    // Re-analyze this shot with the confirmed club so all R/Y/G targets, dynamic loft, and miss-hit math match!
    const recentClubs = isDemoShot
      ? []
      : runtime.shots
          .slice(idx + 1)
          .filter((s) => !s.isDemo && !s.isPreviewSeed && s.activeClub)
          .slice(0, 6)
          .map((s) => s.activeClub);
    const updatedRaw = { ...shot.raw, confirmed_club: normClub };
    const analyzeConfirmed = () => engine.analyzeShot(updatedRaw, {
      calibration: runtime.calibration,
      tierId: runtime.settings.tierId,
      handedness: runtime.settings.handedness,
      altitudeFt: flightAltitudeFt(),
      rollGround: runtime.settings.rollGround,
      clubOverride: normClub,
      recentClubs,
      practiceMode: shot.practiceMode || 'real',
      feelId: shot.feelId,
      drillId: shot.drillId,
      drills: runtime.drillsHub?.drills || [],
      matType: runtime.settings.studio?.matType || 'fiberbuilt',
      ...shortGameOptions(shot),
      // a new club has its own loft tag
      loftTags: normClub !== shot.activeClub ? runtime.settings.activeLofts : null,
    });
    // Never pollute personal calibration with synthetic demo shots, and never double-record a re-edited shot
    if (!isDemoShot && !shot.calibrationRecorded) {
      const trainedBefore = runtime.calibration.clubs?.[normClub]?.n || 0;
      runtime.calibration = engine.recordConfirmation(
        runtime.calibration,
        { ...shot.raw, ts: shot.ts }, // ts identifies the shot, so it is only ever counted once
        normClub,
        shot.clubDetection,
        { typed: { shotType: shot.shotType, source: shot.shotTypeSource } } // a shot the user marked short does not train
      );
      savePersistedState();
      recordedNow = (runtime.calibration.clubs?.[normClub]?.n || 0) > trainedBefore;
    }

    const reanalyzed = analyzeConfirmed();
    if (reanalyzed) {
      reanalyzed.isDemo = Boolean(shot.isDemo);
      reanalyzed.isPreviewSeed = Boolean(shot.isPreviewSeed);
      reanalyzed.calibrationRecorded = Boolean(shot.calibrationRecorded || recordedNow);
      reanalyzed.clipDtl = shot.clipDtl || reanalyzed.clipDtl || null;
      reanalyzed.clipFo = shot.clipFo || reanalyzed.clipFo || null;
      reanalyzed.sessionId = shot.sessionId || null;
      if (shot.isTap) joinSession(reanalyzed);
      if (shot.isGoTo) reanalyzed.isGoTo = true;
      if (shot.tags) reanalyzed.tags = sanitizeShotTags(shot.tags);
      shotVideo.decorateShot(reanalyzed, shot);
      runtime.shots[idx] = reanalyzed;
      runtime.selectedShotId = reanalyzed.id;
      applyClubSequence();

      if (!isDemoShot && swingDb) {
        try {
          swingDb.upsertShot(reanalyzed, {
            clip: reanalyzed.clipDtl,
            clipDtl: reanalyzed.clipDtl,
            clipFo: reanalyzed.clipFo,
            isGoTo: Boolean(reanalyzed.isGoTo),
            tags: reanalyzed.tags || undefined,
            feelId: reanalyzed.feelId,
            drillId: reanalyzed.drillId,
            sessionId: reanalyzed.sessionId || null,
          });
        } catch (err) {
          console.warn('[ShotLab] Failed to update confirmed shot in SwingDatabase:', err.message);
        }
      }
    }
    notifyAll('state');
    return {
      ok: true,
      club: normClub,
      shotId,
      isDemoPreview: isDemoShot,
      updatedOnly: !isDemoShot && Boolean(shot.calibrationRecorded),
      inferredCount: countInferredFrom(shotId),
      calibrationStats: engine.getCalibrationStats(runtime.calibration),
    };
  });

  // Undo a club confirmation: the shot goes back to a guess, its calibration sample is removed, and every
  // label inferred from it reverts (the session sequence is recomputed).
  ipcMain.handle('shotlab:unconfirm-club', (_e, payload = {}) => {
    const { shotId } = payload || {};
    const idx = runtime.shots.findIndex((s) => s.id === shotId);
    if (idx < 0) {
      const dbRow = (swingDb && typeof swingDb.getShotById === 'function' && typeof shotId === 'string')
        ? swingDb.getShotById(shotId, { includeDeleted: false })
        : null;
      if (!dbRow) return { ok: false, reason: 'shot_not_found' };
      if (!dbRow.confirmed_club) return { ok: true, alreadyUnconfirmed: true, fromDb: true, shotId };
      const raw = rawFromDbRow(dbRow);
      if (raw) {
        runtime.calibration = engine.removeConfirmation(runtime.calibration, raw, dbRow.confirmed_club);
        savePersistedState();
      }
      const { confirmed_club: _dropConfirmed, ...rawBase } = raw || {};
      try { swingDb.clearConfirmedClub(shotId); } catch (err) { console.warn('[ShotLab] unconfirm DB clear failed:', err.message); }
      const reanalyzed = reanalyzeDbRowWithClub({ ...dbRow, confirmed_club: null, raw_json: raw ? JSON.stringify(rawBase) : dbRow.raw_json }, null);
      if (reanalyzed) persistShotToDb(reanalyzed);
      notifyAll('state');
      return { ok: true, fromDb: true, shotId, club: dbRow.confirmed_club, calibrationStats: engine.getCalibrationStats(runtime.calibration) };
    }
    const shot = runtime.shots[idx];
    const prevClub = shot.confirmedClub;
    if (!prevClub) return { ok: true, alreadyUnconfirmed: true, shotId };
    const isDemoShot = Boolean(shot.isDemo || shot.isPreviewSeed);
    const revertedCount = countInferredFrom(shotId);
    if (!isDemoShot) {
      // also drops the history entry of a confirmation that trained nothing; no entry for this shot = no change
      runtime.calibration = engine.removeConfirmation(runtime.calibration, { ...shot.raw, ts: shot.ts }, prevClub);
      savePersistedState();
    }
    const reanalyzed = reanalyzeRuntimeShot(idx, {});
    if (reanalyzed) {
      reanalyzed.calibrationRecorded = false;
      if (!isDemoShot && swingDb) {
        try { swingDb.clearConfirmedClub(shotId); } catch (err) { console.warn('[ShotLab] unconfirm DB clear failed:', err.message); }
        persistShotToDb(reanalyzed);
      }
    }
    applyClubSequence();
    notifyAll('state');
    return {
      ok: true,
      shotId,
      club: prevClub,
      revertedCount,
      calibrationStats: engine.getCalibrationStats(runtime.calibration),
    };
  });

  // Chip / Pitch / Partial / Full / Auto for one shot. A choice is stored with the shot and never recomputed.
  ipcMain.handle('shotlab:set-shot-type', (_e, payload = {}) => {
    const { shotId, type } = isPlainObj(payload) ? payload : {};
    const idx = runtime.shots.findIndex((s) => s.id === shotId);
    if (idx < 0) return { ok: false, reason: 'shot_not_found' };
    if (type !== 'auto' && !engine.USER_SHOT_TYPES.includes(type)) return { ok: false, reason: 'invalid_type' };
    const shot = runtime.shots[idx];
    const next = engine.analyzeShot(shot.raw, {
      calibration: runtime.calibration,
      tierId: runtime.settings.tierId,
      handedness: runtime.settings.handedness,
      altitudeFt: flightAltitudeFt(),
      rollGround: runtime.settings.rollGround,
      clubOverride: shot.confirmedClub || null,
      inferredClub: shot.confirmedClub ? null : (shot.inferredClub || null),
      recentClubs: recentClubsBefore(idx),
      practiceMode: shot.practiceMode || 'real',
      feelId: shot.feelId,
      drillId: shot.drillId,
      drills: runtime.drillsHub?.drills || [],
      matType: runtime.settings.studio?.matType || 'fiberbuilt',
      ...shortGameOptions(shot),
      shotType: type === 'auto' ? null : type,
      shortGame: false, // "Auto" means let ShotLab decide, switch or no switch
    });
    if (!next) return { ok: false, reason: 'not_analyzable' };
    for (const key of ['isDemo', 'isPreviewSeed', 'calibrationRecorded', 'isGoTo']) next[key] = Boolean(shot[key]);
    next.clipDtl = shot.clipDtl || next.clipDtl || null;
    next.clipFo = shot.clipFo || next.clipFo || null;
    next.sessionId = shot.sessionId || null;
    if (shot.isTap) joinSession(next);
    if (shot.tags) next.tags = sanitizeShotTags(shot.tags);
    shotVideo.decorateShot(next, shot);
    runtime.shots[idx] = next;
    runtime.selectedShotId = next.id;
    if (!next.isDemo && !next.isPreviewSeed && swingDb) {
      try {
        swingDb.setShotType(next.id, next.shotType, next.shotTypeSource);
      } catch (err) {
        console.warn('[ShotLab] Failed to save shot type:', err.message);
      }
      persistShotToDb(next);
    }
    applyClubSequence();
    notifyAll('state');
    return { ok: true, shotType: next.shotType, source: next.shotTypeSource };
  });

  // The short-game combine's current target, so the next short shot is graded on distance too.
  ipcMain.handle('shotlab:set-short-target', (_e, yds) => {
    const n = toFiniteNumOrNull(yds);
    runtime.shortTargetYds = n !== null && n >= 5 && n <= 130 ? n : null;
    return { ok: true, targetYds: runtime.shortTargetYds };
  });

  ipcMain.handle('shotlab:update-settings', (_e, patch) => {
    if (patch && typeof patch === 'object') {
      let needsReanalyze = false;
      const contextPatch = {};
      if (typeof patch.tierId === 'string' && Object.hasOwn(engine.BENCHMARK_TIERS, patch.tierId) && patch.tierId !== runtime.settings.tierId) {
        runtime.settings.tierId = patch.tierId;
        needsReanalyze = true;
      }
      if ((patch.handedness === 'RH' || patch.handedness === 'LH') && patch.handedness !== runtime.settings.handedness) {
        runtime.settings.handedness = patch.handedness;
        needsReanalyze = true;
      }
      if (typeof patch.altitudeFt === 'number' && Number.isFinite(patch.altitudeFt)) {
        const nextAlt = clampNum(patch.altitudeFt, ALT_MIN_FT, ALT_MAX_FT);
        if (nextAlt !== runtime.settings.altitudeFt) {
          runtime.settings.altitudeFt = nextAlt;
          needsReanalyze = true;
        }
      }
      if (typeof patch.airTempF === 'number' && Number.isFinite(patch.airTempF)) {
        const nextTemp = clampNum(patch.airTempF, TEMP_MIN_F, TEMP_MAX_F);
        if (nextTemp !== runtime.settings.airTempF) {
          runtime.settings.airTempF = nextTemp;
          needsReanalyze = true;
        }
      }
      if (typeof patch.rollGround === 'string') {
        const nextGround = resolveGround(patch.rollGround);
        if (nextGround === patch.rollGround && nextGround !== runtime.settings.rollGround) {
          runtime.settings.rollGround = nextGround;
          needsReanalyze = true;
          void refreshRollHistory();
        }
      }
      // Loft tag and "Short game" apply to the shots hit from now on.
      if (patch.activeLofts && typeof patch.activeLofts === 'object') runtime.settings.activeLofts = sanitizeLoftTags(patch.activeLofts);
      if (typeof patch.shortGameMode === 'boolean') runtime.settings.shortGameMode = patch.shortGameMode;
      if (typeof patch.obsAutoHideSec === 'number' && Number.isFinite(patch.obsAutoHideSec)) {
        runtime.settings.obsAutoHideSec = Math.max(0, Math.min(300, Math.round(patch.obsAutoHideSec)));
      }
      if (typeof patch.audioCaddie === 'boolean') {
        runtime.settings.audioCaddie = patch.audioCaddie;
      }
      if (typeof patch.impactSound === 'boolean') {
        runtime.settings.impactSound = patch.impactSound;
      }
      if (typeof patch.gradeChime === 'boolean') {
        runtime.settings.gradeChime = patch.gradeChime;
      }
      if (typeof patch.tempoPreset === 'string' && VALID_TEMPO_PRESETS.has(patch.tempoPreset.trim())) {
        runtime.settings.tempoPreset = patch.tempoPreset.trim();
      }
      if (typeof patch.tempoSound === 'string' && VALID_TEMPO_SOUNDS.has(patch.tempoSound.trim())) {
        runtime.settings.tempoSound = patch.tempoSound.trim();
      }
      if (patch.tempoGapSec !== undefined && patch.tempoGapSec !== null && Number.isFinite(Number(patch.tempoGapSec))) {
        runtime.settings.tempoGapSec = sanitizeTempoGap(patch.tempoGapSec);
      }
      if (Array.isArray(patch.refLines)) {
        runtime.settings.refLines = sanitizeRefLines(patch.refLines);
      }
      if (patch.replay && typeof patch.replay === 'object') {
        runtime.settings.replay = sanitizeReplaySettings(patch.replay, runtime.settings.replay);
      }
      if (typeof patch.practiceMode === 'string' && VALID_PRACTICE_MODES.has(patch.practiceMode)) {
        runtime.settings.practiceMode = patch.practiceMode;
      }
      if ('activeFeelId' in patch) {
        runtime.settings.activeFeelId = sanitizeLocalFeelId(patch.activeFeelId);
        contextPatch.feelId = runtime.settings.activeFeelId;
      }
      if ('activeDrillId' in patch) {
        runtime.settings.activeDrillId = engine.sanitizeAdultDrillId(patch.activeDrillId);
        contextPatch.drillId = runtime.settings.activeDrillId;
      }
      if (typeof patch.driverSpeedMph === 'number' && Number.isFinite(patch.driverSpeedMph) && patch.driverSpeedMph >= 60 && patch.driverSpeedMph <= 140) {
        if (patch.driverSpeedMph !== runtime.calibration.driverSpeedMph) {
          runtime.calibration.driverSpeedMph = patch.driverSpeedMph;
          needsReanalyze = true;
        }
      }
      if (patch.autoSwitch && typeof patch.autoSwitch === 'object') {
        const nextAuto = { ...runtime.calibration.autoSwitch };
        if (typeof patch.autoSwitch.enabled === 'boolean') {
          nextAuto.enabled = patch.autoSwitch.enabled;
        }
        if (typeof patch.autoSwitch.minConfidence === 'number' && Number.isFinite(patch.autoSwitch.minConfidence)) {
          nextAuto.minConfidence = Math.max(0.7, Math.min(0.99, patch.autoSwitch.minConfidence));
        }
        runtime.calibration.autoSwitch = nextAuto;
      }
      if (patch.customLofts && typeof patch.customLofts === 'object') {
        const prevLofts = runtime.calibration.customLofts || {};
        const nextLofts = { ...prevLofts };
        for (const [club, val] of Object.entries(patch.customLofts)) {
          if (!Object.hasOwn(engine.CLUB_SPECS, club)) continue;
          if (val === null || val === '' || val === undefined) {
            delete nextLofts[club];
          } else {
            const num = Number(val);
            if (Number.isFinite(num) && num >= 5 && num <= 70) {
              nextLofts[club] = Number(num.toFixed(1));
            }
          }
        }
        const prevKeys = Object.keys(prevLofts);
        const nextKeys = Object.keys(nextLofts);
        const loftsChanged =
          prevKeys.length !== nextKeys.length ||
          nextKeys.some((k) => prevLofts[k] !== nextLofts[k]);
        if (loftsChanged) {
          runtime.calibration.customLofts = nextLofts;
          needsReanalyze = true;
        }
      }
      savePersistedState();
      if (!runtime.kidsMode && runtime.shotRoutingMode !== 'gamelab_arcade' && Object.keys(contextPatch).length > 0) {
        void pushContextToSimWatch(contextPatch);
      }
      if (needsReanalyze) {
        reanalyzeAllShots();
      } else {
        notifyAll('state');
      }
    }
    return getSnapshot();
  });

  ipcMain.handle('shotlab:set-practice-context', (_e, payload = {}) => {
    const p = payload && typeof payload === 'object' ? payload : {};
    const contextPatch = {};
    if (typeof p.practiceMode === 'string' && VALID_PRACTICE_MODES.has(p.practiceMode)) {
      runtime.settings.practiceMode = p.practiceMode;
    }
    if ('activeFeelId' in p) {
      runtime.settings.activeFeelId = sanitizeLocalFeelId(p.activeFeelId);
      contextPatch.feelId = runtime.settings.activeFeelId;
    }
    if ('activeDrillId' in p) {
      runtime.settings.activeDrillId = engine.sanitizeAdultDrillId(p.activeDrillId);
      contextPatch.drillId = runtime.settings.activeDrillId;
    }
    savePersistedState();
    if (!runtime.kidsMode && runtime.shotRoutingMode !== 'gamelab_arcade' && Object.keys(contextPatch).length > 0) {
      void pushContextToSimWatch(contextPatch);
    }
    notifyAll('state');
    return getSnapshot();
  });

  const normalizeFilterClub = (rawClub) => {
    if (typeof rawClub !== 'string' || !rawClub.trim()) return 'ALL';
    const trimmed = rawClub.trim();
    if (trimmed.toUpperCase() === 'ALL') return 'ALL';
    return engine.normalizeClubCode(trimmed) || trimmed.toUpperCase();
  };

  ipcMain.handle('shotlab:get-patterns', (_e, opts = {}) => {
    const club = normalizeFilterClub(opts && opts.club);
    const mode = (opts && typeof opts.mode === 'string' && opts.mode.trim()) ? opts.mode.trim() : 'real';
    const rawDays = opts && opts.days !== undefined ? Number(opts.days) : 90;
    const days = Number.isFinite(rawDays) && rawDays > 0 ? Math.min(3650, Math.round(rawDays)) : null;

    if (!swingDb) {
      return {
        summary: null,
        patterns: { club, mode, days, ...engine.computeDispersionStats([], { club }), averages: {} },
        feelComparison: [],
        trends: [],
        fatigue: [],
      };
    }

    try {
      const summary = swingDb.getSummary();
      const patterns = swingDb.getClubPatterns({ club, mode, days });
      const feelComparison = swingDb.getFeelComparison({ club, mode, days }).map((f) => ({
        ...f,
        label: f.feelId ? resolveFeelLabel(f.feelId) : f.label,
      }));
      const trends = swingDb.getSessionTrends({ club, mode, days, limit: 30 });
      const fatigue = swingDb.getFatigueCurve({ mode, days });
      return { summary, patterns, feelComparison, trends, fatigue };
    } catch (err) {
      console.warn('[ShotLab] get-patterns failed:', err.message);
      return {
        summary: null,
        patterns: { club, mode, days, ...engine.computeDispersionStats([], { club }), averages: {} },
        feelComparison: [],
        trends: [],
        fatigue: [],
      };
    }
  });

  ipcMain.handle('shotlab:get-bag-gapping', (_e, opts = {}) => {
    const mode = (opts && typeof opts.mode === 'string' && opts.mode.trim()) ? opts.mode.trim() : 'real';
    const rawDays = opts && opts.days !== undefined ? Number(opts.days) : 180;
    const days = Number.isFinite(rawDays) && rawDays > 0 ? Math.min(3650, Math.round(rawDays)) : null;
    const quality = (opts && typeof opts.quality === 'string') ? opts.quality : 'all';
    const category = (opts && typeof opts.category === 'string') ? opts.category : 'all';
    const trimOutliers = Boolean(opts && opts.trimOutliers);
    if (!swingDb) {
      return { clubs: [], summary: null, deletedCount: 0 };
    }
    try {
      return {
        clubs: swingDb.getBagGapping({ mode, days, quality, category, trimOutliers }),
        summary: swingDb.getSummary(),
        deletedCount: swingDb.getDeletedCount(),
      };
    } catch (err) {
      console.warn('[ShotLab] get-bag-gapping failed:', err.message);
      return { clubs: [], summary: null, deletedCount: 0 };
    }
  });

  ipcMain.handle('shotlab:get-bag-shots', (_e, opts = {}) => {
    const club = normalizeFilterClub(opts && opts.club);
    const mode = (opts && typeof opts.mode === 'string' && opts.mode.trim()) ? opts.mode.trim() : 'real';
    const rawDays = opts && opts.days !== undefined ? Number(opts.days) : 90;
    const days = Number.isFinite(rawDays) && rawDays > 0 ? Math.min(3650, Math.round(rawDays)) : null;
    const quality = (opts && typeof opts.quality === 'string') ? opts.quality : 'all';
    const limit = Math.max(1, Math.min(500, Number(opts && opts.limit) || 120));
    if (!swingDb) return { shots: [], deletedCount: 0, globalDeletedCount: 0 };
    try {
      return {
        shots: swingDb.getClubShots({ club, mode, days, quality, limit }),
        deletedCount: swingDb.getDeletedCount({ club }),
        globalDeletedCount: swingDb.getDeletedCount(),
      };
    } catch (err) {
      console.warn('[ShotLab] get-bag-shots failed:', err.message);
      return { shots: [], deletedCount: 0, globalDeletedCount: 0 };
    }
  });

  ipcMain.handle('shotlab:delete-shot', (_e, shotId) => {
    if (typeof shotId !== 'string' || !shotId.trim()) return { ok: false, deletedCount: 0 };
    const cleanId = shotId.trim();
    const removedMem = runtime.shots.find((s) => s.id === cleanId) || null;
    const dbRow = (!removedMem && swingDb && typeof swingDb.getShotById === 'function')
      ? swingDb.getShotById(cleanId, { includeDeleted: false })
      : null;

    let dbDeleted = false;
    let deletedCount = 0;
    if (swingDb) {
      try {
        dbDeleted = swingDb.softDeleteShot(cleanId);
        deletedCount = swingDb.getDeletedCount();
      } catch (err) {
        console.warn('[ShotLab] delete-shot failed:', err.message);
      }
    }
    const prevLen = runtime.shots.length;
    runtime.shots = runtime.shots.filter((s) => s.id !== cleanId);
    const memRemoved = runtime.shots.length < prevLen;
    if (runtime.selectedShotId === cleanId) {
      runtime.selectedShotId = runtime.shots[0] ? runtime.shots[0].id : null;
    }
    if (memRemoved) applyClubSequence();
    if (removedMem) {
      pushUndoEntry({ shot: removedMem, wasInTape: true, isReal: !removedMem.isDemo });
    } else if (dbRow && dbDeleted) {
      pushUndoEntry({ shot: dbRow, wasInTape: false, isReal: true });
    }
    notifyAll('state');
    return {
      ok: dbDeleted || memRemoved,
      shotId: cleanId,
      shot: summarizeShotBrief(removedMem || dbRow),
      deletedCount,
    };
  });

  ipcMain.handle('shotlab:undo-last-shot', (_e, opts = {}) => {
    const tapeTarget = runtime.shots.find((s) => !s.isPreviewSeed) || null;
    let target = tapeTarget;
    let wasInTape = Boolean(tapeTarget);
    let isReal = Boolean(tapeTarget && !tapeTarget.isDemo);

    if (!target && swingDb && typeof swingDb.getRecentShotsPage === 'function') {
      const sesId = runtime.activeSessionId || null;
      if (sesId) {
        const res = swingDb.getRecentShotsPage({ sessionId: sesId, page: 1, pageSize: 1 });
        target = res.shots[0] || null;
        isReal = Boolean(target);
      } else if (opts && opts.allowDbFallback) {
        const res = swingDb.getRecentShotsPage({ sessionId: null, page: 1, pageSize: 1 });
        target = res.shots[0] || null;
        isReal = Boolean(target);
      }
    }

    if (!target) {
      return { ok: false, reason: 'no_shots', deletedCount: swingDb ? swingDb.getDeletedCount() : 0 };
    }

    let dbDeleted = false;
    if (isReal && swingDb) {
      try {
        dbDeleted = swingDb.softDeleteShot(target.id);
      } catch (err) {
        console.warn('[ShotLab] undo-last-shot DB delete failed:', err.message);
      }
    }
    if (wasInTape) {
      runtime.shots = runtime.shots.filter((s) => s.id !== target.id);
      if (runtime.selectedShotId === target.id) {
        runtime.selectedShotId = runtime.shots[0] ? runtime.shots[0].id : null;
      }
      applyClubSequence();
    }
    if (wasInTape || dbDeleted) {
      pushUndoEntry({ shot: target, wasInTape, isReal });
    }
    const deletedCount = swingDb ? swingDb.getDeletedCount() : 0;
    notifyAll('state');
    return {
      ok: wasInTape || dbDeleted,
      shot: summarizeShotBrief(target),
      deletedCount,
    };
  });

  ipcMain.handle('shotlab:restore-shot', (_e, shotId) => {
    if (typeof shotId !== 'string' || !shotId.trim()) return { ok: false, error: 'Missing shotId.' };
    const cleanId = shotId.trim();
    const stackIdx = runtime.undoStack.findIndex((u) => u && u.shot && u.shot.id === cleanId);
    const undoItem = stackIdx >= 0 ? runtime.undoStack[stackIdx] : null;
    if (stackIdx >= 0) runtime.undoStack.splice(stackIdx, 1);

    let dbRestoredRow = null;
    if (swingDb && typeof swingDb.restoreShotById === 'function') {
      try {
        dbRestoredRow = swingDb.restoreShotById(cleanId);
      } catch (err) {
        console.warn('[ShotLab] restore-shot failed:', err.message);
      }
    }

    let restoredShot = null;
    if (undoItem && undoItem.shot && undoItem.shot.metrics && undoItem.shot.activeClub) {
      restoredShot = undoItem.shot;
    } else if (dbRestoredRow) {
      restoredShot = reanalyzeDbRowWithClub(dbRestoredRow, null);
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const shouldAddToTape = Boolean(
      restoredShot &&
      (
        (undoItem && undoItem.wasInTape) ||
        (runtime.activeSessionId && restoredShot.sessionId === runtime.activeSessionId) ||
        String(restoredShot.ts || '').slice(0, 10) === todayStr
      )
    );
    if (restoredShot && shouldAddToTape && !runtime.shots.some((s) => s.id === restoredShot.id)) {
      runtime.shots = runtime.shots.filter((s) => !s.isPreviewSeed);
      runtime.shots.unshift(restoredShot);
      runtime.shots.sort((a, b) => String(b.ts).localeCompare(String(a.ts)));
      if (runtime.shots.length > 200) runtime.shots = runtime.shots.slice(0, 200);
      runtime.selectedShotId = restoredShot.id;
      applyClubSequence();
    }

    const deletedCount = swingDb ? swingDb.getDeletedCount() : 0;
    notifyAll('state');
    return {
      ok: Boolean(undoItem || dbRestoredRow),
      shotId: cleanId,
      shot: summarizeShotBrief(restoredShot || dbRestoredRow),
      deletedCount,
    };
  });

  ipcMain.handle('shotlab:get-recent-shots', (_e, opts = {}) => {
    const p = isPlainObj(opts) ? opts : {};
    const scope = p.scope === 'all' ? 'all' : 'session';
    const sessionId = (typeof p.sessionId === 'string' && p.sessionId.trim()) ? p.sessionId.trim() : null;
    const club = normalizeFilterClub(p.club);
    const pageSize = Math.max(1, Math.min(50, Math.round(Number(p.pageSize) || 10)));
    const reqPage = Math.max(1, Math.round(Number(p.page) || 1));
    const inTapeIds = new Set(runtime.shots.filter((s) => !s.isPreviewSeed).map((s) => s.id));
    const deletedCount = swingDb ? swingDb.getDeletedCount({ club: club === 'ALL' ? null : club }) : 0;

    if (scope === 'all' || sessionId) {
      if (!swingDb || typeof swingDb.getRecentShotsPage !== 'function') {
        return { shots: [], total: 0, page: 1, pageSize, totalPages: 1, deletedCount: 0 };
      }
      const res = swingDb.getRecentShotsPage({ sessionId, club, mode: 'all', page: reqPage, pageSize });
      return {
        ...res,
        shots: res.shots.map((r) => formatRecentShotRow(r, inTapeIds)).filter(Boolean),
      };
    }

    // Current session: combine active session DB shots + current in-memory non-seed shots (handles demo + live seamlessly)
    const combinedMap = new Map();
    if (runtime.activeSessionId && swingDb) {
      const dbRows = typeof swingDb.getSessionShots === 'function'
        ? swingDb.getSessionShots(runtime.activeSessionId, { club: 'ALL', limit: 2000 })
        : (typeof swingDb.getRecentShotsPage === 'function'
            ? swingDb.getRecentShotsPage({ sessionId: runtime.activeSessionId, club: 'ALL', mode: 'all', page: 1, pageSize: 50 }).shots
            : []);
      for (const r of dbRows) {
        const fmt = formatRecentShotRow(r, inTapeIds);
        if (fmt) combinedMap.set(fmt.id, fmt);
      }
    }
    for (const s of runtime.shots) {
      if (!s || s.isPreviewSeed) continue;
      if (runtime.activeSessionId && s.sessionId && s.sessionId !== runtime.activeSessionId) continue;
      const fmt = formatRecentShotRow(s, inTapeIds);
      if (fmt) combinedMap.set(fmt.id, fmt);
    }
    const list = [...combinedMap.values()]
      .filter((r) => club === 'ALL' || r.club === club)
      .sort((a, b) => String(b.ts || '').localeCompare(String(a.ts || '')));
    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(reqPage, totalPages);
    const offset = (safePage - 1) * pageSize;
    return {
      shots: list.slice(offset, offset + pageSize),
      total,
      page: safePage,
      pageSize,
      totalPages,
      deletedCount,
    };
  });

  ipcMain.handle('shotlab:start-session', (_e, opts = {}) => {
    const p = isPlainObj(opts) ? opts : {};
    let previousSession = null;
    if (swingDb && runtime.activeSessionId && typeof swingDb.getSessionById === 'function') {
      const prev = swingDb.getSessionById(runtime.activeSessionId);
      if (prev && prev.status === 'open') {
        const closeStatus = prev.shotCount > 0 ? 'saved' : 'closed';
        previousSession = swingDb.closeSession(runtime.activeSessionId, {
          status: closeStatus,
          name: p.previousName,
          notes: p.previousNotes,
        });
      }
    }
    const nextSession = (swingDb && typeof swingDb.startSession === 'function')
      ? swingDb.startSession({
          name: p.name || null,
          notes: p.notes || null,
          practiceMode: runtime.settings.practiceMode,
        })
      : null;
    runtime.activeSessionId = nextSession ? nextSession.id : null;
    runtime.shots = [];
    runtime.selectedShotId = null;
    runtime.undoStack = [];
    notifyAll('state');
    return { ok: true, session: nextSession, previousSession };
  });

  ipcMain.handle('shotlab:close-session', (_e, opts = {}) => {
    const p = isPlainObj(opts) ? opts : {};
    const targetId = (typeof p.sessionId === 'string' && p.sessionId.trim())
      ? p.sessionId.trim()
      : runtime.activeSessionId;
    let closedSession = null;
    if (swingDb && targetId && typeof swingDb.closeSession === 'function') {
      closedSession = swingDb.closeSession(targetId, {
        status: p.status === 'closed' ? 'closed' : 'saved',
        name: p.name,
        notes: p.notes,
      });
    }
    if (!targetId || targetId === runtime.activeSessionId) {
      runtime.activeSessionId = null;
      runtime.shots = [];
      runtime.selectedShotId = null;
      runtime.undoStack = [];
    }
    notifyAll('state');
    return { ok: true, session: closedSession };
  });

  ipcMain.handle('shotlab:update-session', (_e, opts = {}) => {
    const p = isPlainObj(opts) ? opts : {};
    const targetId = (typeof p.sessionId === 'string' && p.sessionId.trim())
      ? p.sessionId.trim()
      : runtime.activeSessionId;
    if (!swingDb || !targetId || typeof swingDb.updateSession !== 'function') {
      return { ok: false, error: 'No active session.' };
    }
    const updated = swingDb.updateSession(targetId, { name: p.name, notes: p.notes });
    notifyAll('state');
    return { ok: Boolean(updated), session: updated };
  });

  ipcMain.handle('shotlab:list-sessions', (_e, opts = {}) => {
    const p = isPlainObj(opts) ? opts : {};
    const limit = Math.max(1, Math.min(200, Number(p.limit) || 30));
    const sessions = (swingDb && typeof swingDb.listSessions === 'function') ? swingDb.listSessions({ limit }) : [];
    return { ok: true, activeSessionId: runtime.activeSessionId, sessions };
  });

  ipcMain.handle('shotlab:restore-shots', (_e, opts = {}) => {
    const rawClub = opts && typeof opts.club === 'string' && opts.club.trim() ? opts.club.trim() : null;
    const club = rawClub ? normalizeFilterClub(rawClub) : null;
    let restored = 0;
    let deletedCount = 0;
    if (swingDb) {
      try {
        const filterClub = club === 'ALL' ? null : club;
        const todayStr = new Date().toISOString().slice(0, 10);
        const toRestoreToday = typeof swingDb.getDeletedShots === 'function'
          ? swingDb.getDeletedShots({ club: filterClub, sessionDate: todayStr })
          : [];
        restored = swingDb.restoreDeletedShots({ club: filterClub });
        deletedCount = swingDb.getDeletedCount();

        if (restored > 0 && toRestoreToday.length > 0) {
          let addedReal = false;
          for (const row of toRestoreToday) {
            if (!row || !row.id || runtime.shots.some((s) => s.id === row.id)) continue;
            const restoredAnalyzed = reanalyzeDbRowWithClub(row, null);
            if (!restoredAnalyzed) continue;
            runtime.shots.push(restoredAnalyzed);
            addedReal = true;
          }
          if (addedReal) {
            runtime.shots = runtime.shots.filter((s) => !s.isPreviewSeed);
            runtime.shots.sort((a, b) => String(b.ts).localeCompare(String(a.ts)));
            if (runtime.shots.length > 200) runtime.shots = runtime.shots.slice(0, 200);
            if (!runtime.selectedShotId || !runtime.shots.some((s) => s.id === runtime.selectedShotId)) {
              runtime.selectedShotId = runtime.shots[0] ? runtime.shots[0].id : null;
            }
          }
        }
      } catch (err) {
        console.warn('[ShotLab] restore-shots failed:', err.message);
        return { ok: false, restored: 0, deletedCount: 0, error: err.message };
      }
    }
    notifyAll('state');
    return {
      ok: true,
      restored,
      deletedCount,
    };
  });

  ipcMain.handle('shotlab:get-review', (_e, opts = {}) => {
    const club = normalizeFilterClub(opts && opts.club);
    const mode = (opts && typeof opts.mode === 'string' && opts.mode.trim()) ? opts.mode.trim() : 'real';
    const rawDays = opts && opts.days !== undefined ? Number(opts.days) : 30;
    const days = Number.isFinite(rawDays) && rawDays > 0 ? Math.min(3650, Math.round(rawDays)) : null;
    if (!swingDb) {
      return {
        summary: null,
        patterns: { club, mode, days, ...engine.computeDispersionStats([], { club }), averages: {} },
        feelComparison: [],
        trends: [],
        fatigue: [],
        sgByCategory: [],
        highlights: [],
        heatmap: [],
      };
    }
    try {
      const summary = swingDb.getSummary();
      const patterns = swingDb.getClubPatterns({ club, mode, days });
      const feelComparison = swingDb.getFeelComparison({ club, mode, days }).map((f) => ({
        ...f,
        label: f.feelId ? resolveFeelLabel(f.feelId) : f.label,
      }));
      const trends = swingDb.getSessionTrends({ club, mode, days, limit: 45 });
      const fatigue = swingDb.getFatigueCurve({ mode, days });
      const sgByCategory = swingDb.getSgByCategory({ mode, days });
      const highlights = swingDb.getHighlights({ mode, days, limit: 12 }).map(formatVideoCompareItem).filter(Boolean);
      const heatmap = swingDb.getPracticeHeatmap({ days: 91 });
      return { summary, patterns, feelComparison, trends, fatigue, sgByCategory, highlights, heatmap };
    } catch (err) {
      console.warn('[ShotLab] get-review failed:', err.message);
      return {
        summary: null,
        patterns: { club, mode, days, ...engine.computeDispersionStats([], { club }), averages: {} },
        feelComparison: [],
        trends: [],
        fatigue: [],
        sgByCategory: [],
        highlights: [],
        heatmap: [],
      };
    }
  });

  ipcMain.handle('shotlab:get-plan', () => {
    if (!swingDb) {
      return {
        summary: null,
        heatmap: [],
        topLeaks: [],
        patterns30d: null,
        patternsPrior30d: null,
        studio: runtime.settings.studio,
      };
    }
    try {
      const summary = swingDb.getSummary();
      const heatmap = swingDb.getPracticeHeatmap({ days: 91 });
      const patterns30d = swingDb.getClubPatterns({ club: 'ALL', mode: 'real', days: 30 });
      const patterns90d = swingDb.getClubPatterns({ club: 'ALL', mode: 'real', days: 90 });
      const topLeaks = (patterns30d.faultLeaks || []).filter((l) => l.isFault !== false).slice(0, 4);
      return {
        summary,
        heatmap,
        topLeaks,
        patterns30d,
        patternsPrior30d: patterns90d,
        studio: runtime.settings.studio,
      };
    } catch (err) {
      console.warn('[ShotLab] get-plan failed:', err.message);
      return { summary: null, heatmap: [], topLeaks: [], patterns30d: null, patternsPrior30d: null, studio: runtime.settings.studio };
    }
  });

  ipcMain.handle('shotlab:update-studio-state', (_e, patch = {}) => {
    const prevMat = runtime.settings.studio?.matType || 'fiberbuilt';
    runtime.settings.studio = sanitizeStudioState(patch, runtime.settings.studio);
    savePersistedState();
    if (runtime.settings.studio.matType !== prevMat) {
      reanalyzeAllShots();
    } else {
      notifyAll('state');
    }
    return getSnapshot();
  });

  ipcMain.handle('shotlab:set-challenge-state', (_e, payload = null) => {
    runtime.challengeState = payload && typeof payload === 'object' && !Array.isArray(payload) ? {
      name: String(payload.name || 'Challenge').slice(0, 48),
      score: String(payload.score ?? '—').slice(0, 24),
      streak: Number.isFinite(Number(payload.streak)) ? Number(payload.streak) : 0,
      target: String(payload.target || '').slice(0, 48),
      status: String(payload.status || '').slice(0, 64),
    } : null;
    broadcastSse('state', buildObsPayload(getSnapshot()));
    return true;
  });

  ipcMain.handle('shotlab:get-video-compare', (_e, opts = {}) => {
    const shotId = (opts && typeof opts.shotId === 'string' && opts.shotId.trim()) ? opts.shotId.trim() : null;
    const compareShotId = (opts && typeof opts.compareShotId === 'string' && opts.compareShotId.trim()) ? opts.compareShotId.trim() : null;
    const tagFilter = (opts && typeof opts.tagFilter === 'string' && opts.tagFilter.trim()) ? opts.tagFilter.trim() : 'all';
    const requestedClub = normalizeFilterClub(opts && opts.club);

    let recentRows = [];
    if (swingDb) {
      try {
        recentRows = swingDb.getRecentShotsWithClips({
          club: requestedClub,
          limit: 60,
        });
      } catch (err) {
        console.warn('[ShotLab] get-video-compare recent query failed:', err.message);
      }
    }
    let recentWithClips = recentRows.map(formatVideoCompareItem).filter(Boolean);
    if (tagFilter === 'shortgame') {
      recentWithClips = recentWithClips.filter((c) => (c.carryYds != null && c.carryYds <= 105) || Boolean(c.tags?.wedgeCell));
    } else if (tagFilter === 'crisp_nipper') {
      recentWithClips = recentWithClips.filter((c) => c.effectiveContactTag === 'crisp_nipper');
    } else if (tagFilter === 'mat_fat') {
      recentWithClips = recentWithClips.filter((c) => c.effectiveContactTag === 'mat_fat');
    } else if (tagFilter === 'flow_high') {
      recentWithClips = recentWithClips.filter((c) => (c.tags?.flowRating || 0) >= 4);
    }

    let current = null;
    if (shotId) {
      current = formatVideoCompareItem(findShotById(shotId));
    }
    if (!current) {
      const sel = runtime.shots.find((s) => s.id === runtime.selectedShotId) || runtime.shots[0] || null;
      if (tagFilter === 'all' && sel && (requestedClub === 'ALL' || sel.activeClub === requestedClub)) {
        const formattedSel = formatVideoCompareItem(sel);
        if (formattedSel && (formattedSel.dtlUrl || formattedSel.foUrl)) {
          current = formattedSel;
        }
      }
      if (!current) {
        current = recentWithClips.find((c) => c.dtlUrl || c.foUrl) || recentWithClips[0] || null;
      }
    }

    let bestItem = null;
    if (compareShotId) {
      bestItem = formatVideoCompareItem(findShotById(compareShotId));
    }
    if (!bestItem) {
      const targetClub = current?.club || (requestedClub !== 'ALL' ? requestedClub : null);
      if (swingDb && targetClub) {
        try {
          const bestRow = swingDb.getBestShotForClub(targetClub, {
            excludeId: current?.id || null,
            preferClip: true,
          });
          bestItem = formatVideoCompareItem(bestRow);
        } catch (err) {
          console.warn('[ShotLab] get-video-compare best query failed:', err.message);
        }
      }
    }

    return {
      current,
      best: bestItem,
      recentWithClips,
    };
  });

  ipcMain.handle('shotlab:update-shot-tags', (_e, payload = {}) => {
    const { shotId, tags } = isPlainObj(payload) ? payload : {};
    if (!shotId || typeof shotId !== 'string') return { ok: false, error: 'Missing shotId.' };
    let dbRow = null;
    try {
      dbRow = (swingDb && typeof swingDb.getShotById === 'function')
        ? swingDb.getShotById(shotId, { includeDeleted: false })
        : null;
    } catch (err) {
      return { ok: false, error: err.message };
    }
    const memShot = runtime.shots.find((s) => s.id === shotId) || null;
    if (!dbRow && !memShot) {
      return { ok: false, error: 'Shot not found.' };
    }
    let cleanTags = null;
    try {
      if (dbRow && swingDb && typeof swingDb.updateShotTags === 'function') {
        cleanTags = swingDb.updateShotTags(shotId, isPlainObj(tags) ? tags : null);
      } else if (memShot) {
        const prevMem = isPlainObj(memShot.tags) ? memShot.tags : {};
        cleanTags = isPlainObj(tags) ? sanitizeShotTags({ ...prevMem, ...tags }) : null;
      }
    } catch (err) {
      return { ok: false, error: err.message };
    }
    if (memShot) {
      memShot.tags = cleanTags;
    }
    notifyAll('state');
    return { ok: true, shotId, tags: cleanTags };
  });

  ipcMain.handle('shotlab:get-bridge-status', () => new Promise((resolve) => {
    const port = runtime.settings.simwatchPort;
    let settled = false;
    const settle = (val) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    const offlinePayload = (extra = {}) => ({
      ok: false,
      online: false,
      port,
      sourceOk: Boolean(runtime.bridgeSource && runtime.bridgeSource.ok),
      source: runtime.bridgeSource,
      gsproClub: runtime.gsproClub,
      rigHealth: runtime.rigHealth,
      pipeline: null,
      hotkeys: runtime.hotkeys,
      ...extra,
    });
    const req = http.request(
      {
        hostname: SIMWATCH_HOST,
        port,
        path: '/api/status',
        method: 'GET',
        timeout: 1500,
      },
      (res) => {
        let raw = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          if (raw.length < 131072) raw += chunk;
        });
        res.on('error', () => settle(offlinePayload({ error: 'bridge_stream_error' })));
        res.on('close', () => {
          if (!res.complete) settle(offlinePayload({ error: 'bridge_stream_closed' }));
        });
        res.on('end', () => {
          let doc = null;
          try { doc = raw ? JSON.parse(raw) : null; } catch { doc = null; }
          if (res.statusCode === 200 && isPlainObj(doc)) {
            if ('pipeline' in doc) {
              runtime.bridgePipeline = isPlainObj(doc.pipeline) ? doc.pipeline : null;
            }
            const nextClub = ('current_club' in doc)
              ? (doc.current_club ? (engine.normalizeGsproClubCode(doc.current_club) || doc.current_club) : null)
              : runtime.gsproClub;
            settle({
              ok: true,
              online: true,
              port,
              sourceOk: Boolean(sanitizeBridgeSource(doc.source)?.ok),
              source: sanitizeBridgeSource(doc.source),
              gsproClub: nextClub,
              rigHealth: isPlainObj(doc.health) ? doc.health : runtime.rigHealth,
              pipeline: isPlainObj(doc.pipeline) ? doc.pipeline : runtime.bridgePipeline,
              hotkeys: Array.isArray(doc.hotkeys) ? sanitizeHotkeys(doc.hotkeys) : runtime.hotkeys,
              rawStatus: doc,
            });
          } else {
            settle({
              ok: false,
              online: Boolean(runtime.bridgeConnected),
              port,
              sourceOk: Boolean(runtime.bridgeSource && runtime.bridgeSource.ok),
              source: runtime.bridgeSource,
              gsproClub: runtime.gsproClub,
              rigHealth: runtime.rigHealth,
              pipeline: runtime.bridgeConnected ? runtime.bridgePipeline : null,
              hotkeys: runtime.hotkeys,
              status: res.statusCode,
            });
          }
        });
      }
    );
    req.on('error', () => settle(offlinePayload({ error: 'bridge_offline' })));
    req.on('timeout', () => {
      settle(offlinePayload({ error: 'timeout' }));
      req.destroy();
    });
    req.end();
  }));

  // Start the SimWatch Windows scheduled task (docs/RIG_ACTIONS.md). Fixed args, no shell, rate limited.
  ipcMain.handle('shotlab:start-simwatch', () => new Promise((resolve) => {
    const cmd = COMPANION_DETECTED ? companionStatus.buildStartCommand() : null;
    if (!cmd) return resolve({ ok: false, reason: 'unsupported', message: companionStatus.FALLBACK_TEXT });
    if (runtime.bridgeConnected) return resolve({ ok: true, message: 'SimWatch is already running.' });
    const nowMs = Date.now();
    if (!companionStatus.canAttemptStart({ nowMs, lastStartMs: runtime.lastSimWatchStartAt })) {
      return resolve({ ok: false, reason: 'rate-limited', message: 'Start was just requested. Give it 30 seconds.' });
    }
    runtime.lastSimWatchStartAt = nowMs;
    // `simwatch.py stop` leaves a marker that makes the task exit at once; this click is an explicit start.
    companionStatus.clearStopMarker();
    require('child_process').execFile(cmd.file, cmd.args, cmd.options, (err) => {
      if (err) {
        console.warn('[ShotLab] Start SimWatch failed:', err.code || err.message);
        return resolve({ ok: false, reason: 'failed', message: companionStatus.FALLBACK_TEXT });
      }
      resolve({ ok: true, message: 'Starting\u2026 ShotLab will reconnect automatically.' });
    });
  }));

  ipcMain.handle('shotlab:run-rig-action', async (_e, payload = {}) => {
    const p = isPlainObj(payload) ? payload : {};
    if (!rigTokenSource.enabled || !runtime.bridgeConnected) {
      return { ok: false, status: 0, message: 'Rig is not connected.' };
    }
    if (typeof p.id !== 'string' || !rigActionsLib.ID_RE.test(p.id)) {
      return { ok: false, status: 0, message: 'Invalid action id.' };
    }
    const { status, doc } = await rigActionCall((token) => rigActionsLib.buildActionRequest({
      host: SIMWATCH_HOST,
      port: runtime.settings.simwatchPort,
      token,
      id: p.id,
      confirmed: p.confirmed === true,
      opts: p.opts,
    }));
    const result = rigActionsLib.normalizeActionResponse(status, doc);
    if (status === 0) result.message = 'Rig did not respond.';
    refreshRigActions({ force: true });
    refreshRigView({ force: true });
    return result;
  });

  ipcMain.handle('shotlab:send-bridge-test-shot', (_e, payload = {}) => new Promise((resolve) => {
    const p = isPlainObj(payload) ? payload : {};
    const clubTrimmed = (typeof p.club === 'string') ? p.club.trim().toUpperCase() : '';
    const clubRaw = /^[A-Z0-9]{1,8}$/.test(clubTrimmed) ? clubTrimmed : '7I';
    const spdRaw = toFiniteNumOrNull(p.ballSpeed ?? p.ball_speed);
    const delayRaw = toFiniteNumOrNull(p.replayDelay ?? p.replay_delay);
    const countRaw = toFiniteNumOrNull(p.count);
    const reqObj = {
      club: clubRaw,
      count: countRaw !== null ? Math.max(1, Math.min(5, Math.round(countRaw))) : 1,
      replay_delay: delayRaw !== null ? Math.max(0, Math.min(10, Math.round(delayRaw * 10) / 10)) : 1.0,
    };
    if (spdRaw !== null) {
      reqObj.ball_speed = Math.max(2, Math.min(250, Math.round(spdRaw * 10) / 10));
    }
    const body = JSON.stringify(reqObj);
    const port = runtime.settings.simwatchPort;
    let settled = false;
    const settle = (val) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    const req = http.request(
      {
        hostname: SIMWATCH_HOST,
        port,
        path: '/api/simulate-shot',
        method: 'POST',
        // Intentionally omit Origin header: SimWatch LOCAL_ONLY_POST_PATHS rejects any request carrying Origin
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
        },
        timeout: 2500,
      },
      (res) => {
        let raw = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          if (raw.length < 32768) raw += chunk;
        });
        res.on('error', () => settle({ ok: false, error: 'SimWatch bridge stream interrupted.', sent: reqObj }));
        res.on('close', () => {
          if (!res.complete) settle({ ok: false, error: 'SimWatch bridge connection closed prematurely.', sent: reqObj });
        });
        res.on('end', () => {
          let data = null;
          try { data = raw ? JSON.parse(raw) : null; } catch { data = null; }
          const ok = res.statusCode >= 200 && res.statusCode < 300 && Boolean(isPlainObj(data) && data.ok !== false);
          settle({
            ok,
            status: res.statusCode,
            sent: reqObj,
            data,
            error: !ok ? (data?.error || `HTTP ${res.statusCode}`) : null,
          });
        });
      }
    );
    req.on('error', () => settle({ ok: false, error: 'SimWatch bridge offline (start python simwatch.py bridge).', sent: reqObj }));
    req.on('timeout', () => {
      settle({ ok: false, error: 'SimWatch bridge request timed out.', sent: reqObj });
      req.destroy();
    });
    req.write(body);
    req.end();
  }));

  ipcMain.handle('shotlab:save-png-dataurl', async (_e, opts = {}) => {
    const { dataUrl, defaultName } = isPlainObj(opts) ? opts : {};
    if (typeof dataUrl !== 'string' || dataUrl.length > 11_500_000 || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(dataUrl)) {
      return { ok: false, error: 'Invalid PNG image payload.' };
    }
    const b64 = dataUrl.slice('data:image/png;base64,'.length);
    const buf = Buffer.from(b64, 'base64');
    if (!buf.length || buf.length > 8 * 1024 * 1024) {
      return { ok: false, error: 'PNG payload outside allowed size limits (0..8MB).' };
    }
    const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    if (buf.length < 8 || !buf.subarray(0, 8).equals(PNG_SIG)) {
      return { ok: false, error: 'Invalid PNG header.' };
    }
    const fallbackStem = `ShotLab_Wedge_Card_${new Date().toISOString().slice(0, 10)}`;
    const cleanStem = (typeof defaultName === 'string' ? defaultName : '')
      .replace(/[^A-Za-z0-9._-]/g, '_')
      .replace(/\.png$/i, '')
      .replace(/^\.+/, '')
      .slice(0, 80);
    const safeName = `${cleanStem || fallbackStem}.png`;
    const parentWin = mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined;
    let defaultDest = safeName;
    try {
      defaultDest = path.join(app.getPath('desktop'), safeName);
    } catch {
      defaultDest = safeName;
    }
    const saveOpts = {
      title: 'Save Phone Lock-Screen Wedge Card (PNG)',
      defaultPath: defaultDest,
      filters: [{ name: 'PNG Image', extensions: ['png'] }],
    };
    const res = parentWin
      ? await dialog.showSaveDialog(parentWin, saveOpts)
      : await dialog.showSaveDialog(saveOpts);
    if (res.canceled || !res.filePath) {
      return { ok: false, canceled: true, filePath: null };
    }
    try {
      fs.writeFileSync(res.filePath, buf);
      return { ok: true, canceled: false, filePath: res.filePath };
    } catch (err) {
      return { ok: false, canceled: false, filePath: res.filePath, error: err.message };
    }
  });

  ipcMain.handle('shotlab:promote-goto', (_e, shotId) => {
    const shot = findShotById(shotId);
    if (!shot) {
      return { ok: false, copied: [], destDir: null, error: 'Shot not found.' };
    }

    const isAnalyzed = Boolean(shot.metrics && shot.activeClub);
    const rawClub = isAnalyzed ? shot.activeClub : shot.club;
    const safeClub = String(rawClub || '7I').replace(/[^A-Za-z0-9]/g, '').toUpperCase() || '7I';
    const ts = shot.ts || null;
    const sessionDate = shot.session_date || (ts ? String(ts).slice(0, 10) : null);
    const clipDtl = isAnalyzed ? (shot.clipDtl || null) : (shot.clip_dtl || null);
    const clipFo = isAnalyzed ? (shot.clipFo || null) : (shot.clip_fo || null);

    const category = clubToGoToCategory(safeClub);
    const destDir = path.join(GOTO_DIR, category);

    const candidates = [
      { angle: 'DTL', clipName: clipDtl },
      { angle: 'FO', clipName: clipFo },
    ];
    const copied = [];

    try {
      for (const item of candidates) {
        const hit = resolveClipFileOnDisk(sessionDate, item.clipName);
        if (!hit) continue;
        fs.mkdirSync(destDir, { recursive: true });
        const destVideoName = `GoTo_${safeClub}_${item.angle}${hit.ext}`;
        const destVideoPath = path.join(destDir, destVideoName);
        fs.copyFileSync(hit.fullPath, destVideoPath);
        copied.push(destVideoPath);

        const srcKva = hit.fullPath.replace(/\.[^.]+$/, '.kva');
        if (srcKva !== hit.fullPath) {
          const kvaCheck = checkRealpathContainment(SESSIONS_DIR, srcKva);
          if (kvaCheck.ok && fs.statSync(kvaCheck.realPath).isFile()) {
            const destKvaPath = path.join(destDir, `GoTo_${safeClub}_${item.angle}.kva`);
            fs.copyFileSync(kvaCheck.realPath, destKvaPath);
            copied.push(destKvaPath);
          }
        }
      }
    } catch (err) {
      return { ok: false, copied, destDir, error: err.message };
    }

    if (copied.length === 0) {
      return {
        ok: false,
        copied: [],
        destDir,
        error: 'No Kinovea DTL/FO video clip found on disk for this shot.',
      };
    }

    if (swingDb) {
      try {
        swingDb.markGoTo(shot.id, true);
      } catch {
        // ignore DB mark errors
      }
    }
    const memShot = runtime.shots.find((s) => s.id === shot.id);
    if (memShot) memShot.isGoTo = true;
    notifyAll('state');

    return { ok: true, copied, destDir, error: null };
  });

  ipcMain.handle('shotlab:sync-history', () => {
    const res = syncHistoricalSessions();
    notifyAll('state');
    let dbSummary = null;
    if (swingDb) {
      try {
        dbSummary = swingDb.getSummary();
      } catch (err) {
        console.warn('[ShotLab] sync-history getSummary failed:', err.message);
      }
    }
    return {
      ok: !res.error,
      ...res,
      dbSummary,
    };
  });

  ipcMain.handle('shotlab:export-debrief', async (_e, opts = {}) => {
    const club = normalizeFilterClub(opts && opts.club);
    let days = 30;
    if (opts && opts.days !== undefined) {
      if (opts.days === null || opts.days === '' || Number(opts.days) <= 0) {
        days = null;
      } else {
        const rawDays = Number(opts.days);
        days = Number.isFinite(rawDays) && rawDays > 0 ? Math.min(3650, Math.round(rawDays)) : 30;
      }
    }

    const markdown = buildCoachingDebriefMarkdown({ club, days });
    const todayStr = new Date().toISOString().slice(0, 10);
    const parentWin = mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined;
    const saveOpts = {
      title: 'Export ShotLab Coaching Debrief',
      defaultPath: `ShotLab_Debrief_${todayStr}.md`,
      filters: [{ name: 'Markdown', extensions: ['md'] }],
    };
    const res = parentWin
      ? await dialog.showSaveDialog(parentWin, saveOpts)
      : await dialog.showSaveDialog(saveOpts);
    if (res.canceled || !res.filePath) {
      return { ok: false, filePath: null, markdown, canceled: true };
    }
    try {
      fs.writeFileSync(res.filePath, markdown, 'utf8');
      return { ok: true, filePath: res.filePath, markdown, canceled: false };
    } catch (err) {
      return { ok: false, filePath: res.filePath, markdown, canceled: false, error: err.message };
    }
  });

  ipcMain.handle('shotlab:reset-calibration', () => {
    const prevSpeed = runtime.calibration.driverSpeedMph || 98;
    const prevLofts = { ...(runtime.calibration.customLofts || {}) };
    runtime.calibration = engine.createEmptyCalibration(prevSpeed);
    runtime.calibration.customLofts = prevLofts;
    for (const s of runtime.shots) {
      s.calibrationRecorded = false;
    }
    savePersistedState();
    reanalyzeAllShots();
    return getSnapshot();
  });

  ipcMain.handle('shotlab:set-auto-replay', (_e, on) => postReplayControl({ auto: on === true }));
  ipcMain.handle('shotlab:replay-last-swing', () => postReplayControl({ action: 'show' }));
  ipcMain.handle('shotlab:switch-gspro-club', async (_e, targetClub) => {
    return triggerGsproClubSwitch(targetClub);
  });

  ipcMain.handle('shotlab:import-csv', async (_e, opts = {}) => {
    const watch = Boolean(opts && opts.watch);
    const parentWin = mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined;
    const openOpts = {
      title: watch ? 'Watch FSX LastShot.csv / shots.csv' : 'Import FSX Pro / FSX 2020 CSV',
      filters: [{ name: 'CSV Files', extensions: ['csv'] }],
      properties: ['openFile'],
    };
    const res = parentWin
      ? await dialog.showOpenDialog(parentWin, openOpts)
      : await dialog.showOpenDialog(openOpts);
    if (res.canceled || !res.filePaths.length) return { ok: false, count: 0 };
    try {
      const count = importFsxCsvFile(res.filePaths[0], watch);
      return { ok: true, count, path: res.filePaths[0] };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('shotlab:stop-csv-watch', () => {
    stopCsvWatcher();
    notifyAll('state');
    return true;
  });

  ipcMain.handle('shotlab:get-hotkeys', () => refreshHotkeysFromBridge());

  ipcMain.handle('shotlab:copy-text', (_e, text) => {
    clipboard.writeText(String(text || ''));
    return true;
  });

  ipcMain.handle('shotlab:set-shot-routing-mode', (_e, mode) => {
    setShotRouting(mode);
    notifyAll('state');
    return {
      ok: true,
      shotRoutingMode: runtime.shotRoutingMode,
      kidsMode: runtime.kidsMode,
    };
  });

  // The Start screen's highlighted tile ({ mode, settings, kids }), or null once it closes. `dismissed` means it
  // closed without following a ball, so anything a ball changed (a tap, say) is put back.
  ipcMain.handle('shotlab:set-start-route', (_e, route, dismissed) => {
    runtime.startRoute = cleanStartRoute(route);
    if (runtime.startRoute) return true;
    const before = runtime.beforeStartClaim;
    runtime.beforeStartClaim = null;
    if (before && dismissed) {
      applyStartSwitches(before);
      setShotRouting(before.mode);
      notifyAll('state');
    }
    return true;
  });

  ipcMain.handle('shotlab:get-gamelab-rounds', () => ({ rounds: loadGameLabRounds() }));

  ipcMain.handle('shotlab:save-gamelab-round', (_e, round) => saveGameLabRound(round));

  ipcMain.handle('shotlab:set-kids-mode', (_e, enabled) => applyKidsMode(Boolean(enabled)));

  ipcMain.handle('shotlab:get-kids-state', () => publicKidsState());

  ipcMain.handle('shotlab:update-kids-state', (_e, patch) => {
    // The bookkeeping is main's own: a patch from the page can never change it.
    const { quarantineIds, windows, csvPrints, ...safePatch } = patch && typeof patch === 'object' ? patch : {};
    runtime.kidsState = sanitizeKidsState(safePatch, runtime.kidsState || defaultKidsState());
    saveKidsState();
    notifyAll('state');
    return publicKidsState();
  });

  ipcMain.handle('shotlab:fire-kids-hit', (_e, opts = {}) => {
    const tier = opts && opts.tier === 'super' ? 'super' : 'hit';
    const raw = {
      source: 'manual',
      tier,
      session_id: 'kids_zone',
      drill_id: 'kids-zone',
      ts: new Date().toISOString(),
    };
    return handleKidsShot(raw);
  });

  ipcMain.handle('shotlab:open-external', (_e, url) => {
    if (typeof url !== 'string') return false;
    try {
      const parsed = new URL(url);
      if ((parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.hostname === '127.0.0.1') {
        shell.openExternal(parsed.toString());
        return true;
      }
    } catch {
      return false;
    }
    return false;
  });

  ipcMain.handle('shotlab:get-update-status', async () => {
    if (lastUpdateStatus) return lastUpdateStatus;
    return rigUpdater.checkUpdates({ fetch: false });
  });

  ipcMain.handle('shotlab:check-updates', async (_e, opts = {}) => {
    const fetchRemote = !opts || opts.fetch !== false;
    const status = await rigUpdater.checkUpdates({ fetch: fetchRemote });
    if (status && !status.busy && status.fetched) broadcastUpdateStatus(status);
    return status;
  });

  ipcMain.handle('shotlab:apply-update', async (_e, opts = {}) => {
    const rawTarget = opts && typeof opts.target === 'string' ? opts.target : 'all';
    const target = rawTarget === 'shotlab' || rawTarget === 'simwatch' ? rawTarget : 'all';
    const res = await rigUpdater.applyUpdate({ target });
    if (res && res.status && !res.status.busy) {
      broadcastUpdateStatus(res.status);
    }
    return res;
  });

  ipcMain.handle('shotlab:relaunch-app', async () => {
    delete process.env.SHOTLAB_LAUNCHED_BY;
    if (runtime.kidsMode || runtime.shotRoutingMode === 'gamelab_arcade') {
      setKidsFlag(false);
      runtime.shotRoutingMode = 'practice';
      runtime.preKidsRoutingMode = 'practice';
      try {
        await Promise.race([
          pushContextToSimWatch({
            sessionId: null,
            drillId: runtime.settings.activeDrillId || null,
            feelId: runtime.settings.activeFeelId || null,
          }),
          new Promise((resolve) => setTimeout(resolve, 400)),
        ]);
      } catch {
        // ignore bridge cleanup errors on relaunch
      }
    }
    cleanupResourcesOnExit();
    if (typeof app.releaseSingleInstanceLock === 'function') {
      try { app.releaseSingleInstanceLock(); } catch {}
    }
    const relaunchArgs = process.defaultApp
      ? [__dirname, ...process.argv.slice(2)]
      : process.argv.slice(1);
    app.relaunch({ args: relaunchArgs });
    app.exit(0);
    return true;
  });
}

// --------------------------------------------------------------------------- Electron Window lifecycle

// Launched by the SimWatch watchdog mid-session: open behind GSPro instead of stealing focus.
const LAUNCHED_BY_SIMWATCH = process.env.SHOTLAB_LAUNCHED_BY === 'simwatch';

function createWindow() {
  const iconFile = process.platform === 'win32' ? 'icon.ico' : 'icon.png';
  const iconPath = path.join(__dirname, 'assets', iconFile);
  const policy = menuPolicy(isDevMode(process.argv, process.env));
  if (policy.removeMenu) Menu.setApplicationMenu(null);
  mainWindow = new BrowserWindow({
    show: !LAUNCHED_BY_SIMWATCH,
    width: 1480,
    height: 940,
    minWidth: 1120,
    minHeight: 740,
    backgroundColor: '#07080b',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    title: WINDOW_TITLE,
    autoHideMenuBar: policy.autoHideMenuBar,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Taskbar identity: a pinned/relaunched ShotLab window runs the wscript launcher with the ShotLab icon
  // instead of falling back to the stock electron.exe.
  // A packaged build has its own executable and icon, and the launcher script cannot run from app.asar.
  if (!PACKAGED && process.platform === 'win32' && typeof mainWindow.setAppDetails === 'function') {
    try {
      const launcher = path.join(__dirname, 'launch_shotlab.vbs');
      mainWindow.setAppDetails({
        appId: APP_USER_MODEL_ID,
        appIconPath: path.join(__dirname, 'assets', 'icon.ico'),
        appIconIndex: 0,
        relaunchCommand: `"${path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'wscript.exe')}" "${launcher}"`,
        relaunchDisplayName: 'ShotLab',
      });
    } catch (err) {
      console.warn('[ShotLab] setAppDetails failed:', err && err.message);
    }
  }

  // Keep the title bar a plain "ShotLab" regardless of the document title.
  mainWindow.on('page-title-updated', (ev) => ev.preventDefault());

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (ev) => {
    ev.preventDefault();
  });

  if (LAUNCHED_BY_SIMWATCH) {
    mainWindow.once('ready-to-show', () => {
      if (mainWindow && !mainWindow.isDestroyed()) mainWindow.showInactive();
    });
  }

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  mainWindow.webContents.on('did-finish-load', () => {
    resetRoutingForNewPage();
    // Seed one Tour Push Draw preview if no shots exist yet (replaced automatically when live shots arrive)
    if (runtime.shots.length === 0) {
      runtime.demoCounter += 1;
      const seed = makeDemoShot('tour_draw_driver', runtime.demoCounter, false);
      ingestRawShot(seed, { select: true, allowAutoSwitch: false, isDemo: true, isPreviewSeed: true });
    } else {
      notifyAll('state');
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
    // The hidden replay overlay must not keep the app alive once the user closes ShotLab.
    if (replayOverlay) {
      replayOverlay.destroy();
      replayOverlay = null;
    }
    if (runtime.kidsMode || runtime.shotRoutingMode === 'gamelab_arcade') {
      setKidsFlag(false);
      runtime.shotRoutingMode = 'practice';
      runtime.preKidsRoutingMode = 'practice';
      pendingContextCleanupPromise = pushContextToSimWatch({
        sessionId: null,
        drillId: runtime.settings.activeDrillId || null,
        feelId: runtime.settings.activeFeelId || null,
      }).finally(() => {
        pendingContextCleanupPromise = null;
      });
    }
  });
}

let pendingContextCleanupPromise = null;

// Chromium's native window-occlusion tracking can decide the non-activated, always-on-top replay overlay is
// hidden and stop painting it (a black window over GSPro). ShotLab's windows are few; just turn it off.
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');

const gotSingleInstanceLock = app.requestSingleInstanceLock({ launchedBy: LAUNCHED_BY_SIMWATCH ? 'simwatch' : 'user' });
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  if (typeof app.setAppUserModelId === 'function') {
    app.setAppUserModelId(APP_USER_MODEL_ID);
  }
  app.on('second-instance', (_ev, _argv, _cwd, additionalData) => {
    // A supervisor (re)launch by SimWatch must never pull ShotLab over GSPro; explicit launches still focus.
    if (!shouldFocusOnSecondInstance(additionalData)) return;
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    loadPersistedState();
    loadKidsState();
    loadGameLabData();
    try {
      swingDb = new engine.SwingDatabase(DB_PATH);
      syncHistoricalSessions();
      void refreshRollHistory();
      void refreshShotTypes().then(hideStoredTaps); // waits for the totals pass before it writes
      const openSes = typeof swingDb.getActiveSession === 'function' ? swingDb.getActiveSession() : null;
      if (openSes && openSes.status === 'open') {
        runtime.activeSessionId = openSes.id;
      }
    } catch (err) {
      console.warn('[ShotLab] Could not initialize SwingDatabase:', err.message);
      swingDb = null;
    }
    shotVideo.initStore(swingDb);
    try {
      runtime.drillsHub = engine.loadDrillsHubData(REPO_ROOT);
    } catch (err) {
      console.warn('[ShotLab] Could not load Drills Hub data:', err.message);
      runtime.drillsHub = null;
    }
    setupIpc();
    startObsHttpServer();
    connectToSimWatchBridge();
    createWindow();
    replayOverlay = createReplayOverlay({
      BrowserWindow,
      screen,
      getSettings: () => runtime.settings.replay,
      preloadPath: path.join(__dirname, 'replayPreload.js'),
      htmlPath: path.join(__dirname, 'renderer', 'replay.html'),
    });
    replayOverlay.prewarm();

    if (process.env.SHOTLAB_DISABLE_AUTO_UPDATE_CHECK !== '1') {
      updateCheckTimer = setTimeout(() => {
        updateCheckTimer = null;
        if (shuttingDown) return;
        rigUpdater.checkUpdates({ fetch: true }).then((status) => {
          if (!shuttingDown && status && !status.busy) {
            broadcastUpdateStatus(status);
          }
        }).catch(() => {});
      }, 4000);
      if (typeof updateCheckTimer.unref === 'function') updateCheckTimer.unref();
    }

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  let quitCleanupDone = false;

  app.on('before-quit', (ev) => {
    if ((runtime.kidsMode || runtime.shotRoutingMode === 'gamelab_arcade' || pendingContextCleanupPromise) && !quitCleanupDone) {
      quitCleanupDone = true;
      ev.preventDefault();
      let cleanup = pendingContextCleanupPromise;
      if (!cleanup && (runtime.kidsMode || runtime.shotRoutingMode === 'gamelab_arcade')) {
        setKidsFlag(false);
        runtime.shotRoutingMode = 'practice';
        runtime.preKidsRoutingMode = 'practice';
        cleanup = pushContextToSimWatch({
          sessionId: null,
          drillId: runtime.settings.activeDrillId || null,
          feelId: runtime.settings.activeFeelId || null,
        });
      }
      Promise.race([
        Promise.resolve(cleanup),
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]).finally(() => {
        pendingContextCleanupPromise = null;
        app.quit();
      });
      return;
    }
    cleanupResourcesOnExit();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
