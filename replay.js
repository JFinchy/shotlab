/**
 * ShotLab — Swing replay pure logic (no Electron imports, unit-tested with node --test).
 *
 * Implements ShotLab's side of the SimWatch <-> ShotLab swing-video contract (v1):
 *   - parsing/validating the bridge `proxy` and `replay` SSE events,
 *   - the replay show / pin / hide state machine with a safety auto-hide timeout,
 *   - the `/api/health` `replay` block,
 *   - attaching proxies to in-memory shots by ts,
 *   - replay overlay settings, bounds presets and the (non-focusable) BrowserWindow options,
 *   - the second-instance focus policy.
 */
'use strict';

const path = require('node:path');

const SESSION_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov', '.mkv', '.avi']);
const MAX_NAME_LEN = 200;
const SAFETY_MARGIN_SEC = 5;
const DEFAULT_SHOW_SEC = 10;
const MIN_SHOW_SEC = 1;
const MAX_SHOW_SEC = 120;

const REPLAY_PRESETS = Object.freeze({
  top80: 'Top 80% (over GSPro)',
  full: 'Full screen',
  pip40: 'Bottom-right PiP (40%)',
});

const DEFAULT_REPLAY_SETTINGS = Object.freeze({
  enabled: true,
  preset: 'top80',
  opacity: 1,
  allowClicks: false,
  showMetrics: true,
});

// --------------------------------------------------------------------------- small validators

/** Reduce any client-supplied filename to a bare video basename, or null. Never returns a path. */
function safeVideoBasename(name) {
  if (typeof name !== 'string') return null;
  const trimmed = name.trim();
  if (!trimmed || trimmed.includes('\0')) return null;
  const base = path.win32.basename(path.posix.basename(trimmed));
  if (!base || base === '.' || base === '..' || base.length > MAX_NAME_LEN) return null;
  if (!VIDEO_EXTS.has(path.extname(base).toLowerCase())) return null;
  return base;
}

function isAbsoluteAnyOs(p) {
  return typeof p === 'string' && (path.posix.isAbsolute(p) || path.win32.isAbsolute(p));
}

/** Reference proxies arrive as absolute paths; keep only plausible absolute video paths. */
function safeAbsoluteVideoPath(p) {
  if (typeof p !== 'string') return null;
  const t = p.trim();
  if (!t || t.length > 1024 || t.includes('\0') || !isAbsoluteAnyOs(t)) return null;
  if (!VIDEO_EXTS.has(path.extname(t).toLowerCase())) return null;
  return t;
}

function cleanTs(ts) {
  if (typeof ts === 'number' && Number.isFinite(ts)) return String(ts);
  if (typeof ts !== 'string') return null;
  const t = ts.trim();
  return t && t.length <= 64 ? t : null;
}

function cleanDate(date, ts) {
  if (typeof date === 'string' && SESSION_DATE_RE.test(date.trim())) return date.trim();
  const fromTs = typeof ts === 'string' ? ts.slice(0, 10) : '';
  return SESSION_DATE_RE.test(fromTs) ? fromTs : null;
}

function cleanText(v, max) {
  if (typeof v !== 'string') return null;
  const t = v.trim();
  return t ? t.slice(0, max) : null;
}

function clampNum(v, lo, hi, dflt) {
  const n = Number(v);
  if (v === null || v === undefined || v === '' || typeof v === 'boolean' || !Number.isFinite(n)) return dflt;
  return Math.max(lo, Math.min(hi, n));
}

function normAngle(a) {
  const s = String(a || '').trim().toUpperCase();
  return s === 'DTL' || s === 'FO' ? s : null;
}

// --------------------------------------------------------------------------- event parsing

/** `proxy` event -> { ts, date, angle, proxy, slowmo } or null when unusable. */
function parseProxyEvent(doc) {
  if (!doc || typeof doc !== 'object') return null;
  const ts = cleanTs(doc.ts);
  const angle = normAngle(doc.angle);
  const proxy = safeVideoBasename(doc.proxy);
  const date = cleanDate(doc.date, ts);
  if (!ts || !angle || !proxy || !date) return null;
  const slowmo = clampNum(doc.slowmo, 0.1, 100, null);
  return { ts, date, angle, proxy, slowmo };
}

/**
 * `replay` event -> normalized action or null.
 *   show: { action, ts, date, shotNum, club, dtl, fo, showSec, pinned, mode, refDtl, refFo, refLabel, raw }
 *   pin:  { action, pinned }
 *   hide: { action }
 */
