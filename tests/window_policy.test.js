'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { WINDOW_TITLE, isDevMode, menuPolicy } = require('../windowPolicy');

test('production launch is not dev mode', () => {
  assert.equal(isDevMode(['electron.exe', '.'], {}), false);
  assert.equal(isDevMode(undefined, undefined), false);
});

test('dev flags and SHOTLAB_DEV enable dev mode', () => {
  assert.equal(isDevMode(['electron.exe', '.', '--console'], {}), true);
  assert.equal(isDevMode(['electron.exe', '.', '--DEV'], {}), true);
  assert.equal(isDevMode(['electron.exe', '.', '--demo'], {}), true);
  assert.equal(isDevMode(['electron.exe', '.'], { SHOTLAB_DEV: '1' }), true);
});

test('menu is removed only outside dev mode', () => {
  assert.equal(menuPolicy(false, 'win32').removeMenu, true);
  assert.equal(menuPolicy(false, 'linux').removeMenu, true);
  assert.equal(menuPolicy(true, 'win32').removeMenu, false);
});

test('macOS always keeps its app menu (Cmd+Q, copy/paste)', () => {
  assert.equal(menuPolicy(false, 'darwin').removeMenu, false);
});

test('window title is plain ShotLab in HTML and main process', () => {
  assert.equal(WINDOW_TITLE, 'ShotLab');
  const html = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'index.html'), 'utf8');
  assert.match(html, /<title>ShotLab<\/title>/);
  const main = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  assert.match(main, /title: WINDOW_TITLE/);
  assert.match(main, /page-title-updated/);
});
