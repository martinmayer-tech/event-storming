---
title: "Migration proposal: canvas summary columns"
summary: "Adds the name, phase, and preview columns to canvas_documents and two indexes for the canvas list. Additive and non-destructive."
status: "proposed"
version: "0.12.0"
---
# Migration proposal - canvas summary columns

**Component:** sync-server
**Feature:** 0000165-canvas-home
**Migration ID:** M-009
**Schema version:** 0.11.0 to 0.12.0
**Destructive:** no
**Decision:** ADR-0181, decided by the agent as an additive change

## Change

The file `src/sync-server/migrations/008_canvas_summaries.sql` adds three nullable columns to `canvas_documents`:

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| name | text | yes | none | Check `char_length(name) between 1 and 80` |
| phase | text | yes | none | none |
| preview | text[] | yes | none | Check `cardinality(preview) <= 6` |

It also creates two indexes:

- `canvas_members_subject_idx` on `canvas_members (subject)`
- `canvas_invites_email_idx` on `canvas_invites (email)`

Each store writes the three columns from the Yjs state. The canvas list reads them, so it opens no document. A row from before the change holds nulls until the first list read that meets it fills them in.

A store now moves `updated_at` only when the state bytes change. A read through a direct connection stores the same bytes again, and the list shows `updated_at` as the last change.

The change drops nothing and renames nothing. It needs no human approval, because it only adds columns and indexes.

## Rollback

The rollback drops the two indexes and the three columns. The Yjs state still holds the name and phase, so a rollback loses no canvas data. A rollback is destructive, so it needs human approval.
