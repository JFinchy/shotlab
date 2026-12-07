/**
 * ShotLab — swing positions (P1-P10) + tempo from SimWatch, for the Shot Video inspector and replay overlay.
 *
 * SimWatch (swing_phases.py) writes, per filed clip, <sessions>/<date>/phases/<clip stem>.json
 * ({fps, frames: {P1: {frame, source}}, tempo, confidence, stills: {P1: file, sequence: file}}) plus JPEG stills
 * in the same folder, and sends a bridge SSE `phases` event. Frames are SOURCE-clip frames: in a proxy (slow
 * motion baked in) a frame sits at frame / fps * slowmo seconds.
 *
 * No Electron imports (unit-tested). Every lookup reduces input to a basename and checks realpath containment
 * inside <sessions>/<date>/phases, like videoMedia.resolveProxyFile.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { SESSION_DATE_RE, safeVideoBasename } = require('./replay');

const PHASES_SUBDIR = 'phases';
const PHASES = Object.freeze([
  ['P1', 'Address'],
  ['P2', 'Shaft parallel back'],
  ['P3', 'Lead arm parallel back'],
  ['P4', 'Top'],
  ['P5', 'Lead arm parallel down'],
  ['P6', 'Shaft parallel down'],
  ['P7', 'Impact'],
  ['P8', 'Shaft parallel through'],
  ['P9', 'Trail arm parallel through'],
  ['P10', 'Finish'],
]);
const PHASE_KEYS = Object.freeze(PHASES.map(([k]) => k));
const PHASE_NAMES = Object.freeze(Object.fromEntries(PHASES));
const SOURCES = new Set(['motion', 'ball', 'estimate', 'user', 'other_angle']);
const STILL_RE = /^[^/\\\0]{1,220}\.jpe?g$/i;
const MAX_DOC_BYTES = 256 * 1024;

function realpathOrNull(p) {
  try {
    return fs.realpathSync(p);
  } catch {
    return null;
  }
}

/** "001_7I_DTL" from a clip or proxy name (any video extension), or null. */
function stemOf(name) {
  const base = safeVideoBasename(name);
  return base ? base.slice(0, base.length - path.extname(base).length) : null;
}

function isStillName(name) {
  return typeof name === 'string' && STILL_RE.test(name) && path.basename(name) === name && !name.startsWith('.');
}

/** The phases doc for a clip/proxy name, or null (missing, unreadable, outside the folder, or malformed). */
function resolvePhasesDoc(sessionsDir, sessionDate, clipName) {
  if (!sessionsDir || typeof sessionDate !== 'string' || !SESSION_DATE_RE.test(sessionDate)) return null;
  const stem = stemOf(clipName);
  if (!stem) return null;
  const realBase = realpathOrNull(path.resolve(sessionsDir));
  if (!realBase) return null;
  const real = realpathOrNull(path.resolve(realBase, sessionDate, PHASES_SUBDIR, `${stem}.json`));
  if (!real) return null;
  const rel = path.relative(realBase, real).split(path.sep);
  if (rel.length !== 3 || rel[0] !== sessionDate || rel[1] !== PHASES_SUBDIR) return null;
  try {
    const st = fs.statSync(real);
    if (!st.isFile() || st.size > MAX_DOC_BYTES) return null;
    const doc = JSON.parse(fs.readFileSync(real, 'utf8'));
    return validDoc(doc) ? { doc, stem, sessionDate } : null;
  } catch {
    return null;
  }
}

function validDoc(doc) {
  if (!doc || typeof doc !== 'object' || !doc.frames || typeof doc.frames !== 'object') return false;
  const fps = Number(doc.fps);
  return Number.isFinite(fps) && fps > 1 && fps <= 2000;
}

const PROXY_FPS = 60; // contract: proxies are encoded on a 60 fps timeline

/**
 * The slow-motion factor to map a clip's frames onto its video: 1 for the original clip; for a proxy the exact
 * factor SimWatch saved with the phases (proxy_slowmo), else fps / 60 (every source frame becomes one proxy
 * frame). The shot's stored slowmo is rounded (4.33 for 4.3333, a frame off by frame ~650) and is per shot, not
 * per angle, so it only wins when it is clearly a forced factor (video.proxy.slowmo), not a rounded fps / 60.
 */
function effectiveSlowmo({ isProxy = true, docSlowmo, storedSlowmo, fps } = {}) {
  if (!isProxy) return 1;
  const own = Number(docSlowmo);
  if (Number.isFinite(own) && own > 0) return own;
  const r = Number(fps);
  const natural = Number.isFinite(r) && r > 0 ? r / PROXY_FPS : null;
  const stored = Number(storedSlowmo);
  if (Number.isFinite(stored) && stored > 0 && (!natural || Math.abs(stored - natural) / natural > 0.01)) return stored;
  return natural || 1;
}

/** Video time of a frame's middle (seeking to its start can show the frame before after float error). */
function proxyTimeForFrame(frame, fps, slowmo) {
  const f = Number(frame);
  const r = Number(fps);
  if (!Number.isFinite(f) || !Number.isFinite(r) || r <= 0) return null;
  const k = Number(slowmo) > 0 ? Number(slowmo) : 1;
  return ((f + 0.5) / r) * k;
}

