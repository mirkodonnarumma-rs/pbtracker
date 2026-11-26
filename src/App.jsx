import { useEffect, useRef, useState } from 'react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { DEFAULT_PROGRAM, DEFAULT_LOGS, loadTxt, mmss, range, targetSummary, dayStatus, dayName, weekName } from './exercises';
import { MAX_XLSX_BYTES, parseProgramXlsx, parseSheetHistory, withoutEmptyWeeks } from './importProgram';
import { buildUpdatedWorkbook, isoToday } from './exportProgram';
import { STORAGE_KEYS, flushWrites, getItem, onWriteError, setItem } from './storage';
import { closeTopSheet, useBackClose } from './backButton';
import { MAX_BACKUP_BYTES, backupKeys, buildBackup, countLoggedSets, parseBackup } from './backup';
import { primeRestSound } from './restSound';
import buildHistoryGroups from './history';
import lastPerformance from './lastPerformance';
import nextWeek from './nextWeek';
import progression, { progressGroups } from './progression';
import { setKeepAwake } from './keepAwake';
import useRestTimer from './useRestTimer';
import useSwipeNav from './useSwipeNav';
import TodayScreen from './screens/TodayScreen';
import ActiveScreen from './screens/ActiveScreen';
import ProgramScreen from './screens/ProgramScreen';
import HistoryScreen from './screens/HistoryScreen';
import { FileSheet, StorageAlert } from './screens/ui';

const PROGRAM_STORAGE_KEY = 'gymbro.program';
const LOGS_STORAGE_KEY = 'gymbro.logs';
const SKIPS_STORAGE_KEY = 'gymbro.skips';
const EX_SKIPS_STORAGE_KEY = 'gymbro.exSkips';
const NOTES_STORAGE_KEY = 'gymbro.notes';
const WARMUPS_STORAGE_KEY = 'gymbro.warmups';
// The imported xlsx itself (base64) and its file name, so the export can write into its Log sheet.
const SOURCE_XLSX_STORAGE_KEY = 'gymbro.sourceXlsx';
const SOURCE_NAME_STORAGE_KEY = 'gymbro.sourceName';
// Sessions already in the imported xlsx's Log sheet, shown in History (never re-exported).
const SHEET_HISTORY_STORAGE_KEY = 'gymbro.sheetHistory';
// The rest in progress and the exercise it belongs to, so it survives the OS killing the app.
const TIMER_STORAGE_KEY = 'gymbro.timer';
const TIMER_MAX_AGE_MS = 60 * 60 * 1000;
// Everything the last import of a different program replaced, restorable from the Program screen.
const BACKUP_STORAGE_KEY = 'gymbro.backup';
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

function bytesToBase64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

