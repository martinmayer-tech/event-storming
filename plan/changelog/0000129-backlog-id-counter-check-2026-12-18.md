# Changelog (0000129-backlog-id-counter-check, 18 DEC 2026)

**Feature:** Backlog id counter check
**Version:** 0.24.81
**PR:** [#130](https://github.com/martinmayer-tech/event-storming/pull/130). The north-star skill sets the link in its post-merge commit.

## What changed

- `reserve-id.mjs` reserves above the highest id in use when the counter reads at or below it, and notes it on stderr (ADR-0144).
- The scan now reads feature ids from `plan/roadmap.md` rows.

## Why

On 2026-12-16 the counter read 0000043 while shipped ids reached 0000127. A reservation could return a spent id.

## Deviations

None.

## Validation results

- Pack suite: 204 passed, 0 failed. Clean-clone full suite: 1,183 passed, 0 failed.
- Security review: one low finding, mitigated.

## Skipped phases

None
