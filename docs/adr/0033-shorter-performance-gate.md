---
title: "ADR 0033: Shorter Performance gate"
summary: "The paired frame-time gate runs 5 scenarios per side, sync latency keeps its own 9 rounds, and Keycloak starts before the Playwright install."
status: "proposed"
component: "e2e"
version: "0.13.1"
---
# ADR-0033 - Shorter Performance gate

**Feature:** 0000022-performance-gate-time
**Component:** e2e
**Decided by:** agent
**Date:** 2026-12-11T03:18:30Z

## Context

ADR-0027 added 9 base runs beside the 9 head runs. The Performance gate job grew from 4 min 42 s to about 7 min. On PR #20 the frame-time test took 5.6 min, at about 19 s per scenario run. Per-run frame times spread about ±6%.

## Decision

- With a base build, the test runs 5 head and 5 base scenarios in ABBA order (`PAIRED_RUNS`).
- Sync latency takes 9 rounds of 20 samples after the scenarios, apart from them.
- If a base run fails, the head side tops up to 9 scenario runs. The stored-baseline gate then keeps the 9-run median of ADR-0009.
- Without a base build, the test runs 9 head scenarios as before.
- The job starts Keycloak in the background before the Playwright install, and waits for it before the tests.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Shorter pan phases | Fewer seconds per run | Changes the measured scenario and the stored baseline | Breaks comparison with past runs |
| Base runs in a parallel job | Halves wall time | A second runner has other hardware | Defeats ADR-0027 |
| 3 runs per side | Larger saving | Ratio noise near 4.5% against a 10% tolerance | Too close to the tolerance |

## Consequences

**Positive:**
- The frame-time test runs 10 scenarios instead of 18.

**Negative:**
- The paired ratio noise rises from about 2.7% to 3.5%.

## Related ADRs

- ADR-0009 - related-to
- ADR-0027 - amends
