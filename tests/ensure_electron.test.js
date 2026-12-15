'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const {
  binaryRelPath, cacheRoots, electronArch, ensureElectron, findCachedZip,
} = require('../tools/ensure_electron');

function tmpDir(t) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ensure-electron-'));
  t.after(() => fs.rmSync(d, { recursive: true, force: true }));
  return d;
}

function fakeShotlab(root, { version = '35.7.5', installJs = true } = {}) {
  const dir = path.join(root, 'node_modules', 'electron');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'electron', version }));
  if (installJs) fs.writeFileSync(path.join(dir, 'install.js'), '// stub');
  return dir;
}

function cacheZip(cacheRoot, hash, version, platform = 'win32', arch = 'x64') {
  const d = path.join(cacheRoot, hash);
  fs.mkdirSync(d, { recursive: true });
  const f = path.join(d, `electron-v${version}-${platform}-${arch}.zip`);
  fs.writeFileSync(f, 'PK');
  return f;
}

const quiet = () => {};

test('binary paths and arch names match electron\'s own layout', () => {
  assert.equal(binaryRelPath('win32'), 'electron.exe');
  assert.equal(binaryRelPath('darwin'), 'Electron.app/Contents/MacOS/Electron');
  assert.equal(binaryRelPath('linux'), 'electron');
  assert.equal(electronArch('x64'), 'x64');
  assert.equal(electronArch('x32'), 'ia32');
});

test('cache roots follow @electron/get (override first, then the OS cache)', () => {
  assert.deepStrictEqual(cacheRoots({ LOCALAPPDATA: 'C:\\L' }, 'win32', '/h'), [path.join('C:\\L', 'electron', 'Cache')]);
  assert.deepStrictEqual(cacheRoots({ electron_config_cache: '/c' }, 'linux', '/h'), ['/c', path.join('/h', '.cache', 'electron')]);
  assert.deepStrictEqual(cacheRoots({}, 'darwin', '/h'), [path.join('/h', 'Library', 'Caches', 'electron')]);
});

test('findCachedZip finds the exact version in a hash folder and ignores other versions/arches', (t) => {
  const root = tmpDir(t);
  cacheZip(root, 'aaa', '35.7.4');
  cacheZip(root, 'bbb', '35.7.5', 'win32', 'arm64');
  const want = cacheZip(root, 'ccc', '35.7.5');
  assert.equal(findCachedZip([path.join(root, 'missing'), root], '35.7.5', 'win32', 'x64'), want);
  assert.equal(findCachedZip([root], '36.0.0', 'win32', 'x64'), null);
});

test('already installed: nothing runs', (t) => {
  const root = tmpDir(t);
  const dir = fakeShotlab(root);
  fs.mkdirSync(path.join(dir, 'dist'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'dist', 'electron.exe'), 'x');
  const calls = [];
  const res = ensureElectron(root, { platform: 'win32', run: (...a) => calls.push(a) || 0, log: quiet });
  assert.deepStrictEqual(res, { ok: true, via: 'present' });
  assert.equal(calls.length, 0);
});

test('install.js working is enough (no tar)', (t) => {
  const root = tmpDir(t);
  const dir = fakeShotlab(root);
  const calls = [];
  const run = (cmd, args) => {
    calls.push([cmd, args]);
    fs.mkdirSync(path.join(dir, 'dist'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'dist', 'electron.exe'), 'x');
    return 0;
  };
  const res = ensureElectron(root, { platform: 'win32', run, log: quiet, env: {} });
  assert.deepStrictEqual(res, { ok: true, via: 'install.js' });
  assert.equal(calls.length, 1);
  assert.equal(calls[0][1][0], path.join(dir, 'install.js'));
});

test('Node 26 rig case: install.js exits 0 with only locales/ -> unpack the cached zip with tar, write path.txt', (t) => {
  const root = tmpDir(t);
  const dir = fakeShotlab(root);
  const local = tmpDir(t);
  const zip = cacheZip(path.join(local, 'electron', 'Cache'), 'f71d58', '35.7.5');
  const calls = [];
  const run = (cmd, args) => {
    calls.push([cmd, args]);
    if (cmd === 'tar') {
      assert.deepStrictEqual(args, ['-xf', zip, '-C', path.join(dir, 'dist')]);
      fs.writeFileSync(path.join(dir, 'dist', 'electron.exe'), 'x');
    } else {
      fs.mkdirSync(path.join(dir, 'dist', 'locales'), { recursive: true }); // the half-finished extract
    }
    return 0;
  };
  const res = ensureElectron(root, { platform: 'win32', arch: 'x64', run, log: quiet, env: { LOCALAPPDATA: local } });
  assert.deepStrictEqual(res, { ok: true, via: 'cache' });
  assert.deepStrictEqual(calls.map((c) => c[0]), [process.execPath, 'tar']);
  assert.equal(fs.readFileSync(path.join(dir, 'path.txt'), 'utf8'), 'electron.exe');
});

test('no cached zip, or tar failing -> not ok (callers show their error)', (t) => {
  const root = tmpDir(t);
  fakeShotlab(root);
  const local = tmpDir(t);
  const noCache = ensureElectron(root, { platform: 'win32', run: () => 0, log: quiet, env: { LOCALAPPDATA: local } });
  assert.deepStrictEqual(noCache, { ok: false, via: null });

  cacheZip(path.join(local, 'electron', 'Cache'), 'h', '35.7.5');
  const tarFails = ensureElectron(root, {
    platform: 'win32', arch: 'x64', run: (cmd) => (cmd === 'tar' ? 1 : 0), log: quiet, env: { LOCALAPPDATA: local },
  });
  assert.deepStrictEqual(tarFails, { ok: false, via: null });
});

test('no node_modules/electron at all -> not ok without running anything', (t) => {
  const root = tmpDir(t);
  const calls = [];
  const res = ensureElectron(root, { platform: 'win32', run: (...a) => calls.push(a) || 0, log: quiet });
  assert.deepStrictEqual(res, { ok: false, via: null });
  assert.equal(calls.length, 0);
});

test('launchers and the rig updater all use the helper', () => {
  const ROOT = path.join(__dirname, '..');
  for (const f of ['launch_shotlab.bat', 'install_rig_shortcut.bat']) {
    assert.ok(fs.readFileSync(path.join(ROOT, f), 'utf8').includes('node "tools\\ensure_electron.js"'), f);
  }
  assert.ok(fs.readFileSync(path.join(ROOT, 'engine', 'rigUpdater.js'), 'utf8').includes('ensure_electron.js'));
});
