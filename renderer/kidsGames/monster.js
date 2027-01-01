/**
 * Kids Zone game: monster. Registers itself with ShotLabKids (browser global or Node require).
 */
(function (root) {
  'use strict';
  const KZ = (typeof module !== 'undefined' && module.exports) ? require('../kids') : root.ShotLabKids;
  if (!KZ) return;
  const { esc } = KZ;

  KZ.registerGame({
    id: 'monster',
    icon: '🐊',
    name: 'Feed the Hungry Monster',
    short: 'Hungry Monster',
    clubTip: 'Choked-Down Putter (Great for 2–20 mph rolls)',
    desc: 'Roll putts or gentle chips straight into Chompy the Monster’s belly!',
    goalLabel: 'Feed 6 Snacks together = Happy Monster Trophy!',
    skillId: 'ticktock',
    init(a) {
      a.monsterSnacks = 0;
      a.monsterGoal = 6;
      a.monsterWins = 0;
    },
    reset(a) {
      a.monsterSnacks = 0;
      a.lastBanner = 'Chompy is hungry! Roll 6 yummy snacks into his belly!';
    },
    apply(a, shot, ctx) {
      const playerName = ctx.player.name;
      const hla = KZ.normalizeShot(shot).hla;
      let starsEarned = ctx.score.stars;
      let trophyWon = false;
      let headline;
      let subline;
      if (a.monsterSnacks >= a.monsterGoal) a.monsterSnacks = 0;
      const straightBonus = Math.abs(hla) <= 8 ? 1 : 0;
      const snacks = ctx.score.stars >= 2 ? 2 : (1 + straightBonus >= 2 ? 2 : 1);
      a.monsterSnacks = Math.min(a.monsterGoal, a.monsterSnacks + snacks);
      if (a.monsterSnacks >= a.monsterGoal) {
        a.monsterWins += 1;
        trophyWon = true;
        starsEarned += 2;
        headline = `🐊 BURP!! ${playerName} filled Chompy’s tummy!`;
        subline = `Happy Monster Trophy #${a.monsterWins}! (+${starsEarned} ★)`;
      } else {
        headline = `🍪 YUM! Chompy ate ${snacks > 1 ? 'two snacks' : 'a snack'}!`;
        subline = `${a.monsterSnacks}/${a.monsterGoal} snacks · ${a.monsterGoal - a.monsterSnacks} more gentle rolls! (+${starsEarned} ★)`;
      }
      return { starsEarned, trophyWon, headline, subline };
    },
    render(a, lastShot) {
      const goal = a.monsterGoal || 6;
      const snacks = Math.max(0, Math.min(goal, Number.isFinite(Number(a.monsterSnacks)) ? Number(a.monsterSnacks) : 0));
      const full = snacks >= goal;
      const cookies = Array.from({ length: goal }, (_, i) => {
        const eaten = i < snacks;
        const cx = 42 + i * 38;
        return `<circle cx="${cx}" cy="46" r="14" fill="${eaten ? '#f59e0b' : '#1e293b'}" stroke="${eaten ? '#fde68a' : '#475569'}" stroke-width="2.5"/><text x="${cx}" y="51" font-size="14" text-anchor="middle">${eaten ? '🍪' : '·'}</text>`;
      }).join('');
      return `
        <svg viewBox="0 0 640 310" class="kz-svg" role="img" aria-label="Feed the Hungry Monster Arena">
          <rect width="640" height="310" rx="16" fill="#10172a"/>
          <rect x="0" y="232" width="640" height="78" fill="#064e3b"/>
          <line x1="65" y1="255" x2="415" y2="215" stroke="#34d399" stroke-width="5" stroke-dasharray="10 6" opacity="0.6"/>
          <circle cx="65" cy="255" r="10" fill="#ffffff" stroke="#34d399" stroke-width="3"/>
          ${cookies}
          <text x="32" y="78" fill="#fde68a" font-size="12" font-weight="800">${snacks}/${goal} SNACKS</text>
          <g transform="translate(390, 68)">
            <rect x="10" y="20" width="165" height="175" rx="52" fill="#8b5cf6" stroke="#ddd6fe" stroke-width="3"/>
            <circle cx="58" cy="64" r="16" fill="#ffffff"/><circle cx="56" cy="64" r="7" fill="#0f172a"/>
            <circle cx="118" cy="64" r="16" fill="#ffffff"/><circle cx="116" cy="64" r="7" fill="#0f172a"/>
            <ellipse cx="92" cy="134" rx="54" ry="${full ? 24 : 34}" fill="#4c1d95" stroke="#fde047" stroke-width="3"/>
            <polygon points="56,104 68,122 80,104" fill="#ffffff"/>
            <polygon points="104,104 116,122 128,104" fill="#ffffff"/>
            ${full ? `<text x="92" y="10" fill="#fde047" font-size="20" font-weight="900" text-anchor="middle">BURP!! YUM 🏆</text>` : ''}
          </g>
          <text x="320" y="290" fill="#a7f3d0" font-size="14" font-weight="800" text-anchor="middle">${full ? 'YUM! ALL FULL!' : 'ROLL IT IN!'}</text>
        </svg>`;
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
