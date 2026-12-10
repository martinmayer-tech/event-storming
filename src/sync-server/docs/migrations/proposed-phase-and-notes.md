---
title: "Migration proposal: canvas phase and technology notes"
summary: "Adds an optional note field to each sticky and a canvas root with a phase key to each canvas document. Additive and non-destructive."
status: "proposed"
version: "0.10.0"
---
# Migration proposal - canvas phase and technology notes

**Component:** sync-server
**Feature:** 0000010-pain-points-tech-notes
**Migration ID:** M-007
**Schema version:** 0.9.0 to 0.10.0
**Destructive:** no
**Decision:** ADR-0024, decided by the agent as an additive change

## Change

Each nested sticky `Y.Map` in the `stickies` map of a canvas document gains one optional field.

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| note | string | yes | none, absent until set | At most 500 characters, the same limit and rule as `text`. An empty string clears it. |

Each canvas document gains one new root, `canvas`, a `Y.Map` with one key.

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| phase | string | yes | `big-picture` on read | One of `big-picture`, `process-modelling`, `software-design`. The `canvas` map holds no other key. |

`checkRoots` allows the roots `stickies` and `canvas`. The update check refuses any other key in `canvas` and any other phase value.

The change adds no SQL table, no column, no index, and no relationship. It drops nothing and renames nothing.

## Data steps

- No step rewrites stored data. `board-model` reads a missing `phase` as `big-picture` and a missing `note` as no note.
- The `canvas` root appears only when a writer first sets the phase. A canvas that never changes phase keeps no `canvas` root.
- `board-model` functions write the `note` field and the `canvas` root. The invariant "Only `board-model` functions write the `stickies` map" holds. The same rule covers the `canvas` root.
- The `canvas_documents` rows keep their stored Yjs state. The new data travels inside that state, so no SQL migration file applies.

## Compatibility

- A canvas from 0.9.0 loads with no change. It reads as Big Picture, and its stickies show no technology note.
- A 0.9.0 client ignores the `note` field and the `canvas` root. The project runs only locally, so no such client stays in use.
- The canvas file moves to version 2 with an optional `note` per sticky and an optional top-level `phase`. Import still accepts version 1.

## Backup plan

No step rewrites stored data, so no backup applies. The usual PostgreSQL backup of `canvas_documents` covers the new data.

## Rollback

Revert the `board-model` change. Old code ignores the extra field and the extra root, so documents need no change. No step is destructive.

## Data contract update

On merge, the living docs unit adds the `note` row to the Sticky table of `src/sync-server/docs/data-contract.md`. It also adds a Canvas root table with the `phase` row. It adds the migration row `M-007 | 0.10.0 | Add canvas phase and sticky note | applied | no`.
