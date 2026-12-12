---
title: "Discovery - 0000077-history-catch-up-upsert"
summary: "Raw findings before the self-check for the history catch-up fix."
---
# Discovery - 0000077-history-catch-up-upsert

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000076 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #78 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.31`. canvas-web `0.24.25`.
- Hunt pass 4 ran a jsdom probe of `HistoryPanel` with a fake history client:
  - A push showed Bob's edit entry 6 as "Order pl".
  - During an outage, Bob's further edits within 5 s merged into entry 6, which then read "Order placed and paid".
  - After the reconnect catch-up, the row still read "Order pl".
- `catchUp` (`HistoryPanel.tsx:57`) adds only ids the panel lacks. It keeps a known row as it was, and sorts by `at`.
- The server merges an actor's edits of one sticky within 5 s into the same entry id, and changes its excerpt and time (ADR-0023, ADR-0088).
- The server orders a page by id, newest first. `appendPage` keeps that order.
- Tests: `canvas-web/test/history-panel.test.tsx` covers the catch-up of missed entries (ADR-0070).
- Constraining ADRs: ADR-0070 (catch-up), ADR-0028.
- Backlog: empty.
- Repo instructions: none.
