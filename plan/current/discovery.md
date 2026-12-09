---
title: "Discovery - 0000004-persistence-export"
summary: "Raw findings before the self-check for persistence and JSON exchange."
---
# Discovery - 0000004-persistence-export

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001, 0000002, 0000003, and 0000014 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `661a906` after PR #4 |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.3.0`
- Prior features (`plan/_archive/`):
  - 0000001 walking skeleton: two browsers share one sticky through Hocuspocus and Yjs.
  - 0000002 EventStorming stickies: eight kinds, edit, move, and delete.
  - 0000003 infinite canvas: pan, zoom, culling, and the performance suites.
  - 0000014 CI sync metric: Node clients time sync latency in CI.
- Constraining ADRs: 0003 (canvas document schema), 0004 (workspace and CI), 0007 (sticky kind field), 0009 and 0010 (performance gate).
- Component and data-ownership map:
  - `board-model` defines the schema and the only functions that write it (ADR-0003).
  - `sync-server` owns each canvas document. It holds documents in memory only. Its manifest lists "Durable storage until row 4" under exceptions.
  - `canvas-web` reads and writes through `board-model`.
  - `e2e` owns the performance baseline.
- `src/sync-server/src/index.ts` builds a Hocuspocus 4.10 `Server` with no extensions. `main.ts` reads `PORT` and stops on SIGINT and SIGTERM through `server.destroy()`.
- A canvas vanishes when its last client leaves. The performance seed works around this.
- `docker-compose.yml` runs `sync-server` and `canvas-web`. It has no database service.
- CI runs lint, types, unit and integration tests, `pnpm audit --audit-level high`, end-to-end tests, the Performance gate, and a Docker Compose build.
- ADR-0003 names a risk: a later schema change needs a migration path in row 4.

### Environment

- PostgreSQL 16 binaries sit at `/usr/lib/postgresql/16/bin` in this session.
- Docker does not run in this session. `docker info` fails.
- Baseline: the clean clone install and `pnpm test` pass. Inherited failures: none.

### Backlog

- 0000012 WebSocket origin allowlist: leave. It serves row 0000005 human auth.
- 0000013 server-side document validation: leave. Its entry assigns it to 0000005 or 0000007, which add untrusted writers. Import in this row validates through `board-model`.

### Open questions for the spike

- Does `@hocuspocus/extension-database` 4.x work with the installed server?
- Does `server.destroy()` store loaded documents before it stops?
- How should tests reach a PostgreSQL server here and in CI?
