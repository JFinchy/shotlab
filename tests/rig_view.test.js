'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ra = require('../engine/rigActions');
const rv = require('../engine/rigView');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const act = (id, over = {}) => ({ id, label: id, description: '', group: 'General', confirm: false, danger: false, running: false, enabled: true, disabledReason: '', lastResult: null, secondary: null, component: '', primary: false, ...over });
const comp = (id, over = {}) => ({ id, label: `Label ${id}`, state: 'ok', detail: '', actions: [], ...over });

test('sanitizeAction keeps optional component and primary, defaults them safely', () => {
  const [a, b, c] = ra.sanitizeActionList({ actions: [
    { id: 'a1', label: 'A', component: 'comp-1', primary: true },
    { id: 'b1', label: 'B', component: 'Bad Id!', primary: 'yes' },
    { id: 'c1', label: 'C' },
  ] });
  assert.equal(a.component, 'comp-1');
  assert.equal(a.primary, true);
  assert.equal(b.component, '');
  assert.equal(b.primary, false);
  assert.equal(c.component, '');
});

test('sanitizeRigDoc: junk in, null out', () => {
  for (const bad of [null, undefined, 5, 'x', [], true]) assert.equal(rv.sanitizeRigDoc(bad), null);
  assert.deepEqual(rv.sanitizeRigDoc({}), { components: [], help: [], rigOp: null });
});

test('sanitizeRigDoc: components, state whitelist, ids, caps, dedupe', () => {
  const doc = rv.sanitizeRigDoc({ components: [
    comp('one', { state: 'down', detail: 'd'.repeat(999), label: 'L'.repeat(200) }),
    comp('two', { state: 'exploding' }),
    comp('Bad_ID'), comp('one', { label: 'dup' }), { id: 'nolabel', label: '' }, null, 'str',
    comp('three', { actions: ['x1', 'x1', 'Bad Id', 7, '../etc', 'x2'] }),
  ] });
  assert.deepEqual(doc.components.map((c) => c.id), ['one', 'two', 'three']);
  assert.equal(doc.components[0].state, 'down');
  assert.equal(doc.components[0].label.length, 80);
  assert.equal(doc.components[0].detail.length, 300);
  assert.equal(doc.components[1].state, 'unknown');
  assert.deepEqual(doc.components[2].actions, ['x1', 'x2']);
});

test('sanitizeRigDoc: at most 20 components and 20 help sections', () => {
  const components = Array.from({ length: 50 }, (_, i) => comp(`c${i}`));
  const help = Array.from({ length: 50 }, (_, i) => ({ title: `T${i}`, body: 'b' }));
  const doc = rv.sanitizeRigDoc({ components, help });
  assert.equal(doc.components.length, 20);
  assert.equal(doc.help.length, 20);
});

test('sanitizeRigDoc: help is plain text, newlines kept, control chars stripped, capped', () => {
  const doc = rv.sanitizeRigDoc({ help: [
    { title: 'How', body: 'line1\r\nline2\u0000\u0007\nline3' + 'z'.repeat(5000) },
    { title: '', body: '' }, { title: 7, body: {} }, null,
  ] });
  assert.equal(doc.help.length, 1);
  assert.match(doc.help[0].body, /^line1\nline2\nline3/);
  assert.equal(/[\u0000-\u0008\r]/.test(doc.help[0].body), false);
  assert.ok(doc.help[0].body.length <= 2000);
});

test('sanitizeRigDoc: rigOp validated', () => {
  assert.deepEqual(rv.sanitizeRigDoc({ rigOp: { id: 'start-all', step: 'Waiting', running: true } }).rigOp, { id: 'start-all', step: 'Waiting', running: true });
  assert.equal(rv.sanitizeRigDoc({ rigOp: null }).rigOp, null);
  assert.equal(rv.sanitizeRigDoc({ rigOp: 'x' }).rigOp, null);
  assert.equal(rv.sanitizeRigDoc({ rigOp: { id: 'Bad Id', step: '', running: true } }).rigOp, null);
  assert.equal(rv.sanitizeRigDoc({ rigOp: { id: 'ok', step: 's', running: 'true' } }).rigOp.running, false);
});

test('sanitizeRigDoc: knownActionIds filters references', () => {
  const doc = rv.sanitizeRigDoc({ components: [comp('c', { actions: ['a', 'b', 'c'] })] }, ['a', 'c']);
  assert.deepEqual(doc.components[0].actions, ['a', 'c']);
});

test('buildRigView: null without components (flat fallback)', () => {
  assert.equal(rv.buildRigView(null, [act('a')]), null);
  assert.equal(rv.buildRigView({ components: [], help: [], rigOp: null }, [act('a')]), null);
});

