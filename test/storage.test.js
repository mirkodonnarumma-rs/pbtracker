import assert from 'node:assert/strict';
import { test } from 'node:test';

// The failures below are expected: keep their console.error out of the test output.
console.error = () => {};

// storage.js keeps module state, so every test loads a fresh copy against its own fake browser.
let copies = 0;
async function freshStorage({ full = false, ios = false } = {}) {
  const saved = {};
  globalThis.window = ios
    ? { webkit: { messageHandlers: { gymbroStore: { postMessage: () => {} } } }, __gymbroNativeStore: {} }
    : {};
  globalThis.localStorage = {
    getItem: (k) => saved[k] ?? null,
    setItem: (k, v) => {
      if (full) throw new Error('QuotaExceededError');
      saved[k] = v;
    },
  };
  const storage = await import(`../src/storage.js?copy=${++copies}`);
  await storage.initStorage();
  return { storage, saved };
}

test('a write that fits is saved and reports nothing', async () => {
  const { storage, saved } = await freshStorage();
  const errors = [];
  storage.onWriteError((key) => errors.push(key));
  storage.setItem('gymbro.logs', '{"a":1}');
  assert.equal(saved['gymbro.logs'], '{"a":1}');
  assert.deepEqual(errors, []);
});

test('a write to a full localStorage, with no native storage, is reported and kept in memory', async () => {
  const { storage } = await freshStorage({ full: true });
  const errors = [];
  storage.onWriteError((key) => errors.push(key));
  storage.setItem('gymbro.logs', '{"a":1}');
  assert.deepEqual(errors, ['gymbro.logs']);
  assert.equal(storage.getItem('gymbro.logs'), '{"a":1}', 'the session goes on with the value in memory');
});

test('a failure before anyone listens is reported to the first listener', async () => {
  const { storage } = await freshStorage({ full: true });
  storage.setItem('gymbro.program', '{}');
  const errors = [];
  storage.onWriteError((key) => errors.push(key));
  assert.equal(errors.length, 1);
});

test('an unsubscribed listener hears nothing more', async () => {
  const { storage } = await freshStorage({ full: true });
  const errors = [];
  const stop = storage.onWriteError((key) => errors.push(key));
  stop();
  storage.setItem('gymbro.logs', '{}');
  assert.deepEqual(errors, []);
});

test('the iOS shell reports a failed write through window.__gymbroStoreFailed', async () => {
  const { storage } = await freshStorage({ ios: true });
  const errors = [];
  storage.onWriteError((key) => errors.push(key));
  storage.setItem('gymbro.logs', '{}');
  assert.deepEqual(errors, [], 'posting to the shell is not a failure by itself');
  window.__gymbroStoreFailed('gymbro.logs');
  assert.deepEqual(errors, ['gymbro.logs']);
});
