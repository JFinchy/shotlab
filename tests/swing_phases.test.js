'use strict';

// Swing positions (P1-P10) + tempo from SimWatch: phases file lookup, time <-> frame math, the `phases` SSE event,
// the inspector's getShotVideo().phases, the replay strip's tempo and the "Set at this frame" correction.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const sp = require('../swingPhases');
const { createShotVideoService } = require('../shotVideoService');

const TS = '2026-11-30T10:15:30.123';
const DATE = '2026-11-30';
const STEM = '001_7I_88mph_DTL';

function phasesDoc(over = {}) {
  return {
    fps: 260,
    confidence: 'high',
    angle: 'DTL',
    frames: {
      P1: { frame: 90, source: 'motion' },
      P4: { frame: 310, source: 'motion' },
      P6: { frame: 370, source: 'estimate' },
      P7: { frame: 390, source: 'ball' },
      P10: { frame: 727, source: 'estimate' },
    },
    tempo: { backswing_s: 0.846, downswing_s: 0.308, ratio: 2.75, label: '2.7 : 1' },
    stills: { P1: `${STEM}_P01_Address.jpg`, P7: `${STEM}_P07_Impact.jpg`, sequence: `${STEM}_sequence.jpg`, P4: '../evil.jpg' },
    ...over,
  };
}

function tmpSessions(doc = phasesDoc()) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'shotlab-phases-'));
  const sessions = path.join(root, 'Sessions');
  fs.mkdirSync(path.join(sessions, DATE, 'proxy'), { recursive: true });
  fs.mkdirSync(path.join(sessions, DATE, 'phases'), { recursive: true });
  fs.writeFileSync(path.join(sessions, DATE, 'proxy', `${STEM}.mp4`), 'x');
  fs.writeFileSync(path.join(sessions, DATE, `${STEM}.mp4`), 'x');
  if (doc) fs.writeFileSync(path.join(sessions, DATE, 'phases', `${STEM}.json`), JSON.stringify(doc));
  fs.writeFileSync(path.join(root, `${STEM}.json`), JSON.stringify(phasesDoc({ fps: 999 })));
  return { root, sessions };
}

test('stemOf / isStillName reduce input to safe basenames', () => {
  assert.equal(sp.stemOf(`${STEM}.mp4`), STEM);
  assert.equal(sp.stemOf(`C:\\x\\..\\${STEM}.avi`), STEM);
  assert.equal(sp.stemOf('notes.txt'), null);
  assert.equal(sp.isStillName(`${STEM}_P07_Impact.jpg`), true);
  assert.equal(sp.isStillName('../evil.jpg'), false);
  assert.equal(sp.isStillName('a.png'), false);
});

test('resolvePhasesDoc finds <date>/phases/<stem>.json by clip or proxy name, and nothing else', () => {
  const { sessions } = tmpSessions();
  const hit = sp.resolvePhasesDoc(sessions, DATE, `${STEM}.mp4`);
  assert.equal(hit.doc.fps, 260);
  assert.equal(hit.stem, STEM);
  assert.equal(sp.resolvePhasesDoc(sessions, '../x', `${STEM}.mp4`), null);
  assert.equal(sp.resolvePhasesDoc(sessions, DATE, '002_DR_DTL.mp4'), null);
  fs.writeFileSync(path.join(sessions, DATE, 'phases', '003_DTL.json'), '{"fps": 0, "frames": {}}');
  assert.equal(sp.resolvePhasesDoc(sessions, DATE, '003_DTL.mp4'), null, 'invalid fps rejected');
});

test('proxy time <-> source frame (slow motion baked in)', () => {
  assert.equal(sp.proxyTimeForFrame(390, 260, 4.33).toFixed(3), (390.5 / 260 * 4.33).toFixed(3), 'mid-frame');
  assert.equal(sp.frameForProxyTime(sp.proxyTimeForFrame(390, 260, 4.33), 260, 4.33), 390);
  assert.equal(sp.frameForProxyTime(1.5, 260, null), 390, 'original clip: no slow motion');
  assert.equal(sp.frameForProxyTime(-3, 260, 4), 0);
  assert.equal(sp.proxyTimeForFrame(10, 0, 4), null);
});

