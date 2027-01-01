/**
 * ShotLab — Start screen ("What are you doing today?") and the "Show / hide" quick panel.
 *
 * It drives the app through the controls that are already there (tabs, Kids Zone, Present, settings), so
 * nothing here is a second way of doing any of them. The rules live in engine/startScreen.js.
 * Loaded before app.js so its key handler hears keys first.
 */
(function () {
  'use strict';

  const S = window.ShotLabStart;
  const api = window.shotlabAPI;
  if (!S || !api?.getState) return; // browser preview: there is no app state to set up

  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let snap = null;
  let store = null;          // saved start-screen state; this file is its only writer
  let ready = false;
  let current = null;        // the activity being played
  let selected = 'practice'; // the highlighted tile
  let bigScreenWanted = false;
  let atLaunch = false;
  let showMore = false;
  let tileMore = false;      // the selected tile's "More" chips are out
  let bigScreenTouched = false; // a chip changed the big screen while the Start screen was open
  let appliedDay = null;     // the day whose setup the app is showing
  let lastReadings = null;   // the app's switches at the last look, to tell what someone changed
  let seenShot = null;
  const seenLive = new Set(); // game and Kids shots, so a late re-send is not a new ball
  let confirmNew = null;      // the tile whose round "New round" asks once before discarding
  let replaySeen = false;
  let applying = 0;
  let queue = Promise.resolve();
  let startDlg = null;
  let quickDlg = null;

  // ---------------------------------------------------------------- reading the app

  const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const isHidden = (id) => $(id)?.classList.contains('hidden') !== false;
  const presentationOpen = () => !isHidden('present-overlay');
  const kidsOpen = () => !isHidden('kids-zone-overlay');
  const startOpen = () => Boolean(startDlg?.open);
  const replayAvailable = () => Boolean(snap?.replayStatus?.enabled);

  function readUi() {
    return {
      kids: kidsOpen(),
      mode: document.querySelector('#lifecycle-nav .mode-btn.active')?.dataset.mode,
      sub: document.querySelector('#prac-sub-seg button.active')?.dataset.psub,
      track: document.querySelector('#gl-track-seg button.active')?.dataset.glTrack,
      gameMode: $('gl-mode-select')?.value,
    };
  }

  const stale = () => appliedDay !== today();
  const liveReplay = () => snap.replayStatus.mode === 'auto';

  /** The app's raw switches and big-screen views right now. */
  function readings() {
    const settings = snap?.settings || {};
    const kids = snap?.kidsState || {};
    return {
      impact: settings.impactSound !== false,
      chime: settings.gradeChime !== false,
      voice: Boolean(settings.audioCaddie),
      quiet: settings.practiceMode === 'almost',
      kidsSound: kids.soundOn !== false,
      kidsVoice: Boolean(kids.voiceOn),
      ...S.setupFromPresentation(settings.studio?.presentation),
    };
  }

  /** The same, limited to what activity `id` controls. */
  function live(id) {
    const a = S.ACTIVITY_BY_ID[id];
    const now = readings();
    const out = id === 'kids' ? { sound: now.kidsSound, voice: now.kidsVoice } : { impact: now.impact, chime: now.chime, voice: now.voice };
    if (a.views.length) Object.assign(out, { views: now.views, layout: now.layout, anchor: now.anchor });
    if (a.toggles.includes('quiet')) out.quiet = now.quiet;
    if (a.toggles.includes('replay') && replayAvailable()) out.replay = liveReplay();
    return out;
  }

  /** What a tile or the quick panel shows: live values for the activity being played, saved ones otherwise. */
  function shown(id) {
    let setup = S.effectiveSetup(store, id, today());
    // Replay with nothing chosen yet is whatever the companion is set to.
    if (setup.replay === null && replayAvailable()) setup = { ...setup, replay: liveReplay() };
    // A new day: the Start screen offers today's setup, not what was left on overnight.
    if (id !== current || (startOpen() && stale())) return setup;
    const now = { ...setup, ...live(id) };
    if (S.ACTIVITY_BY_ID[id].views.length) now.bigScreen = startOpen() ? bigScreenWanted : presentationOpen();
    return now;
  }

  /**
   * What "Save as my default" would keep. The big screen and Replay are kept as the chips left them: leaving
   * presentation with Esc, or the companion's own replay switch, is not a choice about the default.
   */
  function toKeep(id) {
    const { bigScreen, replay } = S.effectiveSetup(store, id, today());
    return { ...shown(id), bigScreen, replay };
  }
  const canSave = (id) => S.setupsDiffer(S.defaultSetup(store, id), toKeep(id));

  // ---------------------------------------------------------------- changing the app

  /** One change at a time, so quick key presses can't interleave. */
  function run(fn) {
    queue = queue.then(fn).catch((err) => console.error('[ShotLab] start screen:', err));
    return queue;
  }

  const save = () => api.updateStudioState({ startScreen: store });

  function setPresentation(on) {
    if (presentationOpen() !== Boolean(on)) $('btn-present-mode')?.click();
  }

  async function apply(id, setup) {
    const a = S.ACTIVITY_BY_ID[id];
    const now = live(id);
    applying += 1;
    try {
      if (id === 'kids') {
        const patch = {};
        if (setup.sound !== now.sound) patch.soundOn = setup.sound;
        if (setup.voice !== now.voice) patch.voiceOn = setup.voice;
        // With Kids Zone open, use its own checkboxes so the screen updates with them.
        const boxes = { soundOn: $('kz-chk-sound'), voiceOn: $('kz-chk-voice') };
        for (const key of Object.keys(patch)) {
          if (!kidsOpen() || !boxes[key]) continue;
          boxes[key].checked = patch[key];
          boxes[key].dispatchEvent(new Event('change'));
          delete patch[key];
        }
        if (Object.keys(patch).length) await api.updateKidsState(patch);
      } else {
        const patch = {};
        if (setup.impact !== now.impact) patch.impactSound = setup.impact;
        if (setup.chime !== now.chime) patch.gradeChime = setup.chime;
        if (setup.voice !== now.voice) patch.audioCaddie = setup.voice;
        if (Object.keys(patch).length) await api.updateSettings(patch);
      }
      if (a.toggles.includes('quiet') && setup.quiet !== now.quiet) {
        await (api.setPracticeContext || api.updateSettings)({ practiceMode: setup.quiet ? 'almost' : 'real' });
      }
      if (a.views.length && S.setupsDiffer(setup, { ...setup, views: now.views, layout: now.layout, anchor: now.anchor })) {
        await api.updateStudioState({ presentation: S.presentationPatch(setup) });
      }
      if (typeof now.replay === 'boolean' && typeof setup.replay === 'boolean' && setup.replay !== now.replay) {
        await api.setAutoReplay(setup.replay);
      }
      snap = await api.getState();
      lastReadings = readings(); // our own changes are not someone else's
    } finally {
      applying -= 1;
    }
  }

  function clickTab(selector) {
    const el = document.querySelector(selector);
    if (el && !el.classList.contains('active')) el.click();
  }

  /** The round the course tile would show: a scramble does not replace it. */
  const courseRound = () => window.shotlabRounds?.course() || {
    gameMode: $('gl-mode-select')?.value === 'scramble' ? 'solo' : $('gl-mode-select')?.value,
    courseId: $('gl-course-select')?.value,
  };
  const roundInProgress = (id) => (id === 'course' || id === 'scramble') && Boolean(window.shotlabRounds?.inProgress(id));

  function navigate(id) {
    if (id === 'kids') {
      if (!kidsOpen()) $('btn-kids-zone')?.click();
      return;
    }
    if (id === 'practice' || id === 'swing' || id === 'short') {
      clickTab('#lifecycle-nav [data-mode="practice"]');
      clickTab(`#prac-sub-seg [data-psub="${id === 'short' ? 'shortgame' : 'range'}"]`);
      return;
    }
    clickTab('#lifecycle-nav [data-mode="gamelab"]');
    clickTab('#gl-track-seg [data-gl-track="links"]');
    const mode = $('gl-mode-select');
    if (!mode) return;
    // Changing game puts the other round away and brings this one back as it was left.
    const want = id === 'scramble' ? 'scramble' : courseRound().gameMode;
    if (mode.value !== want) {
      mode.value = want;
      mode.dispatchEvent(new Event('change'));
    }
  }

  /**
   * Tell main what the highlighted tile would do with a ball. Nothing changes unless one arrives: see
   * `claimStartRoute` in main.js.
   */
  function armRouting() {
    if (!startOpen()) return;
    const id = selected;
    const course = courseRound();
    const route = S.routingFor(id, {
      gameMode: course.gameMode,
      stadium: Boolean(window.ShotLabGolfGame?.getCourse?.(course.courseId)?.isStadiumCourse),
    });
    // Resuming what is on screen keeps its switches; anything else takes the tile's setup with the ball.
    const resume = id === current && !stale() && S.matchesUi(id, readUi());
    const switches = resume ? {} : S.claimSwitches(id, S.effectiveSetup(store, id, today()));
    api.setStartRoute?.({ mode: route, ...switches });
  }

  /** Put the app into an activity. `present` also starts the big screen when the setup asks for it. */
  async function enter(id, { present }) {
    const setup = S.effectiveSetup(store, id, today());
    applying += 1;
    try {
      setPresentation(false);
      if (!isHidden('mat-glance-overlay')) $('btn-mat-glance')?.click();
      if ($('drawer-drills')?.classList.contains('open')) $('drawer-close')?.click();
      document.querySelectorAll('dialog.studio-dlg[open]').forEach((d) => d.close());
      current = id;
      appliedDay = today();
      bigScreenWanted = setup.bigScreen;
      if (id !== 'kids' && kidsOpen()) $('btn-kids-zone')?.click();
      await apply(id, setup);
      if (current !== id) return; // a ball claimed another tile while this one was being set up
      navigate(id);
      if (present) setPresentation(bigScreenWanted);
    } finally {
      applying -= 1;
    }
  }

  function start(id, { fresh = false } = {}) {
    const resume = id === current && !stale() && S.matchesUi(id, readUi());
    store = { ...store, lastActivity: id };
    save();
    closeStart();
    run(async () => {
      if (resume) {
        setPresentation(false); // a big screen still up behind the tiles reopens on its first slide too
        setPresentation(bigScreenWanted);
      } else await enter(id, { present: true });
      if (fresh) window.shotlabRounds?.restart();
    });
  }

  /** Discarding a round in progress is asked once: the first press only changes the button. */
  function newRound(id) {
    if (confirmNew !== id) {
      confirmNew = id;
      renderStart();
      return;
    }
    confirmNew = null;
    start(id, { fresh: true });
  }

  function toggle(id, chipId) {
    run(async () => {
      const setup = shown(id);
      const patch = S.toggleChip(id, setup, chipId);
      if (!patch) {
        note('Keep at least one view on.');
        return;
      }
      // Flipping Replay is the first time ShotLab has a say in it: remember how it was, for tomorrow.
      if (chipId === 'replay' && replayAvailable()) store = S.seedToggles(store, { replay: liveReplay() });
      store = S.setToday(store, id, patch, today());
      save();
      // Foam balls follows the day, so apply it now even if another activity is the one being played.
      const target = id === current ? id : (chipId === 'quiet' && S.ACTIVITY_BY_ID[current]?.toggles.includes('quiet') ? current : null);
      if (target) {
        const next = target === id ? { ...setup, ...patch } : { ...shown(target), quiet: patch.quiet };
        const tvChange = target === id && 'bigScreen' in patch;
        if (tvChange) {
          bigScreenWanted = patch.bigScreen;
          bigScreenTouched = true;
        }
        await apply(target, next);
        if (tvChange && !startOpen()) setPresentation(patch.bigScreen);
      }
      armRouting();
      render();
    });
  }

  function saveDefault(id) {
    run(() => {
      if (!canSave(id)) return;
      store = S.saveAsDefault(store, id, toKeep(id), today());
      save();
      render();
      note(`Saved for ${S.ACTIVITY_BY_ID[id].name}.`);
    });
  }

  function note(text) {
    document.querySelectorAll('.st-note').forEach((el) => { el.textContent = text; });
  }

  // ---------------------------------------------------------------- drawing

  const chipHtml = (chip, number) => `
    <button type="button" role="switch" aria-checked="${chip.on}" class="st-chip${chip.id === 'bigScreen' ? ' st-chip-big' : ''}" data-chip="${esc(chip.id)}" data-key="chip:${esc(chip.id)}">
      <span class="st-check" aria-hidden="true"></span><span class="st-chip-label">${esc(chip.label)}</span>${number ? `<kbd>${number}</kbd>` : ''}
    </button>`;

  const groupHtml = (label, body) => (body ? `<div class="st-group"><span class="st-label">${esc(label)}</span><div class="st-chips">${body}</div></div>` : '');

  const drawn = new WeakMap();

  /** Redraw without losing the focused control. An unchanged redraw is skipped, so clicks and scrolling hold. */
  function keepFocus(container, html) {
    if (drawn.get(container) === html) return;
    drawn.set(container, html);
    const key = container.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    container.innerHTML = html;
    if (!key) return;
    const again = [...container.querySelectorAll('[data-key]')].find((el) => el.dataset.key === key);
    (again || container.querySelector('[data-key="start"], [data-chip]'))?.focus();
  }

  function renderStart() {
    for (const tile of startDlg.querySelectorAll('.st-tile')) {
      const id = tile.dataset.id;
      const isSelected = id === selected;
      tile.classList.toggle('is-selected', isSelected);
      tile.querySelector('.st-face').setAttribute('aria-pressed', String(isSelected));
      const playing = !atLaunch && !stale() && id === current;
      const tag = playing ? 'Playing now' : (id === store.lastActivity ? 'Last used' : '');
      tile.querySelector('.st-tag').textContent = tag;
      const setupEl = tile.querySelector('.st-setup');
      if (!isSelected) {
        keepFocus(setupEl, '');
        continue;
      }
      const setup = shown(id);
      const opts = { replayAvailable: replayAvailable() };
      const { top, rest } = S.tileChips(id, setup, opts);
      const chips = tileMore ? S.chipsFor(id, setup, opts) : top;
      const group = (name) => chips.filter((c) => c.group === name).map((c) => chipHtml(c)).join('');
      const more = rest.length
        ? `<button type="button" class="st-chip st-chip-more" data-act="tile-more" data-key="tile-more" aria-expanded="${tileMore}">${tileMore ? 'Less' : 'More'}</button>`
        : '';
      const differs = canSave(id);
      keepFocus(setupEl, `
        ${groupHtml('On the TV', group('tv'))}
        ${groupHtml('Options', group('session') + more)}
        <div class="st-go">
          <button type="button" class="st-go-btn" data-act="start" data-key="start">${playing || roundInProgress(id) ? 'Resume' : 'Start'}<kbd>Enter</kbd></button>
          ${roundInProgress(id) ? `<button type="button" class="st-save" data-act="new-round" data-key="new-round">${confirmNew === id ? 'Discard this round?<small>press again</small>' : 'New round'}</button>` : ''}
          ${differs ? '<button type="button" class="st-save" data-act="save" data-key="save">Save as my default<small>else just today</small></button>' : ''}
        </div>
        <span class="st-note" role="status"></span>`);
    }
    startDlg.querySelector('.st-launch').setAttribute('aria-checked', String(store.showAtLaunch));
  }

  function renderQuick() {
    const id = current;
    const setup = shown(id);
    const chips = S.chipsFor(id, setup, { replayAvailable: replayAvailable(), all: showMore });
    let n = 0;
    const group = (name) => chips.filter((c) => c.group === name).map((c) => {
      n += 1;
      return chipHtml(c, n <= 10 ? String(n % 10) : null);
    }).join('');
    const tv = group('tv');
    const session = group('session');
    const hasViews = S.ACTIVITY_BY_ID[id].views.length > 0;
    const presets = Object.entries(window.ShotLabPresentation?.PRESENTATION_PRESETS || {})
      .map(([key, p]) => `<button type="button" class="st-chip st-preset" data-chip="preset:${esc(key)}" data-key="chip:preset:${esc(key)}">${esc(p.label)}</button>`).join('');
    const more = showMore ? `
      ${groupHtml('More views', chips.filter((c) => c.group === 'more').map((c) => chipHtml(c)).join('')
        + chipHtml({ id: 'split', label: 'Split screen', on: setup.bigScreen && setup.layout === 'split' }))}
      ${groupHtml('Ready-made sets', presets)}` : '';
    const differs = canSave(id);
    keepFocus(quickDlg.querySelector('.st-quick-body'), `
      <header class="st-quick-head">
        <h2 id="st-quick-title">Show / hide</h2>
        <span class="st-label">${esc(S.ACTIVITY_BY_ID[id].name)}</span>
      </header>
      <div class="st-quick-scroll">
        ${showMore ? '' : groupHtml('On the TV', tv) + groupHtml('Options', session)}
        ${hasViews ? `<button type="button" class="st-more" data-act="more" data-key="more" aria-expanded="${showMore}">${showMore ? 'Back' : 'More views'}</button>` : ''}
        ${more}
      </div>
      <span class="st-note" role="status"></span>
      <footer class="st-quick-foot">
        ${differs ? '<button type="button" class="st-save" data-act="save" data-key="save">Save as my default <kbd>S</kbd><small>else just today</small></button>' : ''}
        <button type="button" class="st-save" data-act="home" data-key="home">Home <kbd>H</kbd></button>
        <button type="button" class="st-go-btn" data-act="done" data-key="done">Done <kbd>Esc</kbd></button>
      </footer>`);
  }

  function render() {
    if (startOpen()) renderStart();
    if (quickDlg?.open) renderQuick();
  }

  // ---------------------------------------------------------------- opening and closing

  const faceOf = (id) => startDlg.querySelector(`[data-face="${id}"]`);

  function select(id) {
    if (id !== selected) {
      tileMore = false;
      confirmNew = null;
    }
    selected = id;
    renderStart();
    faceOf(id).focus({ focusVisible: true });
    armRouting();
  }

  function openStart({ launch = false } = {}) {
    if (!ready || startOpen()) return;
    if (quickDlg.open) quickDlg.close();
    atLaunch = launch;
    tileMore = false;
    confirmNew = null;
    bigScreenTouched = false;
    if (!launch) {
      current = S.detectActivity(readUi(), current || store.lastActivity);
      bigScreenWanted = presentationOpen();
    }
    selected = launch ? (store.lastActivity || 'practice') : current;
    startDlg.showModal();
    select(selected);
    note('');
  }

  /** `dismissed`: closed without following a ball, so main undoes anything one changed. */
  function closeStart({ dismissed = false } = {}) {
    if (!startOpen()) return;
    atLaunch = false;
    startDlg.close();
    api.setStartRoute?.(null, dismissed);
    document.activeElement?.blur?.(); // a stray Enter must not press whatever had focus before
  }

  /** Close without starting. A big screen flipped mid-session still takes effect. */
  function dismissStart() {
    const launching = atLaunch;
    closeStart({ dismissed: true });
    run(() => {
      if (!launching && bigScreenTouched) setPresentation(bigScreenWanted);
    });
  }

  function openQuick() {
    if (!ready || startOpen() || quickDlg.open) return;
    current = S.detectActivity(readUi(), current || store.lastActivity);
    showMore = false;
    quickDlg.showModal();
    renderQuick();
    note('');
    quickDlg.querySelector('[data-chip]')?.focus({ focusVisible: true });
  }

  function closeQuick() {
    if (!quickDlg?.open) return;
    quickDlg.close();
    document.activeElement?.blur?.();
  }

  // ---------------------------------------------------------------- input

  function moveFocus(dlg, key) {
    const items = [...dlg.querySelectorAll('button')].filter((el) => el.offsetParent !== null
      && (!el.dataset.face || el.dataset.face === selected));
    const at = items.indexOf(document.activeElement);
    const next = at < 0 ? 0 : S.nextFocus(items.map((el) => el.getBoundingClientRect()), at, key);
    items[next]?.focus({ focusVisible: true });
    items[next]?.scrollIntoView({ block: 'nearest' });
  }

  function onStartKey(ev) {
    const key = ev.key;
    const face = document.activeElement?.dataset?.face;
    const index = S.ACTIVITIES.findIndex((a) => a.id === selected);
    if (key === 'Escape' || key === 'Home' || key.toLowerCase() === 'h') {
      ev.preventDefault();
      dismissStart();
    } else if (/^[1-6]$/.test(key)) {
      ev.preventDefault();
      select(S.ACTIVITIES[Number(key) - 1].id);
    } else if (key.toLowerCase() === 's') {
      ev.preventDefault();
      saveDefault(selected);
    } else if (face && (key === 'ArrowLeft' || key === 'ArrowRight')) {
      ev.preventDefault();
      const step = key === 'ArrowLeft' ? -1 : 1;
      select(S.ACTIVITIES[Math.max(0, Math.min(S.ACTIVITIES.length - 1, index + step))].id);
    } else if (face && key === 'ArrowDown') {
      ev.preventDefault();
      startDlg.querySelector('.st-tile.is-selected .st-setup button')?.focus({ focusVisible: true });
    } else if (key.startsWith('Arrow')) {
      ev.preventDefault();
      moveFocus(startDlg, key);
    } else if ((key === 'Enter' || key === ' ') && !startDlg.querySelector('button:focus')) {
      ev.preventDefault();
      if (!ev.repeat) start(selected);
    }
  }

  function onQuickKey(ev) {
    const key = ev.key;
    const low = key.toLowerCase();
    if (key === 'Escape' && window.shotlabReplay?.cancel()) {
      ev.preventDefault(); // Esc peels one layer at a time: the replay, then this panel, then the big screen
    } else if (key === 'Escape' || low === 't') {
      ev.preventDefault();
      closeQuick();
    } else if (low === 'h' || key === 'Home') {
      ev.preventDefault();
      openStart();
    } else if (low === 's') {
      ev.preventDefault();
      saveDefault(current);
    } else if (/^[0-9]$/.test(key)) {
      ev.preventDefault();
      const kbd = [...quickDlg.querySelectorAll('[data-chip] kbd')].find((el) => el.textContent === key);
      if (kbd) toggle(current, kbd.parentElement.dataset.chip);
    } else if (key.startsWith('Arrow')) {
      ev.preventDefault();
      moveFocus(quickDlg, key);
    }
  }

  window.addEventListener('keydown', (ev) => {
    if (!ready || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    // A held Enter or Space must not start an activity and then press something in it.
    if (ev.repeat && (ev.key === 'Enter' || ev.key === ' ') && (startOpen() || quickDlg.open)) {
      ev.preventDefault();
      return;
    }
    if (startOpen() || quickDlg.open) {
      // The app's own hotkeys stay out: Esc here must not also close the presentation behind the panel.
      ev.stopImmediatePropagation();
      if (startOpen()) onStartKey(ev);
      else onQuickKey(ev);
      return;
    }
    const tag = String(ev.target?.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || ev.repeat) return;
    if (document.querySelector('dialog[open]')) return;
    const low = ev.key.toLowerCase();
    // Inside a 3D Kids Zone game, H is the way back to its game picker (the stage handles it); from the
    // picker it comes here. Home always does.
    const stage = window.ShotLabKids3D?.current;
    if (low === 'h' && stage && !stage.isPicking() && !$('kids-zone-overlay')?.classList.contains('open')) return;
    if (low === 'h' || ev.key === 'Home') openStart();
    else if (low === 't') openQuick();
    else return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
  }, true);

  function build() {
    startDlg = document.createElement('dialog');
    startDlg.id = 'st-start';
    startDlg.className = 'st-start';
    startDlg.setAttribute('aria-labelledby', 'st-title');
    startDlg.innerHTML = `
      <header class="st-head">
        <img src="../assets/icon-64.png" alt="" class="st-logo" />
        <h1 id="st-title">What are you doing today?</h1>
        <button type="button" class="st-close" data-act="close">Close <kbd>Esc</kbd></button>
      </header>
      <div class="st-tiles">${S.ACTIVITIES.map((a, i) => `
        <section class="st-tile" data-id="${a.id}">
          <button type="button" class="st-face" data-face="${a.id}" aria-label="${i + 1}. ${esc(a.name)}. ${esc(a.blurb)}">
            <span class="st-num" aria-hidden="true">${i + 1}</span>
            <span class="st-tag"></span>
            <span class="st-art">${window.ShotLabStartArt?.startArt(a.id) || ''}</span>
            <span class="st-name">${esc(a.name)}</span>
            <span class="st-blurb">${esc(a.blurb)}</span>
          </button>
          <div class="st-setup"></div>
        </section>`).join('')}
      </div>
      <footer class="st-foot">
        <span class="st-keys"><kbd>←</kbd><kbd>→</kbd> pick <kbd>Enter</kbd> start <kbd>↓</kbd> change <kbd>S</kbd> save <kbd>H</kbd> comes back here</span>
        <button type="button" role="switch" class="st-launch" data-act="launch"><span class="st-check" aria-hidden="true"></span>Show when ShotLab opens</button>
      </footer>`;

    quickDlg = document.createElement('dialog');
    quickDlg.id = 'st-quick';
    quickDlg.className = 'st-quick';
    quickDlg.setAttribute('aria-labelledby', 'st-quick-title');
    quickDlg.innerHTML = '<div class="st-quick-body"></div>';
    document.body.append(startDlg, quickDlg);

    startDlg.addEventListener('cancel', (ev) => { ev.preventDefault(); dismissStart(); });
    quickDlg.addEventListener('cancel', (ev) => { ev.preventDefault(); closeQuick(); });

    startDlg.addEventListener('click', (ev) => {
      const button = ev.target.closest('button');
      if (!button) return;
      const { face, chip, act } = button.dataset;
      if (face) {
        if (face === selected) start(face);
        else select(face);
      } else if (chip) toggle(selected, chip);
      else if (act === 'start') start(selected);
      else if (act === 'save') saveDefault(selected);
      else if (act === 'new-round') newRound(selected);
      else if (act === 'close') dismissStart();
      else if (act === 'tile-more') {
        tileMore = !tileMore;
        renderStart();
      }
      else if (act === 'launch') {
        store = { ...store, showAtLaunch: !store.showAtLaunch };
        save();
        renderStart();
      }
    });

    quickDlg.addEventListener('click', (ev) => {
      if (ev.target === quickDlg) { closeQuick(); return; } // the dimmed area beside the panel
      const button = ev.target.closest('button');
      if (!button) return;
      const { chip, act } = button.dataset;
      if (chip) toggle(current, chip);
      else if (act === 'save') saveDefault(current);
      else if (act === 'home') openStart();
      else if (act === 'done') closeQuick();
      else if (act === 'more') { showMore = !showMore; renderQuick(); }
    });

    // The logo is Home, and "Show / hide" sits with the other top-bar buttons.
    const brand = document.querySelector('.topbar .brand');
    if (brand) {
      brand.setAttribute('role', 'button');
      brand.setAttribute('tabindex', '0');
      brand.title = 'Home: what are you doing today? [H]';
      const sub = brand.querySelector('.brand-sub');
      if (sub) sub.textContent = 'HOME [H]';
      brand.addEventListener('click', () => openStart());
      brand.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openStart(); }
      });
    }
    const quickButton = (className) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `btn ${className}`;
      b.textContent = 'Show / hide [T]';
      b.title = 'Turn views, sound, voice, foam balls and replay on or off [T]';
      b.dataset.stQuick = '1';
      b.addEventListener('click', openQuick);
      return b;
    };
    $('btn-drills')?.before(quickButton('btn-sm btn-emerald st-topbar-btn'));
    // The presentation screen builds its own top bar the first time it opens.
    const overlay = $('present-overlay');
    if (overlay) {
      new MutationObserver(() => {
        const setupButton = $('pres-btn-setup');
        if (setupButton && !overlay.querySelector('[data-st-quick]')) setupButton.before(quickButton('btn-xs btn-emerald'));
      }).observe(overlay, { childList: true, subtree: true });
    }
  }

  // ---------------------------------------------------------------- following the app

  /** Never stand between a swing and its result. */
  function onShotWhileShown() {
    closeQuick();
  }

  /**
   * A real ball hit while the Start screen is up belongs to the highlighted tile. app.js calls this before it
   * handles the shot, so the screen the shot lands on is already the one on display.
   */
  function claimShot() {
    if (!ready || !startOpen()) return;
    const id = selected;
    const resume = id === current && !stale() && S.matchesUi(id, readUi());
    store = { ...store, lastActivity: id };
    save();
    closeStart();
    if (resume) {
      setPresentation(bigScreenWanted);
      return;
    }
    const setup = S.effectiveSetup(store, id, today());
    current = id;
    appliedDay = today();
    bigScreenWanted = setup.bigScreen;
    setPresentation(false); // the old activity's big screen must not take this ball too
    if (id !== 'kids' && kidsOpen()) $('btn-kids-zone')?.click();
    navigate(id);
    run(async () => {
      await apply(id, setup);
      setPresentation(bigScreenWanted);
    });
  }

  /** Launch-monitor shots arrive in the state; the snapshot says whether this one is new. */
  function claimSnapshot(next) {
    const id = ready ? S.arrivingShotId(next, seenShot, Date.now()) : null;
    if (!id) return;
    seenShot = id;
    claimShot();
    onShotWhileShown();
  }

  /** Game-only and Kids Zone shots arrive on their own channels. */
  function claimLiveShot(shot) {
    const id = shot?.id || shot?.ts;
    if (id && seenLive.has(id)) return;
    if (id) seenLive.add(id);
    if (S.isRealShot(shot)) claimShot();
  }

  /** Changes made with the app's other controls count as today's changes for the activity on screen. */
  function noteOtherChanges() {
    const before = lastReadings;
    lastReadings = readings();
    if (applying || startOpen()) return;
    const id = S.detectActivity(readUi(), current || store.lastActivity);
    const patch = S.externalChanges(before, lastReadings, id, { tv: presentationOpen() });
    if (!Object.keys(patch).length) return;
    store = S.setToday(store, id, patch, today());
    save();
  }

  /** The Settings dialog and the Kids Zone checkboxes are settings: what is set there stays set. */
  function keepExplicitSettings() {
    $('btn-save-settings')?.addEventListener('click', () => {
      if (!ready) return;
      // app.js has just sent the form; the snapshot still holds the old values.
      const now = readings();
      const picked = { impact: $('set-impact-sound').checked, chime: $('set-grade-chime').checked, voice: $('set-audio-caddie').checked };
      const patch = Object.fromEntries(Object.entries(picked).filter(([key, value]) => value !== now[key]));
      if (!Object.keys(patch).length) return;
      store = S.keepSwitches(store, patch, today());
      save();
    });
    document.addEventListener('change', (ev) => {
      const key = { 'kz-chk-sound': 'sound', 'kz-chk-voice': 'voice' }[ev.target?.id];
      if (!ready || !key || !ev.isTrusted) return; // apply() flips these boxes too
      store = S.keepSwitches(store, { [key]: ev.target.checked }, today(), ['kids']);
      save();
    });
  }

  function rememberSwitches() {
    const seeded = S.seedToggles(store, readings());
    if (seeded !== store) {
      store = seeded;
      save();
    }
  }

  function onState(next) {
    snap = next;
    if (!ready) return;
    rememberSwitches();
    // A companion that connects late gets today's replay choice applied once.
    if (!replaySeen && replayAvailable()) {
      replaySeen = true;
      if (current) {
        const want = S.effectiveSetup(store, current, today()).replay;
        if (typeof want === 'boolean' && S.ACTIVITY_BY_ID[current].toggles.includes('replay') && want !== (snap.replayStatus.mode === 'auto')) {
          run(() => api.setAutoReplay(want));
        }
      }
    }
    noteOtherChanges();
    render();
  }

  /** The presentation's Setup drawer was used: its views are this activity's default now. */
  function keepPresentation(cfg) {
    if (!ready) return;
    const id = S.detectActivity(readUi(), current || store.lastActivity);
    const setup = S.setupFromPresentation(cfg);
    const next = S.keepViews(store, id, setup, today());
    if (next === store) return;
    store = next;
    if (lastReadings) lastReadings = { ...lastReadings, ...setup };
    save();
  }

  window.ShotLabStartUi = { claimSnapshot, claimLiveShot, keepPresentation, isOpen: startOpen };

  async function init() {
    build();
    keepExplicitSettings();
    api.onState(onState);
    // Kids Zone and arcade shots arrive on their own channels.
    api.onKidsShot?.(onShotWhileShown);
    api.onGameLabShot?.(onShotWhileShown);

    const first = await api.getState();
    snap = snap || first;
    await new Promise((resolve) => setTimeout(resolve, 0)); // let app.js draw this first
    store = S.sanitizeStartState(snap.settings?.studio?.startScreen, { presentation: snap.settings?.studio?.presentation });
    const firstRun = !store.lastActivity && !store.today.date;
    ready = true;
    appliedDay = today();
    lastReadings = readings();
    rememberSwitches();
    // Foam balls already on at the very first run stays on for today.
    if (firstRun && snap.settings?.practiceMode === 'almost') {
      store = S.setToday(store, 'practice', { quiet: true }, today());
      save();
    }
    replaySeen = replayAvailable();
    seenShot = snap.currentShot?.id || null;

    if (!S.shouldShowAtLaunch(store, snap, Date.now())) return;
    openStart({ launch: true });
    // Set up the last-used activity behind the tiles, so a swing taken now lands where it should.
    await run(() => enter(selected, { present: false }));
    armRouting(); // the screen behind the tiles is set up now
    render();
  }

  document.addEventListener('DOMContentLoaded', () => {
    init().catch((err) => console.error('[ShotLab] start screen:', err));
  });
})();
