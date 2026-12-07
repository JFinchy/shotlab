'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const replay = require('../replay');
const media = require('../videoMedia');
const { ProxyStore } = require('../engine/proxyStore');
const { createShotVideoService } = require('../shotVideoService');

const TS = '2026-11-28T10:15:30.123';
const DATE = '2026-11-28';

function fakeTimers() {
  let t = Date.parse('2026-11-29T12:00:00Z');
  const timers = new Map();
  let id = 0;
  return {
    now: () => t,
    setTimer: (fn, ms) => { id += 1; timers.set(id, { fn, at: t + ms }); return id; },
    clearTimer: (h) => { timers.delete(h); },
    advance(ms) {
      t += ms;
      for (const [h, tm] of [...timers]) {
        if (tm.at <= t) { timers.delete(h); tm.fn(); }
      }
    },
    pending: () => timers.size,
  };
}

function tmpSwings() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'shotlab-video-'));
  const sessions = path.join(root, 'Sessions');
  const pros = path.join(root, 'Pros');
  const goto = path.join(root, 'My-Go-To');
  fs.mkdirSync(path.join(sessions, DATE, 'proxy'), { recursive: true });
  fs.mkdirSync(path.join(sessions, DATE, 'DTL'), { recursive: true });
  fs.mkdirSync(path.join(pros, 'Rory', 'proxy'), { recursive: true });
  fs.mkdirSync(goto, { recursive: true });
  const write = (p) => { fs.writeFileSync(p, 'x'); return p; };
  write(path.join(sessions, DATE, 'proxy', '001_7I_88mph_DTL.mp4'));
  write(path.join(sessions, DATE, 'proxy', '001_7I_88mph_FO.mp4'));
  write(path.join(sessions, DATE, '001_7I_88mph_DTL.mp4'));
  write(path.join(pros, 'Rory', 'proxy', 'Iron_DTL.mp4'));
  write(path.join(root, 'secret.mp4'));
  return { root, sessions, pros, goto };
}

// ------------------------------------------------------------------ event parsing

test('parseReplayEvent: show payload is normalized and filenames reduced to basenames', () => {
  const evt = replay.parseReplayEvent({
    action: 'show', ts: TS, date: DATE, shot_num: 4, club: '7I',
    dtl: '../../etc/001_7I_88mph_DTL.mp4', fo: 'C:\\x\\001_7I_88mph_FO.mp4', show_sec: 999, pinned: false, mode: 'swing',
  });
  assert.equal(evt.action, 'show');
  assert.equal(evt.dtl, '001_7I_88mph_DTL.mp4');
  assert.equal(evt.fo, '001_7I_88mph_FO.mp4');
  assert.equal(evt.showSec, 120);
  assert.equal(evt.shotNum, 4);
  assert.equal(evt.mode, 'swing');
  assert.equal(evt.refDtl, null);
});

test('parseReplayEvent: defaults, pin, hide and junk', () => {
  const evt = replay.parseReplayEvent({ action: 'show', ts: TS, dtl: 'a.txt', fo: null });
  assert.equal(evt.date, DATE, 'date derived from ts');
  assert.equal(evt.dtl, null, 'non-video names rejected');
  assert.equal(evt.showSec, 10);
  assert.equal(evt.pinned, false);
  assert.deepEqual(replay.parseReplayEvent({ action: 'pin', pinned: true }), { action: 'pin', pinned: true });
  assert.deepEqual(replay.parseReplayEvent({ action: 'pin', pinned: false }), { action: 'pin', pinned: false });
  assert.deepEqual(replay.parseReplayEvent({ action: 'hide' }), { action: 'hide' });
  assert.equal(replay.parseReplayEvent({ action: 'explode' }), null);
  assert.equal(replay.parseReplayEvent(null), null);
  const noDate = replay.parseReplayEvent({ action: 'show', ts: 'garbage', dtl: 'x.mp4' });
  assert.equal(noDate.dtl, null, 'proxy names need a valid session date');
});