test('exact slow motion: every late frame seeks to itself and Set reads it back', () => {
  const k = sp.effectiveSlowmo({ isProxy: true, storedSlowmo: 4.33, fps: 260 });
  assert.equal(k, 260 / 60, 'a rounded fps/60 is replaced by the exact factor');
  for (const f of [0, 1, 400, 650, 800, 1000]) {
    const t = sp.proxyTimeForFrame(f, 260, k);
    assert.equal(Math.floor(t * 60), f, `proxy frame on screen for ${f}`);
    assert.equal(sp.frameForProxyTime(t, 260, k), f);
  }
  assert.equal(sp.effectiveSlowmo({ isProxy: true, docSlowmo: 4.3333, storedSlowmo: 9, fps: 260 }), 4.3333, 'saved with the clip');
  assert.equal(sp.effectiveSlowmo({ isProxy: true, storedSlowmo: 2, fps: 260 }), 2, 'a forced factor is kept');
  assert.equal(sp.effectiveSlowmo({ isProxy: false, storedSlowmo: 4.33, fps: 260 }), 1, 'original clip');
});

test('summarizePhases: P order, still URLs only for safe names, tempo cleaned', () => {
  const s = sp.summarizePhases({ doc: phasesDoc(), sessionDate: DATE }, (f) => `u/${f}`);
  assert.deepEqual(s.positions.map((p) => p.key), ['P1', 'P4', 'P6', 'P7', 'P10']);
  assert.equal(s.positions.find((p) => p.key === 'P7').still, `u/${STEM}_P07_Impact.jpg`);
  assert.equal(s.positions.find((p) => p.key === 'P4').still, null, 'unsafe still name dropped');
  assert.equal(s.sequence, `u/${STEM}_sequence.jpg`);
  assert.deepEqual(s.tempo, { backswingS: 0.846, downswingS: 0.308, ratio: 2.75, label: '2.8 : 1' });
  assert.equal(sp.summarizePhases(null), null);
  const fixed = sp.summarizePhases({ doc: phasesDoc({ analyzed_at: '2026-11-30T10:00:00', stills_at: '2026-11-30T10:05:00' }) }, (f) => `u/${f}`);
  assert.equal(fixed.positions.find((p) => p.key === 'P7').still, `u/${STEM}_P07_Impact.jpg?v=2026-11-30T10%3A05%3A00`, 'cache-buster after a correction');
  assert.equal(fixed.sequence, `u/${STEM}_sequence.jpg?v=2026-11-30T10%3A05%3A00`);
});

test('parsePhasesEvent + applyPhasesToShots: tempo prefers DTL, revision bumps', () => {
  const evt = sp.parsePhasesEvent({ ts: TS, angle: 'FO', clip: '../001_FO.mp4', tempo: { backswing_s: 0.9, downswing_s: 0.3, ratio: 3 } });
  assert.equal(evt.date, DATE);
  assert.equal(evt.clip, '001_FO.mp4');
  const shots = [{ ts: TS }, { ts: 'other' }];
  assert.equal(sp.applyPhasesToShots(shots, evt), 1);
  assert.equal(shots[0].swingTempo.label, '3.0 : 1');
  assert.equal(shots[0].phasesRev, 1);
  sp.applyPhasesToShots(shots, { ...evt, angle: 'DTL', tempo: { backswingS: 1, downswingS: 0.5, ratio: 2, label: '2.0 : 1' } });
  assert.equal(shots[0].swingTempo.label, '2.0 : 1');
  assert.equal(sp.parsePhasesEvent({ angle: 'DTL' }), null);
});

test('buildPhaseCorrection validates and converts the video time', () => {
  const ok = sp.buildPhaseCorrection({ sessionDate: DATE, clipName: `${STEM}.mp4`, phase: 'P6', timeSec: 6.5, fps: 260, slowmo: 4.33 });
  assert.deepEqual(ok.body, { date: DATE, clip: `${STEM}.mp4`, frames: { P6: Math.round(6.5 / 4.33 * 260) } });
  assert.match(sp.buildPhaseCorrection({ sessionDate: DATE, clipName: 'a.mp4', phase: 'P11', timeSec: 1, fps: 260 }).error, /Unknown/);
  assert.match(sp.buildPhaseCorrection({ sessionDate: 'x', clipName: 'a.mp4', phase: 'P6', timeSec: 1, fps: 260 }).error, /date/);
});

