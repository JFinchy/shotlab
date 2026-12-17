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

// ---- token source (file path from env; rotated by the host on restart) ----------------------------------------

test('createTokenSource: no path means disabled and never reads', () => {
  let reads = 0;
  for (const p of [undefined, '', '   ', null]) {
    const ts = ra.createTokenSource(p, () => { reads += 1; return 'abcdefgh1234'; });
    assert.equal(ts.enabled, false);
    assert.equal(ts.get(), '');
    assert.equal(ts.reload(), '');
  }
  assert.equal(reads, 0);
});

test('createTokenSource: caches, re-reads on reload, trims, tolerates a missing or garbage file', () => {
  let content = 'first-token-123\n';
  let reads = 0;
  const ts = ra.createTokenSource('/some/file', () => { reads += 1; if (content === null) throw new Error('ENOENT'); return content; });
  assert.equal(ts.enabled, true);
  assert.equal(ts.get(), 'first-token-123');
  assert.equal(ts.get(), 'first-token-123');
  assert.equal(reads, 1);
  content = 'second-token-456';
  assert.equal(ts.get(), 'first-token-123'); // cached until told otherwise
  assert.equal(ts.reload(), 'second-token-456');
  content = null;
  assert.equal(ts.reload(), '');
  assert.equal(ts.get(), ''); // empty cache is retried on the next get
  content = 'has space or\nnewline-inside';
  assert.equal(ts.reload(), '');
  content = 'x'.repeat(500);
  assert.equal(ts.reload(), '');
});

test('resolveTokenFile: env var wins; fallback only with a companion and an existing file', () => {
  const posix = (...a) => a.join('/');
  const home = '/home/u';
  const winEnv = { LOCALAPPDATA: 'C:\\Users\\u\\AppData\\Local' };
  const win = (...a) => a.join('\\');
  assert.equal(ra.resolveTokenFile({ env: { SIMWATCH_ACTION_TOKEN_FILE: ' /x/t ' }, companionDetected: false, exists: () => false }), '/x/t');
  assert.equal(ra.resolveTokenFile({ env: {}, companionDetected: false, exists: () => true, home, join: posix }), '');
  assert.equal(ra.resolveTokenFile({ env: {}, companionDetected: true, exists: () => false, home, join: posix }), '');
  assert.equal(ra.resolveTokenFile({ env: {}, companionDetected: true, exists: () => true, home, join: posix }), '/home/u/.simwatch/SimWatch/action_token');
  assert.equal(ra.resolveTokenFile({ env: winEnv, companionDetected: true, exists: () => true, home, join: win }), 'C:\\Users\\u\\AppData\\Local\\SimWatch\\action_token');
  assert.equal(ra.resolveTokenFile({ env: {}, companionDetected: true, exists: () => { throw new Error('x'); }, home, join: posix }), '');
});

const send = (script, seen) => async (req) => { seen.push(req.options.headers['X-SimWatch-Token']); return script.shift(); };
const mk = (token) => ra.buildActionRequest({ port: 1, token, id: 'check-rig' });

test('callWithTokenRetry: re-reads the token once on 401 and retries with the new one', async () => {
  let file = 'old-token-0001';
  const ts = ra.createTokenSource('/f', () => file);
  assert.equal(ts.get(), 'old-token-0001');
  file = 'new-token-0002'; // host restarted
  const seen = [];
  const res = await ra.callWithTokenRetry(ts, send([{ status: 401, doc: null }, { status: 200, doc: { ok: true } }], seen), mk);
  assert.equal(res.status, 200);
  assert.deepEqual(seen, ['old-token-0001', 'new-token-0002']);
  assert.equal(ts.get(), 'new-token-0002'); // cached for the next call
});

test('callWithTokenRetry: gives up after one retry, or without retrying when the token is unchanged', async () => {
  const ts = ra.createTokenSource('/f', () => 'same-token-0001');
  const seen = [];
  assert.equal((await ra.callWithTokenRetry(ts, send([{ status: 401, doc: null }], seen), mk)).status, 401);
  assert.deepEqual(seen, ['same-token-0001']);
  let file = 'a-token-00001';
  const ts2 = ra.createTokenSource('/f', () => file);
  const seen2 = [];
  const res = await ra.callWithTokenRetry(ts2, async (req) => { seen2.push(req.options.headers['X-SimWatch-Token']); file = `${file}x`; return { status: 401, doc: null }; }, mk);
  assert.equal(res.status, 401);
  assert.equal(seen2.length, 2); // exactly one retry
});

test('callWithTokenRetry: no readable token sends nothing', async () => {
  const seen = [];
  const res = await ra.callWithTokenRetry(ra.createTokenSource('/f', () => { throw new Error('ENOENT'); }), send([], seen), mk);
  assert.equal(res.status, 401);
  assert.deepEqual(seen, []);
});

