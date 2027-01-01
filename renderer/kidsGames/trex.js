/**
 * Kids Zone game: trex. Registers itself with ShotLabKids (browser global or Node require).
 */
(function (root) {
  'use strict';
  const KZ = (typeof module !== 'undefined' && module.exports) ? require('../kids') : root.ShotLabKids;
  if (!KZ) return;
  const { esc } = KZ;

  KZ.registerGame({
    id: 'trex',
    icon: '🦖',
    name: 'Defeat the Giant T-Rex',
    short: 'Giant T-Rex',
    clubTip: 'Tall Tee Wedge / Pool Noodle / Putter',
    desc: 'Team up! Every swing knocks 1–2 hearts off the goofy T-Rex!',
    goalLabel: 'Clear all 6 Dino Hearts together = Golden Trophy!',
    skillId: 'watch',
    init(a) {
      a.trexHp = 6;
      a.trexMaxHp = 6;
      a.trexWins = 0;
    },
    reset(a) {
      a.trexHp = a.trexMaxHp || 6;
      a.lastBanner = 'A goofy Giant T-Rex appeared! 6 Hearts to beat!';
    },
    apply(a, shot, ctx) {
      const playerName = ctx.player.name;
      const score = ctx.score;
      let starsEarned = score.stars;
      let trophyWon = false;
      let headline;
      let subline;
      if (a.trexHp <= 0) a.trexHp = a.trexMaxHp || 6;
      const dmg = score.tier === 'great' || score.tier === 'mega' ? 2 : 1;
      a.trexHp = Math.max(0, a.trexHp - dmg);
      if (a.trexHp === 0) {
        a.trexWins += 1;
        trophyWon = true;
        starsEarned += 3;
        headline = `🦖 BOOM! ${playerName} & Team DEFEATED THE T-REX!`;
        subline = `Golden Dino Trophy #${a.trexWins}! Stop & high-five or start a new Boss!`;
      } else {
        headline = `🔥 POW! ${dmg > 1 ? 'Two hearts' : 'A heart'} gone!`;
        subline = `${a.trexHp} hearts left. Countdown Captain, next fireball! (+${starsEarned} ★)`;
      }
      return { starsEarned, trophyWon, headline, subline };
    },
    render(a, lastShot) {
      const maxHp = a.trexMaxHp || 6;
      const hp = Math.max(0, Math.min(maxHp, Number.isFinite(Number(a.trexHp)) ? Number(a.trexHp) : maxHp));
      const hearts = Array.from({ length: maxHp }, (_, i) => {
        const alive = i < hp;
        const hx = 40 + i * 38;
        return `<text x="${hx}" y="42" font-size="28" fill="${alive ? '#fb7185' : '#334155'}">${alive ? '♥' : '♡'}</text>`;
      }).join('');
      const defeated = hp <= 0;
      return `
        <svg viewBox="0 0 640 310" class="kz-svg" role="img" aria-label="Defeat the Giant T-Rex Arena">
          <rect width="640" height="310" rx="16" fill="#0d1b2a"/>
          <rect x="0" y="250" width="640" height="60" fill="#14532d"/>
          ${hearts}
          <text x="40" y="68" fill="#fda4af" font-size="12" font-weight="800">${hp} ♥ LEFT</text>
          ${lastShot && !defeated ? `<circle cx="290" cy="175" r="14" fill="#f97316" stroke="#fde047" stroke-width="3"/><text x="290" y="180" font-size="16" text-anchor="middle">🔥</text>` : ''}
          <path d="M55 248 Q165 110 385 160" fill="none" stroke="#38bdf8" stroke-width="3" stroke-dasharray="7 6" opacity="0.55"/>
          <circle cx="55" cy="248" r="9" fill="#ffffff" stroke="#38bdf8" stroke-width="2"/>
          <rect x="49" y="257" width="12" height="14" rx="2" fill="#f43f5e"/>
          <g transform="translate(${defeated ? 500 : 410}, ${defeated ? 105 : 70}) scale(${defeated ? 0.85 : 1})">
            <rect x="35" y="75" width="90" height="85" rx="28" fill="#22c55e" stroke="#86efac" stroke-width="3"/>
            <path d="M115 140 Q168 158 175 130 Q145 132 120 116 Z" fill="#16a34a"/>
            <rect x="15" y="20" width="96" height="58" rx="18" fill="#22c55e" stroke="#86efac" stroke-width="3"/>
            <rect x="18" y="64" width="62" height="12" rx="4" fill="#86efac"/>
            <circle cx="48" cy="40" r="10" fill="#ffffff"/>
            <circle cx="45" cy="40" r="5" fill="#0f172a"/>
            <rect x="50" y="158" width="22" height="32" rx="6" fill="#16a34a"/>
            <rect x="88" y="158" width="22" height="32" rx="6" fill="#16a34a"/>
            <line x1="35" y1="108" x2="12" y2="118" stroke="#86efac" stroke-width="7" stroke-linecap="round"/>
            ${defeated ? `<text x="60" y="10" fill="#fde047" font-size="22" font-weight="900" text-anchor="middle">💫 KO! 🏆</text>` : ''}
          </g>
          <text x="320" y="288" fill="#bbf7d0" font-size="14" font-weight="800" text-anchor="middle">${defeated ? 'YOU WON!' : 'ZAP THE T-REX!'}</text>
        </svg>`;
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
