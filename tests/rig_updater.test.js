'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, execFile } = require('node:child_process');
const { promisify } = require('node:util');

const execFileNode = promisify(execFile);
const ROOT = path.resolve(__dirname, '..');
const { createRigUpdater, isValidGitRef, splitUpstreamRef } = require('../engine/rigUpdater');

/** The npm arguments of a call, however the platform spells it (Windows goes through cmd.exe). */
function npmArgs(cmd, args) {
  if (cmd === 'npm' || cmd === 'npm.cmd') return args;
  const line = args[args.length - 1];
  return typeof line === 'string' && line.startsWith('npm.cmd ') ? line.split(' ').slice(1) : null;
}

function runGitSync(cwd, args) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: 'Test Bot',
      GIT_AUTHOR_EMAIL: 'bot@example.com',
      GIT_COMMITTER_NAME: 'Test Bot',
      GIT_COMMITTER_EMAIL: 'bot@example.com',
      GIT_TERMINAL_PROMPT: '0',
    },
  }).trim();
}

function makeTempWorkspace(t) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'shotlab-upd-'));
  t.after(() => {
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
  });
  return tmp;
}

function createRepoFixture(baseDir, name = 'shotlab', files = {}) {
  const bareDir = path.join(baseDir, `${name}-remote.git`);
  const seedDir = path.join(baseDir, `${name}-seed`);
  const rigDir = path.join(baseDir, `${name}-rig`);

  fs.mkdirSync(bareDir, { recursive: true });
  runGitSync(bareDir, ['init', '--bare', '--initial-branch=main']);

  runGitSync(baseDir, ['clone', bareDir, seedDir]);
  runGitSync(seedDir, ['checkout', '-B', 'main']);
  fs.writeFileSync(path.join(seedDir, '.gitignore'), 'data/\nnode_modules/\n', 'utf8');
  fs.writeFileSync(path.join(seedDir, 'package.json'), '{"name":"shotlab","version":"1.0.0"}\n', 'utf8');
  fs.writeFileSync(path.join(seedDir, 'app.txt'), 'v1\n', 'utf8');
  for (const [rel, content] of Object.entries(files)) {
    const dest = path.join(seedDir, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, content, 'utf8');
  }
  runGitSync(seedDir, ['add', '.']);
  runGitSync(seedDir, ['commit', '-m', 'Initial release v1']);
  runGitSync(seedDir, ['push', '-u', 'origin', 'main']);

  runGitSync(baseDir, ['clone', '-b', 'main', bareDir, rigDir]);
  // Simulate existing installed node_modules/electron and ignored user data/
  fs.mkdirSync(path.join(rigDir, 'node_modules', 'electron'), { recursive: true });
  fs.mkdirSync(path.join(rigDir, 'data'), { recursive: true });
  fs.writeFileSync(path.join(rigDir, 'data', 'swings.sqlite'), 'user-swing-db-bytes', 'utf8');
  fs.writeFileSync(path.join(rigDir, 'data', 'state.json'), '{"tier":"scratch"}', 'utf8');

  return { bareDir, seedDir, rigDir };
}

test('isValidGitRef & splitUpstreamRef reject flag injection and parse valid refs', () => {
  assert.equal(isValidGitRef('origin'), true);
  assert.equal(isValidGitRef('feature/shot-shapes'), true);
  assert.equal(isValidGitRef('--upload-pack=evil'), false);
  assert.equal(isValidGitRef('../HEAD'), false);
  assert.equal(isValidGitRef('main@{0}'), false);
  assert.equal(isValidGitRef(''), false);

  assert.deepStrictEqual(splitUpstreamRef('origin/main'), {
    remote: 'origin',
    remoteBranch: 'main',
    upstreamRef: 'origin/main',
  });
  assert.deepStrictEqual(splitUpstreamRef('origin/feat/v2'), {
    remote: 'origin',
    remoteBranch: 'feat/v2',
    upstreamRef: 'origin/feat/v2',
  });
  assert.equal(splitUpstreamRef('--bad/main'), null);
  assert.equal(splitUpstreamRef('origin'), null);
});

