export const EXERCISES = [
  {
    name: 'BACK SQUAT',
    note: 'Belt on. Brace hard before the unrack.',
    rest: 180,
    sets: [
      { reps: 5, load: 105, rir: 1 },
      { reps: 5, load: 97.5, rir: 2 },
      { reps: 5, load: 97.5, rir: 2 },
      { reps: 5, load: 97.5, rir: 2 },
    ],
  },
  {
    name: 'ROMANIAN DEADLIFT',
    note: 'Hinge from the hips. Bar tight to the thighs.',
    rest: 120,
    sets: [
      { reps: 8, load: 80, rir: 2 },
      { reps: 8, load: 80, rir: 2 },
      { reps: 8, load: 80, rir: 2 },
    ],
  },
  {
    name: 'LEG PRESS',
    note: 'Feet mid-platform. Stop short of lockout.',
    rest: 120,
    sets: [
      { reps: 8, load: 200, rir: 1 },
      { reps: 12, load: 160, rir: 2 },
      { reps: 12, load: 160, rir: 2 },
    ],
  },
  {
    name: 'BULGARIAN SPLIT SQUAT',
    note: 'Torso at 90°. Front knee tracks over the toe.',
    rest: 90,
    sets: [
      { reps: 10, load: 22.5, rir: 2 },
      { reps: 10, load: 22.5, rir: 2 },
      { reps: 10, load: 22.5, rir: 2 },
    ],
  },
  {
    name: 'SEATED LEG CURL',
    note: 'One-second pause at full contraction.',
    rest: 60,
    sets: [
      { reps: 12, load: 45, rir: 1 },
      { reps: 12, load: 45, rir: 1 },
      { reps: 12, load: 45, rir: 1 },
    ],
  },
  {
    name: 'STANDING CALF RAISE',
    note: 'Full stretch at the bottom, no bounce.',
    rest: 60,
    sets: [
      { reps: 15, load: 60, rir: 0 },
      { reps: 15, load: 60, rir: 0 },
      { reps: 15, load: 60, rir: 0 },
      { reps: 15, load: 60, rir: 0 },
    ],
  },
  {
    name: 'HANGING LEG RAISE',
    note: 'No swing. Lower slowly.',
    rest: 60,
    sets: [
      { reps: 12, load: null, rir: 2 },
      { reps: 12, load: null, rir: 2 },
      { reps: 12, load: null, rir: 2 },
    ],
  },
];

export const INITIAL_LOGS = {
  0: { 1: { reps: 5 }, 2: { reps: 5 }, 3: { reps: 5 }, 4: { reps: 4, rir: 0 } },
  1: { 1: { reps: 8 }, 2: { reps: 8 }, 3: { reps: 7 } },
  2: { 1: { reps: 8 }, 2: { reps: 11 } },
};

export const DEFAULT_PROGRAM = {
  weeks: [
    {
      key: 'W1',
      label: 'W1',
      sub: null,
      days: [{ key: 'D1', label: 'LOWER · SQUAT FOCUS', exercises: EXERCISES }],
    },
  ],
};

export const DEFAULT_LOGS = {
  'W1|D1': INITIAL_LOGS,
};

export function loadTxt(l) {
  return l == null ? 'BW' : String(l) + ' kg';
}

export function mmss(s) {
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

export function range(a) {
  const lo = Math.min(...a);
  const hi = Math.max(...a);
  return lo === hi ? String(lo) : lo + '–' + hi;
}

// `skippedEx` maps exercise index → skip date: a skipped exercise counts as resolved. A day where
// every exercise was skipped without logging a single set is itself 'skipped'.
export function dayStatus(day, dayLogs, isSkipped, skippedEx = {}) {
  if (isSkipped) return 'skipped';
  const anyLogged = day.exercises.some((e, i) => Object.keys(dayLogs[i] || {}).length > 0);
  const done = day.exercises.every((e, i) => skippedEx[i] || Object.keys(dayLogs[i] || {}).length >= e.sets.length);
  if (done) return anyLogged || !day.exercises.length ? 'done' : 'skipped';
  return anyLogged || day.exercises.some((e, i) => skippedEx[i]) ? 'partial' : 'pending';
}

export function targetSummary(ex) {
  const reps = [...new Set(ex.sets.map((s) => s.reps))];
  const loads = [...new Set(ex.sets.map((s) => s.load))];
  const rirs = [...new Set(ex.sets.map((s) => s.rir))].sort();
  const loadStr = loads[0] == null ? 'BW' : range(loads) + ' kg';
  return ex.sets.length + ' × ' + range(reps) + ' @ ' + loadStr + ' · RIR ' + range(rirs);
}
