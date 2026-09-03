import { useEffect, useRef, useState } from 'react';
import { DEFAULT_PROGRAM, DEFAULT_LOGS, loadTxt, mmss, range, targetSummary } from './exercises';
import { parseProgramXlsx } from './importProgram';
import TodayScreen from './screens/TodayScreen';
import ActiveScreen from './screens/ActiveScreen';
import ProgramScreen from './screens/ProgramScreen';
import HistoryScreen from './screens/HistoryScreen';

const PROGRAM_STORAGE_KEY = 'gymbro.program';

const PROGRESSION = [
  { wk: 'W1', load: '95 kg', reps: '5/5/5/5', pct: 78 },
  { wk: 'W2', load: '100 kg', reps: '5/5/5/5', pct: 88 },
  { wk: 'W3', load: '105 kg', reps: '5/5/5/4', pct: 100 },
];

const PAST_HISTORY = [
  { label: 'W2 · DAY 4 — UPPER PULL', date: 'FRI 28 AUG', target: 96, actual: 94, short: true, delta: '−2', open: false, lines: [] },
  { label: 'W2 · DAY 3 — LOWER', date: 'WED 26 AUG', target: 78, actual: 78, short: false, delta: '0', open: false, lines: [] },
];

function loadStoredProgram() {
  try {
    const raw = localStorage.getItem(PROGRAM_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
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

function firstOpenLocation(program, logs) {
  for (let wi = 0; wi < program.weeks.length; wi++) {
    const week = program.weeks[wi];
    for (let di = 0; di < week.days.length; di++) {
      const day = week.days[di];
      const dayLogs = logs[dayKeyOf(week, day)] || {};
      const open = day.exercises.some((e, i) => Object.keys(dayLogs[i] || {}).length < e.sets.length);
      if (open) return { weekIdx: wi, dayIdx: di };
    }
  }
  const lastWeek = program.weeks.length - 1;
  return { weekIdx: lastWeek, dayIdx: program.weeks[lastWeek].days.length - 1 };
}

export default function App() {
  const [screen, setScreen] = useState('today');
  const [program, setProgram] = useState(() => loadStoredProgram() || DEFAULT_PROGRAM);
  const [logs, setLogs] = useState(() => (loadStoredProgram() ? {} : DEFAULT_LOGS));
  const [importError, setImportError] = useState(null);

  const liveLoc = firstOpenLocation(program, logs);
  const liveWeek = program.weeks[liveLoc.weekIdx];
  const liveDay = liveWeek.days[liveLoc.dayIdx];
  const liveDayKey = dayKeyOf(liveWeek, liveDay);
  const liveExercises = liveDay.exercises;
  const liveDayLogs = logs[liveDayKey] || {};

  const [selectedWeekIdx, setSelectedWeekIdx] = useState(() => liveLoc.weekIdx);
  const [selectedDayIdx, setSelectedDayIdx] = useState(() => liveLoc.dayIdx);
  const [activeIdx, setActiveIdx] = useState(() => firstOpenIdxIn(liveExercises, liveDayLogs));
  const [drafts, setDrafts] = useState({});
  const [rirOpen, setRirOpen] = useState(null);
  const [timer, setTimer] = useState({ status: 'idle', remaining: liveExercises[activeIdx].rest, total: liveExercises[activeIdx].rest });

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

  const prevLiveLocRef = useRef(liveLoc);
  useEffect(() => {
    const prev = prevLiveLocRef.current;
    if (prev.weekIdx !== liveLoc.weekIdx || prev.dayIdx !== liveLoc.dayIdx) {
      const wasFollowingLive = selectedWeekIdx === prev.weekIdx && selectedDayIdx === prev.dayIdx;
      if (screen !== 'active' && wasFollowingLive && liveLoc.weekIdx === prev.weekIdx) {
        setSelectedDayIdx(liveLoc.dayIdx);
      }
    }
    prevLiveLocRef.current = liveLoc;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- liveLoc is a fresh object every render; track its primitives instead
  }, [liveLoc.weekIdx, liveLoc.dayIdx, selectedWeekIdx, selectedDayIdx, screen]);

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
      return { ...prev, [selDayKey]: { ...dayLogs, [i]: { ...(dayLogs[i] || {}), [no]: { reps: v } } } };
    });
    const rest = restOf(i);
    setTimer({ status: 'suggest', remaining: rest, total: rest });
  }

  function setRirValue(i, no, v) {
    setLogs((prev) => {
      const dayLogs = prev[selDayKey] || {};
      const lg = (dayLogs[i] || {})[no] || { reps: draftFor(i, no) };
      const cur = lg.rir;
      return { ...prev, [selDayKey]: { ...dayLogs, [i]: { ...(dayLogs[i] || {}), [no]: { ...lg, rir: cur === v ? undefined : v } } } };
    });
  }

  function openEx(i) {
    const rest = restOf(i);
    setScreen('active');
    setActiveIdx(i);
    setRirOpen(null);
    setTimer({ status: 'idle', remaining: rest, total: rest });
  }

  function selectWeek(i) {
    setSelectedWeekIdx(i);
    setSelectedDayIdx(0);
  }

  function selectDay(i) {
    setSelectedDayIdx(i);
  }

  function importProgramFile(file) {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = await parseProgramXlsx(reader.result);
        localStorage.setItem(PROGRAM_STORAGE_KEY, JSON.stringify(parsed));
        setProgram(parsed);
        setLogs({});
        setDrafts({});
        setRirOpen(null);
        setActiveIdx(0);
        setSelectedWeekIdx(0);
        setSelectedDayIdx(0);
        setImportError(null);
        setScreen('program');
      } catch (err) {
        setImportError(err.message || 'Import fallito.');
      }
    };
    reader.onerror = () => setImportError('Impossibile leggere il file.');
    reader.readAsArrayBuffer(file);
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

  function isDayFullyDone(week, day) {
    const dk = dayKeyOf(week, day);
    return day.exercises.every((e, i) => Object.keys(logsOf(dk, i)).length >= e.sets.length);
  }

  const todayRows = buildDayRows(selExercises, selDayKey);
  const doneCount = todayRows.filter((r) => r.isDone).length;
  const selDayLogsMap = {};
  selExercises.forEach((_, i) => { selDayLogsMap[i] = logsOf(selDayKey, i); });
  const curIdxInSelDay = firstOpenIdxIn(selExercises, selDayLogsMap);
  const programComplete = program.weeks.every((w) => w.days.every((d) => isDayFullyDone(w, d)));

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
    const open = rirOpen === safeActiveIdx + '-' + no;
    const rir = lg ? lg.rir : undefined;
    return {
      no,
      targetText: t.reps + ' × ' + loadTxt(t.load) + ' · RIR ' + t.rir,
      actual,
      isLogged: !!lg,
      isActive: !lg && no === nextNo,
      isUpcoming: !lg && no !== nextNo,
      short,
      delta: '−' + (t.reps - actual),
      rirOpen: open,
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

  const programTable = selExercises.map((e) => ({
    name: e.name,
    rest: mmss(e.rest),
    varies: new Set(e.sets.map((x) => x.load + '/' + x.rir)).size > 1,
    rows: e.sets.map((x, k) => ({ no: k + 1, reps: String(x.reps), load: loadTxt(x.load), rir: String(x.rir) })),
  }));

  const dayCounts = program.weeks.map((w) => w.days.length);
  const exCounts = program.weeks.flatMap((w) => w.days.map((d) => d.exercises.length));
  const programSummary = program.weeks.length + ' WEEKS · ' + range(dayCounts) + ' DAYS / WEEK · ' + range(exCounts) + ' EXERCISES / DAY';

  const trainingDays = selWeek.days.map((d, i) => ({
    key: d.key,
    label: d.label,
    summary: d.exercises.length + ' exercises · ' + d.exercises.reduce((a, e) => a + e.sets.length, 0) + ' sets',
    isSelected: i === safeDayIdx,
    onClick: () => selectDay(i),
  }));

  let liveTarget = 0;
  let liveActual = 0;
  const liveLines = [];
  liveExercises.forEach((e, i) => {
    const lg = logsOf(liveDayKey, i);
    if (!Object.keys(lg).length) return;
    let tgt = 0;
    let act = 0;
    let sh = false;
    e.sets.forEach((x, k) => {
      const l = lg[k + 1];
      if (!l) return;
      tgt += x.reps;
      act += l.reps;
      if (l.reps < x.reps) sh = true;
    });
    liveTarget += tgt;
    liveActual += act;
    liveLines.push({
      name: e.name,
      target: e.sets.map((x) => x.reps).join('/') + ' @ ' + (e.sets[0].load == null ? 'BW' : range([...new Set(e.sets.map((x) => x.load))])),
      actual: e.sets.map((x, k) => (lg[k + 1] ? lg[k + 1].reps : '—')).join('/'),
      short: sh,
    });
  });
  const dayTarget = liveExercises.reduce((a, e) => a + e.sets.reduce((b, x) => b + x.reps, 0), 0);
  const history = [
    {
      label: liveWeek.label + ' · DAY ' + (liveLoc.dayIdx + 1) + ' — ' + liveDay.label,
      date: 'IN PROGRESS',
      target: liveTarget,
      actual: liveActual,
      planned: dayTarget + ' PLANNED TODAY',
      short: liveActual < liveTarget,
      delta: '−' + (liveTarget - liveActual) + ' on sets logged',
      open: true,
      lines: liveLines,
    },
    ...PAST_HISTORY,
  ];

  const goToday = () => setScreen('today');
  const goProgram = () => setScreen('program');
  const goHistory = () => setScreen('history');

  return (
    <div className="app-shell">
      <div className="phone">
        {screen === 'today' && (
          <TodayScreen
            todayRows={todayRows}
            doneCount={doneCount}
            totalCount={selExercises.length}
            weekNumberLabel={'WEEK ' + (safeWeekIdx + 1) + ' / ' + program.weeks.length}
            dayLabel={'DAY ' + (safeDayIdx + 1)}
            daySubLabel={selDay.label}
            weeksStrip={weeksStrip}
            daysStrip={daysStrip}
            programComplete={programComplete}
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
            toggleRir={(no) => setRirOpen(rirOpen === safeActiveIdx + '-' + no ? null : safeActiveIdx + '-' + no)}
            setRir={(no, v) => setRirValue(safeActiveIdx, no, v)}
          />
        )}
        {screen === 'program' && (
          <ProgramScreen
            programTable={programTable}
            programSummary={programSummary}
            weeksStrip={weeksStrip}
            trainingDays={trainingDays}
            weekTargetsLabel={selWeek.label + ' TARGETS — PER SET'}
            onImportFile={importProgramFile}
            importError={importError}
            goToday={goToday}
            goHistory={goHistory}
          />
        )}
        {screen === 'history' && (
          <HistoryScreen progression={PROGRESSION} history={history} goToday={goToday} goProgram={goProgram} />
        )}
      </div>
    </div>
  );
}
