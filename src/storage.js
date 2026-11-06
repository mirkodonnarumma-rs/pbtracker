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
const KEYS = ['gymbro.program', 'gymbro.logs', 'gymbro.skips', 'gymbro.exSkips', 'gymbro.notes', 'gymbro.warmups', 'gymbro.sourceXlsx', 'gymbro.sourceName', 'gymbro.sheetHistory', 'gymbro.timer', 'gymbro.backup'];
const cache = {};
let backend = null;

async function makeBackend() {
  const ios = window.webkit?.messageHandlers?.gymbroStore;
  if (ios && window.__gymbroNativeStore) {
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
        for (const key of KEYS) {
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

function writeLocal(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage blocked or full: the native copy (if any) is still written.
  }
}

function writeNative(key, value) {
  if (!backend) return;
  Promise.resolve(backend.set(key, value)).catch((err) => console.error('Native storage write failed:', key, err));
}

export async function initStorage() {
  for (const key of KEYS) {
    try {
      const v = localStorage.getItem(key);
      if (v != null) cache[key] = v;
    } catch {
      // Storage blocked: start empty.
    }
  }
  try {
    backend = await makeBackend();
    if (!backend) return;
    const native = (await backend.getAll()) || {};
    for (const key of KEYS) {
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

export function setItem(key, value) {
  cache[key] = value;
  writeLocal(key, value);
  writeNative(key, value);
}
