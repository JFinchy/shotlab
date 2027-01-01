'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const P = require('../renderer/presentation10ft');

const card = (key, value, unit = '', extra = {}) => ({ key, value, unit, grade: 'green', source: 'measured', ...extra });

function shot(over = {}) {
  return {
    activeClub: '7I',
    shotShape: { name: 'Baby Fade' },
    strike: { label: 'Center Flush' },
    delivery: { name: 'Pure Compression' },
    metrics: { totalYds: 164.4 },
    flight: { apexFt: 93.6 },
    scorecard: {
      score: 88,
      overallGrade: 'green',
      cards: [
        card('carry', '158', 'yds'), card('offline', '1.1y R'), card('ballSpeed', '118.0', 'mph'),
        card('clubSpeed', '85.0', 'mph'), card('smash', '1.39'), card('path', '+1.2°'), card('face', '+0.4°'),
        card('faceToPath', '-0.8°'), card('aoa', '-3.5°'), card('hla', '-1.2°'),
      ],
    },
    ...over,
  };
}

const foam = () => {
  const s = shot();
  for (const c of s.scorecard.cards) if (['carry', 'offline', 'ballSpeed', 'smash'].includes(c.key)) Object.assign(c, { source: 'foam_na', value: '—' });
  return s;
};

const keys = (stats) => stats.map((s) => s.key);

test('each picture slide shows three or four numbers about that picture', () => {
  assert.deepEqual(keys(P.pickStats('range_3d', shot())), ['carry', 'offline', 'total', 'apex']);
  assert.deepEqual(keys(P.pickStats('clubface_3d', shot())), ['smash', 'carry', 'clubSpeed', 'ballSpeed']);
  assert.deepEqual(keys(P.pickStats('delivery_3d', shot())), ['path', 'face', 'faceToPath', 'aoa']);
  assert.deepEqual(keys(P.pickStats('fault_coach', shot(), P.BAR_SLIDES.fault_coach)), ['carry', 'offline', 'smash']);
});

test('numbers are rounded to what can be read across a room', () => {
  const byKey = Object.fromEntries(P.pickStats('hero_kpis', shot()).map((s) => [s.key, s]));
  assert.equal(byKey.offline.value, '1y R');
  assert.equal(byKey.ballSpeed.value, '118');
  assert.equal(byKey.carry.value, '158');
});

test('foam balls: ball numbers, total and height are left out, club numbers take their place', () => {
  for (const slide of Object.keys(P.BAR_SLIDES).concat('hero_kpis')) {
    const got = keys(P.pickStats(slide, foam()));
    for (const hidden of ['carry', 'offline', 'total', 'apex', 'ballSpeed', 'smash']) {
      assert.ok(!got.includes(hidden), `${slide} shows ${hidden}`);
    }
    assert.ok(got.length >= 1, slide);
  }
});

test('a putt shows roll, start line, ball speed and face, keeping the decimal on a slow ball', () => {
  const s = shot({ isPutt: true, metrics: { totalYds: 4 }, flight: {} });
  s.scorecard.cards = [card('carry', '—', 'yds', { source: 'missing' }), card('hla', '-0.6°'), card('ballSpeed', '6.5', 'mph'), card('face', '+0.2°')];
  const stats = P.pickStats('range_3d', s);
  assert.deepEqual(stats.map((x) => [x.label, x.value]), [['Roll', '4'], ['Start line', '-0.6°'], ['Ball speed', '6.5'], ['Face angle', '+0.2°']]);
});

test('no shot, or a shot with nothing in it, does not throw', () => {
  assert.deepEqual(P.pickStats('range_3d', null), []);
  assert.deepEqual(P.pickStats('range_3d', {}), []);
  for (const html of [P.barHtml('range_3d', null), P.heroHtml(null), P.challengeHtml(null)]) assert.ok(html.length > 0);
  assert.match(P.dispersionHtml({}, ''), /Avg carry/);
});

test('the made-up preview shot is labelled as a sample', () => {
  const s = shot({ isPreviewSeed: true });
  assert.match(P.barHtml('range_3d', s), /Sample shot/);
  assert.match(P.heroHtml(s), /Sample shot/);
});

test('text from shots and challenges is escaped', () => {
  const evil = '<img src=x onerror=alert(1)>';
  const s = shot({ activeClub: evil, shotShape: { name: evil } });
  s.scorecard.cards[0].value = evil;
  const html = P.barHtml('range_3d', s) + P.heroHtml(s) + P.challengeHtml({ name: evil, status: evil, target: evil, score: evil, streak: evil });
  assert.ok(!html.includes('<img'));
});

function fakeElement(className = '') {
  const el = {
    className,
    dataset: {},
    children: [],
    innerHTML: '',
    classList: { contains: (c) => el.className.split(' ').includes(c) },
    appendChild: (child) => { el.children.push(child); child.remove = () => el.children.splice(el.children.indexOf(child), 1); },
    ownerDocument: { createElement: () => fakeElement() },
  };
  return el;
}

test('the number bar is added once, and removed on a slide that is numbers already', () => {
  const slot = fakeElement();
  P.decorate(slot, 'range_3d', { currentShot: shot() });
  P.decorate(slot, 'clubface_3d', { currentShot: shot() });
  assert.equal(slot.children.length, 1);
  assert.match(slot.children[0].innerHTML, /Center Flush/);
  P.decorate(slot, 'metric_tiles', { currentShot: shot() });
  assert.equal(slot.children.length, 0);
  assert.equal(slot.dataset.slide, 'metric_tiles');
});

test('controls fade after a quiet spell, come back on input, and leaving removes every listener', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const listeners = new Map();
  const win = {
    addEventListener: (name, fn) => listeners.set(name, fn),
    removeEventListener: (name, fn) => { if (listeners.get(name) === fn) listeners.delete(name); },
  };
  const classes = new Set();
  let drawerOpen = false;
  const overlay = {
    classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c) },
    querySelector: () => (drawerOpen ? {} : null),
  };
  const stop = P.watchIdle(overlay, { win, delayMs: 100 });
  t.mock.timers.tick(100);
  assert.ok(classes.has('is-idle'));

  listeners.get('keydown')({ type: 'keydown' });
  assert.ok(!classes.has('is-idle'));
  t.mock.timers.tick(100);

  const still = { type: 'mousemove', screenX: 5, screenY: 5 };
  listeners.get('mousemove')(still);
  t.mock.timers.tick(100);
  listeners.get('mousemove')(still);
  assert.ok(classes.has('is-idle'), 'a layout change under a still pointer does not wake the bars');

  drawerOpen = true;
  listeners.get('pointerdown')({ type: 'pointerdown' });
  t.mock.timers.tick(300);
  assert.ok(!classes.has('is-idle'), 'bars stay while the playlist drawer is open');

  stop();
  assert.equal(listeners.size, 0);
  t.mock.timers.tick(1000);
  assert.ok(!classes.has('is-idle'));
});

test('every big-screen style is scoped to the presentation overlay', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'presentation10ft.css'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/@property[^{]*\{[^}]*\}/g, '')
    .replace(/@(media|container)[^{]*\{/g, '');
  const selectors = css.split('}').map((rule) => rule.split('{')[0].trim()).filter(Boolean);
  assert.ok(selectors.length > 50);
  for (const list of selectors) {
    for (const selector of list.split(/,(?![^(]*\))/)) assert.match(selector.trim(), /^\.present-overlay\b/, selector);
  }
});
