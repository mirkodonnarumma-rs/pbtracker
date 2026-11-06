/**
 * The week to append to a repeating program: a copy of the last one, with each set's target load
 * replaced by the load actually logged for it, so a load raised (or filled in, if the sheet left it
 * blank) carries over. Reps and RIR targets stay as they are.
 */
export default function nextWeek(program, logs) {
  const last = program.weeks[program.weeks.length - 1];
  const key = 'W' + (program.weeks.length + 1);
  return {
    ...last,
    key,
    label: key,
    days: last.days.map((day) => {
      const dayLogs = logs[last.key + '|' + day.key] || {};
      return {
        ...day,
        exercises: day.exercises.map((ex, i) => ({
          ...ex,
          sets: ex.sets.map((set, s) => {
            const logged = (dayLogs[i] || {})[s + 1];
            return logged && logged.load !== undefined ? { ...set, load: logged.load } : set;
          }),
        })),
      };
    }),
  };
}
