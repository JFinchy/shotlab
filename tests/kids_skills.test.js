'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const SK = require('../renderer/kidsSkills');
const KZ = require('../renderer/kids');
const { sanitizeKidsState, defaultKidsState, sanitizeBadges } = require('../engine/kids_state');

const ORDER = ['safety', 'ready', 'grip', 'watch', 'ticktock', 'finish', 'aim'];
const BAD = /\b(weight|hips?|wrists?|shoulders?|lag|plane|elbows?|posture|rotate|rotation|backswing|downswing|stance)\b/i;

test('ladder order and ids', () => {
  assert.deepEqual(SK.KIDS_SKILLS.map((s) => s.id), ORDER);
  for (const s of SK.KIDS_SKILLS) {
    for (const k of ['icon', 'name', 'badgeName', 'skip', 'show', 'successLooksLike']) assert.ok(s[k], `${s.id}.${k}`);
    assert.equal(typeof s.ageMin, 'number');
    assert.ok(Array.isArray(s.games));
  }
});

test('every game skillId is on the ladder and listed in that skill games', () => {
  for (const g of KZ.KIDS_GAMES) {
    const s = SK.getSkill(g.skillId);
    assert.ok(s, `${g.id} -> ${g.skillId}`);
    assert.ok(s.games.includes(g.id), `${s.id}.games has ${g.id}`);
  }
});

test('say cues: 3 per skill, <= 8 words, no body mechanics', () => {
  for (const s of SK.KIDS_SKILLS) {
    assert.equal(s.say.length, 3, s.id);
    for (const c of s.say) {
      assert.ok(c.trim().split(/\s+/).length <= 8, `${s.id}: ${c}`);
      assert.doesNotMatch(c, BAD, `${s.id}: ${c}`);
    }
  }
});

test('cueForSwing rotates and wraps', () => {
  const s = SK.getSkill('ready');
  assert.equal(SK.cueForSwing(s, 0), s.say[0]);
  assert.equal(SK.cueForSwing(s, 1), s.say[1]);
  assert.equal(SK.cueForSwing(s, 3), s.say[0]);
  assert.equal(SK.cueForSwing('aim', 2), SK.getSkill('aim').say[2]);
  assert.equal(SK.cueForSwing(s, -5), s.say[0]);
  assert.equal(SK.cueForSwing(null, 1), '');
});

test('resolveFocusSkill: override, game skill, fallback', () => {
  assert.equal(SK.resolveFocusSkill('grip', 'aim').id, 'grip');
  assert.equal(SK.resolveFocusSkill(null, 'aim').id, 'aim');
  assert.equal(SK.resolveFocusSkill('bogus', 'nope').id, 'safety');
});

test('badge earned at exactly 3 successes, earnedNow only once', () => {
  let b = {};
  const flags = [];
  for (let i = 0; i < 5; i++) {
    const r = SK.addSkillSuccess(b, 'k1', 'ready');
    b = r.badges;
    flags.push(r.earnedNow);
  }
  assert.deepEqual(flags, [false, false, true, false, false]);
  assert.equal(b.k1.ready, 5);
  assert.ok(SK.isBadgeEarned(b, 'k1', 'ready'));
  assert.ok(!SK.isBadgeEarned(b, 'k1', 'aim'));
});

test('addSkillSuccess is pure, ignores unknown skill, caps at 999', () => {
  const src = { k1: { ready: 1 } };
  const r = SK.addSkillSuccess(src, 'k1', 'ready');
  assert.equal(src.k1.ready, 1);
  assert.equal(r.badges.k1.ready, 2);
  assert.equal(SK.addSkillSuccess(src, 'k1', 'nope').earnedNow, false);
  assert.equal(SK.addSkillSuccess({ k1: { ready: 999 } }, 'k1', 'ready').badges.k1.ready, 999);
});

test('sanitizer: badges drop unknown skills, bad numbers, bad ids', () => {
  const out = sanitizeKidsState({
    badges: {
      k1: { ready: 2, bogus: 3, aim: 'x', grip: -4, watch: 5000, finish: 2.6 },
      a1: { safety: 1 }, p3: { aim: 1 }, p4: { aim: 1 }, p5: { aim: 1 },
      '__proto__': { aim: 1 }, bad: 'str',
    },
  }, defaultKidsState());
  assert.deepEqual(out.badges.k1, { ready: 2, grip: 0, watch: 999, finish: 3 });
  assert.equal(Object.keys(out.badges).length, 5);
  assert.deepEqual(out.badges.p5, { aim: 1 });
});

test('sanitizer: badges persist across patches without badges; coachSkill validated', () => {
  const a = sanitizeKidsState({ badges: { k1: { aim: 3 } }, coachSkill: 'grip' }, defaultKidsState());
  assert.equal(a.coachSkill, 'grip');
  const b = sanitizeKidsState({ teamName: 'X' }, a);
  assert.deepEqual(b.badges, { k1: { aim: 3 } });
  assert.equal(b.coachSkill, 'grip');
  assert.equal(sanitizeKidsState({ coachSkill: 'bogus' }, a).coachSkill, 'grip');
  assert.equal(sanitizeKidsState({ coachSkill: null }, a).coachSkill, null);
  assert.deepEqual(sanitizeBadges('nope'), {});
  assert.deepEqual(defaultKidsState().badges, {});
});

test('PARENT_CUES still exported with say/dont strings; kids.js loads in Node', () => {
  assert.ok(Array.isArray(KZ.PARENT_CUES) && KZ.PARENT_CUES.length === SK.KIDS_SKILLS.length);
  for (const c of KZ.PARENT_CUES) {
    assert.equal(typeof c.say, 'string');
    assert.equal(typeof c.dont, 'string');
    assert.ok(c.say && c.dont);
  }
  assert.ok(KZ.KIDS_GAMES.length >= 4);
});
