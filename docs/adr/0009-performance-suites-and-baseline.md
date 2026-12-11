---
title: "ADR 0009: Performance suites and baseline"
summary: "A GPU suite reports frame rate on a MacBook. A CI suite compares trimmed mean frame time and sync latency with a stored baseline."
status: "accepted"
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
- `pnpm perf:gpu` runs headed Chromium with GPU flags. It fails when any phase has a mean below 58 fps or a p95 frame interval above 20 ms. It also fails on a software renderer.
- `pnpm perf:ci` runs headless Chromium with SwiftShader. It runs the scenario 9 times and takes the median of each metric.
- `frameTimeMs` is the 10% trimmed mean of the `canvas-render` durations in one run, in milliseconds. The suite takes the median of `frameTimeMs` over 9 runs.
- The gate does not divide by a CPU calibration time. Division raised the run-to-run spread in every candidate. The report shows the calibration time for information only.
- `syncLatencyMs` is the median of all samples pooled across the 9 runs, 20 samples per run, in milliseconds. Each sample runs between two browser contexts.
- `src/e2e/perf/baseline/ci-baseline.json` holds the baseline. A metric fails the gate when it exceeds 110% of its baseline and rises by more than its noise floor. The floor is 0 ms for `frameTimeMs` and 1 ms for `syncLatencyMs`. Localhost sync latency varies by more than 10% between runs, so the sync floor absorbs that noise. `--update-baseline` writes a new file for a maintainer to commit.
- A CI job named "Performance gate" runs `pnpm perf:ci` on every pull request and uploads the report.

## Measurement

Measured in this session over 12 runs on headless Chromium with SwiftShader. Figures are the coefficient of variation, which is the spread between runs.

| Variant | Spread |
|---------|--------|
| Trimmed mean, one run | 8.5% |
| Median of 5 runs | 4.1% |
| Median of 7 runs | 3.3% |
| Median of 9 runs (resampled) | 2.8% |
| Calibrated variants, one run | 8.9% |
| Calibrated variants, median of 9 runs | 3.1% |

Sync latency on localhost is about 3 ms, with a spread of 17% per run. A 10% relative gate would fail on noise alone, so the gate adds a 1 ms floor to sync latency.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Measure base and head in the same CI job | Same runner for both | Doubles the job time, and the north star asks for a stored baseline | Breaks the stored-baseline rule |
| Plain median of render times | Clear to explain | The browser rounds measures to 0.1 ms, so every run gave exactly 0.1 ms | No signal to compare |
| Calibrated frame time (divide by a CPU loop) | Removes runner speed | Raised the spread in every candidate: 8.9% per run against 8.5% | Measurement shows calibration adds noise |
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
- The 9-run trimmed mean has a spread of about 2.8%, well inside the 10% gate.

**Negative:**
- The CI job adds a few minutes to each pull request. One `perf:ci` run takes about 3 minutes.
- A maintainer must update the baseline after an intended slowdown.
- Feature 0000006 adds 50 ms of injected delay per hop. After that change, the sync floor drops to 0 ms.

**Risks:**
- A baseline recorded in this session may not match a GitHub Actions runner. If the first CI run differs, the maintainer records the baseline from the CI report values.
- Sync latency keeps a spread of about 17% on localhost. The 1 ms floor carries that risk until feature 0000006 changes the setup.

## Related ADRs

- ADR-0004 - depends-on
- ADR-0008 - related-to

## Revision

- 2026-12-09, feature 0000014-ci-sync-metric: ADR-0010 amends this decision. It moves the sync latency samples from two browser contexts to two Node clients. The gate rule and both floors stay as they are.

## Revision

- 2026-12-10, feature 0000015-same-runner-frame-time-gate: ADR-0027 amends this decision. Frame time also needs a same-runner ratio above 1.10 against the base commit to fail. The stored baseline stays a gate condition.

## Revision

**Date:** 2026-12-11
**Feature:** 0000022-performance-gate-time

ADR-0033 keeps 9 sync rounds of 20 samples. With a base build, `frameTimeMs` takes the median of 5 head runs. Without one, it takes the median of 9.
