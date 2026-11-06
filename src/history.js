import { dayStatus } from './exercises.js';

const MONTHS_IT = ['GENNAIO', 'FEBBRAIO', 'MARZO', 'APRILE', 'MAGGIO', 'GIUGNO', 'LUGLIO', 'AGOSTO', 'SETTEMBRE', 'OTTOBRE', 'NOVEMBRE', 'DICEMBRE'];
const STATUS_LABEL = { done: 'DONE', partial: 'PARTIAL', skipped: 'SKIPPED' };
const STATUS_COLOR = { done: 'var(--ok)', partial: 'var(--warn)', skipped: 'var(--skip)' };

const dayKeyOf = (week, day) => week.key + '|' + day.key;

function computeDayVolume(logs, week, day) {
  const dk = dayKeyOf(week, day);
  let target = 0;
  let actual = 0;
  day.exercises.forEach((e, i) => {
    const lg = (logs[dk] || {})[i] || {};
    e.sets.forEach((x, k) => {
      const load = x.load || 0;
      target += x.reps * load;
      const l = lg[k + 1];
      if (l) actual += l.reps * (l.load !== undefined ? l.load || 0 : load);
    });
  });
  return { target, actual };
}

// One session per non-pending app day plus each Log session of the imported xlsx (minus those the app
// also has, same date + day — e.g. after re-importing an exported file), newest first, grouped by
// month; app days without any dated set go last under "SENZA DATA".
export default function buildHistoryGroups(program, logs, skips, exSkips, sheetHistory) {
  const fmtSets = (sets) => sets.map((x) => (x.load ? x.load + '×' : '') + x.reps).join(' · ');
  const sameLabel = (a, b) => (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase();
  const sessions = [];
  program.weeks.forEach((week, wi) => week.days.forEach((day, di) => {
    const dk = dayKeyOf(week, day);
    const dayLogs = logs[dk] || {};
    const status = dayStatus(day, dayLogs, !!skips[dk], exSkips[dk]);
    if (status === 'pending') return;
    const daySkips = exSkips[dk] || {};
    const dates = [
      ...Object.values(dayLogs).flatMap((ex) => Object.values(ex).map((e) => e.date)),
      ...Object.values(daySkips),
    ].filter((d) => typeof d === 'string').sort();
    const skipDate = typeof skips[dk] === 'string' ? skips[dk] : null;
    const { target, actual } = computeDayVolume(logs, week, day);
    sessions.push({
      key: dk,
      date: (status === 'skipped' && skipDate) || dates[dates.length - 1] || null,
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
        const detail = sets.length + '/' + e.sets.length + (sets.length ? ' · ' + fmtSets(sets) : '');
        return { name: e.name, detail: daySkips[i] ? (sets.length ? detail + ' · ' : '') + 'SKIPPED' : detail, isDone: sets.length >= e.sets.length };
      }),
    });
  }));
  sheetHistory.forEach((h, idx) => {
    if (sessions.some((x) => x.date === h.date && x.status !== STATUS_LABEL.skipped && sameLabel(x.label, h.day))) return;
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
  return historyGroups;
}
