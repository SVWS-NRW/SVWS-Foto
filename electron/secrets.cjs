'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { app, safeStorage } = require('electron');

/** Pfad der verschlüsselten Geheimnisse im Benutzerverzeichnis der App. */
function secretsPath() {
  return path.join(app.getPath('userData'), 'secrets.json');
}

/** Liest die Ablage; fehlende oder defekte Datei ergibt eine leere Ablage. */
function readStore() {
  try {
    const parsed = JSON.parse(fs.readFileSync(secretsPath(), 'utf8'));
    return parsed !== null && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStore(store) {
  fs.mkdirSync(path.dirname(secretsPath()), { recursive: true });
  fs.writeFileSync(secretsPath(), JSON.stringify(store), 'utf8');
}

/**
 * `true`, wenn das Betriebssystem einen echten Schlüsselbund bereitstellt.
 * Unter Linux fällt Electron sonst auf `basic_text` (Klartext-ähnlich) zurück.
 */
async function isAvailable() {
  // `isEncryptionAvailable` ist ab Electron 45 veraltet; die Async-Variante hat Vorrang.
  const isEncryptionAvailable =
    typeof safeStorage.isAsyncEncryptionAvailable === 'function'
      ? await safeStorage.isAsyncEncryptionAvailable()
      : safeStorage.isEncryptionAvailable();
  if (!isEncryptionAvailable) return false;
  if (typeof safeStorage.getSelectedStorageBackend === 'function') {
    return safeStorage.getSelectedStorageBackend() !== 'basic_text';
  }
  return true;
}

async function get(key) {
  if (!(await isAvailable())) return null;
  const encoded = readStore()[key];
  if (typeof encoded !== 'string') return null;
  try {
    const { result } = await safeStorage.decryptStringAsync(Buffer.from(encoded, 'base64'));
    return result;
  } catch {
    return null;
  }
}

async function set(key, value) {
  if (!(await isAvailable())) throw new Error('Sichere Ablage nicht verfügbar');
  const store = readStore();
  store[key] = (await safeStorage.encryptStringAsync(value)).toString('base64');
  writeStore(store);
}

function remove(key) {
  const store = readStore();
  if (!(key in store)) return;
  delete store[key];
  writeStore(store);
}

module.exports = { isAvailable, get, set, remove };