test('parseReplayEvent: compare payload keeps absolute reference paths only', () => {
  const evt = replay.parseReplayEvent({
    action: 'show', ts: TS, date: DATE, mode: 'compare', dtl: 'mine_DTL.mp4', fo: null,
    ref_dtl: 'C:\\SimWatch\\Swings\\Pros\\Rory\\proxy\\Iron_DTL.mp4', ref_fo: 'relative/FO.mp4', ref_label: 'Rory McIlroy',
  });
  assert.equal(evt.mode, 'compare');
  assert.equal(evt.refDtl, 'C:\\SimWatch\\Swings\\Pros\\Rory\\proxy\\Iron_DTL.mp4');
  assert.equal(evt.refFo, null);
  assert.equal(evt.refLabel, 'Rory McIlroy');
  const panes = replay.planReplayPanes(evt);
  assert.equal(panes.length, 2);
  assert.deepEqual(panes.map((p) => [p.role, p.angle]), [['mine', 'DTL'], ['ref', 'DTL']]);
  assert.match(panes[1].label, /Rory McIlroy/);
});

test('planReplayPanes: swing both / single angle / compare fallbacks', () => {
  const base = { action: 'show', mode: 'swing', dtl: 'a_DTL.mp4', fo: 'a_FO.mp4', refLabel: null };
  assert.deepEqual(replay.planReplayPanes(base).map((p) => p.angle), ['DTL', 'FO']);
  assert.deepEqual(replay.planReplayPanes({ ...base, dtl: null }).map((p) => p.angle), ['FO']);
  assert.deepEqual(replay.planReplayPanes({ ...base, dtl: null, fo: null }), []);
  const cmpFo = { ...base, mode: 'compare', refDtl: null, refFo: '/r/FO.mp4' };
  assert.deepEqual(replay.planReplayPanes(cmpFo).map((p) => `${p.role}:${p.angle}`), ['mine:FO', 'ref:FO']);
  const cmpMismatch = { ...base, mode: 'compare', fo: null, refDtl: null, refFo: '/r/FO.mp4' };
  assert.deepEqual(replay.planReplayPanes(cmpMismatch).map((p) => `${p.role}:${p.angle}`), ['mine:DTL', 'ref:FO']);
  const cmpRefOnly = { ...base, mode: 'compare', dtl: null, fo: null, refDtl: '/r/DTL.mp4', refFo: null };
  assert.deepEqual(replay.planReplayPanes(cmpRefOnly).map((p) => p.role), ['ref']);
});

test('parseProxyEvent + applyProxyToShots attach by ts', () => {
  const p = replay.parseProxyEvent({ ts: TS, date: DATE, angle: 'dtl', proxy: 'proxy/../001_DTL.mp4', slowmo: 4.33 });
  assert.deepEqual(p, { ts: TS, date: DATE, angle: 'DTL', proxy: '001_DTL.mp4', slowmo: 4.33 });
  assert.equal(replay.parseProxyEvent({ ts: TS, angle: 'SIDE', proxy: 'a.mp4' }), null);
  assert.equal(replay.parseProxyEvent({ ts: TS, angle: 'FO', proxy: 'a.exe' }), null);
  const shots = [{ ts: TS }, { ts: 'other' }, { ts: TS }];
  assert.equal(replay.applyProxyToShots(shots, p), 2);
  assert.equal(shots[0].proxyDtl, '001_DTL.mp4');
  assert.equal(shots[0].proxySlowmo, 4.33);
  assert.equal(shots[1].proxyDtl, undefined);
  replay.applyProxyToShots(shots, { ts: TS, angle: 'FO', proxy: '001_FO.mp4', slowmo: null });
  assert.equal(shots[2].proxyFo, '001_FO.mp4');
  assert.equal(shots[2].proxySlowmo, 4.33, 'null slowmo keeps the previous factor');
});

