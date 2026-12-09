---
title: "Migration proposal: canvas documents table"
summary: "Creates the first PostgreSQL tables for canvas storage. Additive and non-destructive."
status: "proposed"
version: "0.4.0"
---
# Migration proposal - canvas documents table

**Component:** sync-server
**Feature:** 0000004-persistence-export
**Migration ID:** M-003
**Schema version:** no database to 0.4.0
**Destructive:** no
**Decision:** ADR-0011, decided by the agent as an additive change

## Change

The file `src/sync-server/migrations/001_canvas_documents.sql` creates one table. The migration runner creates `schema_migrations` itself before it applies any file.

`canvas_documents`:

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| canvas_id | text | no | none | Primary key. Matches `^[a-z0-9-]{1,64}$` through a check constraint. |
| state | bytea | no | none | The full Yjs state of the canvas |
| updated_at | timestamptz | no | `now()` | Set on every store |

`schema_migrations`:

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| version | text | no | none | Primary key. The migration file name without `.sql`. |
| applied_at | timestamptz | no | `now()` | none |

The change drops nothing and renames nothing.

## Data steps

- No data exists before this migration. Canvases lived in memory only.
- The server applies the file once at start-up, inside one transaction, under `pg_advisory_lock`.
- Each Yjs canvas document keeps the ADR-0003 schema with the `kind` field from M-002. The table stores it as bytes and never reads its fields.

## Compatibility

- A server with `SYNC_STORAGE` set to `memory` keeps today's behaviour.
- A canvas open during the upgrade to 0.4.0 holds its state in the clients. Each client sends it again on reconnect, and the new server stores it.

## Backup plan

The first migration has no prior data to back up. Later migrations stay additive. Operators back up the database with `pg_dump` before an upgrade.
