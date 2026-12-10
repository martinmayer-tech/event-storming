# Changelog (0000015-same-runner-frame-time-gate, 10 DEC 2026)

**Feature:** Same-runner frame-time gate
**Version:** 0.11.0
**PR:** [#15](https://github.com/martinmayer-tech/event-storming/pull/15)

## What changed

- The Performance gate job checks out the base commit to `.perf-base`, then installs and builds it.
- `pnpm perf:ci` with `PERF_BASE_DIR` serves the base app on ports 1241 and 5181. It interleaves 9 head and 9 base frame runs.
- Frame time fails only when the head exceeds 110% of the base median and 110% of the stored baseline.
- The CI report shows the base median, the head median, and the paired ratio. With no base, it names the reason.
- The test realm allows the port 5181 redirect. ADR-0027 records the decision.

## Why

PR 5 failed the gate at a ratio of 1.158 with no code change, because its runner was slow. A rerun passed at 0.872.

## Deviations

- The backlog entry suggested keeping the stored baseline as a record only. The gate keeps it as a second condition, because the north star asks for a stored baseline.
- The design gained `eslint.config.js`, so local lint skips the base checkout.

## Validation results

- A local paired run gave a ratio of 1.000 and passed. A run with no base passed on the stored gate.
- The clean clone passed 772 tests and skipped 62. Lint and type checks pass.

## Skipped phases

None
