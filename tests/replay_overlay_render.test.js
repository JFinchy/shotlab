'use strict';

// Replay overlay window manager: render reports from the page, repaint nudges, and stale-report filtering.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createReplayOverlay } = require('../replayOverlay');

function fakeElectron() {
  const wins = [];
  class FakeWebContents {
    constructor() { this.handlers = {}; this.sent = []; this.invalidations = 0; }
    on(ev, fn) { (this.handlers[ev] ||= []).push(fn); }
    emit(ev, ...a) { for (const fn of this.handlers[ev] || []) fn(...a); }
    send(ch, p) { this.sent.push([ch, p]); }
    setWindowOpenHandler() {}
    invalidate() { this.invalidations += 1; }
  }
  class FakeWin {
    constructor(opts) { this.opts = opts; this.webContents = new FakeWebContents(); this.visible = false; this.handlers = {}; wins.push(this); }
    setIgnoreMouseEvents() {} setFocusable() {} setMenu() {} setBounds() {} setOpacity() {} setAlwaysOnTop() {}
    on(ev, fn) { this.handlers[ev] = fn; }
    loadFile() { setImmediate(() => this.webContents.emit('did-finish-load')); return Promise.resolve(); }
    showInactive() { this.visible = true; }
    hide() { this.visible = false; }
    isVisible() { return this.visible; }
    isDestroyed() { return false; }
    destroy() {}
  }
  return { BrowserWindow: FakeWin, wins, screen: { getPrimaryDisplay: () => ({ workArea: { x: 0, y: 0, width: 1366, height: 728 } }) } };
}

const settings = () => ({ enabled: true, preset: 'top80', opacity: 1, allowClicks: false, showMetrics: true });
const quiet = { warn() {} };

test('renderState: null until the page reports for the shown shot, then its latest report', async () => {
  const fx = fakeElectron();
  const ov = createReplayOverlay({ ...fx, getSettings: settings, preloadPath: 'p.js', htmlPath: 'r.html', log: quiet });
  ov.prewarm();
  await new Promise((r) => setImmediate(r));
  assert.equal(ov.show({ ts: 'T1', panes: [] }), true);
  assert.equal(ov.renderState(), null);
  const wc = fx.wins[0].webContents;
  wc.emit('ipc-message', {}, 'replay:rendered', { ts: 'T0', painted: true }); // stale shot
  assert.equal(ov.renderState(), null);
  wc.emit('ipc-message', {}, 'replay:rendered', { ts: 'T1', painted: true, panes: 2, videos: [] });
  assert.equal(ov.renderState().painted, true);
  assert.equal(ov.renderState().panes, 2);
  wc.emit('ipc-message', {}, 'other:channel', { ts: 'T1', painted: false });
  assert.equal(ov.renderState().painted, true);
  // A new show clears the previous report.
  ov.show({ ts: 'T2', panes: [] });
  assert.equal(ov.renderState(), null);
  ov.destroy();
});

test('show nudges repaints after showInactive; hide cancels pending nudges', async () => {
  const fx = fakeElectron();
  const ov = createReplayOverlay({ ...fx, getSettings: settings, preloadPath: 'p.js', htmlPath: 'r.html', log: quiet });
  ov.prewarm();
  await new Promise((r) => setImmediate(r));
  ov.show({ ts: 'T1', panes: [] });
  await new Promise((r) => setTimeout(r, 450));
  const wc = fx.wins[0].webContents;
  assert.ok(wc.invalidations >= 3, `expected repaint nudges, got ${wc.invalidations}`);
  ov.hide();
  const before = wc.invalidations;
  await new Promise((r) => setTimeout(r, 700));
  assert.equal(wc.invalidations, before);
  ov.destroy();
});

test('page failures are logged, not silent', async () => {
  const fx = fakeElectron();
  const warns = [];
  const ov = createReplayOverlay({ ...fx, getSettings: settings, preloadPath: 'p.js', htmlPath: 'r.html', log: { warn: (...a) => warns.push(a.join(' ')) } });
  ov.prewarm();
  const wc = fx.wins[0].webContents;
  wc.emit('console-message', {}, 3, 'Refused to load media');           // legacy signature
  wc.emit('console-message', { level: 'error', message: 'boom' });      // Electron 35+ event object
  wc.emit('did-fail-load', {}, -6, 'ERR_FILE_NOT_FOUND');
  assert.ok(warns.some((w) => w.includes('Refused to load media')));
  assert.ok(warns.some((w) => w.includes('boom')));
  assert.ok(warns.some((w) => w.includes('ERR_FILE_NOT_FOUND')));
  ov.destroy();
});
