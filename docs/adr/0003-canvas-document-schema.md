---
title: "ADR 0003: Canvas document schema and ownership"
summary: "The sync server owns each canvas document. Stickies live in a Yjs map of nested maps, keyed by UUID."
status: "accepted"
component: "board-model"
version: "0.1.0"
---
# ADR-0003 - Canvas document schema and ownership

**Feature:** 0000001-walking-skeleton
**Component:** board-model
**Decided by:** agent
**Date:** 2026-12-09T01:43:18Z

## Context

Every client and, later, every agent reads and writes the same canvas. Concurrent edits must converge with no lost or duplicated stickies. The schema crosses three components.

## Decision

- The sync server owns each canvas document. Clients change it only through the Yjs protocol.
- `board-model` defines the schema and the only functions that write it.
- A canvas document holds a top-level `Y.Map` named `stickies`. Each key is a sticky UUID.
- Each value is a nested `Y.Map` with `id`, `text`, `x`, `y`, and `createdAt`.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| `Y.Array` of stickies | Keeps insert order | Delete and move by index conflict under concurrency | Risk of lost or duplicated stickies |
| Map of plain objects | Smaller updates | A concurrent edit to one field overwrites the whole sticky | Loses concurrent field edits |

## Affected Components

| Component | Impact |
|-----------|--------|
| board-model | Defines the schema and operations |
| sync-server | Holds the documents in memory until roadmap row 4 |
| canvas-web | Reads and writes through `board-model` |

## Consequences

**Positive:**
- Concurrent edits to different fields of one sticky both survive.

**Negative:**
- Each sticky costs a nested map, which makes each update larger than a plain object would.

**Risks:**
- A later schema change needs a migration path in roadmap row 4.
