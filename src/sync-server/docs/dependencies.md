---
title: "Dependencies: Sync Server"
summary: "What the sync server depends on and what depends on it."
status: "active"
version: "0.6.0"
---
# Dependencies - Sync Server

**Component:** sync-server

## Upstream

| Dependency | Kind | Use |
|------------|------|-----|
| `@hocuspocus/server` | npm runtime | WebSocket server, Yjs sync, the `onAuthenticate` hook, and the HTTP hook for `/health` and the sharing API |
| `jose` | npm runtime, 6.3.1 | Checks each access token with `createRemoteJWKSet` and `jwtVerify` (ADR-0013). The test helper signs tokens with it. |
| Keycloak 26.4 | network, container image `keycloak/keycloak:26.4` | Issues the access tokens and serves the key set at `OIDC_JWKS_URL`. The unit and integration tests never call it. |
| `@hocuspocus/extension-database` | npm runtime, 4.10.0 | The `fetch` and `store` hooks that load and save each canvas |
| `pg` | npm runtime, 8.23.1 | The PostgreSQL client, with no ORM |
| PostgreSQL 16 | container image `postgres:16-alpine` | Stores `canvas_documents`, `schema_migrations`, and the three access tables. CI uses `postgres:16`. |
| `yjs`, `y-protocols` | npm runtime | Peer packages of Hocuspocus. The source does not import them. |
| `tsx` | npm runtime | Runs `src/main.ts` as TypeScript in the container |
| `board-model` | workspace package | Only the integration tests import it |
| `@hocuspocus/provider` | npm dev | Client providers in the integration tests |
| `@types/pg` | npm dev, 8.23.1 | Types for `pg` |

## Downstream

| Consumer | Kind | Use |
|----------|------|-----|
| `canvas-web` | network | One Hocuspocus WebSocket per open canvas, and the sharing API from the Share panel |
| `src/e2e` | process | Playwright starts the server and waits for `/health` |
| `src/e2e` | workspace dev | Imports `@event-storming/sync-server/testing` for locally signed test tokens, and `createSyncServer` for the latency tests |
| `canvas-web` | workspace dev | `test/sync-link.test.ts` starts a server with `createSyncServer` and signs tokens with `@event-storming/sync-server/testing`. No runtime code imports it. |
| Docker Compose | health check | The container health check calls `/health`. The service waits for the PostgreSQL and Keycloak health checks. |
| `src/e2e/scripts/persist-check.ts` | network | The Compose job writes and reads one sticky across a restart |

See `docs/dependency-graph.md` for the full graph.
