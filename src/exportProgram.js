import { unzipSync, zipSync, strFromU8, strToU8 } from 'fflate';
import { dayStatus } from './exercises.js';
import { cellDate } from './importProgram.js';

/**
 * Writes the sets of every completed day into the "Log" sheet of the originally imported xlsx and
 * returns the updated file. The sheet XML is edited in place (cell values only, each cell keeps its
 * style; formula cells like Volume are left alone and recalculated on open), so formatting, data
 * validation and the other sheets survive untouched — SheetJS would drop styles on write.
 * Rows are appended after the last row already filled in the Log, one row per set, plus one per
 * warm-up set (Serie n° "A1", "A2"…) and one marking each skipped exercise. A row already in the Log
 * (same date, day, exercise and set number) is not written again, so exporting a file that was itself
 * exported and re-imported adds only what is new.
 */

const LOG_COLUMNS = {
  date: 'data',
  day: 'giorno',
  exercise: 'esercizio',
  setNo: 'serie',
  load: 'carico',
  reps: 'reps',
  rir: 'rir',
  note: 'note',
};

const norm = (v) => String(v ?? '').trim().toLowerCase();

// Same rule as the importer: exact header match wins, else the first header starting with the name.
function findCol(header, name) {
  const exact = header.findIndex((h) => norm(h) === name);
  return exact >= 0 ? exact : header.findIndex((h) => norm(h).startsWith(name));
}

export function isoToday() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

