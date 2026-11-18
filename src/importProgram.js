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

// Column index by header name: exact match wins, else the first header starting with the name
// (e.g. "carico" → "Carico di lavoro (kg)"), so trailing columns like "Carico Fatto" never shadow it.
function findHeaderMap(row) {
  const keys = row.map(normLower);
  const col = (name) => {
    const exact = keys.indexOf(name);
    if (exact >= 0) return exact;
    const prefixed = keys.findIndex((k) => k.startsWith(name));
    return prefixed >= 0 ? prefixed : null;
  };
  return {
    esercizio: col('esercizio'),
    serie: keys.indexOf('serie') >= 0 ? keys.indexOf('serie') : null,
    reps: col('reps'),
    carico: col('carico'),
    rir: col('rir'),
    recupero: col('recupero'),
    superset: col('superset'),
    note: col('note'),
  };
}

// "3'" → 180, "2'30\"" → 150, "90\"" → 90, "150''" → 150 (two apostrophes = seconds), "120" → 120.
function parseRest(v) {
  const s = norm(v);
  if (!s) return null;
  const min = s.match(/(\d+)\s*['’′](?!['’])/);
  const sec = s.match(/(\d+)\s*(?:"|''|”|″)/);
  if (min || sec) return (min ? Number(min[1]) * 60 : 0) + (sec ? Number(sec[1]) : 0);
  return firstNumber(s);
}

const DEFAULT_REST = 90;

// Largest xlsx accepted: a real PT sheet is a few tens of KB, and the file is also kept in storage.
export const MAX_XLSX_BYTES = 5 * 1024 * 1024;

// Plausible bounds per column, so a typo or a malformed file (Serie = 10000000, a negative load) is
// reported instead of freezing the app or filling storage. Serie 0 is kept as before (one set).
export const LIMITS = {
  serie: { min: 0, max: 20, label: 'Serie' },
  reps: { min: 0, max: 100, label: 'Reps' },
  carico: { min: 0, max: 1000, label: 'Carico' },
  rir: { min: 0, max: 10, label: 'RIR' },
  recupero: { min: 0, max: 3600, label: 'Recupero (secondi)' },
};

function tooBig(arrayBuffer) {
  return arrayBuffer.byteLength > MAX_XLSX_BYTES;
}

/**
 * PT sheet shape (one row per exercise, not per set): a header row containing at least
 * "Esercizio | Serie | Reps" plus optionally "Carico…", "Rir", "Recupero", "Superset", "Note".
 * Weeks: a "Settimana N" cell in the header row starts week N. With none anywhere, everything lands in W1
 * and the program gets `repeat: true` — App appends a copy of W1 each time the last week is resolved.
 * Days: a "Giorno N" marker in the header's first column (or its "Giorno" column) starts/selects day N;
 * it can be repeated on every row or left blank on the day's following rows (merged-cell style).
 * Serie/Reps/Carico/Rir apply uniformly to every set; ranges ("6-8", "1-2") use the lower bound,
 * the full range is kept in the note. Rows without a numeric "Serie" (footnotes) are skipped, and
 * sheets without such a header (e.g. "Volume", "Log") are ignored.
 */
export async function parseProgramXlsx(arrayBuffer) {
  if (tooBig(arrayBuffer)) throw new Error('Il file è troppo grande: una scheda non supera di solito qualche centinaio di KB.');
  const XLSX = await import('xlsx');
  const wb = XLSX.read(arrayBuffer, { type: 'array', cellFormula: false });
  if (!wb.SheetNames.length) throw new Error('Il file non contiene fogli leggibili.');

  const weeks = [];
  const weekMap = new Map();
  let sawAnyExercise = false;
  let sawWeekMarker = false;

  const getWeek = (wk) => {
    let week = weekMap.get(wk);
    if (!week) {
      week = { key: wk, label: wk, sub: null, days: [] };
      weekMap.set(wk, week);
      weeks.push(week);
    }
    return week;
  };

  wb.SheetNames.forEach((sheetName) => {
    const sheet = wb.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: false, blankrows: true });
    const firstRow = XLSX.utils.decode_range(sheet['!ref'] || 'A1').s.r;

    let colIdx = null;
    let dayMarkerCol = 0;
    let currentWeek = null;
    let currentDay = null;

    rows.forEach((row, i) => {
      if (!row.some((c) => norm(c) !== '')) return;

      const header = findHeaderMap(row);
      if (header.esercizio != null && header.serie != null && header.reps != null) {
        colIdx = header;
        const weekCellIdx = row.findIndex((c) => /settimana/i.test(norm(c)));
        const giornoCellIdx = row.findIndex((c) => normLower(c) === 'giorno');
        dayMarkerCol = weekCellIdx >= 0 ? weekCellIdx : giornoCellIdx >= 0 ? giornoCellIdx : 0;
        const weekNo = weekCellIdx >= 0 ? firstNumber(row[weekCellIdx]) : null;
        if (weekNo != null) sawWeekMarker = true;
        currentWeek = getWeek(weekNo != null ? 'W' + weekNo : 'W' + Math.max(1, weeks.length));
        currentDay = null;
        return;
      }

      if (!colIdx) return;

      const name = norm(row[colIdx.esercizio]);
      const setsCount = firstNumber(row[colIdx.serie]);
      if (!name || setsCount == null) return;

      const marker = norm(row[dayMarkerCol]);
      const dayMatch = marker.match(/giorno\s*(\d+)/i);
      if (dayMatch || !currentDay) {
        const dayNo = dayMatch ? dayMatch[1] : String(currentWeek.days.length + 1);
        const key = 'D' + dayNo;
        currentDay = currentWeek.days.find((d) => d.key === key);
        if (!currentDay) {
          currentDay = { key, label: dayMatch ? marker : 'Giorno ' + dayNo, exercises: [] };
          currentWeek.days.push(currentDay);
        }
      }

      const repsTxt = norm(row[colIdx.reps]);
      const rirTxt = colIdx.rir != null ? norm(row[colIdx.rir]) : '';
      const reps = Math.round(firstNumber(repsTxt) ?? 0);
      const load = colIdx.carico != null ? firstNumber(row[colIdx.carico]) : null;
      const rir = firstNumber(rirTxt) ?? 0;
      const restTxt = colIdx.recupero != null ? norm(row[colIdx.recupero]) : '';
      const rest = restTxt ? (parseRest(restTxt) ?? DEFAULT_REST) : DEFAULT_REST;

      // Leading minus signs count as negative even where the parsing above drops them (e.g. "-3'").
      const check = (limit, value, text) => {
        const negative = /^-\s*\d/.test(norm(text));
        if (value == null && !negative) return;
        if (!negative && value >= limit.min && value <= limit.max) return;
        throw new Error(`Valore non valido nel foglio "${sheetName}", riga ${firstRow + i + 1} (${name}): ${limit.label} deve essere tra ${limit.min} e ${limit.max}, trovato "${norm(text)}".`);
      };
      check(LIMITS.serie, setsCount, row[colIdx.serie]);
      check(LIMITS.reps, reps, repsTxt);
      check(LIMITS.carico, load, colIdx.carico != null ? row[colIdx.carico] : '');
      check(LIMITS.rir, rir, rirTxt);
      check(LIMITS.recupero, rest, restTxt);

      const isRange = (t) => /\d\s*[-–]\s*\d/.test(t);
      const tags = [];
      if (isRange(repsTxt) || /amrap/i.test(repsTxt)) tags.push('Rip. ' + repsTxt);
      if (isRange(rirTxt)) tags.push('RIR ' + rirTxt);
      const superset = colIdx.superset != null ? norm(row[colIdx.superset]) : '';
      if (superset) tags.push('Superset ' + superset);
      const note = [tags.join(' · '), colIdx.note != null ? norm(row[colIdx.note]) : ''].filter(Boolean).join(' — ');

      currentDay.exercises.push({
        name,
        note,
        rest,
        sets: Array.from({ length: Math.max(1, Math.round(setsCount)) }, () => ({ reps, load, rir })),
      });
      sawAnyExercise = true;
    });
  });

  if (!sawAnyExercise) {
    throw new Error('Nessun esercizio riconosciuto: verifica che il foglio abbia una riga di intestazione con le colonne "Esercizio", "Serie" e "Reps" (e "Giorno N" nella prima colonna o nella colonna "Giorno").');
  }

  // No "Settimana N" anywhere: the sheet is a one-week template the app repeats indefinitely.
  return withoutEmptyWeeks(sawWeekMarker ? { weeks } : { weeks, repeat: true });
}