function parseReplayEvent(doc) {
  if (!doc || typeof doc !== 'object') return null;
  const action = String(doc.action || '').trim().toLowerCase();
  if (action === 'hide') return { action: 'hide' };
  if (action === 'pin') return { action: 'pin', pinned: doc.pinned !== false };
  if (action !== 'show') return null;
  const ts = cleanTs(doc.ts);
  const date = cleanDate(doc.date, ts);
  const shotNumN = Number(doc.shot_num);
  const mode = String(doc.mode || '').trim().toLowerCase() === 'compare' ? 'compare' : 'swing';
  const evt = {
    action: 'show',
    ts,
    date,
    shotNum: Number.isInteger(shotNumN) && shotNumN >= 0 ? shotNumN : null,
    club: cleanText(doc.club, 12),
    // dtl / fo are PROXY filenames under <date>/proxy/ - only meaningful with a valid date
    dtl: date ? safeVideoBasename(doc.dtl) : null,
    fo: date ? safeVideoBasename(doc.fo) : null,
    showSec: clampNum(doc.show_sec, MIN_SHOW_SEC, MAX_SHOW_SEC, DEFAULT_SHOW_SEC),
    pinned: doc.pinned === true,
    mode,
    refDtl: mode === 'compare' ? safeAbsoluteVideoPath(doc.ref_dtl) : null,
    refFo: mode === 'compare' ? safeAbsoluteVideoPath(doc.ref_fo) : null,
    refLabel: mode === 'compare' ? cleanText(doc.ref_label, 60) : null,
    raw: pickRawMetrics(doc),
  };
  return evt;
}

/** Optional raw shot fields SimWatch may include; used for the metrics strip before analysis lands. */
function pickRawMetrics(doc) {
  const num = (k) => {
    const v = doc[k];
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  };
  return {
    carry: num('carry') ?? num('carry_yds'),
    ballSpeed: num('ball_speed') ?? num('speed'),
    path: num('club_path') ?? num('path'),
    faceToPath: num('face_to_path'),
  };
}

// --------------------------------------------------------------------------- pane planning

/**
 * Which videos the overlay shows. Pure: returns descriptors, main resolves them to URLs.
 * swing:   own DTL | own FO (whichever exist; one pane when an angle is missing)
 * compare: own proxy | reference proxy for ONE angle - DTL when both sides have DTL, else FO when both
 *          have FO, else whatever single own/ref angle exists (one or two panes).
 */
function planReplayPanes(evt) {
  if (!evt || evt.action !== 'show') return [];
  const mine = (angle, name) => ({ role: 'mine', angle, source: 'proxy', name, label: angle === 'DTL' ? 'Down the line' : 'Face on' });
  const ref = (angle, absPath) => ({ role: 'ref', angle, source: 'ref', name: absPath, label: `${evt.refLabel || 'Reference'} · ${angle}` });
  if (evt.mode !== 'compare') {
    const panes = [];
    if (evt.dtl) panes.push(mine('DTL', evt.dtl));
    if (evt.fo) panes.push(mine('FO', evt.fo));
    return panes;
  }
  let angle = null;
  if (evt.dtl && evt.refDtl) angle = 'DTL';
  else if (evt.fo && evt.refFo) angle = 'FO';
  if (angle) {
    const own = mine(angle, angle === 'DTL' ? evt.dtl : evt.fo);
    own.label = `You · ${angle}`;
    return [own, ref(angle, angle === 'DTL' ? evt.refDtl : evt.refFo)];
  }
  const panes = [];
  const ownAngle = evt.dtl ? 'DTL' : (evt.fo ? 'FO' : null);
  if (ownAngle) {
    const own = mine(ownAngle, ownAngle === 'DTL' ? evt.dtl : evt.fo);
    own.label = `You · ${ownAngle}`;
    panes.push(own);
  }
  const refAngle = evt.refDtl ? 'DTL' : (evt.refFo ? 'FO' : null);
  if (refAngle) panes.push(ref(refAngle, refAngle === 'DTL' ? evt.refDtl : evt.refFo));
  return panes;
}

// --------------------------------------------------------------------------- metrics strip

const round1 = (v) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 10) / 10 : null);

/** Metrics for the overlay strip from ShotLab's analyzed shot (preferred) or the raw replay event. */
function buildReplayMetrics(analyzed, evt) {
  if (analyzed && analyzed.metrics) {
    const m = analyzed.metrics;
    return {
      source: 'analyzed',
      club: analyzed.activeClub || (evt && evt.club) || null,
      shotNum: analyzed.shotNum ?? (evt ? evt.shotNum : null),
      carry: round1(m.effectiveCarry ?? m.carry ?? analyzed.flight?.carryYds ?? null),
      ballSpeed: round1(m.ballSpeed),
      path: round1(m.path),
      faceToPath: round1(m.faceToPath),
      grade: analyzed.scorecard?.overallGrade || null,
      score: analyzed.scorecard?.score ?? null,
      shape: analyzed.shotShape?.name || null,
    };
  }
  if (!evt) return null;
  const raw = evt.raw || {};
  return {
    source: 'event',
    club: evt.club || null,
    shotNum: evt.shotNum,
    carry: round1(raw.carry),
    ballSpeed: round1(raw.ballSpeed),
    path: round1(raw.path),
    faceToPath: round1(raw.faceToPath),
    grade: null,
    score: null,
    shape: null,
  };
}

