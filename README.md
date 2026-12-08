# IronLog

**Offline-first gym tracker, built as an installable PWA for iPhone and hosted for free on GitHub Pages.**

Dark, premium, fast on a 430px viewport. Log sets against a fixed 5-day program, time your rest, and let the app remember your weights — all stored locally in IndexedDB, no backend, no accounts.

---

## Features

- **Dashboard** — today's suggested session (continues your program automatically), a floating 3D dumbbell, a 7-day strip, weekly stats and the full program list.
- **Workout logging** — weight/reps per set with values carried over from your last session, one-tap set completion (scale pulse + color sweep), add sets mid-session, built-in rest timer with a visual + haptic-style "GO" cue.
- **Program** — Day 1 Push, Day 2 Pull, Day 3 Legs are seeded exactly as designed. Day 4 (Upper) and Day 5 (Lower) start **empty and editable** — add exercises whenever you want.
- **Offline PWA** — installable to the iPhone home screen, service worker caches the app shell, everything works with the network off after first load.
- **Coming next** — Progress charts, PR detection, the calendar, full history and confetti. The routes exist as labeled placeholders, and the data layer already records everything they'll need.

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (App Router) with `output: 'export'` — `next build` emits a static `out/` folder |
| Styling | Tailwind CSS 3 (dark-only design system) |
| Animation | Framer Motion (springs, `prefers-reduced-motion` respected everywhere) |
| 3D | React Three Fiber + drei (primitive-built dumbbell, no model downloads) |
| Storage | IndexedDB via `idb`, fully typed schema |
| PWA | Hand-rolled service worker (`public/sw.js`) + web manifest (static-export friendly) |
| Tests | Vitest + fake-indexeddb (data layer), Testing Library (interactions) |

## Quick start

Requires **Node 20+**.

```bash
npm install
npm run dev        # http://localhost:3000 (no base path)
```

### All scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Static export into `out/` (no base path — for local inspection) |
| `npm run build:pages` | Static export for a GitHub Pages repo named `ironlog` (adds `/ironlog` base path) |
| `npm test` | Vitest in watch mode |
| `npm run test:run` | Vitest, single run (what CI uses) |
| `npm run typecheck` | `tsc --noEmit` |

### Testing the PWA locally

Service workers only register from production builds (`NODE_ENV=production`), so:

```bash
NEXT_PUBLIC_BASE_PATH= npm run build
npx serve out          # or: python3 -m http.server 8080 -d out
```

Then open the served URL, DevTools → Application → Service Workers to confirm `sw.js` is active, flip to the Network "Offline" throttle and reload.

## Deploying to GitHub Pages

1. **Create a repository** (any name works — the workflow adapts automatically) and push this project to `main`.
2. In the repo: **Settings → Pages → Build and deployment → Source → GitHub Actions**.
3. Push (or run the workflow manually from the Actions tab). The workflow in
   `.github/workflows/deploy.yml` installs, runs the test suite, builds with
   `NEXT_PUBLIC_BASE_PATH` set to the repo name, and deploys `out/` via
   `actions/deploy-pages`.
4. Your app is live at `https://<user>.github.io/<repo>/`.

**Installing on iPhone:** open the URL in Safari → Share → *Add to Home Screen*. Launching from the home icon runs it standalone (no browser chrome), full-screen under the notch, and it keeps working offline.

If you ever change the repo name, nothing in the code needs editing — `next.config.ts` reads `NEXT_PUBLIC_BASE_PATH` (set by the workflow), and `sw.js` derives its base path from its own registration scope.

## Architecture

```
src/
├── app/
│   ├── layout.tsx          # metadata, iOS/PWA tags, safe-area viewport
│   ├── page.tsx            # Dashboard
│   ├── workout/page.tsx    # Workout logging screen
│   ├── progress/page.tsx   # Placeholder — "coming next"
│   └── history/page.tsx    # Placeholder — "coming next"
├── components/             # All UI (client components)
│   ├── AppShell.tsx        # Banners (storage/SW errors), fixed bottom stack
│   ├── BottomNav.tsx       # 4 tabs, animated active pill, "Soon" badges
│   ├── DashboardHero.tsx   # Suggested day + CTA + 3D canvas
│   ├── Dumbbell3D.tsx      # R3F scene (DPR-capped, pauses when offscreen)
│   ├── ExerciseCard.tsx    # One exercise: header + set rows + add-set
│   ├── SetRow.tsx          # Weight/reps inputs + completion animation
│   ├── RestTimerBar.tsx    # Global countdown ring above the nav
│   ├── ConfirmSheet.tsx    # Spring bottom sheet for confirmations
│   └── ...
├── lib/                    # Pure logic + persistence (unit-tested)
│   ├── types.ts            # ProgramDay, Exercise, Workout, WorkoutSet
│   ├── program.ts          # The exact seeded program (do not alter days 1–3)
│   ├── db.ts               # idb wrapper, DataLayerError, all reads/writes
│   ├── suggestions.ts      # Which day to suggest today (pure)
│   ├── summary.ts          # Weekly stats (pure, reused by future charts)
│   ├── restTimer.ts        # Countdown store (useSyncExternalStore)
│   ├── sw.ts               # SW registration + status store
│   └── format.ts / haptics.ts / basePath.ts
└── state/
    └── WorkoutProvider.tsx # Context: load, optimistic set updates, actions
```

### Data model

- **`days`** — the 5 program days. `userDefined: true` on Day 4/5.
- **`exercises`** — seeded for days 1–3; user-added for days 4/5.
- **`workouts`** — one session: `active | completed | abandoned`, date key, timestamps.
- **`sets`** — per session per exercise: weight, reps, `completed`, `completedAt`.

Starting a workout pre-creates 3 sets per exercise (more if your last session used more), carrying over the last session's weight/reps so you only edit what changed.

### Error handling

Every IndexedDB operation runs through `withDB()`, which converts failures into `DataLayerError` with a user-facing message. The provider distinguishes two states:

- **Storage error** (can't open the DB at all — e.g. storage disabled): a blocking banner with a retry button.
- **Action errors** (a single failed write): a dismissible toast; set toggles are optimistic and roll back on failure.

Service worker registration failure shows its own dismissible banner ("offline mode couldn't be enabled"). Nothing fails silently.

### Performance notes (3D)

The dumbbell is ~12 primitive meshes with a procedural `RoomEnvironment` reflection map — no downloads. The render loop is capped at DPR 1.5, pauses entirely when the canvas is offscreen (IntersectionObserver → `frameloop="never"`), and reduced-motion users get a static pose.

## Extending it (later sessions)

- **Charts / calendar / history views** — `computeWeekSummary()` and `listRecentWorkouts()` / `getSetsForWorkouts()` already return everything you need; the Progress/History routes are ready to fill in.
- **PR detection** — `lastCompletedSets()` in `db.ts` is the pattern for per-exercise history queries; add an index on `sets.by-exercise` queries with a "best e1RM" reducer.
- **Confetti** — the session-complete overlay in `workout/page.tsx` is the natural mount point.
- **Rest presets per exercise** — `DEFAULT_REST_SECONDS` in `program.ts` is the single knob today.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| App loads but nothing saves | Check the banner — Safari in private mode blocks IndexedDB persistence. |
| Old UI stuck after a deploy | Service workers update on second load; DevTools → Application → Service Workers → Skip Waiting, or bump `VERSION` in `public/sw.js`. |
| Blank page under `/repo-name/` | Build without `NEXT_PUBLIC_BASE_PATH` — asset URLs are relative to it. |
| Reset all data | DevTools → Application → Storage → Delete (or clear the `ironlog` database). |
