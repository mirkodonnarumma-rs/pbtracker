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

- **`src/exercises.js`** is the single source of truth for workout data and formatting helpers:
  - `EXERCISES`: array of exercise definitions (name, note, rest seconds, `sets: [{ reps, load, rir }]`). `load: null` means bodyweight.
  - `INITIAL_LOGS`: seed data for what's already logged today, keyed `{ [exerciseIndex]: { [setNumber]: { reps, rir? } } }`.
  - Helpers `loadTxt`, `mmss`, `range`, `targetSummary` format values for display — reuse these rather than re-deriving formatting inline.

- **`src/App.jsx`** owns all app state and derives every screen's view-model from it on each render (no memoization, no context, no reducer):
  - `logs` — per-exercise, per-set logged data (mirrors `INITIAL_LOGS` shape).
  - `drafts` — in-progress rep adjustments keyed `"{exerciseIdx}-{setNo}"`, before a set is logged.
  - `timer` — rest timer state machine: `idle → suggest → running ⇄ paused → done`, driven by a 1s `setInterval`.
  - `screen` — one of `'today' | 'active' | 'program' | 'history'`; App renders exactly one screen component and passes it a fully-computed props object (row lists, formatted strings, callbacks) rather than raw state — screens are presentational only.
  - History for the in-progress day is computed live from `logs`; `PAST_HISTORY` is static placeholder data alongside it.

- **`src/screens/*.jsx`** — one component per screen (`TodayScreen`, `ActiveScreen`, `ProgramScreen`, `HistoryScreen`), plus `TabBar`. They receive pre-formatted props from `App.jsx` and contain no business logic — when changing behavior (not just layout), the change belongs in `App.jsx`.

- **`src/icons.jsx`** — inline SVG icon components used across screens.

- All state is in-memory only; nothing persists across reloads (`INITIAL_LOGS` reseeds every load).
