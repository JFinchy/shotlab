/**
 * ShotLab — Kids Zone skill ladder, Coach Card cues and badge helpers (pure; no DOM).
 * Exposes `window.ShotLabKidsSkills` in the Electron renderer and `module.exports` in Node.js.
 * All `say` cues are external/imagery cues (<= 8 words), never body mechanics.
 */
(function (root) {
  'use strict';

  const BADGE_THRESHOLD = 3;
  const MAX_COUNT = 999;

  const KIDS_SKILLS = [
    {
      id: 'safety', icon: '🛡', name: 'Safe Club', badgeName: 'Safe Club', ageMin: 3,
      say: ['Club sleeps on the grass!', 'Wait on the rug for your turn!', 'Walking club is a sleepy club!'],
      skip: 'Be careful! Don\'t swing near people!',
      show: 'Walk with your club resting low like it is asleep, then wait on the rug.',
      successLooksLike: 'They walk with the club on the grass and wait on the rug.',
      games: [],
    },
    {
      id: 'ready', icon: '⚽', name: 'Goalie Feet', badgeName: 'Goalie', ageMin: 3,
      say: ['Feet apart like a goalie!', 'Stand like a goalie!', 'Goalie ready, big and strong!'],
      skip: 'Shift your weight / widen your stance to shoulder width.',
      show: 'Stand like a goalie waiting for a penalty kick, feet wide.',
      successLooksLike: 'Their feet are wide apart before the ball is hit.',
      games: ['rocket'],
    },
    {
      id: 'grip', icon: '🤝', name: 'Hugging Hands', badgeName: 'Hug Grip', ageMin: 3,
      say: ['Hands hug together!', 'No gaps, hug those hands!', 'Hug the club like a koala!'],
      skip: 'Interlock your fingers / hold it firmer.',
      show: 'Hold the club with both hands hugging close, nothing peeking through.',
      successLooksLike: 'Both hands sit snug together on the grip with no gap.',
      games: [],
    },
    {
      id: 'watch', icon: '😀', name: 'Smiley Spotter', badgeName: 'Spotter', ageMin: 3,
      say: ['Find the smiley face on the ball!', 'Spot the logo, then smash it!', 'Look for the ball\'s smile!'],
      skip: 'Keep your head down and eye on the ball.',
      show: 'Point at the logo on the ball and say "I see you!" before the swing.',
      successLooksLike: 'They point at or name the smiley or logo before swinging.',
      games: ['trex'],
    },
    {
      id: 'ticktock', icon: '🕰', name: 'Tick Tock', badgeName: 'Tick Tock', ageMin: 3,
      say: ['Tick... tock, like a clock!', 'Swing slow like a clock!', 'Tick, tock, roll it home!'],
      skip: 'Keep your putting stroke smooth and even.',
      show: 'Swing the putter back and forth saying "tick... tock" in time.',
      successLooksLike: 'They rock the putter slowly and say tick-tock out loud.',
      games: ['monster'],
    },
    {
      id: 'finish', icon: '🗽', name: 'Statue Finish', badgeName: 'Statue', ageMin: 3,
      say: ['Freeze like a statue!', 'Hold your statue, count to three!', 'Statue time! One, two, three!'],
      skip: 'Hold your balance and finish facing the target.',
      show: 'Freeze like a statue after your swing and count out loud to three.',
      successLooksLike: 'They stay frozen after the hit while the grown-up counts to three.',
      games: ['fireworks'],
    },
    {
      id: 'aim', icon: '🎯', name: 'Belly Button Aim', badgeName: 'Bullseye', ageMin: 4,
      say: ['Point your belly button at the target!', 'Belly button to the pins!', 'Belly button says: that way!'],
      skip: 'Square your body and align your shoulders.',
      show: 'Stand sideways to the ball and point your belly button at the target.',
      successLooksLike: 'They stand with their belly button pointing at the target.',
      games: ['bowling'],
    },
  ];

  function getSkill(id) {
    return KIDS_SKILLS.find((s) => s.id === id) || null;
  }

  function skillIds() {
    return KIDS_SKILLS.map((s) => s.id);
  }

  /** Focus skill: parent override (if a known id) else the game's skillId else the first skill. */
  function resolveFocusSkill(coachSkill, gameSkillId) {
    return getSkill(coachSkill) || getSkill(gameSkillId) || KIDS_SKILLS[0];
  }

  /** Rotating say-cue: one cue per swing, cycling through the skill's variants. */
  function cueForSwing(skill, swingCount) {
    const s = typeof skill === 'string' ? getSkill(skill) : skill;
    if (!s || !Array.isArray(s.say) || !s.say.length) return '';
    const n = Math.max(0, Math.floor(Number(swingCount)) || 0);
    return s.say[n % s.say.length];
  }

  function getSkillCount(badges, playerId, skillId) {
    const n = badges && badges[playerId] && badges[playerId][skillId];
    return Number.isFinite(n) ? n : 0;
  }

  function isBadgeEarned(badges, playerId, skillId) {
    return getSkillCount(badges, playerId, skillId) >= BADGE_THRESHOLD;
  }

  /** Add one success. Returns a new badges object and earnedNow=true only on the crossing success. */
  function addSkillSuccess(badges, playerId, skillId) {
    const src = badges && typeof badges === 'object' ? badges : {};
    if (!playerId || !getSkill(skillId)) return { badges: src, earnedNow: false };
    const before = getSkillCount(src, playerId, skillId);
    const after = Math.min(MAX_COUNT, before + 1);
    const next = { ...src, [playerId]: { ...(src[playerId] || {}), [skillId]: after } };
    return { badges: next, earnedNow: before < BADGE_THRESHOLD && after >= BADGE_THRESHOLD };
  }

  /** Legacy shape for the old Parent Whisper Bar: [{ say, dont }] derived from the ladder. */
  function deriveParentCues() {
    return KIDS_SKILLS.map((s) => ({ say: s.say[0], dont: s.skip }));
  }

  const api = {
    KIDS_SKILLS,
    BADGE_THRESHOLD,
    MAX_COUNT,
    getSkill,
    skillIds,
    resolveFocusSkill,
    cueForSwing,
    getSkillCount,
    isBadgeEarned,
    addSkillSuccess,
    deriveParentCues,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof root !== 'undefined' && root) root.ShotLabKidsSkills = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
