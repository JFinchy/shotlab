'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const KZ = require('../renderer/kids');
const ks = require('../engine/kids_state');
const engine = require('../engine/kids');

const kid = (over = {}) => ({ id: 'k1', name: 'Player', age: 4, kind: 'kid', ...over });
const adult = (over = {}) => ({ id: 'a1', name: 'Grown-up', kind: 'adult', ...over });
const shot = (over = {}) => ({ ballSpeed: 15, totalYds: 6, hla: 0, source: 'launch_monitor', ...over });

test('registry: all 4 games registered in order, unknown id falls back, extension works', () => {
  assert.deepEqual(KZ.KIDS_GAMES.map((g) => g.id).slice(0, 4), ['rocket', 'trex', 'monster', 'bowling']);
  for (const g of KZ.KIDS_GAMES) {
    for (const f of ['id', 'icon', 'name', 'short', 'clubTip', 'desc', 'goalLabel', 'skillId']) assert.ok(g[f], `${g.id}.${f}`);
    for (const f of ['reset', 'apply', 'render']) assert.equal(typeof g[f], 'function');
  }
  assert.equal(KZ.getGame('nope').id, 'rocket');
  assert.equal(KZ.hasGame('nope'), false);
  assert.ok(KZ.renderKidsGameSvg('nope', KZ.createKidsArcadeState(), null).includes('<svg'));
  assert.throws(() => KZ.registerGame({ id: 'Bad Id' }));
  assert.throws(() => KZ.registerGame({ id: 'x-ok' }), /missing/);

  // A new game registers, appears in KIDS_GAMES (same array reference), and is lazily initialised.
  const ref = KZ.KIDS_GAMES;
  KZ.registerGame({
    id: 'tmp-test', icon: 'x', name: 'T', short: 'T', clubTip: '', desc: '', goalLabel: '', skillId: 'aim',
    init(a) { a.tmpCount = 0; },
    reset(a) { a.tmpCount = 0; },
    apply(a, s, ctx) { a.tmpCount += 1; return { starsEarned: ctx.score.stars, trophyWon: false, headline: 'h', subline: 's' }; },
    render(a) { return `<svg>${a.tmpCount}</svg>`; },
  });
  try {
    assert.equal(ref, KZ.KIDS_GAMES);
    const a = KZ.createKidsArcadeState();
    KZ.applyKidsShotToGame(a, 'tmp-test', shot(), kid());
    assert.equal(a.tmpCount, 1);
    assert.equal(KZ.renderKidsGameSvg('tmp-test', a), '<svg>1</svg>');
  } finally {
    ref.splice(ref.findIndex((g) => g.id === 'tmp-test'), 1);
  }
  const index = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'kidsGames', 'index.js'), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'index.html'), 'utf8');
  for (const g of ['rocket', 'trex', 'monster', 'bowling']) {
    assert.ok(index.includes(`'./${g}'`));
    assert.ok(html.includes(`<script src="kidsGames/${g}.js"></script>`));
  }
});

