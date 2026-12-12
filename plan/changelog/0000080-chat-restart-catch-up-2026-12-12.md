# Changelog (0000080-chat-restart-catch-up, 12 DEC 2026)

**Feature:** Chat restart catch-up
**Version:** 0.24.35 (canvas-web 0.24.28)
**PR:** [#82](https://github.com/martinmayer-tech/event-storming/pull/82). The north-star skill sets the link in its post-merge commit.

## What changed

- On a return to `connected`, the Chat catch-up lists near the view centre with no `after` cursor.
- After a server restart, the new run's low `seq` values meet the reset check of ADR-0076, so the panel drops the old rows.
- ADR-0096 records the decision.

## Why

After a restart, chat `seq` starts at 1 again. Once the new run passed the shown `seq`, the catch-up got only the higher messages. The panel missed the rest and kept the cleared rows.

## Deviations

- PR #81 ran `prettier --write` with no repo config, which rewrapped `HistoryPanel.tsx` and `history-panel.test.tsx`. This run restores their line style with the same tokens.
- The 0000054 and 0000076 chat tests now expect a request with no `after`.

## Validation results

- The clean clone passed 1166 tests and skipped 1. Playwright passed 40.
- The hunt probe with a real server showed only the new run after the change.

## Skipped phases

None.
