import { useEffect, useState } from 'react';
import { EXERCISES, INITIAL_LOGS, loadTxt, mmss, range, targetSummary } from './exercises';
import TodayScreen from './screens/TodayScreen';
import ActiveScreen from './screens/ActiveScreen';
import ProgramScreen from './screens/ProgramScreen';
import HistoryScreen from './screens/HistoryScreen';

const PROGRESSION = [
  { wk: 'W1', load: '95 kg', reps: '5/5/5/5', pct: 78 },
  { wk: 'W2', load: '100 kg', reps: '5/5/5/5', pct: 88 },
  { wk: 'W3', load: '105 kg', reps: '5/5/5/4', pct: 100 },
];

const PAST_HISTORY = [
  { label: 'W2 · DAY 4 — UPPER PULL', date: 'FRI 28 AUG', target: 96, actual: 94, short: true, delta: '−2', open: false, lines: [] },
  { label: 'W2 · DAY 3 — LOWER', date: 'WED 26 AUG', target: 78, actual: 78, short: false, delta: '0', open: false, lines: [] },
];

function firstOpenIdx(logs) {
  for (let i = 0; i < EXERCISES.length; i++) {
    if (Object.keys(logs[i] || {}).length < EXERCISES[i].sets.length) return i;
  }
  return 0;
}