test('sanitizeKidsState: 1-4 players, kind/age handling, voice default, game id shape', () => {
  const def = ks.defaultKidsState();
  assert.equal(def.voiceOn, true);
  assert.deepEqual(def.kids.map((p) => p.kind), ['kid', 'adult']);
  assert.equal(def.kids[0].age, 4);
  assert.equal('age' in def.kids[1], false);

  const one = ks.sanitizeKidsState({ kids: [{ name: 'Solo', age: 3 }] });
  assert.equal(one.kids.length, 1);
  assert.deepEqual(one.kids[0], { id: 'k1', name: 'Solo', kind: 'kid', age: 3 });

  const many = ks.sanitizeKidsState({
    kids: [{ id: 'a', name: 'A', kind: 'adult', age: 40 }, { id: 'a', name: ' B ', age: 99 }, { name: '' }, kid(), kid({ id: 'k5' })],
  });
  assert.equal(many.kids.length, 4);
  assert.equal('age' in many.kids[0], false, 'adults drop age');
  assert.equal(new Set(many.kids.map((p) => p.id)).size, 4, 'ids unique');
  assert.equal(many.kids[1].kind, 'kid');
  assert.equal(many.kids[1].age, 12);
  assert.equal(many.kids[1].name, 'B');
  assert.equal(many.kids[2].name, 'Player 3');

  // legacy persisted record (no kind) stays a kid; empty list is ignored
  const legacy = ks.sanitizeKidsState({ kids: [{ id: 'k1', name: 'Old', age: 5 }, { id: 'k2', name: 'Old2', age: 4 }] });
  assert.deepEqual(legacy.kids.map((p) => p.kind), ['kid', 'kid']);
  assert.equal(ks.sanitizeKidsState({ kids: [] }, legacy).kids.length, 2);
  assert.equal(ks.sanitizeKidsState({ kids: 'x' }).kids.length, 2);

  // activeTurnIdx clamps when players shrink
  const shrunk = ks.sanitizeKidsState({ kids: [{ name: 'Only' }] }, { ...def, activeTurnIdx: 1 });
  assert.equal(shrunk.activeTurnIdx, 0);
  assert.equal(ks.sanitizeKidsState({ activeTurnIdx: 9 }).activeTurnIdx, 1);

  // voiceOn persisted value kept; game id is a shape check, not an allow-list
  assert.equal(ks.sanitizeKidsState({ voiceOn: false }).voiceOn, false);
  assert.equal(ks.sanitizeKidsState({ activeGame: 'fireworks' }).activeGame, 'fireworks');
  assert.equal(ks.sanitizeKidsState({ activeGame: 'Bad Game!' }).activeGame, 'rocket');
  assert.equal(ks.sanitizeKidsState({ activeGame: 'x'.repeat(30) }).activeGame, 'rocket');
});

test('sanitizeKidsState: playerBests sanitizing and merging', () => {
  const s = ks.sanitizeKidsState({ playerBests: { k1: 9.26, a1: -5, k3: 9999, bad: 'x', '__proto__': 3, 'bad key!': 4, nan: NaN } });
  assert.deepEqual(s.playerBests, { k1: 9.3, a1: 0, k3: 400 });
  const merged = ks.sanitizeKidsState({ playerBests: { k2: 7 } }, s);
  assert.deepEqual(merged.playerBests, { k1: 9.3, a1: 0, k3: 400, k2: 7 });
  assert.deepEqual(ks.sanitizeKidsState({ playerBests: [1, 2] }).playerBests, {});
  const flood = {};
  for (let i = 0; i < 40; i += 1) flood[`p${i}`] = i;
  assert.ok(Object.keys(ks.sanitizeKidsState({ playerBests: flood }).playerBests).length <= 16);
});

test('resolveSwinger: kid out of turn, adult detection, adultUpId, team shapes', () => {
  const team = [kid(), adult(), kid({ id: 'k2', name: 'Two' })];
  const who = (turn, s, up) => KZ.resolveSwinger(team, turn, s, up);
  // slow shot on the kid's turn -> that kid
  assert.equal(who(0, { ballSpeed: 20 }).index, 0);
  assert.equal(who(2, { ballSpeed: 44.9 }).index, 2);
  // legacy pointer sitting on the grown-up: a slow (kid) swing is credited to a kid, not the adult
  const outOfTurn = who(1, { ballSpeed: 10 });
  assert.equal(outOfTurn.player.kind, 'kid');
  assert.equal(outOfTurn.index, 2);
  // fast shot -> first adult, kid turn does not move
  const fast = who(2, { ballSpeed: 120 });
  assert.deepEqual([fast.index, fast.adultHit, fast.clearAdultUp, fast.turnIdx], [1, true, false, 2]);
  assert.equal(KZ.nextTurnIdx(team, fast, true), 2);
  assert.equal(who(0, { ballSpeed: 45 }).index, 1);
  // manual always credits the current kid
  assert.equal(who(0, { source: 'manual', ballSpeed: 99 }).index, 0);
  // adultUpId: slow putt credited to the adult, then cleared; kid stays up
  const putt = who(2, { ballSpeed: 6 }, 'a1');
  assert.deepEqual([putt.index, putt.adultHit, putt.clearAdultUp], [1, true, true]);
  assert.equal(KZ.nextTurnIdx(team, putt, true), 2);
  assert.equal(who(0, { source: 'manual' }, 'a1').index, 1);
  // unknown / kid id in adultUpId is ignored
  assert.equal(who(0, { ballSpeed: 6 }, 'k2').index, 0);
  assert.equal(who(0, { ballSpeed: 6 }, 'nope').index, 0);
  // 2 kids + 1 adult rotation: kid, kid, kid ... adult shots never advance
  let turn = 0;
  const seq = [];
  for (const sp of [10, 100, 10, 10, 100]) {
    const w = KZ.resolveSwinger(team, turn, { ballSpeed: sp }, null);
    seq.push(w.player.id);
    turn = KZ.nextTurnIdx(team, w, true);
  }
  assert.deepEqual(seq, ['k1', 'a1', 'k2', 'k1', 'a1']);
  assert.equal(turn, 2);
  // auto-rotate off: nothing moves
  assert.equal(KZ.nextTurnIdx(team, who(0, { ballSpeed: 10 }), false), 0);
  // kids only: rotate, speed ignored
  const kidsOnly = [kid(), kid({ id: 'k2' })];
  const k = KZ.resolveSwinger(kidsOnly, 1, { ballSpeed: 70 });
  assert.equal(k.index, 1);
  assert.equal(KZ.nextTurnIdx(kidsOnly, k, true), 0);
  // adults only: credited to current, rotate among adults
  const adults = [adult(), adult({ id: 'a2' })];
  const ad = KZ.resolveSwinger(adults, 0, { ballSpeed: 5 });
  assert.deepEqual([ad.index, ad.adultHit], [0, true]);
  assert.equal(KZ.nextTurnIdx(adults, ad, true), 1);
  assert.equal(KZ.nextTurnIdx(adults, KZ.resolveSwinger(adults, 1, {}), true), 0);
  // single player
  const solo = [kid()];
  assert.equal(KZ.nextTurnIdx(solo, KZ.resolveSwinger(solo, 0, { ballSpeed: 90 }), true), 0);
  // out-of-range / empty
  assert.equal(who(7, { ballSpeed: 5 }).player.kind, 'kid');
  assert.equal(KZ.resolveSwinger([], 0, { ballSpeed: 5 }).player, null);
  assert.equal(KZ.nextTurnIdx([], null, true), 0);
});

