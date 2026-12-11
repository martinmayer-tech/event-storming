---
title: "ADR 0027: Same-runner frame-time gate"
summary: "The CI suite runs the base commit beside the PR head on one runner. Frame time fails only when both the paired and the stored comparison exceed 110%."
status: "accepted"
component: "e2e"
version: "0.11.0"
---
# ADR-0027 - Same-runner frame-time gate

**Feature:** 0000015-same-runner-frame-time-gate
**Component:** e2e
**Decided by:** agent
**Date:** 2026-12-10T21:46:01Z

## Context

ADR-0009 gates frame time against a value stored from one runner. Runner speed varies. PR 5 failed at a ratio of 1.158 with no code change, and a rerun passed at 0.872. ADR-0009 rejected a same-job base run because the north star asks for a stored baseline.

## Decision

- CI checks out the PR base commit, or the previous main commit on a push, to `.perf-base`. It installs that tree on its own.
- If the environment holds `PERF_BASE_DIR`, the CI config serves the base sync server on port 1241 and the base app on port 5181.
- The suite interleaves head and base runs in the order head, base, base, head. It repeats that pattern to reach 9 runs of each.
- The paired ratio is the head median divided by the base median.
- Frame time fails only when the paired ratio exceeds 1.10 and the stored ratio also exceeds 1.10. The stored baseline stays a gate condition, so the north-star rule still holds.
- If no base build exists or the base run throws, the gate uses the stored baseline only. The report names the reason.
- Sync latency keeps the stored-baseline gate from ADR-0009 and ADR-0010.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Paired ratio only, stored value as a record | Removes runner noise in full | Drops the stored baseline from the gate | Breaks the north-star rule on a stored baseline |
| Divide by a CPU calibration time | No second build | ADR-0009 measured more spread with it | Evidence shows it adds noise |
| Raise the tolerance to 20% | No code change | Misses real regressions between 10% and 20% | Breaks the north-star 10% rule |
| Base sync server shared with the head app | One fewer process | A protocol change in the PR breaks the base run | Each tree runs its own server |

## Consequences

**Positive:**
- A slow runner no longer fails a good build, because the base run slows too.
- A real regression still fails on both comparisons.

**Negative:**
- The Performance gate job grows by about 3 minutes.
- A slow drift below 10% per PR passes the paired check. Only the stored check catches it, on a fast runner.

## Related ADRs

- ADR-0009 - amends
- ADR-0010 - related-to

## Revision

**Date:** 2026-12-11
**Feature:** 0000022-performance-gate-time

ADR-0033 cuts the paired runs to 5 per side, in the same ABBA order. If a base run fails, the test adds head runs until the head side has 9.
