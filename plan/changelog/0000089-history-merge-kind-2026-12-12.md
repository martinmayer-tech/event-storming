# Changelog (0000089-history-merge-kind, 12 DEC 2026)

**Feature:** History merge kind
**Version:** 0.24.44 (sync-server 0.18.17)
**PR:** [#91](https://github.com/martinmayer-tech/event-storming/pull/91). The north-star skill sets the link in its post-merge commit.

## What changed

- A merged history entry now takes the later sticky kind, with the later time and excerpt.
- Both history stores set the kind. The merge writes the existing `sticky_kind` column, so no schema change applies.
- The contract, the manifest, and the living docs state the rule. ADR-0105 records it.

## Why

The contract says a merge takes the later time, kind, and excerpt. The stores kept the first kind, so an entry could show a kind the sticky no longer had.

## Deviations

- None.

## Validation results

- The clean clone passed 1186 tests and skipped 1. Playwright passed 40.
- A real-server probe changed sticky kinds within 5 s and read the history.

## Skipped phases

None.
