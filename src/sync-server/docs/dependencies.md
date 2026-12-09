---
title: "Dependencies: Sync Server"
summary: "What the sync server depends on and what depends on it."
status: "active"
version: "0.4.0"
---
# Dependencies - Sync Server

**Component:** sync-server

## Upstream

| Dependency | Kind | Use |
|------------|------|-----|
| `@hocuspocus/server` | npm runtime | WebSocket server, Yjs sync, and the HTTP hook for `/health` |
| `@hocuspocus/extension-database` | npm runtime, 4.10.0 | The `fetch` and `store` hooks that load and save each canvas |
| `pg` | npm runtime, 8.23.1 | The PostgreSQL client, with no ORM |
| PostgreSQL 16 | container image `postgres:16-alpine` | Stores `canvas_documents` and `schema_migrations`. CI uses `postgres:16`. |
| `yjs`, `y-protocols` | npm runtime | Peer packages of Hocuspocus. The source does not import them. |
| `tsx` | npm runtime | Runs `src/main.ts` as TypeScript in the container |
| `board-model` | workspace package | Only the integration tests import it |
| `@hocuspocus/provider` | npm dev | Client providers in the integration tests |
| `@types/pg` | npm dev, 8.23.1 | Types for `pg` |

## Downstream

| Consumer | Kind | Use |
|----------|------|-----|
| `canvas-web` | network | One Hocuspocus WebSocket per open canvas |
| `src/e2e` | process | Playwright starts the server and waits for `/health` |
| Docker Compose | health check | The container health check calls `/health`. The service waits for the PostgreSQL health check. |
| `src/e2e/scripts/persist-check.ts` | network | The Compose job writes and reads one sticky across a restart |

See `docs/dependency-graph.md` for the full graph.
