---
title: "Quirks: E2E and Performance Suites"
summary: "Unusual behaviour in the suites and the reasons for it."
status: "active"
version: "0.3.0"
---
# Quirks - E2E and Performance Suites

**Component:** e2e

## Quirks

| ID | Quirk | Reason | Where |
|----|-------|--------|-------|
| Q-1 | Headless frame intervals stop at the 16.7 ms display cap, so the CI gate uses the `canvas-render` time | A 10% regression under 16.7 ms does not show in frame intervals (ADR-0009) | `src/e2e/perf/ci.perf.ts` |
| Q-2 | The performance suites serve the production build on ports 1240 and 5180 | They never clash with the test ports 1234 and 5173 | `src/e2e/perf/*.config.ts` |
| Q-3 | The sync latency suite times two contexts on one host clock | Both pages use `performance.timeOrigin`, so the two epoch times compare directly | `src/e2e/perf/scenario.ts`, `measureSyncLatency` |

## Effect on change

- Keep the CI gate on render time, not frame intervals, unless the headless cap changes.
- Keep the performance ports apart from the test ports.
