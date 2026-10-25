import { dayStatus, loadTxt } from './exercises';

const STATUS_LABEL_IT = { done: 'Completato', partial: 'Parziale', skipped: 'Skippato', pending: 'Da fare' };
const HEADER = ['Esercizio', 'Serie', 'Reps', 'Carico', 'Rir', 'Recupero', 'Note', 'Reps Fatte', 'Rir Fatto', 'Carico Fatto', 'Stato Giorno'];

function joinBySet(dayLogs, exIdx, setCount, pick) {
  const out = [];
  for (let s = 1; s <= setCount; s++) {
    const entry = (dayLogs[exIdx] || {})[s];
    out.push(entry ? pick(entry) : '-');
  }
  return out.join('/');
}

function varies(ex) {
  return new Set(ex.sets.map((x) => x.load + '/' + x.rir)).size > 1;
}

function buildRows(program, logs, skips) {
  const rows = [];
  program.weeks.forEach((week, wi) => {
    rows.push(['Settimana ' + (wi + 1), ...HEADER]);
    week.days.forEach((day, di) => {
      const dayKey = week.key + '|' + day.key;
      const dayLogs = logs[dayKey] || {};
      const dayLogsMap = {};
      day.exercises.forEach((_, i) => { dayLogsMap[i] = dayLogs[i] || {}; });
      const status = dayStatus(day, dayLogsMap, !!skips[dayKey]);
      day.exercises.forEach((ex, exIdx) => {
        const exLogs = dayLogsMap[exIdx];
        const logged = Object.keys(exLogs).length > 0;
        const target = ex.sets[0];
        const note = ex.note + (varies(ex) ? ' (carico/RIR variano per serie, vedi app)' : '');
        rows.push([
          exIdx === 0 ? 'Giorno ' + (di + 1) : '',
          ex.name,
          ex.sets.length,
          target.reps,
          target.load == null ? '' : target.load,
          target.rir,
          ex.rest + "''",
          note,
          logged ? joinBySet(dayLogs, exIdx, ex.sets.length, (e) => e.reps) : '',
          logged ? joinBySet(dayLogs, exIdx, ex.sets.length, (e) => (e.rir != null ? e.rir : '-')) : '',
          logged ? loadTxt(target.load) : '',
          STATUS_LABEL_IT[status],
        ]);
      });
    });
  });
  return rows;
}

export async function buildUpdatedWorkbook(program, logs, skips, { type = 'array' } = {}) {
  const XLSX = await import('xlsx');
  const rows = buildRows(program, logs, skips);
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Programma');
  return XLSX.write(wb, { type, bookType: 'xlsx' });
}
