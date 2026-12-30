---
title: "Migration proposal: event links and batch moves"
summary: "Adds an optional event field to each sticky and a moves root that records what a batch moved. Additive and non-destructive."
status: "proposed"
version: "0.19.0"
---
# Migration proposal - event links and batch moves

**Component:** sync-server
**Feature:** 0000192-mcp-bundle-7-gaps
**Migration ID:** M-016
**Schema version:** 0.18.0 to 0.19.0
**Destructive:** no
**Decision:** ADR-0202, decided by the agent as an additive change

## Change

Each nested sticky `Y.Map` in the `stickies` map gains one optional field.

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| event | string | yes | none, absent unless an agent batch linked the sticky | A sticky UUID. The update check refuses any other value. |

The document gains a `moves` root. Each key is a batch UUID, and each value is a `Y.Map`.

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| id | string | no | none | Equals the key |
| author | string | no | none | The subject of the writer |
| createdAt | number | no | `Date.now()` | Milliseconds since the epoch |
| places | list of objects | no | none | At most 20,550 places. Each holds `root`, `id`, `from`, and `to`, with the fields of that root. |

The board keeps the newest 20 records. Only the server writes a record, and a live connection may only delete one.

The change adds no SQL table, no column, no index, and no relationship. It drops nothing and renames nothing.

## Data steps

- No step rewrites stored data. A sticky without the field reads as unlinked, and a board without the root reads as one with no moves.
