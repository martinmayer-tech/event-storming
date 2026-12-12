# Changelog (0000079-history-catch-up-gap, 12 DEC 2026)

**Feature:** History catch-up gap
**Version:** 0.24.34 (canvas-web 0.24.27)
**PR:** [#81](https://github.com/martinmayer-tech/event-storming/pull/81). The north-star skill sets the link in its post-merge commit.

## What changed

- After a reconnect, the History catch-up reads older pages until one reaches the newest shown row, for at most 4 pages.
- If no page reaches it, the panel keeps only rows newer than the pages, and **Load older** continues from the last page.
- An empty panel reads one page and offers **Load older**.
- ADR-0095 records the decision.

## Why

The catch-up read only the newest 50 entries. After more than 50 changes in an outage, the entries between that page and the shown rows never showed. **Load older** could not reach them either.

## Deviations

- REQ-001 gained AC-3 for the empty panel during P2.

## Validation results

- The clean clone passed 1164 tests and skipped 1. Playwright passed 40.
- The hunt probe with a real server showed all 63 rows after the change, and 53 before it.

## Skipped phases

None.
