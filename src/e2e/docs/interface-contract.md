---
title: "Interface Contract: E2E and Performance Suites"
summary: "The commands, sign-in helpers, scripts, seed API, shared scenario, latency suites, and gate functions of the e2e package."
status: "active"
version: "0.6.0"
---
# Interface Contract - E2E and Performance Suites

**Component:** e2e
**Package:** `@event-storming/e2e`

## Commands

Run each command from the repository root. Start Keycloak first with `docker compose up -d --wait keycloak`. Every Playwright command and the persist check sign in through it.

| Command | Runs | Output |
|---------|------|--------|
| `pnpm test:e2e` | Playwright tests in `src/e2e/tests`, with two or three signed-in clients | Playwright report |
| `pnpm test` | Vitest tests in `src/e2e/perf/**/*.test.ts` and `src/e2e/auth/**/*.test.ts` (the root test script runs them). They need no Keycloak. | Vitest report |
| `pnpm perf:gpu` | `playwright test -c perf/gpu.config.ts`: headed Chromium with GPU flags | `src/e2e/perf-report/gpu-report.json` and `gpu-report.md` |
| `pnpm perf:ci` | `playwright test -c perf/ci.config.ts`: headless Chromium with SwiftShader, then the 20-client latency test | `src/e2e/perf-report/ci-report.json`, `ci-report.md`, `scale-report.json`, and `scale-report.md` |
| `pnpm perf:load` | `playwright test -c perf/load.config.ts`: 50 Node clients and 10 agent tokens edit one canvas for 5 rounds | `src/e2e/perf-report/load-report.json` and `load-report.md` |
| `PERF_UPDATE_BASELINE=1 pnpm perf:ci` | The CI suite with the comparison skipped | Rewrites `src/e2e/perf/baseline/ci-baseline.json` |
| `pnpm perf:ci --update-baseline` | Same as the environment variable | Same as above |
| `PERF_BASE_DIR={dir} pnpm perf:ci` | The CI suite, plus 9 frame-time runs of the base commit checked out at `{dir}`, interleaved with the head runs (ADR-0027). Install `{dir}` with `pnpm install` first. | Adds the base median, the head median, and the paired ratio to `ci-report.json` and `ci-report.md` |

Both performance commands exit non-zero on a fail. The GPU command also exits non-zero on a software renderer.

## Sync server settings

The three Playwright configs start the sync server with these settings: `playwright.config.ts`, `perf/gpu.config.ts`, and `perf/ci.config.ts`.

| Variable | Value |
|----------|-------|
| `SYNC_STORAGE` | `memory`. Without it, `src/main.ts` exits when `DATABASE_URL` is missing. The browser suites need no database. |
| `OIDC_ISSUER` | `http://localhost:8080/realms/eventstorming` |
| `OIDC_JWKS_URL` | `http://127.0.0.1:8080/realms/eventstorming/protocol/openid-connect/certs` |
| `ALLOWED_ORIGINS` | The page origin of that config: `http://127.0.0.1:5173`, or `http://127.0.0.1:5180` for the performance suites. The base commit server in a same-runner run uses `http://127.0.0.1:5181`. |

Each config builds or serves `canvas-web` with `VITE_OIDC_AUTHORITY` set to the same issuer. The Playwright test timeout is 60 s, because each test signs in first.

## Sign-in helpers

| Export | File | Contract |
|--------|------|----------|
| `signIn(page, username, path)` | `src/e2e/auth/signIn.ts` | Opens `path`, fills the Keycloak form when it shows, and waits until the user menu names the user. A context with a Keycloak session skips the form. Waits up to 30 s for each step. |
| `TEST_USERS` | `src/e2e/auth/signIn.ts` | `alice`, `bob`, and `carol` |
| `createTokenSource(username, options?)` | `src/e2e/auth/tokens.ts` | Returns a function that resolves an access token. It asks the `e2e-cli` client for a password grant, and reuses the token until 30 s before it expires. A refusal throws an error with the status. |
| `tokenEndpoint(keycloakUrl?)` | `src/e2e/auth/tokens.ts` | `{KEYCLOAK_URL}/realms/eventstorming/protocol/openid-connect/token` |
| `KEYCLOAK_URL`, `REALM`, `TEST_PASSWORD_SUFFIX` | `src/e2e/auth/tokens.ts` | `KEYCLOAK_URL` reads the variable of that name, default `http://127.0.0.1:8080`. Each test password is the username plus `-test`. |

