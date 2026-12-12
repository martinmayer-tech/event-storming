# Changelog (0000059-canvas-web-coverage-counts, 12 DEC 2026)

**Feature:** Coverage counts
**Version:** 0.24.14 (e2e 0.24.2)
**PR:** [#61](https://github.com/martinmayer-tech/event-storming/pull/61). The north-star skill sets the link in its post-merge commit.

## What changed

- canvas-web: Unit reads 343, so the split makes the 347 total.
- board-model: Unit reads 250, so the split makes the 250 total.
- sync-server: Integration reads 244, so the split makes the 335 total. Every case outside the unit list counts as integration.
- e2e: `pairedGate.test.ts` gains a row of 11, `report.test.ts` reads 8, and the Vitest total reads 60. The Playwright total reads 40.
- A new e2e test, `repo/coverage-counts.test.ts`, checks every coverage doc. It fails when the rows disagree with their total, or when a test file has no row.
- ADR-0075 records the decision.

## Why

The roadmap row named canvas-web. Discovery found that four of the five coverage docs had drifted. No check compared a total with its rows.

## Deviations

- The scope grew from canvas-web to four docs and a guard test. The build log records the change at P0.

## Validation results

- The clean clone passed 1102 tests and skipped 1. Playwright passed 40.
- The guard failed on the old docs with 6 problems and passed on the new docs.

## Skipped phases

None.
