# Changelog (0000062-undo-delete-one-step, 12 DEC 2026)

**Feature:** Undo delete one step
**Version:** 0.24.17 (canvas-web 0.24.17)
**PR:** [#64](https://github.com/martinmayer-tech/event-storming/pull/64). The north-star skill sets the link in its post-merge commit.

## What changed

- Each page delete stores its sticky id in the meta of its undo stack item.
- Each undo reads the id from the stack item that Yjs applied, and the parallel id list goes.
- ADR-0078 records the decision.

## Why

Yjs skips a stack item whose undo changes nothing, such as a delete whose sticky came back by import. One undo then popped two items. The page restored one sticky but announced and focused another, and every later undo stayed out of step.

## Deviations

None.

## Validation results

- The clean clone passed 1111 tests and skipped 1. Playwright passed 40.
- In a browser probe, the new code named the restored sticky after an import. The old code named the imported one.

## Skipped phases

None.
