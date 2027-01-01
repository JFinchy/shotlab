/**
 * Kids Zone 3D: how much to draw (pure). The simulator shares the GPU, so when frames keep arriving late
 * the view steps down and stays there; the last step also halves the frame rate and drops shadows.
 */
(function (root) {
  'use strict';

  const LEVELS = [
    { scale: 1, msaa: 4, fps: 60, shadows: true, particles: 1 },
    { scale: 0.82, msaa: 2, fps: 60, shadows: true, particles: 0.75 },
    { scale: 0.67, msaa: 0, fps: 30, shadows: false, particles: 0.45 },
  ];
  /** This many late frames (good ones pay back a quarter each) before stepping down. */
  const PATIENCE = 150;

  /**
   * @param {{level:number, late:number}} state
   * @param {number} used seconds since the last drawn frame
   * @param {number} step seconds the frame cap allows for
   */
  function judge(state, used, step) {
    const late = used > step + 0.0055 ? state.late + 1 : Math.max(0, state.late - 0.25);
    if (late > PATIENCE && state.level < LEVELS.length - 1) return { level: state.level + 1, late: 0 };
    return { level: state.level, late };
  }

  const api = { LEVELS, PATIENCE, judge };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ShotLabKids3DQuality = api;
})(typeof window !== 'undefined' ? window : globalThis);