`e2e-cli` exists only in the test realm. Browsers never use it.

The seed function, the sync latency suite, and the persist check take an optional `token` function, and pass it to each Hocuspocus provider. The performance suites and the persist check pass `createTokenSource("alice")`. The Vitest tests pass tokens from `createTestKeys` in `@event-storming/sync-server/testing`.

## Persist check

`src/e2e/scripts/persist-check.ts` checks that a sticky survives a sync server restart in the Compose stack. The CI Compose job runs it with `pnpm --filter @event-storming/sync-server exec tsx ../e2e/scripts/persist-check.ts`.

| Argument | Rule |
|----------|------|
| `write <text>` | Opens a provider on the canvas `persist-check` as `alice`, adds one `domain-event` sticky with that text, and waits until the server acknowledges. The first write claims the canvas for `alice`. |
| `read <text>` | Opens a provider on the same canvas as `alice` and passes when a sticky holds that text |
| `<text>` | Matches `^[a-z0-9-]{1,64}$`. Any other value exits 1 with a usage message. |

| Environment variable | Default |
|----------------------|---------|
| `SYNC_URL` | `ws://127.0.0.1:1234` |
| `KEYCLOAK_URL` | `http://127.0.0.1:8080` |

The script exits 0 on success and 1 on a timeout (15 s), a missing sticky, or a bad argument. It destroys the provider on exit.

## Ports

| Port | Used by |
|------|---------|
| 1234 and 5173 | `pnpm test:e2e` (sync server and dev page) |
| 1240 | Performance suites: sync server, `SYNC_URL` in `scenario.ts` |
| 5180 | Performance suites: `vite preview` of the production build |
| 1241 and 5181 | CI suite with `PERF_BASE_DIR`: sync server and `vite preview` of the base commit, `BASE_TARGET` in `scenario.ts` |
| 8080 | Keycloak from Docker Compose, for every Playwright command and the persist check |

## Seed API

`seedCanvas(options)` in `src/e2e/perf/seed.ts`

| Option | Type | Rule |
|--------|------|------|
| `url` | string | WebSocket URL of the sync server |
| `token` | function, optional | Resolves an access token for the provider |
| `canvasId` | string | Matches `^[a-z0-9-]{1,64}$`. Otherwise it throws a `RangeError`. |
| `count` | integer | From 1 to 10,000. Otherwise it throws a `RangeError`. |
| `columns` | integer | From 1 to 200. Otherwise it throws a `RangeError`. |

The function validates first and writes nothing on failure. It waits for the initial sync, adds every sticky in one Yjs transaction with `addSticky`, waits for the server to acknowledge, then destroys the provider. The kinds cycle through all eight. Stickies sit on a grid of 240 by 200 pixels from an origin of 40.

## Shared scenario

`src/e2e/perf/scenario.ts` exports the functions that both suites use.

| Export | Contract |
|--------|----------|
| `runScenario(browser, canvasId)` | Signs in as `alice`, seeds 2,000 stickies, then runs the phases `pan-100`, `zoom-sweep`, and `pan-25`. Returns `renderer` and one `PhaseSamples` per phase with `frameIntervals`, `renderDurations`, and `zoomLabel`. The CI suite calls it 9 times. |
| `openCanvas(page, canvasId)` | Signs in as `alice` on `/c/{canvasId}?perf=1` and waits for "Connected" |
| `readRenderer(page)` | Returns the unmasked WebGL renderer string |
| `newCanvasId(prefix)` | Returns a random canvas id that matches the id rule |