/**
 * Drops days without exercises and weeks without days — e.g. a "Settimana 4" header whose rows the PT
 * hasn't filled in yet. The app needs every week to have a day and every day an exercise: an empty one
 * can't be selected or shown. Keys are kept, so logs stay attached to their days. Null if nothing is left.
 */
export function withoutEmptyWeeks(program) {
  const weeks = (program?.weeks || [])
    .map((w) => ({ ...w, days: (w.days || []).filter((d) => d.exercises?.length > 0) }))
    .filter((w) => w.days.length > 0);
  return weeks.length ? { ...program, weeks } : null;
}

// Excel date serial (e.g. 46316) or "dd/mm/yyyy" text → "yyyy-mm-dd"; anything else → null.
export function cellDate(v) {
  if (typeof v === 'number' && v > 0) {
    return new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000).toISOString().slice(0, 10);
  }
  const m = norm(v).match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  return m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : null;
}

/**
 * Reads the sets already recorded in the sheet's "Log" sheet (header row with "Data", "Giorno",
 * "Esercizio", "Serie n°", "Carico…", "Reps", "RIR"), grouped into sessions by Data + Giorno:
 * `[{ date: 'yyyy-mm-dd', day: 'Giorno 1', sets: [{ exercise, setNo, load, reps, rir }] }]`, oldest first.
 * Rows without a date, exercise or numeric reps (unfilled template rows, skipped exercises) and
 * warm-up sets (Serie n° "A1", "A2"…, not working volume) are skipped. No Log → [].
 */
