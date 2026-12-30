'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createPackagedUpdater } = require('../engine/rigUpdater');

test('a packaged build reports itself and never offers or applies a git update', async () => {
  const updater = createPackagedUpdater();
  const status = await updater.checkUpdates({ fetch: true });
  assert.equal(status.packaged, true);
  assert.equal(status.anyUpdateAvailable, false);
  const applied = await updater.applyUpdate({ target: 'all' });
  assert.equal(applied.ok, false);
  assert.equal(applied.needsRestart, false);
});
