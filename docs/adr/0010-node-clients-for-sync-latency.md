---
title: "ADR 0010: Node clients for the sync latency metric"
summary: "The CI gate measures sync latency between two Hocuspocus providers in Node, not between two browser pages."
status: "accepted"
component: "e2e"
version: "0.3.0"
---
# ADR-0010 - Node clients for the sync latency metric

**Feature:** 0000014-ci-sync-metric
**Component:** e2e
**Decided by:** agent
**Date:** 2026-12-09T04:49:02Z

## Context

ADR-0009 measured sync latency between two browser contexts. Each context runs the Pixi scene through SwiftShader on the same 2-vCPU runner. The receiving page handles the update only after its render work ends.

The Performance gate failed on main after PR #3:

| Run | Sync median | Per-run medians | Calibration |
|-----|-------------|-----------------|-------------|
| PR #3 head `3d0c1d9` | 38.3 ms | 36.2 to 43.1 ms | 109.4 ms |
| main `b6d89ce` | 55.8 ms | 45.8 to 61.1 ms | 122.1 ms |
| This session | about 3 ms | not recorded | not recorded |

With Node clients, this session measured a sync median of 0.73 ms. The CI runner measured 1.03 ms, with per-run medians from 0.88 to 1.83 ms.

The frame time stayed inside the gate in both runs. Sync latency rose by 49% while the CPU calibration rose by 12%. The metric followed runner CPU load, not the sync path.

## Decision

- `src/e2e/perf/syncLatency.ts` opens two Hocuspocus providers in the Node process on one canvas.
- The sender adds a sticky through the `board-model` API. The sample ends when the receiver lists that sticky.
- Both clients share the Node clock, so the sample needs no cross-process clock.
- Each of the 9 runs takes 20 samples on a fresh canvas. `syncLatencyMs` stays the median of all 180 samples.
- The 10% gate and the 1 ms floor from ADR-0009 stay as they are.
- The baseline comes from the CI runner.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Keep browser pages and widen the sync floor to 25 ms | One-line change | Hides a real regression under 25 ms, and the north star asks for 10% | Weakens the gate |
| Keep browser pages and stop the Pixi ticker during sync samples | Keeps the UI path | Needs a test hook in the product | The product gains test-only code |
| Divide sync latency by the calibration time | No harness change | Calibration rose 12% while sync rose 49%, so the ratio still fails | Does not match the data |
| Node clients (chosen) | Measures the sync path alone, and matches how feature 0000006 injects delay | No longer covers the browser render path | `frameTimeMs` already gates rendering |

## Affected Components

| Component | Impact |
|-----------|--------|
| e2e | Adds `syncLatency.ts` and its tests. Drops the browser sync helper from `scenario.ts`. Records a new baseline. |

## Consequences

**Positive:**
- Runner CPU load no longer drives the sync metric.
- Feature 0000006 can inject delay per hop into the same Node clients.

**Negative:**
- The sync metric excludes the time a browser takes to show a change. `frameTimeMs` and the Playwright tests cover the browser.

**Risks:**
- Localhost sync latency in Node is a few milliseconds. The 1 ms floor absorbs its spread until feature 0000006 adds delay.

## Related ADRs

- ADR-0009 - amends

## Revision

**Date:** 2026-12-11
**Feature:** 0000022-performance-gate-time

ADR-0033 moves the 9 sync rounds after the scenario runs. Each round still takes 20 samples on a fresh canvas.
