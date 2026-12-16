/**
 * Where ShotLab finds its companion folders: swing video (Swings/) and the Drills Hub (drills/).
 *
 * 1. SHOTLAB_COMPANION_ROOT, when set.
 * 2. The parent folder, when it is a SimWatch checkout (ShotLab living in shotlab/ inside it).
 * 3. ShotLab's bundled companion/ folder (a standalone copy ships the Drills Hub data there).
 * 4. Otherwise a folder that doesn't exist, so a standalone ShotLab never reads unrelated folders next to it;
 *    those features just stay empty.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const SHOTLAB_DIR = __dirname;

function resolveCompanionRoot(env = process.env) {
  if (env.SHOTLAB_COMPANION_ROOT) return path.resolve(env.SHOTLAB_COMPANION_ROOT);
  const parent = path.resolve(SHOTLAB_DIR, '..');
  if (fs.existsSync(path.join(parent, 'simwatch.py'))) return parent;
  const bundled = path.join(SHOTLAB_DIR, 'companion');
  if (fs.existsSync(bundled)) return bundled;
  return path.join(SHOTLAB_DIR, 'data', 'companion');
}

/** True when ShotLab sits inside a SimWatch checkout (its docs, drills page and inbox are next to it). */
function insideSimWatchCheckout() {
  return fs.existsSync(path.join(SHOTLAB_DIR, '..', 'simwatch.py'));
}

/** True when the resolved companion folder is a SimWatch checkout (contains simwatch.py). */
function companionIsSimWatch(env = process.env) {
  try { return fs.existsSync(path.join(resolveCompanionRoot(env), 'simwatch.py')); } catch { return false; }
}

module.exports = { resolveCompanionRoot, insideSimWatchCheckout, companionIsSimWatch };