// --------------------------------------------------------------------------- proxies on shots

/** Attach a parsed proxy event to every in-memory shot with the same ts. Returns how many changed. */
function applyProxyToShots(shots, evt) {
  if (!Array.isArray(shots) || !evt) return 0;
  let n = 0;
  for (const shot of shots) {
    if (!shot || shot.ts !== evt.ts) continue;
    if (evt.angle === 'DTL') shot.proxyDtl = evt.proxy;
    else shot.proxyFo = evt.proxy;
    if (evt.slowmo !== null && evt.slowmo !== undefined) shot.proxySlowmo = evt.slowmo;
    n += 1;
  }
  return n;
}

/** Proxy info carried in a SimWatch shots.jsonl record: { proxies: {DTL, FO}, proxy_slowmo }. */
function proxiesFromRaw(raw) {
  if (!raw || typeof raw !== 'object') return { dtl: null, fo: null, slowmo: null };
  const p = raw.proxies && typeof raw.proxies === 'object' ? raw.proxies : {};
  return {
    dtl: safeVideoBasename(p.DTL ?? p.dtl),
    fo: safeVideoBasename(p.FO ?? p.fo),
    slowmo: clampNum(raw.proxy_slowmo, 0.1, 100, null),
  };
}

/** Conventional proxy name for an original clip: same stem, .mp4 (contract: proxy/<same stem>.mp4). */
function proxyNameForClip(clipName) {
  const base = safeVideoBasename(clipName);
  if (!base) return null;
  return `${base.slice(0, base.length - path.extname(base).length)}.mp4`;
}

// --------------------------------------------------------------------------- state machine

/**
 * Replay show / pin / hide state machine. Timers are injected so tests can drive it synchronously.
 * Safety: an unpinned replay auto-hides after show_sec + 5 s even if SimWatch's `hide` never arrives.
 */
class ReplayController {
  constructor({ now = Date.now, setTimer = setTimeout, clearTimer = clearTimeout, onShow, onHide, onPin } = {}) {
    this._now = now;
    this._setTimer = setTimer;
    this._clearTimer = clearTimer;
    this._onShow = typeof onShow === 'function' ? onShow : () => {};
    this._onHide = typeof onHide === 'function' ? onHide : () => {};
    this._onPin = typeof onPin === 'function' ? onPin : () => {};
    this._timer = null;
    this.visible = false;
    this.ts = null;
    this.since = now();
    this.pinned = false;
    this.current = null;
    this.lastHideReason = null;
  }

  _disarm() {
    if (this._timer !== null) {
      this._clearTimer(this._timer);
      this._timer = null;
    }
  }

  _arm(showSec) {
    this._disarm();
    const ms = Math.round((clampNum(showSec, MIN_SHOW_SEC, MAX_SHOW_SEC, DEFAULT_SHOW_SEC) + SAFETY_MARGIN_SEC) * 1000);
    this._timer = this._setTimer(() => {
      this._timer = null;
      this.hide('safety_timeout');
    }, ms);
    if (this._timer && typeof this._timer.unref === 'function') this._timer.unref();
  }

  /** Dispatch a parsed replay event. Returns true when state changed. */
  handle(evt) {
    if (!evt) return false;
    if (evt.action === 'show') return this.show(evt);
    if (evt.action === 'pin') return this.pin(evt.pinned);
    if (evt.action === 'hide') return this.hide('simwatch');
    return false;
  }

  show(evt) {
    // onShow returns false when the overlay is disabled / unavailable: stay hidden so health tells the truth.
    const shown = this._onShow(evt) !== false;
    if (!shown) {
      if (this.visible) this.hide('disabled');
      return false;
    }
    this.visible = true;
    this.ts = evt.ts || null;
    this.since = this._now();
    this.pinned = Boolean(evt.pinned);
    this.current = evt;
    this.lastHideReason = null;
    if (this.pinned) this._disarm();
    else this._arm(evt.showSec);
    return true;
  }

  pin(pinned) {
    if (!this.visible) return false;
    this.pinned = Boolean(pinned);
    if (this.pinned) this._disarm();
    else this._arm(this.current ? this.current.showSec : DEFAULT_SHOW_SEC);
    this._onPin(this.pinned);
    return true;
  }

