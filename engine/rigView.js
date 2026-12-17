/**
 * ShotLab - generic "rig view" helpers (components + help + progress for the Rig controls panel).
 *
 * A companion host may serve GET /api/rig (see docs/RIG_ACTIONS.md). Everything here is pure: a sanitizer for the
 * untrusted payload, a request builder, and a view-model builder that joins components with the action list.
 * All labels and text come from the host at runtime; nothing host-specific lives here.
 */
'use strict';

const { ID_RE } = require('./rigActions');

const MAX_COMPONENTS = 20;
const MAX_HELP = 20;
const MAX_COMPONENT_ACTIONS = 20;
const LIMITS = { label: 80, detail: 300, title: 80, body: 2000, step: 160 };
const STATES = new Set(['ok', 'warn', 'down', 'starting', 'unknown']);
const OTHER_GROUP = 'Other';
const PRIMARY_GROUP_COUNT = 2;

function isPlainObj(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function str(v, max) {
  if (typeof v !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  return v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, max);
}

/** Plain multi-line text: normalize line endings, drop control characters (keeps \n and \t), cap length. */
function text(v, max) {
  if (typeof v !== 'string') return '';
  return str(v.replace(/\r\n?/g, '\n'), max);
}

function sanitizeComponent(raw) {
  if (!isPlainObj(raw)) return null;
  if (typeof raw.id !== 'string' || !ID_RE.test(raw.id)) return null;
  const label = str(raw.label, LIMITS.label);
  if (!label) return null;
  const state = typeof raw.state === 'string' && STATES.has(raw.state) ? raw.state : 'unknown';
  const actions = [];
  if (Array.isArray(raw.actions)) {
    for (const id of raw.actions) {
      if (actions.length >= MAX_COMPONENT_ACTIONS) break;
      if (typeof id === 'string' && ID_RE.test(id) && !actions.includes(id)) actions.push(id);
    }
  }
  return { id: raw.id, label, state, detail: str(raw.detail, LIMITS.detail), actions };
}

function sanitizeHelp(raw) {
  if (!isPlainObj(raw)) return null;
  const title = str(raw.title, LIMITS.title);
  const body = text(raw.body, LIMITS.body);
  if (!title && !body) return null;
  return { title, body };
}

function sanitizeRigOp(raw) {
  if (!isPlainObj(raw)) return null;
  const id = typeof raw.id === 'string' && ID_RE.test(raw.id) ? raw.id : '';
  const step = str(raw.step, LIMITS.step);
  if (!id && !step) return null;
  return { id, step, running: raw.running === true };
}

/**
 * Sanitize a GET /api/rig body or an SSE `rig` event. Returns null for anything that is not an object.
 * Action references are only syntax-checked here (the action list may arrive later); buildRigView drops refs
 * that do not match a known action. Pass `knownActionIds` (iterable) to filter at sanitize time too.
 */
function sanitizeRigDoc(doc, knownActionIds = null) {
  if (!isPlainObj(doc)) return null;
  const known = knownActionIds ? new Set(knownActionIds) : null;
  const components = [];
  const seen = new Set();
  if (Array.isArray(doc.components)) {
    for (const raw of doc.components) {
      if (components.length >= MAX_COMPONENTS) break;
      const c = sanitizeComponent(raw);
      if (!c || seen.has(c.id)) continue;
      seen.add(c.id);
      if (known) c.actions = c.actions.filter((id) => known.has(id));
      components.push(c);
    }
  }
  const help = [];
  if (Array.isArray(doc.help)) {
    for (const raw of doc.help) {
      if (help.length >= MAX_HELP) break;
      const h = sanitizeHelp(raw);
      if (h) help.push(h);
    }
  }
  return { components, help, rigOp: sanitizeRigOp(doc.rigOp) };
}

/**
 * Join a sanitized rig doc with a sanitized action list into the panel's view model, or null when there are no
 * components (the panel then falls back to the flat, grouped actions list).
 *
 * - primary: actions flagged `primary`; when none are flagged, the actions of the first two groups the host
 *   lists that no component claims (so Start / Recover style buttons sit on top).
 * - components: host order; each gets its `actions` refs (in that order, known ids only) followed by any other
 *   action whose `component` field names it.
 * - other: everything left over, as a single "Other" group.
 */
function buildRigView(rigDoc, actions) {
  if (!rigDoc || !Array.isArray(rigDoc.components) || !rigDoc.components.length) return null;
  const list = Array.isArray(actions) ? actions : [];
  const byId = new Map(list.map((a) => [a.id, a]));
  const compIds = new Set(rigDoc.components.map((c) => c.id));
  const claimed = new Set(); // action ids placed under a component

  const attach = rigDoc.components.map((c) => {
    const ids = [];
    for (const id of c.actions || []) if (byId.has(id) && !claimed.has(id) && !ids.includes(id)) ids.push(id);
    for (const a of list) if (a.component === c.id && !claimed.has(a.id) && !ids.includes(a.id)) ids.push(a.id);
    ids.forEach((id) => claimed.add(id));
    return ids;
  });

  const flagged = list.filter((a) => a.primary === true);
  let primary;
  if (flagged.length) {
    primary = flagged;
  } else {
    const groups = [];
    for (const a of list) if (!groups.includes(a.group)) groups.push(a.group);
    const top = new Set(groups.slice(0, PRIMARY_GROUP_COUNT));
    primary = list.filter((a) => top.has(a.group) && !claimed.has(a.id) && !(a.component && compIds.has(a.component)));
  }
  const primaryIds = new Set(primary.map((a) => a.id));

  // Primary buttons live only in the top row; a flagged action that a component also lists is not repeated.
  const components = rigDoc.components.map((c, i) => ({
    id: c.id,
    label: c.label,
    state: c.state,
    detail: c.detail,
    actions: attach[i].filter((id) => !primaryIds.has(id)).map((id) => byId.get(id)),
  }));
  const other = list.filter((a) => !claimed.has(a.id) && !primaryIds.has(a.id));
  return {
    primary,
    components,
    other: other.length ? [{ group: OTHER_GROUP, actions: other }] : [],
    help: Array.isArray(rigDoc.help) ? rigDoc.help : [],
    rigOp: rigDoc.rigOp || null,
  };
}

/** Summary for the top-bar pill: { state: 'ok'|'warn'|'pending', lines: ['Label: state - detail', ...] } (non-ok only). */
function summarizeRig(rigDoc) {
  const comps = rigDoc && Array.isArray(rigDoc.components) ? rigDoc.components : [];
  if (!comps.length) return null;
  const bad = comps.filter((c) => c.state !== 'ok');
  const lines = bad.map((c) => `${c.label}: ${c.state}${c.detail ? ` - ${c.detail}` : ''}`);
  const warn = bad.some((c) => c.state === 'warn' || c.state === 'down');
  return { state: warn ? 'warn' : bad.length ? 'pending' : 'ok', lines };
}

/** Node http request options for GET /api/rig (same auth as /api/actions; never an Origin header). */
function buildRigRequest({ host = '127.0.0.1', port, token, timeout = 4000 } = {}) {
  return {
    options: { hostname: host, port, path: '/api/rig', method: 'GET', headers: { 'X-SimWatch-Token': String(token || '') }, timeout },
    payload: null,
  };
}

module.exports = { buildRigRequest, buildRigView, sanitizeRigDoc, summarizeRig, OTHER_GROUP };
