---
title: "Scope - Persistence and JSON exchange"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.4.0"
---
# Scope - Persistence and JSON exchange

**Feature:** 0000004-persistence-export
**Version:** 0.4.0

## In Scope

- PostgreSQL storage of each canvas through the Hocuspocus database extension (ADR-0011).
- Numbered SQL migrations that the sync server applies at start-up.
- Stores after each change, when the last client leaves, and on shutdown.
- A start-up failure with a clear log when the database is missing or unreachable.
- A `postgres:16-alpine` service in Docker Compose, and a `postgres:16` service in CI.
- A restart check in the Docker Compose CI job.
- The versioned canvas JSON format with validation and merge import (ADR-0012).
- **Export JSON** and **Import JSON** buttons with an import status.

## Out of Scope

- Authentication and per-canvas access control (row 0000005).
- An HTTP or agent API for export and import (row 0000007).
- Edit history and undo of an import (row 0000009).
- Database backups and point-in-time recovery. Operators back up the volume with `pg_dump`.
- Deletion of a stored canvas.

## Deferred

- Server-side validation of each Yjs update (backlog 0000013). It blocks a safe opening to untrusted writers in rows 0000005 and 0000007.
- An availability target for the sync server. It blocks an availability SLO until a production deployment exists.
