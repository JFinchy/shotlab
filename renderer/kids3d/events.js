/**
 * Kids Zone 3D: turns the (pure) game state into what the 3D layer draws: display state, one event per
 * shot, the big on-screen word and a visual ball-flight plan. No DOM, no Three.js, no rules of its own:
 * scoring and game state come from renderer/kids.js and renderer/kidsGames/*.
 */
(function (root) {
  'use strict';

  const num = (v, fb) => (v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v)) ? Number(v) : fb);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  /** Copy of the drawable state of one game. `playerId` picks the per-player markers. */
  function displayState(gameId, arcade, playerId) {
    const a = arcade || {};
    switch (gameId) {
      case 'rocket':
        return {
          heightPct: num(a.rocketLastPct, 16),
          launches: num(a.rocketLaunches, 0),
          bestPct: num(a.rocketBestPct && a.rocketBestPct[playerId], null),
        };
      case 'trex':
        return { hp: clamp(num(a.trexHp, 6), 0, 6), max: num(a.trexMaxHp, 6) };
      case 'monster':
        return { snacks: clamp(num(a.monsterSnacks, 0), 0, num(a.monsterGoal, 6)), goal: num(a.monsterGoal, 6) };
      case 'bowling': {
        const key = a.bowlLane === 'adult' ? 'adult' : 'kid';
        const lane = a.bowl && a.bowl[key];
        const pins = lane && Array.isArray(lane.pins) && lane.pins.length === 10 ? lane.pins.slice() : Array(10).fill(true);
        // A finished frame is racked again on the next roll, so show fresh pins for it.
        return { lane: key, pins, done: Boolean(lane && lane.done) };
      }
      case 'fireworks':
        return { count: num(a.fwCount, 0), fuseLit: Boolean(a.fwFuseLit) };
      default:
        return {};
    }
  }

  /** Bowling state for a given player's lane (the lane shown before they roll). */
  function bowlingLaneState(arcade, kind) {
    return displayState('bowling', { ...(arcade || {}), bowlLane: kind === 'adult' ? 'adult' : 'kid' });
  }

  /**
   * How to draw the ball's flight, exaggerated by personal scaling so a small hit is as exciting as a
   * big one. power 0.35..1 (speed/trail), loft 0..1, lateral -1..1 (right positive), rolling boolean.
   */
  function flightPlan(shot, score) {
    const s = shot || {};
    const effort = clamp(num(score && score.effort, 0.6), 0, 1.5);
    const apex = Math.max(0, num(s.apexFt, 5));
    const carry = Math.max(0, num(s.carryYds, 0));
    const rolling = s.source !== 'manual' && (Boolean(s.isRoller) || carry < 1.5 || apex < 1.5);
    return {
      power: Math.round((0.35 + 0.65 * (effort / 1.5)) * 1000) / 1000,
      loft: rolling ? 0 : Math.round(clamp(0.25 + apex / 40, 0.25, 1) * 1000) / 1000,
      lateral: Math.round(clamp(num(s.hla, 0) / 15, -1, 1) * 1000) / 1000,
      rolling,
      tier: (score && score.tier) || 'nice',
    };
  }

  /**
   * Ball position at t (0..1) between two points ({x,y,z}). Rolling balls hop in ever smaller bounces;
   * flying balls follow an arc. `bend` is the sideways bulge from the start direction.
   */
  function flightPoint(plan, from, to, t, out = {}) {
    const u = clamp(t, 0, 1);
    const bend = plan.lateral * 3.5 * Math.sin(Math.PI * u);
    out.x = from.x + (to.x - from.x) * u + bend;
    out.z = from.z + (to.z - from.z) * u;
    if (plan.rolling) {
      // Drop from the deck to the turf, then skip along it.
      const floor = 0.45;
      const drop = 0.34;
      if (u < drop) {
        const d = u / drop;
        out.y = from.y + (floor - from.y) * d * d + Math.sin(Math.PI * d) * 2.6;
      } else {
        const r = (u - drop) / (1 - drop);
        const hop = Math.abs(Math.sin(r * Math.PI * 4)) * 1.8 * (1 - r) ** 1.5;
        out.y = floor + hop + Math.max(0, to.y - floor) * r ** 3;
      }
    } else {
      out.y = from.y + (to.y - from.y) * u + Math.sin(Math.PI * u) * (2.5 + plan.loft * 5);
    }
    return out;
  }

  /** Seconds the ball takes to arrive: quick enough that the big moment lands well within 3 s. */
  function flightSeconds(plan) {
    return Math.round((plan.rolling ? 1.45 - plan.power * 0.3 : 1.35 - plan.power * 0.25) * 100) / 100;
  }

  /**
   * One event per shot. `before` is displayState() taken before the shot was applied; `arcade` is the
   * state after; `outcome` is what applyKidsShotToGame returned.
   */
  function describeShot({ gameId, before, arcade, outcome, shot, player }) {
    const score = (outcome && outcome.score) || { stars: 1, effort: 0.6, tier: 'nice' };
    const p = player || {};
    const after = displayState(gameId, arcade, p.id);
    const ev = {
      gameId,
      playerId: p.id || 'team',
      playerName: p.name || 'Team',
      kind: p.kind === 'adult' ? 'adult' : 'kid',
      tier: score.tier,
      effort: score.effort,
      stars: num(outcome && outcome.starsEarned, score.stars),
      trophy: Boolean(outcome && outcome.trophyWon),
      headline: (outcome && outcome.headline) || '',
      flight: flightPlan(shot, score),
      before: before || after,
      after,
    };
    if (gameId === 'rocket') {
      ev.moon = ev.trophy;
    } else if (gameId === 'trex') {
      // A finished fight starts again at full hearts before this hit lands.
      const hpBefore = ev.before.hp > 0 ? ev.before.hp : after.max;
      ev.hpBefore = hpBefore;
      ev.hpAfter = after.hp;
      ev.defeated = after.hp === 0;
    } else if (gameId === 'monster') {
      const start = ev.before.snacks >= after.goal ? 0 : ev.before.snacks;
      ev.snacksBefore = start;
      ev.snacksAfter = after.snacks;
      ev.full = after.snacks >= after.goal;
    } else if (gameId === 'bowling') {
      const lane = (arcade && arcade.bowl && arcade.bowl[after.lane]) || {};
      const last = lane.last || { knocked: [], dir: 0, label: '', gutter: false };
      const pinsBefore = Array(10).fill(false);
      after.pins.forEach((up, i) => { pinsBefore[i] = up; });
      last.knocked.forEach((i) => { pinsBefore[i] = true; });
      const hla = num(shot && shot.hla, 0);
      const eff = after.lane === 'kid' ? clamp(hla * 0.5, -10, 10) : hla;
      ev.lane = after.lane;
      ev.pinsBefore = pinsBefore;
      ev.knocked = last.knocked.slice();
      ev.dir = last.dir;
      ev.label = last.label;
      ev.gutter = Boolean(last.gutter);
      // Where the ball crosses the pin line, in pin-spacing units (0 = head pin).
      ev.lineX = ev.gutter ? Math.sign(eff || 1) * 3 : clamp(eff * (after.lane === 'kid' ? 0.3 : 0.18), -1.6, 1.6);
    } else if (gameId === 'fireworks') {
      const sky = (arcade && Array.isArray(arcade.fwSky) && arcade.fwSky) || [];
      const b = sky[sky.length - 1] || { color: 'gold', size: 1, finale: 0, mega: false, seed: 1 };
      ev.burst = { color: b.color, size: b.size, finale: b.finale, seed: b.seed };
      ev.mega = Boolean(b.mega);
      ev.litFuse = Boolean(b.adult && after.fuseLit);
    }
    ev.word = wordFor(ev);
    return ev;
  }

  /** The big word on screen: 4 words or fewer, no numbers, no yardage. */
  function wordFor(ev) {
    switch (ev.gameId) {
      case 'rocket':
        if (ev.moon) return 'To the moon!';
        return ev.tier === 'mega' ? 'Super blast!' : 'Blast off!';
      case 'trex':
        if (ev.defeated) return 'You did it!';
        return ev.tier === 'nice' ? 'Bonk!' : 'Double bonk!';
      case 'monster':
        if (ev.full) return 'BURP! All full!';
        return ev.tier === 'nice' ? 'Yum!' : 'Yummy yum!';
      case 'bowling':
        if (ev.label === 'Gutter') return 'Try again!';
        if (ev.label) return `${ev.label}!`;
        return ev.tier === 'nice' ? 'Crash!' : 'Big crash!';
      case 'fireworks':
        if (ev.mega) return 'MEGA SHOW!';
        if (ev.litFuse) return 'Fuse is lit!';
        return ev.tier === 'mega' ? 'Grand finale!' : 'Boom!';
      default:
        return 'Great hit!';
    }
  }

  const api = { displayState, bowlingLaneState, describeShot, wordFor, flightPlan, flightPoint, flightSeconds };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ShotLabKids3DEvents = api;
})(typeof window !== 'undefined' ? window : globalThis);