test('scoreHit: kid age floors, median, personal best mega', () => {
  const empty = { recent: [], best: 0 };
  // age floors: <=4 -> 6, 5-6 -> 12, 7+ -> 20
  assert.equal(KZ.kidAgeFloorYds(3), 6);
  assert.equal(KZ.kidAgeFloorYds(4), 6);
  assert.equal(KZ.kidAgeFloorYds(5), 12);
  assert.equal(KZ.kidAgeFloorYds(6), 12);
  assert.equal(KZ.kidAgeFloorYds(7), 20);
  let sc = KZ.scoreHit(empty, shot({ totalYds: 2 }), kid());
  assert.deepEqual([sc.stars, sc.tier, sc.isPersonalBest], [1, 'nice', false]);
  sc = KZ.scoreHit(empty, shot({ totalYds: 6 }), kid());
  assert.deepEqual([sc.stars, sc.tier, sc.effort], [2, 'great', 1]);
  sc = KZ.scoreHit(empty, shot({ totalYds: 7.5 }), kid());
  // no mega before 3 recorded hits: capped at 2 stars / 'great'
  assert.deepEqual([sc.stars, sc.tier], [2, 'great']);
  sc = KZ.scoreHit({ recent: [6, 6], best: 6 }, shot({ totalYds: 60 }), kid());
  assert.deepEqual([sc.stars, sc.tier, sc.isPersonalBest], [2, 'great', false]);
  assert.equal(KZ.scoreHit({ recent: [6, 6, 6], best: 6 }, shot({ totalYds: 60 }), kid()).tier, 'mega');
  assert.equal(KZ.scoreHit(empty, shot({ totalYds: 11 }), kid({ age: 5 })).stars, 1);
  assert.equal(KZ.scoreHit(empty, shot({ totalYds: 12 }), kid({ age: 6 })).stars, 2);
  assert.equal(KZ.scoreHit(empty, shot({ totalYds: 19 }), kid({ age: 7 })).stars, 1);
  assert.equal(KZ.scoreHit(empty, shot({ totalYds: 100 }), kid()).effort, 1.5, 'effort capped');
  // an age floor applies until 3 hits exist; then median of own hits
  const two = { recent: [20, 20], best: 20 };
  assert.equal(KZ.personalMedian(two, kid()), 6);
  const stats = { recent: [8, 10, 12], best: 12 };
  assert.equal(KZ.personalMedian(stats, kid()), 10);
  assert.equal(KZ.scoreHit(stats, shot({ totalYds: 9 }), kid()).stars, 1);
  assert.equal(KZ.scoreHit(stats, shot({ totalYds: 10 }), kid()).stars, 2);
  assert.equal(KZ.scoreHit(stats, shot({ totalYds: 12.5 }), kid()).tier, 'mega'); // 1.25x median, and a new best
  // personal best mega needs >= 3 hits and beating best
  sc = KZ.scoreHit({ recent: [8, 10, 12], best: 12 }, shot({ totalYds: 12.2 }), kid());
  assert.equal(sc.isPersonalBest, true);
  assert.equal(sc.tier, 'mega');
  sc = KZ.scoreHit({ recent: [10, 10, 10], best: 30 }, shot({ totalYds: 11 }), kid());
  assert.equal(sc.isPersonalBest, false);
  assert.equal(sc.tier, 'great');
  sc = KZ.scoreHit({ recent: [1, 2], best: 2 }, shot({ totalYds: 3 }), kid());
  assert.equal(sc.isPersonalBest, false, 'fewer than 3 hits');
  // manual hits are friendly and fixed
  assert.equal(KZ.scoreHit(empty, { source: 'manual', tier: 'hit', totalYds: 18 }, kid()).stars, 1);
  assert.equal(KZ.scoreHit(empty, { source: 'manual', tier: 'super', totalYds: 36 }, kid()).stars, 2);
});

