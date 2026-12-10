---
title: "Scope: E2E and Performance Suites"
summary: "What the e2e package covers in this feature."
status: "active"
version: "0.7.0"
---
# Scope - E2E and Performance Suites

**Component:** e2e

## In Scope

- Playwright end-to-end tests for sync and for pan and zoom.
- The seed script for 2,000 stickies.
- The shared scenario of pan, zoom sweep, and zoomed-out pan.
- The GPU suite with its report, `pnpm perf:gpu`.
- The CI suite, its gate, its report, and the baseline file, `pnpm perf:ci`.
- The two-client export and import test, `json-exchange.spec.ts`.
- The `persist-check.ts` script for the Compose restart check.
- Sign-in helpers for browsers and Node clients, and the access spec `access.spec.ts` (row 5).
- Checks of the test realm and the Keycloak Compose service, `realm.test.ts`.
- The delay proxy and the 20-client latency test with its absolute 200 ms gate, `delayProxy.ts` and `scaleLatency.ts` (row 6).
- Browser tests for a cut link, link states, the local copy, and its clearing, `offline.spec.ts` (row 6).
- Browser tests for agent tokens, an agent edit over REST, and the `invalid-update` reload prompt, `agents.spec.ts` (row 7).

## Out of Scope

- Unit tests of `canvas-web` and `board-model`. Those packages hold them.
- Deployment checks in the Compose stack. The CI job owns them and calls `persist-check.ts`.
- Storage tests against PostgreSQL. `sync-server` holds them.
- Token, membership, and API tests with locally signed tokens. `sync-server` holds them, including every agent route and error code.
- A production identity provider. The suites use the test realm only.
- A MacBook run. The agent runs the GPU suite with software rendering only. The MacBook result stays unverified in this feature.

## Deferred

- Latency of the browser render path under delay. The frame-time gate covers rendering.
