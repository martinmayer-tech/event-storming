# Changelog (0000052-stopped-canvas-edits, 12 DEC 2026)

**Feature:** Stopped canvas edits
**Version:** 0.24.7 (canvas-web 0.24.7)
**PR:** [#54](https://github.com/martinmayer-tech/event-storming/pull/54). The north-star skill sets the link in its post-merge commit.

## What changed

- A stopped canvas page uses the read-only layout. It drops **Add sticky**, **Edit**, **Move**, **Delete**, **Import JSON**, drag, and the undo key, and disables the phase select.
- **Export JSON**, the panels, and **Sign out** stay. No "View only" badge shows.
- ADR-0068 records the decision.

## Why

A failed sign-out leaves the page open after the session has destroyed its doc. Each edit on that page vanished without a sync or a save.

## Deviations

- The dependency graph cites ADR-0049 again in place of ADR-0053, a word-neutral edit for the docs ship check. This feature changes no dependency.

## Validation results

- The clean clone passed 1067 tests and skipped 1.
- Playwright passed 40. A browser check of a failed sign-out showed no edit control and a working export.

## Skipped phases

None.
