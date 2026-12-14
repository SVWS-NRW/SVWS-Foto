'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { app, BrowserWindow, ipcMain, session, shell } = require('electron');
const { installCorsFix } = require('./cors.cjs');
const secrets = require('./secrets.cjs');

/** Vite-Dev-Server (Port wie in vite.config.ts). */
const DEV_URL = 'http://localhost:1420';
const isDev = !app.isPackaged && process.env.SVWS_FOTO_DEV === '1';

/** Per Anwender freigegebene Origins mit selbstsigniertem Zertifikat (nur im Speicher, nie global). */
const trustedOrigins = new Set();

/** Normalisiert eine URL auf ihre Origin; `null` bei Unsinn. */
function originOf(value) {
  try {
    const { origin } = new URL(String(value));
    return origin === 'null' ? null : origin;
  } catch {
    return null;
  }
}

/** `true`, wenn die URL zur eigenen Oberfläche gehört. */
function isAppUrl(url) {
  return isDev ? originOf(url) === DEV_URL : url.startsWith('file://');
}

/** Pfad der `impressum.js` neben der ausführbaren Datei (bei AppImage neben der AppImage-Datei). */
function impressumPath() {
  const exe = process.env.APPIMAGE ?? app.getPath('exe');
  return path.join(path.dirname(exe), 'impressum.js');
}

/** Merkt sich (bzw. vergisst) die Freigabe eines selbstsignierten Zertifikats für eine Origin. */
function setTrustSelfSigned(origin, isTrusted) {
  const normalized = originOf(origin);
  if (normalized === null) return;
  if (isTrusted === true) trustedOrigins.add(normalized);
  else trustedOrigins.delete(normalized);
}

/** Inhalt der `impressum.js` neben der Anwendung oder `null`, wenn sie fehlt. */
function readImpressum() {
  try {
    return fs.readFileSync(impressumPath(), 'utf8');
  } catch {
    return null;
  }
}

/** Die IPC-Kanäle der Oberfläche und ihre Behandlung. */
const IPC_HANDLERS = {
  'secrets:isAvailable': () => secrets.isAvailable(),
  'secrets:get': (key) => secrets.get(String(key)),
  'secrets:set': (key, value) => secrets.set(String(key), String(value)),
  'secrets:remove': (key) => secrets.remove(String(key)),
  'tls:setTrustSelfSigned': setTrustSelfSigned,
  'impressum:read': readImpressum,
};

function registerIpc() {
  for (const [channel, handler] of Object.entries(IPC_HANDLERS)) {
    // Nur Aufrufe aus der eigenen Oberfläche beantworten.
    ipcMain.handle(channel, (event, ...args) => {
      if (!isAppUrl(event.senderFrame?.url ?? '')) throw new Error('Nicht erlaubt');
      return handler(...args);
    });
  }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: 'SVWS Foto',
    backgroundColor: '#0b1220',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Externe Links im Standardbrowser, keine weiteren Electron-Fenster.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (!isAppUrl(url)) event.preventDefault();
  });

  if (isDev) void win.loadURL(DEV_URL);
  else void win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}

// Selbstsignierte Zertifikate nur für ausdrücklich freigegebene Origins.
app.on('certificate-error', (event, _webContents, url, _error, _certificate, callback) => {
  event.preventDefault();
  const origin = originOf(url);
  callback(origin !== null && trustedOrigins.has(origin));
});

app.whenReady().then(() => {
  registerIpc();
  // Origin der Oberfläche: bei file:// sendet Chromium `Origin: null`.
  installCorsFix(session.defaultSession, isDev ? originOf(DEV_URL) : 'null');
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
