/**
 * Kids Zone sounds: every effect is a short list of synth layers, played through one soft bus. Works on any
 * Web Audio context (live or offline, so levels can be rendered and measured). No samples, no network.
 *
 * Layers:
 *   tone   { f, to, at, d, g, wave, a (attack), vib: [rate Hz, depth Hz] }
 *   noise  { f, to, at, d, g, filter, q, a, sparse (0..1: fraction of samples kept, for crackle) }
 */
(function (root) {
  'use strict';

  /** Nothing leaves the bus above this (about -7.5 dBFS): a garage speaker stays gentle. */
  const CEILING = 0.42;
  const KNEE = 0.28;

  const tone = (f, at, d, g, extra) => ({ kind: 'tone', f, at, d, g, wave: 'sine', ...extra });
  const noise = (f, at, d, g, extra) => ({ kind: 'noise', f, at, d, g, filter: 'bandpass', q: 0.9, ...extra });
  /** A struck bell: the note plus two quieter, shorter partials. */
  const bell = (f, at, d, g) => [
    tone(f, at, d, g, { a: 0.004 }),
    tone(f * 2.005, at, d * 0.6, g * 0.35, { a: 0.003 }),
    tone(f * 3.01, at, d * 0.3, g * 0.14, { a: 0.002 }),
  ];
  /** A toy trumpet: a round note with a little edge and a slow wobble. */
  const horn = (f, at, d, g) => [
    tone(f, at, d, g, { wave: 'triangle', a: 0.02, vib: [6, f * 0.006] }),
    tone(f * 1.004, at, d, g * 0.18, { wave: 'square', a: 0.03 }),
    tone(f / 2, at, d, g * 0.35, { a: 0.02 }),
  ];
  const knock = (f, at, g) => [
    tone(f, at, 0.09, g, { wave: 'triangle', to: f * 0.55, a: 0.002 }),
    noise(f * 2.2, at, 0.05, g * 1.2, { q: 1.6, a: 0.002 }),
  ];

  const NOTES = { c5: 523.25, e5: 659.25, g5: 783.99, c6: 1046.5, e6: 1318.51 };

  const SOUNDS = {
    hit: () => [noise(1700, 0, 0.07, 0.2, { a: 0.002 }), tone(240, 0, 0.13, 0.16, { wave: 'triangle', to: 520 }), tone(150, 0, 0.12, 0.14, { to: 70, a: 0.003 })],
    hitBig: () => [...SOUNDS.hit(), noise(900, 0.02, 0.3, 0.09, { to: 4200 }), ...bell(1318.51, 0.05, 0.35, 0.05)],
    fuel: () => [tone(520, 0, 0.12, 0.09, { to: 1040 }), tone(780, 0.08, 0.16, 0.08, { to: 1560 }), ...bell(1568, 0.16, 0.25, 0.04)],
    boing: () => [tone(190, 0, 0.36, 0.17, { to: 520, vib: [14, 40] }), tone(380, 0.02, 0.3, 0.05, { wave: 'triangle', to: 1040, vib: [14, 60] })],
    giggle: () => [0, 1, 2, 3].flatMap((i) => [tone(520 + i * 70, i * 0.11, 0.09, 0.1, { wave: 'triangle', to: 760 + i * 90, vib: [28, 25] })]),
    pop: () => [tone(700, 0, 0.08, 0.13, { to: 1500, a: 0.002 }), noise(2600, 0, 0.025, 0.08, { a: 0.001 })],
    roar: () => [tone(150, 0, 0.6, 0.09, { wave: 'sawtooth', to: 95, vib: [11, 18], a: 0.06 }), tone(300, 0.05, 0.5, 0.08, { wave: 'triangle', to: 170, vib: [11, 24] }), noise(500, 0, 0.5, 0.06, { filter: 'lowpass', to: 260, a: 0.1 })],
    cheer: () => [...bell(NOTES.c5, 0, 0.25, 0.08), ...bell(NOTES.e5, 0.1, 0.25, 0.08), ...bell(NOTES.g5, 0.2, 0.3, 0.08), ...bell(NOTES.c6, 0.3, 0.5, 0.09), noise(1300, 0.05, 0.8, 0.07, { q: 0.5, a: 0.25 })],
    chomp: () => [0, 0.17, 0.34].flatMap((at, i) => [tone(220 - i * 12, at, 0.1, 0.09, { wave: 'square', to: 85, a: 0.003 }), noise(900 + i * 150, at, 0.07, 0.16, { a: 0.002 })]),
    burp: () => [tone(140, 0, 0.55, 0.1, { wave: 'sawtooth', to: 72, vib: [31, 22], a: 0.03 }), tone(96, 0.08, 0.45, 0.12, { wave: 'triangle', to: 58, vib: [31, 14] })],
    rumble: () => [tone(70, 0, 1.2, 0.16, { wave: 'triangle', to: 190, a: 0.25, vib: [19, 7] }), noise(320, 0, 1.25, 0.2, { filter: 'lowpass', to: 1100, a: 0.4 }), noise(2400, 0.4, 0.9, 0.04, { a: 0.3, to: 4500 })],
    roll: () => [tone(95, 0, 0.95, 0.11, { wave: 'triangle', to: 135, vib: [13, 12], a: 0.15 }), noise(280, 0, 0.95, 0.13, { filter: 'lowpass', to: 520, a: 0.2 })],
    // Knocks spread over half a second, like the pins going over one after another.
    pins: () => [...knock(1150, 0, 0.13), ...knock(860, 0.08, 0.11), ...knock(1380, 0.13, 0.09), ...knock(980, 0.21, 0.08), ...knock(760, 0.3, 0.07), ...knock(1220, 0.4, 0.05), noise(2200, 0, 0.24, 0.12, { a: 0.002 }), tone(180, 0, 0.14, 0.12, { to: 80, a: 0.003 })],
    whistle: () => [tone(500, 0, 0.62, 0.06, { to: 1500, vib: [12, 22], a: 0.05 }), noise(3000, 0, 0.62, 0.025, { to: 5200, q: 2, a: 0.2 })],
    boom: () => [tone(150, 0, 0.3, 0.17, { wave: 'triangle', to: 55, a: 0.006 }), noise(900, 0, 0.35, 0.16, { filter: 'lowpass', to: 180 }), noise(3600, 0.22, 0.5, 0.2, { sparse: 0.03, q: 0.6, a: 0.05 })],
    boomBig: () => [tone(120, 0, 0.48, 0.2, { wave: 'triangle', to: 42, a: 0.008 }), noise(1100, 0, 0.55, 0.19, { filter: 'lowpass', to: 150 }), noise(4000, 0.22, 0.85, 0.24, { sparse: 0.035, q: 0.6, a: 0.06 }), ...bell(NOTES.c6, 0.2, 0.6, 0.03)],
    ding: () => bell(1320, 0, 0.22, 0.08),
    whoosh: () => [tone(220, 0, 0.34, 0.1, { to: 880, a: 0.05 }), noise(500, 0, 0.36, 0.1, { to: 2800, a: 0.1 })],
    chime: ({ stars = 2 } = {}) => [NOTES.c5, NOTES.e5, NOTES.g5, NOTES.c6].slice(0, Math.max(1, Math.min(3, Math.round(stars) || 1)) + 1).flatMap((f, i) => bell(f, i * 0.09, 0.32, 0.1)),
    fanfare: () => [...horn(NOTES.c5, 0, 0.16, 0.1), ...horn(NOTES.e5, 0.13, 0.16, 0.1), ...horn(NOTES.g5, 0.26, 0.16, 0.1), ...horn(NOTES.c6, 0.4, 0.26, 0.11), ...horn(NOTES.e6, 0.62, 0.55, 0.09), ...bell(NOTES.c6, 0.62, 0.8, 0.05)],
    firework: ({ size = 2 } = {}) => {
      const sz = Math.max(1, Math.min(3, Math.round(size) || 2));
      return [tone(300, 0, 0.3, 0.06, { to: 1100, vib: [12, 20] }), ...SOUNDS[sz === 3 ? 'boomBig' : 'boom']().map((l) => ({ ...l, at: l.at + 0.3, g: l.g * (0.7 + sz * 0.1) }))];
    },
  };

  const recipe = (name, options) => (Object.prototype.hasOwnProperty.call(SOUNDS, name) ? SOUNDS[name](options) : null);
  const length = (layers) => layers.reduce((m, l) => Math.max(m, l.at + l.d), 0);

  /** Straight up to the knee, then bending into the ceiling. */
  function ceilingCurve(n = 2049) {
    const curve = new Float32Array(n);
    const soft = CEILING - KNEE;
    for (let i = 0; i < n; i += 1) {
      const x = (i / (n - 1)) * 2 - 1;
      const a = Math.abs(x);
      curve[i] = Math.sign(x) * (a <= KNEE ? a : KNEE + soft * Math.tanh((a - KNEE) / soft));
    }
    return curve;
  }

  const buses = new WeakMap();
  /** One bus per context: takes the fizz off the top, then holds the level under the ceiling. */
  function busFor(ctx) {
    let input = buses.get(ctx);
    if (input) return input;
    input = ctx.createGain();
    const soften = ctx.createBiquadFilter();
    soften.type = 'lowpass';
    soften.frequency.value = 6500;
    soften.Q.value = 0.5;
    const limit = ctx.createWaveShaper();
    limit.curve = ceilingCurve();
    input.connect(soften);
    soften.connect(limit);
    limit.connect(ctx.destination);
    buses.set(ctx, input);
    return input;
  }

  function envelope(ctx, layer, start) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(layer.g, start + Math.min(layer.a || 0.01, layer.d * 0.5));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + layer.d);
    return gain;
  }

  function playTone(ctx, out, l, start) {
    const osc = ctx.createOscillator();
    osc.type = l.wave;
    osc.frequency.setValueAtTime(l.f, start);
    if (l.to) osc.frequency.exponentialRampToValueAtTime(l.to, start + l.d);
    if (l.vib) {
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = l.vib[0];
      depth.gain.value = l.vib[1];
      lfo.connect(depth);
      depth.connect(osc.frequency);
      lfo.start(start);
      lfo.stop(start + l.d + 0.02);
    }
    const gain = envelope(ctx, l, start);
    osc.connect(gain);
    gain.connect(out);
    osc.start(start);
    osc.stop(start + l.d + 0.02);
  }

  function playNoise(ctx, out, l, start, seed) {
    const rate = Number(ctx.sampleRate) || 44100;
    const len = Math.max(64, Math.floor(rate * l.d));
    const buf = ctx.createBuffer(1, len, rate);
    const data = buf.getChannelData(0);
    let s = (seed * 2654435761) >>> 0;
    const next = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    for (let i = 0; i < len;) {
      if (!l.sparse) { data[i] = next() * 2 - 1; i += 1; continue; }
      // Crackle: short grains with gaps between them.
      const grain = 90;
      const on = next() < l.sparse * 6;
      for (let k = 0; k < grain && i < len; k += 1, i += 1) data[i] = on ? (next() * 2 - 1) * (1 - k / grain) : 0;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = l.filter;
    filter.frequency.setValueAtTime(l.f, start);
    if (l.to) filter.frequency.exponentialRampToValueAtTime(l.to, start + l.d);
    filter.Q.value = l.q;
    const gain = envelope(ctx, l, start);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(start);
  }

  /** Schedule a named effect on `ctx`. Returns false for an unknown name or if audio is unavailable. */
  function play(ctx, name, options) {
    const layers = ctx && recipe(name, options);
    if (!layers) return false;
    try {
      const out = busFor(ctx);
      const start = ctx.currentTime + 0.005;
      layers.forEach((l, i) => {
        if (l.kind === 'tone') playTone(ctx, out, l, start + l.at);
        else playNoise(ctx, out, l, start + l.at, i + 1);
      });
    } catch {
      return false; // never let a sound break the game
    }
    return true;
  }

  const api = { play, recipe, length, ceilingCurve, names: Object.keys(SOUNDS), CEILING };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ShotLabKidsSounds = api;
})(typeof window !== 'undefined' ? window : globalThis);