test('proxiesFromRaw and proxyNameForClip follow the shots.jsonl contract', () => {
  assert.deepEqual(replay.proxiesFromRaw({ proxies: { DTL: 'a_DTL.mp4', FO: '../b_FO.mp4' }, proxy_slowmo: 4.3 }),
    { dtl: 'a_DTL.mp4', fo: 'b_FO.mp4', slowmo: 4.3 });
  assert.deepEqual(replay.proxiesFromRaw(null), { dtl: null, fo: null, slowmo: null });
  assert.equal(replay.proxyNameForClip('001_7I_88mph_DTL.avi'), '001_7I_88mph_DTL.mp4');
  assert.equal(replay.proxyNameForClip('notes.txt'), null);
});

// ------------------------------------------------------------------ state machine

test('ReplayController: show -> safety timeout hides after show_sec + 5 s', () => {
  const ft = fakeTimers();
  const calls = [];
  const c = new replay.ReplayController({ ...ft, onShow: () => { calls.push('show'); }, onHide: (r) => calls.push(`hide:${r}`) });
  const start = c.healthBlock();
  assert.equal(start.visible, false);
  assert.equal(start.ts, null);
  ft.advance(1000);
  assert.equal(c.handle(replay.parseReplayEvent({ action: 'show', ts: TS, show_sec: 10 })), true);
  assert.deepEqual(c.healthBlock(), { visible: true, ts: TS, since: ft.now() });
  ft.advance(14_999);
  assert.equal(c.visible, true);
  ft.advance(1);
  assert.equal(c.visible, false);
  assert.deepEqual(calls, ['show', 'hide:safety_timeout']);
  assert.equal(c.healthBlock().ts, null);
  assert.equal(c.healthBlock().since, ft.now());
});

test('ReplayController: pinned replays have no safety timeout; unpin re-arms; hide clears', () => {
  const ft = fakeTimers();
  const pins = [];
  const c = new replay.ReplayController({ ...ft, onPin: (p) => pins.push(p) });
  c.handle(replay.parseReplayEvent({ action: 'show', ts: TS, show_sec: 5, pinned: true }));
  assert.equal(ft.pending(), 0);
  ft.advance(600_000);
  assert.equal(c.visible, true);
  c.handle({ action: 'pin', pinned: false });
  assert.equal(ft.pending(), 1);
  c.handle({ action: 'pin', pinned: true });
  assert.equal(ft.pending(), 0);
  assert.deepEqual(pins, [false, true]);
  assert.equal(c.handle({ action: 'hide' }), true);
  assert.equal(c.visible, false);
  assert.equal(c.handle({ action: 'hide' }), false, 'second hide is a no-op');
  assert.equal(c.handle({ action: 'pin', pinned: true }), false, 'pin while hidden is ignored');
});

test('ReplayController: a new show replaces the old one and restarts the timeout', () => {
  const ft = fakeTimers();
  const c = new replay.ReplayController({ ...ft });
  c.show(replay.parseReplayEvent({ action: 'show', ts: 'A', show_sec: 10 }));
  ft.advance(10_000);
  c.show(replay.parseReplayEvent({ action: 'show', ts: 'B', show_sec: 10 }));
  assert.equal(ft.pending(), 1);
  ft.advance(10_000);
  assert.equal(c.visible, true);
  assert.equal(c.ts, 'B');
  ft.advance(5_000);
  assert.equal(c.visible, false);
});

test('ReplayController: disabled overlay (onShow false) never reports visible', () => {
  const ft = fakeTimers();
  const c = new replay.ReplayController({ ...ft, onShow: () => false });
  assert.equal(c.show(replay.parseReplayEvent({ action: 'show', ts: TS })), false);
  assert.equal(c.healthBlock().visible, false);
  assert.equal(ft.pending(), 0);
});

// ------------------------------------------------------------------ settings / window

test('overlayWindowOptions: hidden, non-focusable, no taskbar, frameless, fixed', () => {
  const o = replay.overlayWindowOptions({ bounds: { x: 0, y: 0, width: 1366, height: 582 }, opacity: 0.9, preloadPath: '/p.js' });
  assert.equal(o.show, false);
  assert.equal(o.focusable, false);
  assert.equal(o.skipTaskbar, true);
  assert.equal(o.frame, false);
  assert.equal(o.resizable, false);
  assert.equal(o.movable, false);
  assert.equal(o.alwaysOnTop, false, 'always-on-top only while showing');
  assert.equal(o.opacity, 0.9);
  assert.equal(o.webPreferences.contextIsolation, true);
  assert.equal(o.webPreferences.nodeIntegration, false);
  assert.equal(o.webPreferences.sandbox, true);
  assert.equal(o.webPreferences.preload, '/p.js');
});