test('buildRigView: component.actions order, then `component` field, then Other; unknown refs dropped', () => {
  const doc = { components: [comp('c1', { actions: ['z', 'missing', 'y'] }), comp('c2')], help: [], rigOp: null };
  const actions = [act('y'), act('z'), act('late', { component: 'c1' }), act('mine', { component: 'c2' }), act('stray'), act('ghost', { component: 'nope' })];
  const v = rv.buildRigView(doc, actions);
  // first two groups = "General" only, but claimed/component-bound ones stay; stray and ghost have no component claim
  assert.deepEqual(v.components[0].actions.map((a) => a.id), ['z', 'y', 'late']);
  assert.deepEqual(v.components[1].actions.map((a) => a.id), ['mine']);
  assert.deepEqual(v.primary.map((a) => a.id), ['stray', 'ghost']);
});

test('buildRigView: explicit primary flag wins; leftovers go to Other', () => {
  const doc = { components: [comp('c1', { actions: ['a'] })], help: [], rigOp: null };
  const actions = [act('go', { group: 'Start', primary: true }), act('a', { group: 'Start' }), act('misc', { group: 'Tools' }), act('misc2', { group: 'More' })];
  const v = rv.buildRigView(doc, actions);
  assert.deepEqual(v.primary.map((a) => a.id), ['go']);
  assert.deepEqual(v.components[0].actions.map((a) => a.id), ['a']);
  assert.deepEqual(v.other, [{ group: 'Other', actions: [actions[2], actions[3]] }]);
});

test('buildRigView: group-order fallback uses the first two groups the host lists', () => {
  const doc = { components: [comp('c1')], help: [], rigOp: null };
  const actions = [act('s1', { group: 'Start' }), act('r1', { group: 'Recover' }), act('d1', { group: 'Diagnostics' })];
  const v = rv.buildRigView(doc, actions);
  assert.deepEqual(v.primary.map((a) => a.id), ['s1', 'r1']);
  assert.deepEqual(v.other[0].actions.map((a) => a.id), ['d1']);
});

test('buildRigView: a primary action also listed by a component is not duplicated', () => {
  const doc = { components: [comp('c1', { actions: ['go'] })], help: [], rigOp: null };
  const v = rv.buildRigView(doc, [act('go', { primary: true })]);
  assert.deepEqual(v.primary.map((a) => a.id), ['go']);
  assert.deepEqual(v.components[0].actions, []);
});

test('buildRigView: an action is shown under only one component', () => {
  const doc = { components: [comp('c1', { actions: ['a'] }), comp('c2', { actions: ['a'] })], help: [], rigOp: null };
  const v = rv.buildRigView(doc, [act('a', { group: 'X' }), act('b', { group: 'Y' }), act('c', { group: 'Z' })]);
  assert.deepEqual(v.components.map((c) => c.actions.length), [1, 0]);
});

test('buildRigView: carries help and rigOp through', () => {
  const doc = rv.sanitizeRigDoc({ components: [comp('c1')], help: [{ title: 'T', body: 'B' }], rigOp: { id: 'x', step: 's', running: true } });
  const v = rv.buildRigView(doc, []);
  assert.equal(v.help[0].title, 'T');
  assert.equal(v.rigOp.running, true);
});

test('summarizeRig: lists non-ok components and picks the pill state', () => {
  assert.equal(rv.summarizeRig(null), null);
  assert.equal(rv.summarizeRig({ components: [] }), null);
  assert.deepEqual(rv.summarizeRig({ components: [comp('a'), comp('b')] }), { state: 'ok', lines: [] });
  const s = rv.summarizeRig({ components: [comp('a'), comp('b', { state: 'down', detail: 'not running' }), comp('c', { state: 'starting' })] });
  assert.equal(s.state, 'warn');
  assert.deepEqual(s.lines, ['Label b: down - not running', 'Label c: starting']);
  assert.equal(rv.summarizeRig({ components: [comp('a', { state: 'unknown' })] }).state, 'pending');
});

