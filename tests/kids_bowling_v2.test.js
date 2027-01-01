'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const KZ = require('../renderer/kids');

const kid = (over = {}) => ({ id: 'k1', name: 'Player', age: 4, kind: 'kid', ...over });
const adult = (over = {}) => ({ id: 'a1', name: 'Grown-up', kind: 'adult', ...over });
const mk = (hla, over = {}) => ({ ballSpeed: 15, totalYds: 6, hla, source: 'launch_monitor', ...over });
const fakeScore = (tier, effort) => ({ stars: 1, effort, isPersonalBest: false, tier });
const play = (a, shot, player, score) => {
  const ctx = { player, score: score || fakeScore('nice', 0.3), playerStats: { recent: [], best: 0 } };
  return KZ.getGame('bowling').apply(a, shot, ctx);
};
const fresh = () => KZ.createKidsArcadeState();
const left = (a, lane) => a.bowl[lane].pins.filter(Boolean).length;

test('kid lane: bumpers clamp the effective angle; extreme hla still contacts a pin', () => {
  const a = fresh();
  play(a, mk(80), kid());
  assert.ok(left(a, 'kid') <= 9);
  assert.equal(a.bowl.kid.last.dir, 1);
  const b = fresh();
  play(b, mk(-500), kid());
  assert.ok(left(b, 'kid') <= 9);
  assert.equal(a.bowl.adult.pins.every(Boolean), true);
});

test('kid lane: any contact knocks at least one pin', () => {
  for (const hla of [-90, -20, -7, 0, 3, 12, 90]) {
    const a = fresh();
    play(a, mk(hla), kid(), fakeScore('nice', 0));
    assert.ok(left(a, 'kid') <= 9, `hla ${hla}`);
  }
});

test('kid lane: strike needs great/mega and |effective angle| <= 3', () => {
  let a = fresh();
  let out = play(a, mk(6), kid(), fakeScore('great', 1)); // eff 3
  assert.equal(left(a, 'kid'), 0);
  assert.equal(out.trophyWon, true);
  assert.match(out.headline, /STRIKE/);
  a = fresh();
  play(a, mk(6.2), kid(), fakeScore('great', 1)); // eff 3.1
  assert.ok(left(a, 'kid') > 0);
  a = fresh();
  play(a, mk(0), kid(), fakeScore('nice', 0.4));
  assert.ok(left(a, 'kid') > 0);
  a = fresh();
  play(a, mk(-5), kid(), fakeScore('mega', 1.3));
  assert.equal(left(a, 'kid'), 0);
});

test('kid lane: direction-aware knocks', () => {
  const l = fresh();
  play(l, mk(-8), kid(), fakeScore('nice', 0));
  const knockedL = l.bowl.kid.last.knocked;
  assert.ok(knockedL.length >= 1);
  assert.ok(knockedL.every((i) => [1, 3, 6, 7].includes(i)), JSON.stringify(knockedL));
  const r = fresh();
  play(r, mk(8), kid(), fakeScore('nice', 0));
  assert.ok(r.bowl.kid.last.knocked.every((i) => [2, 5, 8, 9].includes(i)));
  assert.equal(l.bowl.kid.last.dir, -1);
});

test('kid lane: chain rule only at effort >= 0.6, behind on the travelled side', () => {
  const lo = fresh();
  play(lo, mk(0), kid(), fakeScore('nice', 0.59));
  const hi = fresh();
  play(hi, mk(0), kid(), fakeScore('nice', 0.6));
  assert.ok(hi.bowl.kid.last.knocked.length > lo.bowl.kid.last.knocked.length);
  const ch = fresh();
  play(ch, mk(2), kid(), fakeScore('nice', 0.6));
  const k0 = fresh();
  play(k0, mk(2), kid(), fakeScore('nice', 0.59));
  const extra = ch.bowl.kid.last.knocked.filter((i) => !k0.bowl.kid.last.knocked.includes(i));
  assert.ok(extra.length >= 1);
  assert.ok(extra.every((i) => [2, 5, 8, 9].includes(i)));
  // determinism
  const again = fresh();
  play(again, mk(2), kid(), fakeScore('nice', 0.6));
  assert.deepEqual(again.bowl.kid.last.knocked, ch.bowl.kid.last.knocked);
});

test('kid lane: team clear, strike, spare labels', () => {
  let a = fresh();
  play(a, mk(0), kid(), fakeScore('great', 1));
  assert.equal(a.bowl.kid.last.label, 'Strike');
  // spare: roll 1 leaves pins, roll 2 clears
  a = fresh();
  play(a, mk(8), kid(), fakeScore('nice', 0));
  assert.ok(left(a, 'kid') > 0);
  let out = play(a, mk(0), kid({ id: 'k2' }), fakeScore('great', 1));
  assert.equal(a.bowl.kid.last.label, 'Spare');
  assert.equal(out.trophyWon, true);
  // team clear on roll 3+
  a = fresh();
  play(a, mk(30), kid(), fakeScore('nice', 0));
  play(a, mk(-30), kid({ id: 'k2' }), fakeScore('nice', 0));
  assert.ok(left(a, 'kid') > 0);
  out = play(a, mk(0), kid(), fakeScore('great', 1));
  assert.equal(a.bowl.kid.last.label, 'Team clear');
  assert.match(out.headline, /Team clear/);
  // next shot starts a fresh rack
  play(a, mk(30), kid(), fakeScore('nice', 0));
  assert.ok(left(a, 'kid') >= 1 && a.bowl.kid.roll === 1);
});

