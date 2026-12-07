/**
 * ShotLab — preload for the replay overlay window. It receives show/hide/pin and sends back one thing:
 * a render report (did a frame actually paint, how many panes, video errors) for /api/health + selftest.
 */
'use strict';

const { contextBridge, ipcRenderer } = require('electron');

function on(channel) {
  return (cb) => {
    const handler = (_e, payload) => cb(payload);
    ipcRenderer.on(channel, handler);
    return () => ipcRenderer.removeListener(channel, handler);
  };
}

contextBridge.exposeInMainWorld('replayAPI', {
  onShow: on('replay:show'),
  onHide: on('replay:hide'),
  onPin: on('replay:pin'),
  rendered: (info) => ipcRenderer.send('replay:rendered', info),
});
