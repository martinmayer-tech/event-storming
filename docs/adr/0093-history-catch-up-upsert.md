---
title: "ADR 0093: History catch-up upsert"
summary: "The History catch-up takes the server version of each entry in the page, in id order."
status: "proposed"
component: "canvas-web"
version: "0.24.26"
---
# ADR-0093 - History catch-up upsert

**Feature:** 0000077-history-catch-up-upsert
**Decided by:** agent
**Date:** 2026-12-12T19:18:53Z

## Context

After a reconnect, the History panel reads the newest page (ADR-0070). It added only the ids it lacked and sorted by time. The server merges an actor's edits of one sticky within 5 s into one entry id, and changes its excerpt and time (ADR-0028). An entry merged during an outage kept its old text in the panel.

## Decision

- The catch-up replaces each known row that the page holds with the page's version.
- It adds each missed row.
- It orders all rows by id, newest first, as the server does.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Replace all rows with the newest page | One line | Drops rows the person loaded with **Load older** | Loses the older pages |
| Keep the time sort | No order change | Differs from the server and from the older-page append | Rows can jump when a merge moves a time |

## Consequences

- A row merged during an outage shows its current text and time.
- Rows follow the server's order.
- canvas-web moves to 0.24.26.

## Related ADRs

- ADR-0070 - related-to
- ADR-0028 - related-to
