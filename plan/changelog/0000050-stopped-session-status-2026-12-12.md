# Changelog (0000050-stopped-session-status, 12 DEC 2026)

**Feature:** Stopped session status
**Version:** 0.24.6 (canvas-web 0.24.6)
**PR:** [#52](https://github.com/martinmayer-tech/event-storming/pull/52). The north-star skill sets the link in its post-merge commit.

## What changed

- A canvas session gains the link state `stopped`. Sign-out sets it when it stops the session.
- The status line then reads "Not syncing", and a late provider event never changes it.
- ADR-0066 records the decision.

## Why

After a failed sign-out, the status line still read "Connected" on a canvas that no longer synced.

## Deviations

- New roadmap row 0000052 covers the edit controls that stay active on a stopped canvas.

## Validation results

- The clean clone passed 1066 tests and skipped 1. Playwright passed 40.
- In Chromium, a failed sign-out showed "Not syncing" beside the alert.

## Skipped phases

None.