function makeService(extra = {}) {
  const { root, sessions } = tmpSessions(extra.doc === undefined ? phasesDoc() : extra.doc);
  const runtime = { kidsMode: false, shots: [{ id: 's1', ts: TS, activeClub: '7I', shotNum: 1, metrics: { carry: 160 }, clipDtl: `${STEM}.mp4`, proxySlowmo: 4.33 }], selectedShotId: 's1' };
  const posts = [];
  const notes = [];
  const shown = [];
  const svc = createShotVideoService({
    sessionsDir: sessions,
    refRoots: { sessions, goto: path.join(root, 'goto'), pros: path.join(root, 'pros') },
    getObsPort: () => 8766,
    getRuntime: () => runtime,
    findShotById: (id) => runtime.shots.find((s) => s.id === id) || null,
    resolveClipFileOnDisk: (date, name) => {
      const p = path.join(sessions, date, path.basename(name));
      return fs.existsSync(p) ? { fullPath: p, base: path.basename(name), sub: '', ext: '.mp4' } : null;
    },
    resolveClipMediaUrl: (date, name) => `http://127.0.0.1:8766/media/${date}/${name}`,
    notify: (e) => notes.push(e),
    overlay: { show: (p) => { shown.push(p); return true; }, hide() {}, pin() {} },
    proxyJsonPath: path.join(root, 'proxies.json'),
    postSimwatch: async (urlPath, body) => {
      posts.push({ urlPath, body });
      return extra.postResult || { ok: true, status: 200, body: { ok: true, changes: [{ phase: 'P6' }], tempo: { backswing_s: 0.8, downswing_s: 0.3, ratio: 2.67 } } };
    },
  });
  svc.initStore(null);
  return { svc, runtime, posts, notes, shown, sessions };
}

test('service: getShotVideo carries phases with served still URLs and tempo', () => {
  const { svc } = makeService();
  const v = svc.getShotVideo('s1');
  assert.equal(v.phases.DTL.positions.length, 5);
  assert.equal(v.phases.DTL.positions[0].still, `http://127.0.0.1:8766/media/${DATE}/phases/${STEM}_P01_Address.jpg`);
  assert.equal(v.phases.FO, null);
  assert.equal(v.phases.DTL.slowmo, 260 / 60, 'exact per-angle factor, not the shot\'s rounded 4.33');
  assert.equal(v.tempo.label, '2.8 : 1');
  assert.equal(JSON.stringify(v).includes(`${path.sep}Sessions`), false, 'no file paths to the renderer');
});

test('service: no phases file yet -> phases null, no crash', () => {
  const { svc } = makeService({ doc: null });
  const v = svc.getShotVideo('s1');
  assert.equal(v.phases.DTL, null);
  assert.equal(v.tempo, null);
});

test('service: setSwingPhase posts the source frame for the proxy time', async () => {
  const { svc, posts } = makeService();
  const res = await svc.setSwingPhase({ shotId: 's1', angle: 'DTL', phase: 'P6', timeSec: 6.5 });
  assert.equal(res.ok, true);
  assert.deepEqual(posts[0], { urlPath: '/api/phases', body: { date: DATE, clip: `${STEM}.mp4`, frames: { P6: Math.round(6.5 / 4.33 * 260) } } });
  assert.equal(res.tempo.label, '2.7 : 1');
  const missing = await svc.setSwingPhase({ shotId: 's1', angle: 'FO', phase: 'P6', timeSec: 1 });
  assert.equal(missing.ok, false);
  assert.equal(posts.length, 1);
});

test('service: setSwingPhase reports SimWatch errors', async () => {
  const { svc } = makeService({ postResult: { ok: false, status: 404, body: { error: 'no clip' } } });
  const res = await svc.setSwingPhase({ shotId: 's1', angle: 'DTL', phase: 'P6', timeSec: 2 });
  assert.deepEqual(res, { ok: false, error: 'no clip' });
});

test('service: phases event marks the shot; replay strip shows tempo', () => {
  const { svc, runtime, notes, shown } = makeService();
  assert.equal(svc.handleBridgeEvent('phases', { ts: TS, angle: 'DTL', clip: `${STEM}.mp4`, tempo: { backswing_s: 0.9, downswing_s: 0.3, ratio: 3 } }), true);
  assert.equal(runtime.shots[0].phasesRev, 1);
  assert.deepEqual(notes, ['state']);
  svc.handleBridgeEvent('replay', { action: 'show', ts: TS, date: DATE, dtl: `${STEM}.mp4`, show_sec: 10, mode: 'swing' });
  assert.equal(shown[0].metrics.tempo, '2.8 : 1', 'tempo from the phases file');
});