/** The frame on screen at video time t: the one whose interval contains t (floor, not round). */
function frameForProxyTime(t, fps, slowmo) {
  const sec = Number(t);
  const r = Number(fps);
  if (!Number.isFinite(sec) || !Number.isFinite(r) || r <= 0) return null;
  const k = Number(slowmo) > 0 ? Number(slowmo) : 1;
  return Math.max(0, Math.floor((sec / k) * r + 1e-6));
}

function cleanTempo(t) {
  if (!t || typeof t !== 'object') return null;
  const back = Number(t.backswing_s);
  const down = Number(t.downswing_s);
  const ratio = Number(t.ratio);
  if (![back, down, ratio].every((v) => Number.isFinite(v) && v > 0)) return null;
  return { backswingS: back, downswingS: down, ratio, label: `${ratio.toFixed(1)} : 1` };
}

/** Renderer-facing summary (no file paths): positions in P order with still URLs from stillUrl(file). */
function summarizePhases(found, stillUrl = () => null, media = {}) {
  if (!found || !found.doc) return null;
  const { doc } = found;
  const stills = doc.stills && typeof doc.stills === 'object' ? doc.stills : {};
  // a correction re-saves a still under the same name: a new query string stops Chromium showing the cached one
  const rev = typeof (doc.stills_at || doc.analyzed_at) === 'string' ? (doc.stills_at || doc.analyzed_at) : '';
  const urlFor = (file) => {
    const u = stillUrl(file);
    return u && rev ? `${u}${u.includes('?') ? '&' : '?'}v=${encodeURIComponent(rev)}` : u;
  };
  const positions = [];
  for (const key of PHASE_KEYS) {
    const f = doc.frames[key];
    if (!f || !Number.isInteger(f.frame) || f.frame < 0) continue;
    const source = SOURCES.has(f.source) ? f.source : 'motion';
    positions.push({
      key,
      name: PHASE_NAMES[key],
      frame: f.frame,
      source,
      still: isStillName(stills[key]) ? urlFor(stills[key]) : null,
    });
  }
  if (!positions.length) return null;
  return {
    fps: Number(doc.fps),
    // slow-motion factor for the video this angle plays (media.isProxy false: the original clip)
    slowmo: effectiveSlowmo({ isProxy: media.isProxy !== false, docSlowmo: doc.proxy_slowmo, storedSlowmo: media.storedSlowmo, fps: doc.fps }),
    confidence: typeof doc.confidence === 'string' ? doc.confidence : null,
    tempo: cleanTempo(doc.tempo),
    positions,
    sequence: isStillName(stills.sequence) ? urlFor(stills.sequence) : null,
  };
}

function stillMediaPath(sessionDate, file) {
  return `/media/${sessionDate}/${PHASES_SUBDIR}/${encodeURIComponent(file)}`;
}

/** Bridge SSE `phases` -> {ts, date, angle, clip, tempo} or null. */
function parsePhasesEvent(doc) {
  if (!doc || typeof doc !== 'object' || typeof doc.ts !== 'string' || !doc.ts) return null;
  const angle = doc.angle === 'FO' ? 'FO' : 'DTL';
  const date = typeof doc.date === 'string' && SESSION_DATE_RE.test(doc.date) ? doc.date : doc.ts.slice(0, 10);
  return { ts: doc.ts, date, angle, clip: safeVideoBasename(doc.clip), tempo: cleanTempo(doc.tempo) };
}

/** Mark shots for a `phases` event (tempo for the strip, a revision so the inspector re-fetches). Returns count. */
function applyPhasesToShots(shots, evt) {
  if (!evt || !Array.isArray(shots)) return 0;
  let n = 0;
  for (const s of shots) {
    if (!s || s.ts !== evt.ts) continue;
    if (evt.tempo && (evt.angle === 'DTL' || !s.swingTempo)) s.swingTempo = evt.tempo;
    s.phasesRev = (s.phasesRev || 0) + 1;
    n += 1;
  }
  return n;
}

/** POST /api/phases body for "set this position at the current video time", or {error}. */
function buildPhaseCorrection({ sessionDate, clipName, phase, timeSec, fps, slowmo }) {
  if (!PHASE_NAMES[phase]) return { error: 'Unknown swing position.' };
  if (typeof sessionDate !== 'string' || !SESSION_DATE_RE.test(sessionDate)) return { error: 'No session date.' };
  const base = safeVideoBasename(clipName);
  if (!base) return { error: 'No clip for this angle.' };
  const frame = frameForProxyTime(timeSec, fps, slowmo);
  if (frame === null) return { error: 'No video time.' };
  return { body: { date: sessionDate, clip: base, frames: { [phase]: frame } }, frame };
}

module.exports = {
  PHASES_SUBDIR,
  PHASE_KEYS,
  PHASE_NAMES,
  stemOf,
  isStillName,
  resolvePhasesDoc,
  proxyTimeForFrame,
  frameForProxyTime,
  effectiveSlowmo,
  summarizePhases,
  stillMediaPath,
  parsePhasesEvent,
  applyPhasesToShots,
  buildPhaseCorrection,
  cleanTempo,
};
