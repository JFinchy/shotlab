/**
 * ShotLab — replay overlay window (Electron main process).
 *
 * One frameless, non-focusable BrowserWindow created once (hidden) and reused: shown with showInactive()
 * over the GSPro display while SimWatch's ReplayScheduler says so, hidden (never closed) afterwards.
 * It never calls focus()/show()/moveTop(), is always-on-top only while visible, and ignores the mouse
 * unless the "allow clicks" setting is on, so GSPro keeps keyboard focus throughout.
 */
'use strict';

const { computeOverlayBounds, overlayWindowOptions, sanitizeReplaySettings } = require('./replay');

function createReplayOverlay({ BrowserWindow, screen, getSettings, preloadPath, htmlPath, log = console }) {
  let win = null;
  let ready = false;
  let pending = null; // last message queued before the page finished loading
  let quitting = false;
  let render = null; // last render report from the page: { ts, painted, stage, panes, labels, videos, at }
  let shownTs = null;
  let repaintTimers = [];

  const settings = () => sanitizeReplaySettings(typeof getSettings === 'function' ? getSettings() : null);

  function workArea() {
    try {
      return screen.getPrimaryDisplay().workArea;
    } catch {
      return null;
    }
  }

  function send(channel, payload) {
    if (!win || win.isDestroyed()) return;
    if (!ready) {
      pending = { channel, payload };
      return;
    }
    win.webContents.send(channel, payload);
  }

  function ensure() {
    if (win && !win.isDestroyed()) return win;
    const s = settings();
    ready = false;
    win = new BrowserWindow(overlayWindowOptions({
      bounds: computeOverlayBounds(s.preset, workArea()),
      opacity: s.opacity,
      preloadPath,
    }));
    win.setIgnoreMouseEvents(!s.allowClicks, { forward: true });
    if (typeof win.setFocusable === 'function') win.setFocusable(false);
    win.setMenu?.(null);
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.webContents.on('will-navigate', (ev) => ev.preventDefault());
    // The page reports what it drew (replayPreload `rendered`); keep the latest for /api/health.
    win.webContents.on('ipc-message', (_ev, channel, info) => {
      if (channel !== 'replay:rendered' || !info || typeof info !== 'object') return;
      render = { ...info, at: Date.now() };
      if (info.stage === 'video-error') log.warn?.('[ShotLab] Replay overlay video error:', JSON.stringify(info.videos));
    });
    // Surface page problems in ShotLab's log instead of a silent black window.
    win.webContents.on('console-message', (...args) => {
      const e = args[0] && typeof args[0] === 'object' && 'message' in args[0] ? args[0] : null;
      const level = e ? e.level : args[1];
      const message = e ? e.message : args[2];
      if (level === 'warning' || level === 'error' || level >= 2) log.warn?.('[ShotLab] Replay overlay console:', message);
    });
    win.webContents.on('did-fail-load', (_ev, code, desc) => log.warn?.('[ShotLab] Replay overlay page failed to load:', code, desc));
    win.webContents.on('render-process-gone', (_ev, d) => {
      log.warn?.('[ShotLab] Replay overlay renderer gone:', d && d.reason);
      ready = false;
      render = null;
    });
    win.webContents.on('did-finish-load', () => {
      ready = true;
      if (pending) {
        const { channel, payload } = pending;
        pending = null;
        win.webContents.send(channel, payload);
      }
    });
    // Hidden, never closed: a stray close (Alt+F4 can't reach it, but be safe) just hides it.
    win.on('close', (ev) => {
      if (!quitting) {
        ev.preventDefault();
        hide();
      }
    });
    win.on('closed', () => {
      win = null;
      ready = false;
    });
    win.loadFile(htmlPath).catch((err) => log.warn?.('[ShotLab] Replay overlay failed to load:', err.message));
    return win;
  }

  /** Show a replay payload. Returns false when the overlay is disabled or could not be shown. */
  function show(payload) {
    const s = settings();
    if (!s.enabled) return false;
    try {
      const w = ensure();
      w.setBounds(computeOverlayBounds(s.preset, workArea()));
      if (typeof w.setOpacity === 'function') w.setOpacity(s.opacity);
      w.setIgnoreMouseEvents(!s.allowClicks, { forward: true });
      shownTs = payload && payload.ts != null ? payload.ts : null;
      render = null;
      send('replay:show', { ...payload, showMetrics: s.showMetrics });
      w.setAlwaysOnTop(true, 'screen-saver');
      w.showInactive();
      // A window shown without activation can stay unpainted (black) on Windows until something invalidates
      // it; force repaints while the first frames land.
      clearRepaints();
      for (const ms of [0, 120, 400, 1000]) {
        repaintTimers.push(setTimeout(() => {
          try {
            if (win && !win.isDestroyed() && win.isVisible()) win.webContents.invalidate();
          } catch { /* torn down */ }
        }, ms));
      }
      return true;
    } catch (err) {
      log.warn?.('[ShotLab] Replay overlay show failed:', err.message);
      return false;
    }
  }

  function clearRepaints() {
    for (const t of repaintTimers) clearTimeout(t);
    repaintTimers = [];
  }

  function hide() {
    clearRepaints();
    if (!win || win.isDestroyed()) return;
    send('replay:hide', {});
    try {
      win.setAlwaysOnTop(false);
      win.hide();
    } catch {
      // window torn down mid-hide
    }
  }

  function pin(pinned) {
    send('replay:pin', { pinned: Boolean(pinned) });
  }

  /** Create the hidden window up front so the first replay does not wait for a page load. */
  function prewarm() {
    if (!settings().enabled) return;
    try {
      ensure();
    } catch (err) {
      log.warn?.('[ShotLab] Replay overlay prewarm failed:', err.message);
    }
  }

  /** Last render report for the current replay (null if the page has not reported for it yet). */
  function renderState() {
    if (!render) return null;
    if (shownTs != null && render.ts != null && render.ts !== shownTs) return null;
    return render;
  }

  function destroy() {
    clearRepaints();
    quitting = true;
    if (win && !win.isDestroyed()) win.destroy();
    win = null;
  }

  return { show, hide, pin, prewarm, destroy, renderState, isVisible: () => Boolean(win && !win.isDestroyed() && win.isVisible()) };
}

module.exports = { createReplayOverlay };
