const sameName = (a, b) => (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase();

const latestDate = (sets) => Object.values(sets).reduce((max, s) => (s.date > max ? s.date : max), '');

/**
 * The most recent time an exercise was done, on any day other than the current one, from the app's logs
 * and the imported xlsx's Log sheet: { date: 'yyyy-mm-dd' or '', sets: { [setNumber]: { reps, load, rir } } },
 * or null if it never was. Matches by name, since the same exercise can sit on several days.
 */
export default function lastPerformance(name, currentDayKey, program, logs, sheetHistory) {
  let best = null;
  const consider = (date, sets) => {
    if (!best || date > best.date) best = { date, sets };
  };

  program.weeks.forEach((week) => week.days.forEach((day) => {
    const dayKey = week.key + '|' + day.key;
    if (dayKey === currentDayKey) return;
    day.exercises.forEach((e, i) => {
      const lg = (logs[dayKey] || {})[i];
      if (!sameName(e.name, name) || !lg || !Object.keys(lg).length) return;
      const sets = {};
      Object.keys(lg).forEach((no) => {
        const l = lg[no];
        const target = e.sets[no - 1];
        sets[no] = { reps: l.reps, rir: l.rir, date: l.date || '', load: l.load !== undefined ? l.load : target ? target.load : null };
      });
      consider(latestDate(sets), sets);
    });
  }));

  sheetHistory.forEach((session) => {
    const sets = {};
    session.sets.forEach((s) => {
      if (sameName(s.exercise, name) && s.setNo != null) sets[s.setNo] = { reps: s.reps, load: s.load, rir: s.rir };
    });
    if (Object.keys(sets).length) consider(session.date || '', sets);
  });

  return best;
}
