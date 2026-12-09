---
title: "Requirement: REQ-001 - PostgreSQL storage"
summary: "The sync server stores each canvas in PostgreSQL, so a restart loses no sticky."
status: "active"
version: "0.4.0"
---
# Requirement: REQ-001 - PostgreSQL storage

**Feature:** 0000004-persistence-export
**Source:** US-001
**Priority:** must-have

## User Story

As a facilitator, I reopen a canvas after the server restarts, so that I lose no sticky.

## Functional Requirements
- The sync-server component uses `@hocuspocus/extension-database` 4.10.0 with `pg` 8.23.1. SQL uses parameters only.
- The table is `canvas_documents(canvas_id text primary key, state bytea not null, updated_at timestamptz not null default now())`. Each store upserts the full Yjs state of one canvas.
- Numbered SQL files in `src/sync-server/migrations/` define the schema. The server applies the pending files at start-up in one transaction under `pg_advisory_lock`.
- The table `schema_migrations(version text primary key, applied_at timestamptz not null default now())` tracks the applied files. A second start-up applies nothing.
- The database extension debounces stores by 500 ms and sets `maxDebounce` to 2000 ms.
- A graceful shutdown awaits `server.destroy()`, which stores every loaded document.
- The server reads the `DATABASE_URL` environment variable. When it is unset, `main.ts` writes `{"event":"storage-unavailable"...}` as a JSON log line and exits non-zero. Setting `SYNC_STORAGE=memory` skips this check.
- `createSyncServer({ databaseUrl? })` keeps memory storage when the caller gives no database URL.
- The server writes JSON log events named `migrations-applied`, `canvas-loaded`, `canvas-stored`, and `storage-error`. No log line holds sticky text.

## Acceptance Criteria
- [ ] AC-1: A restart keeps every sticky
  - Given a canvas with 2,000 stickies on a server that uses one database
  - When the server stops gracefully and starts again on the same database
  - Then a new client loads the canvas and sees all 2,000 stickies with their text and positions
- [ ] AC-2: A change reaches PostgreSQL within 2 s
  - Given a running server and a client that has the canvas open
  - When the client adds one sticky
  - Then the row in `canvas_documents` holds that sticky within 2 s
  - And the log shows one `canvas-stored` event for the canvas
- [ ] AC-3: Start-up applies pending migrations once and fails fast
  - Given a database with pending migrations, and a second case with a database that refuses connections
  - When the server starts against each database
  - Then the first start logs `migrations-applied` and a second start applies none
  - And the unreachable database makes the server log `storage-unavailable` with the error code and exit non-zero

## Dependencies
- 0000001-realtime-sync: the Hocuspocus server in `src/sync-server/src/index.ts`
- PostgreSQL 16 through the Compose service and the CI service
- REQ-002 depends on this requirement

## Input Validation

- [ ] Input source: the `DATABASE_URL` and `SYNC_STORAGE` environment variables, and the canvas ID from the document name
- [ ] Allowed character pattern: `DATABASE_URL` holds a PostgreSQL connection string. The canvas ID keeps the existing pattern `[a-z0-9-]`.
- [ ] maximum length: the canvas ID holds 64 characters, and the server rejects longer values before any query
- [ ] Failure behaviour: log `storage-unavailable` and exit non-zero for a missing URL. Log `storage-error` for a failed query.
- [ ] Logging policy: the log shows the canvas ID and event names only. It never shows sticky text or the connection string.
