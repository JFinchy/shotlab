/**
 * ShotLab — Start screen: activities, saved defaults, today-only changes and launch rules (UMD).
 * Shared by Electron main (`main.js`, which validates what is saved) and the renderer (`renderer/start.js`).
 *
 * A "setup" is what one activity turns on: the big screen (presentation mode), its views, and a few switches
 * the app already has (sound, voice, foam balls, auto replay). The live presentation config stays the one
 * place the views are stored while playing; this module only keeps each activity's saved copy.
 */
(function (root) {
  'use strict';

  const VERSION = 1;
  const RECENT_PLAY_MS = 30 * 60 * 1000;
  const ARRIVING_SHOT_MS = 5 * 60 * 1000;
  const TILE_CHIPS = 6;

  function presentationApi() {
    if (root && root.ShotLabPresentation) return root.ShotLabPresentation;
    return typeof require === 'function' ? require('../renderer/presentationMode') : null;
  }

  // Tile order is also the 1–6 number-key order. `primary` ranks the chips: the first six that apply show on the
  // tile, the rest sit behind "More".
  const ACTIVITIES = [
    {
      id: 'practice', primary: ['bigScreen', 'view:swing_video', 'impact', 'chime', 'voice', 'quiet', 'replay', 'view:range_3d'],
      name: 'Practice', blurb: 'Hit balls. Every shot, big.',
      views: ['range_3d', 'clubface_3d', 'delivery_3d', 'swing_video', 'hero_kpis'],
      on: ['range_3d', 'clubface_3d', 'delivery_3d', 'swing_video', 'hero_kpis'],
      bigScreen: true, toggles: ['impact', 'chime', 'voice', 'quiet', 'replay'],
    },
    {
      id: 'swing', primary: ['bigScreen', 'view:swing_video', 'view:clubface_3d', 'view:delivery_3d', 'replay', 'quiet', 'voice', 'impact'],
      name: 'Work on my swing', blurb: 'Your video and swing positions.',
      views: ['swing_video', 'clubface_3d', 'delivery_3d', 'fault_coach', 'metric_tiles'],
      on: ['swing_video', 'clubface_3d', 'delivery_3d', 'fault_coach'],
      bigScreen: true, toggles: ['impact', 'chime', 'voice', 'quiet', 'replay'],
    },
    {
      id: 'course', primary: ['bigScreen', 'view:game_3d', 'view:swing_video', 'impact', 'chime', 'quiet', 'voice'],
      name: 'Play the course', blurb: 'A round on your own.',
      views: ['game_3d', 'clubface_3d', 'swing_video', 'hero_kpis', 'dispersion'],
      // The course stays on the TV, with the last shot's card; other views rotate in only when asked for.
      on: ['game_3d'],
      bigScreen: true, toggles: ['impact', 'chime', 'voice', 'quiet', 'replay'],
    },
    {
      id: 'scramble', primary: ['bigScreen', 'view:game_3d', 'view:hero_kpis', 'impact', 'voice', 'quiet', 'chime'],
      name: 'Family scramble', blurb: 'Everyone hits. Best ball plays.',
      views: ['game_3d', 'hero_kpis', 'swing_video', 'dispersion'],
      on: ['game_3d'],
      bigScreen: true, toggles: ['impact', 'chime', 'voice', 'quiet', 'replay'],
    },
    {
      id: 'kids', primary: ['sound', 'voice'],
      name: 'Kids Zone', blurb: 'Games for little golfers.',
      views: [], on: [], bigScreen: false, toggles: ['sound', 'voice'],
    },
    {
      id: 'short', primary: ['bigScreen', 'view:hero_kpis', 'view:swing_video', 'impact', 'chime', 'quiet', 'view:range_3d'],
      name: 'Short game', blurb: 'Wedges, chips and putts.',
      views: ['hero_kpis', 'range_3d', 'clubface_3d', 'swing_video'],
      on: ['hero_kpis', 'range_3d', 'swing_video'],
      bigScreen: false, toggles: ['impact', 'chime', 'voice', 'quiet', 'replay'],
    },
  ];
  const ACTIVITY_BY_ID = Object.fromEntries(ACTIVITIES.map((a) => [a.id, a]));

  const VIEW_LABELS = {
    game_3d: '3D course',
    range_3d: '3D range',
    challenge_arena: 'Challenge',
    swing_video: 'Video',
    hero_kpis: 'Big numbers',
    clubface_3d: 'Strike spot',
    delivery_3d: 'Club path',
    metric_tiles: 'Metric grid',
    coupled_matrix: 'Lab matrix',
    fault_coach: 'Coach',
    dispersion: 'Dispersion',
  };
  // `sound` is Kids Zone's own switch; everywhere else impact sound and grade chime are separate.
  const TOGGLE_LABELS = { sound: 'Sound', impact: 'Impact sound', chime: 'Grade chime', voice: 'Voice', quiet: 'Foam balls', replay: 'Replay' };
  const TOGGLE_KEYS = ['sound', 'impact', 'chime', 'voice', 'quiet', 'replay'];
  const SETUP_KEYS = ['bigScreen', 'views', 'layout', 'anchor', ...TOGGLE_KEYS];

  const isPlainObj = (v) => Boolean(v && typeof v === 'object' && !Array.isArray(v));
  const isActivity = (id) => typeof id === 'string' && Object.hasOwn(ACTIVITY_BY_ID, id);
  const slideIds = () => presentationApi().PRESENTATION_SLIDES.map((s) => s.id);

  function cleanViews(list) {
    const valid = new Set(slideIds());
    return Array.isArray(list) ? [...new Set(list.filter((id) => valid.has(id)))] : [];
  }

  /** Keep only well-formed fields. Missing fields stay missing so the layer below shows through. */
  function cleanSetup(raw) {
    const out = {};
    if (!isPlainObj(raw)) return out;
    if (typeof raw.bigScreen === 'boolean') out.bigScreen = raw.bigScreen;
    const views = cleanViews(raw.views);
    if (views.length) out.views = views;
    if (raw.layout === 'full' || raw.layout === 'split') out.layout = raw.layout;
    if (slideIds().includes(raw.anchor)) out.anchor = raw.anchor;
    for (const key of TOGGLE_KEYS) if (typeof raw[key] === 'boolean') out[key] = raw[key];
    return out;
  }

  function cleanSetupMap(raw) {
    const out = {};
    for (const [id, setup] of Object.entries(isPlainObj(raw) ? raw : {})) {
      if (!isActivity(id)) continue;
      const clean = cleanSetup(setup);
      if (Object.keys(clean).length) out[id] = clean;
    }
    return out;
  }

  /** The view fields of a presentation config, in setup form. */
  function setupFromPresentation(cfg) {
    const clean = presentationApi().sanitizePresentationConfig(cfg || {});
    return { views: clean.enabledSlides.slice(), layout: clean.layoutMode, anchor: clean.anchorSlide };
  }

  /** A setup's views, as the patch to hand the live presentation config. */
  function presentationPatch(setup) {
    return { enabledSlides: setup.views.slice(), layoutMode: setup.layout, anchorSlide: setup.anchor };
  }

  const sameList = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

  /**
   * Validate saved start-screen state. With none saved yet, a presentation playlist the player already set up
   * becomes the Practice default so it is not overwritten.
   */
  function sanitizeStartState(raw, { presentation = null } = {}) {
    if (!isPlainObj(raw)) {
      const state = { v: VERSION, showAtLaunch: true, lastActivity: null, saved: {}, today: { date: null, changes: {} } };
      if (isPlainObj(presentation)) {
        const mine = setupFromPresentation(presentation);
        const stock = setupFromPresentation({});
        if (!sameList(mine.views, stock.views) || mine.layout !== stock.layout) state.saved.practice = mine;
      }
      return state;
    }
    const today = isPlainObj(raw.today) ? raw.today : {};
    const date = typeof today.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(today.date) ? today.date : null;
    return {
      v: VERSION,
      showAtLaunch: raw.showAtLaunch !== false,
      lastActivity: isActivity(raw.lastActivity) ? raw.lastActivity : null,
      saved: cleanSetupMap(raw.saved),
      today: { date, changes: date ? cleanSetupMap(today.changes) : {} },
    };
  }

  function builtinSetup(id) {
    const a = ACTIVITY_BY_ID[id] || ACTIVITY_BY_ID.practice;
    return {
      bigScreen: a.bigScreen,
      views: a.on.length ? a.on.slice() : ['hero_kpis'],
      layout: 'full',
      anchor: 'game_3d',
      sound: true,
      impact: true,
      chime: true,
      voice: false,
      quiet: false,
      replay: null, // null = whatever the companion is set to, until it has been seen once
    };
  }

  /** The saved default: built-in, then whatever the player saved. */
  function defaultSetup(state, id) {
    return { ...builtinSetup(id), ...(state.saved[id] || {}) };
  }

  /** What the activity turns on today: the default plus today's changes. */
  function effectiveSetup(state, id, date) {
    const changes = state.today.date === date ? state.today.changes[id] : null;
    return { ...defaultSetup(state, id), ...(changes || {}) };
  }

  /**
   * Change something for today only; yesterday's changes are dropped here. Foam balls is about the house,
   * not the activity, so it follows you to every activity for the rest of the day.
   */
  function setToday(state, id, patch, date) {
    const changes = state.today.date === date ? { ...state.today.changes } : {};
    const clean = cleanSetup(patch);
    changes[id] = { ...(changes[id] || {}), ...clean };
    if (typeof clean.quiet === 'boolean') {
      for (const a of ACTIVITIES) {
        if (a.toggles.includes('quiet')) changes[a.id] = { ...(changes[a.id] || {}), quiet: clean.quiet };
      }
    }
    return { ...state, today: { date, changes } };
  }

  /** Keep this setup as the activity's default. */
  function saveAsDefault(state, id, setup, date) {
    const changes = state.today.date === date ? { ...state.today.changes } : {};
    delete changes[id];
    return {
      ...state,
      saved: { ...state.saved, [id]: cleanSetup(setup) },
      today: { date, changes },
    };
  }

  /** Does `b` change anything about `a`? A null in `b` means "unknown", which is not a change. */
  function setupsDiffer(a, b) {
    return SETUP_KEYS.some((key) => (key === 'views'
      ? !sameList(a.views, b.views)
      : key === 'anchor'
        ? (a.layout === 'split' || b.layout === 'split') && a.anchor !== b.anchor
        : b[key] !== null && a[key] !== b[key]));
  }

  /**
   * Make a switch's real value that activity's default, if it has none yet, so opening ShotLab never changes
   * sound or voice on its own. `live` is { impact, chime, voice, replay, kidsSound, kidsVoice }; unknown values
   * are left out. Replay is only passed in when its chip is about to be flipped: until then the companion's own
   * setting is left alone. Foam balls is never made a default this way (see `setToday`).
   */
  function seedToggles(state, live = {}) {
    let saved = null;
    for (const a of ACTIVITIES) {
      for (const key of a.toggles.filter((t) => t !== 'quiet')) {
        const value = a.id === 'kids' ? live[key === 'sound' ? 'kidsSound' : 'kidsVoice'] : live[key];
        if (typeof value !== 'boolean' || typeof state.saved[a.id]?.[key] === 'boolean') continue;
        saved = saved || { ...state.saved };
        saved[a.id] = { ...(saved[a.id] || {}), [key]: value };
      }
    }
    return saved ? { ...state, saved } : state;
  }

  /**
   * A switch set in the app's own Settings (or the Kids Zone checkboxes) stays set: it becomes the default of
   * every activity in `ids` that has it, and today's change for it is dropped.
   */
  function keepSwitches(state, patch, date, ids = ACTIVITIES.filter((a) => a.id !== 'kids').map((a) => a.id)) {
    const saved = { ...state.saved };
    const changes = state.today.date === date ? { ...state.today.changes } : {};
    for (const id of ids) {
      for (const [key, value] of Object.entries(cleanSetup(patch))) {
        if (!ACTIVITY_BY_ID[id]?.toggles.includes(key)) continue;
        saved[id] = { ...(saved[id] || {}), [key]: value };
        if (changes[id]) {
          changes[id] = { ...changes[id] };
          delete changes[id][key];
        }
      }
    }
    return { ...state, saved, today: { date, changes } };
  }

  /**
   * What changed in the app since the last look, as a setup patch for activity `id`. Readings are the app's raw
   * values: { impact, chime, voice, quiet, kidsSound, kidsVoice, views, layout, anchor }. Comparing with the last
   * look (not with the default) means settings still on from yesterday are not recorded again after midnight.
   * `tv` says the big screen is up, which is the only time its views are the player's choice.
   */
  function externalChanges(prev, next, id, { tv = false } = {}) {
    const a = ACTIVITY_BY_ID[id];
    if (!a || !prev) return {};
    const from = id === 'kids' ? { sound: 'kidsSound', voice: 'kidsVoice' } : { impact: 'impact', chime: 'chime', voice: 'voice' };
    const patch = {};
    for (const [key, source] of Object.entries(from)) if (prev[source] !== next[source]) patch[key] = next[source];
    if (prev.quiet !== next.quiet) patch.quiet = next.quiet;
    if (tv && a.views.length) {
      if (!sameList(prev.views, next.views)) patch.views = next.views.slice();
      for (const key of ['layout', 'anchor']) if (prev[key] !== next[key]) patch[key] = next[key];
    }
    return patch;
  }

  /**
   * The on/off chips for a setup. `all` adds every other view (the "More views" list);
   * Replay only appears when a companion that records video is there.
   */
  function chipsFor(id, setup, { replayAvailable = false, all = false } = {}) {
    const a = ACTIVITY_BY_ID[id];
    if (!a) return [];
    const viewChip = (v, group) => ({
      id: `view:${v}`, label: VIEW_LABELS[v] || v, group, on: Boolean(setup.bigScreen && setup.views.includes(v)),
    });
    const chips = [];
    if (a.views.length) {
      chips.push({ id: 'bigScreen', label: 'Big screen', group: 'tv', on: Boolean(setup.bigScreen) });
      const offered = [...a.views, ...setup.views.filter((v) => !a.views.includes(v))];
      for (const v of offered) chips.push(viewChip(v, 'tv'));
      if (all) for (const v of slideIds().filter((s) => !offered.includes(s))) chips.push(viewChip(v, 'more'));
    }
    for (const key of a.toggles) {
      if (key === 'replay' && !replayAvailable) continue;
      chips.push({ id: key, label: TOGGLE_LABELS[key], group: 'session', on: Boolean(setup[key]) });
    }
    return chips;
  }

  /** A tile's chips, split into the six that matter most and the rest ("More"), each in on-screen order. */
  function tileChips(id, setup, opts = {}) {
    const chips = chipsFor(id, setup, opts);
    const rank = (chip) => {
      const at = ACTIVITY_BY_ID[id].primary.indexOf(chip.id);
      return at < 0 ? Infinity : at;
    };
    const first = new Set([...chips].sort((a, b) => rank(a) - rank(b)).slice(0, TILE_CHIPS));
    return { top: chips.filter((c) => first.has(c)), rest: chips.filter((c) => !first.has(c)) };
  }

  /** Put `view` where the activity lists it, keeping the player's own order for the rest. */
  function insertView(views, view, order) {
    if (views.includes(view)) return views.slice();
    const rank = order.indexOf(view);
    const at = rank < 0 ? -1 : views.findIndex((v) => order.indexOf(v) > rank);
    const out = views.slice();
    out.splice(at < 0 ? out.length : at, 0, view);
    return out;
  }

  /**
   * The change that flipping `chipId` makes. Asking for a view while the big screen is off turns the big
   * screen on. Returns null when nothing may change (the big screen always keeps one view).
   */
  function toggleChip(id, setup, chipId) {
    const a = ACTIVITY_BY_ID[id];
    if (!a) return null;
    if (chipId === 'bigScreen') return a.views.length ? { bigScreen: !setup.bigScreen } : null;
    if (TOGGLE_KEYS.includes(chipId)) return a.toggles.includes(chipId) ? { [chipId]: !setup[chipId] } : null;
    if (chipId === 'split') {
      const split = setup.layout !== 'split';
      return { layout: split ? 'split' : 'full', anchor: split ? setup.views[0] : setup.anchor, bigScreen: true };
    }
    if (chipId.startsWith('preset:')) {
      const preset = presentationApi().PRESENTATION_PRESETS[chipId.slice(7)];
      return preset ? { views: preset.slides.slice(), bigScreen: true } : null;
    }
    const view = chipId.startsWith('view:') ? chipId.slice(5) : '';
    if (!a.views.length || !slideIds().includes(view)) return null;
    if (!setup.bigScreen) return { bigScreen: true, views: insertView(setup.views, view, a.views) };
    if (!setup.views.includes(view)) return { views: insertView(setup.views, view, a.views) };
    return setup.views.length > 1 ? { views: setup.views.filter((v) => v !== view) } : null;
  }

  /** Is the app already showing this activity? `ui` is { kids, mode, sub, track, gameMode }. */
  function matchesUi(id, ui) {
    if (ui.kids) return id === 'kids';
    if (id === 'practice' || id === 'swing') return ui.mode === 'practice' && ui.sub === 'range';
    if (id === 'short') return ui.mode === 'practice' && ui.sub === 'shortgame';
    if (id === 'scramble') return ui.mode === 'gamelab' && ui.track === 'links' && ui.gameMode === 'scramble';
    if (id === 'course') return ui.mode === 'gamelab' && ui.track === 'links' && ui.gameMode !== 'scramble';
    return false;
  }

  /** Which activity is on screen; `last` breaks ties (Practice and swing work share a screen). */
  function detectActivity(ui, last) {
    if (ui.kids) return 'kids';
    if (last && matchesUi(last, ui)) return last;
    if (ui.mode === 'gamelab') return ui.gameMode === 'scramble' ? 'scramble' : 'course';
    if (ui.mode === 'practice') {
      if (ui.sub === 'shortgame') return 'short';
      return last === 'swing' ? 'swing' : 'practice';
    }
    return isActivity(last) && last !== 'kids' ? last : 'practice';
  }

  /**
   * Where a ball hit on the Start screen has to go so it reaches the highlighted activity `id`. `course` describes
   * the round the course tile would show: its game mode, and whether its course is the stadium.
   */
  function routingFor(id, { gameMode = 'solo', stadium = false } = {}) {
    if (id === 'kids') return 'kids';
    if (id === 'scramble') return 'gamelab_arcade';
    if (id !== 'course') return 'practice';
    return stadium || gameMode === 'ctp' ? 'gamelab_arcade' : 'gamelab_solo';
  }

  /** The switches main has to apply before it records a ball claimed by activity `id`. */
  function claimSwitches(id, setup) {
    if (id === 'kids') return { settings: {}, kids: { soundOn: setup.sound, voiceOn: setup.voice } };
    const settings = { impactSound: setup.impact, gradeChime: setup.chime, audioCaddie: setup.voice };
    if (ACTIVITY_BY_ID[id].toggles.includes('quiet')) settings.practiceMode = setup.quiet ? 'almost' : 'real';
    return { settings, kids: {} };
  }

  /** A view choice made in the presentation's Setup drawer is that activity's default from now on. */
  function keepViews(state, id, setup, date) {
    if (!ACTIVITY_BY_ID[id]?.views.length) return state;
    const { views, layout, anchor } = cleanSetup(setup);
    const picked = cleanSetup({ views, layout, anchor });
    const changes = state.today.date === date ? { ...state.today.changes } : {};
    if (changes[id]) {
      changes[id] = { ...changes[id] };
      for (const key of Object.keys(picked)) delete changes[id][key];
    }
    return { ...state, saved: { ...state.saved, [id]: { ...(state.saved[id] || {}), ...picked } }, today: { date, changes } };
  }

  const isRealShot = (s) => Boolean(s && !s.isDemo && !s.isPreviewSeed && !s.isTap);
  const shotAgeMs = (s, now) => {
    const t = Date.parse(s.ts);
    return Number.isFinite(t) ? now - t : Infinity;
  };

  /** The id of a real shot this snapshot just brought in, else null. `seen` is the last id already handled. */
  function arrivingShotId(snap, seen, now) {
    const shot = snap?.eventType === 'shot' ? snap.currentShot : null;
    if (!shot || !isRealShot(shot) || shot.id === seen || shotAgeMs(shot, now) > ARRIVING_SHOT_MS) return null;
    return shot.id;
  }

  /**
   * Show at launch unless the player turned it off or is in the middle of hitting balls. After a restart the
   * open session's last shot is what says so; the live list starts empty.
   */
  function shouldShowAtLaunch(state, snap, now) {
    if (!state.showAtLaunch) return false;
    const lastInSession = snap?.activeSession?.lastShotAt;
    if (lastInSession && shotAgeMs({ ts: lastInSession }, now) < RECENT_PLAY_MS) return false;
    return !(snap?.shots || []).some((s) => isRealShot(s) && shotAgeMs(s, now) < RECENT_PLAY_MS);
  }

  /**
   * Arrow-key focus: the index of the closest box in the pressed direction, or the current one.
   * Boxes are { left, top, width, height }.
   */
  function nextFocus(rects, current, key) {
    const from = rects[current];
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
    if (!from || !dir) return current;
    const [dx, dy] = dir;
    const cx = (r) => r.left + r.width / 2;
    const cy = (r) => r.top + r.height / 2;
    let best = current;
    let bestScore = Infinity;
    rects.forEach((r, i) => {
      if (i === current) return;
      const along = (cx(r) - cx(from)) * dx + (cy(r) - cy(from)) * dy;
      // Up/down must leave the row, left/right must stay in it.
      const overlapsRow = r.top < from.top + from.height && r.top + r.height > from.top;
      if (along <= 1 || (dy ? overlapsRow : !overlapsRow)) return;
      const across = Math.abs(dy ? cx(r) - cx(from) : cy(r) - cy(from));
      const score = dy ? Math.abs(cy(r) - cy(from)) * 10 + across : along + across * 10;
      if (score < bestScore) {
        bestScore = score;
        best = i;
      }
    });
    return best;
  }

  const exported = {
    ACTIVITIES,
    ACTIVITY_BY_ID,
    VIEW_LABELS,
    cleanSetup,
    sanitizeStartState,
    setupFromPresentation,
    presentationPatch,
    builtinSetup,
    defaultSetup,
    effectiveSetup,
    setToday,
    saveAsDefault,
    setupsDiffer,
    seedToggles,
    keepSwitches,
    externalChanges,
    chipsFor,
    tileChips,
    toggleChip,
    insertView,
    matchesUi,
    detectActivity,
    routingFor,
    claimSwitches,
    keepViews,
    isRealShot,
    arrivingShotId,
    shouldShowAtLaunch,
    nextFocus,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = exported;
  if (root) root.ShotLabStart = exported;
})(typeof window !== 'undefined' ? window : globalThis);
