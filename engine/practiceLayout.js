/**
 * ShotLab — Canonical Practice Dashboard Layout & Goal Badge Formatting (UMD).
 * Shared by Electron Main (`main.js`) and Renderer (`renderer/app.js`) so
 * tile IDs, presets, sanitization, and non-redundant goal formatting never drift.
 */
(function (root) {
  'use strict';

  const PRACTICE_SECTION_DEFS = [
    { key: 'kpiStrip', label: 'Hero KPI Strip (Top Bar)' },
    { key: 'liveBoxes', label: '4 Broadcast Visualizers' },
    { key: 'coupledMatrix', label: 'Coupled Lab Matrix' },
    { key: 'scorecardGrid', label: 'Priority Metrics Grid' },
    { key: 'faultCoach', label: 'Root-Cause Fault Coach' },
    { key: 'shotTape', label: 'Session Shot Tape' },
  ];

  const LIVE_BOX_DEFS = [
    { key: 'box-shape', label: 'Shot Shape & 3D Flight' },
    { key: 'box-club', label: 'Club Auto-Detector' },
    { key: 'box-delivery', label: 'Release & Delivery 3D' },
    { key: 'box-strike', label: 'Clubface Strike Studio' },
  ];

  const COUPLED_CARD_DEFS = [
    { key: 'launchSpin', label: 'Launch × Spin' },
    { key: 'turfStrike', label: 'Turf × AoA × Smash' },
    { key: 'dplaneShape', label: 'Start Line × F2P' },
    { key: 'speedEfficiency', label: 'Speed × Potential' },
  ];

  const KPI_CARD_DEFS = [
    { key: 'carry', label: 'Carry' },
    { key: 'offline', label: 'Offline' },
    { key: 'smash', label: 'Smash Factor' },
    { key: 'ballSpeed', label: 'Ball Speed' },
    { key: 'sg', label: 'Strokes Gained' },
  ];

  const METRIC_TILE_DEFS = [
    { key: 'carry', label: 'Carry' },
    { key: 'offline', label: 'Offline' },
    { key: 'smash', label: 'Smash Factor' },
    { key: 'ballSpeed', label: 'Ball Speed' },
    { key: 'clubSpeed', label: 'Club Speed' },
    { key: 'aoa', label: 'Angle of Attack' },
    { key: 'path', label: 'Club Path' },
    { key: 'face', label: 'Face to Target' },
    { key: 'faceToPath', label: 'Face to Path' },
    { key: 'vla', label: 'Launch (VLA)' },
    { key: 'backSpin', label: 'Backspin' },
    { key: 'spinAxis', label: 'Spin Axis' },
    { key: 'hla', label: 'Start Line (HLA)' },
    { key: 'shaftLean', label: 'Est. Shaft Lean' },
    { key: 'descent', label: 'Descent Angle' },
  ];

  const DEFAULT_SECTIONS = {
    kpiStrip: true,
    liveBoxes: true,
    coupledMatrix: true,
    scorecardGrid: true,
    faultCoach: true,
    shotTape: true,
  };

  const DEFAULT_LIVE_ORDER = LIVE_BOX_DEFS.map((d) => d.key);
  const DEFAULT_COUPLED_ORDER = COUPLED_CARD_DEFS.map((d) => d.key);
  const DEFAULT_KPI_ORDER = KPI_CARD_DEFS.map((d) => d.key);
  const DEFAULT_METRIC_ORDER = METRIC_TILE_DEFS.map((d) => d.key);

  function defaultPracticeLayout() {
    return {
      sections: { ...DEFAULT_SECTIONS },
      liveOrder: [...DEFAULT_LIVE_ORDER],
      hiddenLive: [],
      coupledOrder: [...DEFAULT_COUPLED_ORDER],
      hiddenCoupled: [],
      kpiOrder: [...DEFAULT_KPI_ORDER],
      hiddenKpis: [],
      metricOrder: [...DEFAULT_METRIC_ORDER],
      hiddenMetrics: [],
    };
  }

  const DEFAULT_PRACTICE_LAYOUT = defaultPracticeLayout();

  const PRACTICE_LAYOUT_PRESETS = {
    full: defaultPracticeLayout(),
    clean: {
      sections: { kpiStrip: true, liveBoxes: true, coupledMatrix: true, scorecardGrid: true, faultCoach: false, shotTape: true },
      liveOrder: ['box-shape', 'box-strike', 'box-delivery', 'box-club'],
      hiddenLive: [],
      coupledOrder: ['launchSpin', 'turfStrike', 'dplaneShape', 'speedEfficiency'],
      hiddenCoupled: [],
      kpiOrder: ['carry', 'offline', 'smash', 'ballSpeed', 'sg'],
      hiddenKpis: [],
      metricOrder: ['carry', 'offline', 'smash', 'ballSpeed', 'aoa', 'path', 'faceToPath', 'backSpin', 'vla', 'hla', 'face', 'clubSpeed', 'spinAxis', 'shaftLean', 'descent'],
      hiddenMetrics: ['clubSpeed', 'face', 'vla', 'spinAxis', 'hla', 'shaftLean', 'descent'],
    },
    striking: {
      sections: { kpiStrip: true, liveBoxes: true, coupledMatrix: true, scorecardGrid: true, faultCoach: true, shotTape: true },
      liveOrder: ['box-strike', 'box-delivery', 'box-shape', 'box-club'],
      hiddenLive: [],
      coupledOrder: ['turfStrike', 'dplaneShape', 'launchSpin', 'speedEfficiency'],
      hiddenCoupled: [],
      kpiOrder: ['smash', 'offline', 'carry', 'ballSpeed', 'sg'],
      hiddenKpis: [],
      metricOrder: ['smash', 'aoa', 'path', 'face', 'faceToPath', 'shaftLean', 'hla', 'carry', 'offline', 'vla', 'backSpin', 'spinAxis', 'ballSpeed', 'clubSpeed', 'descent'],
      hiddenMetrics: ['ballSpeed', 'clubSpeed', 'descent'],
    },
    launch: {
      sections: { kpiStrip: true, liveBoxes: true, coupledMatrix: true, scorecardGrid: true, faultCoach: true, shotTape: true },
      liveOrder: ['box-shape', 'box-strike', 'box-club', 'box-delivery'],
      hiddenLive: [],
      coupledOrder: ['launchSpin', 'speedEfficiency', 'turfStrike', 'dplaneShape'],
      hiddenCoupled: [],
      kpiOrder: ['carry', 'ballSpeed', 'smash', 'offline', 'sg'],
      hiddenKpis: [],
      metricOrder: ['carry', 'ballSpeed', 'clubSpeed', 'smash', 'vla', 'backSpin', 'descent', 'spinAxis', 'offline', 'aoa', 'path', 'face', 'faceToPath', 'hla', 'shaftLean'],
      hiddenMetrics: ['face', 'faceToPath', 'shaftLean'],
    },
  };

  function isPlainObj(v) {
    return Boolean(v && typeof v === 'object' && !Array.isArray(v));
  }

  function sanitizeOrderedIds(raw, validList) {
    const validSet = new Set(validList);
    const out = [];
    const seen = new Set();
    if (Array.isArray(raw)) {
      for (const item of raw) {
        if (typeof item === 'string' && validSet.has(item) && !seen.has(item)) {
          seen.add(item);
          out.push(item);
        }
      }
    }
    for (const id of validList) {
      if (!seen.has(id)) out.push(id);
    }
    return out;
  }

  function sanitizeHiddenIds(raw, validList) {
    const validSet = new Set(validList);
    const out = [];
    const seen = new Set();
    if (Array.isArray(raw)) {
      for (const item of raw) {
        if (typeof item === 'string' && validSet.has(item) && !seen.has(item)) {
          seen.add(item);
          out.push(item);
        }
      }
    }
    return out;
  }

  function sanitizePracticeLayout(patch, prev) {
    const defaults = defaultPracticeLayout();
    const base = isPlainObj(prev) ? prev : defaults;
    const p = isPlainObj(patch) ? patch : {};
    const prevSec = isPlainObj(base.sections) ? base.sections : defaults.sections;
    const patchSec = isPlainObj(p.sections) ? p.sections : {};
    const sections = {};
    for (const def of PRACTICE_SECTION_DEFS) {
      const k = def.key;
      const pVal = Object.hasOwn(patchSec, k) ? patchSec[k] : undefined;
      const bVal = Object.hasOwn(prevSec, k) ? prevSec[k] : undefined;
      sections[k] = typeof pVal === 'boolean'
        ? pVal
        : (typeof bVal === 'boolean' ? bVal : DEFAULT_SECTIONS[k]);
    }
    const pickArr = (key) => (Object.hasOwn(p, key) && Array.isArray(p[key]) ? p[key] : (Object.hasOwn(base, key) && Array.isArray(base[key]) ? base[key] : defaults[key]));
    return {
      sections,
      liveOrder: sanitizeOrderedIds(pickArr('liveOrder'), DEFAULT_LIVE_ORDER),
      hiddenLive: sanitizeHiddenIds(pickArr('hiddenLive'), DEFAULT_LIVE_ORDER),
      coupledOrder: sanitizeOrderedIds(pickArr('coupledOrder'), DEFAULT_COUPLED_ORDER),
      hiddenCoupled: sanitizeHiddenIds(pickArr('hiddenCoupled'), DEFAULT_COUPLED_ORDER),
      kpiOrder: sanitizeOrderedIds(pickArr('kpiOrder'), DEFAULT_KPI_ORDER),
      hiddenKpis: sanitizeHiddenIds(pickArr('hiddenKpis'), DEFAULT_KPI_ORDER),
      metricOrder: sanitizeOrderedIds(pickArr('metricOrder'), DEFAULT_METRIC_ORDER),
      hiddenMetrics: sanitizeHiddenIds(pickArr('hiddenMetrics'), DEFAULT_METRIC_ORDER),
    };
  }

  function reorderKeys(orderArr, draggedKey, targetKey, placeAfter = false) {
    if (!Array.isArray(orderArr) || !draggedKey || !targetKey || draggedKey === targetKey) {
      return Array.isArray(orderArr) ? orderArr.slice() : [];
    }
    const list = orderArr.filter((k) => k !== draggedKey);
    const targetIdx = list.indexOf(targetKey);
    if (targetIdx < 0) return orderArr.slice();
    list.splice(placeAfter ? targetIdx + 1 : targetIdx, 0, draggedKey);
    return list;
  }

  function moveKeyByStep(orderArr, key, delta) {
    if (!Array.isArray(orderArr)) return [];
    const idx = orderArr.indexOf(key);
    if (idx < 0) return orderArr.slice();
    const nextIdx = Math.max(0, Math.min(orderArr.length - 1, idx + delta));
    if (nextIdx === idx) return orderArr.slice();
    const copy = orderArr.slice();
    copy.splice(idx, 1);
    copy.splice(nextIdx, 0, key);
    return copy;
  }

  // Numeric-delta keys prefer unit-labeled goalDelta; directional/contextual keys prefer qualitative delta
  const NUMERIC_DELTA_KEYS = new Set(['smash', 'ballSpeed', 'clubSpeed', 'aoa', 'vla', 'backSpin']);

  function formatMetricGoalPill(c) {
    if (!c) return '';
    if (typeof c.goal === 'string') {
      const g = c.goal.trim();
      if (!g || g === '—') return '';
      return g;
    }
    if (c.source === 'foam_na') return 'Foam N/A';
    if (c.source === 'missing') return 'No Read';
    if (c.target && c.target !== '—') {
      return /^Goal\b|Foam N\/A|No Read|Flighted|Partial|Recovery/i.test(c.target) ? c.target : `Goal ${c.target}`;
    }
    return '';
  }

  function formatMetricFootLeft(c, goalPill) {
    if (!c) return '';
    if (c.source === 'foam_na') return 'Quiet mode';
    if (c.source === 'missing') {
      return c.target === 'no club read' ? 'no club read' : 'Not measured';
    }
    const rawVal = `${c.value || ''}${c.unit ? ` ${c.unit}` : ''}`.trim();
    const candidates = NUMERIC_DELTA_KEYS.has(c.key)
      ? [c.goalDelta, c.delta]
      : [c.delta, c.goalDelta];
    for (const cand of candidates) {
      if (!cand) continue;
      const trimmed = String(cand).trim();
      if (!trimmed || trimmed === '—' || trimmed === goalPill || trimmed === rawVal || trimmed === c.value) continue;
      return trimmed;
    }
    if (c.target && c.target !== '—' && c.target !== goalPill && `Goal ${c.target}` !== goalPill) {
      return c.target;
    }
    return '';
  }

  const api = {
    PRACTICE_SECTION_DEFS,
    LIVE_BOX_DEFS,
    COUPLED_CARD_DEFS,
    KPI_CARD_DEFS,
    METRIC_TILE_DEFS,
    DEFAULT_PRACTICE_LAYOUT,
    PRACTICE_LAYOUT_PRESETS,
    defaultPracticeLayout,
    sanitizePracticeLayout,
    reorderKeys,
    moveKeyByStep,
    formatMetricGoalPill,
    formatMetricFootLeft,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (typeof root !== 'undefined' && root) {
    root.ShotLabPracticeLayout = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
