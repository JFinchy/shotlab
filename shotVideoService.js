/**
 * ShotLab — swing video service (main process glue, Electron-free so it can be unit-tested).
 *
 * Owns: bridge `proxy` / `replay` handling, the replay state machine + overlay driving, proxy
 * persistence, per-shot media resolution (proxy first, original fallback) for the Live Telemetry
 * inspector and Video Compare, and the IPC handlers for those. main.js only wires hooks into it.
 */
'use strict';

const {
  parseProxyEvent,
  parseReplayEvent,
  planReplayPanes,
  buildReplayMetrics,
  applyProxyToShots,
  proxiesFromRaw,
  proxyNameForClip,
  ReplayController,
} = require('./replay');
const media = require('./videoMedia');
const phasesLib = require('./swingPhases');
const { ProxyStore } = require('./engine/proxyStore');

const ANGLES = ['DTL', 'FO'];

function createShotVideoService(deps) {
  const {
    sessionsDir,
    refRoots,
    getObsPort,
    getRuntime,
    findShotById,
    resolveClipFileOnDisk,
    resolveClipMediaUrl,
    isQuarantined = () => false,
    isKidsShot = () => false,
    notify = () => {},
    overlay = null,
    shell = null,
    proxyJsonPath = null,
    controllerOpts = {},
    now = Date.now,
    processingGraceMs = 180000, // a fresh shot without a proxy is "processing" for this long
    log = console,
    postSimwatch = null, // (path, body) => Promise<{ok, status, body, error}>: SimWatch bridge POST
  } = deps;

  let store = null;
  const baseUrl = () => `http://127.0.0.1:${getObsPort()}`;

  const controller = new ReplayController({
    ...controllerOpts,
    onShow: (evt) => (overlay ? overlay.show(buildReplayPayload(evt)) : false),
    onHide: () => overlay && overlay.hide(),
    onPin: (pinned) => overlay && overlay.pin(pinned),
  });

  function initStore(swingDb) {
    try {
      store = new ProxyStore({ db: swingDb && swingDb.db ? swingDb.db : null, jsonPath: proxyJsonPath });
    } catch (err) {
      log.warn?.('[ShotLab] Proxy store unavailable:', err.message);
      store = null;
    }
    return store;
  }

  // ------------------------------------------------------------------ per-shot media

  function shotFields(item) {
    const isAnalyzed = Boolean(item && item.metrics && item.activeClub);
    const ts = item?.ts || null;
    let raw = isAnalyzed ? item.raw : null;
    if (!isAnalyzed && item && typeof item.raw_json === 'string') {
      try { raw = JSON.parse(item.raw_json); } catch { raw = null; }
    }
    return {
      isAnalyzed,
      ts,
      sessionDate: item?.session_date || (ts ? String(ts).slice(0, 10) : null),
      club: isAnalyzed ? item.activeClub : (item?.club || null),
      clip: {
        DTL: isAnalyzed ? (item.clipDtl || null) : (item?.clip_dtl || null),
        FO: isAnalyzed ? (item.clipFo || null) : (item?.clip_fo || null),
      },
      proxy: { DTL: item?.proxyDtl || null, FO: item?.proxyFo || null },
      slowmo: item?.proxySlowmo ?? null,
      raw,
    };
  }

  /** Proxy names for a shot: in-memory -> persisted link -> shots.jsonl record -> naming convention. */
  function proxyCandidates(f) {
    const stored = store && f.ts ? safeGet(() => store.get(f.ts)) : null;
    const fromRaw = proxiesFromRaw(f.raw);
    const out = {};
    for (const a of ANGLES) {
      const key = a === 'DTL' ? 'dtl' : 'fo';
      out[a] = [f.proxy[a], stored?.[key], fromRaw[key], proxyNameForClip(f.clip[a])].filter(Boolean);
    }
    out.slowmo = f.slowmo ?? stored?.slowmo ?? fromRaw.slowmo ?? null;
    return out;
  }

  /** { sessionDate, slowmo, DTL: {proxy, original}, FO: {...} } with file paths and URLs (main-side only). */
  function resolveShotMedia(item) {
    if (!item) return null;
    const f = shotFields(item);
    const cands = proxyCandidates(f);
    const res = { ts: f.ts, club: f.club, sessionDate: f.sessionDate, slowmo: cands.slowmo };
    for (const a of ANGLES) {
      let proxy = null;
      for (const name of cands[a]) {
        const hit = media.resolveProxyFile(sessionsDir, f.sessionDate, name);
        if (hit) {
          proxy = { name: hit.base, path: hit.fullPath, url: baseUrl() + media.proxyMediaPath(hit.sessionDate, hit.base) };
          break;
        }
      }
      let original = null;
      const hit = f.clip[a] ? resolveClipFileOnDisk(f.sessionDate, f.clip[a]) : null;
      if (hit) original = { name: hit.base, path: hit.fullPath, url: resolveClipMediaUrl(f.sessionDate, f.clip[a]) };
      res[a] = { proxy, original, expectedProxy: Boolean(cands[a].length) };
    }
    return res;
  }

  /** Renderer-facing summary (no file paths). status: proxy | original | processing | none. */
  function getShotVideo(shotId) {
    const item = findShotById(shotId);
    if (!item) return { ok: false, error: 'Shot not found.' };
    const m = resolveShotMedia(item);
    const angles = {};
    let anyProxy = false;
    let anyOriginal = false;
    let anyExpected = false;
    for (const a of ANGLES) {
      const e = m[a];
      anyProxy = anyProxy || Boolean(e.proxy);
      anyOriginal = anyOriginal || Boolean(e.original);
      anyExpected = anyExpected || e.expectedProxy;
      angles[a] = {
        url: e.proxy ? e.proxy.url : (e.original ? e.original.url : null),
        isProxy: Boolean(e.proxy),
        hasOriginal: Boolean(e.original),
        name: e.proxy ? e.proxy.name : (e.original ? e.original.name : null),
      };
    }
    const tsMs = Date.parse(m.ts || '');
    const age = Number.isFinite(tsMs) ? now() - tsMs : Infinity;
    const fresh = age < processingGraceMs && age > -processingGraceMs;
    let status = 'none';
    if (anyProxy) status = 'proxy';
    else if (fresh && (anyOriginal || anyExpected)) status = 'processing';
    else if (anyOriginal) status = 'original';
    const phases = {};
    for (const a of ANGLES) {
      phases[a] = phasesFor(m.sessionDate, angles[a].name, { isProxy: angles[a].isProxy, storedSlowmo: m.slowmo });
    }
    const tempo = phases.DTL?.tempo || phases.FO?.tempo || null;
    return {
      ok: true, shotId: item.id, ts: m.ts, club: m.club, sessionDate: m.sessionDate, slowmo: m.slowmo, status, angles,
      phases, tempo,
    };
  }

  /** Swing positions for one clip/proxy name (renderer-facing, still URLs served from <date>/phases/). */
  function phasesFor(sessionDate, name, media = {}) {
    if (!name) return null;
    const found = phasesLib.resolvePhasesDoc(sessionsDir, sessionDate, name);
    return phasesLib.summarizePhases(found, (file) => baseUrl() + phasesLib.stillMediaPath(found.sessionDate, file), media);
  }

  /** Inspector "Set": this angle's video time becomes swing position `phase` (SimWatch re-saves + relearns). */
  async function setSwingPhase(opts = {}) {
    const item = findShotById(typeof opts.shotId === 'string' ? opts.shotId : null);
    if (!item) return { ok: false, error: 'Shot not found.' };
    if (typeof postSimwatch !== 'function') return { ok: false, error: 'SimWatch is not connected.' };
    const angle = opts.angle === 'FO' ? 'FO' : 'DTL';
    const m = resolveShotMedia(item);
    const e = m[angle];
    const name = e.proxy?.name || e.original?.name || null;
    const found = name ? phasesLib.resolvePhasesDoc(sessionsDir, m.sessionDate, name) : null;
    if (!found) return { ok: false, error: `No swing positions for the ${angle} clip yet.` };
    const plan = phasesLib.buildPhaseCorrection({
      sessionDate: m.sessionDate,
      clipName: name,
      phase: opts.phase,
      timeSec: opts.timeSec,
      fps: found.doc.fps,
      // exact factor (not the shot's rounded one): proxies keep every source frame on a 60 fps timeline
      slowmo: phasesLib.effectiveSlowmo({
        isProxy: Boolean(e.proxy), docSlowmo: found.doc.proxy_slowmo, storedSlowmo: m.slowmo, fps: found.doc.fps,
      }),
    });
    if (plan.error) return { ok: false, error: plan.error };
    const res = await postSimwatch('/api/phases', plan.body);
    if (!res || !res.ok) {
      return { ok: false, error: res?.body?.error || res?.error || `SimWatch answered ${res?.status ?? '?'}` };
    }
    return { ok: true, frame: plan.frame, changes: res.body?.changes || [], tempo: phasesLib.cleanTempo(res.body?.tempo) };
  }

  /** Video Compare: prefer proxies, fall back to the original clip URLs. */
  function videoCompareUrls(item) {
    const m = resolveShotMedia(item);
    if (!m) return null;
    return {
      dtlUrl: m.DTL.proxy?.url || m.DTL.original?.url || null,
      foUrl: m.FO.proxy?.url || m.FO.original?.url || null,
      dtlIsProxy: Boolean(m.DTL.proxy),
      foIsProxy: Boolean(m.FO.proxy),
      proxySlowmo: m.slowmo,
    };
  }

  function openShotVideo(opts = {}) {
    const shotId = typeof opts.shotId === 'string' ? opts.shotId : null;
    const angle = opts.angle === 'FO' ? 'FO' : 'DTL';
    const action = opts.action === 'folder' ? 'folder' : 'kinovea';
    const item = findShotById(shotId);
    if (!item || !shell) return { ok: false, error: 'Shot not found.' };
    const m = resolveShotMedia(item);
    const e = m[angle];
    if (action === 'kinovea') {
      if (!e.original) return { ok: false, error: `No original ${angle} clip on disk for this shot.` };
      // Explicit user click: opening the clip in its default app (Kinovea) is expected to take focus.
      return Promise.resolve(shell.openPath(e.original.path)).then((err) => (err ? { ok: false, error: err } : { ok: true }));
    }
    const target = e.original || e.proxy;
    if (!target) return { ok: false, error: `No ${angle} clip on disk for this shot.` };
    shell.showItemInFolder(target.path);
    return { ok: true };
  }

  // ------------------------------------------------------------------ replay

  function findAnalyzedByTs(ts) {
    if (!ts) return null;
    const rt = getRuntime();
    return (rt.shots || []).find((s) => s.ts === ts && !s.isPreviewSeed) || null;
  }

  function buildReplayPayload(evt) {
    const panes = planReplayPanes(evt).map((p) => {
      let url = null;
      if (p.source === 'proxy') {
        const hit = media.resolveProxyFile(sessionsDir, evt.date, p.name);
        if (hit) url = baseUrl() + media.proxyMediaPath(hit.sessionDate, hit.base);
      } else {
        const hit = media.resolveReferenceFile(refRoots, p.name);
        if (hit) url = baseUrl() + media.referenceMediaPath(hit.key, hit.segments);
      }
      return { role: p.role, angle: p.angle, label: p.label, url };
    });
    const analyzed = findAnalyzedByTs(evt.ts);
    const metrics = buildReplayMetrics(analyzed, evt);
    if (metrics && evt.mode !== 'compare') {
      const own = evt.dtl ? phasesFor(evt.date, evt.dtl) : null;
      const tempo = own?.tempo || (evt.fo ? phasesFor(evt.date, evt.fo)?.tempo : null) || analyzed?.swingTempo || null;
      if (tempo) metrics.tempo = tempo.label;
    }
    return {
      ts: evt.ts,
      shotNum: evt.shotNum,
      club: analyzed?.activeClub || evt.club,
      mode: evt.mode,
      pinned: evt.pinned,
      showSec: evt.showSec,
      refLabel: evt.refLabel,
      panes,
      metrics,
    };
  }

  /** Settings "Test replay": show the given (or current) shot's proxies for a few seconds. */
  function testReplay(shotId) {
    const rt = getRuntime();
    const item = shotId ? findShotById(shotId) : ((rt.shots || []).find((s) => s.id === rt.selectedShotId) || (rt.shots || [])[0]);
    if (!item) return { ok: false, error: 'No shot to replay.' };
    const m = resolveShotMedia(item);
    if (!m.DTL.proxy && !m.FO.proxy) return { ok: false, error: 'This shot has no proxy video yet.' };
    const shown = controller.show({
      action: 'show',
      ts: m.ts,
      date: m.sessionDate,
      shotNum: item.shotNum ?? null,
      club: m.club,
      dtl: m.DTL.proxy?.name || null,
      fo: m.FO.proxy?.name || null,
      showSec: 6,
      pinned: false,
      mode: 'swing',
      refDtl: null,
      refFo: null,
      refLabel: null,
      raw: {},
    });
    return shown ? { ok: true } : { ok: false, error: 'Replay overlay is disabled in Settings.' };
  }

  // ------------------------------------------------------------------ bridge + shots

  /** Handle bridge SSE `proxy` / `replay`. Returns true when the event was recognised. */
  function handleBridgeEvent(evtName, doc) {
    if (evtName === 'proxy') {
      const rt = getRuntime();
      if (rt.kidsMode || isQuarantined(doc)) return true;
      const p = parseProxyEvent(doc);
      if (!p) return true;
      if (store) safeGet(() => store.set(p.ts, p.angle, p.proxy, p.slowmo));
      if (applyProxyToShots(rt.shots, p) > 0) notify('state');
      return true;
    }
    if (evtName === 'replay') {
      const replay = parseReplayEvent(doc);
      // The pop-up never covers the Kids Zone, and a Kids Zone swing is not played back after it either.
      if (replay?.action === 'show' && (getRuntime().kidsMode || isKidsShot(doc))) return true;
      controller.handle(replay);
      return true;
    }
    if (evtName === 'phases') {
      const rt = getRuntime();
      if (rt.kidsMode || isQuarantined(doc)) return true;
      if (phasesLib.applyPhasesToShots(rt.shots, phasesLib.parsePhasesEvent(doc)) > 0) notify('state');
      return true;
    }
    return false;
  }

  /** Carry proxy links onto a freshly (re)analyzed shot from its previous copy / the store / its raw record. */
  function decorateShot(analyzed, prev) {
    if (!analyzed) return analyzed;
    const src = prev || {};
    const stored = store && analyzed.ts ? safeGet(() => store.get(analyzed.ts)) : null;
    const fromRaw = proxiesFromRaw(analyzed.raw);
    analyzed.proxyDtl = analyzed.proxyDtl || src.proxyDtl || stored?.dtl || fromRaw.dtl || null;
    analyzed.proxyFo = analyzed.proxyFo || src.proxyFo || stored?.fo || fromRaw.fo || null;
    analyzed.proxySlowmo = analyzed.proxySlowmo ?? src.proxySlowmo ?? stored?.slowmo ?? fromRaw.slowmo ?? null;
    analyzed.swingTempo = analyzed.swingTempo || src.swingTempo || phasesLib.cleanTempo(analyzed.raw?.tempo) || null;
    analyzed.phasesRev = analyzed.phasesRev || src.phasesRev || 0;
    return analyzed;
  }

  function registerIpc(ipcMain) {
    ipcMain.handle('shotlab:get-shot-video', (_e, shotId) => getShotVideo(typeof shotId === 'string' ? shotId : null));
    ipcMain.handle('shotlab:open-shot-video', (_e, opts) => openShotVideo(opts && typeof opts === 'object' ? opts : {}));
    ipcMain.handle('shotlab:test-replay', (_e, shotId) => testReplay(typeof shotId === 'string' ? shotId : null));
    ipcMain.handle('shotlab:hide-replay', () => ({ ok: controller.hide('user') }));
    ipcMain.handle('shotlab:set-swing-phase', (_e, opts) => setSwingPhase(opts && typeof opts === 'object' ? opts : {}));
  }

  function safeGet(fn) {
    try {
      return fn();
    } catch (err) {
      log.warn?.('[ShotLab] proxy store error:', err.message);
      return null;
    }
  }

  return {
    controller,
    initStore,
    resolveShotMedia,
    getShotVideo,
    setSwingPhase,
    videoCompareUrls,
    openShotVideo,
    buildReplayPayload,
    testReplay,
    handleBridgeEvent,
    decorateShot,
    registerIpc,
    healthBlock: () => controller.healthBlock(),
    resolveRefMedia: (pathname) => media.resolveRefMediaRequest(refRoots, pathname),
    streamVideoFile: media.streamVideoFile,
    dispose: () => controller.dispose(),
  };
}

module.exports = { createShotVideoService };
