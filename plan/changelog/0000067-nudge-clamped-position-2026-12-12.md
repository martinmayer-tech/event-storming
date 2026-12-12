# Changelog (0000067-nudge-clamped-position, 12 DEC 2026)

**Feature:** Nudge clamped position
**Version:** 0.24.22 (canvas-web 0.24.22)
**PR:** [#69](https://github.com/martinmayer-tech/event-storming/pull/69). The north-star skill sets the link in its post-merge commit.

## What changed

- The page works out each move per axis. An axis the move leaves alone keeps its value.
- A clamp that would go against the move keeps the old value, so a far sticky never jumps against the key.
- The Move mode live region reads the position the nudge wrote.
- ADR-0083 records the decision.

## Why

At the range edge the live region named a place the sticky never reached. An older far sticky jumped against the key, and a far value on the other axis snapped to the edge.

## Deviations

- None.

## Validation results

- The clean clone passed 1130 tests and skipped 1. Playwright passed 40.
- A browser probe checked edge and far nudges on new and old code.

## Skipped phases

None.
