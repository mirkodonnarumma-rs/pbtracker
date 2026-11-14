import { dayStatus, metTarget, setsSummary, targetSummary, weekShort } from './exercises.js';

const MONTHS_IT = ['GENNAIO', 'FEBBRAIO', 'MARZO', 'APRILE', 'MAGGIO', 'GIUGNO', 'LUGLIO', 'AGOSTO', 'SETTEMBRE', 'OTTOBRE', 'NOVEMBRE', 'DICEMBRE'];
const STATUS_LABEL = { done: 'FATTO', partial: 'PARZIALE', skipped: 'SALTATO' };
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

// What was done of an exercise, against its target: `done` is [{ set, target }], target null when unknown.
// 'ok' when every planned set was done and reached its target, 'short' when not, 'plain' without targets.
function doneOf(name, target, done, total, isSkipped) {
  const hasTargets = done.length > 0 && done.every((d) => d.target);
  const tone = !hasTargets ? 'plain' : done.length >= total && done.every((d) => metTarget(d.set, d.target)) ? 'ok' : 'short';
  return {
    name, target, isSkipped, total, done: done.length, isDone: done.length >= total, tone,
    doneText: done.length ? setsSummary(done.map((d) => d.set)) : null,
  };
}

// One session per non-pending app day plus each Log session of the imported xlsx (minus those the app
// also has, same date + day — e.g. after re-importing an exported file), newest first, grouped by
// month; app days without any dated set go last under "SENZA DATA".
export default function buildHistoryGroups(program, logs, skips, exSkips, sheetHistory) {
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
      sub: weekShort(week).toUpperCase(),
      status: STATUS_LABEL[status],
      dotColor: STATUS_COLOR[status],
      volumePct: target === 0 ? null : Math.round((actual / target) * 100),
      exercises: day.exercises.map((e, i) => {
        const lg = dayLogs[i] || {};
        const done = e.sets.flatMap((t, k) => {
          const l = lg[k + 1];
          return l ? [{ set: { reps: l.reps, rir: l.rir, load: l.load !== undefined ? l.load : t.load }, target: t }] : [];
        });
        return doneOf(e.name, targetSummary(e), done, e.sets.length, !!daySkips[i]);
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
      // The program day's exercises in its order, those without a set in the Log as skipped, then any
      // exercise the Log has that the program day doesn't.
      exercises: [
        ...(planDay ? planDay.exercises : []).map((planEx) => {
          const entry = [...byExercise].find(([name]) => sameLabel(name, planEx.name));
          const done = entry ? entry[1].map((x) => ({ set: x, target: planEx.sets[x.setNo - 1] || null })) : [];
          return doneOf(planEx.name, targetSummary(planEx), done, planEx.sets.length, !entry);
        }),
        ...[...byExercise]
          .filter(([name]) => !planDay || !planDay.exercises.some((e) => sameLabel(e.name, name)))
          .map(([name, sets]) => doneOf(name, null, sets.map((x) => ({ set: x, target: null })), sets.length, false)),
      ],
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