test('scoreHit: adult precision tiers, never a distance mega', () => {
  const st = { recent: [1, 1, 1], best: 1 };
  assert.equal(KZ.scoreHit(st, shot({ hla: 2, totalYds: 300 }), adult()).stars, 3);
  assert.equal(KZ.scoreHit(st, shot({ hla: -2 }), adult()).stars, 3);
  assert.equal(KZ.scoreHit(st, shot({ hla: 2.1 }), adult()).stars, 2);
  assert.equal(KZ.scoreHit(st, shot({ hla: -5 }), adult()).stars, 2);
  assert.equal(KZ.scoreHit(st, shot({ hla: 5.1 }), adult()).stars, 1);
  for (const hla of [0, 3, 9]) {
    const sc = KZ.scoreHit(st, shot({ hla, totalYds: 500 }), adult());
    assert.notEqual(sc.tier, 'mega');
    assert.equal(sc.isPersonalBest, false);
  }
});

test('applyKidsShotToGame: existing four games still work and track per-player stats', () => {
  const bigSwing = engine.analyzeKidsShot({ ts: 'T1', ball: { speed: 40, vla: 25, hla: 0.5, carry: 36, total: 42 } });
  const roller = engine.analyzeKidsShot({ ts: 'T2', ball: { speed: 4.5, vla: 0, hla: 1.5 } });
  const a = KZ.createKidsArcadeState();

  const r = KZ.applyKidsShotToGame(a, 'rocket', bigSwing, 'Kid One'); // legacy string player
  // First hit: no "mega" before 3 recorded hits, so 2 stars and no instant trophy.
  assert.ok(r.starsEarned === 2 && r.trophyWon === false);
  for (let i = 0; i < 3; i += 1) KZ.applyKidsShotToGame(a, 'rocket', bigSwing, 'Kid One');
  const r2 = KZ.applyKidsShotToGame(a, 'rocket', bigSwing, 'Kid One'); // 5th launch = Moon trophy
  assert.ok(r2.trophyWon === true);
  assert.equal(r.ctx.player.name, 'Kid One');
  assert.ok(r.score && r.playerStats);

  let out;
  for (let i = 0; i < 6; i += 1) {
    out = KZ.applyKidsShotToGame(a, 'trex', roller, kid({ name: 'Kid Two' }));
    if (out.trophyWon) break;
  }
  assert.equal(out.trophyWon, true);
  assert.equal(a.trexHp, 0);
  for (let i = 0; i < 6; i += 1) {
    out = KZ.applyKidsShotToGame(a, 'monster', roller, kid({ name: 'Kid Two' }));
    if (out.trophyWon) break;
  }
  assert.equal(out.trophyWon, true);
  KZ.applyKidsShotToGame(a, 'bowling', bigSwing, kid());
  assert.ok(a.bowlingStrikes >= 1);

  for (const g of KZ.KIDS_GAMES) {
    const svg = KZ.renderKidsGameSvg(g.id, a, bigSwing, { player: kid(), score: null, playerStats: null });
    assert.ok(svg.includes('<svg') && !svg.includes('NaN') && !svg.includes('undefined'), g.id);
    KZ.resetKidsGame(a, g.id);
  }
  assert.equal(a.trexHp, 6);
  assert.equal(a.rocketLaunches, 0);

  // per-player recent (max 10) and best; manual hits are not recorded as distance
  const b = KZ.createKidsArcadeState();
  for (let i = 1; i <= 12; i += 1) KZ.applyKidsShotToGame(b, 'rocket', shot({ totalYds: i }), kid());
  assert.equal(b.players.k1.recent.length, 10);
  assert.equal(b.players.k1.best, 12);
  KZ.applyKidsShotToGame(b, 'rocket', { source: 'manual', tier: 'hit', totalYds: 18, ballSpeed: 18 }, kid());
  assert.equal(b.players.k1.recent.length, 10);
  assert.equal(b.players.k1.best, 12);
  // persisted best seeds the personal best
  const c = KZ.createKidsArcadeState();
  KZ.applyKidsShotToGame(c, 'rocket', shot({ totalYds: 1 }), kid(), { playerBest: 25 });
  assert.equal(c.players.k1.best, 25);
});

