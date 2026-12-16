---
title: "ADR 0139: Canvas load test"
summary: "An on-demand command loads one canvas with people and agents and checks convergence."
status: "proposed"
component: "e2e"
version: "0.1.0"
---
# ADR-0139 - Canvas load test

**Feature:** 0000124-canvas-load-test
**Decided by:** agent
**Date:** 2026-12-16T00:50:30Z

## Context

The CI scale gate runs 20 people who only add stickies (ADR-0018). Nothing shows a larger room with agents beside people, or a canvas under edits, moves, and deletes. The eighth goal asks for a load test.

## Decision

- `pnpm perf:load` starts a memory sync server and runs `src/e2e/perf/load.ts`.
- People connect as Hocuspocus providers through the 50 ms delay proxy, all as `alice`, like the scale gate.
- The owner issues one token per agent. Agents write over REST, the path most agents use.
- Each round, every actor adds a sticky. Then people move and delete stickies while agents edit and delete theirs.
- The run fails unless every client and `GET /stickies` agree within 10 s. Latency goes in the report with the 200 ms target.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Raise the CI scale gate to 60 clients | Runs on every PR | Runner CPU decides the result | The gate would fail on load, not on code |
| Browser pages for people | Covers rendering | 50 pages need far more CPU than the runner has | Frame time has its own gate |
| A load tool such as k6 | Built for load | A new language and no Yjs client | The stack names TypeScript |

## Consequences

**Positive:**
- One command shows latency and convergence for a busy canvas.

**Negative:**
- The result depends on the host, so no CI gate uses it.
