# Event Storming Canvas

A real-time EventStorming canvas. The goal is a canvas where humans and agents map how a system works, its technology, and its pain points. This version lets people in several browsers add, edit, move, and delete EventStorming stickies on one shared canvas. PostgreSQL keeps each canvas across restarts, and a canvas moves in and out as a JSON file. The method follows [eventstorming.com](https://www.eventstorming.com/).

## Run locally

Start Docker, then run one command from the repository root:

```sh
docker compose up --build
```

- Canvas page: <http://localhost:5173>
- Sync server health: <http://localhost:1234/health>

Compose starts a PostgreSQL 16 service with the named volume `pgdata`. The sync server waits for its health check, then reads `DATABASE_URL`. Compose binds the two web ports to `127.0.0.1`, so other machines can't reach them. A canvas survives `docker compose restart sync-server`.

Open the canvas page in two browser windows on the same `/c/{canvas-id}` URL. A sticky that one window adds appears in the other.

## Settings

| Variable | Used by | Effect |
|----------|---------|--------|
| `DATABASE_URL` | Sync server | PostgreSQL connection string. Compose sets it. Without it the server exits, unless `SYNC_STORAGE=memory`. |
| `SYNC_STORAGE` | Sync server | `memory` keeps canvases in server memory and needs no database. Use it for development only. A restart then loses every canvas. |
| `POSTGRES_PASSWORD` | Compose | Password for the database user. The default suits local use only. |
| `PORT` | Sync server | Listen port. Default 1234. |

## Sticky kinds

The kinds follow the DDD Crew legend (ADR-0006). Each sticky shows its kind name above its text, so colour is never the only cue.

| Kind | Colour | Size (px) |
|------|--------|-----------|
| Domain event | orange `#ff9f1c` | 160 by 100 |
| Command | blue `#4fa3f7` | 160 by 100 |
| Actor | yellow `#fff275` | 100 by 80 |
| Policy | lilac `#c9a7eb` | 220 by 100 |
| Read model | green `#8fd694` | 160 by 100 |
| External system | pink `#f7a1c4` | 220 by 100 |
| Aggregate | pale yellow `#fff5b1` | 220 by 160 |
| Hotspot | neon pink `#ff3d9a` | 120 by 120, drawn as a diamond |

- **Add:** pick a kind in the palette, type the text, and select "Add sticky".
- **Edit:** select "Edit" next to a sticky in the list. Change the kind, the text, or the x and y position, then save.
- **Move:** drag the sticky on the canvas, or set x and y in the edit form.
- **Delete:** select "Delete" next to a sticky in the list.

Stickies from an older canvas with no kind show as domain events.

## Export and import JSON

The "Canvas file" group on the canvas page moves a canvas in and out as a file.

- **Export:** select "Export JSON". The browser downloads `{canvas-id}.json`. The file holds the format, its version, the canvas id, the export time, and every sticky.
- **Import:** select "Import JSON" and choose a file. The page adds each sticky whose id the canvas lacks, and keeps the stickies it holds. The status line reads, for example, "Imported 2 stickies. Skipped 0."
- A repeat import adds nothing, because each id exists.
- The page checks the whole file first. A file over 5 MB, one with more than 10,000 stickies, or one with a bad field shows "Import failed" and a reason. It changes nothing.

## Pan and zoom

- **Pan:** drag empty canvas with the primary button, or scroll with a mouse or trackpad.
- **Zoom:** hold Ctrl (or Cmd on macOS) and scroll, or pinch on a trackpad. The zoom follows the pointer.
- **Zoom buttons:** "Zoom out", "Zoom in", and "Reset view" zoom about the centre of the canvas. The "Zoom level" readout shows the scale.
- The zoom runs from 10% to 400%. Below 50%, the text labels hide. Each shape keeps its colour and size.
- Each browser keeps its own view. A reload resets it to 100%.

## Develop

Use Node.js 22.12 or later and pnpm 10.

```sh
pnpm install
SYNC_STORAGE=memory pnpm --filter @event-storming/sync-server start
pnpm --filter @event-storming/canvas-web dev
```

To run the sync server against a local PostgreSQL, set `DATABASE_URL` instead of `SYNC_STORAGE`. The server applies its SQL migrations at start-up.

The storage tests need a PostgreSQL server. Point `TEST_DATABASE_URL` at a throwaway database, because the tests drop `canvas_documents` and `schema_migrations`:

```sh
TEST_DATABASE_URL=postgres://user:password@127.0.0.1:5432/eventstorming_test pnpm --filter @event-storming/sync-server test
```

Without `TEST_DATABASE_URL`, the storage tests skip with a warning. A missing value fails the run when the `CI` variable exists.

| Command | What it runs |
|---------|--------------|
| `pnpm lint` | ESLint over the workspace |
| `pnpm typecheck` | TypeScript checks in every package |
| `pnpm test` | Vitest unit and integration tests |
| `pnpm test:e2e` | Playwright end-to-end tests with two clients |

## Performance suites

Both suites seed 2,000 stickies, then pan and zoom with real input. Each command starts the sync server and the page itself.

| Command | Where it runs | Output |
|---------|---------------|--------|
| `pnpm perf:gpu` | A MacBook with a GPU, in a headed Chromium window | `src/e2e/perf-report/gpu-report.json` and `gpu-report.md` |
| `pnpm perf:ci` | Headless Chromium with software WebGL, in CI | `src/e2e/perf-report/ci-report.json` and `ci-report.md` |

- `pnpm perf:gpu` passes when each phase has a mean of 58 fps or more and a p95 frame interval of 20 ms or less. It fails on a software renderer.
- `pnpm perf:ci` compares frame time and sync latency with `src/e2e/perf/baseline/ci-baseline.json`. A metric fails above 110% of the baseline and past its noise floor. The floor is 0 ms for frame time and 1 ms for sync latency.
- After an intended change, record a new baseline with `PERF_UPDATE_BASELINE=1 pnpm perf:ci`. Then commit `src/e2e/perf/baseline/ci-baseline.json`.

## Layout

| Path | Component |
|------|-----------|
| `src/board-model` | Canvas document schema and sticky operations |
| `src/sync-server` | Hocuspocus sync server |
| `src/canvas-web` | React and PixiJS canvas page |
| `src/e2e` | Playwright end-to-end tests and performance suites |

Architecture decisions live in `docs/adr/`. The roadmap lives in `plan/roadmap.md`.

## Limits in this version

- PostgreSQL holds the full state of each canvas. A crash, not a graceful stop, can lose up to 2 s of edits. Connected clients resend them.
- The database has no backups. Back up the `pgdata` volume yourself.
- Import never edits or deletes a sticky that the canvas already holds.
- The sync server has no sign-in. Run it on a trusted machine only.