export default function App() {
  const [screen, setScreen] = useState('today');
  const [activeIdx, setActiveIdx] = useState(() => firstOpenIdx(INITIAL_LOGS));
  const [drafts, setDrafts] = useState({});
  const [rirOpen, setRirOpen] = useState(null);
  const [logs, setLogs] = useState(INITIAL_LOGS);
  const [timer, setTimer] = useState({ status: 'idle', remaining: EXERCISES[activeIdx].rest, total: EXERCISES[activeIdx].rest });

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

  const logsFor = (i) => logs[i] || {};
  const isDoneEx = (i) => Object.keys(logsFor(i)).length >= EXERCISES[i].sets.length;
  const restOf = (i) => EXERCISES[i].rest;
  const draftFor = (i, no) => {
    const k = i + '-' + no;
    if (drafts[k] != null) return drafts[k];
    const lg = logsFor(i)[no];
    if (lg) return lg.reps;
    return EXERCISES[i].sets[no - 1].reps;
  };

  function adjust(i, no, d) {
    const k = i + '-' + no;
    const v = Math.max(0, Math.min(50, draftFor(i, no) + d));
    setDrafts((prev) => ({ ...prev, [k]: v }));
    setLogs((prev) => {
      const lg = (prev[i] || {})[no];
      if (!lg) return prev;
      return { ...prev, [i]: { ...prev[i], [no]: { ...lg, reps: v } } };
    });
  }

  function logSet(i, no) {
    const v = draftFor(i, no);
    setLogs((prev) => ({ ...prev, [i]: { ...(prev[i] || {}), [no]: { reps: v } } }));
    const rest = restOf(i);
    setTimer({ status: 'suggest', remaining: rest, total: rest });
  }

  function setRirValue(i, no, v) {
    setLogs((prev) => {
      const lg = (prev[i] || {})[no] || { reps: draftFor(i, no) };
      const cur = lg.rir;
      return { ...prev, [i]: { ...(prev[i] || {}), [no]: { ...lg, rir: cur === v ? undefined : v } } };
    });
  }

  function openEx(i) {
    const rest = restOf(i);
    setScreen('active');
    setActiveIdx(i);
    setRirOpen(null);
    setTimer({ status: 'idle', remaining: rest, total: rest });
  }

  const cur = firstOpenIdx(logs);
  const doneCount = EXERCISES.filter((_, i) => isDoneEx(i)).length;

  const todayRows = EXERCISES.map((e, i) => {
    const lg = logsFor(i);
    const n = Object.keys(lg).length;
    const done = isDoneEx(i);
    const tgt = e.sets.reduce((a, x) => a + x.reps, 0);
    const act = Object.values(lg).reduce((a, x) => a + x.reps, 0);
    return {
      idx: i,
      n: String(i + 1).padStart(2, '0'),
      name: e.name,
      target: targetSummary(e),
      actual: e.sets.length + ' sets · ' + Object.keys(lg).sort().map((k) => lg[k].reps).join('/') + ' reps',
      isDone: done,
      isCurrent: !done && i === cur,
      isUpcoming: !done && i !== cur,
      progress: 'SET ' + Math.min(n + 1, e.sets.length) + ' OF ' + e.sets.length,
      rest: mmss(e.rest),
      short: done && act < tgt,
      delta: (act - tgt) + ' reps',
      open: () => openEx(i),
    };
  });

  const activeEx = EXERCISES[activeIdx];
  const setRows = activeEx.sets.map((t, k) => {
    const no = k + 1;
    const lg = logsFor(activeIdx)[no];
    const nextNo = Object.keys(logsFor(activeIdx)).length + 1;
    const actual = draftFor(activeIdx, no);
    const short = !!lg && actual < t.reps;
    const open = rirOpen === activeIdx + '-' + no;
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
    pos: (activeIdx + 1) + ' / ' + EXERCISES.length,
    setCount: String(activeEx.sets.length),
    repRange: range(repsSet),
    loadRange: loadsSet[0] == null ? 'BW' : range(loadsSet),
    rirRange: range(rirsSet),
  };
  const exComplete = isDoneEx(activeIdx);
  const nextIdx = Math.min(activeIdx + 1, EXERCISES.length - 1);
  const nextSetNo = Math.min(Object.keys(logsFor(activeIdx)).length + 1, activeEx.sets.length);

  const timerView = {
    isIdle: timer.status === 'idle',
    isSuggest: timer.status === 'suggest',
    isCounting: timer.status === 'running' || timer.status === 'paused',
    isDone: timer.status === 'done',
    label: mmss(timer.remaining),
    hint: timer.status === 'paused' ? 'PAUSED · TAP TO RESUME' : 'TAP TO PAUSE',
    pct: (timer.remaining / timer.total) * 100,
  };

  const programTable = EXERCISES.map((e) => ({
    name: e.name,
    rest: mmss(e.rest),
    varies: new Set(e.sets.map((x) => x.load + '/' + x.rir)).size > 1,
    rows: e.sets.map((x, k) => ({ no: k + 1, reps: String(x.reps), load: loadTxt(x.load), rir: String(x.rir) })),
  }));

  let liveTarget = 0;
  let liveActual = 0;
  const liveLines = [];
  EXERCISES.forEach((e, i) => {
    const lg = logsFor(i);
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
    const loads = [...new Set(e.sets.map((x) => x.load))];
    const loadStr = loads[0] == null ? 'BW' : loads.length > 1 ? Math.max(...loads) + '–' + Math.min(...loads) : loads[0];
    liveLines.push({
      name: e.name,
      target: e.sets.map((x) => x.reps).join('/') + ' @ ' + loadStr,
      actual: e.sets.map((x, k) => (lg[k + 1] ? lg[k + 1].reps : '—')).join('/'),
      short: sh,
    });
  });
  const dayTarget = EXERCISES.reduce((a, e) => a + e.sets.reduce((b, x) => b + x.reps, 0), 0);
  const history = [
    {
      label: 'W3 · DAY 1 — LOWER',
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
            currentName={EXERCISES[cur].name}
            continueSession={() => openEx(cur)}
            goProgram={goProgram}
            goHistory={goHistory}
          />
        )}
        {screen === 'active' && (
          <ActiveScreen
            ex={ex}
            setRows={setRows}
            exComplete={exComplete}
            nextExName={EXERCISES[nextIdx].name}
            nextSetNo={nextSetNo}
            timer={timerView}
            goToday={goToday}
            startRest={() => setTimer((t) => ({ ...t, status: 'running' }))}
            toggleRest={() => setTimer((t) => ({ ...t, status: t.status === 'running' ? 'paused' : 'running' }))}
            resetRest={() => setTimer({ status: 'idle', remaining: restOf(activeIdx), total: restOf(activeIdx) })}
            nextExercise={() => openEx(nextIdx)}
            inc={(no) => adjust(activeIdx, no, 1)}
            dec={(no) => adjust(activeIdx, no, -1)}
            log={(no) => logSet(activeIdx, no)}
            toggleRir={(no) => setRirOpen(rirOpen === activeIdx + '-' + no ? null : activeIdx + '-' + no)}
            setRir={(no, v) => setRirValue(activeIdx, no, v)}
          />
        )}
        {screen === 'program' && (
          <ProgramScreen programTable={programTable} goToday={goToday} goHistory={goHistory} />
        )}
        {screen === 'history' && (
          <HistoryScreen progression={PROGRESSION} history={history} goToday={goToday} goProgram={goProgram} />
        )}
      </div>
    </div>
  );
}
