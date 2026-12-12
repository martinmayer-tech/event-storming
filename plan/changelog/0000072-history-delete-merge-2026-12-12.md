# Changelog (0000072-history-delete-merge, 12 DEC 2026)

**Feature:** History delete merge
**Version:** 0.24.27 (sync-server 0.18.11)
**PR:** [#74](https://github.com/martinmayer-tech/event-storming/pull/74). The north-star skill sets the link in its post-merge commit.

## What changed

- The history recorder never merges an edit into a `delete` entry. The edit becomes a new `update` entry.
- A merge keeps the action of the entry it joins.
- ADR-0088 records the decision.

## Why

The recorder merged an edit into the same actor's latest entry for a sticky within 5 s. If that entry was a delete, a later edit rewrote the delete. The delete then showed text it never held and a later time. History lost the edit.

## Deviations

- None.

## Validation results

- The clean clone passed 1145 tests and skipped 1. Playwright passed 40.
- A history probe on new and old code checked a delete, a re-import, and an edit within 5 s.

## Skipped phases

None.
