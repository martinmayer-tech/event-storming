# Changelog (0000077-history-catch-up-upsert, 12 DEC 2026)

**Feature:** History catch-up upsert
**Version:** 0.24.32 (canvas-web 0.24.26)
**PR:** [#79](https://github.com/martinmayer-tech/event-storming/pull/79). The north-star skill sets the link in its post-merge commit.

## What changed

- The History catch-up replaces each known row with the server's version from the newest page.
- It adds each missed row and orders all rows by id, newest first, as the server does.
- ADR-0093 records the decision.

## Why

The server merges an actor's quick edits of one sticky into one entry (ADR-0023). If that merge happened during an outage, the catch-up skipped the known id. The row kept its old text.

## Deviations

- None.

## Validation results

- The clean clone passed 1159 tests and skipped 1. Playwright passed 40.
- A jsdom probe of the real panel showed the merged text after the catch-up.

## Skipped phases

None.
