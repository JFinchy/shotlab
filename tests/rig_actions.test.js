'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const ra = require('../engine/rigActions');

const good = (over = {}) => ({
  id: 'check-rig', label: 'Check rig', description: 'Run checks', group: 'Diagnostics',
  confirm: false, danger: false, running: false, enabled: true, disabledReason: '', lastResult: null, ...over,
});

test('sanitizeActionList keeps well-formed actions', () => {
  const out = ra.sanitizeActionList({ actions: [good()] });
  assert.equal(out.length, 1);
  assert.equal(out[0].id, 'check-rig');
  assert.equal(out[0].secondary, null);
  assert.equal(out[0].lastResult, null);
});

test('sanitizeActionList returns [] for junk input', () => {
  for (const bad of [null, undefined, 5, 'x', [], {}, { actions: 'no' }, { actions: {} }]) {
    assert.deepEqual(ra.sanitizeActionList(bad), []);
  }
});

test('drops malformed ids, missing labels, non-objects and duplicates', () => {
  const out = ra.sanitizeActionList({ actions: [
    good({ id: 'Bad_ID' }), good({ id: '../etc' }), good({ id: 'a'.repeat(41) }), good({ id: '' }),
    good({ id: 'no-label', label: '' }), null, 'str', 7, good({ id: 'ok-1' }), good({ id: 'ok-1', label: 'dup' }),
  ] });
  assert.deepEqual(out.map((a) => a.id), ['ok-1']);
});

test('coerces booleans strictly and strips unknown fields', () => {
  const [a] = ra.sanitizeActionList({ actions: [good({ confirm: 'yes', danger: 1, running: 'true', evil: '<script>', __proto__x: 1 })] });
  assert.equal(a.confirm, false);
  assert.equal(a.danger, false);
  assert.equal(a.running, false);
  assert.equal('evil' in a, false);
  assert.equal(a.enabled, true);
});

test('disabledReason only kept when disabled; enabled coerced', () => {
  const [a] = ra.sanitizeActionList({ actions: [good({ enabled: false, disabledReason: 'Busy' })] });
  assert.equal(a.enabled, false);
  assert.equal(a.disabledReason, 'Busy');
  const [b] = ra.sanitizeActionList({ actions: [good({ enabled: true, disabledReason: 'stale' })] });
  assert.equal(b.disabledReason, '');
});

test('caps string lengths and strips control characters', () => {
  const [a] = ra.sanitizeActionList({ actions: [good({ label: 'x'.repeat(500), description: 'a\u0000b\u0007c' + 'y'.repeat(1000) })] });
  assert.equal(a.label.length, 80);
  assert.ok(a.description.length <= 400);
  assert.equal(/[\u0000-\u0008]/.test(a.description), false);
});

test('caps details rows at 200 and normalizes status', () => {
  const details = Array.from({ length: 500 }, (_, i) => ({ status: i % 2 ? 'PASS' : 'weird', item: `i${i}`, detail: 'd' }));
  const [a] = ra.sanitizeActionList({ actions: [good({ lastResult: { ok: true, message: 'm', ts: 1, details } })] });
  assert.equal(a.lastResult.details.length, 200);
  assert.deepEqual([...new Set(a.lastResult.details.map((d) => d.status))].sort(), ['info', 'pass']);
  assert.equal(a.lastResult.ok, true);
});

test('lastResult coerces ok and drops empty detail rows', () => {
  const [a] = ra.sanitizeActionList({ actions: [good({ lastResult: { ok: 'yes', message: 5, details: [{}, 3, { status: 'fail', item: 'x' }] } })] });
  assert.equal(a.lastResult.ok, false);
  assert.equal(a.lastResult.message, '');
  assert.equal(a.lastResult.details.length, 1);
  assert.equal(a.lastResult.details[0].status, 'fail');
});

test('secondary requires a label and flattens body', () => {
  const [a] = ra.sanitizeActionList({ actions: [good({ secondary: { label: 'Full report', body: { full: true, nested: { a: 1 }, 'bad key!': 1 } } })] });
  assert.deepEqual(a.secondary, { label: 'Full report', body: { full: true } });
  const [b] = ra.sanitizeActionList({ actions: [good({ secondary: { body: { full: true } } })] });
  assert.equal(b.secondary, null);
});

test('caps the number of actions', () => {
  const actions = Array.from({ length: 100 }, (_, i) => good({ id: `a-${i}` }));
  assert.equal(ra.sanitizeActionList({ actions }).length, 40);
});

