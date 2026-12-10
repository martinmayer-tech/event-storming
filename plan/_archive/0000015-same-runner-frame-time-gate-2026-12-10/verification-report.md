---
title: "Verification Report - 0000015-same-runner-frame-time-gate"
summary: "Execution evidence for the same-runner frame-time gate."
---
# Verification Report - 0000015-same-runner-frame-time-gate

## Setup

- The agent started `dockerd` and Keycloak with `docker compose up -d --wait keycloak`, after the realm fix.
- The agent extracted `origin/main` (`c63437d`) to `.perf-base` with `git archive`, then installed and built it.
- Both runs used headless Chromium with SwiftShader in this cloud container.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: the paired gate fails only when both checks fail | CLI run plus unit tests | verified | `PERF_BASE_DIR=.perf-base pnpm perf:ci` ran 9 head and 9 base frame runs in ABBA order. Head median 0.2277 ms, base median 0.2278 ms, paired ratio 1.000. The suite exited 0. The pass and fail edges run in `src/e2e/perf/pairedGate.test.ts:8` to `:58`. |
| AC-2: the report shows the base median, the head median, and the paired ratio | Side effect: `src/e2e/perf-report/ci-report.md` after the paired run | verified | The report held the lines "Same-runner base median: 0.2278 ms", "Same-runner head median: 0.2277 ms", and "Paired ratio: 1.000 (pass)". |
| AC-3: with no base build, the stored gate runs as before | CLI run with `PERF_BASE_DIR` unset | verified | `CI=true pnpm perf:ci` exited 0 in 3.5 min. The report said "Same-runner comparison: none (no base build: PERF_BASE_DIR unset)". Frame time 0.3259 ms against the stored 0.8979 ms passed. |

## Not verified here

- The GitHub Actions steps that check out and build the base commit run only in CI. The PR run of the Performance gate verifies them.
- The fallback after a base run throws has unit coverage only, at `src/e2e/perf/pairedGate.test.ts:51` and `src/e2e/perf/report.test.ts:93`.
