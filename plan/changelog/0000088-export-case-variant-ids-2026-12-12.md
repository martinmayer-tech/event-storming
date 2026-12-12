# Changelog (0000088-export-case-variant-ids, 12 DEC 2026)

**Feature:** Export case-variant ids
**Version:** 0.24.43 (board-model 0.16.4)
**PR:** [#90](https://github.com/martinmayer-tech/event-storming/pull/90). The north-star skill sets the link in its post-merge commit.

## What changed

- Export writes the first sticky per case-folded id, in `listStickies` order.
- A canvas that holds one sticky id in two cases now exports a file that imports again.
- The board-model contract and the living docs state the rule. ADR-0104 records it.

## Why

An import before ADR-0077 could store one id in two cases. Export wrote both, and import refused the file as a duplicate. ADR-0063 states that every export imports again.

## Deviations

- None.

## Validation results

- The clean clone passed 1184 tests and skipped 1. Playwright passed 40.
- A real-server probe exported a case-variant pair and imported the file.

## Skipped phases

None.
