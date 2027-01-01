/**
 * ShotLab — Kids Zone persisted state: defaults + sanitizers (pure, no Electron).
 * main.js persists the result to data/kids_state.json. The player list lives under `kids`
 * (kept for compatibility with existing persisted files); each record is
 * { id, name, kind: 'kid' | 'adult', age? } (age only for kids).
 */
'use strict';

const KNOWN_SKILL_IDS = ['safety', 'ready', 'grip', 'watch', 'ticktock', 'finish', 'aim'];
const GAME_ID_RE = /^[a-z0-9-]{1,24}$/;
const MAX_PLAYERS = 4;
const MAX_BEST_KEYS = 12;
const MAX_BADGE_IDS = 12;
// Timestamps of Kids Zone shots. Generous: history re-syncs skip by these, so an evicted one would leak.
const MAX_QUARANTINE = 5000;
const MAX_WINDOWS = 400;
const MAX_CSV_PRINTS = 2000;
/** A ball hit just as Kids Zone is closed can arrive a moment later; it is still a kids shot. */
const KIDS_EXIT_GRACE_MS = 4000;

const isPlainObj = (v) => Boolean(v && typeof v === 'object' && !Array.isArray(v));

function toFiniteNumOrNull(v) {
  if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

const DEFAULT_TEAM_NAME = 'Team Moon Dinos';
const OLD_DEFAULT_TEAM_NAME = 'Team Rocket Dinos';

function defaultKidsState() {
  return {
    teamName: DEFAULT_TEAM_NAME,
    kids: [
      { id: 'k1', name: 'Player 1', age: 4, kind: 'kid' },
      { id: 'a1', name: 'Grown-up', kind: 'adult' },
    ],
    activeTurnIdx: 0,
    adultUpId: null, // grown-up chosen to take the NEXT shot (cleared after it); null = kid turn
    autoRotate: true,
    activeGame: 'rocket',
    stars: 0,
    trophies: 0,
    soundOn: true,
    voiceOn: true,
    safety: { safeZone: false, parkClub: false, softBalls: false },
    routineDone: { warmup: false, gameA: false, gameB: false, boss: false },
    playerBests: {},
    badges: {},
    coachSkill: null,
    quarantineIds: [],
    windows: [], // when Kids Zone was on: [{ from, to }] in epoch ms, `to` null while it still is
    csvPrints: [], // Kids Zone rows seen in a watched CSV, which has no timestamps of its own
  };
}

// ---- when Kids Zone was on -------------------------------------------------

function sanitizeWindows(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((w) => isPlainObj(w) && Number.isFinite(w.from) && (w.to === null || (Number.isFinite(w.to) && w.to >= w.from)))
    .map((w) => ({ from: w.from, to: w.to }))
    .slice(-MAX_WINDOWS);
}

/** Kids Zone switched on at `now`. Returns the same list when it was already on. */
function openKidsWindow(windows, now) {
  const list = sanitizeWindows(windows);
  const last = list[list.length - 1];
  if (last && last.to === null) return windows;
  // Back within the grace period: carry on with the same window.
  if (last && now <= last.to) return [...list.slice(0, -1), { from: last.from, to: null }];
  return [...list, { from: now, to: null }].slice(-MAX_WINDOWS);
}

/** Close the open window, if any, at `until`. Returns the same list when none was open. */
function closeKidsWindow(windows, until) {
  const list = sanitizeWindows(windows);
  const last = list[list.length - 1];
  if (!last || last.to !== null) return windows;
  return [...list.slice(0, -1), { from: last.from, to: Math.max(last.from, until) }];
}

/** Was a shot with timestamp `ts` (ISO text or epoch ms; `now` when it has none) hit during Kids Zone? */
function isInKidsWindow(windows, ts, now = Date.now()) {
  if (!Array.isArray(windows) || !windows.length) return false;
  const t = ts === undefined || ts === null || ts === '' ? now : typeof ts === 'number' ? ts : Date.parse(ts);
  if (!Number.isFinite(t)) return false;
  return windows.some((w) => t >= w.from && (w.to === null || t <= w.to));
}

/** What identifies a CSV row: everything but `ts`, which the parser makes up on every read. */
function csvPrint(row) {
  const { ts, ...rest } = isPlainObj(row) ? row : {};
  return JSON.stringify(rest);
}

/** State saved by the first Kids Zone had no grown-ups and no player kinds: add the grown-up. */
function migrateKidsState(saved) {
  // A team still on the old default name takes the new one; a name someone typed stays.
  const raw = isPlainObj(saved) && saved.teamName === OLD_DEFAULT_TEAM_NAME
    ? { ...saved, teamName: DEFAULT_TEAM_NAME }
    : saved;
  if (!isPlainObj(raw) || !Array.isArray(raw.kids) || !raw.kids.length || raw.kids.length >= MAX_PLAYERS) return raw;
  if (raw.kids.some((k) => isPlainObj(k) && k.kind !== undefined)) return raw;
  return { ...raw, kids: [...raw.kids, { id: 'a1', name: 'Grown-up', kind: 'adult' }] };
}

/** Sanitize a player list (1-4). Returns null when the input has no usable players. */
function sanitizeKidsPlayers(list, fallbackList = defaultKidsState().kids) {
  if (!Array.isArray(list) || list.length < 1) return null;
  const used = new Set();
  return list.slice(0, MAX_PLAYERS).map((k, idx) => {
    const rec = isPlainObj(k) ? k : {};
    const kind = rec.kind === 'adult' ? 'adult' : 'kid';
    const fb = fallbackList[idx];
    const fbName = fb && fb.kind === kind ? fb.name : (kind === 'adult' ? 'Grown-up' : `Player ${idx + 1}`);
    let id = String(rec.id || (fb && fb.id) || `${kind === 'adult' ? 'a' : 'k'}${idx + 1}`).slice(0, 16);
    if (used.has(id)) id = `p${idx + 1}x`;
    used.add(id);
    const out = {
      id,
      name: (typeof rec.name === 'string' && rec.name.trim()) ? rec.name.trim().slice(0, 28) : fbName,
      kind,
    };
    if (kind === 'kid') {
      const ageNum = toFiniteNumOrNull(rec.age);
      const fbAge = fb && fb.kind === 'kid' && Number.isFinite(fb.age) ? fb.age : 4;
      out.age = ageNum !== null ? Math.max(2, Math.min(12, Math.round(ageNum))) : fbAge;
    }
    return out;
  });
}

/** playerBests: { [playerId]: yards } with safe ids and 0-400 numbers. */
/** Keep at most `max` keys: evict ids not in `currentIds` first (oldest first), then oldest overall. */
function evictKeys(out, max, currentIds) {
  const keys = Object.keys(out);
  let over = keys.length - max;
  if (over <= 0) return out;
  const cur = new Set(Array.isArray(currentIds) ? currentIds : []);
  for (const k of keys) {
    if (over <= 0) break;
    if (!cur.has(k)) { delete out[k]; over -= 1; }
  }
  return out;
}

function sanitizePlayerBests(obj, prev = {}, currentIds = []) {
  const out = {};
  const merge = (src) => {
    if (!isPlainObj(src)) return;
    for (const key of Object.keys(src)) {
      if (!/^[A-Za-z0-9_-]{1,16}$/.test(key) || key === '__proto__') continue;
      const n = toFiniteNumOrNull(src[key]);
      if (n === null) continue;
      out[key] = Math.round(Math.max(0, Math.min(400, n)) * 10) / 10;
    }
  };
  merge(prev);
  merge(obj);
  return evictKeys(out, MAX_BEST_KEYS, currentIds);
}

/** badges: { [playerId]: { [skillId]: int 0-999 } } - known skills only, max 12 ids (removed players evicted first). */
function sanitizeBadges(obj, currentIds = []) {
  const out = {};
  if (!isPlainObj(obj)) return out;
  for (const pid of Object.keys(obj)) {
    if (!/^[A-Za-z0-9_-]{1,16}$/.test(pid) || pid === '__proto__' || !isPlainObj(obj[pid])) continue;
    const rec = {};
    for (const sid of KNOWN_SKILL_IDS) {
      if (!Object.prototype.hasOwnProperty.call(obj[pid], sid)) continue;
      const n = toFiniteNumOrNull(obj[pid][sid]);
      if (n === null) continue;
      rec[sid] = Math.max(0, Math.min(999, Math.round(n)));
    }
    out[pid] = rec;
  }
  return evictKeys(out, MAX_BADGE_IDS, currentIds);
}

function isValidKidsGameId(id) {
  return typeof id === 'string' && GAME_ID_RE.test(id);
}

function sanitizeKidsState(patch = {}, prev = defaultKidsState()) {
  const def = defaultKidsState();
  const base = { ...def, ...(isPlainObj(prev) ? prev : {}) };
  const p = isPlainObj(patch) ? patch : {};
  const next = { ...base };

  if (typeof p.teamName === 'string' && p.teamName.trim()) {
    next.teamName = p.teamName.trim().slice(0, 48);
  }
  const players = sanitizeKidsPlayers(p.kids, def.kids);
  if (players) next.kids = players;
  if (!Array.isArray(next.kids) || next.kids.length < 1) next.kids = def.kids;
  const len = Math.max(1, next.kids.length);
  if (p.activeTurnIdx !== undefined) {
    const idx = toFiniteNumOrNull(p.activeTurnIdx);
    next.activeTurnIdx = idx !== null ? Math.max(0, Math.min(len - 1, Math.round(idx))) : 0;
  } else {
    next.activeTurnIdx = Math.max(0, Math.min(len - 1, Math.round(toFiniteNumOrNull(next.activeTurnIdx) ?? 0)));
  }
  // adultUpId: id of a grown-up in the player list, or null. Anything else is dropped.
  if (p.adultUpId !== undefined) {
    next.adultUpId = typeof p.adultUpId === 'string' ? p.adultUpId : null;
  }
  const upAdult = typeof next.adultUpId === 'string' ? next.kids.find((k) => k.id === next.adultUpId) : null;
  if (!upAdult || upAdult.kind !== 'adult') next.adultUpId = null;
  if (typeof p.autoRotate === 'boolean') next.autoRotate = p.autoRotate;
  if (isValidKidsGameId(p.activeGame)) next.activeGame = p.activeGame;
  if (p.stars !== undefined) {
    const st = toFiniteNumOrNull(p.stars);
    if (st !== null) next.stars = Math.max(0, Math.min(100000, Math.round(st)));
  }
  if (p.trophies !== undefined) {
    const tr = toFiniteNumOrNull(p.trophies);
    if (tr !== null) next.trophies = Math.max(0, Math.min(10000, Math.round(tr)));
  }
  if (typeof p.soundOn === 'boolean') next.soundOn = p.soundOn;
  if (typeof p.voiceOn === 'boolean') next.voiceOn = p.voiceOn;
  if (isPlainObj(p.safety)) {
    next.safety = {
      safeZone: typeof p.safety.safeZone === 'boolean' ? p.safety.safeZone : Boolean(base.safety?.safeZone),
      parkClub: typeof p.safety.parkClub === 'boolean' ? p.safety.parkClub : Boolean(base.safety?.parkClub),
      softBalls: typeof p.safety.softBalls === 'boolean' ? p.safety.softBalls : Boolean(base.safety?.softBalls),
    };
  }
  if (isPlainObj(p.routineDone)) {
    next.routineDone = {
      warmup: typeof p.routineDone.warmup === 'boolean' ? p.routineDone.warmup : Boolean(base.routineDone?.warmup),
      gameA: typeof p.routineDone.gameA === 'boolean' ? p.routineDone.gameA : Boolean(base.routineDone?.gameA),
      gameB: typeof p.routineDone.gameB === 'boolean' ? p.routineDone.gameB : Boolean(base.routineDone?.gameB),
      boss: typeof p.routineDone.boss === 'boolean' ? p.routineDone.boss : Boolean(base.routineDone?.boss),
    };
  }
  next.playerBests = sanitizePlayerBests(p.playerBests, base.playerBests, next.kids.map((k) => k.id));
  next.badges = sanitizeBadges(p.badges !== undefined ? p.badges : base.badges, next.kids.map((k) => k.id));
  if (p.coachSkill === null) next.coachSkill = null;
  else if (typeof p.coachSkill === 'string' && KNOWN_SKILL_IDS.includes(p.coachSkill)) next.coachSkill = p.coachSkill;
  else if (!KNOWN_SKILL_IDS.includes(next.coachSkill)) next.coachSkill = null;
  if (Array.isArray(p.quarantineIds)) {
    next.quarantineIds = [...new Set(p.quarantineIds.filter((x) => typeof x === 'string' && x.length > 0))].slice(-MAX_QUARANTINE);
  }
  if (p.windows !== undefined) next.windows = sanitizeWindows(p.windows);
  if (Array.isArray(p.csvPrints)) next.csvPrints = p.csvPrints.filter((x) => typeof x === 'string' && x.length < 600).slice(-MAX_CSV_PRINTS);
  return next;
}

module.exports = {
  defaultKidsState,
  sanitizeKidsState,
  sanitizeKidsPlayers,
  sanitizePlayerBests,
  sanitizeBadges,
  KNOWN_SKILL_IDS,
  isValidKidsGameId,
  MAX_PLAYERS,
  openKidsWindow,
  closeKidsWindow,
  isInKidsWindow,
  csvPrint,
  migrateKidsState,
  MAX_QUARANTINE,
  MAX_CSV_PRINTS,
  KIDS_EXIT_GRACE_MS,
};
