# Changelog (0000131-history-catch-up-after-failure, 18 DEC 2026)

**Feature:** History catch-up after a failed load
**Version:** 0.24.83
**PR:** [#132](https://github.com/martinmayer-tech/event-storming/pull/132). The north-star skill sets the link in its post-merge commit.

## What changed

- A History catch-up that succeeds sets the panel to ready, so the alert clears and **Load older** shows (ADR-0146).
- `src/canvas-web/test/history-panel.test.tsx` covers a failed first load and a reconnect.

## Why

The ninth-goal code review found rows under a stale "History is unavailable" alert, with no way to page further.

## Deviations

None.

## Validation results

- Clean-clone full suite: 1,185 passed, 0 failed.
- The review probe now passes. A browser run is not-verifiable.

## Skipped phases

None
