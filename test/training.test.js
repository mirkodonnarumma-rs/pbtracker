import assert from 'node:assert/strict';
import { test } from 'node:test';
import buildHistoryGroups from '../src/history.js';
import lastPerformance from '../src/lastPerformance.js';
import nextWeek from '../src/nextWeek.js';
import progression, { progressGroups } from '../src/progression.js';
import { dayStatus } from '../src/exercises.js';

const set = (reps, load, rir = 1) => ({ reps, load, rir });
const squat = { name: 'Squat', rest: 120, sets: [set(5, 100), set(5, 100)] };
const curl = { name: 'Curl', rest: 60, sets: [set(10, null)] };
const week = (key, exercises = [squat, curl]) => ({ key, label: key, sub: null, days: [{ key: 'D1', label: 'Giorno 1', exercises }] });
const log = (reps, load, date, rir = 1) => ({ reps, load, date, rir });

test('nextWeek carries over the loads actually logged, and nothing else', () => {
  const program = { repeat: true, weeks: [week('W1')] };
  const added = nextWeek(program, { 'W1|D1': { 0: { 1: log(4, 102.5, '2026-10-01') }, 1: { 1: log(10, 12.5, '2026-10-01') } } });
  assert.equal(added.key, 'W2');
  assert.equal(added.label, 'W2');
  const [sq, cu] = added.days[0].exercises;
  assert.deepEqual(sq.sets[0], set(5, 102.5), 'raised load, target reps kept');
  assert.deepEqual(sq.sets[1], set(5, 100), 'set not logged keeps its target');
  assert.equal(cu.sets[0].load, 12.5, 'a blank load gets filled in');
  assert.equal(squat.sets[0].load, 100, 'the source week is not touched');
});

test('nextWeek builds on the last week, not the first', () => {
  const raised = { ...squat, sets: [set(5, 110), set(5, 110)] };
  const added = nextWeek({ weeks: [week('W1'), week('W2', [raised])] }, {});
  assert.equal(added.key, 'W3');
  assert.equal(added.days[0].exercises[0].sets[0].load, 110);
});

test('lastPerformance finds the latest other day, by name, ignoring the current day', () => {
  const program = { weeks: [week('W1'), week('W2'), week('W3')] };
  const logs = {
    'W1|D1': { 0: { 1: log(5, 90, '2026-10-01') } },
    'W2|D1': { 0: { 1: log(5, 95, '2026-10-08') } },
    'W3|D1': { 0: { 1: log(5, 99, '2026-10-15') } },
  };
  const last = lastPerformance(' squat ', 'W3|D1', program, logs, []);
  assert.equal(last.date, '2026-10-08');
  assert.equal(last.sets[1].load, 95);
  assert.equal(lastPerformance('Panca', 'W3|D1', program, logs, []), null);
});

test('lastPerformance also reads the Log sheet, and uses the target load when none was logged', () => {
  const program = { weeks: [week('W1'), week('W2')] };
  const sheet = [{ date: '2026-11-01', day: 'Giorno 1', sets: [{ exercise: 'Squat', setNo: 2, load: 120, reps: 3, rir: 0 }] }];
  assert.equal(lastPerformance('Squat', 'W2|D1', program, {}, sheet).sets[2].load, 120);
  const logs = { 'W1|D1': { 0: { 1: { reps: 5, date: '2026-10-01' } } } };
  assert.equal(lastPerformance('Squat', 'W2|D1', program, logs, []).sets[1].load, 100);
});

test('progression keeps the top set per date, oldest first', () => {
  const program = { weeks: [week('W1'), week('W2')] };
  const logs = {
    'W1|D1': { 0: { 1: log(5, 100, '2026-10-08'), 2: log(8, 90, '2026-10-08') } },
    'W2|D1': { 0: { 1: log(6, 100, '2026-10-01'), 2: log(5, 100, '2026-10-01') } },
  };
  const [ex] = progression(program, logs, []);
  assert.equal(ex.unit, 'kg');
  assert.deepEqual(ex.points.map((p) => [p.date, p.value, p.reps]), [['2026-10-01', 100, 6], ['2026-10-08', 100, 5]]);
  assert.deepEqual(ex.points.map((p) => [p.done.length, p.where]), [[2, 'Giorno 1 · Sett. 2'], [2, 'Giorno 1 · Sett. 1']]);
  assert.deepEqual(ex.points[0].done.map((d) => d.target), squat.sets);
  assert.equal(ex.points[0].plan, squat.sets);
});

test('progression charts reps without a load, skips undated sets, merges the Log sheet', () => {
  const program = { weeks: [week('W1')] };
  const logs = { 'W1|D1': { 1: { 1: log(10, null, '2026-10-01') }, 0: { 1: { reps: 5, load: 100 } } } };
  const sheet = [{ date: '2026-10-05', day: 'x', sets: [{ exercise: 'Curl', setNo: 1, load: null, reps: 12, rir: 1 }] }];
  const out = progression(program, logs, sheet);
  assert.equal(out.length, 1, 'only undated sets of Squat: no entry');
  assert.equal(out[0].unit, 'reps');
  assert.deepEqual(out[0].points.map((p) => p.value), [10, 12]);
});

