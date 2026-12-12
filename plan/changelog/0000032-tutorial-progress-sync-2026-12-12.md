# Changelog (0000032-tutorial-progress-sync, 12 DEC 2026)

**Feature:** Tutorial progress on the sync server
**Version:** 0.23.0
**PR:** [#33](https://github.com/martinmayer-tech/event-storming/pull/33). The north-star skill sets the link in its post-merge commit.

## What changed

- Migration 005 adds the `tutorial_progress` table, one row per person and canvas (M-008).
- `GET` and `PUT /api/v1/canvases/{canvasId}/tutorial-progress` read and write the caller's own record. Agents get 403.
- The page start pulls the server record into localStorage beside `openCanvas`, waiting at most 2 s.
- Each save writes localStorage, then sends the record to the server, one call at a time.
- A server failure leaves the browser copy working.
- ADR-0045 records the decision.

## Why

The fifth goal asks tutorial progress to follow the person to any browser.

## Deviations

- An oversized body gets 400 `body-too-large`, as on every other route, not 413.
- The test database reset in `src/sync-server/test/pg.ts` now drops the new table first.
- The browser test ran only after the client code landed, so no run observed its RED.

## Validation results

- Chromium: a fresh context resumed at "Read the history" with "Step complete".
- A non-member got 403. A bad record and a 300 KiB body got 400.
- With the progress route failing, a fresh context still worked and saved locally.
- The clean clone passed 1007 tests and skipped 1. Playwright passed 40 tests.

## Skipped phases

None.
