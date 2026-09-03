function norm(v) {
  return String(v ?? '').trim();
}

function normLower(v) {
  return norm(v).toLowerCase();
}

function firstNumber(v) {
  const m = norm(v).replace(',', '.').match(/-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : null;
}

function findHeaderMap(row) {
  const idx = {};
  row.forEach((cell, i) => {
    const key = normLower(cell);
    if (key) idx[key] = i;
  });
  return idx;
}

const DEFAULT_REST = 90;

/**
 * PT sheet shape (one row per exercise, not per set):
 * a header row per week reading "Settimana N | Esercizio | Serie | Reps | Carico | Rir | Recupero | Note",
 * with "Giorno N" starting a new day in the same (week) column, left blank on the day's following rows.
 * Serie/Reps/Carico/Rir apply uniformly to every set of that exercise (no per-set variation in this format).
 */
export async function parseProgramXlsx(arrayBuffer) {
  const XLSX = await import('xlsx');
  const wb = XLSX.read(arrayBuffer, { type: 'array', cellFormula: false });
  if (!wb.SheetNames.length) throw new Error('Il file non contiene fogli leggibili.');

  const weeks = [];
  const weekMap = new Map();
  let implicitWeekCounter = 0;
  let sawAnyExercise = false;

  wb.SheetNames.forEach((sheetName) => {
    const sheet = wb.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

    let colIdx = null;
    let dayMarkerCol = 0;
    let currentWeek = null;
    let currentDay = null;

    rows.forEach((row) => {
      if (!row.some((c) => norm(c) !== '')) return;

      if (row.some((c) => normLower(c) === 'esercizio')) {
        colIdx = findHeaderMap(row);
        const weekCellIdx = row.findIndex((c) => /settimana/i.test(norm(c)));
        dayMarkerCol = weekCellIdx >= 0 ? weekCellIdx : 0;
        const weekNo = weekCellIdx >= 0 ? firstNumber(row[weekCellIdx]) : null;
        const wk = weekNo != null ? 'W' + weekNo : 'W' + (weeks.length + 1);
        currentWeek = weekMap.get(wk);
        if (!currentWeek) {
          currentWeek = { key: wk, label: wk, sub: null, days: [] };
          weekMap.set(wk, currentWeek);
          weeks.push(currentWeek);
        }
        currentDay = null;
        return;
      }

      if (!colIdx || colIdx.esercizio == null) return;

      const name = norm(row[colIdx.esercizio]);
      if (!name) return;

      if (!currentWeek) {
        implicitWeekCounter += 1;
        const wk = 'W' + implicitWeekCounter;
        currentWeek = { key: wk, label: wk, sub: null, days: [] };
        weeks.push(currentWeek);
      }

      const marker = norm(row[dayMarkerCol]);
      const dayMatch = marker.match(/giorno\s*(\d+)/i);
      if (dayMatch || !currentDay) {
        const dayNo = dayMatch ? dayMatch[1] : String(currentWeek.days.length + 1);
        const key = 'D' + dayNo;
        currentDay = currentWeek.days.find((d) => d.key === key);
        if (!currentDay) {
          currentDay = { key, label: marker || 'Giorno ' + dayNo, exercises: [] };
          currentWeek.days.push(currentDay);
        }
      }

      const setsCount = Math.max(1, Math.round(firstNumber(row[colIdx.serie]) ?? 1));
      const reps = Math.round(firstNumber(row[colIdx.reps]) ?? 0);
      const load = colIdx.carico != null ? firstNumber(row[colIdx.carico]) : null;
      const rir = colIdx.rir != null ? (firstNumber(row[colIdx.rir]) ?? 0) : 0;
      const rest = colIdx.recupero != null ? (firstNumber(row[colIdx.recupero]) ?? DEFAULT_REST) : DEFAULT_REST;
      const note = colIdx.note != null ? norm(row[colIdx.note]) : '';

      currentDay.exercises.push({
        name,
        note,
        rest,
        sets: Array.from({ length: setsCount }, () => ({ reps, load, rir })),
      });
      sawAnyExercise = true;
    });
  });

  if (!sawAnyExercise) {
    throw new Error('Nessun esercizio riconosciuto: verifica che il foglio abbia una riga di intestazione con la colonna "Esercizio" (e "Settimana N" / "Giorno N" nella prima colonna).');
  }

  return { weeks };
}