test('rigUpdater detects up-to-date, incoming commits, pulls cleanly and preserves data/', async (t) => {
  const tmp = makeTempWorkspace(t);
  const { seedDir, rigDir } = createRepoFixture(tmp, 'shotlab');

  const npmCalls = [];
  const updater = createRigUpdater({
    shotlabDir: rigDir,
    execFileAsync: async (cmd, args, opts) => {
      const npm = npmArgs(cmd, args);
      if (npm) {
        npmCalls.push({ cmd: 'npm', args: npm, cwd: opts.cwd });
        return { stdout: 'mock npm ok', stderr: '' };
      }
      return execFileNode(cmd, args, opts);
    },
  });

  // 1. Up to date
  const st0 = await updater.checkUpdates({ fetch: true });
  assert.equal(st0.ok, true);
  assert.equal(st0.anyUpdateAvailable, false);
  assert.equal(st0.totalBehind, 0);
  const sl0 = st0.targets.find((x) => x.id === 'shotlab');
  assert.equal(sl0.status, 'up_to_date');
  assert.equal(sl0.branch, 'main');

  // 2. Push 2 commits to remote
  fs.writeFileSync(path.join(seedDir, 'app.txt'), 'v2\n', 'utf8');
  runGitSync(seedDir, ['add', 'app.txt']);
  runGitSync(seedDir, ['commit', '-m', 'Add wind drift visualization']);
  fs.writeFileSync(path.join(seedDir, 'app.txt'), 'v3\n', 'utf8');
  runGitSync(seedDir, ['add', 'app.txt']);
  runGitSync(seedDir, ['commit', '-m', 'Polish 3D chase camera']);
  runGitSync(seedDir, ['push', 'origin', 'main']);

  const st1 = await updater.checkUpdates({ fetch: true });
  assert.equal(st1.ok, true);
  assert.equal(st1.anyUpdateAvailable, true);
  assert.equal(st1.totalBehind, 2);
  const sl1 = st1.targets.find((x) => x.id === 'shotlab');
  assert.equal(sl1.status, 'update_available');
  assert.equal(sl1.canAutoUpdate, true);
  assert.equal(sl1.commits.length, 2);
  assert.equal(sl1.commits[0].subject, 'Polish 3D chase camera');

  // 3. Untracked file should NOT block update
  fs.writeFileSync(path.join(rigDir, 'rig-notes.txt'), 'untracked note', 'utf8');

  const apply1 = await updater.applyUpdate({ target: 'shotlab' });
  assert.equal(apply1.ok, true);
  assert.equal(apply1.needsRestart, true);
  assert.deepStrictEqual(apply1.updatedTargets, ['shotlab']);
  assert.equal(apply1.results[0].depsUpdated, false); // JS-only commit skips npm install
  assert.equal(npmCalls.length, 0);
  assert.equal(fs.readFileSync(path.join(rigDir, 'app.txt'), 'utf8'), 'v3\n');
  assert.equal(fs.readFileSync(path.join(rigDir, 'data', 'swings.sqlite'), 'utf8'), 'user-swing-db-bytes');
  assert.equal(fs.readFileSync(path.join(rigDir, 'data', 'state.json'), 'utf8'), '{"tier":"scratch"}');
  assert.equal(apply1.status.anyUpdateAvailable, false);

  // 4. package-lock.json change triggers npm install
  fs.writeFileSync(path.join(seedDir, 'package-lock.json'), '{"lockfileVersion":3}\n', 'utf8');
  runGitSync(seedDir, ['add', 'package-lock.json']);
  runGitSync(seedDir, ['commit', '-m', 'Bump Electron lockfile']);
  runGitSync(seedDir, ['push', 'origin', 'main']);

  const apply2 = await updater.applyUpdate({ target: 'shotlab' });
  assert.equal(apply2.ok, true);
  assert.equal(apply2.results[0].depsUpdated, true);
  assert.equal(npmCalls.length, 1);
  assert.deepStrictEqual(npmCalls[0].args, ['install', '--no-audit', '--no-fund']);
});

