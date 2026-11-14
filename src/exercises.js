export const EXERCISES = [
  {
    name: 'BACK SQUAT',
    note: 'Con la cintura. Addome contratto prima di staccare il bilanciere.',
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
    note: 'Spingi indietro le anche. Bilanciere attaccato alle cosce.',
    rest: 120,
    sets: [
      { reps: 8, load: 80, rir: 2 },
      { reps: 8, load: 80, rir: 2 },
      { reps: 8, load: 80, rir: 2 },
    ],
  },
  {
    name: 'LEG PRESS',
    note: 'Piedi a metà pedana. Non bloccare le ginocchia.',
    rest: 120,
    sets: [
      { reps: 8, load: 200, rir: 1 },
      { reps: 12, load: 160, rir: 2 },
      { reps: 12, load: 160, rir: 2 },
    ],
  },
  {
    name: 'BULGARIAN SPLIT SQUAT',
    note: 'Busto a 90°. Ginocchio avanti in linea con la punta.',
    rest: 90,
    sets: [
      { reps: 10, load: 22.5, rir: 2 },
      { reps: 10, load: 22.5, rir: 2 },
      { reps: 10, load: 22.5, rir: 2 },
    ],
  },
  {
    name: 'SEATED LEG CURL',
    note: 'Un secondo di pausa in massima contrazione.',
    rest: 60,
    sets: [
      { reps: 12, load: 45, rir: 1 },
      { reps: 12, load: 45, rir: 1 },
      { reps: 12, load: 45, rir: 1 },
    ],
  },
  {
    name: 'STANDING CALF RAISE',
    note: 'Allungamento completo in basso, senza rimbalzo.',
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
    note: 'Senza slancio. Scendi lentamente.',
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
      days: [{ key: 'D1', label: 'GAMBE · FOCUS SQUAT', exercises: EXERCISES }],
    },
  ],
};

export const DEFAULT_LOGS = {
  'W1|D1': INITIAL_LOGS,
};

// Weight and reps as shown everywhere: Italian decimal comma, bodyweight spelled out.
export function num(v) {
  return String(Math.round(v * 100) / 100).replace('.', ',');
}

export function loadTxt(l) {
  return l == null ? 'corpo libero' : num(l) + ' kg';
}

// Week and day keys ('W3', 'D2') stay as stored; these are their names on screen.
export const weekName = (week) => 'Settimana ' + week.key.replace(/^W/, '');
export const weekShort = (week) => 'Sett. ' + week.key.replace(/^W/, '');
export const dayName = (day) => 'Giorno ' + day.key.replace(/^D/, '');

export function mmss(s) {
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

export function range(a) {
  const lo = Math.min(...a);
  const hi = Math.max(...a);
  return lo === hi ? num(lo) : num(lo) + '–' + num(hi);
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

// Sets as 'serie × rip. @ kg · RIR', with ranges where they differ: '3 × 6–8 @ 50 kg · RIR 1–2'. Works for
// targets and for sets as done (a done set may have no RIR: then it's left out).
export function setsSummary(sets) {
  const reps = [...new Set(sets.map((s) => s.reps))];
  const loads = [...new Set(sets.map((s) => s.load))];
  const rirs = [...new Set(sets.map((s) => s.rir).filter((r) => r != null))];
  const loadStr = loads[0] == null ? 'corpo libero' : range(loads) + ' kg';
  return sets.length + ' × ' + range(reps) + ' @ ' + loadStr + (rirs.length ? ' · RIR ' + range(rirs) : '');
}

export function targetSummary(ex) {
  return setsSummary(ex.sets);
}

// Whether a done set reached its target: as many reps, as much load.
export const metTarget = (set, target) => !!target && set.reps >= target.reps && (set.load || 0) >= (target.load || 0);
