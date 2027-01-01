'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const KZ = require('../renderer/kids');

const FW = KZ.getGame('fireworks');
const kid = (over = {}) => ({ id: 'k1', name: 'Player', age: 4, kind: 'kid', ...over });
const adult = (over = {}) => ({ id: 'a1', name: 'Grown-up', kind: 'adult', ...over });
const team = [kid(), adult()];
const shot = (over = {}) => ({ ballSpeed: 15, totalYds: 6, hla: 0, source: 'launch_monitor', ts: '2026-01-01T00:00:00Z', ...over });
const hit = (a, s, p, players = team) => KZ.applyKidsShotToGame(a, 'fireworks', s, p, { players });

test('fireworks: registered, skill finish, listed in index.js and index.html', () => {
  assert.equal(FW.id, 'fireworks');
  assert.equal(FW.skillId, 'finish');
  assert.ok(KZ.KIDS_GAMES.some((g) => g.id === 'fireworks'));
  const base = path.join(__dirname, '..', 'renderer');
  assert.ok(fs.readFileSync(path.join(base, 'kidsGames', 'index.js'), 'utf8').includes("'./fireworks'"));
  assert.ok(fs.readFileSync(path.join(base, 'index.html'), 'utf8').includes('<script src="kidsGames/fireworks.js"></script>'));
});

test('fireworks: color by hla thresholds', () => {
  assert.equal(FW.colorForHla(-4.1), 'blue');
  assert.equal(FW.colorForHla(-4), 'gold');
  assert.equal(FW.colorForHla(0), 'gold');
  assert.equal(FW.colorForHla(4), 'gold');
  assert.equal(FW.colorForHla(4.1), 'pink');
  const a = KZ.createKidsArcadeState();
  hit(a, shot({ hla: -8 }), kid());
  hit(a, shot({ hla: 9, ts: 'b' }), kid());
  assert.deepEqual(a.fwSky.map((b) => b.color), ['blue', 'pink']);
});

test('fireworks: burst size from effort, finale count 3-5', () => {
  assert.equal(FW.burstSize(0.2), 1);
  assert.equal(FW.burstSize(0.8), 2);
  assert.equal(FW.burstSize(1.4), 3);
  for (const e of [0, 0.5, 1, 1.5, 9]) {
    const c = FW.finaleCount(e);
    assert.ok(c >= 3 && c <= 5, String(c));
  }
  assert.equal(FW.finaleCount(0), 3);
  assert.equal(FW.finaleCount(1.5), 5);
});

test('fireworks: sky keeps the last 8 bursts', () => {
  const a = KZ.createKidsArcadeState();
  for (let i = 0; i < 12; i += 1) hit(a, shot({ ts: `t${i}` }), kid());
  assert.equal(a.fwSky.length, 8);
  assert.equal(a.fwSky[7].n, 12);
  assert.equal(a.fwSky[0].n, 5);
});

test('fireworks: adult hit lights the fuse and never triggers a show', () => {
  const a = KZ.createKidsArcadeState();
  const out = hit(a, shot({ hla: 0 }), adult());
  assert.equal(a.fwFuseLit, true);
  assert.equal(out.trophyWon, false);
  assert.equal(a.fwSky[0].finale, 0);
  assert.equal(a.fwSky[0].mega, false);
  assert.match(out.headline, /Fuse is lit/);
  // another adult hit while lit stays lit, still no show
  hit(a, shot({ ts: 'x2' }), adult());
  assert.equal(a.fwFuseLit, true);
  assert.equal(a.fwSky[1].mega, false);
});

test('fireworks: kid hit with lit fuse = mega show, +2 stars, trophy, fuse out', () => {
  const a = KZ.createKidsArcadeState();
  hit(a, shot(), adult());
  const plain = KZ.scoreHit({ recent: [], best: 0 }, shot(), kid()).stars;
  const out = hit(a, shot({ ts: 'k' }), kid());
  assert.equal(out.trophyWon, true);
  assert.equal(out.starsEarned, plain + 2);
  assert.equal(a.fwFuseLit, false);
  const b = a.fwSky[a.fwSky.length - 1];
  assert.equal(b.mega, true);
  assert.ok(b.finale >= 3 && b.finale <= 5);
  assert.match(out.headline, /MEGA SHOW/);
});