test('rigUpdater blocks dirty tracked checkouts, detects diverged branches & handles offline remotes', async (t) => {
  const tmp = makeTempWorkspace(t);
  const { bareDir, seedDir, rigDir } = createRepoFixture(tmp, 'dirty');
  const updater = createRigUpdater({ shotlabDir: rigDir });

  // Push upstream commit
  fs.writeFileSync(path.join(seedDir, 'app.txt'), 'upstream-v2\n', 'utf8');
  runGitSync(seedDir, ['add', 'app.txt']);
  runGitSync(seedDir, ['commit', '-m', 'Upstream v2']);
  runGitSync(seedDir, ['push', 'origin', 'main']);

  // Dirty tracked file on rig blocks update
  fs.writeFileSync(path.join(rigDir, 'app.txt'), 'local-hack\n', 'utf8');
  const dirtySt = await updater.checkUpdates({ fetch: true });
  const slDirty = dirtySt.targets.find((x) => x.id === 'shotlab');
  assert.equal(slDirty.status, 'dirty');
  assert.equal(slDirty.canAutoUpdate, false);
  assert.equal(dirtySt.anyUpdateAvailable, false);

  const blocked = await updater.applyUpdate({ target: 'shotlab' });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.needsRestart, false);
  assert.equal(fs.readFileSync(path.join(rigDir, 'app.txt'), 'utf8'), 'local-hack\n');

  // Clean local hack & create diverging local commit
  runGitSync(rigDir, ['checkout', '--', 'app.txt']);
  fs.writeFileSync(path.join(rigDir, 'local-only.txt'), 'diverged\n', 'utf8');
  runGitSync(rigDir, ['add', 'local-only.txt']);
  runGitSync(rigDir, ['commit', '-m', 'Local diverged commit']);
  const divSt = await updater.checkUpdates({ fetch: true });
  const slDiv = divSt.targets.find((x) => x.id === 'shotlab');
  assert.equal(slDiv.status, 'diverged');
  assert.equal(slDiv.ahead, 1);
  assert.equal(slDiv.behind, 1);
  assert.equal(slDiv.canAutoUpdate, false);

  // Offline / unreachable remote
  fs.rmSync(bareDir, { recursive: true, force: true });
  const offSt = await updater.checkUpdates({ fetch: true });
  const slOff = offSt.targets.find((x) => x.id === 'shotlab');
  assert.equal(slOff.status, 'offline');
  assert.equal(slOff.canAutoUpdate, false);
});

