'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { APP_USER_MODEL_ID } = require('../windowPolicy');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

test('main.js uses the shared AppUserModelID constant', () => {
  assert.match(read('main.js'), /app\.setAppUserModelId\(APP_USER_MODEL_ID\)/);
  assert.match(APP_USER_MODEL_ID, /^[A-Za-z0-9]+(\.[A-Za-z0-9]+)+$/);
});

test('installer stamps the same AppUserModelID on the shortcuts', () => {
  const bat = read('install_rig_shortcut.bat');
  const m = bat.match(/set "SL_AUMID=([^"]+)"/);
  assert.ok(m, 'SL_AUMID not set in install_rig_shortcut.bat');
  assert.equal(m[1], APP_USER_MODEL_ID);
  assert.match(bat, /set_shortcut_aumid\.ps1/);
  assert.ok(bat.indexOf('$s.Save();') < bat.indexOf('-File $env:SL_AUMID_PS'), 'must stamp after Save()');
  assert.match(bat, /unpin it and pin ShotLab again/);
});

test('shortcut script sets PKEY_AppUserModel_ID and never fails the install', () => {
  const ps = read('tools/set_shortcut_aumid.ps1');
  assert.match(ps, /9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3/);
  assert.match(ps, /pid = 5/);
  assert.match(ps, /SHGetPropertyStoreFromParsingName/);
  assert.match(ps, /Write-Warning/);
  assert.match(ps, /exit 0/);
});

test('setAppDetails is win32-guarded and carries the AUMID and icon', () => {
  const main = read('main.js');
  const i = main.indexOf('mainWindow.setAppDetails(');
  assert.ok(i > 0);
  assert.match(main.slice(i - 250, i), /process\.platform === 'win32'/);
  const block = main.slice(i, i + 600);
  assert.match(block, /appId: APP_USER_MODEL_ID/);
  assert.match(block, /icon\.ico/);
  assert.match(block, /launch_shotlab\.vbs|launcher/);
  assert.match(block, /relaunchDisplayName: 'ShotLab'/);
});

test('installer keeps its LF line endings (no stray CR)', () => {
  assert.equal(/\r/.test(read('install_rig_shortcut.bat')), false);
});