test('computeOverlayBounds presets on a 1366x768 display', () => {
  const wa = { x: 0, y: 0, width: 1366, height: 728 };
  assert.deepEqual(replay.computeOverlayBounds('top80', wa), { x: 0, y: 0, width: 1366, height: 582 });
  assert.deepEqual(replay.computeOverlayBounds('full', wa), { x: 0, y: 0, width: 1366, height: 728 });
  const pip = replay.computeOverlayBounds('pip40', wa);
  assert.equal(pip.width, 546);
  assert.equal(pip.height, 291);
  assert.equal(pip.x + pip.width, 1366 - 12);
  assert.equal(pip.y + pip.height, 728 - 12);
  assert.deepEqual(replay.computeOverlayBounds('bogus', wa), replay.computeOverlayBounds('top80', wa));
});

test('sanitizeReplaySettings validates and keeps previous values', () => {
  assert.deepEqual(replay.sanitizeReplaySettings(undefined), { ...replay.DEFAULT_REPLAY_SETTINGS });
  const s = replay.sanitizeReplaySettings({ enabled: false, preset: 'pip40', opacity: 0.05, allowClicks: 'yes', showMetrics: false });
  assert.deepEqual(s, { enabled: false, preset: 'pip40', opacity: 0.3, allowClicks: false, showMetrics: false });
  const s2 = replay.sanitizeReplaySettings({ preset: 'nope', opacity: 'x' }, s);
  assert.equal(s2.preset, 'pip40');
  assert.equal(s2.opacity, 0.3);
  assert.equal(s2.enabled, false);
});

test('second-instance focus policy: SimWatch supervisor launches never focus', () => {
  assert.equal(replay.shouldFocusOnSecondInstance({ launchedBy: 'simwatch' }), false);
  assert.equal(replay.shouldFocusOnSecondInstance({ launchedBy: 'user' }), true);
  assert.equal(replay.shouldFocusOnSecondInstance(undefined), true);
});

