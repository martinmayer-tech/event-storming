# Changelog (0000054-panel-catch-up-after-reconnect, 12 DEC 2026)

**Feature:** Panel catch-up after reconnect
**Version:** 0.24.9 (canvas-web 0.24.9)
**PR:** [#56](https://github.com/martinmayer-tech/event-storming/pull/56). The north-star skill sets the link in its post-merge commit.

## What changed

- The Chat and History panels take an optional `onStatus` prop. `CanvasPage` passes the session's status listener to both.
- While open, the Chat panel lists chat near the view centre on each return to `connected`. It asks only for messages after its highest `seq` and adds each missed one in order.
- While open, the History panel reads the newest 50 entries on each return to `connected`. It adds each missed entry and keeps the rows newest first. **Load older** keeps its cursor.
- ADR-0070 records the decision.

## Why

The panels learn of new rows only through pushes. A push sent while the canvas link was down never arrived. An open panel then missed those rows until someone closed and opened it again.

## Deviations

- The architecture overview row now reads "undo" for "delete undo" and cites ADR-0068 alone for sign-out. The row sits at its word limit. The dependency graph still cites ADR-0066 for sign-out.

## Validation results

- The clean clone passed 1073 tests and skipped 1. Playwright passed 40.
- A browser check cut one link, then sent chat and added a sticky. The old code missed the chat message. The new code caught up within 1,826 ms of the restore.

## Skipped phases

None.
