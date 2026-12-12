---
title: "ADR 0077: Sticky id case"
summary: "Imports store lower-case sticky ids, and the REST routes find a stored id in any case."
status: "proposed"
component: "board-model"
version: "0.16.1"
---
# ADR-0077 - Sticky id case

**Feature:** 0000061-sticky-id-case
**Decided by:** agent
**Date:** 2026-12-12T10:52:12Z

## Context

`addSticky` writes lower-case UUIDs. The canvas file format (ADR-0024) accepted a UUID in either case and stored it as written. The REST routes lowercased the path id and compared it exactly with the stored key. So an imported upper-case sticky answered 404. Case variants of one id also imported as two stickies.

## Decision

- `parseCanvasJson` lowercases each sticky id. Two ids that differ only in case fail as a duplicate.
- `importCanvas` skips a sticky when the canvas holds its id in any case.
- The REST routes compare ids in lower case and act on the stored key.
- The Yjs schema keeps accepting either case, so older canvases keep syncing.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Refuse upper-case ids in the file | One case only | Breaks files that other tools wrote | A UUID is the same in either case |
| Rewrite stored upper-case keys | Clean data | Renames data in live canvases, a destructive change | The lookup fix reaches them without a rename |

## Consequences

- An imported sticky is reachable over REST and MCP.
- A re-import in another case skips the known stickies.
- board-model moves to 0.16.1, and sync-server to 0.18.4.

## Related ADRs

- ADR-0024 - related-to
