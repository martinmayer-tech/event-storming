---
title: "Interface Contract: E2E and Performance Suites"
summary: "The commands, scripts, seed API, shared scenario, and gate functions of the e2e package."
status: "active"
version: "0.4.0"
---
# Interface Contract - E2E and Performance Suites

**Component:** e2e
**Package:** `@event-storming/e2e`

## Commands

Run each command from the repository root.

| Command | Runs | Output |
|---------|------|--------|
| `pnpm test:e2e` | Playwright tests in `src/e2e/tests`, with two clients | Playwright report |
| `pnpm test` | Vitest tests in `src/e2e/perf/*.test.ts` (the root test script runs them) | Vitest report |
| `pnpm perf:gpu` | `playwright test -c perf/gpu.config.ts`: headed Chromium with GPU flags | `src/e2e/perf-report/gpu-report.json` and `gpu-report.md` |
| `pnpm perf:ci` | `playwright test -c perf/ci.config.ts`: headless Chromium with SwiftShader | `src/e2e/perf-report/ci-report.json` and `ci-report.md` |
| `PERF_UPDATE_BASELINE=1 pnpm perf:ci` | The CI suite with the comparison skipped | Rewrites `src/e2e/perf/baseline/ci-baseline.json` |
| `pnpm perf:ci --update-baseline` | Same as the environment variable | Same as above |

Both performance commands exit non-zero on a fail. The GPU command also exits non-zero on a software renderer.

## Sync server storage

The three Playwright configs start the sync server with `SYNC_STORAGE=memory`: `playwright.config.ts`, `perf/gpu.config.ts`, and `perf/ci.config.ts`. Without it, `src/main.ts` exits when `DATABASE_URL` is missing. The browser suites need no database.

## Persist check

`src/e2e/scripts/persist-check.ts` checks that a sticky survives a sync server restart in the Compose stack. The CI Compose job runs it with `pnpm --filter @event-storming/sync-server exec tsx ../e2e/scripts/persist-check.ts`.

| Argument | Rule |
|----------|------|
| `write <text>` | Opens a provider on the canvas `persist-check`, adds one `domain-event` sticky with that text, and waits until the server acknowledges |
| `read <text>` | Opens a provider on the same canvas and passes when a sticky holds that text |
| `<text>` | Matches `^[a-z0-9-]{1,64}$`. Any other value exits 1 with a usage message. |

| Environment variable | Default |
|----------------------|---------|
| `SYNC_URL` | `ws://127.0.0.1:1234` |

The script exits 0 on success and 1 on a timeout (15 s), a missing sticky, or a bad argument. It destroys the provider on exit.

## Ports

| Port | Used by |
|------|---------|
| 1234 and 5173 | `pnpm test:e2e` (sync server and dev page) |
| 1240 | Performance suites: sync server, `SYNC_URL` in `scenario.ts` |
| 5180 | Performance suites: `vite preview` of the production build |

## Seed API

`seedCanvas(options)` in `src/e2e/perf/seed.ts`

| Option | Type | Rule |
|--------|------|------|
| `url` | string | WebSocket URL of the sync server |
| `canvasId` | string | Matches `^[a-z0-9-]{1,64}$`. Otherwise it throws a `RangeError`. |
| `count` | integer | From 1 to 10,000. Otherwise it throws a `RangeError`. |
| `columns` | integer | From 1 to 200. Otherwise it throws a `RangeError`. |

The function validates first and writes nothing on failure. It waits for the initial sync, adds every sticky in one Yjs transaction with `addSticky`, waits for the server to acknowledge, then destroys the provider. The kinds cycle through all eight. Stickies sit on a grid of 240 by 200 pixels from an origin of 40.

## Shared scenario

`src/e2e/perf/scenario.ts` exports the functions that both suites use.

| Export | Contract |
|--------|----------|
| `runScenario(browser, canvasId)` | Seeds 2,000 stickies, then runs the phases `pan-100`, `zoom-sweep`, and `pan-25`. Returns `renderer` and one `PhaseSamples` per phase with `frameIntervals`, `renderDurations`, and `zoomLabel`. The CI suite calls it 9 times. |
| `openCanvas(page, canvasId)` | Opens `/c/{canvasId}?perf=1` and waits for "Connected" |
| `readRenderer(page)` | Returns the unmasked WebGL renderer string |
| `newCanvasId(prefix)` | Returns a random canvas id that matches the id rule |

The scenario reads the page contract. It uses the "Zoom level" output and the `.sticky-scene canvas` element.

## Sync latency

`src/e2e/perf/syncLatency.ts` exports `measureSyncLatency({ url, canvasId, samples })`. It opens two Hocuspocus providers in the Node process on one canvas (ADR-0010). For each sample, the sender adds a sticky with `addSticky`. The function returns the time until the receiver lists that sticky, in milliseconds. It throws a `RangeError` when `canvasId` breaks the id rule or `samples` is not an integer from 1 to 1,000. It destroys both providers when it ends.

## Gate and reports

| Export | File | Contract |
|--------|------|----------|
| `compareToBaseline(current, baseline, tolerance = 0.1)` | `src/e2e/perf/gate.ts` | Returns `{ pass, results }`. A metric passes at a ratio of 1.10 or below. A metric over 1.10 also passes when its rise is within its floor: 0 ms for `frameTimeMs` and 1 ms for `syncLatencyMs`. It throws on an invalid baseline value. |
| `buildGpuReport`, `renderGpuMarkdown` | `src/e2e/perf/report.ts` | Pass needs a mean of 58 fps or more and a p95 frame interval of 20 ms or less in each phase. A software renderer fails the report. |
| `buildCiReport`, `renderCiMarkdown` | `src/e2e/perf/report.ts` | Lists `frameTimeMs` and `syncLatencyMs` with baseline, ratio, floor, and pass. It also shows the calibration time for information only. With the update flag it reports "BASELINE UPDATED". |
| `median`, `p95`, `meanFps`, `isSoftwareRenderer` | `src/e2e/perf/report.ts` | Pure helpers used by both reports |

## Baseline file

The CI suite reads `src/e2e/perf/baseline/ci-baseline.json` and fails with a named error when the file is missing, larger than 4,096 bytes, or invalid. The fields are in `data-contract.md`.
