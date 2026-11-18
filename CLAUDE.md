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
npm test          # node --test: test/*.test.js, pure logic and the xlsx round trip
```

No TypeScript (JS + JSX only, despite `@types/react` devDeps present).

### Android

`dist/` is the Capacitor `webDir`. After a web build, sync into the native project with `npx cap sync android`, then build/run from `android/` via `./gradlew` or Android Studio.

## Architecture

- **`src/exercises.js`** is the single source of truth for exercise-level data shapes and formatting helpers:
  - `EXERCISES`/`INITIAL_LOGS`: the bundled demo day (name, note, rest seconds, `sets: [{ reps, load, rir }]`; `load: null` means bodyweight).
  - `DEFAULT_PROGRAM`/`DEFAULT_LOGS`: `EXERCISES`/`INITIAL_LOGS` wrapped in the `PROGRAM` shape below — used as the fallback program before the user ever imports a PT sheet.
  - Helpers `num`, `loadTxt`, `mmss`, `range`, `setsSummary`/`targetSummary`, `metTarget`, `weekName`/`weekShort`/`dayName` format values for display — reuse these rather than re-deriving formatting inline. The UI is all in Italian (decimal comma, `Settimana 1`/`Giorno 1` on screen): keys like `W1`/`D1` stay as stored and are only turned into names at display time.
  - `dayStatus(day, dayLogs, isSkipped, skippedEx)` returns `'done' | 'partial' | 'skipped' | 'pending'` for a day (a skipped exercise counts as resolved) — the single source of truth for a day's completion state, used for the History dot color and for the "next unresolved day" pointer.

- **`PROGRAM` shape** (multi-week, multi-day): `{ repeat?, weeks: [{ key:'W1', label, sub:'DELOAD'|'TEST'|null, days:[{ key:'D1', label, exercises:[...] }] }] }`. `logs` is keyed per day as `logs["{weekKey}|{dayKey}"] = { [exerciseIdx]: { [setNumber]: { reps, rir? } } }`. `skips` is keyed per day as `skips["{weekKey}|{dayKey}"] = 'yyyy-mm-dd'`, the date the user marked the day skipped (`true` on older data, no date). Three more per-day maps, keyed by exercise index: `exSkips[dayKey][i] = 'yyyy-mm-dd'`, `notes[dayKey][i][setNumber] = text`, `warmups[dayKey][i] = [{ load, reps, date }]`.

- **`src/importProgram.js`** — `parseProgramXlsx(arrayBuffer)` turns a PT-provided xlsx (one row per **exercise**, not per set) into a `PROGRAM`. A header row is any row with `Esercizio`, `Serie` (exact) and `Reps` columns; optional `Carico…` (prefix match, e.g. `Carico di lavoro (kg)`), `Rir`, `Recupero`, `Superset`, `Note`. Exact header match wins, else the first column starting with the name. A `Settimana N` cell in the header starts week N. With none anywhere, the sheet is a one-week template: it lands in `W1` and the program gets `repeat: true`. A `Giorno N` marker in the header's first column or `Giorno` column starts a day — repeated on every row or left blank on following rows (merged-cell style). `Serie`/`Reps`/`Carico`/`Rir` apply uniformly to every set; ranges (`6-8`, RIR `1-2`) and `AMRAP` take the lower bound (AMRAP → 0) with the original text plus superset tag prepended to the note. `Recupero` accepts `3'`, `2'30"`, `90"`, `150''`. Blank `Carico` means bodyweight. Rows without numeric `Serie` (footnotes) and sheets without a valid header (e.g. `Volume`, `Log`) are ignored. Weeks and days left without exercises are dropped (`withoutEmptyWeeks`, also applied to the stored program and the backup on load, so an empty week can't crash the app). Pure parsing/validation, no React. Uses the `xlsx` (SheetJS) package — installed from SheetJS's own CDN tarball in `package.json`, not the npm registry build, because the npm-registry `xlsx` has unpatched CVEs.

- **`src/App.jsx`** owns all app state and derives every screen's view-model from it on each render (no memoization, no context, no reducer):
  - `program` — the active `PROGRAM`; initialized from storage (`gymbro.program`) if a PT sheet was previously imported, else `DEFAULT_PROGRAM`. Importing a new xlsx replaces it and persists it. If `program.repeat`, an effect appends `nextWeek()` (`src/nextWeek.js`: a copy of the last week as `W{n+1}`, with the loads actually logged as its targets) whenever every day of the last week is `'done'`/`'skipped'`, so training continues indefinitely.
  - `logs`, `skips`, `exSkips`, `notes`, `warmups` — all persisted (`gymbro.logs`, `gymbro.skips`, `gymbro.exSkips`, `gymbro.notes`, `gymbro.warmups`) and survive reload/reopen, so multi-day tracking works across real sessions. `DEFAULT_LOGS` seeds the bundled demo day only on first-ever run (nothing in storage yet). Importing a different program asks for confirmation if there is data to lose, saves everything it replaces to `gymbro.backup` (one slot, restorable from `ProgramScreen`, swapping with the current data) and resets them to `{}`; re-importing the same program keeps them.
  - A set is logged by tapping its RIR (`setRirValue`), there is no separate log action; that also moves the timer to `suggest`. Warm-up sets and notes never affect `dayStatus` or volume; on export (`src/exportProgram.js`, 'done' days only, skipping rows already in the Log by date + day + exercise + set no., so re-exporting an exported file adds only what is new) notes go in the Log's `Note` column, warm-ups become rows with Serie n° `A1`, `A2`… (ignored by `parseSheetHistory`) and a skipped exercise becomes a row noted `Esercizio saltato`.
  - `selectedWeekIdx`/`selectedDayIdx` — which week/day the user is *browsing* on Today/Program; any day/week can be selected and logged regardless of whether earlier days are resolved (there is no gating — see `openEx`/`setRirValue` in `App.jsx`, which always act on the *selected* day, not a single global "live" day).
  - The "unresolved" pointer (`firstUnresolvedLocation`) is the first day, in week/day order, whose `dayStatus` is `'pending'` or `'partial'` (i.e. not `'done'` and not `'skipped'`) — it only decides the *default* week/day Today lands on and drives the same-week auto-advance effect; it never gates navigation or logging.
  - A day is marked `'skipped'` via a reversible toggle on `TodayScreen` (visible while the selected day isn't fully done) — flipping it back clears the flag and the day returns to `'pending'`/`'partial'` based on whatever logs it already has.
  - `drafts` — in-progress rep adjustments keyed `"{exerciseIdx}-{setNo}"`, before a set is logged (selected day only).
  - `timer` — rest timer state machine (`src/useRestTimer.js`): `idle → suggest → running ⇄ paused → done`, counted against an `endsAt` timestamp so it stays right after the app was in the background; `src/restNotification.js` keeps a system notification in sync with it (Android: exact alarm; iOS: `RestNotifier` in `WebView.swift`), so the end of a rest sounds with the screen locked; where none is armed, reaching `done` plays `src/restSound.js`. `src/keepAwake.js` keeps the screen on while on an exercise or during a rest. Any non-idle timer is persisted with its exercise (`gymbro.timer`), so reopening the app within an hour of the rest returns to it (`loadRestSession`).
  - `screen` — one of `'today' | 'active' | 'program' | 'history'`; App renders exactly one screen component and passes it a fully-computed props object (row lists, formatted strings, callbacks) rather than raw state — screens are presentational only.
  - `HistoryScreen` history is computed live by `src/history.js` from `program`+`logs`+`skips` — one entry per day that isn't `'pending'`, plus the sessions of the imported xlsx's Log sheet (`sheetHistory`), grouped by month, newest first, each carrying a `dotColor` (green/amber/pink) for its status. The screen shows one month at a time (pager) and a session's exercises on a bottom sheet, so the list doesn't grow: each exercise with its target and what was done, both as `setsSummary` ('3 × 6 @ 50 kg · RIR 1'), the done line green when every planned set was done and reached its target's reps and load (`metTarget`), amber when not (Log-sheet sessions get targets by matching the day label and exercise name, and list every exercise of that program day, those without sets in the Log as skipped). Its Progress view (`ProgressView.jsx`, data from `src/progression.js`) charts each exercise's top set per date (round-number Y axis in kg, date under each point, reps over each point) above a list of every session with where it was done, the planned sets and the sets as done, coloured the same way as Sessions; ‹ › step through exercises in program order and the name opens a sheet with one program day at a time (`progressGroups`, extra Log-sheet exercises under `Altri`).

- **`src/storage.js`** — the only persistence layer (`getItem`/`setItem`, never `localStorage` directly). `initStorage()` runs in `main.jsx` before the first render and loads a synchronous in-memory snapshot; writes go to the snapshot + `localStorage` and are mirrored to native storage, because mobile OSes may evict web view `localStorage`: Android via `@capacitor/preferences`, iOS via `NativeStore` in `ios/Sources/GymBro/WebView.swift` (JSON file in Application Support, injected as `window.__gymbroNativeStore`, writes on the `gymbroStore` message handler). Native wins over `localStorage` on load; data only in `localStorage` is migrated once.

- **`src/lastPerformance.js`** — the last time an exercise was done on another day (by name, from `logs` and `sheetHistory`), shown on `ActiveScreen`.

- **`src/useSwipeNav.js`** — swipe gesture; while dragging, `App.jsx` renders the destination screen next to the current one (`peekScreen`), so screens must stay safe to render twice.

- **`src/screens/*.jsx`** — one component per screen (`TodayScreen`, `ActiveScreen`, `ProgramScreen`, `HistoryScreen`), plus `TabBar` and the shared pieces in `ui.jsx` (`Ring`, `WeekStrip`, `DayStrip`, `StepButton`). They receive pre-formatted props from `App.jsx` and contain no business logic — when changing behavior (not just layout), the change belongs in `App.jsx`. Only view state lives in them (e.g. which set `ActiveScreen`'s panel shows).

- **Layout goal ("Orbita" design)** — every screen fits without vertical scrolling on an iPhone 14 Pro (393×759 pt inside the safe area) with the real PT sheet (up to 9 exercises a day). `ActiveScreen` therefore shows one set or warm-up at a time, picked from a row of chips, and `ProgramScreen` one day at a time. Colors are CSS variables in `src/index.css`; `--bg` is repeated in `index.html`, `public/manifest.webmanifest` and `ios/Sources/GymBro/GymBroApp.swift`. Styling is inline `style` props.

- **`src/icons.jsx`** — inline SVG icon components used across screens.

- **Version and licenses** — `package.json` `version` is the single source: `vite.config.js` injects it as `__APP_VERSION__` (plus `__APP_COMMIT__`, the short git hash) and the Program screen shows both; `android/app/build.gradle` reads it for `versionName` and derives `versionCode`; `ios/Info.plist` repeats it without `-rc` and `CHANGELOG.md` must have a section for it (both checked by `test/version.test.js`). The project is GPL-3.0-or-later (`LICENSE`); the `gymbro-licenses` plugin in `vite.config.js` emits `third-party-licenses.txt` with the license of every package in the bundle plus `android/native-licenses.txt` (the Android app's native libraries, regenerated from the Gradle cache by `npm run licenses:android`), shown from the Program screen. Release APKs are signed from `android/keystore.properties` or `GYMBRO_KEY*` env vars (`android/app/build.gradle`); keystores and that file are git-ignored.
