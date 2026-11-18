import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as XLSX from 'xlsx';
import { MAX_XLSX_BYTES, parseProgramXlsx, parseSheetHistory, withoutEmptyWeeks } from '../src/importProgram.js';
import { buildUpdatedWorkbook } from '../src/exportProgram.js';

const toBuffer = (rowsBySheet) => {
  const wb = XLSX.utils.book_new();
  Object.entries(rowsBySheet).forEach(([name, rows]) => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), name));
  return XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
};

const HEADER = ['Giorno', 'Esercizio', 'Serie', 'Reps', 'Carico di lavoro (kg)', 'Rir', 'Recupero', 'Superset', 'Note'];
const SHEET = [
  HEADER,
  ['Giorno 1', 'Squat', 3, '6-8', 100, '1-2', "3'", '', 'Cintura'],
  ['', 'Curl', 2, 'AMRAP', '', 1, '90"', 'SS1', ''],
  ['Giorno 2', 'Panca', 2, 5, 80, 2, "2'30\"", '', ''],
  ['Nota a piè di pagina'],
];
const LOG = ['Data', 'Giorno', 'Esercizio', 'Serie n°', 'Carico', 'Reps', 'Rir', 'Note'];

test('a sheet without weeks is a repeating one-week template', async () => {
  const program = await parseProgramXlsx(toBuffer({ Scheda: SHEET }));
  assert.equal(program.repeat, true);
  assert.deepEqual(program.weeks.map((w) => w.key), ['W1']);
  assert.deepEqual(program.weeks[0].days.map((d) => d.label), ['Giorno 1', 'Giorno 2']);
});

test('sets take the lower bound of ranges and keep the original text in the note', async () => {
  const [day1, day2] = (await parseProgramXlsx(toBuffer({ Scheda: SHEET }))).weeks[0].days;
  const [squat, curl] = day1.exercises;
  assert.equal(squat.sets.length, 3);
  assert.deepEqual(squat.sets[0], { reps: 6, load: 100, rir: 1 });
  assert.equal(squat.rest, 180);
  assert.match(squat.note, /6-8/);
  assert.match(squat.note, /Cintura/);
  assert.equal(curl.sets[0].reps, 0, 'AMRAP counts from 0');
  assert.equal(curl.sets[0].load, null, 'blank load is bodyweight');
  assert.equal(curl.rest, 90);
  assert.match(curl.note, /SS1/);
  assert.equal(day2.exercises[0].rest, 150);
});

test('a file without a valid sheet is refused', async () => {
  await assert.rejects(parseProgramXlsx(toBuffer({ Volume: [['a', 'b'], [1, 2]] })));
});

test('export writes done days to the Log, and import reads them back', async () => {
  const source = toBuffer({ Scheda: SHEET, Log: [LOG] });
  const program = await parseProgramXlsx(source);
  const date = '2026-10-05';
  const logs = {
    'W1|D1': {
      0: { 1: { reps: 6, load: 100, rir: 1, date }, 2: { reps: 6, load: 102.5, rir: 1, date }, 3: { reps: 5, load: 102.5, rir: 0, date } },
      1: { 1: { reps: 12, load: null, rir: 1, date }, 2: { reps: 10, load: null, rir: 0, date } },
    },
    'W1|D2': { 0: { 1: { reps: 5, load: 80, rir: 2, date: '2026-10-06' } } }, // Partial: not exported.
  };
  const notes = { 'W1|D1': { 0: { 3: 'Ultima lenta' } } };
  const warmups = { 'W1|D1': { 0: [{ load: 60, reps: 8, date }] } };
  const { bytes, rows } = await buildUpdatedWorkbook(new Uint8Array(source), program, logs, {}, { exSkips: {}, notes, warmups });
  assert.equal(rows, 6, 'five sets and one warm-up of the done day');

  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const sessions = await parseSheetHistory(buffer);
  assert.equal(sessions.length, 1);
  assert.equal(sessions[0].date, date);
  assert.equal(sessions[0].sets.length, 5, 'warm-ups are ignored when reading back');
  assert.deepEqual(sessions[0].sets.map((s) => s.load).slice(0, 3), [100, 102.5, 102.5]);

  const reimported = await parseProgramXlsx(buffer);
  assert.deepEqual(reimported.weeks, program.weeks, 'exporting leaves the program as it was');
});

test('weeks and days without exercises are dropped, keeping the keys of the others', async () => {
  const header = (week) => [week, 'Esercizio', 'Serie', 'Reps', 'Carico'];
  const program = await parseProgramXlsx(toBuffer({
    Scheda: [header('Settimana 1'), ['Giorno 1', 'Squat', 3, 5, 100], header('Settimana 2'), header('Settimana 3'), ['Giorno 1', 'Panca', 3, 5, 80]],
  }));
  assert.deepEqual(program.weeks.map((w) => w.key), ['W1', 'W3']);
  assert.ok(program.weeks.every((w) => w.days.length > 0 && w.days.every((d) => d.exercises.length > 0)));
});

