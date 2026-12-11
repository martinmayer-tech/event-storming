# Changelog (0000022-performance-gate-time, 11 DEC 2026)

**Feature:** Faster Performance gate
**Version:** 0.13.1
**PR:** [#21](https://github.com/martinmayer-tech/event-storming/pull/21)

## What changed

- With a base build, the frame-time test runs 5 head and 5 base scenarios, down from 9 each.
- Sync latency takes 9 rounds of 20 samples after the scenarios.
- If a base run fails, the head side tops up to 9 runs for the stored gate.
- The CI job starts Keycloak in the background before the Playwright install.
- ADR-0033 records the decision. ADR-0009, ADR-0010, and ADR-0027 gain revisions.

## Why

Since 0000015 the Performance gate took about 7 minutes per PR, against 4 min 42 s before.

## Deviations

None.

## Validation results

- Local paired run: 216 s for `perf:ci`, against 389 s on PR #20. Paired ratio 1.036.
- A forced base failure topped the head side up to 9 runs.
- The clean clone passed 846 tests and skipped 1.

## Skipped phases

None