test('focus audit: overlay code never focuses/shows/raises; main focuses only on second-instance', () => {
  const strip = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const overlaySrc = strip(fs.readFileSync(path.join(__dirname, '..', 'replayOverlay.js'), 'utf8'));
  assert.doesNotMatch(overlaySrc, /\.focus\(|\.show\(\)|moveTop|flashFrame/);
  assert.match(overlaySrc, /showInactive\(\)/);
  const mainSrc = strip(fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8'));
  assert.equal((mainSrc.match(/\.focus\(\)/g) || []).length, 1);
  assert.doesNotMatch(mainSrc, /\.show\(\)|moveTop|flashFrame|app\.focus/);
  const secondInstance = mainSrc.slice(mainSrc.indexOf("app.on('second-instance'"));
  assert.ok(secondInstance.indexOf('shouldFocusOnSecondInstance') < secondInstance.indexOf('.focus()'));
});

// ------------------------------------------------------------------ media resolution

test('resolveProxyFile: only basenames under <sessions>/<date>/proxy/', () => {
  const { sessions, root } = tmpSwings();
  const hit = media.resolveProxyFile(sessions, DATE, '001_7I_88mph_DTL.mp4');
  assert.ok(hit);
  assert.equal(hit.base, '001_7I_88mph_DTL.mp4');
  assert.equal(media.proxyMediaPath(DATE, hit.base), `/media/${DATE}/proxy/001_7I_88mph_DTL.mp4`);
  // traversal attempts collapse to a basename inside proxy/, which does not exist
  assert.equal(media.resolveProxyFile(sessions, DATE, '../../secret.mp4'), null);
  assert.equal(media.resolveProxyFile(sessions, '../x', '001_7I_88mph_DTL.mp4'), null);
  assert.equal(media.resolveProxyFile(sessions, DATE, 'missing.mp4'), null);
  // a symlink inside proxy/ pointing outside is rejected
  try {
    fs.symlinkSync(path.join(root, 'secret.mp4'), path.join(sessions, DATE, 'proxy', 'link.mp4'));
    assert.equal(media.resolveProxyFile(sessions, DATE, 'link.mp4'), null);
  } catch (err) {
    if (err.code !== 'EPERM') throw err; // Windows without symlink rights
  }
  const viaClip = media.findProxyForClip(sessions, DATE, '001_7I_88mph_FO.avi');
  assert.equal(viaClip.base, '001_7I_88mph_FO.mp4');
});

test('reference media: absolute paths only inside the allowed roots; request guard', () => {
  const { sessions, pros, goto, root } = tmpSwings();
  const roots = { sessions, goto, pros };
  const ref = media.resolveReferenceFile(roots, path.join(pros, 'Rory', 'proxy', 'Iron_DTL.mp4'));
  assert.equal(ref.key, 'pros');
  assert.deepEqual(ref.segments, ['Rory', 'proxy', 'Iron_DTL.mp4']);
  const url = media.referenceMediaPath(ref.key, ref.segments);
  assert.equal(url, '/refmedia/pros/Rory/proxy/Iron_DTL.mp4');
  const served = media.resolveRefMediaRequest(roots, url);
  assert.equal(served.ok, true);
  assert.equal(served.fullPath, ref.fullPath);
  assert.equal(media.resolveReferenceFile(roots, path.join(root, 'secret.mp4')), null);
  assert.equal(media.resolveRefMediaRequest(roots, '/refmedia/pros/%2E%2E/secret.mp4').ok, false);
  assert.equal(media.resolveRefMediaRequest(roots, '/refmedia/pros/..%2Fsecret.mp4').ok, false);
  assert.equal(media.resolveRefMediaRequest(roots, '/refmedia/etc/passwd.mp4').status, 403);
  assert.equal(media.resolveRefMediaRequest(roots, '/refmedia/pros/Rory/notes.txt').status, 403);
  assert.equal(media.resolveRefMediaRequest(roots, '/refmedia/pros/Rory/none.mp4').status, 404);
});

// ------------------------------------------------------------------ persistence

test('ProxyStore persists links (json fallback and sqlite)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shotlab-proxystore-'));
  const jsonPath = path.join(dir, 'proxies.json');
  const a = new ProxyStore({ jsonPath });
  a.set(TS, 'DTL', 'x_DTL.mp4', 4.3);
  a.set(TS, 'FO', 'x_FO.mp4');
  assert.equal(a.set(TS, 'SIDE', 'x.mp4'), false);
  const b = new ProxyStore({ jsonPath });
  assert.deepEqual(b.get(TS), { dtl: 'x_DTL.mp4', fo: 'x_FO.mp4', slowmo: 4.3 });
  assert.equal(b.get('nope'), null);

  let DatabaseSync = null;
  try { ({ DatabaseSync } = require('node:sqlite')); } catch { /* older node */ }
  if (DatabaseSync) {
    const db = new DatabaseSync(':memory:');
    const s = new ProxyStore({ db });
    s.set(TS, 'FO', 'y_FO.mp4', 4.1);
    s.set(TS, 'DTL', 'y_DTL.mp4');
    assert.deepEqual(s.get(TS), { dtl: 'y_DTL.mp4', fo: 'y_FO.mp4', slowmo: 4.1 });
  }
});

// ------------------------------------------------------------------ service wiring

