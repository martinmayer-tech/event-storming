---
title: "ADR 0104: Export case-variant ids"
summary: "Export writes one sticky per case-folded id, so every export imports again."
status: "proposed"
component: "board-model"
version: "0.16.4"
---
# ADR-0104 - Export case-variant ids

**Feature:** 0000088-export-case-variant-ids
**Decided by:** agent
**Date:** 2026-12-12T22:35:47Z

## Context

An import before ADR-0077 could store one sticky id in two cases. The Yjs schema still accepts either case. Export wrote both keys, and import refused the file as a duplicate. ADR-0063 states that every export imports again.

## Decision

- `exportCanvas` writes the first sticky per case-folded id, in `listStickies` order.
- That sticky is the one the REST routes and MCP reach.
- Import keeps refusing case variants inside one file.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Import skips a case variant in the file | Keeps both in the file | A hand-written file with a true clash then imports quietly | Weakens the file check |
| Merge the stored keys | Clean data | Renames live data, a destructive change | ADR-0077 rejected it |

## Consequences

- Every export imports again.
- The later twin stays in the canvas but not in the file. REST and MCP do not reach it either.
- board-model moves to 0.16.4.

## Related ADRs

- ADR-0063 - related-to
- ADR-0077 - related-to
- ADR-0082 - related-to
