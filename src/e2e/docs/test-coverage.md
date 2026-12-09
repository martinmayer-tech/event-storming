---
title: "Test Coverage: E2E and Performance Suites"
summary: "The tests that the e2e package holds and what each one covers."
status: "active"
version: "0.4.0"
---
# Test Coverage - E2E and Performance Suites

**Component:** e2e

## Vitest (`pnpm test`)

| File | Tests | Covers |
|------|-------|--------|
| `src/e2e/perf/seed.test.ts` | 2 | Seeds 2,000 stickies with 250 of each kind, and rejects invalid options with a `RangeError` |
| `src/e2e/perf/gate.test.ts` | 3 | Passes at 1.10x, fails at 1.11x, passes at 0.8x, and rejects a bad baseline. The 1 ms sync floor absorbs a small rise. A floor of 0 gates on the ratio alone. |
| `src/e2e/perf/syncLatency.test.ts` | 3 | Returns one finite latency per sample between two Node clients, and rejects a bad sample count or canvas id with a `RangeError` |
| `src/e2e/perf/report.test.ts` | 5 | Median, trimmed mean, p95, mean fps, and a software renderer that fails the report |

## Playwright end-to-end (`pnpm test:e2e`)

| File | Tests | Covers |
|------|-------|--------|
| `src/e2e/tests/two-clients.spec.ts` | 1 | A sticky reaches the other client in both directions |
| `src/e2e/tests/shared-changes.spec.ts` | 5 | A kind, an edit, a move, and a delete reach the other client. A concurrent delete and edit converge. |
| `src/e2e/tests/json-exchange.spec.ts` | 1 | REQ-003 and REQ-004: a client exports a canvas as `{canvasId}.json` and the file holds the stickies. A second canvas imports that file with two clients on it, and both see the stickies. A repeat import adds 0 and skips 2. An invalid file shows an alert. |
| `src/e2e/tests/pan-zoom.spec.ts` | 4 | Wheel pan and zoom, drag pan on empty canvas but not on a sticky, and the render measure with and without `?perf=1` |

## Restart check (CI Compose job)

`src/e2e/scripts/persist-check.ts` has no test file. The CI Compose job runs `write`, restarts the sync server, then runs `read`. The job covers REQ-001 across a restart of the real stack.

## Performance suites (not run by `pnpm test:e2e`)

| File | Tests | Covers |
|------|-------|--------|
| `src/e2e/perf/gpu.perf.ts` | 1 | `pnpm perf:gpu`: three phases and the report verdict |
| `src/e2e/perf/ci.perf.ts` | 1 | `pnpm perf:ci`: nine runs, the gate, and the report |

The performance suites check frame time against a threshold, so they have no separate unit tests for the frame figures. The report helpers have Vitest coverage.