test('adult lane thresholds', () => {
  let a = fresh();
  let out = play(a, mk(1.5), adult());
  assert.equal(left(a, 'adult'), 0);
  assert.equal(a.bowl.adult.last.label, 'Strike');
  assert.equal(out.trophyWon, true);

  // pocket: 7-9 pins, from the side of the sign
  a = fresh();
  play(a, mk(2.5), adult(), fakeScore('nice', 0.3));
  assert.equal(left(a, 'adult'), 3);
  assert.deepEqual(a.bowl.adult.pins.map((u, i) => (u ? i : -1)).filter((i) => i >= 0), [3, 6, 7]);
  a = fresh();
  play(a, mk(-2.5), adult(), fakeScore('nice', 1.2));
  assert.equal(left(a, 'adult'), 1);
  assert.equal(a.bowl.adult.pins[9], true);

  // side pins
  a = fresh();
  play(a, mk(6), adult());
  assert.deepEqual(a.bowl.adult.last.knocked, [2, 5, 8, 9]);
  a = fresh();
  play(a, mk(-8), adult());
  assert.deepEqual(a.bowl.adult.last.knocked, [1, 3, 6, 7]);

  // gutter
  a = fresh();
  out = play(a, mk(8.1), adult());
  assert.equal(left(a, 'adult'), 10);
  assert.equal(a.bowl.adult.last.gutter, true);
  assert.match(out.headline, /Try again!/);
  assert.equal(out.trophyWon, false);
  assert.ok(out.starsEarned >= 1);
});

test('adult lane: falls back to offlineYds and uses 2-roll frames that reset', () => {
  const a = fresh();
  play(a, { ballSpeed: 40, totalYds: 40, offlineYds: 0 }, adult());
  assert.equal(left(a, 'adult'), 0);
  const b = fresh();
  play(b, mk(6), adult()); // roll 1: side pins
  assert.equal(left(b, 'adult'), 6);
  assert.equal(b.bowl.adult.done, false);
  play(b, mk(0), adult()); // roll 2: down the middle -> spare
  assert.equal(b.bowl.adult.last.label, 'Spare');
  assert.equal(b.bowl.adult.done, true);
  play(b, mk(6), adult()); // new frame, fresh rack
  assert.equal(b.bowl.adult.roll, 1);
  assert.equal(left(b, 'adult'), 6);
  // frame ends after roll 2 even without a clear
  const c = fresh();
  play(c, mk(9), adult());
  play(c, mk(9), adult());
  assert.equal(c.bowl.adult.done, true);
  assert.equal(c.bowl.adult.frames, 1);
  play(c, mk(6), adult());
  assert.equal(left(c, 'adult'), 6);
});

test('separate racks per lane', () => {
  const a = fresh();
  play(a, mk(8), kid(), fakeScore('nice', 0));
  assert.ok(left(a, 'kid') < 10);
  assert.equal(left(a, 'adult'), 10);
  play(a, mk(6), adult());
  assert.equal(left(a, 'adult'), 6);
  const kidLeft = left(a, 'kid');
  play(a, mk(0), adult());
  assert.equal(left(a, 'kid'), kidLeft);
  KZ.resetKidsGame(a, 'bowling');
  assert.equal(left(a, 'kid'), 10);
  assert.equal(left(a, 'adult'), 10);
});

test('render: SVG for both lanes, no NaN, escapes names, short canvas words', () => {
  const a = fresh();
  const evil = '<img src=x onerror=1>';
  KZ.applyKidsShotToGame(a, 'bowling', mk(8), kid({ name: evil }));
  KZ.applyKidsShotToGame(a, 'bowling', mk(2), adult({ name: evil }));
  for (const p of [kid({ name: evil }), adult({ name: evil })]) {
    const svg = KZ.renderKidsGameSvg('bowling', a, mk(8), { player: p, score: null, playerStats: null });
    assert.ok(svg.startsWith('\n      <svg') || svg.includes('<svg'));
    assert.ok(!svg.includes('NaN') && !svg.includes('undefined') && !svg.includes('<img'));
    assert.ok(!/yd/i.test(svg));
    assert.ok(svg.includes(p.kind === 'kid' ? 'kz-bowl-kid' : 'kz-bowl-adult'));
    for (const m of svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)) assert.ok(m[1].split(/\s+/).length <= 4);
  }
  assert.ok(KZ.renderKidsGameSvg('bowling', fresh(), null).includes('<svg'));
  assert.ok(KZ.renderKidsGameSvg('bowling', fresh(), null, { player: adult(), score: null, playerStats: null }).includes('<svg'));
});