test('rigUpdater discovers sibling SimWatch repo, deduplicates shared checkouts, and enforces mutex', async (t) => {
  const tmp = makeTempWorkspace(t);

  // Case A: sibling sim-watch checkout
  const parentA = path.join(tmp, 'sibling-layout');
  fs.mkdirSync(parentA, { recursive: true });
  const sl = createRepoFixture(parentA, 'shotlab');
  const sw = createRepoFixture(parentA, 'sim-watch', { 'simwatch.py': 'print("v1")\n' });
  const shotlabCheckout = path.join(parentA, 'shotlab');
  const simwatchCheckout = path.join(parentA, 'sim-watch');
  fs.renameSync(sl.rigDir, shotlabCheckout);
  fs.renameSync(sw.rigDir, simwatchCheckout);

  fs.writeFileSync(path.join(sw.seedDir, 'simwatch.py'), 'print("v2")\n', 'utf8');
  runGitSync(sw.seedDir, ['add', 'simwatch.py']);
  runGitSync(sw.seedDir, ['commit', '-m', 'SimWatch improve Launch Pro reconnect']);
  runGitSync(sw.seedDir, ['push', 'origin', 'main']);

  const updaterA = createRigUpdater({ shotlabDir: shotlabCheckout });
  const stA = await updaterA.checkUpdates({ fetch: true });
  const simTgt = stA.targets.find((x) => x.id === 'simwatch');
  assert.equal(simTgt.installed, true);
  assert.equal(simTgt.sharedWithShotlab, false);
  assert.equal(simTgt.status, 'update_available');
  assert.equal(simTgt.behind, 1);

  // Overlapping check returns busy: true
  const slowUpdater = createRigUpdater({
    shotlabDir: shotlabCheckout,
    execFileAsync: async (cmd, args, opts) => {
      if (args[0] === 'fetch') await new Promise((r) => setTimeout(r, 80));
      return execFileNode(cmd, args, opts);
    },
  });
  const [r1, r2] = await Promise.all([
    slowUpdater.checkUpdates({ fetch: true }),
    slowUpdater.checkUpdates({ fetch: true }),
  ]);
  assert.equal([r1.busy, r2.busy].filter(Boolean).length, 1);

  const applySim = await updaterA.applyUpdate({ target: 'all' });
  assert.equal(applySim.ok, true);
  assert.equal(applySim.simwatchUpdated, true);
  assert.equal(applySim.needsRestart, false);
  assert.equal(fs.readFileSync(path.join(simwatchCheckout, 'simwatch.py'), 'utf8'), 'print("v2")\n');

  // Case B: ShotLab nested inside a shared SimWatch repo -> deduplicated
  const parentB = path.join(tmp, 'shared-layout');
  fs.mkdirSync(parentB, { recursive: true });
  const shared = createRepoFixture(parentB, 'mono', {
    'simwatch.py': 'print("shared")\n',
    'shotlab/package.json': '{"name":"shotlab"}\n',
  });
  fs.mkdirSync(path.join(shared.rigDir, 'shotlab', 'node_modules', 'electron'), { recursive: true });
  const updaterB = createRigUpdater({
    shotlabDir: path.join(shared.rigDir, 'shotlab'),
    companionRoot: shared.rigDir,
  });
  const stB = await updaterB.checkUpdates({ fetch: true });
  const slB = stB.targets.find((x) => x.id === 'shotlab');
  const swB = stB.targets.find((x) => x.id === 'simwatch');
  assert.equal(slB.sharedWithShotlab, false);
  assert.equal(swB.sharedWithShotlab, true);
});

