/**
 * Kids Zone game: Fireworks Show + Tag-Team Fuse. Every hit launches a firework into a night sky
 * (color by direction, size by effort). With a grown-up and a kid on the team, a grown-up hit lights the
 * fuse and the next kid hit sets off a MEGA SHOW. Registers itself with ShotLabKids.
 *
 * apply() is deterministic (no random calls). Render randomness is seeded from the shot's ts.
 */
(function (root) {
  'use strict';
  const KZ = (typeof module !== 'undefined' && module.exports) ? require('../kids') : root.ShotLabKids;
  if (!KZ) return;
  const { esc, clamp, finiteOr } = KZ;

  const SKY_MAX = 8;
  const TROPHY_EVERY = 6;
  const HLA_EDGE = 4;
  const COLORS = {
    blue: { main: '#60a5fa', alt: '#a78bfa' },
    gold: { main: '#fde047', alt: '#fb923c' },
    pink: { main: '#f472b6', alt: '#ef4444' },
  };

  function colorForHla(hla) {
    const h = finiteOr(hla, 0);
    if (h < -HLA_EDGE) return 'blue';
    if (h > HLA_EDGE) return 'pink';
    return 'gold';
  }

  /** 1 (small) .. 3 (big) from effort. */
  function burstSize(effort) {
    const e = clamp(finiteOr(effort, 0.6), 0, 1.5);
    if (e < 0.6) return 1;
    if (e < 1.1) return 2;
    return 3;
  }

  /** Finale bursts, 3..5, more for more effort. */
  function finaleCount(effort) {
    const e = clamp(finiteOr(effort, 0.6), 0, 1.5);
    return 3 + Math.round((e / 1.5) * 2);
  }

  function hashSeed(str) {
    let h = 2166136261;
    const s = String(str);
    for (let i = 0; i < s.length; i += 1) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function rng(seed) {
    let t = (seed >>> 0) || 1;
    return function next() {
      t = (t + 0x6D2B79F5) >>> 0;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return (((r ^ (r >>> 14)) >>> 0) / 4294967296);
    };
  }

  function teamHasAdultAndKid(players) {
    if (!Array.isArray(players)) return false;
    return players.some((p) => p && p.kind === 'adult') && players.some((p) => p && p.kind !== 'adult');
  }

  function fuseEnabled(a, teamOk) {
    const ok = typeof teamOk === 'boolean' ? teamOk : Boolean(a.fwTeamOk);
    if (a.fwFuseSetting === true || a.fwFuseSetting === false) return a.fwFuseSetting && ok;
    return ok;
  }

  KZ.registerGame({
    id: 'fireworks',
    icon: '🎆',
    name: 'Fireworks Show',
    short: 'Fireworks',
    clubTip: 'Any club - freeze like a statue after!',
    desc: 'Every hit launches a firework! Grown-up lights the fuse, kid sets off the MEGA SHOW.',
    goalLabel: 'Every 6 fireworks or a MEGA SHOW = Trophy!',
    skillId: 'finish',
    colorForHla,
    burstSize,
    finaleCount,
    init(a) {
      a.fwSky = [];
      a.fwCount = 0;
      a.fwFuseLit = false;
      a.fwTeamOk = false;
      a.fwFuseSetting = null; // null = default (on when the team has a grown-up and a kid); true/false = parent override
    },
    reset(a) {
      a.fwSky = [];
      a.fwCount = 0;
      a.fwFuseLit = false;
      a.lastBanner = 'Night sky is ready! Launch a firework!';
    },
    apply(a, shot, ctx) {
      if (!Array.isArray(a.fwSky)) a.fwSky = [];
      const player = ctx.player;
      const score = ctx.score;
      const isAdult = player.kind === 'adult';
      const name = player.name;
      if (Array.isArray(ctx.players)) a.fwTeamOk = teamHasAdultAndKid(ctx.players);
      const fuseOn = fuseEnabled(a);
      if (!fuseOn) a.fwFuseLit = false;

      a.fwCount = (a.fwCount || 0) + 1;
      const hla = KZ.normalizeShot(shot).hla;
      const color = colorForHla(hla);
      let size = burstSize(score.effort);
      let finale = 0;
      let starsEarned = score.stars;
      let trophyWon = false;
      let headline;
      let subline;
      let mega = false;

      if (isAdult) {
        if (fuseOn) {
          a.fwFuseLit = true;
          headline = `🧨 ${name} lit the fuse! Fuse is lit!`;
          subline = 'Now a kid hits to set off the MEGA SHOW!';
        } else {
          headline = `🎆 ${name} launched a firework!`;
          subline = `Firework ${a.fwCount % TROPHY_EVERY}/${TROPHY_EVERY} toward the Team Trophy!`;
        }
      } else if (fuseOn && a.fwFuseLit) {
        mega = true;
        a.fwFuseLit = false;
        size = 3;
        finale = finaleCount(score.effort);
        starsEarned += 2;
        trophyWon = true;
        headline = `🎇 MEGA SHOW! ${name} set off the fuse!`;
        subline = `Team finale with ${finale} bursts! +${starsEarned} Stars and a Trophy!`;
      } else if (score.tier === 'mega') {
        size = 3;
        finale = finaleCount(score.effort);
        headline = `🎇 ${name} FINALE! ${finale} big bursts!`;
        subline = `Firework ${a.fwCount % TROPHY_EVERY}/${TROPHY_EVERY} toward the Team Trophy!`;
      } else {
        headline = `🎆 ${name} launched a firework!`;
        subline = `Firework ${a.fwCount % TROPHY_EVERY}/${TROPHY_EVERY} toward the Team Trophy!`;
      }

      if (a.fwCount % TROPHY_EVERY === 0 && !trophyWon) {
        trophyWon = true;
        subline = `SIX FIREWORKS! Trophy unlocked! (+${starsEarned} ★)`;
      }

      const seedSrc = (shot && (shot.ts || shot.id)) || `n${a.fwCount}`;
      a.fwSky.push({
        n: a.fwCount,
        color,
        size,
        finale,
        mega,
        adult: isAdult,
        seed: hashSeed(seedSrc),
      });
      if (a.fwSky.length > SKY_MAX) a.fwSky.splice(0, a.fwSky.length - SKY_MAX);
      return { starsEarned, trophyWon, headline, subline };
    },
    render(a, lastShot, ctx) {
      const sky = Array.isArray(a.fwSky) ? a.fwSky : [];
      const parts = [];
      const stars = rng(1234);
      for (let i = 0; i < 18; i += 1) {
        parts.push(`<circle cx="${Math.round(stars() * 620 + 10)}" cy="${Math.round(stars() * 150 + 8)}" r="${(1 + stars() * 1.2).toFixed(1)}" fill="#e2e8f0" opacity="0.5"/>`);
      }
      sky.forEach((b, idx) => {
        const isNew = idx === sky.length - 1;
        const bursts = Math.max(1, b.finale || 1);
        const rnd = rng(b.seed);
        const pal = COLORS[b.color] || COLORS.gold;
        for (let k = 0; k < bursts; k += 1) {
          const cx = Math.round(70 + rnd() * 500);
          const cy = Math.round(50 + rnd() * 110);
          const rays = 8 + b.size * 4;
          const len = 14 + b.size * 12;
          const lines = [];
          for (let r = 0; r < rays; r += 1) {
            const ang = (r / rays) * Math.PI * 2;
            const x2 = (Math.cos(ang) * len).toFixed(1);
            const y2 = (Math.sin(ang) * len).toFixed(1);
            const col = r % 2 ? pal.alt : pal.main;
            lines.push(`<line x1="0" y1="0" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="${b.size >= 3 ? 3 : 2}" stroke-linecap="round"/>`);
          }
          const dly = k ? ` kz-fw-d${Math.min(k, 4)}` : '';
          parts.push(`<g transform="translate(${cx} ${cy})"><g class="kz-fw-burst ${isNew ? 'kz-fw-new' : 'kz-fw-old'}${dly}" data-fw-color="${esc(b.color)}" data-fw-size="${b.size}">${lines.join('')}<circle r="3" fill="${pal.main}"/></g></g>`);
        }
      });
      const lit = Boolean(a.fwFuseLit);
      const fuseOn = fuseEnabled(a, ctx && Array.isArray(ctx.players) ? teamHasAdultAndKid(ctx.players) : undefined);
      const fuse = fuseOn
        ? `<g transform="translate(40 262)">
            <rect x="-14" y="0" width="28" height="36" rx="5" fill="#b91c1c" stroke="#fecaca" stroke-width="2"/>
            <path d="M0 0 Q 10 -14 4 -26" fill="none" stroke="${lit ? '#fde047' : '#94a3b8'}" stroke-width="3" stroke-linecap="round"/>
            ${lit ? '<circle class="kz-fw-spark" cx="4" cy="-28" r="6" fill="#fb923c"/><circle class="kz-fw-spark" cx="4" cy="-28" r="3" fill="#fef9c3"/>' : ''}
          </g>
          <text x="66" y="290" fill="${lit ? '#fde047' : '#94a3b8'}" font-size="14" font-weight="800">${lit ? 'FUSE LIT!' : 'FUSE READY'}</text>`
        : '';
      const label = sky.length ? 'FIREWORKS' : 'LAUNCH A FIREWORK';
      return `
        <svg viewBox="0 0 640 310" class="kz-svg kz-fw" role="img" aria-label="Fireworks night sky">
          <defs>
            <linearGradient id="kzNight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#050816"/>
              <stop offset="70%" stop-color="#111c3f"/>
              <stop offset="100%" stop-color="#1e1b3a"/>
            </linearGradient>
          </defs>
          <rect width="640" height="310" rx="16" fill="url(#kzNight)"/>
          ${parts.join('')}
          <path d="M0 290 L90 262 L180 280 L300 252 L420 278 L540 256 L640 282 L640 310 L0 310 Z" fill="#0b1020"/>
          ${fuse}
          <text x="600" y="294" fill="#fde68a" font-size="13" font-weight="800" text-anchor="end">${esc(label)} ${esc(a.fwCount % TROPHY_EVERY || 0)}/${TROPHY_EVERY}</text>
        </svg>`;
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
