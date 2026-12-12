# Changelog (0000060-chat-seq-reset-after-restart, 12 DEC 2026)

**Feature:** Chat after a server restart
**Version:** 0.24.15 (canvas-web 0.24.15)
**PR:** [#62](https://github.com/martinmayer-tech/event-storming/pull/62). The north-star skill sets the link in its post-merge commit.

## What changed

- The Chat panel spots a sync server restart from the messages it reads.
  - A message that reuses a shown `seq` with another time or sender marks a reset.
  - So does a message with a lower `seq` and a later time than the newest row.
- A list page from the new run replaces the shown rows.
- A push or a sent message from the new run shows alone, and the panel lists chat again.
- ADR-0076 records the decision.

## Why

The sync server keeps chat in memory, so a restart starts `seq` at 1 again. An open panel dropped each new message whose number it already showed, and kept rows the server no longer held.

## Deviations

- The design gained `src/e2e/tests-verify/` for the P3 browser check, after the scope hook blocked it.

## Validation results

- The clean clone passed 1106 tests and skipped 1. Playwright passed 40.
- Across a real sync server restart, the old code kept 3 stale rows and dropped the new message. The new code showed the new message alone.

## Skipped phases

None.