function base64ToBytes(b64) {
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

// Hands the file to the platform: iOS share sheet (xtool shell), Android share sheet (Capacitor),
// Web Share with files (e.g. iOS Safari PWA), else a plain download.
// App-local Android plugin (android/.../SaveFilePlugin.java): the system "Save as" screen.
const SaveFile = registerPlugin('SaveFile');

async function shareFile(bytes, filename, type = XLSX_MIME) {
  const iosShare = window.webkit?.messageHandlers?.gymbroShare;
  if (iosShare) {
    iosShare.postMessage({ name: filename, base64: bytesToBase64(bytes) });
    return;
  }
  if (Capacitor.isNativePlatform()) {
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([
      import('@capacitor/filesystem'),
      import('@capacitor/share'),
    ]);
    const written = await Filesystem.writeFile({ path: filename, data: bytesToBase64(bytes), directory: Directory.Cache });
    await Share.share({ title: filename, url: written.uri });
    return;
  }
  const file = new File([bytes], filename, { type });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
    } catch (err) {
      if (err.name !== 'AbortError') throw err;
    }
    return;
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Version and commit of this build (injected by vite.config.js), shown on the Program screen.
const VERSION_LABEL = 'v' + __APP_VERSION__ + ' · ' + __APP_COMMIT__;

// The text documents vite.config.js emits next to index.html, shown from the Program screen. A dev server
// (or the iOS shell) answers a missing file with index.html, so anything that isn't plain text counts as missing.
const DOCS = { licenses: './third-party-licenses.txt', privacy: './privacy.txt' };
async function loadDoc(name) {
  const res = await fetch(DOCS[name]);
  if (!res.ok || !(res.headers.get('content-type') || '').startsWith('text/plain')) {
    throw new Error('Documento non disponibile in questa build.');
  }
  return res.text();
}

function loadStoredJson(key) {
  try {
    const raw = getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// Also repairs a program saved by older versions with an empty week, which would crash the app.
function loadStoredProgram() {
  return withoutEmptyWeeks(loadStoredJson(PROGRAM_STORAGE_KEY));
}

function loadStoredLogs() {
  return loadStoredJson(LOGS_STORAGE_KEY);
}

function loadStoredSkips() {
  return loadStoredJson(SKIPS_STORAGE_KEY);
}

// The saved rest with its remaining time brought up to date, or null if there is none, it no longer
// fits the program, or it is too old to still be the same workout.
function loadRestSession(program) {
  const session = loadStoredJson(TIMER_STORAGE_KEY);
  if (!session || !program.weeks[session.weekIdx]?.days[session.dayIdx]?.exercises[session.activeIdx]) return null;
  const { timer } = session;
  const running = timer.status === 'running';
  const age = Date.now() - (running ? timer.endsAt : session.savedAt);
  if (age > TIMER_MAX_AGE_MS) return null;
  if (!running) return session;
  return { ...session, timer: age >= 0 ? { ...timer, status: 'done', remaining: 0 } : { ...timer, remaining: Math.ceil(-age / 1000) } };
}

function backupSummary(backup) {
  return backup ? { name: backup.name, savedAt: backup.savedAt } : null;
}

function dayKeyOf(week, day) {
  return week.key + '|' + day.key;
}

function firstOpenIdxIn(exercises, dayLogs, skippedEx = {}) {
  for (let i = 0; i < exercises.length; i++) {
    if (!skippedEx[i] && Object.keys(dayLogs[i] || {}).length < exercises[i].sets.length) return i;
  }
  return 0;
}

function firstUnresolvedLocation(program, logs, skips, exSkips) {
  for (let wi = 0; wi < program.weeks.length; wi++) {
    const week = program.weeks[wi];
    for (let di = 0; di < week.days.length; di++) {
      const day = week.days[di];
      const dayKey = dayKeyOf(week, day);
      const status = dayStatus(day, logs[dayKey] || {}, !!skips[dayKey], exSkips[dayKey]);
      if (status === 'pending' || status === 'partial') return { weekIdx: wi, dayIdx: di };
    }
  }
  const lastWeek = program.weeks.length - 1;
  return { weekIdx: lastWeek, dayIdx: program.weeks[lastWeek].days.length - 1 };
}

export default function App() {
  const [restSession] = useState(() => loadRestSession(loadStoredProgram() || DEFAULT_PROGRAM));
  const [screen, setScreen] = useState(restSession ? 'active' : 'today');
  const [program, setProgram] = useState(() => loadStoredProgram() || DEFAULT_PROGRAM);
  const [logs, setLogs] = useState(() => loadStoredLogs() || (loadStoredProgram() ? {} : DEFAULT_LOGS));
  // skips[dayKey] = date of the "Skip day" tap (true on days skipped before dates were recorded).
  const [skips, setSkips] = useState(() => loadStoredSkips() || {});
  // Per day, per exercise index: exSkips[dayKey][i] = skip date, notes[dayKey][i][setNo] = text,
  // warmups[dayKey][i] = [{ load, reps, date }].
  const [exSkips, setExSkips] = useState(() => loadStoredJson(EX_SKIPS_STORAGE_KEY) || {});
  const [notes, setNotes] = useState(() => loadStoredJson(NOTES_STORAGE_KEY) || {});
  const [warmups, setWarmups] = useState(() => loadStoredJson(WARMUPS_STORAGE_KEY) || {});
  const [sheetHistory, setSheetHistory] = useState(() => loadStoredJson(SHEET_HISTORY_STORAGE_KEY) || []);
  const [importError, setImportError] = useState(null);
  const [exportError, setExportError] = useState(null);
  const [hasImportedProgram, setHasImportedProgram] = useState(() => !!loadStoredProgram());
  // A different program waiting for the user to confirm replacing the current one.
  const [pendingImport, setPendingImport] = useState(null);
  const [backup, setBackup] = useState(() => backupSummary(loadStoredJson(BACKUP_STORAGE_KEY)));
  // A full backup file read and checked, waiting for the user to confirm the restore.
  const [pendingRestore, setPendingRestore] = useState(null);
  const [fullBackupError, setFullBackupError] = useState(null);

  // Android: an exported file waiting for "save to the phone" or "share" ({ bytes, filename, type, error? }).
  const [fileOffer, setFileOffer] = useState(null);

  // On Android the user picks between saving and sharing (see FileSheet); elsewhere the share sheet
  // (iOS has "Save to Files" in it) or a download does both.
  async function offerFile(bytes, filename, type = XLSX_MIME) {
    if (Capacitor.getPlatform() === 'android') setFileOffer({ bytes, filename, type });
    else await shareFile(bytes, filename, type);
  }

  async function saveOfferedFile() {
    const offer = fileOffer;
    try {
      const { saved } = await SaveFile.save({ name: offer.filename, type: offer.type, data: bytesToBase64(offer.bytes) });
      if (saved) setFileOffer(null); // Cancelled: the choice stays open, sharing is still possible.
    } catch {
      setFileOffer({ ...offer, error: 'Salvataggio non riuscito: prova con Condividi.' });
    }
  }

  async function shareOfferedFile() {
    const offer = fileOffer;
    try {
      await shareFile(offer.bytes, offer.filename, offer.type);
      setFileOffer(null);
    } catch {
      setFileOffer({ ...offer, error: 'Condivisione non riuscita.' });
    }
  }

  // Set when a write fails to reach any persistent storage; the alert stays until dismissed.
  const [storageError, setStorageError] = useState(false);
  useEffect(() => onWriteError(() => setStorageError(true)), []);

  useEffect(() => {
    setItem(LOGS_STORAGE_KEY, JSON.stringify(logs));
  }, [logs]);

  useEffect(() => {
    setItem(SKIPS_STORAGE_KEY, JSON.stringify(skips));
  }, [skips]);

  useEffect(() => {
    setItem(EX_SKIPS_STORAGE_KEY, JSON.stringify(exSkips));
  }, [exSkips]);

  useEffect(() => {
    setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    setItem(WARMUPS_STORAGE_KEY, JSON.stringify(warmups));
  }, [warmups]);

  // Repeating (week-less) programs: once every day of the last week is done or skipped, append
  // another one, carrying over the loads actually used, so training can continue indefinitely.
  useEffect(() => {
    if (!program.repeat) return;
    const last = program.weeks[program.weeks.length - 1];
    const resolved = last.days.every((d) => {
      const dk = dayKeyOf(last, d);
      const s = dayStatus(d, logs[dk] || {}, !!skips[dk], exSkips[dk]);
      return s === 'done' || s === 'skipped';
    });
    if (!resolved) return;
    const next = { ...program, weeks: [...program.weeks, nextWeek(program, logs)] };
    setItem(PROGRAM_STORAGE_KEY, JSON.stringify(next));
    setProgram(next);
  }, [program, logs, skips, exSkips]);

  const liveLoc = firstUnresolvedLocation(program, logs, skips, exSkips);
  const liveWeek = program.weeks[liveLoc.weekIdx];
  const liveDay = liveWeek.days[liveLoc.dayIdx];
  const liveDayKey = dayKeyOf(liveWeek, liveDay);
  const liveExercises = liveDay.exercises;
  const liveDayLogs = logs[liveDayKey] || {};

  const [selectedWeekIdx, setSelectedWeekIdx] = useState(() => (restSession ? restSession.weekIdx : liveLoc.weekIdx));
  const [selectedDayIdx, setSelectedDayIdx] = useState(() => (restSession ? restSession.dayIdx : liveLoc.dayIdx));
  const [activeIdx, setActiveIdx] = useState(() => (restSession ? restSession.activeIdx : firstOpenIdxIn(liveExercises, liveDayLogs, exSkips[liveDayKey])));
  const [drafts, setDrafts] = useState({});
  const [loadDrafts, setLoadDrafts] = useState({});
  const { timer, setTimer, startRest, toggleRest } = useRestTimer(() => (restSession ? restSession.timer : { status: 'idle', remaining: liveExercises[activeIdx].rest, total: liveExercises[activeIdx].rest }));

  // What a restart needs of the rest. A running timer leaves out `remaining`, recomputed from `endsAt`,
  // so this changes on state changes, not on every tick, and storage isn't written each second.
  const restSnapshot = timer.status === 'idle' ? '' : JSON.stringify({
    timer: timer.status === 'running' ? { ...timer, remaining: null } : timer,
    weekIdx: selectedWeekIdx,
    dayIdx: selectedDayIdx,
    activeIdx,
  });
  useEffect(() => {
    setItem(TIMER_STORAGE_KEY, restSnapshot && JSON.stringify({ ...JSON.parse(restSnapshot), savedAt: Date.now() }));
  }, [restSnapshot]);

  // A restored rest had no tap to unlock the end-of-rest chime: the first one after reopening does it.
  useEffect(() => {
    if (!restSession) return undefined;
    document.addEventListener('pointerdown', primeRestSound, { once: true });
    return () => document.removeEventListener('pointerdown', primeRestSound);
  }, [restSession]);

  // The screen stays on while on an exercise or during a rest.
  const keepAwake = screen === 'active' || timer.status === 'running';
  useEffect(() => {
    setKeepAwake(keepAwake);
  }, [keepAwake]);

  // Auto-advance: when the day being followed gets completed, select the next unresolved day — in the
  // same week or the first day of the next one (e.g. a repeating program's freshly appended week).
  // The day is usually completed from the exercise screen, so the jump waits until leaving it.
  const prevLiveLocRef = useRef(liveLoc);
  const pendingFollowRef = useRef(null);
  useEffect(() => {
    const prev = prevLiveLocRef.current;
    if (prev.weekIdx !== liveLoc.weekIdx || prev.dayIdx !== liveLoc.dayIdx) {
      const prevWeek = program.weeks[prev.weekIdx];
      const prevDay = prevWeek?.days[prev.dayIdx]; // Gone if the program was just replaced by a shorter one.
      const resolvedBySkip = !!prevDay && !!skips[dayKeyOf(prevWeek, prevDay)];
      const wasFollowingLive = selectedWeekIdx === prev.weekIdx && selectedDayIdx === prev.dayIdx;
      const forward = liveLoc.weekIdx === prev.weekIdx ? liveLoc.dayIdx > prev.dayIdx : liveLoc.weekIdx === prev.weekIdx + 1;
      pendingFollowRef.current = wasFollowingLive && forward && !resolvedBySkip ? { ...liveLoc } : null;
    }
    prevLiveLocRef.current = liveLoc;
    const target = pendingFollowRef.current;
    if (target && screen !== 'active') {
      pendingFollowRef.current = null;
      setSelectedWeekIdx(target.weekIdx);
      setSelectedDayIdx(target.dayIdx);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- liveLoc is a fresh object every render; track its primitives instead
  }, [liveLoc.weekIdx, liveLoc.dayIdx, selectedWeekIdx, selectedDayIdx, screen, program, skips]);

  const safeWeekIdx = Math.min(selectedWeekIdx, program.weeks.length - 1);
  const selWeek = program.weeks[safeWeekIdx];
  const safeDayIdx = Math.min(selectedDayIdx, selWeek.days.length - 1);
  const selDay = selWeek.days[safeDayIdx];
  const selDayKey = dayKeyOf(selWeek, selDay);
  const selExercises = selDay.exercises;

  const logsOf = (dayKey, i) => (logs[dayKey] || {})[i] || {};
  const restOf = (i) => selExercises[i].rest;
  const draftFor = (i, no) => {
    const k = i + '-' + no;
    if (drafts[k] != null) return drafts[k];
    const lg = logsOf(selDayKey, i)[no];
    if (lg) return lg.reps;
    return selExercises[i].sets[no - 1].reps;
  };
  // Load (kg) of a set: draft, else the logged value, else — for a set not logged yet — the load of
  // the latest logged set of the same exercise (a load change carries over), else the planned load.
  // null means no load (bodyweight, or left blank in the sheet).
  const loadFor = (i, no) => {
    const k = i + '-' + no;
    if (loadDrafts[k] !== undefined) return loadDrafts[k];
    const exLogs = logsOf(selDayKey, i);
    if (exLogs[no]) return exLogs[no].load !== undefined ? exLogs[no].load : selExercises[i].sets[no - 1].load;
    const prevNo = Object.keys(exLogs).map(Number).filter((n) => n < no && exLogs[n].load !== undefined).sort((a, b) => b - a)[0];
    return prevNo != null ? exLogs[prevNo].load : selExercises[i].sets[no - 1].load;
  };

  function setLoadValue(i, no, v) {
    const load = v == null || Number.isNaN(v) ? null : Math.max(0, Math.round(v * 100) / 100);
    setLoadDrafts((prev) => ({ ...prev, [i + '-' + no]: load }));
    setLogs((prev) => {
      const dayLogs = prev[selDayKey] || {};
      const lg = (dayLogs[i] || {})[no];
      if (!lg) return prev;
      return { ...prev, [selDayKey]: { ...dayLogs, [i]: { ...dayLogs[i], [no]: { ...lg, load } } } };
    });
  }

  function adjustLoad(i, no, d) {
    setLoadValue(i, no, (loadFor(i, no) ?? 0) + d);
  }

  function clearDraftsOf(i, setNos) {
    const drop = (prev) => {
      const next = { ...prev };
      for (const k of Object.keys(next)) {
        const [ei, no] = k.split('-').map(Number);
        if (ei === i && (!setNos || setNos.includes(no))) delete next[k];
      }
      return next;
    };
    setDrafts(drop);
    setLoadDrafts(drop);
  }

  function undoLastSet(i) {
    const nos = Object.keys(logsOf(selDayKey, i)).map(Number);
    if (!nos.length) return;
    const last = Math.max(...nos);
    setLogs((prev) => {
      const dayLogs = prev[selDayKey] || {};
      const exLogs = { ...(dayLogs[i] || {}) };
      delete exLogs[last];
      return { ...prev, [selDayKey]: { ...dayLogs, [i]: exLogs } };
    });
    clearDraftsOf(i, [last]);
    setTimer({ status: 'idle', remaining: restOf(i), total: restOf(i) });
  }

  function resetExercise(i) {
    setLogs((prev) => {
      const dayLogs = { ...(prev[selDayKey] || {}) };
      delete dayLogs[i];
      return { ...prev, [selDayKey]: dayLogs };
    });
    setExField(setExSkips, i, undefined);
    setExField(setNotes, i, undefined);
    setExField(setWarmups, i, undefined);
    clearDraftsOf(i);
    setTimer({ status: 'idle', remaining: restOf(i), total: restOf(i) });
  }

  function adjust(i, no, d) {
    const k = i + '-' + no;
    const v = Math.max(0, Math.min(50, draftFor(i, no) + d));
    setDrafts((prev) => ({ ...prev, [k]: v }));
    setLogs((prev) => {
      const dayLogs = prev[selDayKey] || {};
      const lg = (dayLogs[i] || {})[no];
      if (!lg) return prev;
      return { ...prev, [selDayKey]: { ...dayLogs, [i]: { ...dayLogs[i], [no]: { ...lg, reps: v } } } };
    });
  }

  // Tapping a RIR is what logs a set: on a set not logged yet it records it with that RIR and offers
  // the rest timer; on a logged set it changes the RIR (same value again clears it).
  function setRirValue(i, no, v) {
    const isNew = !logsOf(selDayKey, i)[no];
    setLogs((prev) => {
      const dayLogs = prev[selDayKey] || {};
      const lg = (dayLogs[i] || {})[no] || { reps: draftFor(i, no), load: loadFor(i, no), date: isoToday() };
      const cur = lg.rir;
      return { ...prev, [selDayKey]: { ...dayLogs, [i]: { ...(dayLogs[i] || {}), [no]: { ...lg, rir: cur === v ? undefined : v } } } };
    });
    if (isNew) {
      setExField(setExSkips, i, undefined);
      setTimer({ status: 'suggest', remaining: restOf(i), total: restOf(i) });
    }
  }

  // Sets (or, with undefined, removes) exercise i's entry in one of the per-day maps of the selected day.
  function setExField(setter, i, value) {
    setter((prev) => {
      const day = { ...(prev[selDayKey] || {}) };
      if (value === undefined) delete day[i]; else day[i] = value;
      return { ...prev, [selDayKey]: day };
    });
  }

  function toggleSkipExercise(i) {
    const isSkipped = !!(exSkips[selDayKey] || {})[i];
    setExField(setExSkips, i, isSkipped ? undefined : isoToday());
    if (!isSkipped) setScreen('today');
  }

  function saveNotes(i, byset) {
    const kept = Object.entries(byset).map(([no, txt]) => [no, txt.trim()]).filter(([, txt]) => txt);
    setExField(setNotes, i, kept.length ? Object.fromEntries(kept) : undefined);
  }

  const warmupsOf = (i) => (warmups[selDayKey] || {})[i] || [];

  function addWarmup(i) {
    const list = warmupsOf(i);
    const last = list[list.length - 1];
    setExField(setWarmups, i, [...list, { load: last ? last.load : null, reps: last ? last.reps : 5, date: isoToday() }]);
  }

  function updateWarmup(i, k, patch) {
    setExField(setWarmups, i, warmupsOf(i).map((w, j) => (j === k ? { ...w, ...patch } : w)));
  }

  function removeWarmup(i, k) {
    const list = warmupsOf(i).filter((_, j) => j !== k);
    setExField(setWarmups, i, list.length ? list : undefined);
  }

  function openEx(i) {
    const rest = restOf(i);
    setScreen('active');
    setActiveIdx(i);
    setTimer({ status: 'idle', remaining: rest, total: rest });
  }

  function selectWeek(i) {
    setSelectedWeekIdx(i);
    setSelectedDayIdx(0);
  }

  function selectDay(i) {
    setSelectedDayIdx(i);
  }

  function toggleSkip(dayKey) {
    setSkips((prev) => {
      const next = { ...prev };
      if (next[dayKey]) delete next[dayKey]; else next[dayKey] = isoToday();
      return next;
    });
  }

  function importProgramFile(file) {
    // Checked before reading, so a huge file never gets loaded into memory.
    if (file.size > MAX_XLSX_BYTES) {
      setImportError('Il file è troppo grande: una scheda non supera di solito qualche centinaio di KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = await parseProgramXlsx(reader.result);
        const sheetSessions = await parseSheetHistory(reader.result).catch(() => []);
        const incoming = { parsed, sheetSessions, xlsx: bytesToBase64(new Uint8Array(reader.result)), name: file.name };
        setImportError(null);
        setExportError(null);
        // Re-importing the same program (e.g. the exported file) only refreshes the stored xlsx and
        // keeps the logged sets; a different program starts from scratch, once confirmed if there is
        // anything to lose.
        const sameProgram = !!parsed.repeat === !!program.repeat
          && JSON.stringify(parsed.weeks) === JSON.stringify(program.weeks.slice(0, parsed.weeks.length));
        if (sameProgram && hasImportedProgram) storeSource(incoming);
        else if (hasUserData()) setPendingImport(incoming);
        else applyImport(incoming);
      } catch (err) {
        setImportError(err.message || 'Import fallito.');
      }
    };
    reader.onerror = () => setImportError('Impossibile leggere il file.');
    reader.readAsArrayBuffer(file);
  }

  function storeSource({ xlsx, name, sheetSessions }) {
    setItem(SOURCE_XLSX_STORAGE_KEY, xlsx || '');
    setItem(SOURCE_NAME_STORAGE_KEY, name || '');
    setItem(SHEET_HISTORY_STORAGE_KEY, JSON.stringify(sheetSessions));
    setSheetHistory(sheetSessions);
  }

  function hasUserData() {
    if (!hasImportedProgram) return false; // Only the bundled demo so far.
    const filled = (byDay) => Object.values(byDay).some((day) => Object.keys(day).length > 0);
    return countLoggedSets(logs) > 0 || Object.keys(skips).length > 0 || filled(exSkips) || filled(notes) || filled(warmups);
  }

  function saveBackup() {
    const saved = {
      savedAt: isoToday(),
      name: getItem(SOURCE_NAME_STORAGE_KEY),
      xlsx: getItem(SOURCE_XLSX_STORAGE_KEY),
      program, logs, skips, exSkips, notes, warmups, sheetSessions: sheetHistory,
    };
    setItem(BACKUP_STORAGE_KEY, JSON.stringify(saved));
    setBackup(backupSummary(saved));
  }

  // Puts a whole program and its data in place of the current ones.
  function switchProgram(next, data) {
    setItem(PROGRAM_STORAGE_KEY, JSON.stringify(next));
    setProgram(next);
    setHasImportedProgram(true);
    setLogs(data.logs);
    setSkips(data.skips);
    setExSkips(data.exSkips);
    setNotes(data.notes);
    setWarmups(data.warmups);
    setDrafts({});
    setLoadDrafts({});
    setActiveIdx(0);
    const loc = firstUnresolvedLocation(next, data.logs, data.skips, data.exSkips);
    setSelectedWeekIdx(loc.weekIdx);
    setSelectedDayIdx(loc.dayIdx);
    const rest = next.weeks[loc.weekIdx].days[loc.dayIdx].exercises[0].rest;
    setTimer({ status: 'idle', remaining: rest, total: rest });
    setScreen('program');
  }

  function applyImport(incoming) {
    if (hasUserData()) saveBackup();
    storeSource(incoming);
    switchProgram(incoming.parsed, { logs: {}, skips: {}, exSkips: {}, notes: {}, warmups: {} });
    setPendingImport(null);
  }

  // Swaps with the current program, so a restore can be undone the same way.
  function restoreBackup() {
    const stored = loadStoredJson(BACKUP_STORAGE_KEY);
    const restored = withoutEmptyWeeks(stored?.program);
    if (!restored) return;
    const saved = { ...stored, program: restored };
    saveBackup();
    storeSource(saved);
    switchProgram(saved.program, saved);
    setImportError(null);
    setExportError(null);
  }

  // Full backup: every stored value in one JSON file, shared like the xlsx export.
  async function saveFullBackup() {
    try {
      const text = buildBackup(STORAGE_KEYS, getItem, { version: __APP_VERSION__, savedAt: new Date().toISOString() });
      await offerFile(new TextEncoder().encode(text), 'gymbro-backup-' + isoToday() + '.json', 'application/json');
      setFullBackupError(null);
    } catch (err) {
      setFullBackupError(err.message || 'Salvataggio del backup non riuscito.');
    }
  }

  function pickFullBackup(file) {
    setPendingRestore(null);
    if (file.size > MAX_BACKUP_BYTES) {
      setFullBackupError('Il file è troppo grande per essere un backup di GymBro.');
      return;
    }
    file.text()
      .then((text) => {
        setPendingRestore(parseBackup(text, STORAGE_KEYS));
        setFullBackupError(null);
      })
      .catch((err) => setFullBackupError(err.message || 'Impossibile leggere il file.'));
  }

  // Replaces every stored value with the backup's and restarts the app, which reads them on launch. The
  // current data first goes to the import backup slot, so "Ripristina…" on the Program screen undoes it.
  async function confirmFullRestore() {
    const { data } = pendingRestore;
    if (hasUserData()) saveBackup();
    for (const key of backupKeys(STORAGE_KEYS)) setItem(key, data[key] ?? '');
    setItem(TIMER_STORAGE_KEY, '');
    await flushWrites();
    location.reload();
  }

  async function exportProgramFile() {
    const source = getItem(SOURCE_XLSX_STORAGE_KEY);
    if (!source) {
      setExportError('Reimporta il file xlsx del programma per abilitare l\'export (i set già registrati vengono mantenuti).');
      return;
    }
    try {
      const { bytes, rows, alreadyLogged } = await buildUpdatedWorkbook(base64ToBytes(source), program, logs, skips, { exSkips, notes, warmups });
      // Nothing new but everything already in the Log (a re-export): the file is still worth sharing.
      if (rows === 0 && alreadyLogged === 0) {
        setExportError('Nessun giorno completato da scrivere nel Log.');
        return;
      }
      const base = (getItem(SOURCE_NAME_STORAGE_KEY) || 'scheda.xlsx').replace(/\.xlsx$/i, '').replace(/ - aggiornato \d{4}-\d{2}-\d{2}$/, '');
      await offerFile(bytes, base + ' - aggiornato ' + isoToday() + '.xlsx');
      setExportError(null);
    } catch (err) {
      setExportError(err.message || 'Esportazione fallita.');
    }
  }

  function buildDayRows(exercises, dayKey) {
    const dayLogsMap = {};
    exercises.forEach((_, i) => { dayLogsMap[i] = logsOf(dayKey, i); });
    return exercises.map((e, i) => {
      const lg = dayLogsMap[i];
      const n = Object.keys(lg).length;
      const isSkipped = !!(exSkips[dayKey] || {})[i];
      const done = isSkipped || n >= e.sets.length;
      const tgt = e.sets.reduce((a, x) => a + x.reps, 0);
      const act = Object.values(lg).reduce((a, x) => a + x.reps, 0);
      return {
        idx: i,
        n: String(i + 1).padStart(2, '0'),
        name: e.name,
        target: targetSummary(e),
        actual: isSkipped ? 'SALTATO' : e.sets.length + ' serie · ' + Object.keys(lg).sort().map((k) => lg[k].reps).join('/') + ' rip.',
        isDone: done,
        isSkipped,
        short: !isSkipped && done && act < tgt,
        delta: (act - tgt) + ' rip.',
        open: () => openEx(i),
      };
    });
  }

  function dayLogsMapOf(dayKey, day) {
    const map = {};
    day.exercises.forEach((_, i) => { map[i] = logsOf(dayKey, i); });
    return map;
  }

  function statusOf(week, day) {
    const dk = dayKeyOf(week, day);
    return dayStatus(day, dayLogsMapOf(dk, day), !!skips[dk], exSkips[dk]);
  }

  const todayRows = buildDayRows(selExercises, selDayKey);
  const doneCount = todayRows.filter((r) => r.isDone).length;
  const selDayLogsMap = dayLogsMapOf(selDayKey, selDay);
  const curIdxInSelDay = firstOpenIdxIn(selExercises, selDayLogsMap, exSkips[selDayKey]);
  const selDayStatus = dayStatus(selDay, selDayLogsMap, !!skips[selDayKey], exSkips[selDayKey]);
  const programComplete = program.weeks.every((w) => w.days.every((d) => {
    const s = statusOf(w, d);
    return s === 'done' || s === 'skipped';
  }));

  const weeksStrip = program.weeks.map((w, i) => ({
    key: w.key,
    label: weekName(w),
    sub: w.sub,
    isSelected: i === safeWeekIdx,
    onClick: () => selectWeek(i),
  }));
  const daysStrip = selWeek.days.map((d, i) => ({
    key: d.key,
    label: dayName(d),
    isSelected: i === safeDayIdx,
    onClick: () => selectDay(i),
  }));

  const safeActiveIdx = Math.min(activeIdx, selExercises.length - 1);
  const activeEx = selExercises[safeActiveIdx];
  const activeNotes = (notes[selDayKey] || {})[safeActiveIdx] || {};
  const activeIsSkipped = !!(exSkips[selDayKey] || {})[safeActiveIdx];
  const lastTime = lastPerformance(activeEx.name, selDayKey, program, logs, sheetHistory);
  const setRows = activeEx.sets.map((t, k) => {
    const no = k + 1;
    const lg = logsOf(selDayKey, safeActiveIdx)[no];
    const nextNo = Object.keys(logsOf(selDayKey, safeActiveIdx)).length + 1;
    const actual = draftFor(safeActiveIdx, no);
    const short = !!lg && actual < t.reps;
    const lastSet = lastTime && lastTime.sets[no];
    const rir = lg ? lg.rir : undefined;
    const load = loadFor(safeActiveIdx, no);
    return {
      no,
      load,
      loadChanged: load !== t.load,
      targetText: t.reps + ' × ' + loadTxt(t.load) + ' · RIR ' + t.rir,
      targetReps: t.reps,
      lastText: lastSet ? lastSet.reps + ' × ' + loadTxt(lastSet.load) + (lastSet.rir == null ? '' : ' · RIR ' + lastSet.rir) : null,
      actual,
      isLogged: !!lg,
      isActive: !lg && no === nextNo,
      isUpcoming: !lg && no !== nextNo,
      short,
      delta: '−' + (t.reps - actual),
      rirLabel: rir == null ? 'RIR' : 'RIR ' + rir,
      rir,
      note: activeNotes[no] || '',
    };
  });

  const repsSet = [...new Set(activeEx.sets.map((x) => x.reps))];
  const loadsSet = [...new Set(activeEx.sets.map((x) => x.load))];
  const rirsSet = [...new Set(activeEx.sets.map((x) => x.rir))].sort();
  const ex = {
    name: activeEx.name,
    note: activeEx.note,
    lastDate: lastTime && lastTime.date ? lastTime.date.split('-').reverse().slice(0, 2).join('/') : '',
    setCount: String(activeEx.sets.length),
    repRange: range(repsSet),
    loadRange: loadsSet[0] == null ? 'C. LIBERO' : range(loadsSet),
    rirRange: range(rirsSet),
    isInProgress: safeActiveIdx === curIdxInSelDay && !activeIsSkipped,
    isSkipped: activeIsSkipped,
  };
  const hasLoggedSets = Object.keys(logsOf(selDayKey, safeActiveIdx)).length > 0;
  const lastLoggedNo = Math.max(0, ...Object.keys(logsOf(selDayKey, safeActiveIdx)).map(Number));
  const nextSetNo = Math.min(Object.keys(logsOf(selDayKey, safeActiveIdx)).length + 1, activeEx.sets.length);

  const timerView = {
    isIdle: timer.status === 'idle',
    isSuggest: timer.status === 'suggest',
    isCounting: timer.status === 'running' || timer.status === 'paused',
    isPaused: timer.status === 'paused',
    isDone: timer.status === 'done',
    label: mmss(timer.remaining),
    hint: timer.status === 'paused' ? 'IN PAUSA · TOCCA PER RIPRENDERE' : 'TOCCA PER METTERE IN PAUSA',
    pct: (timer.remaining / timer.total) * 100,
  };

  // Consecutive sets with the same target share one line, labelled "1–3".
  function groupSets(sets) {
    const groups = [];
    sets.forEach((x, k) => {
      const last = groups[groups.length - 1];
      if (last && last.x.reps === x.reps && last.x.load === x.load && last.x.rir === x.rir) last.to = k + 1;
      else groups.push({ x, from: k + 1, to: k + 1 });
    });
    return groups.map(({ x, from, to }) => ({
      sets: from === to ? String(from) : from + '–' + to,
      reps: String(x.reps),
      load: loadTxt(x.load),
      rir: String(x.rir),
    }));
  }

  function buildProgramTable(exercises) {
    return exercises.map((e) => ({
      name: e.name,
      rest: mmss(e.rest),
      varies: new Set(e.sets.map((x) => x.load + '/' + x.rir)).size > 1,
      groups: groupSets(e.sets),
    }));
  }


  const trainingDays = selWeek.days.map((d) => ({
    key: d.key,
    name: dayName(d),
    label: d.label,
    summary: d.exercises.length + ' esercizi · ' + d.exercises.reduce((a, e) => a + e.sets.length, 0) + ' serie',
    programTable: buildProgramTable(d.exercises),
  }));

  const historyGroups = buildHistoryGroups(program, logs, skips, exSkips, sheetHistory);

  const goToday = () => setScreen('today');

  // Android back button: close the top sheet, else go back to Today, else put the app in the background.
  useBackClose(!!fileOffer, () => setFileOffer(null));
  useBackClose(!!pendingImport, () => setPendingImport(null));
  const onBack = useRef(null);
  useEffect(() => {
    onBack.current = (minimize) => {
      if (closeTopSheet()) return;
      if (screen !== 'today') goToday();
      else minimize();
    };
  });
  useEffect(() => {
    if (Capacitor.getPlatform() !== 'android') return undefined;
    let removed = false;
    let handle = null;
    import('@capacitor/app').then(({ App: NativeApp }) => NativeApp.addListener('backButton', () => onBack.current(() => NativeApp.minimizeApp())))
      .then((h) => { if (removed) h.remove(); else handle = h; });
    return () => {
      removed = true;
      handle?.remove();
    };
  }, []);
  const goProgram = () => setScreen('program');
  const goHistory = () => setScreen('history');

  // Swipe navigation: from an exercise, finger right → back to its day on Today; on the tabs, finger
  // right → previous tab, left → next tab, wrapping around (Today ↔ Program ↔ History).
  const TABS = ['today', 'program', 'history'];
  const tabIdx = TABS.indexOf(screen);
  const swipe = useSwipeNav(screen === 'active'
    ? { onSwipeRight: () => setScreen('today') }
    : {
      onSwipeRight: () => setScreen(TABS[(tabIdx + TABS.length - 1) % TABS.length]),
      onSwipeLeft: () => setScreen(TABS[(tabIdx + 1) % TABS.length]),
    });
  // The screen the current swipe lands on, rendered next to the current one and moving with it.
  let peekScreen = null;
  if (swipe.sign) peekScreen = screen === 'active' ? 'today' : TABS[(tabIdx + TABS.length - swipe.sign) % TABS.length];

  function renderScreen(name) {
    switch (name) {
      case 'today':
        return (
          <TodayScreen
            todayRows={todayRows}
            doneCount={doneCount}
            totalCount={selExercises.length}
            dayLabel={selDay.label}
            weeksStrip={weeksStrip}
            daysStrip={daysStrip}
            programComplete={programComplete}
            isSkipped={selDayStatus === 'skipped'}
            onToggleSkip={() => toggleSkip(selDayKey)}
            goProgram={goProgram}
            goHistory={goHistory}
          />
        );
      case 'active':
        return (
          <ActiveScreen
            ex={ex}
            setRows={setRows}
            nextSetNo={nextSetNo}
            timer={timerView}
            goToday={goToday}
            startRest={startRest}
            toggleRest={toggleRest}
            resetRest={() => setTimer({ status: 'idle', remaining: restOf(safeActiveIdx), total: restOf(safeActiveIdx) })}
            inc={(no) => adjust(safeActiveIdx, no, 1)}
            dec={(no) => adjust(safeActiveIdx, no, -1)}
            setRir={(no, v) => setRirValue(safeActiveIdx, no, v)}
            incLoad={(no) => adjustLoad(safeActiveIdx, no, 2.5)}
            decLoad={(no) => adjustLoad(safeActiveIdx, no, -2.5)}
            setLoad={(no, v) => setLoadValue(safeActiveIdx, no, v)}
            hasLoggedSets={hasLoggedSets}
            undoLastSet={() => undoLastSet(safeActiveIdx)}
            resetExercise={() => resetExercise(safeActiveIdx)}
            toggleSkip={() => toggleSkipExercise(safeActiveIdx)}
            defaultNoteSetNo={lastLoggedNo || 1}
            saveNotes={(byset) => saveNotes(safeActiveIdx, byset)}
            warmups={warmupsOf(safeActiveIdx)}
            addWarmup={() => addWarmup(safeActiveIdx)}
            updateWarmup={(k, patch) => updateWarmup(safeActiveIdx, k, patch)}
            removeWarmup={(k) => removeWarmup(safeActiveIdx, k)}
          />
        );
      case 'program':
        return (
          <ProgramScreen
            weeksStrip={weeksStrip}
            trainingDays={trainingDays}
            selectedDayIdx={safeDayIdx}
            onImportFile={importProgramFile}
            importError={importError}
            hasImportedProgram={hasImportedProgram}
            onExportFile={exportProgramFile}
            exportError={exportError}
            pendingImport={pendingImport && { name: pendingImport.name, loggedSets: countLoggedSets(logs), currentName: getItem(SOURCE_NAME_STORAGE_KEY) }}
            confirmImport={() => applyImport(pendingImport)}
            cancelImport={() => setPendingImport(null)}
            backup={backup}
            restoreBackup={restoreBackup}
            versionLabel={VERSION_LABEL}
            loadDoc={loadDoc}
            fullBackup={{
              save: saveFullBackup,
              pick: pickFullBackup,
              pending: pendingRestore && {
                savedOn: pendingRestore.savedAt ? pendingRestore.savedAt.slice(0, 10).split('-').reverse().join('/') : null,
                version: pendingRestore.version,
                loggedSets: pendingRestore.loggedSets,
                keepsCurrent: hasUserData(),
              },
              confirm: confirmFullRestore,
              cancel: () => { setPendingRestore(null); setFullBackupError(null); },
              error: fullBackupError,
            }}
            goToday={goToday}
            goHistory={goHistory}
          />
        );
      default: {
        const progress = progression(program, logs, sheetHistory);
        return <HistoryScreen historyGroups={historyGroups} progress={progress} progressGroups={progressGroups(program, progress)} goToday={goToday} goProgram={goProgram} />;
      }
    }
  }

  const layerStyle = { display: 'flex', flexDirection: 'column', minHeight: 0 };
  return (
    <div className="app-shell">
      <div className="phone">
        <div {...swipe.handlers} style={{ flex: 1, ...layerStyle, position: 'relative' }}>
          <div key={screen} style={{ flex: 1, ...layerStyle, ...swipe.style }}>
            {renderScreen(screen)}
          </div>
          {peekScreen && (
            <div key={peekScreen} aria-hidden style={{ ...layerStyle, position: 'absolute', inset: 0, pointerEvents: 'none', background: 'var(--bg)', ...swipe.peekStyle }}>
              {renderScreen(peekScreen)}
            </div>
          )}
        </div>
        {storageError && <StorageAlert onDismiss={() => setStorageError(false)} />}
        {fileOffer && <FileSheet name={fileOffer.filename} error={fileOffer.error} onSave={saveOfferedFile} onShare={shareOfferedFile} onClose={() => setFileOffer(null)} />}
      </div>
    </div>
  );
}
