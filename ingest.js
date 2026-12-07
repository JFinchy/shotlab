/**
 * ShotLab — direct shot ingest (POST /api/ingest/shot on ShotLab's local server).
 *
 * Any launch monitor connector can push shots straight into ShotLab with no companion bridge running.
 * Pure request validation lives here so it can be unit-tested without Electron; main.js routes the
 * accepted shot exactly like a shot from the bridge's SSE stream. The format is documented in
 * docs/SHOT_INGEST.md.
 *
 * Accepted bodies (JSON):
 *   - ShotLab shot v1: { ts, ball: { speed, vla, hla, spin, spin_axis, ... }, club_data: { speed, path, aoa, face }, club }
 *   - GSPro OpenConnect v1: { ShotDataOptions, BallData, ClubData, ... }
 *
 * Re-sending the same `ts` (with the same ball speed) updates that shot in place, e.g. when club data
 * arrives after the ball data.
 */

'use strict';

const MAX_INGEST_BYTES = 64 * 1024;
// Labels with a meaning inside ShotLab; a connector can't claim them.
const RESERVED_SOURCES = new Set(['demo', 'manual']);

function toNum(v) {
  if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function isPlainObject(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

/** Ball speed of either accepted shape, or null. */
function ingestBallSpeed(doc) {
  if (isPlainObject(doc.ball)) return toNum(doc.ball.speed);
  if (isPlainObject(doc.BallData)) return toNum(doc.BallData.Speed);
  return null;
}

/**
 * Check request headers before reading the body.
 * A request carrying an Origin header comes from a web page: ShotLab never lets a page inject shots.
 */
function checkIngestHeaders(headers = {}) {
  if (headers.origin) {
    return { ok: false, status: 403, error: 'Requests with an Origin header are refused (local tools only).' };
  }
  const type = String(headers['content-type'] || '').toLowerCase();
  if (!type.startsWith('application/json')) {
    return { ok: false, status: 415, error: 'Content-Type must be application/json.' };
  }
  const len = Number(headers['content-length']);
  if (Number.isFinite(len) && len > MAX_INGEST_BYTES) {
    return { ok: false, status: 413, error: `Body over ${MAX_INGEST_BYTES} bytes.` };
  }
  return { ok: true };
}

/**
 * Parse and validate a JSON body. Returns { ok: true, shot, heartbeat } or { ok: false, status, error }.
 * `heartbeat` is true for an OpenConnect heartbeat / non-ball packet, which is accepted but not a shot.
 */
function parseIngestBody(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return { ok: false, status: 400, error: 'Empty body.' };
  }
  if (Buffer.byteLength(text, 'utf8') > MAX_INGEST_BYTES) {
    return { ok: false, status: 413, error: `Body over ${MAX_INGEST_BYTES} bytes.` };
  }
  let doc;
  try {
    doc = JSON.parse(text);
  } catch {
    return { ok: false, status: 400, error: 'Body is not valid JSON.' };
  }
  if (!isPlainObject(doc)) {
    return { ok: false, status: 400, error: 'Body must be a JSON object (one shot).' };
  }

  const ocOpts = isPlainObject(doc.ShotDataOptions) ? doc.ShotDataOptions : null;
  if (ocOpts && (ocOpts.IsHeartBeat === true || ocOpts.ContainsBallData === false)) {
    return { ok: true, shot: null, heartbeat: true };
  }
  if (!isPlainObject(doc.ball) && !isPlainObject(doc.BallData)) {
    return { ok: false, status: 400, error: 'Missing ball data: send `ball` (ShotLab format) or `BallData` (OpenConnect v1).' };
  }
  const speed = ingestBallSpeed(doc);
  if (speed === null || speed <= 0) {
    return { ok: false, status: 400, error: 'Ball speed must be a positive number (mph).' };
  }
  if (doc.ts !== undefined && (typeof doc.ts !== 'string' || !doc.ts.trim() || doc.ts.length > 64)) {
    return { ok: false, status: 400, error: '`ts` must be a non-empty string of at most 64 characters (ISO-8601 recommended).' };
  }
  if (doc.club_data !== undefined && doc.club_data !== null && !isPlainObject(doc.club_data)) {
    return { ok: false, status: 400, error: '`club_data` must be an object or null.' };
  }

  const shot = { ...doc };
  if (typeof shot.source !== 'string' || !shot.source.trim() || RESERVED_SOURCES.has(shot.source.trim().toLowerCase())) {
    shot.source = 'ingest';
  } else {
    shot.source = shot.source.trim().slice(0, 40);
  }
  // A pushed shot is a real swing: flags that would mark it as demo data are dropped.
  delete shot.simulated;
  delete shot.demo;
  return { ok: true, shot, heartbeat: false };
}

module.exports = {
  MAX_INGEST_BYTES,
  checkIngestHeaders,
  parseIngestBody,
  ingestBallSpeed,
};
