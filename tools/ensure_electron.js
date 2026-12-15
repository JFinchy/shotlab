#!/usr/bin/env node
/**
 * Make sure node_modules/electron has its runtime binary.
 *
 *   node tools/ensure_electron.js [shotlabDir]
 *
 * Why this exists: npm 11+ skips package install scripts unless they're approved, so `npm install` alone never
 * downloads Electron's binary. Running electron's own install.js fixes that on most machines, but on Node 26
 * (seen on a Windows rig, 2026-12-15) its unzip step (extract-zip) exits 0 after the first file and leaves dist/
 * holding only locales/. The zip it downloaded is already verified and sitting in the Electron cache, so the
 * fallback unpacks that copy with the OS's own `tar` (bsdtar, which reads zip; built into Windows 10+).
 *
 * Exit code 0 when the binary is in place afterwards, 1 otherwise.
 */
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

/** Binary path inside node_modules/electron/dist, as electron's path.txt spells it. */
function binaryRelPath(platform = process.platform) {
  if (platform === 'win32') return 'electron.exe';
  if (platform === 'darwin') return 'Electron.app/Contents/MacOS/Electron';
  return 'electron';
}

function electronDir(root) {
  return path.join(root, 'node_modules', 'electron');
}

function isInstalled(root, platform = process.platform) {
  return fs.existsSync(path.join(electronDir(root), 'dist', binaryRelPath(platform)));
}

/** Electron's arch naming (process.arch already matches for x64/arm64/ia32). */
function electronArch(arch = process.arch) {
  return arch === 'x32' ? 'ia32' : arch;
}

/** Where @electron/get keeps downloaded zips: <cacheRoot>/<hash>/<file>.zip. */
function cacheRoots(env = process.env, platform = process.platform, home = os.homedir()) {
  const roots = [];
  if (env.electron_config_cache) roots.push(env.electron_config_cache);
  if (platform === 'win32') {
    if (env.LOCALAPPDATA) roots.push(path.join(env.LOCALAPPDATA, 'electron', 'Cache'));
  } else if (platform === 'darwin') {
    roots.push(path.join(home, 'Library', 'Caches', 'electron'));
  } else {
    roots.push(path.join(env.XDG_CACHE_HOME || path.join(home, '.cache'), 'electron'));
  }
  return roots;
}

/** Newest cached electron-v<version>-<platform>-<arch>.zip under any cache root, else null. */
function findCachedZip(roots, version, platform = process.platform, arch = electronArch()) {
  const name = `electron-v${version}-${platform}-${arch}.zip`;
  const hits = [];
  for (const root of roots) {
    const candidates = [path.join(root, name)];
    let entries = [];
    try {
      entries = fs.readdirSync(root, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const e of entries) {
      if (e.isDirectory()) candidates.push(path.join(root, e.name, name));
    }
    for (const c of candidates) {
      try {
        const st = fs.statSync(c);
        if (st.isFile() && st.size > 0) hits.push({ file: c, mtime: st.mtimeMs });
      } catch {
        // not there
      }
    }
  }
  hits.sort((a, b) => b.mtime - a.mtime);
  return hits.length ? hits[0].file : null;
}

function electronVersion(root) {
  try {
    return JSON.parse(fs.readFileSync(path.join(electronDir(root), 'package.json'), 'utf8')).version || null;
  } catch {
    return null;
  }
}

function defaultRun(cmd, args, opts) {
  const res = spawnSync(cmd, args, { stdio: 'inherit', windowsHide: true, ...opts });
  return res.error ? 1 : res.status;
}

/**
 * Returns { ok, via } where via is 'present' | 'install.js' | 'cache' | null.
 * deps (for tests): run(cmd, args, opts) -> exit code, env, platform, arch, home, log.
 */
function ensureElectron(root, deps = {}) {
  const run = deps.run || defaultRun;
  const env = deps.env || process.env;
  const platform = deps.platform || process.platform;
  const arch = electronArch(deps.arch || process.arch);
  const log = deps.log || ((m) => console.log(`[ShotLab] ${m}`));
  const dir = electronDir(root);

  if (isInstalled(root, platform)) return { ok: true, via: 'present' };
  if (!fs.existsSync(dir)) {
    log('node_modules/electron is missing - run npm install first.');
    return { ok: false, via: null };
  }

  const installJs = path.join(dir, 'install.js');
  if (fs.existsSync(installJs)) {
    run(process.execPath, [installJs], { cwd: root, env });
    if (isInstalled(root, platform)) return { ok: true, via: 'install.js' };
  }

  const version = electronVersion(root);
  const zip = version && findCachedZip(cacheRoots(env, platform, deps.home || os.homedir()), version, platform, arch);
  if (!zip) {
    log(`Electron ${version || '?'} did not install and no downloaded copy is in the Electron cache.`);
    return { ok: false, via: null };
  }
  log(`Unpacking the cached Electron ${version} runtime...`);
  const dist = path.join(dir, 'dist');
  fs.mkdirSync(dist, { recursive: true });
  const code = run('tar', ['-xf', zip, '-C', dist], { cwd: root, env });
  if (code !== 0 || !isInstalled(root, platform)) {
    log(`Unpacking ${zip} failed (tar exit ${code}).`);
    return { ok: false, via: null };
  }
  fs.writeFileSync(path.join(dir, 'path.txt'), binaryRelPath(platform));
  return { ok: true, via: 'cache' };
}

module.exports = {
  binaryRelPath,
  cacheRoots,
  electronArch,
  ensureElectron,
  findCachedZip,
  isInstalled,
};

if (require.main === module) {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const res = ensureElectron(root);
  process.exit(res.ok ? 0 : 1);
}
