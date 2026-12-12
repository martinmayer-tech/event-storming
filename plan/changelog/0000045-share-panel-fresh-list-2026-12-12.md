# Changelog (0000045-share-panel-fresh-list, 12 DEC 2026)

**Feature:** Share panel fresh list
**Version:** 0.24.3 (canvas-web 0.24.3)
**PR:** [#47](https://github.com/martinmayer-tech/event-storming/pull/47). The north-star skill sets the link in its post-merge commit.

## What changed

- Each open of the Share panel clears the old member list and shows "Loading members".
- The panel drops an access answer that arrives after a close or a newer request.
- ADR-0061 records the decision.

## Why

A reopen showed the old list for a moment. An owner could press **Remove** or **Withdraw** on a member who had already gone.

## Deviations

None.

## Validation results

- The clean clone passed 1056 tests and skipped 1. Playwright passed 40.
- In Chromium, the reopened panel showed "Loading members", then the fresh list without the withdrawn email.

## Skipped phases

None.
