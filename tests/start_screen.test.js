/**
 * Start screen rules (engine/startScreen.js), how main.js saves them, and how the renderer is wired.
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const S = require('../engine/startScreen');
const Pres = require('../renderer/presentationMode');
const { startArt } = require('../renderer/startArt');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const DAY = '2030-05-01';
const NEXT = '2030-05-02';
const fresh = () => S.sanitizeStartState(null);

test('six activities, each with art and only real presentation views', () => {
  assert.deepEqual(S.ACTIVITIES.map((a) => a.id), ['practice', 'swing', 'course', 'scramble', 'kids', 'short']);
  const slides = new Set(Pres.PRESENTATION_SLIDES.map((s) => s.id));
  for (const a of S.ACTIVITIES) {
    for (const view of [...a.views, ...a.on]) assert.ok(slides.has(view), `${a.id}: ${view}`);
    assert.ok(a.on.every((v) => a.views.includes(v)), `${a.id}: default views are offered`);
    assert.match(startArt(a.id), /^<svg /);
  }
  for (const slide of slides) assert.ok(S.VIEW_LABELS[slide], `short name for ${slide}`);
});

test('a first run asks nothing and saves nothing', () => {
  assert.deepEqual(fresh(), { v: 1, showAtLaunch: true, lastActivity: null, saved: {}, today: { date: null, changes: {} } });
  assert.deepEqual(S.sanitizeStartState(undefined, { presentation: Pres.DEFAULT_PRESENTATION_CONFIG }).saved, {});
});

test('a playlist the player already set up becomes the Practice default', () => {
  const state = S.sanitizeStartState(null, { presentation: { enabledSlides: ['hero_kpis', 'dispersion'], layoutMode: 'split', anchorSlide: 'hero_kpis' } });
  assert.deepEqual(state.saved, { practice: { views: ['hero_kpis', 'dispersion'], layout: 'split', anchor: 'hero_kpis' } });
  // Saved start-screen state is never re-seeded.
  assert.deepEqual(S.sanitizeStartState(fresh(), { presentation: { enabledSlides: ['dispersion'] } }).saved, {});
});

test('saved state is validated field by field', () => {
  const state = S.sanitizeStartState({
    showAtLaunch: false,
    lastActivity: 'moon_golf',
    saved: { practice: { bigScreen: 'yes', views: ['range_3d', 'nope', 'range_3d'], layout: 'wide', impact: false, extra: 1 }, nope: { impact: true } },
    today: { date: 'today', changes: { practice: { impact: true } } },
  });
  assert.equal(state.showAtLaunch, false);
  assert.equal(state.lastActivity, null);
  assert.deepEqual(state.saved, { practice: { views: ['range_3d'], impact: false } });
  assert.deepEqual(state.today, { date: null, changes: {} });
});

test('a change lasts for today; saving keeps it', () => {
  let state = S.setToday(fresh(), 'practice', { voice: true }, DAY);
  assert.equal(S.effectiveSetup(state, 'practice', DAY).voice, true);
  assert.equal(S.effectiveSetup(state, 'practice', NEXT).voice, false);
  assert.equal(S.defaultSetup(state, 'practice').voice, false);
  assert.equal(S.effectiveSetup(state, 'swing', DAY).voice, false, 'voice is per activity');

  // A new day starts clean.
  assert.deepEqual(Object.keys(S.setToday(state, 'swing', { impact: false }, NEXT).today.changes), ['swing']);

  state = S.saveAsDefault(state, 'practice', S.effectiveSetup(state, 'practice', DAY), DAY);
  assert.equal(S.effectiveSetup(state, 'practice', NEXT).voice, true);
  assert.deepEqual(state.today.changes, {});
});

test('quiet balls follows you to every activity for the day', () => {
  const state = S.setToday(fresh(), 'practice', { quiet: true }, DAY);
  for (const id of ['practice', 'swing', 'course', 'scramble', 'short']) assert.equal(S.effectiveSetup(state, id, DAY).quiet, true, id);
  assert.equal(state.today.changes.kids, undefined);
  assert.equal(S.effectiveSetup(state, 'swing', NEXT).quiet, false);
});

test('switches are taken from the app the first time, once; quiet never becomes a default that way', () => {
  const state = S.seedToggles(fresh(), { impact: false, chime: true, voice: true, quiet: true, kidsSound: false, kidsVoice: false });
  assert.deepEqual(state.saved.swing, { impact: false, chime: true, voice: true });
  assert.deepEqual(state.saved.kids, { sound: false, voice: false });
  assert.equal(S.seedToggles(state, { impact: true, chime: false, voice: false }), state);
  assert.equal(S.seedToggles(state, { replay: false }).saved.course.replay, false, 'replay fills in when the companion appears');
});

test('chips: impact sound and grade chime are separate, Replay needs a companion, Kids Zone keeps one Sound', () => {
  const setup = S.builtinSetup('practice');
  const ids = (id, opts) => S.chipsFor(id, S.builtinSetup(id), opts).map((c) => c.id);
  assert.deepEqual(S.chipsFor('practice', setup).filter((c) => c.group === 'session').map((c) => c.label), ['Impact sound', 'Grade chime', 'Voice', 'Foam balls']);
  assert.ok(ids('practice', { replayAvailable: true }).includes('replay'));
  assert.deepEqual(ids('kids', { replayAvailable: true }), ['sound', 'voice']);
  assert.ok(ids('practice', { all: true }).includes('view:game_3d'), 'More views offers every other slide');
  const off = S.chipsFor('short', S.builtinSetup('short'));
  assert.ok(off.filter((c) => c.group === 'tv').every((c) => !c.on), 'nothing is on the TV with the big screen off');
});

test('flipping chips', () => {
  const practice = S.builtinSetup('practice');
  assert.deepEqual(S.toggleChip('practice', practice, 'chime'), { chime: false });
  assert.deepEqual(S.toggleChip('practice', practice, 'view:clubface_3d').views, ['range_3d', 'delivery_3d', 'swing_video', 'hero_kpis']);
  // Back on, it goes where it was, not to the end.
  const without = { ...practice, views: ['range_3d', 'delivery_3d', 'swing_video', 'hero_kpis'] };
  assert.deepEqual(S.toggleChip('practice', without, 'view:clubface_3d').views, practice.views);
  // Asking for a view turns the big screen on, and never drops that view.
  assert.deepEqual(S.toggleChip('short', S.builtinSetup('short'), 'view:swing_video'), { bigScreen: true, views: S.builtinSetup('short').views });
  assert.equal(S.toggleChip('practice', { ...practice, views: ['hero_kpis'] }, 'view:hero_kpis'), null, 'one view stays');
  assert.deepEqual(S.toggleChip('practice', practice, 'preset:swing_fix').views, Pres.PRESENTATION_PRESETS.swing_fix.slides);
  assert.deepEqual(S.toggleChip('practice', practice, 'split'), { layout: 'split', anchor: 'range_3d', bigScreen: true });
  assert.equal(S.toggleChip('kids', S.builtinSetup('kids'), 'view:range_3d'), null);
  assert.equal(S.toggleChip('practice', practice, 'sound'), null);
});

test('the course and the scramble start on the big screen and stay on the course, unless the player saved otherwise', () => {
  for (const id of ['course', 'scramble']) {
    assert.equal(S.builtinSetup(id).bigScreen, true, id);
    assert.deepEqual(S.builtinSetup(id).views, ['game_3d'], id);
    const saved = { ...fresh(), saved: { [id]: { bigScreen: false, views: ['game_3d', 'hero_kpis'] } } };
    const setup = S.effectiveSetup(saved, id, '2026-01-01');
    assert.deepEqual([setup.bigScreen, setup.views], [false, ['game_3d', 'hero_kpis']], id);
  }
  // The short game has no slide that shows its target and grade.
  assert.equal(S.builtinSetup('short').bigScreen, false);
});

test('a ball hit on the Start screen is routed to the highlighted tile', () => {
  assert.equal(S.routingFor('kids'), 'kids');
  assert.equal(S.routingFor('scramble', { gameMode: 'solo' }), 'gamelab_arcade');
  assert.equal(S.routingFor('course', { gameMode: 'scramble' }), 'gamelab_solo');
  assert.equal(S.routingFor('course', { gameMode: 'ctp', resume: true }), 'gamelab_arcade');
  assert.equal(S.routingFor('course', { gameMode: 'ctp' }), 'gamelab_solo', 'starting the course swaps to a solo round');
  assert.equal(S.routingFor('course', { stadium: true }), 'gamelab_arcade');
  for (const id of ['practice', 'swing', 'short']) assert.equal(S.routingFor(id, { gameMode: 'scramble' }), 'practice', id);
});

test('which activity is on screen', () => {
  const ui = (over) => ({ kids: false, mode: 'practice', sub: 'range', track: 'links', gameMode: 'solo', ...over });
  assert.equal(S.detectActivity(ui(), 'swing'), 'swing');
  assert.equal(S.detectActivity(ui(), 'kids'), 'practice');
  assert.equal(S.detectActivity(ui({ sub: 'shortgame' }), 'practice'), 'short');
  assert.equal(S.detectActivity(ui({ mode: 'gamelab', gameMode: 'scramble' }), 'course'), 'scramble');
  assert.equal(S.detectActivity(ui({ mode: 'gamelab', gameMode: 'ctp' }), null), 'course');
  assert.equal(S.detectActivity(ui({ kids: true }), 'practice'), 'kids');
  assert.equal(S.detectActivity(ui({ mode: 'review' }), 'short'), 'short');
  assert.equal(S.matchesUi('practice', ui({ mode: 'review' })), false);
});

test('only a new, real, just-hit shot counts as arriving', () => {
  const now = Date.now();
  const snap = (shot, eventType = 'shot') => ({ eventType, currentShot: { id: 'a', ts: new Date(now - 1000).toISOString(), ...shot } });
  assert.equal(S.arrivingShotId(snap({}), null, now), 'a');
  assert.equal(S.arrivingShotId(snap({}), 'a', now), null, 'club data re-sent for the same shot');
  assert.equal(S.arrivingShotId(snap({}, 'state'), null, now), null);
  for (const flag of ['isDemo', 'isPreviewSeed', 'isTap']) assert.equal(S.arrivingShotId(snap({ [flag]: true }), null, now), null, flag);
  assert.equal(S.arrivingShotId(snap({ ts: new Date(now - 3600000).toISOString() }), null, now), null, 'replayed history');
});

test('not shown at launch in the middle of a session, or when turned off', () => {
  const now = Date.now();
  const shot = (agoMin, over = {}) => ({ ts: new Date(now - agoMin * 60000).toISOString(), ...over });
  assert.equal(S.shouldShowAtLaunch(fresh(), { shots: [] }, now), true);
  assert.equal(S.shouldShowAtLaunch(fresh(), { shots: [shot(5)] }, now), false);
  assert.equal(S.shouldShowAtLaunch(fresh(), { shots: [shot(90), shot(1, { isPreviewSeed: true })] }, now), true);
  assert.equal(S.shouldShowAtLaunch({ ...fresh(), showAtLaunch: false }, { shots: [] }, now), false);
  // Restarted mid-session: only the open session remembers.
  assert.equal(S.shouldShowAtLaunch(fresh(), { shots: [], activeSession: { lastShotAt: shot(3).ts } }, now), false);
  assert.equal(S.shouldShowAtLaunch(fresh(), { shots: [], activeSession: { lastShotAt: shot(600).ts } }, now), true);
});

test('arrow keys move to the neighbouring control', () => {
  const box = (left, top) => ({ left, top, width: 100, height: 40 });
  const rects = [box(0, 0), box(110, 0), box(220, 0), box(0, 50), box(110, 50)];
  assert.equal(S.nextFocus(rects, 0, 'ArrowRight'), 1);
  assert.equal(S.nextFocus(rects, 2, 'ArrowRight'), 2, 'stops at the edge');
  assert.equal(S.nextFocus(rects, 2, 'ArrowDown'), 4);
  assert.equal(S.nextFocus(rects, 4, 'ArrowUp'), 1);
  assert.equal(S.nextFocus(rects, 3, 'ArrowLeft'), 3);
});

test('main.js saves the start screen beside the presentation config', () => {
  const src = read('main.js');
  assert.match(src, /require\('\.\/engine\/startScreen'\)/);
  assert.match(src, /next\.startScreen = sanitizeStartState\(/);
});

test('the renderer loads the start screen before app.js, with no inline handlers', () => {
  const html = read('renderer/index.html');
  const order = ['presentationMode.js', '../engine/startScreen.js', 'startArt.js', 'start.js', 'app.js'].map((f) => html.indexOf(`src="${f}"`));
  assert.ok(order.every((at, i) => at > 0 && (i === 0 || at > order[i - 1])), 'script order');
  assert.ok(html.includes('href="start.css"'));
  for (const file of ['renderer/start.js', 'renderer/startArt.js']) assert.doesNotMatch(read(file), /\son[a-z]+="|<script/, file);
  assert.match(read('renderer/app.js'), /\['H \/ Home', /, 'listed in the shortcut help');
});

// ------------------------------------------------------------------ changes made outside the chips

const readings = (over = {}) => ({
  impact: true, chime: true, voice: false, quiet: false, kidsSound: true, kidsVoice: false,
  views: ['range_3d', 'hero_kpis'], layout: 'full', anchor: 'game_3d', ...over,
});

test('only a setting that actually changed counts, so yesterday is not re-stamped after midnight', () => {
  // Left running overnight with yesterday's sound off: nothing changed, so nothing is recorded for the new day.
  const yesterday = readings({ impact: false, quiet: true });
  assert.deepEqual(S.externalChanges(yesterday, { ...yesterday }, 'practice', { tv: true }), {});
  assert.deepEqual(S.externalChanges(null, yesterday, 'practice', { tv: true }), {}, 'first look is only a baseline');
  assert.deepEqual(S.externalChanges(yesterday, { ...yesterday, voice: true }, 'practice'), { voice: true });
});

test('an outside change belongs to the switches the activity has', () => {
  const next = readings({ voice: true, kidsSound: false, quiet: true, views: ['hero_kpis'] });
  assert.deepEqual(S.externalChanges(readings(), next, 'kids', { tv: true }), { sound: false, quiet: true });
  assert.deepEqual(S.externalChanges(readings(), next, 'swing'), { voice: true, quiet: true });
  assert.deepEqual(S.externalChanges(readings(), next, 'swing', { tv: true }), { voice: true, quiet: true, views: ['hero_kpis'] });
});

test('a choice made in Settings is kept for good, not just today', () => {
  let state = S.seedToggles(fresh(), { impact: true, chime: true, voice: false, kidsSound: true, kidsVoice: false });
  state = S.setToday(state, 'practice', { impact: true, voice: true }, DAY);
  state = S.keepSwitches(state, { impact: false }, DAY);
  for (const id of ['practice', 'swing', 'course', 'scramble', 'short']) {
    assert.equal(S.effectiveSetup(state, id, DAY).impact, false, `${id} today`);
    assert.equal(S.effectiveSetup(state, id, NEXT).impact, false, `${id} tomorrow`);
  }
  assert.equal(S.effectiveSetup(state, 'practice', DAY).voice, true, "today's other changes stay");
  assert.equal(S.effectiveSetup(state, 'kids', DAY).sound, true);
  state = S.keepSwitches(state, { sound: false }, DAY, ['kids']);
  assert.equal(S.effectiveSetup(state, 'kids', NEXT).sound, false);
});

test('Replay is left alone until it is chosen, and a change today is undone tomorrow', () => {
  assert.equal(S.builtinSetup('practice').replay, null);
  // The chip was flipped off: the value from before the flip becomes the default first.
  let state = S.seedToggles(fresh(), { replay: true });
  state = S.setToday(state, 'practice', { replay: false }, DAY);
  assert.equal(S.effectiveSetup(state, 'practice', NEXT).replay, true);
  // With no default at all, a choice still offers "Save as my default".
  const base = S.defaultSetup(fresh(), 'practice');
  assert.equal(S.setupsDiffer(base, { ...base, replay: false }), true);
  assert.equal(S.setupsDiffer({ ...base, replay: false }, base), false, '"unknown" is not a change');
});

test('six chips at most on a tile, the rest behind More', () => {
  for (const a of S.ACTIVITIES) {
    for (const replayAvailable of [false, true]) {
      const setup = S.builtinSetup(a.id);
      const all = S.chipsFor(a.id, setup, { replayAvailable });
      const { top, rest } = S.tileChips(a.id, setup, { replayAvailable });
      assert.ok(top.length <= 6, `${a.id}: ${top.length}`);
      assert.equal(top.length, Math.min(6, all.length), `${a.id} fills the room it has`);
      assert.deepEqual([...top, ...rest].map((c) => c.id).sort(), all.map((c) => c.id).sort(), `${a.id} loses nothing`);
    }
    for (const id of a.primary) assert.ok(id === 'replay' || S.chipsFor(a.id, S.builtinSetup(a.id), { replayAvailable: true }).some((c) => c.id === id), `${a.id}: ${id}`);
  }
  const top = (id, opts) => S.tileChips(id, S.builtinSetup(id), opts).top.map((c) => c.id);
  assert.deepEqual(top('practice'), ['bigScreen', 'view:swing_video', 'impact', 'chime', 'voice', 'quiet']);
  assert.ok(top('swing', { replayAvailable: true }).includes('replay'));
  for (const id of ['practice', 'swing', 'course', 'scramble', 'short']) assert.ok(top(id).includes('quiet'), `${id}: foam balls in reach`);
});

test('labels a golfer reads at a glance', () => {
  const labels = S.chipsFor('swing', S.builtinSetup('swing')).map((c) => c.label);
  assert.ok(labels.includes('Foam balls') && labels.includes('Strike spot') && labels.includes('Club path'));
  assert.ok(!labels.includes('Quiet balls'));
});

test('malformed saved data', () => {
  for (const raw of [[], 'x', 7, true]) assert.equal(S.sanitizeStartState(raw).showAtLaunch, true);
  const state = S.sanitizeStartState({ lastActivity: ['practice'], saved: [], today: { date: DAY, changes: 'all' } });
  assert.equal(state.lastActivity, null);
  assert.deepEqual([state.saved, state.today.changes], [{}, {}]);
});

test('Kids Zone is only the current activity while it is open', () => {
  const ui = { kids: false, mode: 'review', sub: 'range', track: 'links', gameMode: 'solo' };
  assert.equal(S.detectActivity(ui, 'kids'), 'practice');
});