  hide(reason = 'simwatch') {
    this._disarm();
    if (!this.visible) return false;
    this.visible = false;
    this.pinned = false;
    this.since = this._now();
    this.lastHideReason = reason;
    this._onHide(reason);
    return true;
  }

  /** `/api/health` block per contract: { visible, ts, since }. */
  healthBlock() {
    return { visible: this.visible, ts: this.visible ? this.ts : null, since: this.since };
  }

  dispose() {
    this._disarm();
  }
}

// --------------------------------------------------------------------------- settings & window

function sanitizeReplaySettings(patch, prev = DEFAULT_REPLAY_SETTINGS) {
  const base = { ...DEFAULT_REPLAY_SETTINGS, ...(prev && typeof prev === 'object' && !Array.isArray(prev) ? prev : {}) };
  const p = patch && typeof patch === 'object' && !Array.isArray(patch) ? patch : {};
  const out = {
    enabled: typeof p.enabled === 'boolean' ? p.enabled : base.enabled !== false,
    preset: typeof p.preset === 'string' && Object.hasOwn(REPLAY_PRESETS, p.preset) ? p.preset
      : (Object.hasOwn(REPLAY_PRESETS, base.preset) ? base.preset : DEFAULT_REPLAY_SETTINGS.preset),
    opacity: clampNum(p.opacity, 0.3, 1, null) ?? clampNum(base.opacity, 0.3, 1, 1),
    allowClicks: typeof p.allowClicks === 'boolean' ? p.allowClicks : base.allowClicks === true,
    showMetrics: typeof p.showMetrics === 'boolean' ? p.showMetrics : base.showMetrics !== false,
  };
  out.opacity = Math.round(out.opacity * 100) / 100;
  return out;
}

/** Overlay bounds for a preset inside a display work area {x, y, width, height}. */
function computeOverlayBounds(preset, workArea) {
  const wa = workArea && Number.isFinite(workArea.width) && workArea.width > 0
    ? workArea
    : { x: 0, y: 0, width: 1366, height: 728 };
  const x = Math.round(wa.x || 0);
  const y = Math.round(wa.y || 0);
  const W = Math.round(wa.width);
  const H = Math.round(wa.height);
  if (preset === 'full') return { x, y, width: W, height: H };
  if (preset === 'pip40') {
    const margin = 12;
    const width = Math.round(W * 0.4);
    const height = Math.round(H * 0.4);
    return { x: x + W - width - margin, y: y + H - height - margin, width, height };
  }
  return { x, y, width: W, height: Math.round(H * 0.8) };
}

/**
 * BrowserWindow options for the replay overlay. Everything here exists to make the window impossible to
 * focus or activate: it is created hidden, never in the taskbar, frameless and fixed. Always-on-top is
 * applied by the overlay module only while showing.
 */
function overlayWindowOptions({ bounds, opacity = 1, preloadPath } = {}) {
  const b = bounds || computeOverlayBounds('top80', null);
  return {
    x: b.x,
    y: b.y,
    width: b.width,
    height: b.height,
    show: false,
    frame: false,
    focusable: false,
    skipTaskbar: true,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    closable: true,
    hasShadow: false,
    alwaysOnTop: false,
    transparent: false,
    paintWhenInitiallyHidden: true,
    backgroundColor: '#000000',
    opacity: clampNum(opacity, 0.3, 1, 1),
    title: 'ShotLab Replay',
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
      autoplayPolicy: 'no-user-gesture-required',
      spellcheck: false,
    },
  };
}

/**
 * Focus policy for `second-instance`: a launch by the SimWatch supervisor (SHOTLAB_LAUNCHED_BY=simwatch,
 * i.e. not an explicit user action) must never bring the existing window forward. Explicit launches
 * (run_shotlab.bat, `simwatch.py shotlab`, Alt+S which launches with activate=True) do focus it.
 */
function shouldFocusOnSecondInstance(additionalData) {
  if (additionalData && typeof additionalData === 'object' && additionalData.launchedBy === 'simwatch') return false;
  return true;
}

module.exports = {
  SESSION_DATE_RE,
  VIDEO_EXTS,
  SAFETY_MARGIN_SEC,
  REPLAY_PRESETS,
  DEFAULT_REPLAY_SETTINGS,
  safeVideoBasename,
  safeAbsoluteVideoPath,
  parseProxyEvent,
  parseReplayEvent,
  planReplayPanes,
  buildReplayMetrics,
  applyProxyToShots,
  proxiesFromRaw,
  proxyNameForClip,
  ReplayController,
  sanitizeReplaySettings,
  computeOverlayBounds,
  overlayWindowOptions,
  shouldFocusOnSecondInstance,
};