The scenario reads the page contract. It uses the "Zoom level" output and the `.sticky-scene canvas` element.

## Sync latency

`src/e2e/perf/syncLatency.ts` exports `measureSyncLatency({ url, canvasId, samples, token })`. It opens two Hocuspocus providers in the Node process on one canvas (ADR-0010). For each sample, the sender adds a sticky with `addSticky`. The function returns the time until the receiver lists that sticky, in milliseconds. It throws a `RangeError` when `canvasId` breaks the id rule or `samples` is not an integer from 1 to 1,000. It destroys both providers when it ends.

## Scale latency

`src/e2e/perf/delayProxy.ts` exports `startDelayProxy({ targetPort, targetHost?, delayMs, listenPort? })`. It runs a TCP proxy with `node:net` on `127.0.0.1` in the test process. It holds each chunk for `delayMs` in each direction and keeps the order of chunks on each socket. It throws a `RangeError` when `delayMs` is not a finite number of 0 or more. `close()` ends every link and stops listening.

`src/e2e/perf/scaleLatency.ts` exports these functions (ADR-0018).

| Export | Contract |
|--------|----------|
| `measureScaleLatency({ url, canvasId, token, clients?, rounds?, hopDelayMs? })` | Opens 20 Hocuspocus providers on one canvas through a delay proxy of 50 ms per hop. Turn mode adds one sticky per client in turn for 20 rounds. Burst mode adds one sticky on every client at once for 20 rounds. Each mode gives 400 samples. A sample runs from `addSticky` until every other client holds the sticky. Returns `ModeStats` (`samples`, `p50Ms`, `p95Ms`, `maxMs`) per mode. Throws a `RangeError` for a bad canvas id, fewer than 2 clients, or fewer than 1 round. |
| `whenAllSee(docs, id, timeoutMs?)`, `assertListed(docs, ids)` | The sample end, and the `listStickies` check after each round. A sample that waits more than 10 s fails. |
| `scaleGate(result, limitMs = 200)` | Returns `{ metric: "scaleLatencyP95Ms", pass, verdict, results }`. A mode fails when its p95 reaches the limit. |
| `renderScaleMarkdown(gate)` | The Markdown report with the mode, the sample count, p50, p95, max, and the verdict |
| `SCALE_CLIENTS`, `SCALE_ROUNDS`, `HOP_DELAY_MS`, `SCALE_P95_LIMIT_MS` | 20, 20, 50, and 200 |

`ci.perf.ts` runs the test against the sync server on port 1240 with `createTokenSource("alice")`. The Performance gate job fails when either p95 reaches 200 ms.

## Gate and reports

| Export | File | Contract |
|--------|------|----------|
| `compareToBaseline(current, baseline, tolerance = 0.1)` | `src/e2e/perf/gate.ts` | Returns `{ pass, results }`. A metric passes at a ratio of 1.10 or below. A metric over 1.10 also passes when its rise is within its floor: 0 ms for `frameTimeMs` and 1 ms for `syncLatencyMs`. It throws on an invalid baseline value. |
| `buildGpuReport`, `renderGpuMarkdown` | `src/e2e/perf/report.ts` | Pass needs a mean of 58 fps or more and a p95 frame interval of 20 ms or less in each phase. A software renderer fails the report. |
| `buildCiReport`, `renderCiMarkdown` | `src/e2e/perf/report.ts` | Lists `frameTimeMs` and `syncLatencyMs` with baseline, ratio, floor, and pass. It also shows the calibration time for information only. With the update flag it reports "BASELINE UPDATED". |
| `median`, `p95`, `meanFps`, `isSoftwareRenderer` | `src/e2e/perf/report.ts` | Pure helpers used by both reports |

## Baseline file

The CI suite reads `src/e2e/perf/baseline/ci-baseline.json` and fails with a named error when the file is missing, larger than 4,096 bytes, or invalid. The fields are in `data-contract.md`.
