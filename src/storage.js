import { Capacitor } from '@capacitor/core';

/**
 * Persistent key/value store backed by native storage, because mobile OSes may evict a web view's
 * localStorage. Reads are synchronous from an in-memory snapshot that initStorage() loads once before
 * the app renders; writes update the snapshot and localStorage, then are mirrored to native storage:
 * - iOS (xtool shell): NativeStore in WebView.swift (JSON file) — it injects the saved data as
 *   window.__gymbroNativeStore and receives writes on the "gymbroStore" message handler.
 * - Android (Capacitor): @capacitor/preferences (SharedPreferences).
 * - Plain browser: localStorage only.
 */
export const STORAGE_KEYS = ['gymbro.program', 'gymbro.logs', 'gymbro.skips', 'gymbro.exSkips', 'gymbro.notes', 'gymbro.warmups', 'gymbro.sourceXlsx', 'gymbro.sourceName', 'gymbro.sheetHistory', 'gymbro.timer', 'gymbro.backup'];
const cache = {};
let backend = null;

// A write that reached no persistent storage: the data lives only in memory until the app closes.
// Listeners (App) warn the user; a failure before any listener subscribed is replayed on subscribe.
const writeErrorListeners = new Set();
let unreportedWriteError = false;

function reportWriteError(key, err) {
  console.error('Storage write failed:', key, err);
  if (writeErrorListeners.size === 0) unreportedWriteError = true;
  writeErrorListeners.forEach((listener) => listener(key));
}

export function onWriteError(listener) {
  writeErrorListeners.add(listener);
  if (unreportedWriteError) {
    unreportedWriteError = false;
    listener(null);
  }
  return () => writeErrorListeners.delete(listener);
}

// Plain browser only: ask not to evict the app's data under storage pressure (Safari, for one, clears
// the data of sites not used for a while). Browsers grant or deny it on their own heuristics.
function requestPersistence() {
  try {
    navigator.storage?.persisted?.().then((done) => done || navigator.storage.persist()).catch(() => {});
  } catch {
    // Not available: nothing to ask.
  }
}

async function makeBackend() {
  const ios = window.webkit?.messageHandlers?.gymbroStore;
  if (ios && window.__gymbroNativeStore) {
    // postMessage can't fail visibly: the shell calls this back when writing its file failed.
    window.__gymbroStoreFailed = (key) => reportWriteError(key, new Error('iOS native storage write failed'));
    return {
      getAll: () => window.__gymbroNativeStore,
      set: (key, value) => ios.postMessage({ key, value }),
    };
  }
  if (Capacitor.isNativePlatform()) {
    const { Preferences } = await import('@capacitor/preferences');
    return {
      getAll: async () => {
        const out = {};
        for (const key of STORAGE_KEYS) {
          const { value } = await Preferences.get({ key });
          if (value != null) out[key] = value;
        }
        return out;
      },
      set: (key, value) => Preferences.set({ key, value }),
    };
  }
  return null;
}

// True once written; false when localStorage is blocked or full.
function writeLocal(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

const pendingNativeWrites = new Set();

function writeNative(key, value) {
  if (!backend) return;
  const write = Promise.resolve(backend.set(key, value))
    .catch((err) => reportWriteError(key, err))
    .finally(() => pendingNativeWrites.delete(write));
  pendingNativeWrites.add(write);
}

// Resolves once every native write started so far has finished, e.g. before reloading the page.
export function flushWrites() {
  return Promise.all([...pendingNativeWrites]);
}

export async function initStorage() {
  for (const key of STORAGE_KEYS) {
    try {
      const v = localStorage.getItem(key);
      if (v != null) cache[key] = v;
    } catch {
      // Storage blocked: start empty.
    }
  }
  try {
    backend = await makeBackend();
    if (!backend) {
      requestPersistence();
      return;
    }
    const native = (await backend.getAll()) || {};
    for (const key of STORAGE_KEYS) {
      if (native[key] != null) {
        cache[key] = native[key];
        writeLocal(key, native[key]);
      } else if (cache[key] != null) {
        // One-time migration of data saved before native storage existed.
        writeNative(key, cache[key]);
      }
    }
  } catch (err) {
    console.error('Native storage unavailable, falling back to localStorage:', err);
    backend = null;
  }
}

export function getItem(key) {
  return cache[key] ?? null;
}

// With native storage, that copy is the one that counts (it wins on load): a full localStorage is harmless.
// Without it, a failed localStorage write means the value is lost on the next launch.
export function setItem(key, value) {
  cache[key] = value;
  const savedLocally = writeLocal(key, value);
  if (backend) writeNative(key, value);
  else if (!savedLocally) reportWriteError(key, new Error('localStorage write failed'));
}
