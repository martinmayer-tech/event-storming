---
title: "Requirement: REQ-005 - CI performance gate"
summary: "CI fails a pull request when frame time or sync latency grows more than 10% over the committed baseline."
status: "active"
version: "0.3.0"
---
# Requirement: REQ-005 - CI performance gate

**Feature:** 0000003-infinite-canvas
**Source:** US-005
**Priority:** must-have

## User Story

As a maintainer, I see CI fail when frame time or sync latency grows over 10%, so that slow code never merges.

## Functional Requirements
- `pnpm perf:ci` runs the Playwright config `src/e2e/perf/ci.config.ts` in headless Chromium with software WebGL (SwiftShader).
- The run seeds 2,000 stickies with `src/e2e/perf/seed.ts` and plays the shared scenario `src/e2e/perf/scenario.ts` from REQ-004.
- Frame time is the median `canvas-render` duration across all phases of the scenario.
- Sync latency is the median over 20 samples. Each sample times a sticky added in client A until it appears in the list of client B. Two browser contexts share one canvas.
- The suite runs the scenario 5 times and takes the median of each metric.
- Before each run, the suite times a fixed CPU calibration workload in the page. It divides the frame time by that time to give the normalised frame time. Sync latency stays in milliseconds.
- The committed file `src/e2e/perf/baseline/ci-baseline.json` holds `{ normalisedFrameTime, syncLatencyMs, recordedAt, renderer, commit }`.
- The pure function `compareToBaseline(current, baseline, tolerance = 0.10)` in `src/e2e/perf/gate.ts` holds the gate logic.
- The gate fails when normalised frame time or sync latency exceeds 110% of its baseline value. At 110% or below it passes. A metric better than baseline passes.
- `pnpm perf:ci --update-baseline` or the env var `PERF_UPDATE_BASELINE=1` writes a new baseline file and skips the comparison. A maintainer commits the file after an intended change.
- Each run writes `src/e2e/perf-report/ci-report.json` and `src/e2e/perf-report/ci-report.md`. They list each metric with its baseline, the ratio, and pass or fail.
- The new CI job "Performance gate" in `.github/workflows/ci.yml` runs `pnpm perf:ci` on every pull request. It uploads the report as an artifact on every run, not only on failure.
- The e2e package gains a Vitest test script that covers `compareToBaseline`.

## Acceptance Criteria
- [ ] AC-1: Gate passes at 1.10x and fails at 1.11x
  - Given a baseline with normalisedFrameTime 0.5 and syncLatencyMs 100
  - When `compareToBaseline` receives current values at 1.10x the baseline for each metric in turn
  - Then each metric passes with a ratio of 1.10
  - And the same call at 1.11x fails that metric with a ratio of 1.11
  - And a current value at 0.8x the baseline passes
- [ ] AC-2: Run writes reports and exits 0 against a fresh baseline
  - Given a baseline file recorded by the same renderer on the same commit
  - When `pnpm perf:ci` runs the scenario 5 times with 2,000 stickies
  - Then the process exits 0
  - And `ci-report.json` and `ci-report.md` exist and list both metrics with baseline, ratio, and pass
- [ ] AC-3: Update flag writes the baseline
  - Given no baseline file exists
  - When `pnpm perf:ci --update-baseline` runs
  - Then `ci-baseline.json` holds all five fields `normalisedFrameTime`, `syncLatencyMs`, `recordedAt`, `renderer`, and `commit`
  - And the run exits 0 without comparing

## Dependencies
- REQ-004, which adds `src/e2e/perf/seed.ts` and the shared scenario `src/e2e/perf/scenario.ts`. The scenario collects rAF frame intervals and `canvas-render` performance measures for the pan, zoom sweep, and zoomed-out pan phases.

## Input Validation

- [ ] Input source: filesystem path `src/e2e/perf/baseline/ci-baseline.json`
- [ ] Allowed character pattern: the file parses as JSON with finite positive numbers in `normalisedFrameTime` and `syncLatencyMs`, and strings in the other three fields
- [ ] maximum length: 4,096 characters, the system rejects a larger file
- [ ] Failure behaviour: the run fails with a message that names the baseline file and the invalid field, and it exits non-zero
- [ ] Logging policy: sanitised value only in output, with no raw file content logged
