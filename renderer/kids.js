/**
 * ShotLab — Kids Zone (Ages 3–6) Cooperative Arcade core: game registry, scoring, swinger detection.
 * Exposes `window.ShotLabKids` in Electron renderer and `module.exports` in Node.js.
 *
 * Each game lives in its own file under `renderer/kidsGames/<id>.js` and registers itself with
 * `ShotLabKids.registerGame(def)`. In Node, `renderer/kidsGames/index.js` lists the game files.
 */
(function (root) {
  'use strict';

  // Live, ordered list of registered game defs (mutated in place by registerGame so the exported
  // reference stays valid). Registration order = tab order.
  const KIDS_GAMES = [];

  const GAME_ID_RE = /^[a-z0-9-]{1,24}$/;
  const ADULT_SPEED_MPH = 45;

  const KIDS_ROUTINE_STEPS = [
    { id: 'warmup', mins: '2–3m', title: 'Animal Escape Warmup', hint: 'Bear Crawl · Frog Jump · Crab Walk · Frozen Flamingo' },
    { id: 'gameA', mins: '4m', title: 'Team Game 1 (Kid Choice)', hint: 'Choked-down Rocket Tape putter or Hungry Monster / Bowling' },
    { id: 'gameB', mins: '4m', title: 'Team Game 2 (Air or Speed)', hint: 'Tall 2" Tee Volcano Rocket or Pool Noodle WHOOSH!' },
    { id: 'boss', mins: '2–3m', title: 'Boss Finale: Giant T-Rex + Stop High!', hint: 'Beat the T-Rex together & STOP while shouting "ONE MORE!"' },
  ];

  // Derived from the skill ladder (renderer/kidsSkills.js): [{ say, dont }].
  const SKILLS_MOD = (typeof module !== 'undefined' && module.exports)
    ? require('./kidsSkills')
    : root.ShotLabKidsSkills;
  const PARENT_CUES = SKILLS_MOD ? SKILLS_MOD.deriveParentCues() : [];

  const HEAVY_CLUB_TIPS = [
    { icon: '🩹', title: 'NEVER Cut/Saw 5–8yo Shafts', body: 'Sawing shafts turns them into stiff rebar and ruins balance. Wrap bright Rocket Tape 3–5" down the grip instead—the butt end above their hands acts as an easy counterbalance!' },
    { icon: '⛳', title: 'Two-Club Limit (Ages 4–5)', body: 'Keep ONLY the putter and shortest high-lofted wedge/iron out. Hide driver and woods until they swing smoothly without dipping.' },
    { icon: '🟣', title: '2" Tall Rubber Tee + Almost/Foam', body: 'Always tee up full swings high to stop fat-mat jar on little wrists. AlmostGolf balls bounce safely and trigger Launch Pro far better than squishy foam.' },
    { icon: '🌀', title: 'Pool Noodle Speed Stick', body: 'Cut a ~30" foam pool noodle for maximum-effort WHOOSH swings—builds athletic rotational speed with zero joint or growth-plate stress.' },
  ];

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function finiteOr(v, fallback) {
    if (v === null || v === undefined || v === '' || typeof v === 'boolean') return fallback;
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }

  // ---------------------------------------------------------------- registry

  /**
   * Register (or replace, by id) a game definition:
   * { id, icon, name, short, clubTip, desc, goalLabel, skillId,
   *   init?(arcade), reset(arcade), apply(arcade, shot, ctx), render(arcade, lastShot, ctx) }
   * `apply` returns { starsEarned, trophyWon, headline, subline }; `ctx` = { player, score, playerStats }.
   */
  function registerGame(def) {
    if (!def || typeof def !== 'object' || !GAME_ID_RE.test(String(def.id || ''))) {
      throw new Error('registerGame: def.id must match /^[a-z0-9-]{1,24}$/');
    }
    ['reset', 'apply', 'render'].forEach((fn) => {
      if (typeof def[fn] !== 'function') throw new Error(`registerGame(${def.id}): missing ${fn}()`);
    });
    const idx = KIDS_GAMES.findIndex((g) => g.id === def.id);
    if (idx >= 0) KIDS_GAMES[idx] = def;
    else KIDS_GAMES.push(def);
    return def;
  }

  function hasGame(id) {
    return KIDS_GAMES.some((g) => g.id === id);
  }

  /** Game def for an id; unknown ids fall back to the first registered game (or null if none). */
  function getGame(id) {
    return KIDS_GAMES.find((g) => g.id === id) || KIDS_GAMES[0] || null;
  }

  function ensureGameInit(arcade, def) {
    if (!def || typeof def.init !== 'function') return;
    if (!arcade._inited) arcade._inited = {};
    if (arcade._inited[def.id]) return;
    arcade._inited[def.id] = true;
    def.init(arcade);
  }

  function createKidsArcadeState() {
    const arcade = {
      players: {},
      lastBanner: 'Ready on Mission Control! Check safety boxes & blast off!',
      lastSubBanner: 'Tap +1 Star Hit anytime if a gentle swing misses Launch Pro.',
      lastShot: null,
      _inited: {},
    };
    KIDS_GAMES.forEach((g) => ensureGameInit(arcade, g));
    return arcade;
  }

  function resetKidsGame(arcade, gameId) {
    if (!arcade || typeof arcade !== 'object') return arcade;
    const def = getGame(gameId);
    if (!def) return arcade;
    ensureGameInit(arcade, def);
    def.reset(arcade);
    return arcade;
  }

  // ---------------------------------------------------------------- swinger detection

  function shotSpeed(kidShot) {
    return finiteOr(kidShot && kidShot.ballSpeed, 0);
  }

  const isAdultP = (p) => Boolean(p && p.kind === 'adult');

  /**
   * Turn model. Turn order rotates among KID players only; grown-ups are credited by detection:
   *  - a >= 45 mph shot credits a grown-up (the selected `adultUpId` if valid, else the first one);
   *  - a slower shot credits the kid whose turn it is (so a young kid swinging out of turn is
   *    still credited to a kid);
   *  - if `adultUpId` is set (parent tapped a grown-up card) the NEXT shot, any speed, is credited
   *    to that grown-up, then `clearAdultUp` tells the caller to reset it so the kid is up again.
   * Manual hits credit the current up player (grown-up if `adultUpId` is set, else the current kid).
   * Teams with no grown-up rotate among kids; teams with no kid rotate among grown-ups (no detection).
   * @returns {{ index: number, turnIdx: number, player: object|null, adultHit: boolean, clearAdultUp: boolean }}
   */
  function resolveSwinger(players, turnIdx, kidShot, adultUpId) {
    const list = Array.isArray(players) ? players : [];
    if (!list.length) return { index: 0, turnIdx: 0, player: null, adultHit: false, clearAdultUp: false };
    const kidIdxs = [];
    const adultIdxs = [];
    list.forEach((p, i) => { (isAdultP(p) ? adultIdxs : kidIdxs).push(i); });
    let cur = ((Math.round(finiteOr(turnIdx, 0)) % list.length) + list.length) % list.length;
    // The turn pointer lives on a kid whenever one exists (legacy state may point at a grown-up).
    if (kidIdxs.length && isAdultP(list[cur])) {
      cur = kidIdxs.find((i) => i > cur) ?? kidIdxs[0];
    }
    const result = (index, adultHit, clearAdultUp) => ({ index, turnIdx: cur, player: list[index], adultHit, clearAdultUp });
    if (!kidIdxs.length || !adultIdxs.length) return result(cur, isAdultP(list[cur]), false);
    const upIdx = adultUpId ? list.findIndex((p) => p && p.id === adultUpId && isAdultP(p)) : -1;
    const manual = Boolean(kidShot && kidShot.source === 'manual');
    if (upIdx >= 0) return result(upIdx, true, true);
    if (!manual && shotSpeed(kidShot) >= ADULT_SPEED_MPH) return result(adultIdxs[0], true, false);
    return result(cur, false, false);
  }

  /**
   * Kid-turn pointer after a credited shot (`who` from resolveSwinger). Kid shots advance to the next
   * kid when auto-rotate is on; grown-up shots never advance the kid turn (unless there are no kids,
   * then they rotate among grown-ups).
   */
  function nextTurnIdx(players, who, autoRotate) {
    const list = Array.isArray(players) ? players : [];
    if (!list.length) return 0;
    const w = who && typeof who === 'object' ? who : { index: finiteOr(who, 0), turnIdx: finiteOr(who, 0), adultHit: false };
    const turn = clamp(Math.round(finiteOr(w.turnIdx, w.index)), 0, list.length - 1);
    if (!autoRotate) return turn;
    const hasKid = list.some((p) => !isAdultP(p));
    if (w.adultHit && hasKid) return turn;
    const group = list.map((p, i) => (isAdultP(p) === isAdultP(list[w.index]) ? i : -1)).filter((i) => i >= 0);
    const pos = group.indexOf(clamp(Math.round(finiteOr(w.index, 0)), 0, list.length - 1));
    return group[(pos + 1) % group.length];
  }

  // ---------------------------------------------------------------- personal scaling

  function kidAgeFloorYds(age) {
    const a = finiteOr(age, 4);
    if (a <= 4) return 6;
    if (a <= 6) return 12;
    return 20;
  }

  function median(values) {
    const v = values.filter((x) => Number.isFinite(x)).slice().sort((a, b) => a - b);
    if (!v.length) return 0;
    const mid = Math.floor(v.length / 2);
    return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
  }

  /** Personal median distance, falling back to the age floor until 3 hits exist. */
  function personalMedian(playerStats, player) {
    const recent = playerStats && Array.isArray(playerStats.recent) ? playerStats.recent : [];
    if (recent.length >= 3) return Math.max(1, median(recent));
    return kidAgeFloorYds(player && player.age);
  }

  /**
   * Score one shot relative to the player's own recent hits.
   * @returns {{ stars: 1|2|3, effort: number, isPersonalBest: boolean, tier: 'nice'|'great'|'mega' }}
   */
  function scoreHit(playerStats, shot, player) {
    const s = shot || {};
    const isAdult = Boolean(player && player.kind === 'adult');

    if (s.source === 'manual') {
      // Parent tap: a fixed friendly reward, never judged against distance.
      const sup = s.tier === 'super' || finiteOr(s.starsEarned, 1) >= 2;
      return sup
        ? { stars: 2, effort: 1.0, isPersonalBest: false, tier: 'great' }
        : { stars: 1, effort: 0.6, isPersonalBest: false, tier: 'nice' };
    }

    if (isAdult) {
      const hla = Math.abs(finiteOr(s.hla, 0));
      const stars = hla <= 2 ? 3 : hla <= 5 ? 2 : 1;
      return {
        stars,
        effort: stars === 3 ? 1.1 : stars === 2 ? 0.8 : 0.5,
        isPersonalBest: false,
        tier: stars >= 2 ? 'great' : 'nice',
      };
    }

    const yds = Math.max(0, finiteOr(s.totalYds, 0));
    const recent = playerStats && Array.isArray(playerStats.recent) ? playerStats.recent : [];
    const best = finiteOr(playerStats && playerStats.best, 0);
    const med = personalMedian(playerStats, player);
    const effort = clamp(yds / med, 0, 1.5);
    const isPersonalBest = recent.length >= 3 && yds > best;
    let stars = 1;
    let tier = 'nice';
    // No "mega" until a player has >= 3 recorded hits (personal scale isn't known yet).
    const seasoned = recent.length >= 3;
    if (seasoned && (isPersonalBest || yds >= med * 1.25)) {
      stars = 3;
      tier = 'mega';
    } else if (yds >= med) {
      stars = 2;
      tier = 'great';
    }
    return { stars, effort: Math.round(effort * 1000) / 1000, isPersonalBest, tier };
  }

  function getPlayerStats(arcade, playerId) {
    if (!arcade.players || typeof arcade.players !== 'object') arcade.players = {};
    const id = String(playerId || 'team');
    if (!arcade.players[id]) arcade.players[id] = { recent: [], best: 0 };
    return arcade.players[id];
  }

  function recordHit(stats, shot, bestSeed) {
    if (Number.isFinite(bestSeed) && bestSeed > stats.best) stats.best = bestSeed;
    if (!shot || shot.source === 'manual') return;
    const yds = Math.max(0, finiteOr(shot.totalYds, 0));
    stats.recent.push(yds);
    if (stats.recent.length > 10) stats.recent.splice(0, stats.recent.length - 10);
    if (yds > stats.best) stats.best = Math.round(yds * 10) / 10;
  }

  // ---------------------------------------------------------------- shot application

  const DEFAULT_SHOT = { ballSpeed: 18, carryYds: 10, totalYds: 15, apexFt: 4, hla: 0, starsEarned: 1, powerPct: 45, cheerLabel: 'NICE HIT!' };

  /** NaN-free numeric view of a shot for game files. */
  function normalizeShot(kidShot) {
    const s = kidShot || DEFAULT_SHOT;
    return {
      shot: s,
      speed: finiteOr(s.ballSpeed, 15),
      totalYds: finiteOr(s.totalYds, 12),
      hla: finiteOr(s.hla, 0),
      offlineYds: finiteOr(s.offlineYds, 0),
    };
  }

  /**
   * Apply one shot to the active game. `player` is a player record `{id,name,age,kind}` or just a name
   * string (legacy). `opts.playerBest` seeds the persisted personal best. Scores the hit against the
   * player's own recent hits, records it, then dispatches to the game's apply().
   * @returns {{ starsEarned, trophyWon, headline, subline, score, ctx, playerStats }}
   */
  function applyKidsShotToGame(arcade, gameId, kidShot, player = 'Team', opts = {}) {
    const a = arcade || createKidsArcadeState();
    if (!a.players) a.players = {};
    const def = getGame(gameId);
    const s = kidShot || DEFAULT_SHOT;
    const p = player && typeof player === 'object'
      ? player
      : { id: 'team', name: String(player || 'Team'), age: 4, kind: 'kid' };
    const playerName = p.name || 'Team';
    const stats = getPlayerStats(a, p.id);
    const bestSeed = finiteOr(opts && opts.playerBest, 0);
    if (bestSeed > stats.best) stats.best = bestSeed;
    const score = scoreHit(stats, s, p);
    const ctx = { player: { ...p, name: playerName }, score, playerStats: stats, players: Array.isArray(opts && opts.players) ? opts.players : null };

    let result = { starsEarned: score.stars, trophyWon: false, headline: `${playerName}: ${s.cheerLabel || 'NICE HIT!'}`, subline: '' };
    if (def) {
      ensureGameInit(a, def);
      const out = def.apply(a, s, ctx);
      if (out && typeof out === 'object') result = { ...result, ...out };
    }
    recordHit(stats, s, 0);

    a.lastShot = s;
    a.lastPlayerId = p.id || 'team';
    a.lastBanner = result.headline;
    a.lastSubBanner = result.subline;
    return { ...result, score, ctx, playerStats: stats };
  }

  function renderKidsGameSvg(gameId, arcade = createKidsArcadeState(), lastShot = null, ctx = null) {
    const a = arcade || createKidsArcadeState();
    const def = getGame(gameId);
    if (!def) return '';
    ensureGameInit(a, def);
    return def.render(a, lastShot, ctx || { player: null, score: null, playerStats: null });
  }

  const api = {
    KIDS_GAMES,
    KIDS_ROUTINE_STEPS,
    PARENT_CUES,
    HEAVY_CLUB_TIPS,
    ADULT_SPEED_MPH,
    registerGame,
    hasGame,
    getGame,
    createKidsArcadeState,
    resetKidsGame,
    applyKidsShotToGame,
    renderKidsGameSvg,
    resolveSwinger,
    nextTurnIdx,
    scoreHit,
    personalMedian,
    kidAgeFloorYds,
    getPlayerStats,
    normalizeShot,
    esc,
    clamp,
    finiteOr,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
    // Node only: load the game files (browsers use one <script> tag per game in index.html).
    require('./kidsGames');
  }
  if (typeof root !== 'undefined' && root) {
    root.ShotLabKids = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