test('fireworks: kid hit with no fuse is a normal firework', () => {
  const a = KZ.createKidsArcadeState();
  const out = hit(a, shot(), kid());
  assert.equal(out.trophyWon, false);
  assert.equal(a.fwSky[0].mega, false);
  assert.equal(a.fwSky[0].finale, 0);
  assert.equal(a.fwFuseLit, false);
});

test('fireworks: trophy every 6 fireworks', () => {
  const a = KZ.createKidsArcadeState();
  const trophies = [];
  for (let i = 1; i <= 12; i += 1) trophies.push(hit(a, shot({ ts: `t${i}` }), kid(), [kid()]).trophyWon);
  assert.deepEqual(trophies.map((t, i) => (t ? i + 1 : 0)).filter(Boolean), [6, 12]);
});

test('fireworks: fuse is on by default only when the team has an adult and a kid', () => {
  const kidsOnly = KZ.createKidsArcadeState();
  hit(kidsOnly, shot(), kid(), [kid(), kid({ id: 'k2' })]);
  assert.equal(kidsOnly.fwTeamOk, false);
  const adultsOnly = KZ.createKidsArcadeState();
  hit(adultsOnly, shot(), adult(), [adult()]);
  assert.equal(adultsOnly.fwFuseLit, false);
  const noPlayers = KZ.createKidsArcadeState();
  KZ.applyKidsShotToGame(noPlayers, 'fireworks', shot(), adult());
  assert.equal(noPlayers.fwFuseLit, false);
  const mixed = KZ.createKidsArcadeState();
  hit(mixed, shot(), adult());
  assert.equal(mixed.fwTeamOk, true);
  assert.equal(mixed.fwFuseLit, true);
  // explicit parent override off
  const off = KZ.createKidsArcadeState();
  off.fwFuseSetting = false;
  hit(off, shot(), adult());
  assert.equal(off.fwFuseLit, false);
});

test('fireworks: apply is deterministic and does not use Math.random', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'kidsGames', 'fireworks.js'), 'utf8');
  assert.equal(src.includes('Math.random'), false);
  const run = () => {
    const a = KZ.createKidsArcadeState();
    const outs = [hit(a, shot({ ts: 'a', hla: -6 }), adult()), hit(a, shot({ ts: 'b', hla: 6 }), kid())];
    return JSON.stringify([outs.map((o) => [o.starsEarned, o.trophyWon, o.headline, o.subline]), a.fwSky]);
  };
  assert.equal(run(), run());
});

test('fireworks: render returns SVG, seeded by ts, escapes names, no NaN', () => {
  const a = KZ.createKidsArcadeState();
  const empty = KZ.renderKidsGameSvg('fireworks', a, null, null);
  assert.ok(empty.includes('<svg'));
  hit(a, shot({ ts: 'seedA' }), adult({ name: '<img onerror=x>' }));
  hit(a, shot({ ts: 'seedA' }), kid({ name: '<b>Z</b>' }));
  const s1 = KZ.renderKidsGameSvg('fireworks', a, a.lastShot, { player: kid(), score: null, playerStats: null });
  const s2 = KZ.renderKidsGameSvg('fireworks', a, a.lastShot, { player: kid(), score: null, playerStats: null });
  assert.equal(s1, s2);
  assert.ok(s1.includes('<svg') && !s1.includes('NaN') && !s1.includes('undefined'));
  assert.equal(s1.includes('<img'), false);
  assert.equal(s1.includes(' style='), false);
  assert.ok(s1.includes('kz-fw-new'));
  // lit fuse shows on the canvas
  const b = KZ.createKidsArcadeState();
  hit(b, shot(), adult());
  assert.ok(KZ.renderKidsGameSvg('fireworks', b, b.lastShot, null).includes('FUSE LIT!'));
});

test('fireworks: audio exposes playKidsFirework', () => {
  const audioSrc = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'audio.js'), 'utf8');
  assert.ok(audioSrc.includes('playKidsFirework'));
  const css = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'kids.css'), 'utf8');
  assert.ok(css.includes('/* Kids Zone v2: fireworks */'));
  assert.ok(/prefers-reduced-motion[^}]*\{[^}]*kz-fw/s.test(css.slice(css.indexOf('Kids Zone v2: fireworks'))));
});