test('rigUpdater handles detached HEAD, no_upstream, non-main branches, npm EBUSY warning, and SimWatch pip/shared diffs', async (t) => {
  const tmp = makeTempWorkspace(t);

  // 1. Detached HEAD & no_upstream on a local repo without remotes
  const loneDir = path.join(tmp, 'lone-repo');
  fs.mkdirSync(loneDir, { recursive: true });
  runGitSync(loneDir, ['init', '--initial-branch=main']);
  fs.writeFileSync(path.join(loneDir, 'a.txt'), '1\n', 'utf8');
  runGitSync(loneDir, ['add', '.']);
  runGitSync(loneDir, ['commit', '-m', 'Initial']);
  const loneUpdater = createRigUpdater({ shotlabDir: loneDir });

  const noUp = await loneUpdater.checkUpdates({ fetch: true });
  assert.equal(noUp.fetched, true);
  assert.equal(noUp.targets[0].status, 'no_upstream');

  const sha = runGitSync(loneDir, ['rev-parse', 'HEAD']);
  runGitSync(loneDir, ['checkout', '--detach', sha]);
  const det = await loneUpdater.checkUpdates({ fetch: false });
  assert.equal(det.fetched, false);
  assert.equal(det.targets[0].status, 'detached');

  // 2. Non-main branch without @{u} resolves origin/<branch>, not origin/main
  const { seedDir, rigDir } = createRepoFixture(tmp, 'branchy');
  runGitSync(seedDir, ['checkout', '-b', 'rig-beta']);
  fs.writeFileSync(path.join(seedDir, 'beta.txt'), 'b1\n', 'utf8');
  runGitSync(seedDir, ['add', 'beta.txt']);
  runGitSync(seedDir, ['commit', '-m', 'Beta base']);
  runGitSync(seedDir, ['push', 'origin', 'rig-beta']);
  runGitSync(rigDir, ['fetch', 'origin']);
  runGitSync(rigDir, ['checkout', '-B', 'rig-beta', 'origin/rig-beta']);
  runGitSync(rigDir, ['branch', '--unset-upstream']);
  fs.writeFileSync(path.join(seedDir, 'beta.txt'), 'b2\n', 'utf8');
  runGitSync(seedDir, ['add', 'beta.txt']);
  runGitSync(seedDir, ['commit', '-m', 'Beta update 2']);
  runGitSync(seedDir, ['push', 'origin', 'rig-beta']);

  const branchUpdater = createRigUpdater({ shotlabDir: rigDir });
  const branchSt = await branchUpdater.checkUpdates({ fetch: true });
  assert.equal(branchSt.targets[0].upstreamRef, 'origin/rig-beta');
  assert.equal(branchSt.targets[0].status, 'update_available');
  assert.equal(branchSt.targets[0].behind, 1);

  // 3. Windows npm EBUSY failure still preserves needsRestart: true after git pull succeeds
  fs.writeFileSync(path.join(seedDir, 'package-lock.json'), '{"lockfileVersion":3}\n', 'utf8');
  runGitSync(seedDir, ['add', 'package-lock.json']);
  runGitSync(seedDir, ['commit', '-m', 'Lock bump on beta']);
  runGitSync(seedDir, ['push', 'origin', 'rig-beta']);

  const winCmdCalls = [];
  const winFailUpdater = createRigUpdater({
    shotlabDir: rigDir,
    platform: 'win32',
    execFileAsync: async (cmd, args, opts) => {
      if (String(cmd).toLowerCase().endsWith('cmd.exe') && args.some((a) => String(a).includes('npm.cmd'))) {
        winCmdCalls.push({ cmd, args, shell: opts.shell });
        const err = new Error('EBUSY: resource busy or locked');
        err.stderr = 'npm ERR! EBUSY electron.exe locked';
        throw err;
      }
      return execFileNode(cmd, args, opts);
    },
  });
  const winApply = await winFailUpdater.applyUpdate({ target: 'shotlab' });
  assert.equal(winCmdCalls.length, 1);
  assert.equal(winCmdCalls[0].shell, false);
  assert.equal(winApply.ok, true);
  assert.equal(winApply.needsRestart, true);
  assert.deepStrictEqual(winApply.updatedTargets, ['shotlab']);
  assert.match(winApply.results[0].depsWarning || '', /EBUSY/);

  // 4. Shared SimWatch + nested shotlab/ runs --relative diff & root requirements.txt pip update
  const sharedParent = path.join(tmp, 'shared-deps');
  fs.mkdirSync(sharedParent, { recursive: true });
  const shared = createRepoFixture(sharedParent, 'combo', {
    'simwatch.py': 'print("v1")\n',
    'requirements.txt': 'pyyaml==6.0\n',
    'shotlab/package.json': '{"name":"shotlab"}\n',
  });
  const nestedShotlab = path.join(shared.rigDir, 'shotlab');
  fs.mkdirSync(path.join(nestedShotlab, 'node_modules', 'electron'), { recursive: true });
  const venvPy = process.platform === 'win32'
    ? path.join(shared.rigDir, '.venv', 'Scripts', 'python.exe')
    : path.join(shared.rigDir, '.venv', 'bin', 'python');
  fs.mkdirSync(path.dirname(venvPy), { recursive: true });
  fs.writeFileSync(venvPy, '', 'utf8');

  fs.writeFileSync(path.join(shared.seedDir, 'shotlab', 'package.json'), '{"name":"shotlab","version":"1.0.1"}\n', 'utf8');
  fs.writeFileSync(path.join(shared.seedDir, 'requirements.txt'), 'pyyaml==6.0.2\n', 'utf8');
  runGitSync(shared.seedDir, ['add', 'shotlab/package.json', 'requirements.txt']);
  runGitSync(shared.seedDir, ['commit', '-m', 'Update shared shotlab + simwatch deps']);
  runGitSync(shared.seedDir, ['push', 'origin', 'main']);

  const depCalls = [];
  const sharedUpdater = createRigUpdater({
    shotlabDir: nestedShotlab,
    companionRoot: shared.rigDir,
    execFileAsync: async (cmd, args, opts) => {
      const npm = npmArgs(cmd, args);
      if (npm || cmd === venvPy || cmd === 'node') {
        depCalls.push({ cmd: npm ? 'npm' : cmd, args: npm || args, cwd: opts.cwd });
        return { stdout: 'ok', stderr: '' };
      }
      return execFileNode(cmd, args, opts);
    },
  });
  const sharedApply = await sharedUpdater.applyUpdate({ target: 'all' });
  assert.equal(sharedApply.ok, true);
  assert.equal(sharedApply.needsRestart, true);
  assert.equal(sharedApply.simwatchUpdated, true);
  assert.equal(sharedApply.results[0].depsUpdated, true);
  assert.equal(depCalls.some((c) => c.cmd === 'npm' && c.cwd === nestedShotlab), true);
  assert.equal(depCalls.some((c) => c.cmd === venvPy && c.args.includes('requirements.txt') && c.cwd === shared.rigDir), true);
  // npm 11+ skips Electron's download script: the updater then runs tools/ensure_electron.js on the checkout.
  assert.equal(depCalls.some((c) => c.cmd === 'node' && /ensure_electron\.js$/.test(c.args[0]) && c.args[1] === nestedShotlab), true);
});

