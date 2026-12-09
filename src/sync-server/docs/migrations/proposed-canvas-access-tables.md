---
title: "Migration proposal: canvas access tables"
summary: "Adds the canvas ownership, member, and invite tables. Additive and non-destructive."
status: "proposed"
version: "0.5.0"
---
# Migration proposal - canvas access tables

**Component:** sync-server
**Feature:** 0000005-human-auth
**Migration ID:** M-004
**Schema version:** 0.4.0 to 0.5.0
**Destructive:** no
**Decision:** ADR-0014, decided by the agent as an additive change

## Change

The file `src/sync-server/migrations/002_canvas_access.sql` creates three tables. It changes no existing table.

`canvases`:

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| canvas_id | text | no | none | Primary key. Matches `^[a-z0-9-]{1,64}$` through a check constraint. |
| owner_subject | text | no | none | The `sub` claim of the owner |
| created_at | timestamptz | no | `now()` | none |

`canvas_members`:

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| canvas_id | text | no | none | Part of the primary key. References `canvases` with `on delete cascade`. |
| subject | text | no | none | Part of the primary key. The `sub` claim. |
| email | text | yes | none | At most 254 characters |
| role | text | no | none | One of `owner`, `editor`, or `viewer` |
| added_at | timestamptz | no | `now()` | none |

`canvas_invites`:

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| canvas_id | text | no | none | Part of the primary key. References `canvases` with `on delete cascade`. |
| email | text | no | none | Part of the primary key. Lower case, at most 254 characters. |
| role | text | no | none | One of `editor` or `viewer` |
| invited_by | text | no | none | The owner's `sub` claim |
| invited_at | timestamptz | no | `now()` | none |

The change drops nothing and renames nothing.

## Data steps

- No access data exists before this migration.
- A canvas in `canvas_documents` with no `canvases` row stays open to a claim. Its first signed-in opener becomes the owner.
- The server applies the file once at start-up, inside one transaction, under `pg_advisory_lock`, as for M-003.

## Compatibility

- A server at 0.4.0 ignores the new tables, so a rollback keeps working with the canvas documents.
- A server with `SYNC_STORAGE` set to `memory` keeps access data in memory.

## Backup plan

Operators back up the database with `pg_dump` before an upgrade. The new tables hold no data at first.
