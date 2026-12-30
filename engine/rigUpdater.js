/**
 * ShotLab — One-Click Git-Backed Rig Updater (ShotLab + optional SimWatch companion).
 *
 * Safe for unattended sim rigs:
 *  - Only checks tracked files for dirty state (untracked logs, screenshots & git-ignored data/ never block updates).
 *  - Never runs destructive resets or forces pushes; strictly uses `git pull --ff-only`.
 *  - Deduplicates git roots when ShotLab lives inside a SimWatch checkout.
 *  - Serializes all git/install operations behind an in-process mutex.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');

const execFileNode = promisify(execFile);

const GIT_REF_RE = /^[A-Za-z0-9._/@-]+$/;
const VALID_APPLY_TARGETS = new Set(['all', 'shotlab', 'simwatch']);
const ENSURE_ELECTRON_JS = path.resolve(__dirname, '..', 'tools', 'ensure_electron.js');
const ELECTRON_BIN = { win32: 'electron.exe', darwin: 'Electron.app/Contents/MacOS/Electron' };

function isValidGitRef(ref) {
  if (typeof ref !== 'string') return false;
  const s = ref.trim();
  if (!s || s.length > 200) return false;
  if (s.startsWith('-') || s.includes('..') || s.includes('@{') || s.endsWith('/')) return false;
  return GIT_REF_RE.test(s);
}

function splitUpstreamRef(upstreamRef) {
  if (!isValidGitRef(upstreamRef)) return null;
  const s = upstreamRef.trim();
  const idx = s.indexOf('/');
  if (idx <= 0 || idx >= s.length - 1) return null;
  const remote = s.slice(0, idx);
  const remoteBranch = s.slice(idx + 1);
  if (!isValidGitRef(remote) || !isValidGitRef(remoteBranch)) return null;
  return { remote, remoteBranch, upstreamRef: `${remote}/${remoteBranch}` };
}

function safeRealpath(p) {
  try {
    return fs.realpathSync(p);
  } catch {
    return path.resolve(p);
  }
}

function trimErr(err) {
  if (!err) return 'Unknown error';
  const raw = (err.stderr && String(err.stderr).trim())
    || (err.message && String(err.message).trim())
    || String(err);
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  return (lines.slice(0, 3).join(' ') || 'Unknown error').slice(0, 260);
}

function defaultExecFile(cmd, args, opts = {}) {
  return execFileNode(cmd, args, {
    windowsHide: true,
    maxBuffer: 4 * 1024 * 1024,
    ...opts,
  });
}

function createRigUpdater(opts = {}) {
  const shotlabDir = path.resolve(opts.shotlabDir || path.resolve(__dirname, '..'));
  const companionRoot = opts.companionRoot ? path.resolve(opts.companionRoot) : null;
  const env = opts.env || process.env;
  const platform = opts.platform || process.platform;
  const execFn = opts.execFileAsync || defaultExecFile;

  let busy = false;
  let currentOp = null;

  function gitEnv() {
    return {
      ...env,
      GIT_TERMINAL_PROMPT: '0',
      GCM_INTERACTIVE: 'never',
      LC_ALL: 'C',
    };
  }

  async function runGit(cwd, args, timeout = 15000) {
    const res = await execFn('git', args, {
      cwd,
      timeout,
      windowsHide: true,
      maxBuffer: 4 * 1024 * 1024,
      env: gitEnv(),
    });
    return {
      stdout: String(res?.stdout ?? '').trim(),
      stderr: String(res?.stderr ?? '').trim(),
    };
  }

  async function runCmd(cmd, args, cwd, { timeout = 180000, shell = false } = {}) {
    const res = await execFn(cmd, args, {
      cwd,
      timeout,
      shell,
      windowsHide: true,
      maxBuffer: 4 * 1024 * 1024,
      env: { ...env },
    });
    return {
      stdout: String(res?.stdout ?? '').trim(),
      stderr: String(res?.stderr ?? '').trim(),
    };
  }

  function findSimwatchDir() {
    const seen = new Set();
    const candidates = [
      env.SHOTLAB_COMPANION_ROOT ? path.resolve(env.SHOTLAB_COMPANION_ROOT) : null,
      companionRoot,
      path.resolve(shotlabDir, '..'),
      path.resolve(shotlabDir, '..', 'sim-watch'),
      path.resolve(shotlabDir, '..', 'SimWatch'),
    ].filter(Boolean);

    for (const dir of candidates) {
      const resolved = path.resolve(dir);
      if (seen.has(resolved)) continue;
      seen.add(resolved);
      try {
        if (fs.existsSync(path.join(resolved, 'simwatch.py'))) {
          return resolved;
        }
      } catch {
        // ignore fs access issues
      }
    }
    return null;
  }

  function discoverTargets() {
    const simwatchDir = findSimwatchDir();
    return [
      { id: 'shotlab', label: 'ShotLab', dir: shotlabDir },
      { id: 'simwatch', label: 'SimWatch', dir: simwatchDir },
    ];
  }

  async function resolveRepoTopLevel(dir) {
    try {
      const { stdout } = await runGit(dir, ['rev-parse', '--show-toplevel'], 5000);
      return stdout ? safeRealpath(stdout) : null;
    } catch {
      return null;
    }
  }

  async function inspectTarget(target, { fetch = true, sharedRepoRoot = null } = {}) {
    const base = {
      id: target.id,
      label: target.label,
      dir: target.dir || null,
      installed: false,
      sharedWithShotlab: false,
      repoRoot: null,
      status: 'not_found',
      branch: null,
      upstreamRef: null,
      remote: null,
      remoteBranch: null,
      sha: null,
      shortSha: null,
      lastCommit: null,
      ahead: 0,
      behind: 0,
      dirtyFiles: [],
      commits: [],
      canAutoUpdate: false,
      reason: null,
      fetchError: null,
    };

    if (!target.dir || !fs.existsSync(target.dir)) {
      base.status = 'not_found';
      base.reason = target.id === 'simwatch'
        ? 'No standalone SimWatch folder detected next to ShotLab.'
        : 'ShotLab directory not found.';
      return base;
    }

    base.installed = true;

    const isWorkTree = await (async () => {
      try {
        const wt = await runGit(target.dir, ['rev-parse', '--is-inside-work-tree'], 5000);
        return wt.stdout === 'true';
      } catch {
        return false;
      }
    })();
    if (!isWorkTree) {
      base.status = 'not_git';
      base.reason = 'Folder is not a git checkout (cannot auto-pull from GitHub).';
      return base;
    }

    const repoRoot = await resolveRepoTopLevel(target.dir);
    base.repoRoot = repoRoot;
    if (target.id === 'simwatch' && sharedRepoRoot && repoRoot && repoRoot === sharedRepoRoot) {
      base.sharedWithShotlab = true;
      return base;
    }

    try {
      const br = await runGit(target.dir, ['rev-parse', '--abbrev-ref', 'HEAD'], 5000);
      base.branch = br.stdout || null;
    } catch (err) {
      base.status = 'error';
      base.reason = `Could not read branch: ${trimErr(err)}`;
      return base;
    }

    try {
      const [fullSha, shortSha] = await Promise.all([
        runGit(target.dir, ['rev-parse', 'HEAD'], 5000),
        runGit(target.dir, ['rev-parse', '--short', 'HEAD'], 5000),
      ]);
      base.sha = fullSha.stdout || null;
      base.shortSha = shortSha.stdout || null;
    } catch (err) {
      base.status = 'error';
      base.reason = `Could not read commit hash: ${trimErr(err)}`;
      return base;
    }

    try {
      const logRes = await runGit(target.dir, ['log', '-1', '--format=%s%x1f%cr%x1f%cI'], 5000);
      if (logRes.stdout) {
        const [subject = '', relDate = '', isoDate = ''] = logRes.stdout.split('\x1f');
        base.lastCommit = { subject, relDate, isoDate };
      }
    } catch {
      base.lastCommit = null;
    }

    const isDetached = !base.branch || base.branch === 'HEAD';
    let upstream = null;

    if (!isDetached) {
      try {
        const u = await runGit(target.dir, ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}'], 5000);
        upstream = splitUpstreamRef(u.stdout);
      } catch {
        upstream = null;
      }
      if (!upstream && isValidGitRef(base.branch)) {
        try {
          const remotes = await runGit(target.dir, ['remote'], 5000);
          const remoteList = remotes.stdout ? remotes.stdout.split(/\r?\n/).map((r) => r.trim()).filter(Boolean) : [];
          if (remoteList.includes('origin')) {
            let hasOriginBranch = false;
            try {
              await runGit(target.dir, ['rev-parse', '--verify', '--quiet', `refs/remotes/origin/${base.branch}`], 5000);
              hasOriginBranch = true;
            } catch {
              hasOriginBranch = base.branch === 'main';
            }
            if (hasOriginBranch) {
              upstream = splitUpstreamRef(`origin/${base.branch}`);
            }
          }
        } catch {
          upstream = null;
        }
      }
    }

    if (upstream) {
      base.upstreamRef = upstream.upstreamRef;
      base.remote = upstream.remote;
      base.remoteBranch = upstream.remoteBranch;
    }

    if (isDetached) {
      base.status = 'detached';
      base.reason = 'Checkout is in detached HEAD state. Switch to main on the rig to enable one-click updates.';
      return base;
    }

    if (!upstream) {
      base.status = 'no_upstream';
      base.reason = 'No valid git upstream remote branch configured.';
      return base;
    }

    if (fetch) {
      try {
        await runGit(target.dir, ['fetch', '--prune', upstream.remote, upstream.remoteBranch], 20000);
      } catch (err) {
        base.fetchError = trimErr(err);
      }
    }

    let countsKnown = false;
    try {
      const rev = await runGit(target.dir, ['rev-list', '--left-right', '--count', `HEAD...${upstream.upstreamRef}`], 5000);
      const parts = rev.stdout.split(/\s+/);
      if (parts.length >= 2) {
        base.ahead = Math.max(0, Number.parseInt(parts[0], 10) || 0);
        base.behind = Math.max(0, Number.parseInt(parts[1], 10) || 0);
        countsKnown = true;
      }
    } catch (err) {
      if (!base.fetchError) base.fetchError = trimErr(err);
    }

    try {
      const st = await runGit(target.dir, ['status', '--porcelain', '--untracked-files=no'], 5000);
      if (st.stdout) {
        base.dirtyFiles = st.stdout
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean)
          .slice(0, 20);
      }
    } catch {
      base.dirtyFiles = [];
    }

    if (countsKnown && base.behind > 0) {
      try {
        const logOut = await runGit(
          target.dir,
          ['log', `HEAD..${upstream.upstreamRef}`, '-n', '12', '--format=%h%x1f%s%x1f%cr%x1f%an'],
          5000
        );
        if (logOut.stdout) {
          base.commits = logOut.stdout
            .split(/\r?\n/)
            .filter(Boolean)
            .map((line) => {
              const [sha = '', subject = '', relDate = '', author = ''] = line.split('\x1f');
              return { sha, subject, relDate, author };
            });
        }
      } catch {
        base.commits = [];
      }
    }

    if (base.fetchError) {
      base.status = 'offline';
      base.reason = `Could not reach ${upstream.remote}: ${base.fetchError}`;
      base.canAutoUpdate = false;
      return base;
    }

    if (base.dirtyFiles.length > 0) {
      base.status = 'dirty';
      base.reason = `Local tracked modifications in ${base.dirtyFiles.length} file(s); refusing to overwrite.`;
      base.canAutoUpdate = false;
      return base;
    }

    if (base.ahead > 0 && base.behind > 0) {
      base.status = 'diverged';
      base.reason = `Local branch diverged (${base.ahead} ahead, ${base.behind} behind ${upstream.upstreamRef}).`;
      base.canAutoUpdate = false;
      return base;
    }

    if (base.behind > 0 && base.ahead === 0) {
      base.status = 'update_available';
      base.canAutoUpdate = true;
      return base;
    }

    if (base.ahead > 0 && base.behind === 0) {
      base.status = 'ahead';
      base.reason = `Local branch has ${base.ahead} unpushed commit(s).`;
      base.canAutoUpdate = false;
      return base;
    }

    base.status = 'up_to_date';
    base.canAutoUpdate = false;
    return base;
  }

  async function checkUpdatesInternal({ fetch = true } = {}) {
    try {
      await runGit(fs.existsSync(shotlabDir) ? shotlabDir : path.dirname(shotlabDir), ['--version'], 5000);
    } catch {
      return {
        ok: false,
        gitAvailable: false,
        fetched: false,
        checkedAt: new Date().toISOString(),
        error: 'Git was not found in PATH. Install Git for Windows to enable one-click updates.',
        targets: [],
        totalBehind: 0,
        anyUpdateAvailable: false,
      };
    }

    const rawTargets = discoverTargets();
    const shotlabTarget = await inspectTarget(rawTargets[0], { fetch });
    const simwatchTarget = await inspectTarget(rawTargets[1], {
      fetch,
      sharedRepoRoot: shotlabTarget.repoRoot,
    });

    // If SimWatch shares the exact repo root with ShotLab, mirror ShotLab's git metrics cleanly
    if (simwatchTarget.sharedWithShotlab) {
      Object.assign(simwatchTarget, {
        branch: shotlabTarget.branch,
        upstreamRef: shotlabTarget.upstreamRef,
        remote: shotlabTarget.remote,
        remoteBranch: shotlabTarget.remoteBranch,
        sha: shotlabTarget.sha,
        shortSha: shotlabTarget.shortSha,
        lastCommit: shotlabTarget.lastCommit,
        ahead: shotlabTarget.ahead,
        behind: shotlabTarget.behind,
        dirtyFiles: shotlabTarget.dirtyFiles,
        commits: shotlabTarget.commits,
        status: shotlabTarget.status,
        canAutoUpdate: false,
        fetchError: shotlabTarget.fetchError,
        reason: 'Shares the same git checkout as ShotLab (updated together automatically).',
      });
    }

    const targets = [shotlabTarget, simwatchTarget];
    const primaryTargets = targets.filter((t) => !t.sharedWithShotlab);
    const totalBehind = primaryTargets.reduce((acc, t) => acc + (t.behind || 0), 0);
    const anyUpdateAvailable = primaryTargets.some((t) => t.behind > 0 && t.canAutoUpdate);

    return {
      ok: true,
      gitAvailable: true,
      fetched: Boolean(fetch),
      checkedAt: new Date().toISOString(),
      error: null,
      targets,
      totalBehind,
      anyUpdateAvailable,
    };
  }

  /**
   * After npm install: npm 11+ skips Electron's download script, so fetch/unpack the runtime with
   * tools/ensure_electron.js (also used by the .bat launchers). Returns a warning string, or null when fine.
   * Run with `node`, not process.execPath: inside ShotLab that is electron.exe.
   */
  async function ensureElectronBinary(dir) {
    if (fs.existsSync(path.join(dir, 'node_modules', 'electron', 'dist', ELECTRON_BIN[platform] || 'electron'))) {
      return null;
    }
    try {
      // node.exe is a real executable (unlike npm.cmd), so no cmd.exe wrapper and no quoting of paths.
      await runCmd('node', [ENSURE_ELECTRON_JS, dir], dir, { timeout: 300000, shell: false });
      return null;
    } catch (err) {
      return `Updated code, but the Electron runtime did not install: ${trimErr(err)}`;
    }
  }

  async function maybeInstallTargetDeps(target, changedFiles) {
    if (target.id === 'shotlab') {
      const manifestChanged = changedFiles.some((f) => f === 'package.json' || f === 'package-lock.json');
      const electronMissing = !fs.existsSync(path.join(target.dir, 'node_modules', 'electron'));
      if (!manifestChanged && !electronMissing) {
        return { depsUpdated: false, depsWarning: null };
      }
      try {
        if (platform === 'win32') {
          await runCmd(env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', 'npm.cmd install --no-audit --no-fund'], target.dir, {
            timeout: 180000,
            shell: false,
          });
        } else {
          await runCmd('npm', ['install', '--no-audit', '--no-fund'], target.dir, {
            timeout: 180000,
            shell: false,
          });
        }
        return { depsUpdated: true, depsWarning: await ensureElectronBinary(target.dir) };
      } catch (err) {
        return {
          depsUpdated: false,
          depsWarning: `Updated code, but npm install reported: ${trimErr(err)}`,
        };
      }
    }

    if (target.id === 'simwatch') {
      const reqChanged = changedFiles.some((f) => f === 'requirements.txt');
      if (!reqChanged) {
        return { depsUpdated: false, depsWarning: null };
      }
      const venvPy = platform === 'win32'
        ? path.join(target.dir, '.venv', 'Scripts', 'python.exe')
        : path.join(target.dir, '.venv', 'bin', 'python');
      if (!fs.existsSync(venvPy)) {
        return {
          depsUpdated: false,
          depsWarning: 'requirements.txt changed, but .venv was not found; run setup.bat if needed.',
        };
      }
      try {
        await runCmd(venvPy, ['-m', 'pip', 'install', '-r', 'requirements.txt'], target.dir, {
          timeout: 180000,
          shell: false,
        });
        return { depsUpdated: true, depsWarning: null };
      } catch (err) {
        return {
          depsUpdated: false,
          depsWarning: `Updated files, but pip install reported: ${trimErr(err)}`,
        };
      }
    }

    return { depsUpdated: false, depsWarning: null };
  }

  async function checkUpdates(checkOpts = {}) {
    if (busy) {
      return {
        ok: false,
        busy: true,
        currentOp,
        error: 'Update check or install already in progress.',
        targets: [],
        totalBehind: 0,
        anyUpdateAvailable: false,
      };
    }
    busy = true;
    currentOp = 'check';
    try {
      return await checkUpdatesInternal({ fetch: checkOpts.fetch !== false });
    } finally {
      busy = false;
      currentOp = null;
    }
  }

  async function applyUpdate(applyOpts = {}) {
    const target = VALID_APPLY_TARGETS.has(applyOpts.target) ? applyOpts.target : 'all';
    if (busy) {
      return {
        ok: false,
        busy: true,
        currentOp,
        error: 'Update check or install already in progress.',
        updatedTargets: [],
        needsRestart: false,
        simwatchUpdated: false,
        results: [],
      };
    }
    busy = true;
    currentOp = 'apply';
    try {
      const pre = await checkUpdatesInternal({ fetch: true });
      if (!pre.ok) {
        return {
          ok: false,
          error: pre.error || 'Could not inspect git repositories.',
          updatedTargets: [],
          needsRestart: false,
          simwatchUpdated: false,
          results: [],
          status: pre,
        };
      }

      const eligible = pre.targets.filter((t) => {
        if (!t.installed || t.status === 'not_found') return false;
        if (target === 'all') return !t.sharedWithShotlab;
        return t.id === target && !t.sharedWithShotlab;
      });

      const results = [];
      const updatedTargets = [];
      let needsRestart = false;
      let simwatchUpdated = false;
      let allOk = true;

      for (const t of eligible) {
        if (t.status === 'up_to_date' || (t.behind === 0 && t.canAutoUpdate === false && t.ahead === 0 && !t.fetchError && t.dirtyFiles.length === 0 && t.status !== 'not_git' && t.status !== 'detached' && t.status !== 'no_upstream')) {
          results.push({ id: t.id, label: t.label, ok: true, updated: false, message: 'Already up to date' });
          continue;
        }
        if (!t.canAutoUpdate || !isValidGitRef(t.remote) || !isValidGitRef(t.remoteBranch)) {
          allOk = false;
          results.push({
            id: t.id,
            label: t.label,
            ok: false,
            updated: false,
            error: t.reason || `Cannot auto-update (${t.status})`,
          });
          continue;
        }

        const beforeSha = t.sha;
        try {
          await runGit(t.dir, ['pull', '--ff-only', t.remote, t.remoteBranch], 60000);
          const afterRes = await runGit(t.dir, ['rev-parse', 'HEAD'], 5000);
          const afterSha = afterRes.stdout || beforeSha;
          const headMoved = Boolean(beforeSha && afterSha && afterSha !== beforeSha);
          if (headMoved) {
            updatedTargets.push(t.id);
            if (t.id === 'shotlab') needsRestart = true;
            if (t.id === 'simwatch') simwatchUpdated = true;
          }

          let changedFiles = [];
          if (headMoved) {
            try {
              const diffRes = await runGit(t.dir, ['diff', '--name-only', '--relative', `${beforeSha}..${afterSha}`], 5000);
              changedFiles = diffRes.stdout
                ? diffRes.stdout.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
                : [];
            } catch {
              changedFiles = [];
            }
          }

          let depsUpdated = false;
          let depsWarning = null;
          if (headMoved || (t.id === 'shotlab' && !fs.existsSync(path.join(t.dir, 'node_modules', 'electron')))) {
            const depsRes = await maybeInstallTargetDeps(t, changedFiles);
            depsUpdated = depsRes.depsUpdated;
            depsWarning = depsRes.depsWarning;
          }

          // When SimWatch shares the ShotLab repo root, also check repo-root requirements.txt changes
          if (headMoved && t.id === 'shotlab') {
            const sharedSim = pre.targets.find((x) => x.id === 'simwatch' && x.installed && x.sharedWithShotlab);
            if (sharedSim) {
              try {
                const rootDiff = await runGit(sharedSim.dir, ['diff', '--name-only', '--relative', `${beforeSha}..${afterSha}`], 5000);
                const simFiles = rootDiff.stdout
                  ? rootDiff.stdout.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
                  : [];
                const simDeps = await maybeInstallTargetDeps(sharedSim, simFiles);
                if (simDeps.depsUpdated) depsUpdated = true;
                if (simDeps.depsWarning) {
                  depsWarning = depsWarning ? `${depsWarning}; ${simDeps.depsWarning}` : simDeps.depsWarning;
                }
                simwatchUpdated = true;
              } catch {
                // ignore shared diff check errors
              }
            }
          }

          results.push({
            id: t.id,
            label: t.label,
            ok: true,
            updated: headMoved,
            beforeSha,
            afterSha,
            commitsPulled: t.behind,
            changedFiles,
            depsUpdated,
            depsWarning,
          });
        } catch (err) {
          allOk = false;
          results.push({
            id: t.id,
            label: t.label,
            ok: false,
            updated: false,
            error: trimErr(err),
          });
        }
      }

      const post = await checkUpdatesInternal({ fetch: false });
      return {
        ok: allOk,
        updatedTargets,
        needsRestart,
        simwatchUpdated,
        results,
        status: post,
      };
    } finally {
      busy = false;
      currentOp = null;
    }
  }

  return {
    discoverTargets,
    checkUpdates,
    applyUpdate,
    isBusy: () => busy,
  };
}

/** Stands in for the updater in a packaged build, which is replaced by downloading a newer release. */
function createPackagedUpdater() {
  const error = 'Installed from a release: download newer versions from GitHub Releases.';
  const status = () => ({
    ok: false,
    packaged: true,
    fetched: false,
    error,
    targets: [],
    totalBehind: 0,
    anyUpdateAvailable: false,
  });
  return {
    checkUpdates: async () => status(),
    applyUpdate: async () => ({
      ok: false,
      error,
      updatedTargets: [],
      needsRestart: false,
      simwatchUpdated: false,
      results: [],
    }),
  };
}

module.exports = {
  createRigUpdater,
  createPackagedUpdater,
  isValidGitRef,
  splitUpstreamRef,
};
