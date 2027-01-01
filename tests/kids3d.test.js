'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const KZ = require('../renderer/kids');
const TL = require('../renderer/kids3d/timeline');
const EV = require('../renderer/kids3d/events');
const SC = require('../renderer/kids3d/sculpt');
const CAM = require('../renderer/kids3d/camera');

const GAMES = ['rocket', 'trex', 'monster', 'bowling', 'fireworks'];
const kid = { id: 'k1', name: 'Player', age: 4, kind: 'kid' };
const adult = { id: 'a1', name: 'Grown-up', kind: 'adult' };
const roller = { ballSpeed: 9, totalYds: 7, carryYds: 0.6, apexFt: 0, hla: -2, source: 'launch_monitor' };
const big = { ballSpeed: 62, totalYds: 52, carryYds: 44, apexFt: 40, hla: 1, source: 'launch_monitor' };

function play(arcade, gameId, shot, player) {
  const before = EV.displayState(gameId, arcade, player.id);
  const outcome = KZ.applyKidsShotToGame(arcade, gameId, shot, player, { playerBest: 0, players: [kid, adult] });
  return EV.describeShot({ gameId, before, arcade, outcome, shot, player });
}

test('timeline: events fire once and in order; flush finishes everything', () => {
  const t = new TL.Timeline();
  const seen = [];
  t.at(1, ({ flushing }) => seen.push(['b', flushing]));
  t.at(0, () => seen.push(['a']));
  let last = 0;
  t.tween(0.5, 1, (u) => { last = u; });
  t.update(0.2);
  assert.deepEqual(seen, [['a']]);
  t.flush();
  assert.deepEqual(seen, [['a'], ['b', true]]);
  assert.equal(last, 1);
  t.update(5);
  assert.equal(seen.length, 2);
  assert.equal(t.done, true);
});

test('acts: a new shot during an animation never loses the one in progress', () => {
  const acts = new TL.Acts();
  const rewards = [];
  acts.start().at(2, () => rewards.push('first'));
  acts.update(0.3);
  acts.start().at(2, () => rewards.push('second'));
  assert.deepEqual(rewards, ['first'], 'the interrupted act pays out at once');
  acts.update(3);
  assert.deepEqual(rewards, ['first', 'second']);
  assert.equal(acts.busy, false);

  // Independent shows (fireworks) run side by side.
  acts.start({ concurrent: true }).at(1, () => rewards.push('x'));
  acts.start({ concurrent: true }).at(1, () => rewards.push('y'));
  assert.equal(rewards.length, 2);
  acts.update(1.1);
  assert.deepEqual(rewards.slice(2), ['x', 'y']);
});

test('events: every game gives every contact a payoff, with a short word and no numbers', () => {
  for (const gameId of GAMES) {
    for (const [shot, player] of [[roller, kid], [big, adult]]) {
      const ev = play(KZ.createKidsArcadeState(), gameId, shot, player);
      assert.equal(ev.gameId, gameId);
      assert.ok(ev.stars >= 1, `${gameId} stars`);
      assert.ok(ev.word.split(/\s+/).length <= 4, `${gameId}: "${ev.word}"`);
      assert.doesNotMatch(ev.word, /\d|yard|yd/i);
      assert.ok(ev.flight.power >= 0.35 && ev.flight.power <= 1);
    }
  }
});

test('events: a long run of shots stays consistent with the game rules', () => {
  const arcade = KZ.createKidsArcadeState();
  for (let i = 0; i < 40; i += 1) {
    const [shot, player] = i % 3 === 0 ? [big, adult] : [roller, kid];
    for (const gameId of GAMES) {
      const ev = play(arcade, gameId, shot, player);
      assert.ok(ev.word.split(/\s+/).length <= 4);
      if (gameId === 'trex') assert.ok(ev.hpBefore > ev.hpAfter && ev.hpAfter >= 0, `hp ${ev.hpBefore}->${ev.hpAfter}`);
      if (gameId === 'monster') assert.ok(ev.snacksAfter > ev.snacksBefore && ev.snacksAfter <= ev.after.goal);
      if (gameId === 'bowling') {
        assert.equal(ev.pinsBefore.length, 10);
        for (const pin of ev.knocked) {
          assert.equal(ev.pinsBefore[pin], true, 'a falling pin was standing');
          assert.equal(ev.after.pins[pin], false, 'and is down afterwards');
        }
      }
      if (gameId === 'fireworks') assert.ok(['blue', 'gold', 'pink'].includes(ev.burst.color));
    }
  }
});

test('flight: a very short roller is shown as a real flight that lands within 1.5 s', () => {
  const ev = play(KZ.createKidsArcadeState(), 'monster', roller, kid);
  assert.equal(ev.flight.rolling, true);
  const from = { x: 0, y: 6.7, z: -0.6 };
  const to = { x: 1, y: 3, z: -20 };
  const end = EV.flightPoint(ev.flight, from, to, 1);
  assert.ok(Math.abs(end.x - to.x) < 1e-6 && Math.abs(end.z - to.z) < 1e-6 && Math.abs(end.y - to.y) < 1e-6);
  for (let t = 0; t <= 1; t += 0.02) assert.ok(EV.flightPoint(ev.flight, from, to, t).y > 0, 'never under the turf');
  assert.ok(EV.flightSeconds(ev.flight) <= 1.5);
  assert.equal(EV.flightPlan(big, { effort: 1, tier: 'great' }).rolling, false);
});

test('camera: returns to the bay after the hero shot; reduced motion never follows the ball', () => {
  const d = CAM.createDirector();
  d.hero({ pos: [0, 5, 0], look: [0, 0, -10], fov: 40 }, 1);
  assert.equal(d.mode, 'hero');
  for (let i = 0; i < 90; i += 1) d.update(1 / 60);
  assert.equal(d.mode, 'bay');
  const calm = CAM.createDirector({ reducedMotion: true });
  calm.follow(() => ({ x: 0, y: 0, z: 0 }));
  assert.equal(calm.mode, 'bay');
});

test('sculpt: builds a closed, finite mesh with valid indices', () => {
  const m = SC.mesh([
    { s: 'sphere', c: [0, 0, 0], r: 1, color: 0xff0000 },
    { s: 'sphere', c: [0.8, 0.3, 0], r: 0.6, color: 0x00ff00, k: 0.3 },
  ], 24);
  const verts = m.positions.length / 3;
  assert.ok(verts > 200);
  assert.ok(m.positions.every(Number.isFinite) && m.normals.every(Number.isFinite));
  assert.equal(m.colors.length, m.positions.length);
  assert.ok(m.indices.length % 3 === 0 && m.indices.every((i) => i >= 0 && i < verts));
});

test('3D layer: loaded in order, and it cannot reach the app or the network', () => {
  const root = path.join(__dirname, '..', 'renderer');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const order = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
  const mine = order.filter((s) => s.startsWith('kids3d/'));
  assert.ok(mine.length >= 15);
  for (const s of mine) {
    assert.ok(order.indexOf(s) > order.indexOf('vendor/three.bundle.min.js') && order.indexOf(s) < order.indexOf('app.js'), s);
    const src = fs.readFileSync(path.join(root, s), 'utf8');
    // A view only: no IPC, storage or network, so a Kids Zone shot cannot leave the Kids Zone from here.
    assert.doesNotMatch(src, /window\.shotlab|ipcRenderer|require\(['"]electron|localStorage|indexedDB|fetch\(|XMLHttpRequest|WebSocket|https?:\/\//, s);
    assert.doesNotMatch(src, /innerHTML|\beval\(|new Function/, s);
  }
});
