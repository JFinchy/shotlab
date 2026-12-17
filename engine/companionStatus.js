'use strict';

const fs = require('fs');
const path = require('path');

// Pure helpers for telling the user clearly when the SimWatch companion is not running (no Electron, no I/O).

const DOWN_NOTICE_AFTER_MS = 20 * 1000; // bridge must be down this long before the pill changes
const DROP_TOAST_MIN_UPTIME_MS = 60 * 1000; // only toast if the bridge had been connected at least this long
const DROP_TOAST_MIN_GAP_MS = 10 * 60 * 1000; // at most one drop toast per 10 minutes
const START_MIN_GAP_MS = 30 * 1000; // at most one start attempt per 30 s
const START_TIMEOUT_MS = 15 * 1000;

// Name of the Windows scheduled task that starts SimWatch on the rig (created by SimWatch's own installer).
// Override with SIMWATCH_TASK_NAME if a machine uses a different name.
const DEFAULT_TASK_NAME = 'SimWatch';
const TASK_NAME_RE = /^[A-Za-z0-9_][A-Za-z0-9_ .-]{0,63}$/;

const PILL_TITLE = "Shots won't reach ShotLab until SimWatch is running.";
const FALLBACK_TEXT = 'Start SimWatch from its folder: run_simwatch.bat';

function resolveTaskName(env = process.env) {
  const v = env && typeof env.SIMWATCH_TASK_NAME === 'string' ? env.SIMWATCH_TASK_NAME.trim() : '';
  return TASK_NAME_RE.test(v) ? v : DEFAULT_TASK_NAME;
}

/**
 * Decide what the bridge pill should say.
 * Returns { kind: 'connected' | 'offline' | 'simwatch-down', label, title, clickable }.
 * 'offline' (no companion, or not down long enough) means "keep today's behaviour".
 */
function computePillState({ companionDetected, bridgeConnected, downSinceMs, nowMs, everConnected } = {}) {
  if (bridgeConnected) return { kind: 'connected', label: null, title: '', clickable: false };
  const downFor = Number.isFinite(downSinceMs) && Number.isFinite(nowMs) ? nowMs - downSinceMs : -1;
  if (companionDetected && (everConnected || companionDetected) && downFor > DOWN_NOTICE_AFTER_MS) {
    return { kind: 'simwatch-down', label: 'SimWatch not running', title: PILL_TITLE, clickable: true };
  }
  return { kind: 'offline', label: null, title: '', clickable: false };
}

/** execFile arguments to start the SimWatch scheduled task, or null when unsupported (non-Windows). */
function buildStartCommand({ platform = process.platform, env = process.env } = {}) {
  if (platform !== 'win32') return null;
  return {
    file: 'schtasks.exe',
    args: ['/Run', '/TN', resolveTaskName(env)],
    options: { timeout: START_TIMEOUT_MS, windowsHide: true, shell: false },
  };
}

/**
 * SimWatch's intentional-stop marker (`simwatch.py stop`): %LOCALAPPDATA%\\SimWatch\\stop_requested.
 * Null off Windows or when LOCALAPPDATA is unset.
 */
function stopMarkerPath({ platform = process.platform, env = process.env } = {}) {
  if (platform !== 'win32' || !env || !env.LOCALAPPDATA) return null;
  return path.join(env.LOCALAPPDATA, 'SimWatch', 'stop_requested');
}

/** Delete the stop marker so the task isn't told to stand down. Never throws; true when it was removed. */
function clearStopMarker({ platform = process.platform, env = process.env, fsImpl = fs } = {}) {
  try {
    const p = stopMarkerPath({ platform, env });
    if (!p) return false;
    fsImpl.unlinkSync(p);
    return true;
  } catch (_) {
    return false;
  }
}

/** True when a new start attempt is allowed (rate limit). */
function canAttemptStart({ nowMs, lastStartMs }) {
  return !Number.isFinite(lastStartMs) || nowMs - lastStartMs >= START_MIN_GAP_MS;
}

/** True when a bridge drop deserves a toast. */
function shouldToastDrop({ connectedAtMs, nowMs, lastToastMs }) {
  if (!Number.isFinite(connectedAtMs) || nowMs - connectedAtMs <= DROP_TOAST_MIN_UPTIME_MS) return false;
  return !Number.isFinite(lastToastMs) || nowMs - lastToastMs >= DROP_TOAST_MIN_GAP_MS;
}

module.exports = {
  DOWN_NOTICE_AFTER_MS, DROP_TOAST_MIN_UPTIME_MS, DROP_TOAST_MIN_GAP_MS, START_MIN_GAP_MS, START_TIMEOUT_MS,
  DEFAULT_TASK_NAME, PILL_TITLE, FALLBACK_TEXT,
  resolveTaskName, stopMarkerPath, clearStopMarker, computePillState, buildStartCommand, canAttemptStart, shouldToastDrop,
};