test('Rig updater IPC wiring, CSP-clean modal HTML, and Windows launcher scripts are present', () => {
  const mainJs = fs.readFileSync(path.join(ROOT, 'main.js'), 'utf8');
  const preloadJs = fs.readFileSync(path.join(ROOT, 'preload.js'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(ROOT, 'renderer', 'index.html'), 'utf8');
  const launchBat = fs.readFileSync(path.join(ROOT, 'launch_shotlab.bat'), 'utf8');
  const installBat = fs.readFileSync(path.join(ROOT, 'install_rig_shortcut.bat'), 'utf8');

  for (const ch of ['shotlab:get-update-status', 'shotlab:check-updates', 'shotlab:apply-update', 'shotlab:relaunch-app']) {
    assert.ok(mainJs.includes(ch), `main.js must handle ${ch}`);
    assert.ok(preloadJs.includes(ch), `preload.js must invoke ${ch}`);
  }
  assert.ok(mainJs.includes('app.relaunch('), 'main.js must invoke app.relaunch');
  assert.ok(mainJs.includes('releaseSingleInstanceLock'), 'main.js must release single instance lock before relaunch');
  assert.ok(mainJs.includes('SHOTLAB_DISABLE_AUTO_UPDATE_CHECK'), 'main.js must support disabling background update check in headless/test runs');

  assert.ok(indexHtml.includes('id="btn-updates"'));
  assert.ok(indexHtml.includes('id="dlg-updates"'));
  assert.ok(indexHtml.includes('id="btn-upd-all"'));
  assert.ok(indexHtml.includes('id="btn-settings-open-updates"'));
  assert.equal(/<[^>]*\son(click|change|input|load|submit)\s*=/i.test(indexHtml), false, 'index.html must remain free of inline event handlers');

  assert.ok(launchBat.includes('git pull --ff-only origin main'));
  assert.ok(launchBat.includes('rev-parse --is-inside-work-tree'));
  assert.ok(launchBat.includes('electron.exe'));
  assert.ok(installBat.includes('WScript.Shell'));
  assert.ok(installBat.includes('ShotLab.lnk'));
});
