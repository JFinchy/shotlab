/**
 * Kids Zone 3D: easing and a small act timeline (pure; no DOM, no Three.js).
 *
 * A shot is animated as an "act": timed callbacks and tweens. When another shot arrives before the act is
 * over, `flush()` runs what is left at once, in order, so no state change from an earlier shot is ever lost.
 */
(function (root) {
  'use strict';

  const clamp01 = (u) => (u < 0 ? 0 : u > 1 ? 1 : u);

  const Ease = {
    linear: (u) => u,
    inQuad: (u) => u * u,
    outQuad: (u) => 1 - (1 - u) * (1 - u),
    inOut: (u) => (u < 0.5 ? 4 * u * u * u : 1 - ((-2 * u + 2) ** 3) / 2),
    outCubic: (u) => 1 - (1 - u) ** 3,
    inCubic: (u) => u * u * u,
    outBack: (u) => 1 + 2.70158 * (u - 1) ** 3 + 1.70158 * (u - 1) ** 2,
    outElastic: (u) => (u <= 0 ? 0 : u >= 1 ? 1 : 2 ** (-10 * u) * Math.sin((u * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
    outBounce: (u) => {
      const n = 7.5625;
      const d = 2.75;
      if (u < 1 / d) return n * u * u;
      if (u < 2 / d) { const v = u - 1.5 / d; return n * v * v + 0.75; }
      if (u < 2.5 / d) { const v = u - 2.25 / d; return n * v * v + 0.9375; }
      const v = u - 2.625 / d;
      return n * v * v + 0.984375;
    },
    /** 0 -> 1 -> 0 */
    hump: (u) => Math.sin(Math.PI * clamp01(u)),
  };

  /** Critically damped spring toward a target; returns the new [value, velocity]. Stable for large dt. */
  function spring(value, vel, target, stiffness, dt) {
    const w = Math.sqrt(Math.max(0.0001, stiffness));
    const x = value - target;
    const e = Math.exp(-w * dt);
    const t = (vel + w * x) * dt;
    return [target + (x + t) * e, (vel - w * t) * e];
  }

  class Timeline {
    constructor() {
      this.time = 0;
      this.items = [];
      this.seq = 0;
      this.flushing = false;
    }

    /** Run `fn({ flushing })` once at time `t`. */
    at(t, fn) {
      this.items.push({ start: Math.max(0, t), dur: 0, fn, done: false, n: this.seq++ });
      return this;
    }

    /** Call `fn(u)` (0..1, eased) every update from `start` for `dur` seconds; always ends with u = 1. */
    tween(start, dur, fn, ease = Ease.linear) {
      this.items.push({ start: Math.max(0, start), dur: Math.max(0.0001, dur), fn, ease, done: false, n: this.seq++ });
      return this;
    }

    get duration() {
      return this.items.reduce((m, i) => Math.max(m, i.start + i.dur), 0);
    }

    get done() {
      return this.items.every((i) => i.done);
    }

    _ordered() {
      return this.items.slice().sort((a, b) => (a.start - b.start) || (a.n - b.n));
    }

    _run(item, time) {
      if (item.dur === 0) {
        item.done = true;
        item.fn({ flushing: this.flushing });
        return;
      }
      const u = clamp01((time - item.start) / item.dur);
      if (u >= 1) item.done = true;
      item.fn(item.ease(u), { flushing: this.flushing });
    }

    update(dt) {
      this.time += Math.max(0, dt);
      // Items added by a callback are picked up in the same update when already due.
      for (let guard = 0; guard < 4; guard += 1) {
        const due = this._ordered().filter((i) => !i.done && i.start <= this.time && !i.seenAt);
        if (!due.length) break;
        due.forEach((i) => { i.seenAt = true; this._run(i, this.time); });
      }
      this.items.forEach((i) => { i.seenAt = false; });
      return this.done;
    }

    /** Finish everything now, in time order. */
    flush() {
      this.flushing = true;
      for (let guard = 0; guard < 8; guard += 1) {
        const left = this._ordered().filter((i) => !i.done);
        if (!left.length) break;
        left.forEach((i) => { if (!i.done) this._run(i, i.start + i.dur); });
      }
      this.flushing = false;
    }
  }

  /**
   * Acts in flight. Starting a new act first finishes the running ones, unless both are `concurrent`
   * (independent effects such as fireworks).
   */
  class Acts {
    constructor() { this.list = []; }

    start({ concurrent = false } = {}) {
      this.list = this.list.filter((a) => {
        if (concurrent && a.concurrent) return true;
        a.timeline.flush();
        return false;
      });
      const act = { timeline: new Timeline(), concurrent };
      this.list.push(act);
      return act.timeline;
    }

    update(dt) {
      this.list.slice().forEach((a) => a.timeline.update(dt));
      this.list = this.list.filter((a) => !a.timeline.done);
    }

    flush() {
      this.list.forEach((a) => a.timeline.flush());
      this.list = [];
    }

    clear() { this.list = []; }

    get busy() { return this.list.length > 0; }
  }

  const api = { Ease, spring, clamp01, Timeline, Acts };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ShotLabKids3DTimeline = api;
})(typeof window !== 'undefined' ? window : globalThis);