test('rocket height follows effort and keeps a per-player best marker; adults get precision stars', () => {
  const a = KZ.createKidsArcadeState();
  const small = KZ.applyKidsShotToGame(a, 'rocket', shot({ totalYds: 3 }), kid());
  const pctSmall = a.rocketLastPct;
  KZ.applyKidsShotToGame(a, 'rocket', shot({ totalYds: 6 }), kid({ id: 'k2' }));
  assert.ok(a.rocketLastPct > pctSmall);
  assert.ok(a.rocketBestPct.k1 && a.rocketBestPct.k2);
  assert.ok(KZ.renderKidsGameSvg('rocket', a, a.lastShot, { player: kid(), score: null, playerStats: null }).includes('YOUR BEST'));
  assert.equal(small.score.tier, 'nice');
  const ad = KZ.applyKidsShotToGame(a, 'rocket', shot({ ballSpeed: 80, totalYds: 250, hla: 1 }), adult());
  assert.equal(ad.score.stars, 3);
  assert.equal(ad.trophyWon, false);
  // trex damage 2 on great/mega, 1 on nice
  const t = KZ.createKidsArcadeState();
  KZ.applyKidsShotToGame(t, 'trex', shot({ totalYds: 1 }), kid());
  assert.equal(t.trexHp, 5);
  KZ.applyKidsShotToGame(t, 'trex', shot({ totalYds: 6 }), kid());
  assert.equal(t.trexHp, 3);
});

test('manual hit analysis carries tier; kids isolation predicate unchanged', () => {
  assert.equal(engine.analyzeKidsShot({ source: 'manual', tier: 'super', ts: 't' }).tier, 'super');
  assert.equal(engine.analyzeKidsShot({ source: 'manual', tier: 'hit', ts: 't' }).tier, 'hit');
  assert.equal(engine.isKidsZoneRawShot({ session_id: 'kids_zone', ball: { speed: 90 } }), true);
  const mainSrc = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  assert.ok(mainSrc.includes("require('./engine/kids_state')"));
  assert.equal(mainSrc.includes('VALID_KIDS_GAMES'), false);
});

const REAL_GAMES = () => KZ.KIDS_GAMES.filter((g) => g.id !== 'tmp-test');

