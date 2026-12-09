---
title: "Scope: E2E and Performance Suites"
summary: "What the e2e package covers in this feature."
status: "active"
version: "0.4.0"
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

## Out of Scope

- Unit tests of `canvas-web` and `board-model`. Those packages hold them.
- Deployment checks in the Compose stack. The CI job owns them and calls `persist-check.ts`.
- Storage tests against PostgreSQL. `sync-server` holds them.
- A MacBook run. The agent runs the GPU suite with software rendering only. The MacBook result stays unverified in this feature.

## Deferred

- Sync latency under injected delay (roadmap row 6).
