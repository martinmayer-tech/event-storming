---
title: "ADR 0009: Performance suites and baseline"
summary: "A GPU suite reports frame rate on a MacBook. A CI suite compares normalised frame time and sync latency with a stored baseline."
status: "proposed"
component: "e2e"
version: "0.3.0"
---
# ADR-0009 - Performance suites and baseline

**Feature:** 0000003-infinite-canvas
**Component:** e2e
**Decided by:** agent
**Date:** 2026-12-09T03:24:30Z

## Context

The north star asks for two suites. One runs on a MacBook with real GPU rendering and writes a report. The other runs in CI with software rendering. It fails when frame time or sync latency regresses more than 10% from a stored baseline. CI runners vary in speed from run to run.

## Decision

- A Node script seeds a canvas with 2,000 stickies through a Hocuspocus provider and `board-model`. The app gains no seeding hook.
- Both suites share one Playwright scenario: a pan at 100%, a zoom sweep from 100% to 10% and back, and a pan at 25%. Real wheel input drives each phase.
- `pnpm perf:gpu` runs headed Chromium with GPU flags. It fails when any phase drops below a mean of 58 fps or a p95 frame interval above 20 ms. It also fails on a software renderer.
- `pnpm perf:ci` runs headless Chromium with SwiftShader. It takes the median of 5 runs.
- The CI suite divides the median `canvas-render` time by an in-page CPU calibration time. The baseline stores this normalised frame time.
- Sync latency is the median of 20 samples between two browser contexts, in milliseconds.
- `src/e2e/perf/baseline/ci-baseline.json` holds the baseline. A metric above 110% of its baseline fails the gate. `--update-baseline` writes a new file for a maintainer to commit.
- A CI job named "Performance gate" runs `pnpm perf:ci` on every pull request and uploads the report.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Measure base and head in the same CI job | Same runner for both | Doubles the job time, and the north star asks for a stored baseline | Breaks the stored-baseline rule |
| Raw frame time with no calibration | Plain numbers | Runner speed changes the result by more than 10% | Gives false failures |
| rAF frame interval as the CI metric | Matches what users see | Headless Chromium caps it at the display rate | Hides regressions under 16.7 ms |
| Chrome trace events | Full detail | Large traces and complex parsing | The `canvas-render` measure answers the question |

## Affected Components

| Component | Impact |
|-----------|--------|
| e2e | Adds the seed script, both suites, the gate, and the baseline |
| canvas-web | Records `canvas-render` measures with `?perf=1` (ADR-0008) |
| CI | Adds the "Performance gate" job |

## Consequences

**Positive:**
- Every pull request shows frame time and sync latency against the baseline.
- The GPU suite gives a maintainer one command and a report.

**Negative:**
- The CI job adds a few minutes to each pull request.
- A maintainer must update the baseline after an intended slowdown.

**Risks:**
- Calibration may not remove enough runner noise. If the gate flakes, the suite raises its repeat count first.

## Related ADRs

- ADR-0004 - depends-on
- ADR-0008 - related-to
