---
title: "ADR 0112: Export sticky cap"
summary: "The canvas file parser drops its 10,000 sticky cap, so an export of any size under the file cap imports again."
status: "proposed"
component: "board-model"
version: "0.16.6"
---
# ADR-0112 - Export sticky cap

**Feature:** 0000096-export-sticky-cap
**Decided by:** agent
**Date:** 2026-12-13T00:43:52Z

## Context

ADR-0012 capped a canvas file at 5 MB and 10,000 stickies. No write path caps how many stickies a canvas holds, and export writes them all. So an export of 10,001 stickies got 400 `invalid-canvas-file` on import. ADR-0082 states that every export imports again.

## Decision

- `parseCanvasJson` drops the sticky count cap. The 5 MB file cap stays and bounds the parse.
- `MAX_IMPORT_STICKIES` leaves the board-model interface.
- The OpenAPI `CanvasFile` schema drops `maxItems`.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Cap the stickies a canvas holds | Keeps the parser cap true | The update check would refuse a browser edit, and the client would retry it | Breaks live editing for a rare case |
| Export only the first 10,000 | Every export parses | Drops stickies with no error | Loses data |

## Consequences

- An export under 5 MB imports again, whatever its sticky count.
- One import can write about 40,000 tiny stickies, in batches of 250.
- board-model moves to 0.16.6.
- This ADR amends the sticky cap of ADR-0012.

## Related ADRs

- ADR-0012 - amends
- ADR-0082 - related-to