test('XSS strings stay inert data; renderer escapes every host string', () => {
  const evil = '<img src=x onerror=alert(1)>';
  const doc = rv.sanitizeRigDoc({ components: [comp('c1', { label: evil, detail: evil })], help: [{ title: evil, body: `${evil}\n<script>1</script>` }], rigOp: { id: 'op', step: evil, running: true } });
  assert.equal(doc.components[0].label, evil); // data is kept verbatim; escaping happens at render time
  const app = read('renderer/app.js');
  const region = app.slice(app.indexOf('RIG CONTROLS (generic host actions'), app.indexOf('ONE-CLICK RIG UPDATER'));
  for (const field of ['c.label', 'c.detail', 'h.title', 'h.body', 'op.step']) {
    assert.ok(new RegExp(`esc\\(${field.replace('.', '\\.')}\\)`).test(region), `${field} escaped`);
  }
  assert.equal(/\b(alert|confirm|prompt)\s*\(/.test(region.replace(/'[^']*'/g, '')), false);
});

test('buildRigRequest: GET /api/rig with token header and no Origin', () => {
  const { options, payload } = rv.buildRigRequest({ port: 8765, token: 'tok-12345678' });
  assert.equal(payload, null);
  assert.equal(options.method, 'GET');
  assert.equal(options.path, '/api/rig');
  assert.equal(options.hostname, '127.0.0.1');
  assert.equal(options.headers['X-SimWatch-Token'], 'tok-12345678');
  assert.equal(Object.keys(options.headers).some((k) => k.toLowerCase() === 'origin'), false);
});

test('main/preload/html wiring for the rig view; token still stays in main', () => {
  const main = read('main.js');
  assert.ok(main.includes("require('./engine/rigView')"));
  assert.ok(main.includes("evt === 'rig'"));
  assert.ok(main.includes('refreshRigView'));
  assert.ok(main.includes('rigView:'));
  // 404 => older host: fall back to the flat UI
  assert.match(main, /rigViewUnsupported\s*=\s*status === 404/);
  // cleared on disconnect
  assert.match(main, /runtime\.rigDoc = null/);
  const html = read('renderer/index.html');
  for (const id of ['rig-actions-primary', 'rig-actions-op', 'rig-actions-components', 'rig-actions-help']) assert.ok(html.includes(`id="${id}"`), id);
  assert.equal(/ACTION_TOKEN|X-SimWatch-Token/.test(read('renderer/app.js') + read('preload.js')), false);
});

// --- contract with the SimWatch host (fixture captured from a real /api/rig + /api/actions, placeholders only) ---

test('contract: a real host payload sanitizes and joins into the panel view', () => {
  const fx = JSON.parse(read('tests/fixtures/simwatch_rig_contract.json'));
  const actions = ra.sanitizeActionList(fx.actions);
  const rigDoc = rv.sanitizeRigDoc(fx.rig);
  assert.equal(actions.length, fx.actions.actions.length, 'every host action survives sanitizing');
  assert.equal(rigDoc.components.length, fx.rig.components.length);
  assert.deepEqual(rigDoc.rigOp, { id: 'start-rig', step: 'Step 3/6: Simulator', running: true });
  assert.ok(rigDoc.help.length > 0 && rigDoc.help.every((h) => h.title && h.body));

  const byId = new Map(actions.map((a) => [a.id, a]));
  assert.equal(byId.get('start-rig').primary, true);
  assert.equal(byId.get('fix-connections').primary, true);
  const danger = byId.get('restart-sim');
  assert.equal(danger.confirm, true);
  assert.equal(danger.danger, true);
  assert.equal(danger.confirmText, 'Restarting the simulator ends your current round.');
  assert.equal(byId.get('start-host-a').component, 'host-a');

  const view = rv.buildRigView(rigDoc, actions);
  assert.deepEqual(view.primary.map((a) => a.id), ['start-rig', 'fix-connections']);
  const placed = view.components.flatMap((c) => c.actions.map((a) => a.id));
  assert.deepEqual(placed.slice().sort(), placed.slice().sort().filter((id, i, arr) => arr.indexOf(id) === i), 'each action once');
  const sim = view.components.find((c) => c.id === 'sim');
  assert.equal(sim.state, 'starting');
  assert.deepEqual(sim.actions.map((a) => a.id), ['start-sim', 'restart-sim']);
  // actions with no component and not primary land in "Other"
  assert.deepEqual(view.other[0].actions.map((a) => a.id).sort(), ['check-rig', 'pause', 'restart-link', 'test-shot']);
  assert.equal(view.rigOp.running, true);
});

test('contract: the rig SSE event payload is the same shape as GET /api/rig', () => {
  const fx = JSON.parse(read('tests/fixtures/simwatch_rig_contract.json'));
  assert.deepEqual(rv.sanitizeRigDoc(JSON.parse(JSON.stringify(fx.rig))), rv.sanitizeRigDoc(fx.rig));
});

test('sanitizeAction: confirmText is kept, capped and defaults to empty', () => {
  const [a, b] = ra.sanitizeActionList({ actions: [
    { id: 'a1', label: 'A', confirm: true, confirmText: 'x'.repeat(999) },
    { id: 'b1', label: 'B', confirmText: 5 },
  ] });
  assert.equal(a.confirmText.length, 300);
  assert.equal(b.confirmText, '');
});

test('renderer: confirm step prefers confirmText; host text is escaped; no native dialogs', () => {
  const app = read('renderer/app.js');
  assert.match(app, /esc\(a\.confirmText \|\| a\.description/);
  assert.doesNotMatch(app, /\b(?:window\.)?(?:alert|confirm|prompt)\(/);
  assert.match(app, /esc\(h\.body\)/);
  assert.match(app, /esc\(c\.detail\)/);
});
