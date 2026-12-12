# Changelog (0000075-fractional-coordinate-save, 12 DEC 2026)

**Feature:** Fractional coordinate save
**Version:** 0.24.30 (canvas-web 0.24.24)
**PR:** [#77](https://github.com/martinmayer-tech/event-storming/pull/77). The north-star skill sets the link in its post-merge commit.

## What changed

- The Edit form X and Y inputs take any number in range, fractions included.
- ADR-0091 records the decision.

## Why

A drag at most zoom levels commits a fractional position, and agents can set one too. The inputs had no `step`, so the browser blocked **Save** for such a sticky. A text edit to that sticky could not save.

## Deviations

- None.

## Validation results

- The clean clone passed 1150 tests and skipped 1. Playwright passed 40.
- A scratch browser spec dragged a sticky at 272% zoom and saved a text edit, on new and old code.

## Skipped phases

None.