test('every game: canvas text <= 4 words, no yardage; spoken headlines have no numbers with units', () => {
  const players = [kid(), adult()];
  for (const g of REAL_GAMES()) {
    const a = KZ.createKidsArcadeState();
    const seen = [];
    const check = (svg, tag) => {
      seen.push(svg);
      assert.ok(!/\byds?\b|yard/i.test(svg), `${g.id} ${tag}: yardage on canvas`);
      assert.ok(!svg.includes('NaN') && !svg.includes('undefined'), `${g.id} ${tag}`);
      for (const m of svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)) {
        const words = m[1].trim().split(/\s+/).filter(Boolean);
        assert.ok(words.length <= 4, `${g.id} ${tag}: "${m[1]}" has ${words.length} words`);
      }
    };
    check(KZ.renderKidsGameSvg(g.id, a, null, { player: kid(), players, score: null, playerStats: null }), 'fresh');
    check(KZ.renderKidsGameSvg(g.id, a, null), 'no ctx');
    const plays = [
      [shot({ totalYds: 9, ballSpeed: 6 }), kid()],
      [shot({ totalYds: 180, ballSpeed: 120, hla: 1 }), adult()],
      [shot({ totalYds: 11, ballSpeed: 7, hla: -6 }), kid()],
      [shot({ totalYds: 190, ballSpeed: 125, hla: 6 }), adult()],
    ];
    for (let i = 0; i < 10; i += 1) plays.push([shot({ totalYds: 9 + i, ballSpeed: 6, hla: i % 3 }), kid()]);
    plays.forEach(([s, p], i) => {
      const out = KZ.applyKidsShotToGame(a, g.id, { ...s, ts: `t${i}` }, p, { players });
      // spoken headline: no yards/mph, no digit-unit combos
      assert.ok(!/\d\s*(yds?|yards?|mph)\b|\b(yds?|yards?|mph)\b/i.test(out.headline), `${g.id}: headline "${out.headline}"`);
      check(KZ.renderKidsGameSvg(g.id, a, a.lastShot, { player: p, players, score: null, playerStats: null }), `shot ${i}`);
    });
  }
});

test('fireworks render: FUSE READY from ctx.players before the first shot', () => {
  const a = KZ.createKidsArcadeState();
  const withTeam = KZ.renderKidsGameSvg('fireworks', a, null, { player: kid(), players: [kid(), adult()], score: null, playerStats: null });
  assert.ok(withTeam.includes('FUSE READY'));
  const kidsOnly = KZ.renderKidsGameSvg('fireworks', a, null, { player: kid(), players: [kid(), kid({ id: 'k2' })], score: null, playerStats: null });
  assert.ok(!kidsOnly.includes('FUSE'));
  assert.ok(!KZ.renderKidsGameSvg('fireworks', a, null).includes('FUSE'), 'no ctx falls back to fwTeamOk');
});

test('kids state: adultUpId is kept only for a grown-up in the list', () => {
  const base = ks.defaultKidsState();
  assert.equal(base.adultUpId, null);
  assert.equal(ks.sanitizeKidsState({ adultUpId: 'a1' }, base).adultUpId, 'a1');
  assert.equal(ks.sanitizeKidsState({ adultUpId: 'k1' }, base).adultUpId, null);
  assert.equal(ks.sanitizeKidsState({ adultUpId: 'zzz' }, base).adultUpId, null);
  assert.equal(ks.sanitizeKidsState({ adultUpId: 5 }, base).adultUpId, null);
  const up = ks.sanitizeKidsState({ adultUpId: 'a1' }, base);
  assert.equal(ks.sanitizeKidsState({ activeTurnIdx: 0 }, up).adultUpId, 'a1', 'unrelated patch keeps it');
  assert.equal(ks.sanitizeKidsState({ adultUpId: null }, up).adultUpId, null);
  // removing the grown-up (or turning them into a kid) drops the selection
  assert.equal(ks.sanitizeKidsState({ kids: [{ id: 'k1', name: 'A', kind: 'kid', age: 4 }] }, up).adultUpId, null);
  // legacy file without the field loads
  const legacy = { ...base }; delete legacy.adultUpId;
  assert.equal(ks.sanitizeKidsState({}, legacy).adultUpId, null);
});

test('badges/playerBests: kids removed and replaced never evict the current kid (cap 12)', () => {
  let st = ks.sanitizeKidsState({ kids: [kid({ id: 'k1' })] });
  for (let i = 2; i <= 20; i += 1) {
    const id = `k${i}`;
    st = ks.sanitizeKidsState({
      kids: [kid({ id })],
      badges: { ...st.badges, [id]: { aim: i } },
      playerBests: { ...st.playerBests, [id]: i },
    }, st);
    assert.ok(Object.keys(st.badges).length <= 12);
    assert.ok(Object.keys(st.playerBests).length <= 12);
    assert.equal(st.badges[id].aim, i, 'current kid badges kept');
    assert.equal(st.playerBests[id], i, 'current kid best kept');
  }
  // current kids survive even when they are the oldest entries
  const old = { k1: { aim: 1 } };
  for (let i = 0; i < 14; i += 1) old[`gone${i}`] = { aim: 1 };
  const out = ks.sanitizeBadges(old, ['k1']);
  assert.equal(Object.keys(out).length, 12);
  assert.ok(out.k1);
});