function makeService(extra = {}) {
  const sw = tmpSwings();
  const ft = fakeTimers();
  const shown = [];
  const runtime = { kidsMode: false, shots: [], selectedShotId: null };
  const notes = [];
  const overlay = {
    enabled: true,
    show(p) { if (!this.enabled) return false; shown.push(p); return true; },
    hide() { shown.push('hide'); },
    pin(p) { shown.push(`pin:${p}`); },
  };
  const svc = createShotVideoService({
    sessionsDir: sw.sessions,
    refRoots: { sessions: sw.sessions, goto: sw.goto, pros: sw.pros },
    getObsPort: () => 8766,
    getRuntime: () => runtime,
    findShotById: (id) => runtime.shots.find((s) => s.id === id) || null,
    resolveClipFileOnDisk: (date, name) => {
      const p = path.join(sw.sessions, date, path.basename(name));
      return fs.existsSync(p) ? { fullPath: p, base: path.basename(name), sub: '', ext: '.mp4' } : null;
    },
    resolveClipMediaUrl: (date, name) => `http://127.0.0.1:8766/media/${date}/${name}`,
    notify: (e) => notes.push(e),
    overlay,
    proxyJsonPath: path.join(sw.root, 'proxies.json'),
    controllerOpts: ft,
    now: ft.now,
    ...extra,
  });
  svc.initStore(null);
  return { svc, sw, ft, shown, runtime, notes, overlay };
}

const analyzedShot = (over = {}) => ({
  id: 's1', ts: TS, activeClub: '7I', shotNum: 1,
  metrics: { effectiveCarry: 165.44, ballSpeed: 118.2, path: 2.13, faceToPath: -1.04 },
  scorecard: { overallGrade: 'green', score: 88 },
  shotShape: { name: 'Push Draw' },
  clipDtl: '001_7I_88mph_DTL.mp4', clipFo: '001_7I_88mph_FO.mp4',
  ...over,
});

test('service: proxy event attaches to the shot, persists, and notifies', () => {
  const { svc, runtime, notes, sw } = makeService();
  runtime.shots.push(analyzedShot({ clipDtl: null, clipFo: null }));
  assert.equal(svc.handleBridgeEvent('proxy', { ts: TS, date: DATE, angle: 'DTL', proxy: '001_7I_88mph_DTL.mp4', slowmo: 4.33 }), true);
  assert.equal(runtime.shots[0].proxyDtl, '001_7I_88mph_DTL.mp4');
  assert.deepEqual(notes, ['state']);
  const reloaded = new ProxyStore({ jsonPath: path.join(sw.root, 'proxies.json') });
  assert.equal(reloaded.get(TS).dtl, '001_7I_88mph_DTL.mp4');
  // re-analysis keeps the link via decorateShot (store lookup)
  const fresh = svc.decorateShot({ ts: TS, raw: {} }, null);
  assert.equal(fresh.proxyDtl, '001_7I_88mph_DTL.mp4');
  assert.equal(fresh.proxySlowmo, 4.33);
  assert.equal(svc.handleBridgeEvent('nope', {}), false);
});

test('service: proxy events are ignored in Kids Zone', () => {
  const { svc, runtime } = makeService();
  runtime.kidsMode = true;
  runtime.shots.push(analyzedShot());
  svc.handleBridgeEvent('proxy', { ts: TS, date: DATE, angle: 'DTL', proxy: '001_7I_88mph_DTL.mp4' });
  assert.equal(runtime.shots[0].proxyDtl, undefined);
});

test('service: replay show/hide drives the overlay and the health block', () => {
  const { svc, runtime, shown, ft } = makeService();
  runtime.shots.push(analyzedShot());
  svc.handleBridgeEvent('replay', {
    action: 'show', ts: TS, date: DATE, shot_num: 1, club: '7I',
    dtl: '001_7I_88mph_DTL.mp4', fo: 'missing_FO.mp4', show_sec: 8, pinned: false, mode: 'swing',
  });
  assert.equal(shown.length, 1);
  const p = shown[0];
  assert.equal(p.panes.length, 2);
  assert.equal(p.panes[0].url, `http://127.0.0.1:8766/media/${DATE}/proxy/001_7I_88mph_DTL.mp4`);
  assert.equal(p.panes[1].url, null, 'missing proxy -> "Video not ready" pane');
  assert.deepEqual(p.metrics, {
    source: 'analyzed', club: '7I', shotNum: 1, carry: 165.4, ballSpeed: 118.2, path: 2.1, faceToPath: -1,
    grade: 'green', score: 88, shape: 'Push Draw',
  });
  assert.deepEqual(svc.healthBlock(), { visible: true, ts: TS, since: ft.now() });
  svc.handleBridgeEvent('replay', { action: 'pin', pinned: true });
  svc.handleBridgeEvent('replay', { action: 'hide' });
  assert.deepEqual(shown.slice(1), ['pin:true', 'hide']);
  assert.equal(svc.healthBlock().visible, false);
});

