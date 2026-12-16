'use strict';

// Native-window policy: production builds look like a normal Windows app (no File/Edit/View menu, no
// reload/DevTools accelerators); developer launches keep Electron's default menu for DevTools and reload.

const WINDOW_TITLE = 'ShotLab';
const DEV_FLAGS = ['--console', '--dev', '--demo'];

function isDevMode(argv, env) {
  const args = Array.isArray(argv) ? argv : [];
  const e = env || {};
  if (e.SHOTLAB_DEV === '1' || e.SHOTLAB_DEV === 'true') return true;
  return args.some((a) => DEV_FLAGS.includes(String(a).toLowerCase()));
}

// Returns { removeMenu, autoHideMenuBar } for the given mode.
// macOS keeps its app menu: removing it would drop Cmd+Q, Cmd+C/V and the standard Edit shortcuts.
function menuPolicy(dev, platform = process.platform) {
  if (dev || platform === 'darwin') return { removeMenu: false, autoHideMenuBar: true };
  return { removeMenu: true, autoHideMenuBar: false };
}

module.exports = { WINDOW_TITLE, DEV_FLAGS, isDevMode, menuPolicy };
