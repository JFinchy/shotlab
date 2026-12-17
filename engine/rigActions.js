/**
 * ShotLab - generic "Rig controls" client helpers.
 *
 * A companion host may advertise one-click maintenance actions over its local HTTP API
 * (see docs/RIG_ACTIONS.md). Everything here is pure: sanitizers for untrusted host
 * payloads and a request builder, so it can be unit-tested without a network or Electron.
 */
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const nodePath = require('node:path');

const ID_RE = /^[a-z0-9-]{1,40}$/;
const MAX_ACTIONS = 40;
const MAX_DETAILS = 200;
const LIMITS = { label: 80, description: 400, group: 40, message: 600, reason: 300, confirmText: 300, status: 16, item: 120, detail: 400 };
const EVENT_STATES = new Set(['queued', 'running', 'done', 'error']);
const DETAIL_STATUSES = new Set(['pass', 'warn', 'fail', 'info']);

function isPlainObj(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function str(v, max) {
  if (typeof v !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  return v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, max);
}

function sanitizeDetails(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const row of raw) {
    if (out.length >= MAX_DETAILS) break;
    if (!isPlainObj(row)) continue;
    const statusRaw = str(row.status, LIMITS.status).toLowerCase();
    const status = DETAIL_STATUSES.has(statusRaw) ? statusRaw : 'info';
    const item = str(row.item, LIMITS.item);
    const detail = str(row.detail, LIMITS.detail);
    if (!item && !detail) continue;
    out.push({ status, item, detail });
  }
  return out;
}

function sanitizeTs(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string') return str(v, 40) || null;
  return null;
}

function sanitizeLastResult(raw) {
  if (!isPlainObj(raw)) return null;
  return {
    ok: raw.ok === true,
    message: str(raw.message, LIMITS.message),
    ts: sanitizeTs(raw.ts),
    details: sanitizeDetails(raw.details),
  };
}

/** Flat request body: primitives only, short keys/strings, at most 8 keys. */
function sanitizeBody(raw) {
  const out = {};
  if (!isPlainObj(raw)) return out;
  let n = 0;
  for (const [k, v] of Object.entries(raw)) {
    if (n >= 8) break;
    if (!/^[a-z][a-z0-9_]{0,30}$/i.test(k) || k === '__proto__') continue;
    if (typeof v === 'boolean') out[k] = v;
    else if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
    else if (typeof v === 'string') out[k] = v.slice(0, 80);
    else continue;
    n += 1;
  }
  return out;
}

function sanitizeSecondary(raw) {
  if (!isPlainObj(raw)) return null;
  const label = str(raw.label, LIMITS.label);
  if (!label) return null;
  return { label, body: sanitizeBody(raw.body) };
}

function sanitizeAction(raw) {
  if (!isPlainObj(raw)) return null;
  if (typeof raw.id !== 'string' || !ID_RE.test(raw.id)) return null;
  const label = str(raw.label, LIMITS.label);
  if (!label) return null;
  const enabled = raw.enabled === undefined ? true : raw.enabled === true;
  return {
    id: raw.id,
    label,
    description: str(raw.description, LIMITS.description),
    group: str(raw.group, LIMITS.group) || 'General',
    component: typeof raw.component === 'string' && ID_RE.test(raw.component) ? raw.component : '',
    primary: raw.primary === true,
    confirm: raw.confirm === true,
    confirmText: str(raw.confirmText, LIMITS.confirmText),
    danger: raw.danger === true,
    running: raw.running === true,
    enabled,
    disabledReason: enabled ? '' : str(raw.disabledReason, LIMITS.reason),
    lastResult: sanitizeLastResult(raw.lastResult),
    secondary: sanitizeSecondary(raw.secondary),
  };
}

/** Sanitize a GET /api/actions body. Returns [] for anything unusable. */
function sanitizeActionList(doc) {
  const list = isPlainObj(doc) ? doc.actions : null;
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const raw of list) {
    if (out.length >= MAX_ACTIONS) break;
    const a = sanitizeAction(raw);
    if (!a || seen.has(a.id)) continue;
    seen.add(a.id);
    out.push(a);
  }
  return out;
}

/** Sanitize an SSE `action` event, or return null if it is malformed. */
function sanitizeActionEvent(doc) {
  if (!isPlainObj(doc)) return null;
  if (typeof doc.id !== 'string' || !ID_RE.test(doc.id)) return null;
  if (typeof doc.state !== 'string' || !EVENT_STATES.has(doc.state)) return null;
  return {
    id: doc.id,
    state: doc.state,
    message: str(doc.message, LIMITS.message),
    details: sanitizeDetails(doc.details),
    ts: sanitizeTs(doc.ts),
  };
}

/** Apply an action event to a cached action list (returns a new list, or the same one if no match). */
function applyActionEvent(actions, evt) {
  if (!Array.isArray(actions) || !evt) return actions;
  if (!actions.some((a) => a.id === evt.id)) return actions;
  return actions.map((a) => {
    if (a.id !== evt.id) return a;
    const running = evt.state === 'queued' || evt.state === 'running';
    if (running) return { ...a, running: true };
    return {
      ...a,
      running: false,
      lastResult: { ok: evt.state === 'done', message: evt.message, ts: evt.ts, details: evt.details },
    };
  });
}

