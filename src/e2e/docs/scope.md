---
title: "Scope: E2E and Performance Suites"
summary: "What the e2e package covers in this feature."
status: "active"
version: "0.3.0"
---
# Scope - E2E and Performance Suites

**Component:** e2e

## In Scope

- Playwright end-to-end tests for sync and for pan and zoom.
- The seed script for 2,000 stickies.
- The shared scenario of pan, zoom sweep, and zoomed-out pan.
- The GPU suite with its report, `pnpm perf:gpu`.
- The CI suite, its gate, its report, and the baseline file, `pnpm perf:ci`.

## Out of Scope

- Unit tests of `canvas-web` and `board-model`. Those packages hold them.
- Deployment checks in the Compose stack.
- A MacBook run. The agent runs the GPU suite with software rendering only. The MacBook result stays unverified in this feature.

## Deferred

- Sync latency under injected delay (roadmap row 6).