function excelSerial(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return (Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000;
}

// One entry per logged set of every 'done' day, in week/day order. Load is the one logged with the
// set, else (sets logged before loads were editable) the planned one; no load stays blank. Sets logged before dates were recorded fall
// back to the latest date seen in the same day, else today. `extras` holds the per-day maps
// exSkips (exercise → date), notes (exercise → set → text) and warmups (exercise → [{ load, reps, date }]).
export function buildLogEntries(program, logs, skips, { exSkips = {}, notes = {}, warmups = {} } = {}) {
  const out = [];
  program.weeks.forEach((week) => {
    week.days.forEach((day) => {
      const dayKey = week.key + '|' + day.key;
      const dayLogs = logs[dayKey] || {};
      const daySkips = exSkips[dayKey] || {};
      if (dayStatus(day, dayLogs, !!skips[dayKey], daySkips) !== 'done') return;
      const dates = Object.values(dayLogs).flatMap((ex) => Object.values(ex).map((e) => e.date)).filter(Boolean).sort();
      const fallbackDate = dates[dates.length - 1] || isoToday();
      day.exercises.forEach((ex, exIdx) => {
        const exLogs = dayLogs[exIdx] || {};
        const exNotes = (notes[dayKey] || {})[exIdx] || {};
        ((warmups[dayKey] || {})[exIdx] || []).forEach((w, k) => {
          out.push({ date: w.date || fallbackDate, day: day.label, exercise: ex.name, setNo: 'A' + (k + 1), load: w.load ?? '', reps: w.reps, rir: '', note: '' });
        });
        ex.sets.forEach((target, s) => {
          const entry = exLogs[s + 1];
          if (!entry) return;
          out.push({
            date: entry.date || fallbackDate,
            day: day.label,
            exercise: ex.name,
            setNo: s + 1,
            load: (entry.load !== undefined ? entry.load : target.load) ?? '',
            reps: entry.reps,
            rir: entry.rir ?? '-',
            note: exNotes[s + 1] || '',
          });
        });
        if (daySkips[exIdx]) {
          // Notes of sets never logged have no row of their own: they go on the skip row.
          const orphanNotes = ex.sets.map((_, s) => (exLogs[s + 1] ? '' : exNotes[s + 1])).filter(Boolean);
          out.push({
            date: typeof daySkips[exIdx] === 'string' ? daySkips[exIdx] : fallbackDate,
            day: day.label,
            exercise: ex.name,
            setNo: '',
            load: '',
            reps: '',
            rir: '',
            note: ['Esercizio saltato', ...orphanNotes].join(' — '),
          });
        }
      });
    });
  });
  return out;
}

const escXml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function colLetter(c) {
  let s = '';
  for (c += 1; c > 0; c = Math.floor((c - 1) / 26)) s = String.fromCharCode(65 + ((c - 1) % 26)) + s;
  return s;
}

function colIndex(ref) {
  const letters = ref.match(/^[A-Z]+/)[0];
  return [...letters].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
}

function cellXml(ref, style, value) {
  const s = style ? ` s="${style}"` : '';
  if (value === '' || value == null) return `<c r="${ref}"${s}/>`;
  if (typeof value === 'number') return `<c r="${ref}"${s}><v>${value}</v></c>`;
  return `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${escXml(value)}</t></is></c>`;
}

const CELL_RE = /<c r="([A-Z]+)\d+"[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g;

// Rewrites one row of sheet XML: `values` maps column index → value. Every other non-formula cell
// of the row is cleared; formula cells keep their formula but lose the stale cached value.
function writeRow(rowXml, rowNo, values) {
  const cells = new Map();
  for (const m of rowXml.matchAll(CELL_RE)) cells.set(colIndex(m[1]), m[0]);
  for (const c of Object.keys(values).map(Number)) if (!cells.has(c)) cells.set(c, `<c r="${colLetter(c)}${rowNo}"/>`);

  const body = [...cells.keys()].sort((a, b) => a - b).map((c) => {
    const xml = cells.get(c);
    const style = (xml.match(/^<c [^>]*?\bs="(\d+)"/) || [])[1];
    if (xml.includes('<f')) {
      return xml.replace(/^(<c [^>]*?) t="[^"]*"/, '$1').replace(/<v>[^<]*<\/v>|<v\/>/, '');
    }
    return cellXml(colLetter(c) + rowNo, style, values[c]);
  }).join('');

  const open = (rowXml.match(/^<row [^>]*?(?=\/?>)/) || [`<row r="${rowNo}"`])[0];
  return `${open}>${body}</row>`;
}

function setRows(sheetXml, rowsByNo) {
  const ROW_RE = /<row r="(\d+)"[^>]*?(?:\/>|>[\s\S]*?<\/row>)/g;
  const existing = new Map();
  for (const m of sheetXml.matchAll(ROW_RE)) existing.set(Number(m[1]), m[0]);
  for (const [no, values] of rowsByNo) existing.set(no, writeRow(existing.get(no) || '', no, values));
  const rows = [...existing.keys()].sort((a, b) => a - b).map((no) => existing.get(no)).join('');
  return sheetXml.replace(/<sheetData\s*\/>|<sheetData>[\s\S]*<\/sheetData>/, `<sheetData>${rows}</sheetData>`);
}

// Resolves a sheet name to its part path inside the zip (e.g. "xl/worksheets/sheet3.xml").
function sheetPath(files, sheetName) {
  const wb = strFromU8(files['xl/workbook.xml']);
  const rels = strFromU8(files['xl/_rels/workbook.xml.rels']);
  for (const m of wb.matchAll(/<sheet\b[^>]*>/g)) {
    const name = (m[0].match(/\bname="([^"]*)"/) || [])[1];
    const rid = (m[0].match(/\br:id="([^"]*)"/) || [])[1];
    if (norm(name) !== norm(sheetName)) continue;
    const rel = rels.match(new RegExp(`<Relationship\\b[^>]*\\bId="${rid}"[^>]*>`));
    const target = rel && (rel[0].match(/\bTarget="([^"]*)"/) || [])[1];
    if (!target) return null;
    return target.startsWith('/') ? target.slice(1) : 'xl/' + target.replace(/^\.\//, '');
  }
  return null;
}

export async function buildUpdatedWorkbook(sourceBytes, program, logs, skips, extras) {
  const XLSX = await import('xlsx');
  const entries = buildLogEntries(program, logs, skips, extras);
  const wb = XLSX.read(sourceBytes, { type: 'array' });
  const logName = wb.SheetNames.find((n) => norm(n) === 'log');
  if (!logName) throw new Error('Il file importato non ha un foglio "Log".');

  const ws = wb.Sheets[logName];
  const origin = XLSX.utils.decode_range(ws['!ref'] || 'A1').s;
  const grid = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', blankrows: true });
  const headerIdx = grid.findIndex((r) => r.some((c) => norm(c) === 'data') && r.some((c) => norm(c).startsWith('esercizio')));
  if (headerIdx < 0) throw new Error('Nel foglio "Log" manca la riga di intestazione (Data, Giorno, Esercizio, …).');

  const header = grid[headerIdx];
  const cols = {};
  for (const [field, name] of Object.entries(LOG_COLUMNS)) {
    const c = findCol(header, name);
    if (c >= 0) cols[field] = origin.c + c;
  }

  // A row counts as filled once it has a date, set number, load or reps — rows with only the
  // template's pre-filled Giorno/Esercizio are free.
  const filledCols = ['date', 'setNo', 'load', 'reps'].filter((f) => cols[f] != null).map((f) => cols[f] - origin.c);
  let lastFilled = headerIdx;
  grid.forEach((r, i) => { if (i > headerIdx && filledCols.some((c) => r[c] !== '' && r[c] != null)) lastFilled = i; });

  // Rows already in the Log, so a re-export doesn't write them twice.
  const rowKey = (date, day, exercise, setNo) => [date, norm(day), norm(exercise), norm(setNo)].join('|');
  const at = (r, f) => (cols[f] != null ? r[cols[f] - origin.c] : '');
  const logged = new Set(grid.slice(headerIdx + 1)
    .map((r) => rowKey(cellDate(at(r, 'date')), at(r, 'day'), at(r, 'exercise'), at(r, 'setNo'))));
  const fresh = entries.filter((e) => !logged.has(rowKey(e.date, e.day, e.exercise, e.setNo)));

  const rowsByNo = new Map();
  fresh.forEach((e, i) => {
    const values = {};
    for (const [field, c] of Object.entries(cols)) values[c] = field === 'date' ? excelSerial(e.date) : e[field];
    rowsByNo.set(origin.r + lastFilled + 2 + i, values);
  });

  const files = unzipSync(sourceBytes);
  const path = sheetPath(files, logName);
  if (!path || !files[path]) throw new Error('Impossibile trovare il foglio "Log" nel file.');
  let sheetXml = setRows(strFromU8(files[path]), rowsByNo);
  const lastRow = Math.max(origin.r + grid.length, ...rowsByNo.keys());
  sheetXml = sheetXml.replace(/(<dimension ref="[A-Z]+\d+:[A-Z]+)\d+"/, `$1${lastRow}"`);
  files[path] = strToU8(sheetXml);

  // Ask Excel/Numbers to recompute formulas (Volume) on open, since the cached values were dropped.
  const wbXml = strFromU8(files['xl/workbook.xml']);
  files['xl/workbook.xml'] = strToU8(
    /<calcPr\b/.test(wbXml)
      ? wbXml.replace(/<calcPr\b(?![^>]*fullCalcOnLoad)/, '<calcPr fullCalcOnLoad="1"')
      : wbXml.replace('</workbook>', '<calcPr fullCalcOnLoad="1"/></workbook>'),
  );

  return { bytes: zipSync(files), rows: fresh.length, alreadyLogged: entries.length - fresh.length };
}