export async function parseSheetHistory(arrayBuffer) {
  if (tooBig(arrayBuffer)) return [];
  const XLSX = await import('xlsx');
  const wb = XLSX.read(arrayBuffer, { type: 'array', cellFormula: false });
  const name = wb.SheetNames.find((n) => normLower(n) === 'log');
  if (!name) return [];
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: '', raw: true });
  const headerIdx = rows.findIndex((r) => r.some((c) => normLower(c) === 'data') && r.some((c) => normLower(c).startsWith('esercizio')));
  if (headerIdx < 0) return [];

  const keys = rows[headerIdx].map(normLower);
  const col = (n) => {
    const exact = keys.indexOf(n);
    return exact >= 0 ? exact : keys.findIndex((k) => k.startsWith(n));
  };
  const c = { date: col('data'), day: col('giorno'), exercise: col('esercizio'), setNo: col('serie'), load: col('carico'), reps: col('reps'), rir: col('rir') };
  const at = (row, k) => (c[k] >= 0 ? row[c[k]] : '');

  const sessions = new Map();
  rows.slice(headerIdx + 1).forEach((row) => {
    const date = cellDate(at(row, 'date'));
    const exercise = norm(at(row, 'exercise'));
    const reps = firstNumber(at(row, 'reps'));
    if (!date || !exercise || reps == null || /^a\d/i.test(norm(at(row, 'setNo')))) return;
    const day = norm(at(row, 'day'));
    const key = date + '|' + day;
    if (!sessions.has(key)) sessions.set(key, { date, day, sets: [] });
    sessions.get(key).sets.push({
      exercise,
      setNo: firstNumber(at(row, 'setNo')),
      load: firstNumber(at(row, 'load')),
      reps,
      rir: firstNumber(at(row, 'rir')),
    });
  });
  return [...sessions.values()].sort((a, b) => a.date.localeCompare(b.date));
}
