---
title: "Data Contract: Sync Server"
summary: "Defines the PostgreSQL tables and the canvas document schema that the sync server owns."
status: "active"
version: "0.4.0"
---
# Data Contract - Sync Server

**Component:** sync-server
**Feature:** 0000004-persistence-export
**Owner:** sync-server
**Schema Version:** 0.4.0

## Tables

The sync server stores each canvas as one row in PostgreSQL 16 (ADR-0011). It also holds each loaded canvas as a Yjs document in memory. `board-model` defines the document schema (ADR-0003).

### canvas_documents

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| canvas_id | `text` | no | none | Primary key. Check `canvas_id ~ '^[a-z0-9-]{1,64}$'` |
| state | `bytea` | no | none | The full Yjs state of the canvas |
| updated_at | `timestamptz` | no | `now()` | Set again on each store |

**Indexes:**
- The primary key on `canvas_id`.

**Relationships:**
- One row per canvas. No foreign keys.

### schema_migrations

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| version | `text` | no | none | Primary key. The migration file name without `.sql` |
| applied_at | `timestamptz` | no | `now()` | Time the runner recorded the file |

**Indexes:**
- The primary key on `version`.

**Relationships:**
- One row per applied migration file. The runner creates this table itself before it applies any file.

### Canvas document

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| stickies | `Y.Map<Y.Map>` | no | empty map | Key is the sticky UUID |

### Sticky

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| id | string | no | random UUID | Equals the map key |
| kind | string | yes, on stickies from 0.1.0 | `domain-event`, on write and on read | One of the eight ids in `STICKY_KINDS` (ADR-0006, ADR-0007) |
| text | string | no | none | 0 to 500 characters |
| x | number | no | none | Finite |
| y | number | no | none | Finite |
| createdAt | number | no | `Date.now()` | Milliseconds since the epoch |

**Indexes:**
- None

**Relationships:**
- Each sticky belongs to one canvas document.

## Invariants

- Only `board-model` functions write the `stickies` map.
- Only `board-model` functions read the raw sticky maps, so every reader gets the `kind` default.
- `board-model` rejects an unknown kind with a `RangeError` and writes nothing.
- A delete wins over a concurrent field update of the same sticky.
- A canvas id matches `^[a-z0-9-]{1,64}$`. The table check repeats the rule.
- `sync-server` owns `canvas_documents` and `schema_migrations`. No other component reads or writes them.
- Each canvas has at most one row. A store replaces the whole `state` value.
- The runner applies each migration file in one transaction, under `pg_advisory_lock`. It applies each file once.
- Migrations stay additive. A destructive change needs human approval.

## Migration History

| ID | Version | Description | Status | Destructive |
|----|---------|------------|--------|------------|
| M-001 | 0.1.0 | Initial schema | applied | no |
| M-002 | 0.2.0 | Add sticky kind | applied | no |
| M-003 | 0.4.0 | Create `canvas_documents` | applied | no |

M-002 is additive (ADR-0007). The `board-model` code applies it: `addSticky` writes `kind`, and `listStickies` reads a missing `kind` as `domain-event`. No step rewrites stored data. The proposal is `migrations/proposed-add-sticky-kind.md`.

M-003 is additive (ADR-0011). The file `src/sync-server/migrations/001_canvas_documents.sql` creates `canvas_documents`, and the runner creates `schema_migrations`. The proposal is `migrations/proposed-canvas-documents-table.md`.