test('service: compare replay resolves reference proxies; unknown shot uses event metrics', () => {
  const { svc, shown, sw } = makeService();
  svc.handleBridgeEvent('replay', {
    action: 'show', ts: TS, date: DATE, club: '7I', mode: 'compare', dtl: '001_7I_88mph_DTL.mp4', fo: null,
    ref_dtl: path.join(sw.pros, 'Rory', 'proxy', 'Iron_DTL.mp4'), ref_fo: null, ref_label: 'Rory', carry: 150,
  });
  const p = shown[0];
  assert.equal(p.mode, 'compare');
  assert.deepEqual(p.panes.map((x) => x.role), ['mine', 'ref']);
  assert.equal(p.panes[1].url, 'http://127.0.0.1:8766/refmedia/pros/Rory/proxy/Iron_DTL.mp4');
  assert.equal(p.metrics.source, 'event');
  assert.equal(p.metrics.carry, 150);
  assert.equal(p.metrics.club, '7I');
});

test('service: disabled overlay keeps health visible=false', () => {
  const { svc, overlay } = makeService();
  overlay.enabled = false;
  svc.handleBridgeEvent('replay', { action: 'show', ts: TS, date: DATE, dtl: '001_7I_88mph_DTL.mp4' });
  assert.equal(svc.healthBlock().visible, false);
});

test('service: getShotVideo prefers proxies, falls back to originals, reports processing', () => {
  const { svc, runtime, ft } = makeService();
  runtime.shots.push(analyzedShot());
  const v = svc.getShotVideo('s1');
  assert.equal(v.status, 'proxy', 'convention proxy/<stem>.mp4 found without any event');
  assert.equal(v.angles.DTL.isProxy, true);
  assert.equal(v.angles.DTL.hasOriginal, true);
  assert.equal(v.angles.FO.url, `http://127.0.0.1:8766/media/${DATE}/proxy/001_7I_88mph_FO.mp4`);
  assert.equal(JSON.stringify(v).includes(path.sep + 'Sessions'), false, 'no file paths to the renderer');

  runtime.shots.push(analyzedShot({ id: 's2', ts: new Date(ft.now()).toISOString(), clipDtl: '002_DTL.mp4', clipFo: null }));
  assert.equal(svc.getShotVideo('s2').status, 'processing');
  ft.advance(10 * 60 * 1000);
  assert.equal(svc.getShotVideo('s2').status, 'none');

  runtime.shots.push(analyzedShot({ id: 's3', ts: '2026-11-28T09:00:00', clipDtl: '001_7I_88mph_DTL.mp4', clipFo: null, proxyDtl: 'gone.mp4' }));
  // proxy named in the record is missing, but the conventional one exists -> still proxy
  assert.equal(svc.getShotVideo('s3').status, 'proxy');
  assert.equal(svc.getShotVideo('nope').ok, false);

  const cmp = svc.videoCompareUrls(analyzedShot());
  assert.equal(cmp.dtlIsProxy, true);
  assert.match(cmp.dtlUrl, /\/proxy\//);
});

test('service: original-only shots fall back with status original', () => {
  const { svc, runtime, sw } = makeService();
  fs.rmSync(path.join(sw.sessions, DATE, 'proxy'), { recursive: true });
  runtime.shots.push(analyzedShot({ ts: '2026-11-28T08:00:00' }));
  const v = svc.getShotVideo('s1');
  assert.equal(v.status, 'original');
  assert.equal(v.angles.DTL.isProxy, false);
  assert.equal(v.angles.DTL.url, `http://127.0.0.1:8766/media/${DATE}/001_7I_88mph_DTL.mp4`);
  assert.equal(v.angles.FO.url, null);
});
