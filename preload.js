/**
 * ShotLab — Secure IPC bridge exposed to the renderer window via contextBridge.
 */
'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('shotlabAPI', {
  getState: () => ipcRenderer.invoke('shotlab:get-state'),
  selectShot: (shotId) => ipcRenderer.invoke('shotlab:select-shot', shotId),
  clearSession: () => ipcRenderer.invoke('shotlab:clear-session'),
  fireDemo: (archetypeId) => ipcRenderer.invoke('shotlab:fire-demo', archetypeId),
  confirmClub: (shotId, actualClub) => ipcRenderer.invoke('shotlab:confirm-club', { shotId, actualClub }),
  unconfirmClub: (shotId) => ipcRenderer.invoke('shotlab:unconfirm-club', { shotId }),
  updateSettings: (patch) => ipcRenderer.invoke('shotlab:update-settings', patch),
  resetCalibration: () => ipcRenderer.invoke('shotlab:reset-calibration'),
  setShotType: (shotId, type) => ipcRenderer.invoke('shotlab:set-shot-type', { shotId, type }),
  setShortTarget: (yds) => ipcRenderer.invoke('shotlab:set-short-target', yds),
  switchGsproClub: (targetClub) => ipcRenderer.invoke('shotlab:switch-gspro-club', targetClub),
  importCsv: (opts) => ipcRenderer.invoke('shotlab:import-csv', opts),
  stopCsvWatch: () => ipcRenderer.invoke('shotlab:stop-csv-watch'),
  getHotkeys: () => ipcRenderer.invoke('shotlab:get-hotkeys'),
  setAutoReplay: (on) => ipcRenderer.invoke('shotlab:set-auto-replay', on === true),
  replayLastSwing: () => ipcRenderer.invoke('shotlab:replay-last-swing'),
  copyText: (text) => ipcRenderer.invoke('shotlab:copy-text', text),
  openExternal: (url) => ipcRenderer.invoke('shotlab:open-external', url),

  // ShotLab v2 / v5: Patterns, Bag Gapping & Shot Manager, Video Compare, Plan, Review & Studio Persistence
  getPatterns: (opts) => ipcRenderer.invoke('shotlab:get-patterns', opts),
  getBagGapping: (opts) => ipcRenderer.invoke('shotlab:get-bag-gapping', opts),
  getBagShots: (opts) => ipcRenderer.invoke('shotlab:get-bag-shots', opts),
  deleteShot: (shotId) => ipcRenderer.invoke('shotlab:delete-shot', shotId),
  restoreDeletedShots: (opts) => ipcRenderer.invoke('shotlab:restore-shots', opts),
  undoLastShot: (opts) => ipcRenderer.invoke('shotlab:undo-last-shot', opts),
  restoreShot: (shotId) => ipcRenderer.invoke('shotlab:restore-shot', shotId),
  getRecentShots: (opts) => ipcRenderer.invoke('shotlab:get-recent-shots', opts),
  startSession: (opts) => ipcRenderer.invoke('shotlab:start-session', opts),
  closeSession: (opts) => ipcRenderer.invoke('shotlab:close-session', opts),
  updateSession: (opts) => ipcRenderer.invoke('shotlab:update-session', opts),
  listSessions: (opts) => ipcRenderer.invoke('shotlab:list-sessions', opts),
  getReviewData: (opts) => ipcRenderer.invoke('shotlab:get-review', opts),
  getPlanData: () => ipcRenderer.invoke('shotlab:get-plan'),
  updateStudioState: (patch) => ipcRenderer.invoke('shotlab:update-studio-state', patch),
  setChallengeState: (payload) => ipcRenderer.invoke('shotlab:set-challenge-state', payload),
  getVideoCompare: (opts) => ipcRenderer.invoke('shotlab:get-video-compare', opts),
  promoteGoTo: (shotId) => ipcRenderer.invoke('shotlab:promote-goto', shotId),
  updateShotTags: (shotId, tags) => ipcRenderer.invoke('shotlab:update-shot-tags', { shotId, tags }),
  savePngDataUrl: (opts) => ipcRenderer.invoke('shotlab:save-png-dataurl', opts),
  setPracticeContext: (ctx) => ipcRenderer.invoke('shotlab:set-practice-context', ctx),
  getBridgeStatus: () => ipcRenderer.invoke('shotlab:get-bridge-status'),
  sendBridgeTestShot: (payload) => ipcRenderer.invoke('shotlab:send-bridge-test-shot', payload),
  syncHistory: () => ipcRenderer.invoke('shotlab:sync-history'),
  exportDebrief: (opts) => ipcRenderer.invoke('shotlab:export-debrief', opts),

  // Swing replay & video (proxies from SimWatch, replay overlay)
  getShotVideo: (shotId) => ipcRenderer.invoke('shotlab:get-shot-video', shotId),
  openShotVideo: (opts) => ipcRenderer.invoke('shotlab:open-shot-video', opts),
  testReplay: (shotId) => ipcRenderer.invoke('shotlab:test-replay', shotId),
  hideReplay: () => ipcRenderer.invoke('shotlab:hide-replay'),
  setSwingPhase: (opts) => ipcRenderer.invoke('shotlab:set-swing-phase', opts),

  // Game Lab Arcade Isolation & Multi-Player Leaderboard
  setStartRoute: (route, dismissed) => ipcRenderer.invoke('shotlab:set-start-route', route, dismissed),
  setShotRoutingMode: (mode) => ipcRenderer.invoke('shotlab:set-shot-routing-mode', mode),
  getGameLabRounds: () => ipcRenderer.invoke('shotlab:get-gamelab-rounds'),
  saveGameLabRound: (round) => ipcRenderer.invoke('shotlab:save-gamelab-round', round),
  onGameLabShot: (cb) => {
    const handler = (_e, shot) => cb(shot);
    ipcRenderer.on('shotlab:gamelab-shot', handler);
    return () => ipcRenderer.removeListener('shotlab:gamelab-shot', handler);
  },

  // Kids Zone (Ages 4–5): isolated from Dad's stats & DB
  setKidsMode: (enabled) => ipcRenderer.invoke('shotlab:set-kids-mode', Boolean(enabled)),
  getKidsState: () => ipcRenderer.invoke('shotlab:get-kids-state'),
  updateKidsState: (patch) => ipcRenderer.invoke('shotlab:update-kids-state', patch),
  fireKidsManualHit: (opts) => ipcRenderer.invoke('shotlab:fire-kids-hit', opts),
  onKidsShot: (cb) => {
    const handler = (_e, shot) => cb(shot);
    ipcRenderer.on('shotlab:kids-shot', handler);
    return () => ipcRenderer.removeListener('shotlab:kids-shot', handler);
  },

  onState: (cb) => {
    const handler = (_e, snap) => cb(snap);
    ipcRenderer.on('shotlab:state', handler);
    return () => ipcRenderer.removeListener('shotlab:state', handler);
  },
  onAutoSwitch: (cb) => {
    const handler = (_e, info) => cb(info);
    ipcRenderer.on('shotlab:autoswitch', handler);
    return () => ipcRenderer.removeListener('shotlab:autoswitch', handler);
  },

  startSimWatch: () => ipcRenderer.invoke('shotlab:start-simwatch'),

  // Generic host-provided "Rig controls" (docs/RIG_ACTIONS.md). The action token stays in main.
  runRigAction: (id, opts) => ipcRenderer.invoke('shotlab:run-rig-action', { id, confirmed: Boolean(opts && opts.confirmed), opts: opts && opts.body }),
  onRigActionProgress: (cb) => {
    const handler = (_e, evt) => cb(evt);
    ipcRenderer.on('shotlab:rig-action-progress', handler);
    return () => ipcRenderer.removeListener('shotlab:rig-action-progress', handler);
  },

  // One-click Rig Updater (ShotLab + SimWatch)
  getUpdateStatus: () => ipcRenderer.invoke('shotlab:get-update-status'),
  checkUpdates: (opts) => ipcRenderer.invoke('shotlab:check-updates', opts),
  applyUpdate: (opts) => ipcRenderer.invoke('shotlab:apply-update', opts),
  relaunchApp: () => ipcRenderer.invoke('shotlab:relaunch-app'),
  onUpdateStatus: (cb) => {
    const handler = (_e, status) => cb(status);
    ipcRenderer.on('shotlab:update-status', handler);
    return () => ipcRenderer.removeListener('shotlab:update-status', handler);
  },
});
