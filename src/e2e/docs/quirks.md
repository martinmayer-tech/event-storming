---
title: "Quirks: E2E and Performance Suites"
summary: "Unusual behaviour in the suites and the reasons for it."
status: "active"
version: "0.6.0"
---
# Quirks - E2E and Performance Suites

**Component:** e2e

## Quirks

| ID | Quirk | Reason | Where |
|----|-------|--------|-------|
| Q-1 | Headless frame intervals stop at the 16.7 ms display cap, so the CI gate uses the `canvas-render` time | A 10% regression under 16.7 ms does not show in frame intervals (ADR-0009) | `src/e2e/perf/ci.perf.ts` |
| Q-2 | The performance suites serve the production build on ports 1240 and 5180 | They never clash with the test ports 1234 and 5173 | `src/e2e/perf/*.config.ts` |
| Q-3 | The sync latency suite runs both clients in the Node process, not in browser pages | Browser pages wait behind software rendering, so their latency followed runner CPU load (ADR-0010) | `src/e2e/perf/syncLatency.ts` |
| Q-4 | The three Playwright configs start the sync server with `SYNC_STORAGE=memory` | `src/main.ts` exits without `DATABASE_URL`, and the browser suites need no database (ADR-0011) | `src/e2e/playwright.config.ts`, `src/e2e/perf/*.config.ts` |
| Q-5 | The test realm turns brute-force protection off | The tests sign one user in many times a second, and Keycloak would lock the account | `deploy/keycloak/eventstorming-realm.json`, `src/e2e/auth/realm.test.ts` |
| Q-6 | The Playwright test timeout is 60 s | Each test signs in through the Keycloak page first, once per browser context | `src/e2e/playwright.config.ts` |
| Q-7 | `signIn` skips the Keycloak form when the context already holds a Keycloak session | A second page in one context lands straight on the canvas | `src/e2e/auth/signIn.ts` |
| Q-8 | The configs set `OIDC_ISSUER` to `localhost:8080` and `OIDC_JWKS_URL` to `127.0.0.1:8080` | `KC_HOSTNAME` fixes the token issuer at `localhost:8080`. The key set address only needs to reach Keycloak, so it uses the loopback address the other URLs use. | `src/e2e/playwright.config.ts`, `src/e2e/perf/*.config.ts` |
| Q-9 | Every spec and both performance suites sign in as `alice` | `alice` owns each canvas a test claims. `access.spec.ts` adds `bob` and `carol` as other members. | `src/e2e/tests`, `src/e2e/perf/scenario.ts`, `src/e2e/perf/ci.perf.ts` |
| Q-10 | `createTokenSource` renews a token 30 s before it expires | A long performance run outlives one token | `src/e2e/auth/tokens.ts` |
| Q-11 | A latency sample ends when the sticky's entry appears in the `stickies` map of every other client, not on a `listStickies` call. `assertListed` checks `listStickies` on every client after each round, outside the timed path. | `listStickies` reads that map, so the entry marks the moment the sticky lists. A full `listStickies` call on each update would cost time per sticky and inflate the samples. | `src/e2e/perf/scaleLatency.ts`, `holds`, `assertListed` |
| Q-12 | The 200 ms latency gate is absolute and sits beside the 10% baseline gate. `scaleLatencyP95Ms` never enters the baseline file. | 10% of about 108 ms lies inside the run-to-run spread above the 100 ms floor, and the north star fixes 200 ms (ADR-0018) | `src/e2e/perf/ci.perf.ts`, `scaleGate` |
| Q-13 | A hop is one direction of one client socket, so a change between two clients crosses two hops and takes at least 100 ms | The delay proxy holds each chunk for 50 ms in each direction | `src/e2e/perf/delayProxy.ts` |
| Q-14 | `offline.spec.ts` cuts the sync link with `routeWebSocket` on the sync server address only | Keycloak and the page server stay reachable, so a page still reloads and signs in during the cut. During the cut each new socket closes before it opens, as a refused connect does. Each browser context holds its own route. `context.setOffline(true)` would stall the open socket until the 10 s dead-link timeout, and it would also block the Vite page server. | `src/e2e/tests/offline.spec.ts`, `SyncLink` |
| Q-15 | `offline.spec.ts` waits on `localCopyState` before it cuts the link | The page creates the local copy first and writes the role and state later. A cut before those writes loses them on a slow runner (0000016). | `src/e2e/tests/offline.spec.ts` |
| Q-16 | `a11y.spec.ts` never scans the Keycloak sign-in page | The identity provider serves that page, and this repo does not own it | `src/e2e/tests/a11y.spec.ts` |
| Q-17 | The CI suite drives the base commit's app with the head commit's scenario code | Only the head commit holds the paired-gate code. If a PR changes the perf hooks, the base run breaks. The gate then falls back to the stored baseline and names the reason (ADR-0027). | `src/e2e/perf/ci.perf.ts`, `.github/workflows/ci.yml` |
| Q-18 | `chat.spec.ts` and `voice.spec.ts` wait for **Reset view** to turn on before the far browser pans | The Canvas view drops pan keys until the PixiJS scene starts, and **Add sticky** shows before that (ADR-0067) | `src/e2e/tests/chat.spec.ts`, `src/e2e/tests/voice.spec.ts` |
| Q-19 | Only the `chromium` project sets the fake media flags, and the two voice tests skip in Firefox and WebKit | Neither engine offers a Playwright fake microphone that sends a test tone (ADR-0137) | `src/e2e/playwright.config.ts`, `src/e2e/tests/voice.spec.ts`, `src/e2e/tests/tutorial.spec.ts` |
| Q-20 | The offline browser-event test cuts the sync link as well as calling `setOffline` | Only Chromium closes open sockets on `setOffline` (ADR-0137) | `src/e2e/tests/offline.spec.ts` |
| Q-21 | The pan test waits for a still canvas before each drag | Firefox can shift the page by a pixel after `scrollIntoView` (ADR-0137) | `src/e2e/tests/pan-zoom.spec.ts` |
| Q-22 | `tabTo` in the keyboard test presses Shift+Tab for a control earlier in page order | Headless Firefox never wraps Tab from the last control to the first (ADR-0138) | `src/e2e/tests/keyboard.spec.ts` |
| Q-23 | The rehearsal trusts the authority of its own proxy by a key hash, and maps `*.rehearsal.test` to `127.0.0.1` in the browser | It needs no change to the host file or to the trust store of the machine (ADR-0164) | `src/e2e/rehearsal/stack.ts` |
| Q-24 | The rehearsal forces `iceTransportPolicy: "relay"` in the page | Two browsers on one machine would otherwise link directly and never test coturn | `src/e2e/rehearsal/public.rehearsal.ts` |
| Q-25 | On a Mac, the first voice test can fail at **Join voice** | macOS can ask whether the terminal may use the microphone, and Chromium waits for the answer. The tests use a fake microphone. Run the test again afterwards | `src/e2e/voice/panel.ts` |

## Effect on change

- Keep the CI gate on render time, not frame intervals, unless the headless cap changes.
- Keep the performance ports apart from the test ports.
- Keep `SYNC_STORAGE=memory` in each config that starts the sync server.
- Keep `OIDC_ISSUER` and `ALLOWED_ORIGINS` in each config that starts the sync server. Without them `src/main.ts` exits.
- Keep brute-force protection off in the test realm only. Never copy that setting to a shared realm.
- Keep the latency sample oracle on the map entry, and keep the `listStickies` check after each round.
- Keep the `localCopyState` wait before each cut in `offline.spec.ts`. The database alone does not prove the copy holds its data.
- Keep the **Reset view** wait before the far browser pans in both proximity specs.
