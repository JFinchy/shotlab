/**
 * Leaving Kids Zone takes a press-and-hold (X, Esc or K), with a ring that fills while held, so a child's tap
 * does not close the game. Exposes `window.ShotLabHold` (UMD; the timing part is pure).
 */
(function (root) {
  'use strict';

  const HOLD_MS = 1000;
  const HINT_MS = 1500;

  /** `start(source)` begins a hold; only that source's `cancel` (or a bare `cancel()`) ends it early. */
  function createHold({ ms = HOLD_MS, onDone, onChange = () => {}, setTimer = (fn, t) => setTimeout(fn, t), clearTimer = (id) => clearTimeout(id) }) {
    let timer = null;
    let holder = null;
    const stop = (state) => {
      clearTimer(timer);
      timer = null;
      holder = null;
      onChange(state);
    };
    return {
      start(source) {
        if (timer !== null) return;
        holder = source;
        timer = setTimer(() => { stop(null); onDone(); }, ms);
        onChange('holding');
      },
      cancel(source) {
        if (timer === null || (source !== undefined && source !== holder)) return;
        stop('hint');
      },
      get holding() { return timer !== null; },
    };
  }

  function ring(doc) {
    const NS = 'http://www.w3.org/2000/svg';
    const box = doc.createElement('div');
    box.className = 'hold-exit';
    box.setAttribute('role', 'status');
    const svg = doc.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    for (const cls of ['hold-exit-track', 'hold-exit-fill']) {
      const circle = doc.createElementNS(NS, 'circle');
      circle.setAttribute('class', cls);
      circle.setAttribute('cx', '50');
      circle.setAttribute('cy', '50');
      circle.setAttribute('r', '42');
      svg.appendChild(circle);
    }
    const label = doc.createElement('span');
    label.textContent = 'Hold to leave';
    box.append(svg, label);
    doc.body.appendChild(box);
    let hide = 0;
    return (state) => {
      clearTimeout(hide);
      box.classList.remove('holding', 'hint');
      if (!state) return;
      void box.offsetWidth; // restart the fill
      box.classList.add(state);
      if (state === 'hint') hide = setTimeout(() => box.classList.remove('hint'), HINT_MS);
    };
  }

  /** The page's exit hold: `bind(button)` for the X buttons, `key(ev)` from a keydown handler. */
  function install(onDone) {
    let paint = null;
    const hold = createHold({ onDone, onChange: (state) => { paint = paint || ring(document); paint(state); } });
    const keySource = (ev) => `key:${String(ev.key).toLowerCase()}`;
    // Released anywhere (the button may have been redrawn under the finger), or the window lost focus.
    window.addEventListener('keyup', (ev) => hold.cancel(keySource(ev)), true);
    window.addEventListener('pointerup', () => hold.cancel('pointer'), true);
    window.addEventListener('pointercancel', () => hold.cancel('pointer'), true);
    window.addEventListener('blur', () => hold.cancel());
    const key = (ev) => {
      if (!ev.repeat) hold.start(keySource(ev));
    };
    return {
      key,
      cancel: () => hold.cancel(),
      bind(button) {
        button.addEventListener('pointerdown', (ev) => { if (!ev.button) hold.start('pointer'); });
        button.addEventListener('pointerleave', () => hold.cancel('pointer'));
        button.addEventListener('contextmenu', (ev) => ev.preventDefault()); // a long touch is the hold itself
        button.addEventListener('keydown', (ev) => {
          if (ev.key !== 'Enter' && ev.key !== ' ') return;
          ev.preventDefault();
          ev.stopPropagation(); // Space is also the parent's "nice hit"
          key(ev);
        });
      },
    };
  }

  const api = { HOLD_MS, createHold, install };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ShotLabHold = api;
})(typeof window !== 'undefined' ? window : globalThis);
