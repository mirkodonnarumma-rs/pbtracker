import { withoutEmptyWeeks } from './importProgram.js';

/**
 * Full backup of the app's data as a JSON file, to keep it safe or move it to another phone. It holds every
 * stored value as the exact string in storage, under its key: `{ app, format, version, savedAt, data }`.
 * Left out: the rest in progress (`gymbro.timer`, meaningless later) and the import backup slot
 * (`gymbro.backup`), which instead receives the current data when a backup is restored, so a restore can be
 * undone from the Program screen. Pure: storage access is passed in.
 */

export const BACKUP_FORMAT = 1;
export const MAX_BACKUP_BYTES = 20 * 1024 * 1024;
const LEFT_OUT = new Set(['gymbro.timer', 'gymbro.backup']);
// Values stored as JSON, checked on restore; the others (the xlsx in base64, its name) are plain strings.
const JSON_KEYS = {
  'gymbro.program': 'object',
  'gymbro.logs': 'object',
  'gymbro.skips': 'object',
  'gymbro.exSkips': 'object',
  'gymbro.notes': 'object',
  'gymbro.warmups': 'object',
  'gymbro.sheetHistory': 'array',
};

export function backupKeys(storageKeys) {
  return storageKeys.filter((key) => !LEFT_OUT.has(key));
}

export function buildBackup(storageKeys, getItem, { version, savedAt }) {
  const data = {};
  for (const key of backupKeys(storageKeys)) {
    const value = getItem(key);
    if (value != null && value !== '') data[key] = value;
  }
  return JSON.stringify({ app: 'gymbro', format: BACKUP_FORMAT, version, savedAt, data });
}

export function countLoggedSets(logs) {
  return Object.values(logs || {}).reduce((n, day) => n + Object.values(day || {}).reduce((m, ex) => m + Object.keys(ex || {}).length, 0), 0);
}

const NOT_A_BACKUP = 'Il file non è un backup di GymBro.';

/**
 * Checks a backup file's text and returns `{ version, savedAt, loggedSets, data }`, `data` holding only the
 * keys this app knows. Throws an Error with a message for the user when the file can't be restored.
 */
export function parseBackup(text, storageKeys) {
  if (text.length > MAX_BACKUP_BYTES) throw new Error('Il file è troppo grande per essere un backup di GymBro.');
  let doc;
  try {
    doc = JSON.parse(text);
  } catch {
    throw new Error(NOT_A_BACKUP);
  }
  if (!doc || doc.app !== 'gymbro' || !doc.data || typeof doc.data !== 'object' || Array.isArray(doc.data)) {
    throw new Error(NOT_A_BACKUP);
  }
  if (doc.format !== BACKUP_FORMAT) {
    throw new Error(doc.format > BACKUP_FORMAT
      ? 'Questo backup è stato creato da una versione più recente di GymBro: aggiorna l\'app e riprova.'
      : NOT_A_BACKUP);
  }

  const data = {};
  for (const key of backupKeys(storageKeys)) {
    const value = doc.data[key];
    if (value == null) continue;
    if (typeof value !== 'string') throw new Error('Il backup è danneggiato: ' + key + ' non è valido.');
    const kind = JSON_KEYS[key];
    if (kind) {
      let parsed;
      try {
        parsed = JSON.parse(value);
      } catch {
        throw new Error('Il backup è danneggiato: ' + key + ' non è valido.');
      }
      const ok = kind === 'array' ? Array.isArray(parsed) : parsed && typeof parsed === 'object' && !Array.isArray(parsed);
      if (!ok) throw new Error('Il backup è danneggiato: ' + key + ' non è valido.');
      if (key === 'gymbro.program' && !withoutEmptyWeeks(parsed)) throw new Error('Il backup è danneggiato: la scheda non contiene esercizi.');
    }
    data[key] = value;
  }

  return {
    version: typeof doc.version === 'string' ? doc.version : null,
    savedAt: typeof doc.savedAt === 'string' ? doc.savedAt : null,
    loggedSets: data['gymbro.logs'] ? countLoggedSets(JSON.parse(data['gymbro.logs'])) : 0,
    data,
  };
}
