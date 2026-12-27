'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const club3d = require('../renderer/clubhead3d');
const svg = require('../renderer/svg');

const spec = (code, category) => ({ code, category });
const strike = (x, y) => ({ location: 'center', severity: 'green', coords: { x, y } });

test('PW, GW, SW and LW use the wedge design; other clubs never do', () => {
  for (const code of ['PW', 'GW', 'SW', 'LW']) {
    assert.equal(svg.usesWedgeDesign(spec(code, 'wedge')), true);
    assert.equal(club3d.resolveClubKind(spec(code, 'wedge')), 'wedge');
    assert.match(svg.renderClubfaceMap(strike(0, 0), spec(code, 'wedge')), /_wedge_face/);
  }
  for (const [code, category] of [['7I', 'mid_iron'], ['4H', 'hybrid'], ['3W', 'wood'], ['DR', 'driver']]) {
    assert.equal(svg.usesWedgeDesign(spec(code, category)), false);
    assert.doesNotMatch(svg.renderClubfaceMap(strike(0, 0), spec(code, category)), /_wedge_face/);
  }
});

test('a wedge listed for the iron look (e.g. PW) switches, the others keep the wedge', () => {
  assert.equal(svg.usesWedgeDesign(spec('PW', 'wedge'), ['PW']), false);
  assert.equal(svg.usesWedgeDesign(spec('SW', 'wedge'), ['PW']), true);
});

test('wedge clubface map has 16 scorelines', () => {
  const out = svg.renderClubfaceMap(strike(0, 0), spec('SW', 'wedge'));
  const templated = out.match(/class="wedge-groove"/g) || [];
  assert.equal(templated.length, 16);
});

test('wedge photo plate keeps its calibration', () => {
  const { cx, cy, rx, ry, src } = club3d.PHOTO_FACE_MAP.wedge;
  assert.ok(src.endsWith('wedge_face.webp'));
  assert.deepEqual({ cx, cy, rx, ry }, { cx: 57, cy: 57, rx: 17.5, ry: 17.5 });
});

test('wedge badge shows the loft tag when clubSpec carries one', () => {
  const sw = { code: 'SW', category: 'wedge' };
  assert.equal(club3d.resolveClubBadge({ ...sw, loftTag: 56 }, 'wedge'), '56° · MILLED TOUR');
  assert.equal(club3d.resolveClubBadge(sw, 'wedge'), 'SW · MILLED TOUR');
  assert.equal(club3d.resolveClubBadge({ ...sw, loftTag: undefined }, 'wedge'), 'SW · MILLED TOUR');
  assert.equal(club3d.resolveClubBadge({ code: '7I', loftTag: 34 }, 'iron'), '7I · FORGED BLADE');
});