test('a stored program with an empty week is repaired, one with nothing left is discarded', () => {
  const day = (key, exercises) => ({ key, label: key, exercises });
  const squat = { name: 'Squat', note: '', rest: 90, sets: [{ reps: 5, load: 100, rir: 1 }] };
  const stored = { repeat: true, weeks: [{ key: 'W1', days: [day('D1', [squat]), day('D2', [])] }, { key: 'W2', days: [] }] };
  const repaired = withoutEmptyWeeks(stored);
  assert.equal(repaired.repeat, true);
  assert.deepEqual(repaired.weeks.map((w) => [w.key, w.days.map((d) => d.key)]), [['W1', ['D1']]]);
  assert.equal(withoutEmptyWeeks({ weeks: [{ key: 'W1', days: [] }] }), null);
  assert.equal(withoutEmptyWeeks(null), null);
});

test('exporting an exported file adds only the sets not already in the Log', async () => {
  const source = toBuffer({ Scheda: SHEET, Log: [LOG] });
  const program = await parseProgramXlsx(source);
  const date = '2026-10-05';
  const day1 = { 0: { 1: { reps: 6, load: 100, rir: 1, date }, 2: { reps: 6, load: 100, rir: 1, date }, 3: { reps: 6, load: 100, rir: 1, date } }, 1: { 1: { reps: 10, rir: 1, date }, 2: { reps: 10, rir: 1, date } } };
  const toArrayBuffer = (u8) => u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
  const setsInLog = async (bytes) => (await parseSheetHistory(toArrayBuffer(bytes))).reduce((n, s) => n + s.sets.length, 0);

  const first = await buildUpdatedWorkbook(new Uint8Array(source), program, { 'W1|D1': day1 }, {}, {});
  assert.equal(first.rows, 5);

  const again = await buildUpdatedWorkbook(first.bytes, program, { 'W1|D1': day1 }, {}, {});
  assert.deepEqual([again.rows, again.alreadyLogged], [0, 5]);
  assert.equal(await setsInLog(again.bytes), 5, 'no duplicates');

  const day2 = { 0: { 1: { reps: 5, load: 80, rir: 2, date: '2026-10-07' }, 2: { reps: 5, load: 80, rir: 2, date: '2026-10-07' } } };
  const more = await buildUpdatedWorkbook(again.bytes, program, { 'W1|D1': day1, 'W1|D2': day2 }, {}, {});
  assert.deepEqual([more.rows, more.alreadyLogged], [2, 5]);
  assert.equal(await setsInLog(more.bytes), 7);
});

test('values out of range are refused with the sheet, row and column', async () => {
  const header = ['Giorno', 'Esercizio', 'Serie', 'Reps', 'Carico', 'Rir', 'Recupero'];
  const parse = (row) => parseProgramXlsx(toBuffer({ Scheda: [header, ['Giorno 1', 'Panca', 3, 5, 80, 1, "2'"], row] }));
  await assert.rejects(parse(['Giorno 1', 'Squat', 10000000, 5, 100, 1, "3'"]), /foglio "Scheda", riga 3 \(Squat\): Serie deve essere tra 0 e 20/);
  await assert.rejects(parse(['Giorno 1', 'Squat', 3, -5, 100, 1, "3'"]), /Reps/);
  await assert.rejects(parse(['Giorno 1', 'Squat', 3, 5, -100, 1, "3'"]), /Carico/);
  await assert.rejects(parse(['Giorno 1', 'Squat', 3, 5, 100, 12, "3'"]), /RIR/);
  await assert.rejects(parse(['Giorno 1', 'Squat', 3, 5, 100, 1, "-3'"]), /Recupero/);
  await assert.rejects(parse(['Giorno 1', 'Squat', 3, 5, 100, 1, "90'"]), /Recupero/);
});

test('values at the limits, ranges, AMRAP and blanks are still accepted', async () => {
  const header = ['Giorno', 'Esercizio', 'Serie', 'Reps', 'Carico', 'Rir', 'Recupero'];
  const program = await parseProgramXlsx(toBuffer({ Scheda: [header,
    ['Giorno 1', 'Squat', 20, '6-8', 1000, '1-2', "60'"],
    ['Giorno 1', 'Trazioni', 3, 'AMRAP', '', '-', ''],
  ] }));
  const [squat, pullUp] = program.weeks[0].days[0].exercises;
  assert.equal(squat.sets.length, 20);
  assert.deepEqual(squat.sets[0], { reps: 6, load: 1000, rir: 1 });
  assert.equal(squat.rest, 3600);
  assert.deepEqual(pullUp.sets[0], { reps: 0, load: null, rir: 0 });
});

test('a file over the size limit is refused before parsing', async () => {
  await assert.rejects(parseProgramXlsx(new ArrayBuffer(MAX_XLSX_BYTES + 1)), /troppo grande/);
  assert.deepEqual(await parseSheetHistory(new ArrayBuffer(MAX_XLSX_BYTES + 1)), []);
});
