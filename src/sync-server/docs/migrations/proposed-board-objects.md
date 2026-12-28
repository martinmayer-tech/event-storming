---
title: "Migration proposal: pivotal events, lanes, frames, and connectors"
summary: "Adds an optional pivotal flag to each sticky and three new roots to each canvas document. Additive and non-destructive."
status: "proposed"
version: "0.14.0"
---
# Migration proposal - pivotal events, lanes, frames, and connectors

**Component:** sync-server
**Feature:** 0000173-pivotal-events
**Migration ID:** M-011
**Schema version:** 0.13.0 to 0.14.0
**Destructive:** no
**Decision:** ADR-0190, decided by the agent as an additive change

## Change

Each nested sticky `Y.Map` in the `stickies` map gains one optional field.

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| pivotal | boolean | yes | none, absent until set | Only `true`. A write of `false` deletes the key. |

`STICKY_KINDS` gains `label` as its last id, so every stored kind keeps its place.

Each canvas document gains three roots, each a `Y.Map` of nested maps keyed by UUID:

- `lanes`, at most 50, each with `id`, `name`, `y`, `height`, and `createdAt`
- `frames`, at most 500, each with `id`, `name`, `x`, `y`, `width`, `height`, and `createdAt`
- `connectors`, at most 20,000, each with `id`, `from`, `to`, and `createdAt`

`checkRoots` allows the three new roots. The update check refuses a bad field, list content, or a change past a cap.

The change adds no SQL table, no column, no index, and no relationship. It drops nothing and renames nothing.

## Data steps

- No step rewrites stored data. A missing root reads as an empty list, and a missing `pivotal` reads as not pivotal.
- Each root appears only when a writer adds its first entry.
- `board-model` functions write the new roots and the flag. The invariant that only `board-model` writes the document holds.
- The `canvas_documents` rows keep their stored Yjs state. The new data travels inside that state, so no SQL migration file applies.

## Rollback

An older server refuses an update that touches a new root, because its `checkRoots` does not know them. Rolling back the server therefore needs the clients rolled back too. Stored documents stay readable by the newer code.
