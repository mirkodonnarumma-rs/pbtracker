import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BACKUP_FORMAT, buildBackup, parseBackup } from '../src/backup.js';

const KEYS = ['gymbro.program', 'gymbro.logs', 'gymbro.skips', 'gymbro.exSkips', 'gymbro.notes', 'gymbro.warmups', 'gymbro.sourceXlsx', 'gymbro.sourceName', 'gymbro.sheetHistory', 'gymbro.timer', 'gymbro.backup'];
const program = { repeat: true, weeks: [{ key: 'W1', label: 'W1', sub: null, days: [{ key: 'D1', label: 'Giorno 1', exercises: [{ name: 'Squat', note: '', rest: 180, sets: [{ reps: 5, load: 100, rir: 1 }, { reps: 5, load: 100, rir: 1 }] }] }] }] };
const stored = {
  'gymbro.program': JSON.stringify(program),
  'gymbro.logs': JSON.stringify({ 'W1|D1': { 0: { 1: { reps: 5, load: 100, rir: 1, date: '2026-11-18' }, 2: { reps: 4, load: 100, rir: 0, date: '2026-11-18' } } } }),
  'gymbro.notes': JSON.stringify({ 'W1|D1': { 0: { 2: 'ultima lenta' } } }),
  'gymbro.sourceXlsx': 'UEsDBBQ=',
  'gymbro.sourceName': 'scheda.xlsx',
  'gymbro.sheetHistory': '[]',
  'gymbro.timer': '{"timer":{}}',
  'gymbro.backup': '{"old":true}',
  'gymbro.skips': '',
};
const getItem = (key) => stored[key] ?? null;
const meta = { version: '1.0.0-rc.1', savedAt: '2026-11-18T21:00:00.000Z' };

test('a backup round-trips every stored value except the rest in progress and the import slot', () => {
  const text = buildBackup(KEYS, getItem, meta);
  const restored = parseBackup(text, KEYS);
  assert.equal(restored.version, '1.0.0-rc.1');
  assert.equal(restored.savedAt, meta.savedAt);
  assert.equal(restored.loggedSets, 2);
  for (const key of ['gymbro.program', 'gymbro.logs', 'gymbro.notes', 'gymbro.sourceXlsx', 'gymbro.sourceName', 'gymbro.sheetHistory']) {
    assert.equal(restored.data[key], stored[key], key);
  }
  assert.equal('gymbro.timer' in restored.data, false);
  assert.equal('gymbro.backup' in restored.data, false);
  assert.equal('gymbro.skips' in restored.data, false, 'empty values are not saved');
});

test('files that are not a GymBro backup are refused with a clear message', () => {
  assert.throws(() => parseBackup('not json', KEYS), /non è un backup di GymBro/);
  assert.throws(() => parseBackup('{"app":"other","format":1,"data":{}}', KEYS), /non è un backup di GymBro/);
  assert.throws(() => parseBackup(JSON.stringify({ app: 'gymbro', format: BACKUP_FORMAT + 1, data: {} }), KEYS), /versione più recente/);
});

test('a damaged backup is refused before anything is replaced', () => {
  const damaged = (key, value) => JSON.stringify({ app: 'gymbro', format: BACKUP_FORMAT, data: { [key]: value } });
  assert.throws(() => parseBackup(damaged('gymbro.logs', '{broken'), KEYS), /danneggiato: gymbro.logs/);
  assert.throws(() => parseBackup(damaged('gymbro.sheetHistory', '{}'), KEYS), /gymbro.sheetHistory/);
  assert.throws(() => parseBackup(damaged('gymbro.notes', 42), KEYS), /gymbro.notes/);
  assert.throws(() => parseBackup(damaged('gymbro.program', JSON.stringify({ weeks: [{ key: 'W1', days: [] }] })), KEYS), /scheda non contiene esercizi/);
});

test('keys the app does not know are ignored, and a backup of the demo day restores to nothing', () => {
  const restored = parseBackup(JSON.stringify({ app: 'gymbro', format: BACKUP_FORMAT, data: { 'gymbro.future': 'x', 'gymbro.timer': '{}' } }), KEYS);
  assert.deepEqual(restored.data, {});
  assert.equal(restored.loggedSets, 0);
});
