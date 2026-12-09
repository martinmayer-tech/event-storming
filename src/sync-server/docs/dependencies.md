---
title: "Dependencies: Sync Server"
summary: "What the sync server depends on and what depends on it."
status: "active"
version: "0.1.0"
---
# Dependencies - Sync Server

**Component:** sync-server

## Upstream

| Dependency | Kind | Use |
|------------|------|-----|
| `@hocuspocus/server` | npm runtime | WebSocket server, Yjs sync, and the HTTP hook for `/health` |
| `yjs`, `y-protocols` | npm runtime | Peer packages of Hocuspocus. The source does not import them. |
| `tsx` | npm runtime | Runs `src/main.ts` as TypeScript in the container |
| `board-model` | workspace package | Only the integration tests import it |
| `@hocuspocus/provider` | npm dev | Client providers in the integration tests |

## Downstream

| Consumer | Kind | Use |
|----------|------|-----|
| `canvas-web` | network | One Hocuspocus WebSocket per open canvas |
| `src/e2e` | process | Playwright starts the server and waits for `/health` |
| Docker Compose | health check | The container health check calls `/health` |

See `docs/dependency-graph.md` for the full graph.
