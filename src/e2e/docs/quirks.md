---
title: "Quirks: E2E and Performance Suites"
summary: "Unusual behaviour in the suites and the reasons for it."
status: "active"
version: "0.5.0"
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

## Effect on change

- Keep the CI gate on render time, not frame intervals, unless the headless cap changes.
- Keep the performance ports apart from the test ports.
- Keep `SYNC_STORAGE=memory` in each config that starts the sync server.
- Keep `OIDC_ISSUER` and `ALLOWED_ORIGINS` in each config that starts the sync server. Without them `src/main.ts` exits.
- Keep brute-force protection off in the test realm only. Never copy that setting to a shared realm.
