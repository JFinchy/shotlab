'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const Pres = require('../renderer/presentationMode');

test('presentationMode.js exports canonical slide catalog, presets, sanitization & split deck resolution', () => {
  assert.ok(Array.isArray(Pres.PRESENTATION_SLIDES) && Pres.PRESENTATION_SLIDES.length >= 10);
  const ids = new Set(Pres.PRESENTATION_SLIDES.map((s) => s.id));
  for (const req of ['game_3d', 'range_3d', 'swing_video', 'hero_kpis', 'clubface_3d', 'delivery_3d', 'dispersion']) {
    assert.ok(ids.has(req), `Expected slide ${req}`);
  }
  for (const [key, preset] of Object.entries(Pres.PRESENTATION_PRESETS)) {
    assert.ok(preset.slides.length >= 3, `Preset ${key} must include slides`);
    for (const sid of preset.slides) {
      assert.ok(ids.has(sid), `Preset ${key} references unknown slide ${sid}`);
    }
  }

  // Sanitization clamping, invalid ID stripping & minimum 1 slide fallback
  const san = Pres.sanitizePresentationConfig({
    enabledSlides: ['game_3d', 'bogus_slide', 'game_3d', 'clubface_3d'],
    layoutMode: 'split',
    anchorSlide: 'game_3d',
    dwellSec: 999,
    triggerMode: 'timer',
    videoLoops: 0,
    transition: 'slide',
    skipEmptyVideo: false,
    pauseOnInteract: false,
  });
  assert.deepStrictEqual(san.enabledSlides, ['game_3d', 'clubface_3d']);
  assert.equal(san.layoutMode, 'split');
  assert.equal(san.dwellSec, 60);
  assert.equal(san.videoLoops, 1);
  assert.equal(san.triggerMode, 'timer');
  assert.equal(san.transition, 'slide');
  assert.equal(san.skipEmptyVideo, false);
  assert.equal(san.pauseOnInteract, false);

  const fallback = Pres.sanitizePresentationConfig({ enabledSlides: ['invalid_only'], layoutMode: 'nope' });
  assert.deepStrictEqual(fallback.enabledSlides, Pres.DEFAULT_PRESENTATION_CONFIG.enabledSlides);
  assert.equal(fallback.layoutMode, 'full');

  // resolveDeck removes anchorSlide from rotatingSlides in split mode
  const splitDeck = Pres.resolveDeck({
    enabledSlides: ['game_3d', 'clubface_3d', 'swing_video'],
    layoutMode: 'split',
    anchorSlide: 'game_3d',
  });
  assert.equal(splitDeck.layoutMode, 'split');
  assert.equal(splitDeck.anchorSlide, 'game_3d');
  assert.deepStrictEqual(splitDeck.rotatingSlides, ['clubface_3d', 'swing_video']);

  // resolveDeck falls back to full mode when only anchorSlide is checked
  const degenerateSplit = Pres.resolveDeck({
    enabledSlides: ['game_3d'],
    layoutMode: 'split',
    anchorSlide: 'game_3d',
  });
  assert.equal(degenerateSplit.layoutMode, 'full');
  assert.equal(degenerateSplit.anchorSlide, null);
  assert.deepStrictEqual(degenerateSplit.rotatingSlides, ['game_3d']);
});

test('main.js sanitizeStudioState persists Presentation Mode settings safely', () => {
  const mainSrc = fs.readFileSync(path.join(ROOT, 'main.js'), 'utf8');
  const sanMatch = mainSrc.match(/const VALID_MAT_TYPES[\s\S]+?\nconst runtime = \{/);
  assert.ok(sanMatch);
  const vmCtx = vm.createContext({ Date, Math, Number, String, Boolean, Array, Object, Set });
  vm.runInContext(
    `${sanMatch[0].replace(/\nconst runtime = \{$/, '\n')}\n` +
    'globalThis.__api = { defaultStudioState, sanitizeStudioState };',
    vmCtx
  );
  const { defaultStudioState, sanitizeStudioState } = vmCtx.__api;
  const def = defaultStudioState();
  assert.ok(def.presentation && Array.isArray(def.presentation.enabledSlides));

  const next = sanitizeStudioState({
    presentation: {
      enabledSlides: ['game_3d', 'hero_kpis', 'bad_id'],
      layoutMode: 'split',
      anchorSlide: 'game_3d',
      dwellSec: 12,
      triggerMode: 'timer',
      videoLoops: 3,
      transition: 'slide',
    },
  }, def);
  assert.deepEqual([...next.presentation.enabledSlides], ['game_3d', 'hero_kpis']);
  assert.equal(next.presentation.layoutMode, 'split');
  assert.equal(next.presentation.dwellSec, 12);
  assert.equal(next.presentation.triggerMode, 'timer');
  assert.equal(next.presentation.videoLoops, 3);
  assert.equal(next.presentation.transition, 'slide');

  // Unrelated patch keeps prior presentation config intact
  const kept = sanitizeStudioState({ matType: 'divot' }, next);
  assert.deepEqual([...kept.presentation.enabledSlides], ['game_3d', 'hero_kpis']);
  assert.equal(kept.presentation.layoutMode, 'split');
});

test('Presentation Mode UI markup, CSP, script order, and gameLabController hooks are wired', () => {
  const html = fs.readFileSync(path.join(ROOT, 'renderer', 'index.html'), 'utf8');
  const glCtrl = fs.readFileSync(path.join(ROOT, 'renderer', 'gameLabController.js'), 'utf8');
  const presJs = fs.readFileSync(path.join(ROOT, 'renderer', 'presentationMode.js'), 'utf8');

  const scriptTags = [...html.matchAll(/<script\b([^>]*)>/gi)];
  for (const m of scriptTags) {
    assert.ok(/\bsrc\s*=/i.test(m[1]), `Found inline <script> without src: ${m[0]}`);
  }
  assert.equal(/\son[a-z]+\s*=/i.test(html), false, 'Found inline on* handler in index.html');
  assert.equal(/<[^>]*\son(click|change|input|load|submit)\s*=/i.test(presJs), false, 'Found inline HTML on* attribute in presentationMode.js');

  assert.ok(html.includes('id="btn-present-mode"'));
  assert.ok(html.includes('id="present-overlay"'));
  const presIdx = html.indexOf('<script src="presentationMode.js"></script>');
  const appIdx = html.indexOf('<script src="app.js"></script>');
  assert.ok(presIdx > 0 && appIdx > presIdx, 'presentationMode.js must load before app.js');

  assert.ok(glCtrl.includes('isFlightAnimating'));
  assert.ok(glCtrl.includes('forceResize'));
  assert.ok(glCtrl.includes('ensureLinksTrack'));
  assert.ok(glCtrl.includes('#present-overlay'));
  assert.ok(glCtrl.includes("presOv && presOv.classList && !presOv.classList.contains('hidden')"));

  // Regression: numOr must reject null/''/boolean instead of clamping 0 -> 4 or 1
  const cleanTypes = Pres.sanitizePresentationConfig({ dwellSec: null, videoLoops: '' });
  assert.equal(cleanTypes.dwellSec, Pres.DEFAULT_PRESENTATION_CONFIG.dwellSec);
  assert.equal(cleanTypes.videoLoops, Pres.DEFAULT_PRESENTATION_CONFIG.videoLoops);

  // Regression: putt_make deterministically sinks putts in golfGame.js
  const ggSrc = fs.readFileSync(path.join(ROOT, 'renderer', 'golfGame.js'), 'utf8');
  assert.ok(ggSrc.includes("quality !== 'good' && quality !== 'putt_make'"), 'golfGame.js must treat putt_make as a make');
});
