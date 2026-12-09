---
title: "ADR 0011: PostgreSQL canvas storage"
summary: "The sync server stores each canvas as one row of Yjs state in PostgreSQL through the Hocuspocus database extension, with plain SQL migrations."
status: "proposed"
component: "sync-server"
version: "0.4.0"
---
# ADR-0011 - PostgreSQL canvas storage

**Feature:** 0000004-persistence-export
**Component:** sync-server
**Decided by:** agent
**Date:** 2026-12-09T05:15:20Z

## Context

The sync server holds each canvas in memory. A restart or an empty room erases the map. The north star fixes PostgreSQL as the store and asks for zero data loss across a restart. ADR-0003 gives the sync server ownership of each canvas document.

A P0 spike ran Hocuspocus 4.10.0 with its database extension and `pg` 8.23.1 against PostgreSQL 16. A canvas survived a server stop and start. `server.destroy()` stored a pending change before the server stopped.

## Decision

- The sync server uses `@hocuspocus/extension-database` 4.10.0 with `pg` 8.23.1. It adds no ORM.
- The table `canvas_documents` holds one row per canvas: `canvas_id text primary key`, `state bytea not null`, and `updated_at timestamptz not null default now()`.
- `store` upserts the full Yjs state. `fetch` returns the stored state, or null for a new canvas.
- Hocuspocus stores a canvas 500 ms after its last change, and at most 2,000 ms after its first unsaved change. It also stores when the last client leaves.
- On SIGINT or SIGTERM, `main.ts` awaits `server.destroy()`, which stores every loaded canvas.
- Numbered SQL files in `src/sync-server/migrations/` define the schema. At start-up the server takes `pg_advisory_lock`, applies each new file in one transaction, and records it in `schema_migrations`. Migrations stay additive. A destructive change needs human approval.
- `main.ts` reads `DATABASE_URL`. It exits with a `storage-unavailable` log line when the URL is missing or the database refuses, unless `SYNC_STORAGE` equals `memory`.
- `createSyncServer` takes an optional `databaseUrl`. Without one it keeps memory storage, so unit tests and the browser suites run without a database.
- Docker Compose adds a `postgres:16-alpine` service with a named volume and a health check. CI adds a `postgres:16` service to the test job.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Store each Yjs update as a row | Small writes, and a base for history | Needs compaction, and loads replay many rows | Row 0000009 owns history. Full state is enough now. |
| Store stickies as relational rows | SQL queries over stickies | Duplicates the CRDT and its merge rules | Breaks ADR-0003, where Yjs holds the truth |
| An ORM with its own migrations (Prisma, Drizzle) | Typed queries and tooling | A large dependency for two tables | Plain SQL covers the need |
| `y-postgresql` or another community adapter | Ready made | Small user base, and it lags Hocuspocus releases | The official extension matches the server version |
| Memory storage when `DATABASE_URL` is missing | No set-up for developers | A deployment could lose data without a warning | Silent data loss breaks the north star |

## Affected Components

| Component | Impact |
|-----------|--------|
| sync-server | Adds storage, migrations, and storage log events |
| e2e | The browser suites set `SYNC_STORAGE` to `memory` |
| CI | Adds a PostgreSQL service and a restart check in the Compose job |

## Consequences

**Positive:**
- A canvas survives a graceful restart and an empty room.
- The schema change path from ADR-0003 now exists.

**Negative:**
- Each store writes the full state. A large canvas writes more bytes than an update log would.
- Local integration tests need a PostgreSQL server.

**Risks:**
- A crash, not a graceful stop, can lose up to 2 s of edits on the server. Connected clients resend them on reconnect.

## Related ADRs

- ADR-0003 - depends-on
- ADR-0004 - related-to
