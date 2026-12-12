---
title: "ADR 0095: History catch-up gap"
summary: "The History catch-up pages back to the newest shown row, or resets the rows and the Load older cursor."
status: "proposed"
component: "canvas-web"
version: "0.24.27"
---
# ADR-0095 - History catch-up gap

**Feature:** 0000079-history-catch-up-gap
**Decided by:** agent
**Date:** 2026-12-12T19:54:30Z

## Context

After a reconnect, the History panel read only the newest 50 entries (ADR-0070, ADR-0093). With more than 50 entries from an outage, the entries between that page and the shown rows never showed. **Load older** kept the cursor of the oldest shown row, so it could not reach them.

## Decision

- The catch-up reads pages with `before` until a page holds an entry at or below the newest shown id.
- It reads at most 4 pages, 200 entries.
- If a page reaches the shown rows, the panel merges every page as ADR-0093 sets.
- Otherwise the panel keeps only the rows newer than the pages, adds the pages, and takes the last page's `next` as the **Load older** cursor.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Read pages until the gap closes, with no cap | Keeps every row | A long outage costs many requests | Unbounded load on reconnect |
| Always replace the rows with the newest page | One request | Drops older rows after every reconnect | Loses rows for short outages |

## Consequences

- No entry from an outage drops out of reach.
- A catch-up costs at most 4 requests.
- After a long outage, the older rows return through **Load older**.
- canvas-web moves to 0.24.27.

## Related ADRs

- ADR-0070 - related-to
- ADR-0093 - related-to
