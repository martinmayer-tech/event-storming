---
title: "Migration proposal: tutorial progress table"
summary: "Adds the tutorial_progress table for per-person tutorial progress on each canvas. Additive and non-destructive."
status: "proposed"
version: "0.11.0"
---
# Migration proposal - tutorial progress table

**Component:** sync-server
**Feature:** 0000032-tutorial-progress-sync
**Migration ID:** M-008
**Schema version:** 0.10.0 to 0.11.0
**Destructive:** no
**Decision:** ADR-0045, decided by the agent as an additive change

## Change

The file `src/sync-server/migrations/005_tutorial_progress.sql` creates one table. It changes no existing table.

`tutorial_progress`:

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| canvas_id | text | no | none | References `canvases` with `on delete cascade` |
| subject | text | no | none | The `sub` claim of the person |
| record | jsonb | no | none | The version 3 progress record of ADR-0044 |
| updated_at | timestamptz | no | `now()` | none |

The primary key covers `(canvas_id, subject)`. It serves the read and the upsert of one record.

The record holds sticky ids, kinds, positions, the phase, event names, and a boolean. It holds no sticky text, email, or name.

The change drops nothing and renames nothing. It needs no human approval, because it only adds a table.

## Rollback

`drop table tutorial_progress;` removes the table. A rollback loses server progress, and each browser keeps its own copy. A rollback is destructive, so it needs human approval.
