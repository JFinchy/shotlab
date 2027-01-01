/**
 * ShotLab — Zero-Dependency Audio Caddie, Grade Chimes & Tour Tempo Metronome.
 * Uses Web Audio API (AudioContext) and Web Speech API (speechSynthesis).
 * Exposes `window.ShotLabAudio` in browser/Electron renderer (and module.exports in Node).
 */
(function (root) {
  'use strict';

  const TEMPO_PRESETS = {
    '24/8': {
      id: '24/8',
      label: '24/8 Tour (3:1)',
      ratio: '3:1',
      backswingMs: 800,
      downswingMs: 267,
      pauseMs: 1800,
    },
    '27/9': {
      id: '27/9',
      label: '27/9 Smooth (3:1)',
      ratio: '3:1',
      backswingMs: 900,
      downswingMs: 300,
      pauseMs: 1900,
    },
    '21/7': {
      id: '21/7',
      label: '21/7 Brisk (3:1)',
      ratio: '3:1',
      backswingMs: 700,
      downswingMs: 233,
      pauseMs: 1700,
    },
    '18/9': {
      id: '18/9',
      label: '18/9 Short Game (2:1)',
      ratio: '2:1',
      backswingMs: 600,
      downswingMs: 300,
      pauseMs: 1600,
    },
  };

  /**
   * Tempo sound sets: one sound per beat (takeaway, top, impact). `kind` picks the synth:
   *   tone  = pitched oscillator ping
   *   wood  = short pitched knock with a fast pitch drop (woodblock / clave feel)
   *   noise = filtered noise burst (stick / shaker click, pitch-free)
   */
  const TEMPO_SOUNDS = {
    tones: {
      id: 'tones', label: 'Tones (rising)',
      beats: [
        { kind: 'tone', freq: 440, type: 'triangle', gain: 0.14, dur: 0.065 },
        { kind: 'tone', freq: 660, type: 'triangle', gain: 0.16, dur: 0.065 },
        { kind: 'tone', freq: 988, type: 'triangle', gain: 0.20, dur: 0.065 },
      ],
    },
    woodblock: {
      id: 'woodblock', label: 'Woodblock',
      beats: [
        { kind: 'wood', freq: 900, gain: 0.30, dur: 0.05 },
        { kind: 'wood', freq: 1200, gain: 0.30, dur: 0.05 },
        { kind: 'wood', freq: 1600, gain: 0.36, dur: 0.06 },
      ],
    },
    click: {
      id: 'click', label: 'Click (sharp)',
      beats: [
        { kind: 'noise', freq: 2500, gain: 0.35, dur: 0.025 },
        { kind: 'noise', freq: 3500, gain: 0.35, dur: 0.025 },
        { kind: 'noise', freq: 5000, gain: 0.45, dur: 0.03 },
      ],
    },
    beep: {
      id: 'beep', label: 'Beep (classic)',
      beats: [
        { kind: 'tone', freq: 880, type: 'sine', gain: 0.14, dur: 0.08 },
        { kind: 'tone', freq: 880, type: 'sine', gain: 0.14, dur: 0.08 },
        { kind: 'tone', freq: 1320, type: 'sine', gain: 0.18, dur: 0.12 },
      ],
    },
    soft: {
      id: 'soft', label: 'Soft (low, late night)',
      beats: [
        { kind: 'tone', freq: 220, type: 'sine', gain: 0.10, dur: 0.12 },
        { kind: 'tone', freq: 277, type: 'sine', gain: 0.10, dur: 0.12 },
        { kind: 'tone', freq: 330, type: 'sine', gain: 0.13, dur: 0.14 },
      ],
    },
    swoosh: {
      id: 'swoosh', label: 'Swoosh (sweep up/down)',
      beats: [
        { kind: 'tone', freq: 300, endFreq: 600, type: 'sine', gain: 0.12, dur: 0.18 },
        { kind: 'tone', freq: 600, endFreq: 620, type: 'sine', gain: 0.10, dur: 0.05 },
        { kind: 'tone', freq: 1400, endFreq: 500, type: 'triangle', gain: 0.20, dur: 0.12 },
      ],
    },
  };

  /** Rest between swings. 0 = the preset's own short loop (non-stop). */
  const TEMPO_GAPS_SEC = [0, 3, 5, 8, 10, 15, 20, 30];
  const READY_CUE_LEAD_MS = 1000;    // quiet "get ready" tick this long before the takeaway beat
  const READY_CUE_MIN_GAP_SEC = 3;   // only when resting at least this long (non-stop loops need no warning)

  /**
   * Pure timing of one tempo cycle (ms from the takeaway beat), so it can be tested without audio.
   * gapSec 0 keeps the preset's pauseMs; otherwise the rest after impact is gapSec seconds.
   */
  function tempoCycleTimings(preset = '24/8', gapSec = 0) {
    const cfg = TEMPO_PRESETS[preset] || TEMPO_PRESETS['24/8'];
    const gap = Number(gapSec);
    const restMs = Number.isFinite(gap) && gap > 0 ? Math.min(gap, 120) * 1000 : cfg.pauseMs;
    const impact = cfg.backswingMs + cfg.downswingMs;
    const readyCue = Number.isFinite(gap) && gap >= READY_CUE_MIN_GAP_SEC;
    return {
      top: cfg.backswingMs,
      impact,
      next: impact + restMs,
      // Ready tick for the NEXT swing, scheduled within this cycle (null when non-stop).
      ready: readyCue ? impact + restMs - READY_CUE_LEAD_MS : null,
      restMs,
    };
  }

  const SPOKEN_CLUBS = {
    DR: 'Driver',
    '3W': '3 wood',
    '5W': '5 wood',
    '7W': '7 wood',
    '3H': '3 hybrid',
    '4H': '4 hybrid',
    '5H': '5 hybrid',
    '3I': '3 iron',
    '4I': '4 iron',
    '5I': '5 iron',
    '6I': '6 iron',
    '7I': '7 iron',
    '8I': '8 iron',
    '9I': '9 iron',
    PW: 'Pitching wedge',
    GW: 'Gap wedge',
    AW: 'Approach wedge',
    SW: 'Sand wedge',
    LW: 'Lob wedge',
    PT: 'Putter',
  };

  let audioCtx = null;
  let tempoRunning = false;
  let activeTempoPreset = '24/8';
  let tempoTimers = [];
  let tempoOptions = { sound: 'tones', gapSec: 0 };

  function getAudioContext() {
    if (typeof root === 'undefined') return null;
    const Ctor = root.AudioContext || root.webkitAudioContext;
    if (!Ctor) return null;
    if (!audioCtx) {
      try {
        audioCtx = new Ctor();
      } catch {
        return null;
      }
    }
    if (audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') {
      try {
        audioCtx.resume().catch(() => {});
      } catch {
        // ignore autoplay resume failures
      }
    }
    return audioCtx;
  }

  function scheduleTone(ctx, freq, startOffsetSec, durationSec, {
    type = 'sine',
    peakGain = 0.14,
    attackSec = 0.008,
    endFreq = null,
  } = {}) {
    if (!ctx) return;
    try {
      const now = ctx.currentTime + Math.max(0, startOffsetSec);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + durationSec);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peakGain, now + Math.min(attackSec, durationSec * 0.35));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // gracefully ignore audio scheduling failures
    }
  }

  /**
   * Play a subtle synthesized chime for shot grade ('green' | 'yellow' | 'red').
   */
  function playGradeChime(grade) {
    const ctx = getAudioContext();
    if (!ctx) return false;

    const g = String(grade || '').toLowerCase();
    if (g === 'green') {
      // Warm rising major fifth: C5 (523.25 Hz) -> G5 (783.99 Hz)
      scheduleTone(ctx, 523.25, 0, 0.17, { type: 'sine', peakGain: 0.13 });
      scheduleTone(ctx, 783.99, 0.11, 0.26, { type: 'triangle', peakGain: 0.12 });
      return true;
    }
    if (g === 'yellow') {
      // Single clean 440 Hz ping
      scheduleTone(ctx, 440, 0, 0.19, { type: 'sine', peakGain: 0.11 });
      return true;
    }
    if (g === 'red') {
      // Soft low descending 220 -> 185 Hz tone
      scheduleTone(ctx, 220, 0, 0.16, { type: 'sine', peakGain: 0.12 });
      scheduleTone(ctx, 185, 0.11, 0.24, { type: 'sine', peakGain: 0.11 });
      return true;
    }
    return false;
  }

  function spokenClubName(shot) {
    if (!shot) return 'Shot';
    const code = String(shot.activeClub || '').toUpperCase();
    if (SPOKEN_CLUBS[code]) return SPOKEN_CLUBS[code];
    return shot.activeClubLabel || shot.activeClub || 'Shot';
  }

  function cleanCue(text) {
    return String(text || '')
      .replace(/^Quiet Mode:\s*/i, '')
      .replace(/\s*\((ball-flight )?estimate\)/gi, '') // "No club read" is spoken separately
      .replace(/[±]/g, 'plus or minus ')
      .replace(/°/g, ' degrees')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/\.+$/, '');
  }

  /**
   * Build concise eyes-free spoken summary for a shot.
   */
  function buildShotSpeechText(shot, opts = {}) {
    if (shot?.isTap) return ''; // a tap has no faults to call
    if (!shot || typeof shot !== 'object') return '';
    const mode = opts.practiceMode || shot.practiceMode || 'real';
    const handedness = opts.handedness === 'LH' ? 'LH' : 'RH';
    const club = spokenClubName(shot);
    const m = shot.metrics || {};
    const fl = shot.flight || {};
    const sh = shot.shotShape || {};
    const del = shot.delivery || {};

    if (mode === 'almost') {
      const parts = [club];
      if (typeof m.hla === 'number' && Number.isFinite(m.hla)) {
        const absHla = Math.abs(m.hla);
        if (absHla < 0.3) {
          parts.push('Start line dead straight');
        } else {
          const dir = m.hla > 0 ? 'right' : 'left';
          parts.push(`Start line ${absHla.toFixed(1)} ${dir}`);
        }
      }
      if (typeof m.path === 'number' && Number.isFinite(m.path)) {
        const absPath = Math.abs(m.path);
        if (absPath < 0.4) {
          parts.push('Path neutral');
        } else {
          // For RH, +path is in-to-out; for LH, -path is in-to-out
          const inToOut = handedness === 'LH' ? m.path < 0 : m.path > 0;
          parts.push(`Path ${absPath.toFixed(1)} ${inToOut ? 'in to out' : 'out to in'}`);
        }
      }
      if (del.severity === 'green') {
        parts.push('Pure delivery');
      } else {
        const cue = cleanCue((del.cues && del.cues[0]) || del.name);
        if (cue) parts.push(cue);
      }
      return `${parts.join('. ')}.`;
    }

    if (shot.isShort) {
      // Chips and pitches: what it was, how far it carried and where it started. No smash or strike cue.
      const short = [club, cleanCue(del.name)];
      const yds = typeof m.effectiveCarry === 'number' && Number.isFinite(m.effectiveCarry) ? Math.round(m.effectiveCarry) : null;
      if (yds > 0) short.push(`${yds} yards`);
      if (typeof m.hla === 'number' && Number.isFinite(m.hla)) {
        short.push(Math.abs(m.hla) < 0.3 ? 'Start line straight' : `Start line ${Math.abs(m.hla).toFixed(1)} ${m.hla > 0 ? 'right' : 'left'}`);
      }
      return `${short.join('. ')}.`;
    }

    // Real-ball (or sore/recovery) callout
    const parts = [club];
    if (sh.name) {
      parts.push(cleanCue(sh.name));
    }

    const carry = typeof m.effectiveCarry === 'number' && Number.isFinite(m.effectiveCarry)
      ? m.effectiveCarry
      : (typeof fl.carryYds === 'number' && Number.isFinite(fl.carryYds) ? fl.carryYds : null);
    if (carry !== null && carry > 0) {
      parts.push(`${Math.round(carry)} yards`);
    }

    if (typeof m.smash === 'number' && Number.isFinite(m.smash) && m.smash > 0.5) {
      parts.push(`Smash ${m.smash.toFixed(2)}`);
    }
    if (shot.dataQuality && shot.dataQuality.clubRead === false) {
      parts.push('No club read'); // eyes-free cue to check the club sticker
    }

    if (del.severity === 'green') {
      const name = cleanCue(del.name) || 'Pure compression';
      parts.push(name);
    } else {
      const cue = cleanCue((del.cues && del.cues[0]) || del.name);
      if (cue) parts.push(cue);
    }

    return `${parts.join('. ')}.`;
  }

  /**
   * Cancel any queued or in-flight Web Speech utterances.
   */
  function stopSpeech() {
    if (typeof root === 'undefined' || !root.speechSynthesis) return;
    try {
      root.speechSynthesis.cancel();
    } catch {
      // ignore speech synthesis errors
    }
  }

  /**
   * Speak a concise eyes-free audio caddie callout via Web Speech API.
   * Cancels queued utterances first so callouts never back up.
   */
  function speakShot(shot, opts = {}) {
    if (typeof root === 'undefined' || !root.speechSynthesis || typeof root.SpeechSynthesisUtterance !== 'function') {
      return '';
    }
    const text = buildShotSpeechText(shot, opts);
    if (!text) return '';

    try {
      root.speechSynthesis.cancel();
      const utt = new root.SpeechSynthesisUtterance(text);
      utt.rate = typeof opts.rate === 'number' && Number.isFinite(opts.rate) ? opts.rate : 1.06;
      utt.pitch = typeof opts.pitch === 'number' && Number.isFinite(opts.pitch) ? opts.pitch : 1.0;
      utt.volume = typeof opts.volume === 'number' && Number.isFinite(opts.volume) ? opts.volume : 0.95;
      root.speechSynthesis.speak(utt);
    } catch {
      // gracefully ignore speech errors
    }
    return text;
  }

  function scheduleNoiseClick(ctx, centerFreq, durationSec, peakGain) {
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const len = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(centerFreq, now);
      filt.Q.setValueAtTime(4, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(peakGain, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
      src.connect(filt);
      filt.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + durationSec + 0.02);
    } catch {
      // ignore audio failures
    }
  }

  function playTempoSound(beat) {
    const ctx = getAudioContext();
    if (!ctx || !beat) return;
    if (beat.kind === 'noise') {
      scheduleNoiseClick(ctx, beat.freq, beat.dur, beat.gain);
    } else if (beat.kind === 'wood') {
      // Woody knock: fast attack, quick downward pitch drop, short decay.
      scheduleTone(ctx, beat.freq, 0, beat.dur, { type: 'sine', peakGain: beat.gain, attackSec: 0.001, endFreq: beat.freq * 0.6 });
      scheduleTone(ctx, beat.freq * 2.7, 0, beat.dur * 0.5, { type: 'sine', peakGain: beat.gain * 0.3, attackSec: 0.001 });
    } else {
      scheduleTone(ctx, beat.freq, 0, beat.dur, {
        type: beat.type || 'triangle', peakGain: beat.gain, attackSec: 0.003, endFreq: beat.endFreq || null,
      });
    }
  }

  function playTempoClick(freq, gain = 0.16) {
    playTempoSound({ kind: 'tone', freq, type: 'triangle', gain, dur: 0.065 });
  }

  function playReadyCue() {
    // Quiet, low, pitch-neutral tick: "next swing coming" without sounding like a tempo beat.
    playTempoSound({ kind: 'tone', freq: 330, type: 'sine', gain: 0.05, dur: 0.05 });
  }

  function clearTempoTimers() {
    for (const id of tempoTimers) {
      clearTimeout(id);
    }
    tempoTimers = [];
  }

  function stopTempo() {
    tempoRunning = false;
    clearTempoTimers();
  }

  function normalizeTempoOptions(opts = {}) {
    const sound = TEMPO_SOUNDS[opts.sound] ? opts.sound : tempoOptions.sound;
    const g = Number(opts.gapSec);
    const gapSec = Number.isFinite(g) && g >= 0 ? Math.min(g, 120) : tempoOptions.gapSec;
    return { sound: TEMPO_SOUNDS[sound] ? sound : 'tones', gapSec };
  }

  /** Change sound / rest between swings; applies from the next beat if the metronome is running. */
  function setTempoOptions(opts = {}) {
    tempoOptions = normalizeTempoOptions(opts);
    return { ...tempoOptions };
  }

  function getTempoOptions() {
    return { ...tempoOptions };
  }

  /**
   * Start the Tour Tempo 3-beat metronome: takeaway -> top of backswing -> impact, then rest.
   * opts.sound picks a TEMPO_SOUNDS set; opts.gapSec > 0 rests that many seconds between swings
   * (with a quiet ready tick 1 s before the next takeaway), 0 loops non-stop at the preset's pause.
   */
  function startTempo(preset = '24/8', onBeat = null, opts = null) {
    stopTempo();
    if (opts) setTempoOptions(opts);

    const key = TEMPO_PRESETS[preset] ? preset : '24/8';
    const cfg = TEMPO_PRESETS[key];
    activeTempoPreset = key;
    tempoRunning = true;

    const beat = (idx, name) => {
      if (!tempoRunning) return;
      const set = TEMPO_SOUNDS[tempoOptions.sound] || TEMPO_SOUNDS.tones;
      playTempoSound(set.beats[idx]);
      if (typeof onBeat === 'function') {
        try { onBeat(name, cfg); } catch {}
      }
    };

    const fireCycle = () => {
      if (!tempoRunning) return;
      clearTempoTimers();
      const t = tempoCycleTimings(key, tempoOptions.gapSec);  // re-read each cycle: live option changes apply

      beat(0, 'takeaway');
      const tTop = setTimeout(() => beat(1, 'top'), t.top);
      const tImpact = setTimeout(() => beat(2, 'impact'), t.impact);
      tempoTimers.push(tTop, tImpact);
      if (t.ready !== null) {
        tempoTimers.push(setTimeout(() => {
          if (!tempoRunning) return;
          playReadyCue();
          if (typeof onBeat === 'function') {
            try { onBeat('ready', cfg); } catch {}
          }
        }, t.ready));
      }
      tempoTimers.push(setTimeout(() => {
        if (!tempoRunning) return;
        fireCycle();
      }, t.next));
    };

    fireCycle();
    return cfg;
  }

  function isTempoRunning() {
    return tempoRunning;
  }

  function getTempoPreset() {
    return activeTempoPreset;
  }

  // ==================== BREATH & QUIET-EYE PACER ====================
  const BREATH_PROTOCOLS = {
    sigh: {
      id: 'sigh',
      label: 'Physiological Sigh (Down-Regulate)',
      forState: 'wired',
      cycles: 5,
      steps: [
        { phase: 'Inhale (Nose)', sec: 2.5, cue: 'Deep nasal inhale', freq: 261.6 },
        { phase: 'Top-Off Inhale', sec: 1.0, cue: 'Quick second sip of air', freq: 329.6 },
        { phase: 'Long Slow Exhale', sec: 6.0, cue: 'Slow sigh out through mouth', freq: 196.0 },
      ],
    },
    box: {
      id: 'box',
      label: 'Box Breathing 4-4-4-4 (Stabilize)',
      forState: 'scattered',
      cycles: 4,
      steps: [
        { phase: 'Inhale', sec: 4.0, cue: 'Steady nasal inhale', freq: 261.6 },
        { phase: 'Hold', sec: 4.0, cue: 'Soft shoulders, hold', freq: 329.6 },
        { phase: 'Exhale', sec: 4.0, cue: 'Smooth exhale', freq: 220.0 },
        { phase: 'Hold Empty', sec: 4.0, cue: 'Calm stillness', freq: 196.0 },
      ],
    },
    coherent: {
      id: 'coherent',
      label: 'Coherent Calm 5-5 (HRV Lock)',
      forState: 'locked',
      cycles: 5,
      steps: [
        { phase: 'Inhale', sec: 5.0, cue: 'Slow belly inhale', freq: 261.6 },
        { phase: 'Exhale', sec: 5.0, cue: 'Unclench jaw & hands', freq: 196.0 },
      ],
    },
    energize: {
      id: 'energize',
      label: 'Energize Prime (Up-Regulate)',
      forState: 'flat',
      cycles: 8,
      steps: [
        { phase: 'Crisp Inhale', sec: 1.5, cue: 'Sharp nasal inhale', freq: 349.2 },
        { phase: 'Passive Exhale', sec: 1.5, cue: 'Loose athletic release', freq: 261.6 },
      ],
    },
  };

  const MIND_TO_PROTOCOL = {
    wired: 'sigh',
    scattered: 'box',
    locked: 'coherent',
    flat: 'energize',
  };

  function protocolForMindState(mindState = 'locked') {
    const k = String(mindState || '').toLowerCase();
    const key = Object.hasOwn(MIND_TO_PROTOCOL, k) ? MIND_TO_PROTOCOL[k] : 'coherent';
    return BREATH_PROTOCOLS[key];
  }

  let breathRunning = false;
  let breathTimers = [];

  function clearBreathTimers() {
    for (const id of breathTimers) clearTimeout(id);
    breathTimers = [];
  }

  function stopBreathPacer(onTick = null) {
    const wasRunning = breathRunning;
    breathRunning = false;
    clearBreathTimers();
    if (wasRunning && typeof onTick === 'function') {
      try {
        onTick({ running: false, protocolId: null, cycle: 0, totalCycles: 0, stepIndex: 0, phase: 'Ready', cue: '', sec: 0, progress: 0 });
      } catch {}
    }
  }

  function isBreathPacerRunning() {
    return breathRunning;
  }

  function startBreathPacer(protocolId = 'sigh', onTick = null, opts = {}) {
    stopBreathPacer();
    const proto = (typeof protocolId === 'string' && Object.hasOwn(BREATH_PROTOCOLS, protocolId))
      ? BREATH_PROTOCOLS[protocolId]
      : BREATH_PROTOCOLS.sigh;
    const cycles = Math.max(1, Number(opts.cycles) || proto.cycles || 4);
    const useAudio = Boolean(opts.audio); // visual-only by default
    breathRunning = true;

    let cycle = 1;
    let stepIndex = 0;

    const runStep = () => {
      if (!breathRunning) return;
      clearBreathTimers();
      if (cycle > cycles) {
        breathRunning = false;
        if (useAudio) {
          const ctx = getAudioContext();
          if (ctx) scheduleTone(ctx, 523.25, 0, 0.22, { type: 'sine', peakGain: 0.08 });
        }
        if (typeof onTick === 'function') {
          try {
            onTick({ running: false, completed: true, protocolId: proto.id, cycle: cycles, totalCycles: cycles, stepIndex: 0, phase: 'Primed', cue: 'Mind centered — lock Quiet Eye & go', sec: 0, progress: 1 });
          } catch {}
        }
        return;
      }

      const step = proto.steps[stepIndex];
      if (useAudio) {
        const ctx = getAudioContext();
        if (ctx) scheduleTone(ctx, step.freq || 261.6, 0, 0.16, { type: 'sine', peakGain: 0.07 });
      }
      if (typeof onTick === 'function') {
        try {
          onTick({
            running: true,
            completed: false,
            protocolId: proto.id,
            cycle,
            totalCycles: cycles,
            stepIndex,
            phase: step.phase,
            cue: step.cue,
            sec: step.sec,
            progress: ((cycle - 1) * proto.steps.length + stepIndex) / (cycles * proto.steps.length),
          });
        } catch {}
      }

      breathTimers.push(setTimeout(() => {
        if (!breathRunning) return;
        stepIndex += 1;
        if (stepIndex >= proto.steps.length) {
          stepIndex = 0;
          cycle += 1;
        }
        runStep();
      }, Math.max(250, Math.round(step.sec * 1000))));
    };

    runStep();
    return proto;
  }

  // ==================== KIDS ZONE CHEERFUL AUDIO ====================
  function playKidsStarChime(stars = 1) {
    const ctx = getAudioContext();
    if (!ctx) return false;
    const count = Math.max(1, Math.min(3, Math.round(Number(stars) || 1)));
    const notes = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < count + 1; i += 1) {
      scheduleTone(ctx, notes[i] || 1046.5, i * 0.085, 0.22, { type: 'triangle', peakGain: 0.16 });
    }
    return true;
  }

  function playKidsFanfare() {
    const ctx = getAudioContext();
    if (!ctx) return false;
    const seq = [
      { f: 523.25, t: 0, d: 0.14 },
      { f: 659.25, t: 0.12, d: 0.14 },
      { f: 783.99, t: 0.24, d: 0.14 },
      { f: 1046.5, t: 0.36, d: 0.24 },
      { f: 1318.51, t: 0.56, d: 0.38 },
    ];
    for (const s of seq) {
      scheduleTone(ctx, s.f, s.t, s.d, { type: 'triangle', peakGain: 0.18 });
    }
    return true;
  }

  function playKidsWhoosh() {
    const ctx = getAudioContext();
    if (!ctx) return false;
    scheduleTone(ctx, 220, 0, 0.32, { type: 'sine', peakGain: 0.15, endFreq: 880 });
    return true;
  }

  /** Gentle firework: soft rising whoosh, a pop, then a short crackle. size 1 (small) .. 3 (big). */
  function playKidsFirework(size = 2) {
    const ctx = getAudioContext();
    if (!ctx) return false;
    const sz = Math.max(1, Math.min(3, Math.round(Number(size) || 2)));
    scheduleTone(ctx, 300, 0, 0.28, { type: 'sine', peakGain: 0.07, endFreq: 1100 });
    scheduleTone(ctx, 180 - sz * 20, 0.3, 0.16, { type: 'triangle', peakGain: 0.09 + sz * 0.015, endFreq: 70 });
    try {
      const len = Math.floor(ctx.sampleRate * 0.35);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let seed = 12345 + sz;
      for (let i = 0; i < len; i += 1) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const crackle = (seed % 97) < 3 ? 1 : 0;
        data[i] = ((seed / 4294967296) * 2 - 1) * crackle * (1 - i / len);
      }
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      src.buffer = buf;
      gain.gain.value = 0.12;
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(ctx.currentTime + 0.32);
    } catch {
      // ignore crackle failures; whoosh + pop already played
    }
    return true;
  }

  /** Short synth effects for the 3D Kids Zone. Everything stays soft; unknown names are ignored. */
  const KIDS_SFX = {
    hit: { tones: [[240, 0, 0.12, 'triangle', 0.18, 520]], noise: [[1800, 0, 0.06, 0.14]] },
    hitBig: { tones: [[180, 0, 0.18, 'triangle', 0.2, 640], [660, 0.03, 0.2, 'sine', 0.1, 1320]], noise: [[2200, 0, 0.1, 0.16]] },
    fuel: { tones: [[520, 0, 0.1, 'sine', 0.12, 1040], [780, 0.08, 0.14, 'sine', 0.1, 1560]] },
    boing: { tones: [[200, 0, 0.28, 'sine', 0.18, 520], [420, 0.14, 0.2, 'sine', 0.08, 260]] },
    giggle: { tones: [[520, 0, 0.09, 'triangle', 0.1, 700], [600, 0.11, 0.09, 'triangle', 0.1, 820], [700, 0.22, 0.12, 'triangle', 0.1, 900]] },
    pop: { tones: [[900, 0, 0.07, 'sine', 0.13, 1500]] },
    roar: { tones: [[150, 0, 0.55, 'sawtooth', 0.07, 95], [300, 0.05, 0.45, 'triangle', 0.08, 170]] },
    cheer: { tones: [[523, 0, 0.14, 'triangle', 0.1], [659, 0.12, 0.14, 'triangle', 0.1], [988, 0.24, 0.3, 'triangle', 0.12]] },
    chomp: { tones: [[210, 0, 0.09, 'square', 0.08, 90], [190, 0.17, 0.09, 'square', 0.07, 80], [230, 0.34, 0.1, 'square', 0.07, 100]], noise: [[900, 0, 0.07, 0.12]] },
    burp: { tones: [[130, 0, 0.5, 'sawtooth', 0.08, 70], [95, 0.12, 0.4, 'triangle', 0.09, 60]] },
    rumble: { tones: [[70, 0, 1.1, 'triangle', 0.16, 190]], noise: [[320, 0, 1.2, 0.18, 'lowpass', 900]] },
    roll: { tones: [[95, 0, 0.9, 'triangle', 0.1, 130]], noise: [[260, 0, 0.9, 0.1, 'lowpass', 420]] },
    pins: { tones: [[1200, 0, 0.08, 'triangle', 0.09, 700], [900, 0.05, 0.1, 'triangle', 0.09, 500], [1500, 0.1, 0.07, 'triangle', 0.07, 900]], noise: [[2400, 0, 0.18, 0.2], [1500, 0.09, 0.2, 0.14]] },
    whistle: { tones: [[500, 0, 0.6, 'sine', 0.07, 1500]] },
    boom: { tones: [[150, 0, 0.24, 'triangle', 0.15, 55]], noise: [[700, 0, 0.3, 0.14, 'lowpass', 180], [3800, 0.25, 0.4, 0.05]] },
    boomBig: { tones: [[120, 0, 0.4, 'triangle', 0.18, 42]], noise: [[900, 0, 0.45, 0.17, 'lowpass', 150], [4200, 0.25, 0.6, 0.07]] },
    ding: { tones: [[1320, 0, 0.12, 'sine', 0.08], [1980, 0.04, 0.16, 'sine', 0.06]] },
  };

  function playKidsSfx(name) {
    if (name === 'chime') return playKidsStarChime(2);
    if (name === 'fanfare') return playKidsFanfare();
    const fx = Object.prototype.hasOwnProperty.call(KIDS_SFX, name) ? KIDS_SFX[name] : null;
    const ctx = fx ? getAudioContext() : null;
    if (!ctx) return false;
    (fx.tones || []).forEach(([freq, at, dur, type, peakGain, endFreq]) => scheduleTone(ctx, freq, at, dur, { type, peakGain, endFreq: endFreq || null }));
    (fx.noise || []).forEach(([freq, at, dur, gain, filterType, endFreq]) => scheduleNoiseBurst(ctx, freq, dur, gain, { startOffsetSec: at, Q: 0.9, filterType: filterType || 'bandpass', endFreq: endFreq || null }));
    return true;
  }

  function speakKidsCheer(text) {
    if (typeof root === 'undefined' || !root.speechSynthesis || typeof root.SpeechSynthesisUtterance !== 'function') {
      return '';
    }
    const clean = String(text || '').trim();
    if (!clean) return '';
    try {
      root.speechSynthesis.cancel();
      const utt = new root.SpeechSynthesisUtterance(clean);
      utt.rate = 1.02;
      utt.pitch = 1.14;
      utt.volume = 0.95;
      root.speechSynthesis.speak(utt);
    } catch {
      // ignore speech synthesis errors
    }
    return clean;
  }

  // ==================== PROCEDURAL GOLF FOLEY ENGINE ====================

  function scheduleNoiseBurst(ctx, centerFreq, durSec, peakGain = 0.25, {
    startOffsetSec = 0,
    Q = 1.6,
    endFreq = null,
    filterType = 'bandpass',
  } = {}) {
    if (!ctx || typeof ctx.createBuffer !== 'function') return;
    try {
      const now = ctx.currentTime + Math.max(0, startOffsetSec);
      const sr = Number(ctx.sampleRate) || 44100;
      const len = Math.max(64, Math.floor(sr * durSec));
      const buf = ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(centerFreq, now);
      if (endFreq && endFreq !== centerFreq && typeof filter.frequency.exponentialRampToValueAtTime === 'function') {
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durSec);
      }
      filter.Q.setValueAtTime(Q, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peakGain, now + Math.min(0.012, durSec * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    } catch {
      // ignore foley failures cleanly
    }
  }

  function playClubImpact(clubCode = '7I', ballSpeedMph = 120, strikeLocation = 'center') {
    const ctx = getAudioContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      try { ctx.resume?.().catch?.(() => {}); } catch {}
      return false;
    }
    const code = String(clubCode || '7I').toUpperCase();
    const speedScale = Math.max(0.45, Math.min(1.25, (Number(ballSpeedMph) || 110) / 135));
    const loc = String(strikeLocation || 'center').toLowerCase();
    const isOffCenter = loc.includes('toe') || loc.includes('heel') || loc.includes('thin');
    const isFat = loc.includes('fat') || loc.includes('heavy');
    const pureBonus = (!isOffCenter && !isFat) ? 1.0 : 0.62;

    if (code === 'PT' || code === 'PUTTER') {
      scheduleTone(ctx, 210, 0, 0.055, { type: 'sine', peakGain: 0.14, attackSec: 0.002, endFreq: 145 });
      return true;
    }

    if (code === 'DR' || code.endsWith('W')) {
      // Titanium wood crack + resonant shell harmonic
      scheduleTone(ctx, 118, 0, 0.095, { type: 'sine', peakGain: 0.28 * speedScale, attackSec: 0.001, endFreq: 56 });
      scheduleTone(ctx, isOffCenter ? 1950 : 2750, 0, 0.085, { type: 'triangle', peakGain: 0.14 * pureBonus * speedScale, attackSec: 0.001, endFreq: 2100 });
      scheduleNoiseBurst(ctx, isFat ? 950 : 3200, 0.055, 0.30 * speedScale, { Q: 1.4 });
      return true;
    }

    if (code === 'PW' || code === 'GW' || code === 'AW' || code === 'SW' || code === 'LW') {
      // Crisp forged wedge groove pinch + light turf brush
      scheduleTone(ctx, 168, 0, 0.065, { type: 'sine', peakGain: 0.22 * speedScale, attackSec: 0.001, endFreq: 86 });
      scheduleNoiseBurst(ctx, isFat ? 760 : 2550, isFat ? 0.11 : 0.075, 0.24 * speedScale, { Q: 1.8 });
      return true;
    }

    // Hybrids & Irons: compressed low-mid thud + pure click + turf divot whisper
    scheduleTone(ctx, 148, 0, 0.075, { type: 'sine', peakGain: 0.26 * speedScale, attackSec: 0.001, endFreq: 74 });
    scheduleTone(ctx, isOffCenter ? 1420 : 2150, 0, 0.045, { type: 'triangle', peakGain: 0.11 * pureBonus * speedScale, attackSec: 0.001 });
    scheduleNoiseBurst(ctx, isFat ? 720 : 1450, isFat ? 0.12 : 0.07, 0.26 * speedScale, { Q: 1.5 });
    return true;
  }

  function playLandingFoley(kind = 'fairway') {
    const ctx = getAudioContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      try { ctx.resume?.().catch?.(() => {}); } catch {}
      return false;
    }
    const k = String(kind || 'fairway').toLowerCase();

    if (k === 'water') {
      scheduleTone(ctx, 460, 0, 0.11, { type: 'sine', peakGain: 0.20, attackSec: 0.002, endFreq: 185 });
      scheduleTone(ctx, 1280, 0.07, 0.14, { type: 'sine', peakGain: 0.11, attackSec: 0.004, endFreq: 1760 });
      scheduleNoiseBurst(ctx, 1850, 0.28, 0.22, { startOffsetSec: 0.02, Q: 1.2, endFreq: 680 });
      return true;
    }
    if (k === 'bunker') {
      scheduleTone(ctx, 76, 0, 0.08, { type: 'sine', peakGain: 0.15, attackSec: 0.002, endFreq: 48 });
      scheduleNoiseBurst(ctx, 1750, 0.22, 0.22, { Q: 1.0, endFreq: 820 });
      return true;
    }
    if (k === 'tree_trunk') {
      scheduleTone(ctx, 355, 0, 0.075, { type: 'triangle', peakGain: 0.26, attackSec: 0.001, endFreq: 215 });
      scheduleTone(ctx, 640, 0.005, 0.055, { type: 'sine', peakGain: 0.14, attackSec: 0.001, endFreq: 430 });
      return true;
    }
    if (k === 'tree_canopy') {
      scheduleNoiseBurst(ctx, 1500, 0.26, 0.20, { Q: 0.9, endFreq: 740 });
      return true;
    }
    if (k === 'glass_shatter') {
      scheduleNoiseBurst(ctx, 4800, 0.26, 0.28, { Q: 0.85, endFreq: 2100 });
      [2350, 3420, 4680, 5620].forEach((f, idx) => {
        scheduleTone(ctx, f, idx * 0.032, 0.16, { type: 'triangle', peakGain: 0.11, attackSec: 0.001, endFreq: f * 0.86 });
      });
      return true;
    }
    if (k === 'holed') {
      scheduleTone(ctx, 790, 0, 0.075, { type: 'triangle', peakGain: 0.16, attackSec: 0.002, endFreq: 690 });
      scheduleTone(ctx, 1140, 0.065, 0.11, { type: 'sine', peakGain: 0.13, attackSec: 0.002, endFreq: 980 });
      return true;
    }
    if (k === 'celebration') {
      scheduleNoiseBurst(ctx, 1250, 0.85, 0.12, { Q: 0.7, endFreq: 1850 });
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        scheduleTone(ctx, f, idx * 0.07, 0.34, { type: 'triangle', peakGain: 0.095 });
      });
      return true;
    }

    // Standard turf bounce (fairway / green / rough)
    const isRough = k === 'rough';
    scheduleTone(ctx, isRough ? 82 : 104, 0, 0.065, { type: 'sine', peakGain: 0.14, attackSec: 0.002, endFreq: 56 });
    scheduleNoiseBurst(ctx, isRough ? 920 : 1280, isRough ? 0.11 : 0.06, 0.11, { Q: 1.4 });
    return true;
  }

  const api = {
    TEMPO_PRESETS,
    TEMPO_SOUNDS,
    TEMPO_GAPS_SEC,
    BREATH_PROTOCOLS,
    protocolForMindState,
    startBreathPacer,
    stopBreathPacer,
    isBreathPacerRunning,
    tempoCycleTimings,
    setTempoOptions,
    getTempoOptions,
    playGradeChime,
    playClubImpact,
    playLandingFoley,
    buildShotSpeechText,
    speakShot,
    stopSpeech,
    playKidsStarChime,
    playKidsFanfare,
    playKidsWhoosh,
    playKidsFirework,
    playKidsSfx,
    speakKidsCheer,
    startTempo,
    stopTempo,
    isTempoRunning,
    getTempoPreset,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (typeof root !== 'undefined' && root) {
    root.ShotLabAudio = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