test('callWithTokenRetry: a non-401 error is not retried', async () => {
  const seen = [];
  const res = await ra.callWithTokenRetry(ra.createTokenSource('/f', () => 'tok-tok-tok-1'), send([{ status: 404, doc: null }], seen), mk);
  assert.equal(res.status, 404);
  assert.equal(seen.length, 1);
});

// ---- contract with the companion host (fixture captured from a real host bridge) ------------------------------

const fixture = JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname, 'fixtures', 'host_actions_contract.json'), 'utf8'));

test('host contract: the real action list survives sanitizing with every field and the secondary button', () => {
  const list = ra.sanitizeActionList(fixture.list);
  assert.equal(list.length, fixture.list.actions.length);
  const check = list.find((a) => a.id === 'check-rig');
  assert.deepEqual(check.secondary, { label: 'Full report', body: { full: true } });
  assert.equal(check.lastResult.ok, false);
  assert.equal(check.lastResult.details[0].status, 'fail'); // host sends upper-case PASS/WARN/FAIL
  assert.equal(check.lastResult.details[0].item, 'bridge');
  assert.equal(check.enabled, true);
  assert.equal(check.disabledReason, ''); // host sends null
  const danger = list.find((a) => a.confirm);
  assert.ok(danger && danger.danger === true);
  for (const a of list) {
    assert.equal(a.group.length > 0, true);
    if (a.id !== 'check-rig') assert.equal(a.secondary, null);
  }
});

test('host contract: the full-report body is POSTed as the host expects', () => {
  const check = ra.sanitizeActionList(fixture.list).find((a) => a.id === 'check-rig');
  const { options, payload } = ra.buildActionRequest({ port: 8765, token: 'tok-1234567', id: check.id, opts: check.secondary.body });
  assert.equal(options.path, '/api/actions/check-rig');
  assert.deepEqual(JSON.parse(payload), { full: true });
});

test('host contract: action events parse and drive running / lastResult', () => {
  let list = ra.sanitizeActionList(fixture.list);
  const evts = fixture.events.map((e) => ra.sanitizeActionEvent(e));
  assert.ok(evts.every(Boolean));
  assert.deepEqual(evts.map((e) => e.state), ['running', 'error', 'running', 'done']);
  list = ra.applyActionEvent(list, evts[0]);
  assert.equal(list.find((a) => a.id === 'check-rig').running, true);
  list = ra.applyActionEvent(list, evts[1]);
  const c = list.find((a) => a.id === 'check-rig');
  assert.equal(c.running, false);
  assert.equal(c.lastResult.ok, false);
  assert.equal(c.lastResult.details[0].status, 'fail');
});

test('host contract: error bodies and the paused health marker', () => {
  const [code, body] = fixture.status428;
  assert.equal(ra.normalizeActionResponse(code, body).status, 428);
  assert.equal(fixture.pausedHealth.paused, true);
  assert.equal(ra.normalizeActionResponse(429, { error: 'cooling down', reason: 'cooling down - try again in 7s', retry_after: 7 }).message, 'cooling down - try again in 7s');
  assert.equal(ra.normalizeActionResponse(409, { error: 'already running', reason: 'already running' }).message, 'already running');
  assert.match(ra.normalizeActionResponse(401, { error: 'missing or invalid X-SimWatch-Token' }).message, /Not authorized/);
});

test('host strings are escaped, never trusted as markup; no native dialogs in the panel code', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const app = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'app.js'), 'utf8');
  const region = app.slice(app.indexOf('RIG CONTROLS (generic host actions'), app.indexOf('ONE-CLICK RIG UPDATER'));
  assert.ok(region.length > 1000);
  assert.equal(/\b(alert|confirm|prompt)\s*\(/.test(region.replace(/'[^']*'/g, '')), false);
  // Every ${...} interpolation that lands in HTML goes through esc() (or is a literal/boolean/ternary of literals).
  const interps = [...region.matchAll(/\$\{([^{}]|\{[^{}]*\})*\}/g)].map((m) => m[0]);
  const loose = interps.filter((i) => !/esc\(/.test(i) && !/^\$\{CSS\.escape\(/.test(i) && !/^\$\{(off|busy|offline|a\.danger|cls|rows|res\.ok|a\.secondary|rigUi\.confirmId|!a\.enabled|res\.message|group|k\b|k\.|c\b|c\))/.test(i)
    && !/^\$\{[^}]*\?[^}]*:[^}]*\}$/.test(i) && !/^\$\{rig(Result|Confirm)Html\(|^\$\{(reason|inner)\}|^\$\{html|^\$\{failing/.test(i));
  assert.deepEqual(loose, []);
  const preload = fs.readFileSync(path.join(__dirname, '..', 'preload.js'), 'utf8');
  assert.equal(/TOKEN/.test(preload), false);
});