test('dayStatus resolves skipped exercises and skipped days', () => {
  const day = week('W1').days[0];
  const full = { 0: { 1: log(5, 100, 'd'), 2: log(5, 100, 'd') }, 1: { 1: log(10, null, 'd') } };
  assert.equal(dayStatus(day, {}, false, {}), 'pending');
  assert.equal(dayStatus(day, { 0: full[0] }, false, {}), 'partial');
  assert.equal(dayStatus(day, full, false, {}), 'done');
  assert.equal(dayStatus(day, { 0: full[0] }, false, { 1: '2026-10-01' }), 'done');
  assert.equal(dayStatus(day, {}, true, {}), 'skipped');
});

test('buildHistoryGroups groups sessions by month, newest first, with status and volume', () => {
  const program = { weeks: [week('W1'), week('W2')] };
  const logs = {
    'W1|D1': { 0: { 1: log(5, 100, '2026-10-01'), 2: log(5, 100, '2026-10-01') }, 1: { 1: log(10, null, '2026-10-01') } },
    'W2|D1': { 0: { 1: log(5, 100, '2026-11-02') } },
  };
  const groups = buildHistoryGroups(program, logs, {}, {}, []);
  assert.deepEqual(groups.map((g) => g.label), ['NOVEMBRE 2026', 'OTTOBRE 2026']);
  assert.equal(groups[0].entries[0].status, 'PARZIALE');
  assert.equal(groups[0].entries[0].volumePct, 50);
  assert.equal(groups[1].entries[0].status, 'FATTO');
  assert.equal(groups[1].entries[0].date, '01/10/2026');
  const [sq, cu] = groups[0].entries[0].exercises;
  assert.equal(sq.target, '2 × 5 @ 100 kg · RIR 1');
  assert.deepEqual([sq.doneText, sq.tone], ['1 × 5 @ 100 kg · RIR 1', 'short'], 'set 2 not done');
  assert.deepEqual([cu.done, cu.total, cu.isDone, cu.doneText], [0, 1, false, null]);
  assert.equal(groups[1].entries[0].exercises[0].tone, 'ok');
});

test('buildHistoryGroups marks a set short of its target', () => {
  const program = { weeks: [week('W1')] };
  const logs = { 'W1|D1': { 0: { 1: log(4, 100, '2026-10-01'), 2: log(5, 97.5, '2026-10-01') } } };
  const [sq] = buildHistoryGroups(program, logs, {}, {}, [])[0].entries[0].exercises;
  assert.deepEqual([sq.doneText, sq.tone], ['2 × 4–5 @ 97,5–100 kg · RIR 1', 'short']);
});

test('buildHistoryGroups hides a Log sheet session the app also has, and files skipped days', () => {
  const program = { weeks: [week('W1'), week('W2')] };
  const logs = { 'W1|D1': { 0: { 1: log(5, 100, '2026-10-01') } } };
  const sheet = [
    { date: '2026-10-01', day: 'Giorno 1', sets: [{ exercise: 'Squat', setNo: 1, load: 100, reps: 5, rir: 1 }] },
    { date: '2026-09-20', day: 'Giorno 1', sets: [{ exercise: 'Squat', setNo: 1, load: 95, reps: 5, rir: 1 }] },
  ];
  const groups = buildHistoryGroups(program, logs, { 'W2|D1': '2026-10-03' }, {}, sheet);
  assert.deepEqual(groups.map((g) => g.label), ['OTTOBRE 2026', 'SETTEMBRE 2026']);
  assert.deepEqual(groups[0].entries.map((e) => e.status), ['SALTATO', 'PARZIALE']);
  assert.equal(groups[1].entries[0].sub, 'XLSX');
  const [sq, cu] = groups[1].entries[0].exercises;
  assert.deepEqual([sq.name, sq.isSkipped, sq.doneText], ['Squat', false, '1 × 5 @ 95 kg · RIR 1']);
  assert.deepEqual([cu.name, cu.isSkipped, cu.done], ['Curl', true, 0], 'in the program day, not in the Log');
});

test('progressGroups groups exercises with data by program day, the rest under Altri', () => {
  const press = { name: 'Press', rest: 90, sets: [set(8, 40)] };
  const program = { weeks: [{ key: 'W1', label: 'W1', sub: null, days: [
    { key: 'D1', label: 'Giorno 1', exercises: [squat, curl] },
    { key: 'D2', label: 'Giorno 2', exercises: [press, squat] },
  ] }] };
  const logs = { 'W1|D1': { 0: { 1: log(5, 100, '2026-10-01') } }, 'W1|D2': { 0: { 1: log(8, 40, '2026-10-02') } } };
  const sheet = [{ date: '2026-10-05', day: 'x', sets: [{ exercise: 'Row', setNo: 1, load: 50, reps: 10, rir: 1 }] }];
  const groups = progressGroups(program, progression(program, logs, sheet));
  assert.deepEqual(groups.map((g) => [g.label, g.names]), [['Giorno 1', ['Squat']], ['Giorno 2', ['Press', 'Squat']], ['Altri', ['Row']]]);
});
