---
title: "Migration proposal: agent batch field"
summary: "Adds an optional batch field to each sticky, so a person can keep or undo the stickies an agent added in one call. Additive and non-destructive."
status: "proposed"
version: "0.18.0"
---
# Migration proposal - agent batch field

**Component:** sync-server
**Feature:** 0000183-mcp-board-building
**Migration ID:** M-015
**Schema version:** 0.17.0 to 0.18.0
**Destructive:** no
**Decision:** ADR-0194, decided by the agent as an additive change

## Change

Each nested sticky `Y.Map` in the `stickies` map gains one optional field.

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| batch | string | yes | none, absent unless an agent batch added the sticky | A UUID. The update check refuses any other value. |

`addStickyBatch` writes the field on every sticky of one batch call. `keepBatch` deletes it, and `undoBatch` deletes the stickies. Each runs in one transaction.

The change adds no SQL table, no column, no index, and no relationship. It drops nothing and renames nothing.

## Data steps

- No step rewrites stored data. A sticky without the field reads as kept.
- `board-model` functions write the field. The invariant that only `board-model` writes the document holds.
- The `canvas_documents` rows keep their stored Yjs state. The new data travels inside that state, so no SQL migration file applies.
- The canvas file leaves the field out, so an import never brings back a pending batch.

## Rollback

An older server refuses an update that writes the `batch` field. Its update check does not know it. Rolling back the server therefore needs the clients rolled back too. Stored documents stay readable by the newer code.
