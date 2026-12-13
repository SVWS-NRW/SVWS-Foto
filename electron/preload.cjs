'use strict';

const { contextBridge, ipcRenderer } = require('electron');

/** Brücke gemäß `SvwsFotoBridge` (src/shared/platform/electron-bridge.types.ts). */
contextBridge.exposeInMainWorld('svwsFoto', {
  secrets: {
    isAvailable: () => ipcRenderer.invoke('secrets:isAvailable'),
    get: (key) => ipcRenderer.invoke('secrets:get', key),
    set: (key, value) => ipcRenderer.invoke('secrets:set', key, value),
    remove: (key) => ipcRenderer.invoke('secrets:remove', key),
  },
  setTrustSelfSigned: (origin, isTrusted) => ipcRenderer.invoke('tls:setTrustSelfSigned', origin, isTrusted),
  readImpressum: () => ipcRenderer.invoke('impressum:read'),
});
