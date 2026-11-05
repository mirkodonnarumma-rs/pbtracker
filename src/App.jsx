import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { DEFAULT_PROGRAM, DEFAULT_LOGS, loadTxt, mmss, range, targetSummary, dayStatus } from './exercises';
import { parseProgramXlsx, parseSheetHistory } from './importProgram';
import { buildUpdatedWorkbook, isoToday } from './exportProgram';
import { getItem, setItem } from './storage';
import useSwipeNav from './useSwipeNav';
import TodayScreen from './screens/TodayScreen';
import ActiveScreen from './screens/ActiveScreen';
import ProgramScreen from './screens/ProgramScreen';
import HistoryScreen from './screens/HistoryScreen';

const PROGRAM_STORAGE_KEY = 'gymbro.program';
const LOGS_STORAGE_KEY = 'gymbro.logs';
const SKIPS_STORAGE_KEY = 'gymbro.skips';
// The imported xlsx itself (base64) and its file name, so the export can write into its Log sheet.
const SOURCE_XLSX_STORAGE_KEY = 'gymbro.sourceXlsx';
const SOURCE_NAME_STORAGE_KEY = 'gymbro.sourceName';
// Sessions already in the imported xlsx's Log sheet, shown in History (never re-exported).
const SHEET_HISTORY_STORAGE_KEY = 'gymbro.sheetHistory';
const MONTHS_IT = ['GENNAIO', 'FEBBRAIO', 'MARZO', 'APRILE', 'MAGGIO', 'GIUGNO', 'LUGLIO', 'AGOSTO', 'SETTEMBRE', 'OTTOBRE', 'NOVEMBRE', 'DICEMBRE'];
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
async function shareFile(bytes, filename) {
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
  const file = new File([bytes], filename, { type: XLSX_MIME });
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

function loadStoredJson(key) {
  try {
    const raw = getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function loadStoredProgram() {
  return loadStoredJson(PROGRAM_STORAGE_KEY);
}

function loadStoredLogs() {
  return loadStoredJson(LOGS_STORAGE_KEY);
}

function loadStoredSkips() {
  return loadStoredJson(SKIPS_STORAGE_KEY);
}

function dayKeyOf(week, day) {
  return week.key + '|' + day.key;
}

function firstOpenIdxIn(exercises, dayLogs) {
  for (let i = 0; i < exercises.length; i++) {
    if (Object.keys(dayLogs[i] || {}).length < exercises[i].sets.length) return i;
  }
  return 0;
}

function firstUnresolvedLocation(program, logs, skips) {
  for (let wi = 0; wi < program.weeks.length; wi++) {
    const week = program.weeks[wi];
    for (let di = 0; di < week.days.length; di++) {
      const day = week.days[di];
      const dayKey = dayKeyOf(week, day);
      const status = dayStatus(day, logs[dayKey] || {}, !!skips[dayKey]);
      if (status === 'pending' || status === 'partial') return { weekIdx: wi, dayIdx: di };
    }
  }
  const lastWeek = program.weeks.length - 1;
  return { weekIdx: lastWeek, dayIdx: program.weeks[lastWeek].days.length - 1 };
}

export default function App() {
  const [screen, setScreen] = useState('today');
  // Direction of the last swipe navigation, so the new screen slides in from the matching side.
  const [enterDir, setEnterDir] = useState(null);
  const [program, setProgram] = useState(() => loadStoredProgram() || DEFAULT_PROGRAM);
  const [logs, setLogs] = useState(() => loadStoredLogs() || (loadStoredProgram() ? {} : DEFAULT_LOGS));
  const [skips, setSkips] = useState(() => loadStoredSkips() || {});
  const [sheetHistory, setSheetHistory] = useState(() => loadStoredJson(SHEET_HISTORY_STORAGE_KEY) || []);
  const [importError, setImportError] = useState(null);
  const [exportError, setExportError] = useState(null);
  const [hasImportedProgram, setHasImportedProgram] = useState(() => !!loadStoredProgram());

  useEffect(() => {
    setItem(LOGS_STORAGE_KEY, JSON.stringify(logs));
  }, [logs]);

  useEffect(() => {
    setItem(SKIPS_STORAGE_KEY, JSON.stringify(skips));
  }, [skips]);

  // Repeating (week-less) programs: once every day of the last week is done or skipped,
  // append a fresh copy of the template week so training can continue indefinitely.
  useEffect(() => {
    if (!program.repeat) return;
    const last = program.weeks[program.weeks.length - 1];
    const resolved = last.days.every((d) => {
      const dk = dayKeyOf(last, d);
      const s = dayStatus(d, logs[dk] || {}, !!skips[dk]);
      return s === 'done' || s === 'skipped';
    });
    if (!resolved) return;
    const wk = 'W' + (program.weeks.length + 1);
    const next = { ...program, weeks: [...program.weeks, { ...program.weeks[0], key: wk, label: wk }] };
    setItem(PROGRAM_STORAGE_KEY, JSON.stringify(next));
    setProgram(next);
  }, [program, logs, skips]);

  const liveLoc = firstUnresolvedLocation(program, logs, skips);
  const liveWeek = program.weeks[liveLoc.weekIdx];
  const liveDay = liveWeek.days[liveLoc.dayIdx];
  const liveDayKey = dayKeyOf(liveWeek, liveDay);
  const liveExercises = liveDay.exercises;
  const liveDayLogs = logs[liveDayKey] || {};

  const [selectedWeekIdx, setSelectedWeekIdx] = useState(() => liveLoc.weekIdx);
  const [selectedDayIdx, setSelectedDayIdx] = useState(() => liveLoc.dayIdx);
  const [activeIdx, setActiveIdx] = useState(() => firstOpenIdxIn(liveExercises, liveDayLogs));
  const [drafts, setDrafts] = useState({});
  const [loadDrafts, setLoadDrafts] = useState({});
  const [timer, setTimer] = useState(() => ({ status: 'idle', remaining: liveExercises[activeIdx].rest, total: liveExercises[activeIdx].rest }));

  useEffect(() => {
    const t = setInterval(() => {
      setTimer((prev) => {
        if (prev.status !== 'running') return prev;
        const r = prev.remaining - 1;
        return { ...prev, remaining: Math.max(0, r), status: r <= 0 ? 'done' : 'running' };
      });
    }, 1000);
    return () => clearInterval(t);
  }, []);

  // Auto-advance: when the day being followed gets completed, select the next unresolved day — in the
  // same week or the first day of the next one (e.g. a repeating program's freshly appended week).
  // The day is usually completed from the exercise screen, so the jump waits until leaving it.
  const prevLiveLocRef = useRef(liveLoc);
  const pendingFollowRef = useRef(null);
  useEffect(() => {
    const prev = prevLiveLocRef.current;
    if (prev.weekIdx !== liveLoc.weekIdx || prev.dayIdx !== liveLoc.dayIdx) {
      const prevWeek = program.weeks[prev.weekIdx];
      const prevDay = prevWeek.days[prev.dayIdx];
      const resolvedBySkip = !!skips[dayKeyOf(prevWeek, prevDay)];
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

  function logSet(i, no) {
    const v = draftFor(i, no);
    setLogs((prev) => {
      const dayLogs = prev[selDayKey] || {};
      return { ...prev, [selDayKey]: { ...dayLogs, [i]: { ...(dayLogs[i] || {}), [no]: { reps: v, load: loadFor(i, no), date: isoToday() } } } };
    });
    const rest = restOf(i);
    setTimer({ status: 'suggest', remaining: rest, total: rest });
  }

  function setRirValue(i, no, v) {
    setLogs((prev) => {
      const dayLogs = prev[selDayKey] || {};
      const lg = (dayLogs[i] || {})[no] || { reps: draftFor(i, no), load: loadFor(i, no), date: isoToday() };
      const cur = lg.rir;
      return { ...prev, [selDayKey]: { ...dayLogs, [i]: { ...(dayLogs[i] || {}), [no]: { ...lg, rir: cur === v ? undefined : v } } } };
    });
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
      if (next[dayKey]) delete next[dayKey]; else next[dayKey] = true;
      return next;
    });
  }

  function importProgramFile(file) {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = await parseProgramXlsx(reader.result);
        setItem(SOURCE_XLSX_STORAGE_KEY, bytesToBase64(new Uint8Array(reader.result)));
        setItem(SOURCE_NAME_STORAGE_KEY, file.name);
        const sheetSessions = await parseSheetHistory(reader.result).catch(() => []);
        setItem(SHEET_HISTORY_STORAGE_KEY, JSON.stringify(sheetSessions));
        setSheetHistory(sheetSessions);
        setImportError(null);
        setExportError(null);
        // Re-importing the same program (e.g. the exported file) only refreshes the stored xlsx and
        // keeps the logged sets; a different program starts from scratch.
        const sameProgram = !!parsed.repeat === !!program.repeat
          && JSON.stringify(parsed.weeks) === JSON.stringify(program.weeks.slice(0, parsed.weeks.length));
        if (sameProgram && hasImportedProgram) return;
        setItem(PROGRAM_STORAGE_KEY, JSON.stringify(parsed));
        setProgram(parsed);
        setHasImportedProgram(true);
        setLogs({});
        setSkips({});
        setDrafts({});
        setLoadDrafts({});
        setActiveIdx(0);
        setSelectedWeekIdx(0);
        setSelectedDayIdx(0);
        setScreen('program');
      } catch (err) {
        setImportError(err.message || 'Import fallito.');
      }
    };
    reader.onerror = () => setImportError('Impossibile leggere il file.');
    reader.readAsArrayBuffer(file);
  }

  async function exportProgramFile() {
    const source = getItem(SOURCE_XLSX_STORAGE_KEY);
    if (!source) {
      setExportError('Reimporta il file xlsx del programma per abilitare l\'export (i set già registrati vengono mantenuti).');
      return;
    }
    try {
      const { bytes, rows } = await buildUpdatedWorkbook(base64ToBytes(source), program, logs, skips);
      if (rows === 0) {
        setExportError('Nessun giorno completato da scrivere nel Log.');
        return;
      }
      const base = (getItem(SOURCE_NAME_STORAGE_KEY) || 'scheda.xlsx').replace(/\.xlsx$/i, '').replace(/ - aggiornato \d{4}-\d{2}-\d{2}$/, '');
      await shareFile(bytes, base + ' - aggiornato ' + isoToday() + '.xlsx');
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
      const done = n >= e.sets.length;
      const tgt = e.sets.reduce((a, x) => a + x.reps, 0);
      const act = Object.values(lg).reduce((a, x) => a + x.reps, 0);
      return {
        idx: i,
        n: String(i + 1).padStart(2, '0'),
        name: e.name,
        target: targetSummary(e),
        actual: e.sets.length + ' sets · ' + Object.keys(lg).sort().map((k) => lg[k].reps).join('/') + ' reps',
        isDone: done,
        rest: mmss(e.rest),
        short: done && act < tgt,
        delta: (act - tgt) + ' reps',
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
    return dayStatus(day, dayLogsMapOf(dk, day), !!skips[dk]);
  }

  const todayRows = buildDayRows(selExercises, selDayKey);
  const doneCount = todayRows.filter((r) => r.isDone).length;
  const selDayLogsMap = dayLogsMapOf(selDayKey, selDay);
  const curIdxInSelDay = firstOpenIdxIn(selExercises, selDayLogsMap);
  const selDayStatus = dayStatus(selDay, selDayLogsMap, !!skips[selDayKey]);
  const programComplete = program.weeks.every((w) => w.days.every((d) => {
    const s = statusOf(w, d);
    return s === 'done' || s === 'skipped';
  }));

  const weeksStrip = program.weeks.map((w, i) => ({
    key: w.key,
    label: w.label,
    sub: w.sub,
    isSelected: i === safeWeekIdx,
    onClick: () => selectWeek(i),
  }));
  const daysStrip = selWeek.days.map((d, i) => ({
    key: d.key,
    label: d.key,
    isSelected: i === safeDayIdx,
    onClick: () => selectDay(i),
  }));

  const safeActiveIdx = Math.min(activeIdx, selExercises.length - 1);
  const activeEx = selExercises[safeActiveIdx];
  const setRows = activeEx.sets.map((t, k) => {
    const no = k + 1;
    const lg = logsOf(selDayKey, safeActiveIdx)[no];
    const nextNo = Object.keys(logsOf(selDayKey, safeActiveIdx)).length + 1;
    const actual = draftFor(safeActiveIdx, no);
    const short = !!lg && actual < t.reps;
    const rir = lg ? lg.rir : undefined;
    const load = loadFor(safeActiveIdx, no);
    return {
      no,
      load,
      loadChanged: load !== t.load,
      targetText: t.reps + ' × ' + loadTxt(t.load) + ' · RIR ' + t.rir,
      actual,
      isLogged: !!lg,
      isActive: !lg && no === nextNo,
      isUpcoming: !lg && no !== nextNo,
      short,
      delta: '−' + (t.reps - actual),
      rirLabel: rir == null ? 'RIR' : 'RIR ' + rir,
      rir,
    };
  });

  const repsSet = [...new Set(activeEx.sets.map((x) => x.reps))];
  const loadsSet = [...new Set(activeEx.sets.map((x) => x.load))];
  const rirsSet = [...new Set(activeEx.sets.map((x) => x.rir))].sort();
  const ex = {
    name: activeEx.name,
    note: activeEx.note,
    pos: (safeActiveIdx + 1) + ' / ' + selExercises.length,
    weekDayLabel: selWeek.label + ' · DAY ' + (safeDayIdx + 1),
    setCount: String(activeEx.sets.length),
    repRange: range(repsSet),
    loadRange: loadsSet[0] == null ? 'BW' : range(loadsSet),
    rirRange: range(rirsSet),
    isInProgress: safeActiveIdx === curIdxInSelDay,
  };
  const hasLoggedSets = Object.keys(logsOf(selDayKey, safeActiveIdx)).length > 0;
  const nextSetNo = Math.min(Object.keys(logsOf(selDayKey, safeActiveIdx)).length + 1, activeEx.sets.length);

  const timerView = {
    isIdle: timer.status === 'idle',
    isSuggest: timer.status === 'suggest',
    isCounting: timer.status === 'running' || timer.status === 'paused',
    isDone: timer.status === 'done',
    label: mmss(timer.remaining),
    hint: timer.status === 'paused' ? 'PAUSED · TAP TO RESUME' : 'TAP TO PAUSE',
    pct: (timer.remaining / timer.total) * 100,
  };

  function buildProgramTable(exercises) {
    return exercises.map((e) => ({
      name: e.name,
      rest: mmss(e.rest),
      varies: new Set(e.sets.map((x) => x.load + '/' + x.rir)).size > 1,
      rows: e.sets.map((x, k) => ({ no: k + 1, reps: String(x.reps), load: loadTxt(x.load), rir: String(x.rir) })),
    }));
  }

  const dayCounts = program.weeks.map((w) => w.days.length);
  const exCounts = program.weeks.flatMap((w) => w.days.map((d) => d.exercises.length));
  const programSummary = program.weeks.length + ' WEEKS - ' + range(dayCounts) + ' DAYS PER WEEK - ' + range(exCounts) + ' EXERCISES PER DAY';

  const trainingDays = selWeek.days.map((d) => ({
    key: d.key,
    label: d.label,
    summary: d.exercises.length + ' exercises · ' + d.exercises.reduce((a, e) => a + e.sets.length, 0) + ' sets',
    programTable: buildProgramTable(d.exercises),
  }));

  function computeDayVolume(week, day) {
    const dk = dayKeyOf(week, day);
    let target = 0;
    let actual = 0;
    day.exercises.forEach((e, i) => {
      const lg = logsOf(dk, i);
      e.sets.forEach((x, k) => {
        const load = x.load || 0;
        target += x.reps * load;
        const l = lg[k + 1];
        if (l) actual += l.reps * (l.load !== undefined ? l.load || 0 : load);
      });
    });
    return { target, actual };
  }

  const STATUS_LABEL = { done: 'DONE', partial: 'PARTIAL', skipped: 'SKIPPED' };
  const STATUS_COLOR = { done: 'var(--ok)', partial: 'var(--warn)', skipped: 'var(--acL)' };

  // History: one session per non-pending app day plus each Log session of the imported xlsx (minus
  // those the app also has, same date + day — e.g. after re-importing an exported file), newest
  // first, grouped by month; app days without any dated set go last under "SENZA DATA".
  const fmtSets = (sets) => sets.map((x) => (x.load ? x.load + '×' : '') + x.reps).join(' · ');
  const sameLabel = (a, b) => (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase();
  const sessions = [];
  program.weeks.forEach((week, wi) => week.days.forEach((day, di) => {
    const status = statusOf(week, day);
    if (status === 'pending') return;
    const dk = dayKeyOf(week, day);
    const dayLogs = logs[dk] || {};
    const dates = Object.values(dayLogs).flatMap((ex) => Object.values(ex).map((e) => e.date)).filter(Boolean).sort();
    const { target, actual } = computeDayVolume(week, day);
    sessions.push({
      key: dk,
      date: dates[dates.length - 1] || null,
      order: wi * 1000 + di,
      label: day.label.toUpperCase(),
      sub: week.label,
      status: STATUS_LABEL[status],
      dotColor: STATUS_COLOR[status],
      volumePct: target === 0 ? null : Math.round((actual / target) * 100),
      exercises: day.exercises.map((e, i) => {
        const lg = dayLogs[i] || {};
        const sets = Object.keys(lg).map(Number).sort((x, y) => x - y)
          .map((no) => ({ reps: lg[no].reps, load: lg[no].load !== undefined ? lg[no].load : e.sets[no - 1].load }));
        return { name: e.name, detail: sets.length + '/' + e.sets.length + (sets.length ? ' · ' + fmtSets(sets) : ''), isDone: sets.length >= e.sets.length };
      }),
    });
  }));
  sheetHistory.forEach((h, idx) => {
    if (sessions.some((x) => x.date === h.date && sameLabel(x.label, h.day))) return;
    const planDay = program.weeks[0].days.find((d) => sameLabel(d.label, h.day));
    const target = planDay ? planDay.exercises.reduce((a, e) => a + e.sets.reduce((b, x) => b + x.reps * (x.load || 0), 0), 0) : 0;
    const actual = h.sets.reduce((a, x) => a + x.reps * (x.load || 0), 0);
    const byExercise = new Map();
    h.sets.forEach((x) => { if (!byExercise.has(x.exercise)) byExercise.set(x.exercise, []); byExercise.get(x.exercise).push(x); });
    sessions.push({
      key: 'xlsx-' + idx,
      date: h.date,
      order: -1,
      label: (h.day || 'Sessione').toUpperCase(),
      sub: 'XLSX',
      status: null,
      dotColor: 'var(--ok)',
      volumePct: target === 0 ? null : Math.round((actual / target) * 100),
      exercises: [...byExercise].map(([name, sets]) => ({ name, detail: sets.length + ' sets · ' + fmtSets(sets), isDone: true })),
    });
  });
  sessions.sort((x, y) => (y.date || '').localeCompare(x.date || '') || y.order - x.order);
  const historyGroups = [];
  sessions.forEach((x) => {
    const key = x.date ? x.date.slice(0, 7) : 'none';
    let group = historyGroups.find((g) => g.key === key);
    if (!group) {
      group = { key, label: x.date ? MONTHS_IT[Number(x.date.slice(5, 7)) - 1] + ' ' + x.date.slice(0, 4) : 'SENZA DATA', entries: [] };
      historyGroups.push(group);
    }
    group.entries.push({ ...x, date: x.date ? x.date.split('-').reverse().join('/') : x.status });
  });

  const goToday = () => setScreen('today');
  const goProgram = () => setScreen('program');
  const goHistory = () => setScreen('history');

  // Swipe navigation: from an exercise, finger right → back to its day on Today; on the tabs, finger
  // right → previous tab, left → next tab, wrapping around (Today ↔ Program ↔ History).
  const TABS = ['today', 'program', 'history'];
  function swipeTo(next, dir) {
    setEnterDir(dir);
    setScreen(next);
  }
  const tabIdx = TABS.indexOf(screen);
  const swipe = useSwipeNav(screen === 'active'
    ? { onSwipeRight: () => swipeTo('today', 'right') }
    : {
      onSwipeRight: () => swipeTo(TABS[(tabIdx + TABS.length - 1) % TABS.length], 'right'),
      onSwipeLeft: () => swipeTo(TABS[(tabIdx + 1) % TABS.length], 'left'),
    });

  return (
    <div className="app-shell">
      <div className="phone">
        <div
          key={screen}
          {...swipe.handlers}
          onAnimationEnd={(e) => { if (e.target === e.currentTarget) setEnterDir(null); }}
          className={enterDir ? 'screen-enter-' + enterDir : undefined}
          style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, ...swipe.style }}
        >
          {screen === 'today' && (
            <TodayScreen
              todayRows={todayRows}
              doneCount={doneCount}
              totalCount={selExercises.length}
              dayLabel={'DAY ' + (safeDayIdx + 1)}
              weeksStrip={weeksStrip}
              daysStrip={daysStrip}
              programComplete={programComplete}
              isSkipped={selDayStatus === 'skipped'}
              onToggleSkip={() => toggleSkip(selDayKey)}
              goProgram={goProgram}
              goHistory={goHistory}
            />
          )}
          {screen === 'active' && (
            <ActiveScreen
              ex={ex}
              setRows={setRows}
              nextSetNo={nextSetNo}
              timer={timerView}
              goToday={goToday}
              startRest={() => setTimer((t) => ({ ...t, status: 'running' }))}
              toggleRest={() => setTimer((t) => ({ ...t, status: t.status === 'running' ? 'paused' : 'running' }))}
              resetRest={() => setTimer({ status: 'idle', remaining: restOf(safeActiveIdx), total: restOf(safeActiveIdx) })}
              inc={(no) => adjust(safeActiveIdx, no, 1)}
              dec={(no) => adjust(safeActiveIdx, no, -1)}
              log={(no) => logSet(safeActiveIdx, no)}
              setRir={(no, v) => setRirValue(safeActiveIdx, no, v)}
              incLoad={(no) => adjustLoad(safeActiveIdx, no, 2.5)}
              decLoad={(no) => adjustLoad(safeActiveIdx, no, -2.5)}
              setLoad={(no, v) => setLoadValue(safeActiveIdx, no, v)}
              hasLoggedSets={hasLoggedSets}
              undoLastSet={() => undoLastSet(safeActiveIdx)}
              resetExercise={() => resetExercise(safeActiveIdx)}
            />
          )}
          {screen === 'program' && (
            <ProgramScreen
              programSummary={programSummary}
              weeksStrip={weeksStrip}
              trainingDays={trainingDays}
              onImportFile={importProgramFile}
              importError={importError}
              hasImportedProgram={hasImportedProgram}
              onExportFile={exportProgramFile}
              exportError={exportError}
              goToday={goToday}
              goHistory={goHistory}
            />
          )}
          {screen === 'history' && (
            <HistoryScreen historyGroups={historyGroups} goToday={goToday} goProgram={goProgram} />
          )}
        </div>
      </div>
    </div>
  );
}
