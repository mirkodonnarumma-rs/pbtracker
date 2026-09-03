# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

GymBro (Powerbuilding Tracker) — React + Vite web app wrapped in Capacitor for Android (`android/` dir, appId `com.gymbro.powerbuilding`). No backend, no router, no state management library — a single `App.jsx` holds all state in `useState` and switches between four screens via a `screen` string.

## Commands

```bash
npm run dev       # start Vite dev server
npm run build     # production build to dist/
npm run preview   # preview production build
npm run lint      # oxlint (see .oxlintrc.json — react + oxc plugins)
```

No test suite configured. No TypeScript (JS + JSX only, despite `@types/react` devDeps present).

### Android

`dist/` is the Capacitor `webDir`. After a web build, sync into the native project with `npx cap sync android`, then build/run from `android/` via `./gradlew` or Android Studio.

## Architecture

- **`src/exercises.js`** is the single source of truth for exercise-level data shapes and formatting helpers:
  - `EXERCISES`/`INITIAL_LOGS`: the bundled demo day (name, note, rest seconds, `sets: [{ reps, load, rir }]`; `load: null` means bodyweight).
  - `DEFAULT_PROGRAM`/`DEFAULT_LOGS`: `EXERCISES`/`INITIAL_LOGS` wrapped in the `PROGRAM` shape below — used as the fallback program before the user ever imports a PT sheet.
  - Helpers `loadTxt`, `mmss`, `range`, `targetSummary` format values for display — reuse these rather than re-deriving formatting inline.
  - `dayStatus(day, dayLogs, isSkipped)` returns `'done' | 'partial' | 'skipped' | 'pending'` for a day — the single source of truth for a day's completion state, used for the History dot color and for the "next unresolved day" pointer.

- **`PROGRAM` shape** (multi-week, multi-day): `{ weeks: [{ key:'W1', label, sub:'DELOAD'|'TEST'|null, days:[{ key:'D1', label, exercises:[...] }] }] }`. `logs` is keyed per day as `logs["{weekKey}|{dayKey}"] = { [exerciseIdx]: { [setNumber]: { reps, rir? } } }`. `skips` is keyed per day as `skips["{weekKey}|{dayKey}"] = true` (present only for days the user has explicitly marked skipped).

- **`src/importProgram.js`** — `parseProgramXlsx(arrayBuffer)` turns a PT-provided xlsx (one row per **exercise**, not per set) into a `PROGRAM`. Expected layout: a header row per week reading `Settimana N | Esercizio | Serie | Reps | Carico | Rir | Recupero | Note`, with a `Giorno N` marker in that same first column starting a new day (left blank on the day's following rows — merged-cell style). `Serie`/`Reps`/`Carico`/`Rir` apply uniformly to every set of that exercise; `Recupero` is parsed from a `150''`-style seconds value; blank `Carico` means bodyweight. Pure parsing/validation, no React. Uses the `xlsx` (SheetJS) package — installed from SheetJS's own CDN tarball in `package.json`, not the npm registry build, because the npm-registry `xlsx` has unpatched CVEs.

- **`src/App.jsx`** owns all app state and derives every screen's view-model from it on each render (no memoization, no context, no reducer):
  - `program` — the active `PROGRAM`; initialized from `localStorage` (`gymbro.program`) if a PT sheet was previously imported, else `DEFAULT_PROGRAM`. Importing a new xlsx replaces it and persists it to `localStorage`.
  - `logs` and `skips` — both persisted to `localStorage` (`gymbro.logs`, `gymbro.skips`) and survive reload/reopen, so multi-day tracking works across real sessions. `DEFAULT_LOGS` seeds the bundled demo day only on first-ever run (nothing in storage yet). Importing a new xlsx resets and re-persists both to `{}`.
  - `selectedWeekIdx`/`selectedDayIdx` — which week/day the user is *browsing* on Today/Program; any day/week can be selected and logged regardless of whether earlier days are resolved (there is no gating — see `openEx`/`logSet` in `App.jsx`, which always act on the *selected* day, not a single global "live" day).
  - The "unresolved" pointer (`firstUnresolvedLocation`) is the first day, in week/day order, whose `dayStatus` is `'pending'` or `'partial'` (i.e. not `'done'` and not `'skipped'`) — it only decides the *default* week/day Today lands on and drives the same-week auto-advance effect; it never gates navigation or logging.
  - A day is marked `'skipped'` via a reversible toggle on `TodayScreen` (visible while the selected day isn't fully done) — flipping it back clears the flag and the day returns to `'pending'`/`'partial'` based on whatever logs it already has.
  - `drafts` — in-progress rep adjustments keyed `"{exerciseIdx}-{setNo}"`, before a set is logged (selected day only).
  - `timer` — rest timer state machine: `idle → suggest → running ⇄ paused → done`, driven by a 1s `setInterval`.
  - `screen` — one of `'today' | 'active' | 'program' | 'history'`; App renders exactly one screen component and passes it a fully-computed props object (row lists, formatted strings, callbacks) rather than raw state — screens are presentational only.
  - `HistoryScreen` history is computed live from `program`+`logs`+`skips` — one entry per day that isn't `'pending'`, plus always the pointer day (tagged "IN PROGRESS"), newest week/day first, each carrying a `dotColor` (green/amber/red) for its status. `PROGRESSION` (the load-progression chart) is still static placeholder data, unrelated to day status.

- **`src/screens/*.jsx`** — one component per screen (`TodayScreen`, `ActiveScreen`, `ProgramScreen`, `HistoryScreen`), plus `TabBar`. They receive pre-formatted props from `App.jsx` and contain no business logic — when changing behavior (not just layout), the change belongs in `App.jsx`.

- **`src/icons.jsx`** — inline SVG icon components used across screens.
