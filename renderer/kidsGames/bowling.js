/**
 * Kids Zone game: Bowling 2.0. Two lanes with separate racks: a short kid lane with bumpers and a long
 * grown-up lane without. The lane used is the credited player's kind. All logic is deterministic.
 * Registers itself with ShotLabKids (browser global or Node require).
 */
(function (root) {
  'use strict';
  const KZ = (typeof module !== 'undefined' && module.exports) ? require('../kids') : root.ShotLabKids;
  if (!KZ) return;
  const { esc, clamp, finiteOr } = KZ;

  // Pin layout: x in pin-spacing units (0 = lane centre), row 0 = head pin (nearest the bowler).
  const PIN_X = [0, -0.5, 0.5, -1, 0, 1, -1.5, -0.5, 0.5, 1.5];
  const PIN_ROW = [0, 1, 1, 2, 2, 2, 3, 3, 3, 3];
  const BEHIND_STEP = 0.5;

  const newRack = () => Array(10).fill(true);
  const newLane = () => ({ pins: newRack(), roll: 0, frames: 0, done: false, last: null });

  function laneKey(player) {
    return player && player.kind === 'adult' ? 'adult' : 'kid';
  }

  function lanes(a) {
    if (!a.bowl || typeof a.bowl !== 'object') a.bowl = { kid: newLane(), adult: newLane() };
    if (!a.bowl.kid) a.bowl.kid = newLane();
    if (!a.bowl.adult) a.bowl.adult = newLane();
    return a.bowl;
  }

  function standing(pins) {
    const out = [];
    pins.forEach((up, i) => { if (up) out.push(i); });
    return out;
  }

  /** Ball line in degrees: hla, else derived from offlineYds. */
  function lineDeg(shot) {
    const s = shot || {};
    if (s.hla !== undefined && s.hla !== null && Number.isFinite(Number(s.hla))) return Number(s.hla);
    if (Number.isFinite(Number(s.offlineYds))) {
      const run = Math.max(1, finiteOr(s.totalYds, 12));
      return Math.round((Math.atan2(Number(s.offlineYds), run) * 180 / Math.PI) * 100) / 100;
    }
    return 0;
  }

  /** Kid-lane knock set: pins in a band around the ball line, then a one-step chain behind. */
  function kidKnock(pins, eff, effort) {
    const stand = standing(pins);
    const lineX = eff * 0.3;
    const dir = eff < 0 ? -1 : eff > 0 ? 1 : 0;
    const band = 0.6 + clamp(effort, 0, 1.5) * 0.5;
    const hit = new Set(stand.filter((i) => Math.abs(PIN_X[i] - lineX) <= band));
    if (!hit.size && stand.length) {
      // Any contact knocks at least one pin: take the standing pin nearest the line.
      let best = stand[0];
      stand.forEach((i) => {
        const d = Math.abs(PIN_X[i] - lineX);
        const bd = Math.abs(PIN_X[best] - lineX);
        if (d < bd - 1e-9 || (Math.abs(d - bd) < 1e-9 && PIN_ROW[i] < PIN_ROW[best])) best = i;
      });
      hit.add(best);
    }
    if (effort >= 0.6) {
      [...hit].forEach((i) => {
        stand.forEach((j) => {
          if (hit.has(j) || PIN_ROW[j] !== PIN_ROW[i] + 1) return;
          const dx = PIN_X[j] - PIN_X[i];
          const onSide = dir === 0 ? Math.abs(Math.abs(dx) - BEHIND_STEP) < 1e-9 : Math.abs(dx - dir * BEHIND_STEP) < 1e-9;
          if (onSide) hit.add(j);
        });
      });
    }
    return [...hit].sort((x, y) => x - y);
  }

  /** Grown-up lane: strike / pocket / side pins / gutter by |line|. */
  function adultKnock(pins, deg, effort) {
    const stand = standing(pins);
    const abs = Math.abs(deg);
    const sign = deg < 0 ? -1 : 1;
    if (abs <= 1.5) return { knocked: stand, kind: 'strike' };
    if (abs <= 3) {
      const n = effort >= 1 ? 9 : effort >= 0.6 ? 8 : 7;
      const order = stand.slice().sort((p, q) => (sign * (PIN_X[q] - PIN_X[p])) || (PIN_ROW[p] - PIN_ROW[q]) || (p - q));
      return { knocked: order.slice(0, n).sort((x, y) => x - y), kind: 'pocket' };
    }
    if (abs <= 8) return { knocked: stand.filter((i) => sign * PIN_X[i] > 0), kind: 'side' };
    return { knocked: [], kind: 'gutter' };
  }

  function bannerFor(laneName, label, name, knocked, left) {
    if (label === 'Gutter') return `Gutter! Try again!`;
    if (label) return `${label} ${name}!`;
    return `${laneName === 'kid' ? 'Crash' : 'Nice'}! ${knocked} down, ${left} left`;
  }

  KZ.registerGame({
    id: 'bowling',
    icon: '🎳',
    name: 'Strike Force Bowling',
    short: 'Strike Bowling',
    clubTip: 'Choked-Down Putter or Short Wedge Bump',
    desc: 'Kids bowl on the bumper lane and clear the rack as a team. Grown-ups get the long lane with no bumpers!',
    goalLabel: 'Clear the Rack = Strike Trophy!',
    skillId: 'aim',
    init(a) {
      a.bowl = { kid: newLane(), adult: newLane() };
      a.bowlLane = 'kid';
      a.bowlingStrikes = 0;
    },
    reset(a) {
      a.bowl = { kid: newLane(), adult: newLane() };
      a.bowlLane = 'kid';
      a.lastBanner = 'Fresh pins set! Aim down the middle!';
    },
    apply(a, shot, ctx) {
      const player = ctx.player || {};
      const name = player.name || 'Team';
      const key = laneKey(player);
      const lane = lanes(a)[key];
      const effort = clamp(finiteOr(ctx.score && ctx.score.effort, 0.6), 0, 1.5);
      const tier = ctx.score && ctx.score.tier;
      const deg = lineDeg(shot);
      a.bowlLane = key;

      // Fresh rack when the last frame/clear finished.
      if (lane.done || !standing(lane.pins).length) {
        lane.pins = newRack();
        lane.roll = 0;
        lane.done = false;
      }
      lane.roll += 1;
      const before = standing(lane.pins).length;
      let knocked;
      let gutter = false;
      let eff = 0;
      if (key === 'kid') {
        eff = clamp(deg * 0.5, -10, 10);
        knocked = Math.abs(eff) <= 3 && (tier === 'great' || tier === 'mega')
          ? standing(lane.pins)
          : kidKnock(lane.pins, eff, effort);
      } else {
        const r = adultKnock(lane.pins, deg, effort);
        knocked = r.knocked;
        gutter = r.kind === 'gutter';
      }
      knocked.forEach((i) => { lane.pins[i] = false; });
      const left = standing(lane.pins).length;
      const cleared = left === 0;
      const dir = (key === 'kid' ? eff : deg) < 0 ? -1 : (key === 'kid' ? eff : deg) > 0 ? 1 : 0;

      let label = '';
      if (cleared) {
        label = lane.roll === 1 ? 'Strike' : lane.roll === 2 ? 'Spare' : 'Team clear';
      } else if (gutter) {
        label = 'Gutter';
      }
      let starsEarned = ctx.score.stars;
      let trophyWon = false;
      if (cleared) {
        trophyWon = true;
        if (label === 'Strike') { starsEarned += 3; a.bowlingStrikes = (a.bowlingStrikes || 0) + 1; } else starsEarned += 2;
      }

      lane.last = { knocked: knocked.slice(), dir, label, gutter, before };
      // Grown-up frames are two rolls; kid racks continue until cleared.
      if (key === 'adult') {
        if (cleared || lane.roll >= 2) { lane.done = true; lane.frames += 1; }
      } else if (cleared) {
        lane.done = true;
        lane.frames += 1;
      }

      const headline = label === 'Gutter'
        ? 'Gutter! Try again!'
        : cleared
          ? (label === 'Strike' ? `🎳 STRIKE! ${name} got them all!` : label === 'Spare' ? `🎳 SPARE! ${name} cleared the rack!` : `🎳 Team clear! Nice job, ${name}!`)
          : `🎳 ${bannerFor(key, '', name, knocked.length, left)}`;
      const subline = cleared
        ? `Strike Trophy! (+${starsEarned} ★)`
        : gutter
          ? `Aim for the middle next time! (+${starsEarned} ★)`
          : `${left} pin${left === 1 ? '' : 's'} left. Next swing! (+${starsEarned} ★)`;
      return { starsEarned, trophyWon, headline, subline };
    },
    render(a, lastShot, ctx) {
      const all = lanes(a);
      const p = ctx && ctx.player;
      const key = p ? laneKey(p) : (a.bowlLane === 'adult' ? 'adult' : 'kid');
      const lane = all[key];
      const kidLane = key === 'kid';
      const pins = Array.isArray(lane.pins) && lane.pins.length === 10 ? lane.pins : newRack();
      const last = lane.last;
      const knockedNow = new Set(last ? last.knocked : []);
      // Geometry: kid lane is short and wide, grown-up lane is long and thin.
      const sp = kidLane ? 52 : 22;
      const rowGap = kidLane ? 30 : 13;
      const baseY = kidLane ? 178 : 112;
      const scale = kidLane ? 1 : 0.5;
      const laneHalfBottom = kidLane ? 200 : 52;
      const laneHalfTop = kidLane ? 110 : 26;
      const laneTop = kidLane ? 52 : 30;
      const laneBot = 270;
      const ballY = 264;
      const deg = lineDeg(lastShot);
      const eff = kidLane ? clamp(deg * 0.5, -10, 10) : deg;
      const limit = (kidLane ? laneHalfTop - 14 : laneHalfTop + 40);
      const endX = Math.round(320 + clamp(eff * (kidLane ? 0.3 * sp : 3), -limit, limit));
      const lanePoly = `${320 - laneHalfBottom},${laneBot} ${320 + laneHalfBottom},${laneBot} ${320 + laneHalfTop},${laneTop} ${320 - laneHalfTop},${laneTop}`;
      const gutterEnd = !kidLane && last && last.gutter;
      const rails = kidLane
        ? `<line x1="${320 - laneHalfBottom}" y1="${laneBot}" x2="${320 - laneHalfTop}" y2="${laneTop}" stroke="#22c55e" stroke-width="9" stroke-linecap="round"/>
           <line x1="${320 + laneHalfBottom}" y1="${laneBot}" x2="${320 + laneHalfTop}" y2="${laneTop}" stroke="#22c55e" stroke-width="9" stroke-linecap="round"/>`
        : `<line x1="${320 - laneHalfBottom}" y1="${laneBot}" x2="${320 - laneHalfTop}" y2="${laneTop}" stroke="#475569" stroke-width="3"/>
           <line x1="${320 + laneHalfBottom}" y1="${laneBot}" x2="${320 + laneHalfTop}" y2="${laneTop}" stroke="#475569" stroke-width="3"/>`;

      const pinSvg = PIN_X.map((px, idx) => {
        const x = Math.round(320 + px * sp);
        const y = Math.round(baseY - PIN_ROW[idx] * rowGap);
        const up = Boolean(pins[idx]);
        if (up) {
          return `<g transform="translate(${x}, ${y}) scale(${scale})"><ellipse cx="0" cy="-16" rx="9" ry="18" fill="#f8fafc" stroke="#38bdf8" stroke-width="2"/><rect x="-7" y="-22" width="14" height="5" fill="#ef4444"/></g>`;
        }
        const side = last && last.dir < 0 ? 'l' : 'r';
        const fresh = knockedNow.has(idx);
        const off = side === 'l' ? -12 : 12;
        return `<g class="${fresh ? `kz-bowl-fall kz-bowl-fall-${side}` : ''}"><g transform="translate(${x + off * scale}, ${y - 4}) rotate(${side === 'l' ? -72 : 72}) scale(${scale})" opacity="0.35"><ellipse cx="0" cy="-12" rx="7" ry="14" fill="#94a3b8"/></g></g>`;
      }).join('');

      const left = pins.filter(Boolean).length;
      const word = last && last.label ? (last.label === 'Gutter' ? 'Try again!' : `${last.label}!`) : `${left} left`;
      const lastLaneShot = Boolean(lastShot) && Boolean(last);
      const aria = kidLane ? 'Bowling bumper lane' : 'Bowling long lane';
      return `
      <svg viewBox="0 0 640 310" class="kz-svg kz-bowl kz-bowl-${key}" role="img" aria-label="${esc(aria)}">
        <rect width="640" height="310" rx="16" fill="#0f172a"/>
        <polygon points="${lanePoly}" fill="#b45309" opacity="0.32" stroke="#f59e0b" stroke-width="2"/>
        ${rails}
        ${lastLaneShot ? `<line x1="320" y1="${ballY}" x2="${endX}" y2="${gutterEnd ? laneTop + 40 : 115}" stroke="#38bdf8" stroke-width="5" stroke-dasharray="9 6" opacity="0.75"/>` : ''}
        <circle cx="320" cy="${ballY}" r="14" fill="#06b6d4" stroke="#cffafe" stroke-width="3"/>
        ${pinSvg}
        <text x="320" y="26" fill="#fde047" font-size="18" font-weight="900" text-anchor="middle">${esc(word)}</text>
      </svg>`;
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