/** Normalize a POST response into the shape handed to the renderer. */
function normalizeActionResponse(status, doc) {
  const d = isPlainObj(doc) ? doc : {};
  const code = Number.isFinite(status) ? status : 0;
  const message = str(d.message, LIMITS.message);
  const reason = str(d.reason, LIMITS.reason) || (code === 409 || code === 429 ? str(d.error, LIMITS.reason) : '');
  if (code === 200) {
    return { ok: d.ok !== false, status: code, message, details: sanitizeDetails(d.details) };
  }
  if (code === 202) {
    return { ok: d.ok !== false, status: code, started: d.started !== false, message, details: [] };
  }
  const fallback = {
    401: 'Not authorized (action token rejected).',
    404: 'Action not available on this host.',
    409: 'Action cannot run right now.',
    428: 'Confirmation required.',
    429: 'Too many requests - try again shortly.',
  }[code] || `Request failed (HTTP ${code || 'error'}).`;
  return { ok: false, status: code, message: message || reason || fallback, reason, details: [] };
}

/**
 * Where the host's action token lives. `file` is the path the host gave us (env SIMWATCH_ACTION_TOKEN_FILE);
 * the token is read lazily, cached, and re-read on demand (the host rotates it whenever it restarts, while this
 * app keeps running). Nothing here logs or exposes the token. No file path => `enabled` is false (no actions).
 */
/**
 * Where SimWatch publishes the token by default: %LOCALAPPDATA%\\SimWatch\\action_token on Windows,
 * ~/.simwatch/SimWatch/action_token elsewhere (no LOCALAPPDATA). Pure; `join` is injectable for tests.
 */
function defaultTokenFile(env = process.env, home = os.homedir(), join = nodePath.join) {
  const base = env.LOCALAPPDATA ? env.LOCALAPPDATA : join(home, '.simwatch');
  return join(base, 'SimWatch', 'action_token');
}

/**
 * Token file to use: SIMWATCH_ACTION_TOKEN_FILE when set; otherwise, only when a SimWatch companion is detected
 * and the default file exists (ShotLab opened from a desktop shortcut rather than launched by SimWatch). Else ''.
 */
function resolveTokenFile({ env = process.env, companionDetected = false, exists = fs.existsSync, home = os.homedir(), join = nodePath.join } = {}) {
  const explicit = typeof env.SIMWATCH_ACTION_TOKEN_FILE === 'string' ? env.SIMWATCH_ACTION_TOKEN_FILE.trim() : '';
  if (explicit) return explicit;
  if (!companionDetected) return '';
  const fallback = defaultTokenFile(env, home, join);
  try { return exists(fallback) ? fallback : ''; } catch { return ''; }
}

function createTokenSource(file, readFile = (f) => fs.readFileSync(f, 'utf8')) {
  const path = typeof file === 'string' ? file.trim() : '';
  let cached = '';
  const load = () => {
    try {
      const t = String(readFile(path)).trim();
      // A header value: printable ASCII only, so a corrupt file can never make the request throw.
      cached = /^[\x21-\x7e]{8,200}$/.test(t) ? t : '';
    } catch {
      cached = '';
    }
    return cached;
  };
  return {
    enabled: Boolean(path),
    get: () => (path ? (cached || load()) : ''),
    reload: () => (path ? load() : ''),
  };
}

/**
 * Run `make(token)` -> request through `send(req)` -> { status, doc }. A 401 usually means the host restarted and
 * rotated its token: re-read the token source once and retry if it changed (a 401 means nothing ran, so retrying a
 * POST is safe). No token at all resolves { status: 401 } without sending anything.
 */
async function callWithTokenRetry(tokenSource, send, make) {
  let token = tokenSource.get() || tokenSource.reload();
  if (!token) return { status: 401, doc: null };
  let res = await send(make(token));
  if (res.status === 401) {
    const fresh = tokenSource.reload();
    if (fresh && fresh !== token) res = await send(make(fresh));
  }
  return res;
}

/**
 * Build the Node http request for GET /api/actions or POST /api/actions/{id}.
 * No Origin header is ever set (hosts reject browser-originated requests).
 * Returns { options, payload } where payload is the JSON string to write (or null for GET).
 */
function buildActionRequest({ host = '127.0.0.1', port, token, id = null, confirmed = false, opts = null, timeout = 4000 } = {}) {
  const headers = { 'X-SimWatch-Token': String(token || '') };
  if (id === null) {
    return { options: { hostname: host, port, path: '/api/actions', method: 'GET', headers, timeout }, payload: null };
  }
  if (typeof id !== 'string' || !ID_RE.test(id)) throw new Error('invalid action id');
  const body = sanitizeBody(opts);
  delete body.confirmed;
  if (confirmed === true) body.confirmed = true;
  const payload = JSON.stringify(body);
  headers['Content-Type'] = 'application/json';
  headers['Content-Length'] = Buffer.byteLength(payload);
  return {
    options: { hostname: host, port, path: `/api/actions/${id}`, method: 'POST', headers, timeout: Math.max(timeout, 60000) },
    payload,
  };
}

module.exports = {
  ID_RE,
  buildActionRequest,
  createTokenSource,
  defaultTokenFile,
  resolveTokenFile,
  callWithTokenRetry,
  applyActionEvent,
  normalizeActionResponse,
  sanitizeActionEvent,
  sanitizeActionList,
  sanitizeBody,
  sanitizeDetails,
};