test('sanitizeActionEvent validates id and state', () => {
  assert.equal(ra.sanitizeActionEvent({ id: 'BAD', state: 'done' }), null);
  assert.equal(ra.sanitizeActionEvent({ id: 'x', state: 'weird' }), null);
  assert.equal(ra.sanitizeActionEvent(null), null);
  const e = ra.sanitizeActionEvent({ id: 'x', state: 'done', message: 'ok', details: [{ status: 'pass', item: 'a', detail: 'b' }], ts: 12 });
  assert.equal(e.state, 'done');
  assert.equal(e.details.length, 1);
});

test('applyActionEvent updates running and lastResult immutably', () => {
  const list = ra.sanitizeActionList({ actions: [good(), good({ id: 'other' })] });
  const running = ra.applyActionEvent(list, ra.sanitizeActionEvent({ id: 'check-rig', state: 'running' }));
  assert.equal(running[0].running, true);
  assert.equal(list[0].running, false);
  const done = ra.applyActionEvent(running, ra.sanitizeActionEvent({ id: 'check-rig', state: 'error', message: 'boom' }));
  assert.equal(done[0].running, false);
  assert.equal(done[0].lastResult.ok, false);
  assert.equal(done[0].lastResult.message, 'boom');
  assert.equal(done[1], running[1]);
  assert.equal(ra.applyActionEvent(list, { id: 'missing', state: 'done' }), list);
});

test('normalizeActionResponse maps documented statuses', () => {
  const r200 = ra.normalizeActionResponse(200, { ok: true, message: 'fine', details: [{ status: 'warn', item: 'a', detail: 'b' }] });
  assert.equal(r200.ok, true);
  assert.equal(r200.details[0].status, 'warn');
  const r202 = ra.normalizeActionResponse(202, { ok: true, started: true, message: 'started' });
  assert.equal(r202.started, true);
  const r409 = ra.normalizeActionResponse(409, { reason: 'Already running' });
  assert.deepEqual([r409.ok, r409.status, r409.message], [false, 409, 'Already running']);
  assert.equal(ra.normalizeActionResponse(401, null).ok, false);
  assert.match(ra.normalizeActionResponse(429, {}).message, /try again/i);
  assert.equal(ra.normalizeActionResponse(428, {}).status, 428);
  assert.equal(ra.normalizeActionResponse(0, null).ok, false);
});

test('buildActionRequest GET list: token header, no Origin, no body', () => {
  const { options, payload } = ra.buildActionRequest({ port: 8765, token: 'tok' });
  assert.equal(options.method, 'GET');
  assert.equal(options.hostname, '127.0.0.1');
  assert.equal(options.path, '/api/actions');
  assert.equal(options.headers['X-SimWatch-Token'], 'tok');
  assert.equal(payload, null);
  assert.equal(Object.keys(options.headers).some((h) => h.toLowerCase() === 'origin'), false);
});

test('buildActionRequest POST: path, json headers, confirmed flag, passthrough opts', () => {
  const plain = ra.buildActionRequest({ port: 1, token: 't', id: 'check-rig' });
  assert.equal(plain.options.method, 'POST');
  assert.equal(plain.options.path, '/api/actions/check-rig');
  assert.equal(plain.options.headers['Content-Type'], 'application/json');
  assert.equal(plain.options.headers['X-SimWatch-Token'], 't');
  assert.equal(plain.payload, '{}');
  assert.equal(plain.options.headers['Content-Length'], 2);
  assert.equal(Object.keys(plain.options.headers).some((h) => h.toLowerCase() === 'origin'), false);

  const conf = ra.buildActionRequest({ port: 1, token: 't', id: 'restart', confirmed: true, opts: { full: true, confirmed: false } });
  assert.deepEqual(JSON.parse(conf.payload), { full: true, confirmed: true });
  assert.equal(conf.options.headers['Content-Length'], Buffer.byteLength(conf.payload));
});

test('buildActionRequest rejects ids that could alter the path', () => {
  for (const id of ['../x', 'A', 'a/b', '', 'x'.repeat(41)]) {
    assert.throws(() => ra.buildActionRequest({ port: 1, token: 't', id }));
  }
});

test('renderer wiring: dialog, settings row and preload bridge exist; token never reaches renderer', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  const html = read('renderer/index.html');
  for (const id of ['dlg-rig-actions', 'rig-actions-list', 'settings-rig-actions-row', 'btn-settings-open-rig-actions']) {
    assert.ok(html.includes(`id="${id}"`), id);
  }
  const preload = read('preload.js');
  assert.ok(preload.includes('runRigAction') && preload.includes('onRigActionProgress'));
  assert.equal(/ACTION_TOKEN/.test(preload) || /ACTION_TOKEN/.test(read('renderer/app.js')), false);
});
