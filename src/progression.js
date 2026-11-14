import { dayName, weekShort } from './exercises.js';

const nameKey = (name) => (name || '').trim().toLowerCase();

const isBetter = (a, b) => (a.load || 0) > (b.load || 0) || ((a.load || 0) === (b.load || 0) && a.reps > b.reps);

/**
 * How each exercise went over time, from the app's logs and the imported xlsx's Log sheet. One entry per
 * exercise, by name: { name, unit: 'kg' | 'reps', points: [{ date: 'yyyy-mm-dd', value, load, reps, rir,
 * sets, volume, where }] }, oldest first, with one point per date: the top set of that date (highest load,
 * then most reps), plus where it was done ('Giorno 1 · Sett. 2', or the Log sheet's day), every set done that
 * date with its target (`done: [{ set, target }]`) and the exercise's planned sets (`plan`). Targets and plan
 * are null when the Log sheet's day isn't in the program. `value` is the load, or the reps for an exercise
 * never done with a load. Sets without a date are left out.
 */
export default function progression(program, logs, sheetHistory) {
  const byName = new Map();
  const add = (name, date, where, set, target, plan) => {
    if (!date || typeof date !== 'string' || set.reps == null) return;
    const key = nameKey(name);
    if (!byName.has(key)) byName.set(key, { name: name.trim(), byDate: new Map() });
    const { byDate } = byName.get(key);
    const day = byDate.get(date);
    if (!day) byDate.set(date, { date, ...set, where, plan, done: [{ set, target }] });
    else {
      const rest = { where: day.where, plan: day.plan, done: [...day.done, { set, target }] };
      byDate.set(date, isBetter(set, day) ? { date, ...set, ...rest } : { ...day, ...rest });
    }
  };

  program.weeks.forEach((week) => week.days.forEach((day) => {
    const dayLogs = logs[week.key + '|' + day.key] || {};
    const where = dayName(day) + ' · ' + weekShort(week);
    day.exercises.forEach((ex, i) => {
      Object.entries(dayLogs[i] || {}).forEach(([no, l]) => {
        const target = ex.sets[no - 1];
        add(ex.name, l.date, where, { reps: l.reps, rir: l.rir, load: l.load !== undefined ? l.load : target ? target.load : null }, target || null, ex.sets);
      });
    });
  }));
  sheetHistory.forEach((session) => {
    const planDay = program.weeks[0].days.find((d) => nameKey(d.label) === nameKey(session.day));
    session.sets.forEach((s) => {
      const planEx = planDay && planDay.exercises.find((e) => nameKey(e.name) === nameKey(s.exercise));
      add(s.exercise, session.date, session.day || 'Log', { reps: s.reps, rir: s.rir, load: s.load }, (planEx && planEx.sets[s.setNo - 1]) || null, planEx ? planEx.sets : null);
    });
  });

  return [...byName.values()].map(({ name, byDate }) => {
    const all = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
    const unit = all.some((p) => p.load > 0) ? 'kg' : 'reps';
    const points = (unit === 'kg' ? all.filter((p) => p.load > 0) : all).map((p) => ({ ...p, value: unit === 'kg' ? p.load : p.reps }));
    return { name, unit, points };
  }).sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * The exercises of `progression` grouped by program day (the day's key, across every week), in program
 * order, so the picker can show one day at a time. Exercises only in the Log sheet, or no longer in the
 * program, go in a last 'Altri' group. Only exercises with data; empty groups are left out.
 * Returns [{ key, label, title, names: [name] }], where `names` are the `progression` entry names.
 */
export function progressGroups(program, exercises) {
  const withData = new Map(exercises.filter((e) => e.points.length > 0).map((e) => [nameKey(e.name), e.name]));
  const groups = new Map();
  const placed = new Set();
  program.weeks.forEach((week) => week.days.forEach((day) => {
    if (!groups.has(day.key)) groups.set(day.key, { key: day.key, label: dayName(day), title: day.label, names: [] });
    const { names } = groups.get(day.key);
    day.exercises.forEach((ex) => {
      const name = withData.get(nameKey(ex.name));
      if (name && !names.includes(name)) {
        names.push(name);
        placed.add(name);
      }
    });
  }));
  const rest = [...withData.values()].filter((name) => !placed.has(name));
  if (rest.length) groups.set('', { key: '', label: 'Altri', title: 'Altri esercizi', names: rest });
  return [...groups.values()].filter((g) => g.names.length > 0);
}
