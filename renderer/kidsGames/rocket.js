/**
 * Kids Zone game: Volcano Rocket Launch. Rocket height = the hit's effort versus the player's own
 * recent hits, so a small player's short best still reaches the top. Registers itself with ShotLabKids.
 */
(function (root) {
  'use strict';
  const KZ = (typeof module !== 'undefined' && module.exports) ? require('../kids') : root.ShotLabKids;
  if (!KZ) return;
  const { esc, clamp } = KZ;

  const PCT_MIN = 22;
  const PCT_MAX = 96;

  function effortToPct(effort) {
    return Math.round(PCT_MIN + (clamp(effort, 0, 1.5) / 1.5) * (PCT_MAX - PCT_MIN));
  }

  function pctToY(pct) {
    const p = clamp(Number.isFinite(Number(pct)) ? Number(pct) : 18, 14, 94);
    return Math.round(255 - ((p - 14) / 80) * 195);
  }

  KZ.registerGame({
    id: 'rocket',
    icon: '🚀',
    name: 'Volcano Rocket Launch',
    short: 'Rocket Launch',
    clubTip: '2" Tall Tee + Short Wedge (Rocket Tape)',
    desc: 'Launch balls off a tall rubber tee to blast the rocket past the stars!',
    goalLabel: '5 Launches or a MEGA Blast = Trophy!',
    skillId: 'ready',
    init(a) {
      a.rocketBestYds = 0;
      a.rocketLastPct = 16;
      a.rocketLaunches = 0;
      a.rocketBestPct = {};
    },
    reset(a) {
      a.rocketLaunches = 0;
      a.rocketLastPct = 16;
      a.lastBanner = 'Rocket fueled on the pad! 3-2-1 BLASTOFF!';
    },
    apply(a, shot, ctx) {
      const playerName = ctx.player.name;
      const score = ctx.score;
      const totalYds = KZ.normalizeShot(shot).totalYds;
      let starsEarned = score.stars;
      let trophyWon = false;
      let headline;
      let subline;

      const pct = effortToPct(score.effort);
      a.rocketLastPct = pct;
      a.rocketLaunches += 1;
      if (!a.rocketBestPct) a.rocketBestPct = {};
      const pid = ctx.player.id || 'team';
      if (!(a.rocketBestPct[pid] >= pct)) a.rocketBestPct[pid] = pct;
      if (totalYds > a.rocketBestYds) a.rocketBestYds = Math.round(totalYds);

      if (score.isPersonalBest) {
        headline = `🚀 NEW PERSONAL BEST! ${playerName} blasted off!`;
      } else {
        headline = `🚀 ${playerName} BLASTOFF! Up to space!`;
      }
      if (a.rocketLaunches >= 5 || score.tier === 'mega') {
        trophyWon = true;
        starsEarned += 2;
        a.rocketLaunches = 0;
        subline = `MOON LANDING TROPHY UNLOCKED! +${starsEarned} Stars for the Team! (${Math.round(totalYds)} yds)`;
      } else {
        subline = `Rocket Launch ${a.rocketLaunches}/5 toward Team Moon Trophy! (+${starsEarned} ★) · ${Math.round(totalYds)} yds`;
      }
      return { starsEarned, trophyWon, headline, subline };
    },
    render(a, lastShot, ctx) {
      const pct = clamp(Number.isFinite(Number(a.rocketLastPct)) ? Number(a.rocketLastPct) : 18, 14, 94);
      const ry = pctToY(pct);
      const hasShot = Boolean(lastShot);
      const pid = (ctx && ctx.player && ctx.player.id) || a.lastPlayerId || 'team';
      const bestPct = a.rocketBestPct && a.rocketBestPct[pid];
      const bestY = bestPct ? pctToY(bestPct) : null;
      return `
        <svg viewBox="0 0 640 310" class="kz-svg" role="img" aria-label="Volcano Rocket Launch Arena">
          <defs>
            <linearGradient id="kzSpace" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#080d26"/>
              <stop offset="65%" stop-color="#15234b"/>
              <stop offset="100%" stop-color="#2b193d"/>
            </linearGradient>
          </defs>
          <rect width="640" height="310" rx="16" fill="url(#kzSpace)"/>
          <circle cx="90" cy="52" r="2.5" fill="#fde68a"/><circle cx="170" cy="86" r="2" fill="#e2e8f0"/><circle cx="245" cy="40" r="3" fill="#7dd3fc"/>
          <circle cx="485" cy="64" r="2.5" fill="#fde68a"/><circle cx="512" cy="112" r="2" fill="#e2e8f0"/><circle cx="395" cy="34" r="2" fill="#f9a8d4"/>
          <circle cx="560" cy="56" r="26" fill="#fef08a" opacity="0.92"/>
          <circle cx="552" cy="50" r="5" fill="#fde047" opacity="0.5"/>
          <text x="560" y="96" fill="#fef08a" font-size="11" font-weight="800" text-anchor="middle">MOON GOAL</text>
          ${bestY !== null ? `<line x1="70" y1="${bestY}" x2="570" y2="${bestY}" stroke="#fde047" stroke-width="2" stroke-dasharray="6 6"/><text x="74" y="${bestY - 5}" fill="#fde047" font-size="12" font-weight="800">★ YOUR BEST</text>` : ''}
          <path d="M220 310 L290 232 L350 232 L420 310 Z" fill="#57534e" stroke="#f97316" stroke-width="2"/>
          <ellipse cx="320" cy="232" rx="30" ry="7" fill="#f97316"/>
          ${hasShot ? `<line x1="320" y1="230" x2="320" y2="${ry + 28}" stroke="#38bdf8" stroke-width="5" stroke-dasharray="8 5" opacity="0.7"/>` : ''}
          <g transform="translate(320, ${ry})">
            <polygon points="0,-34 -16,0 16,0" fill="#ef4444" stroke="#fecaca" stroke-width="2"/>
            <rect x="-15" y="0" width="30" height="32" rx="4" fill="#f8fafc" stroke="#94a3b8" stroke-width="2"/>
            <circle cx="0" cy="14" r="8" fill="#38bdf8" stroke="#0284c7" stroke-width="2"/>
            <polygon points="-15,18 -27,34 -15,32" fill="#f59e0b"/>
            <polygon points="15,18 27,34 15,32" fill="#f59e0b"/>
            <polygon points="-9,32 0,${hasShot ? 58 : 42} 9,32" fill="#facc15"/>
          </g>
          <text x="320" y="294" fill="#fed7aa" font-size="13" font-weight="800" text-anchor="middle">LAUNCHES ${esc(a.rocketLaunches || 0)}/5</text>
        </svg>`;
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
