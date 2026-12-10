---
title: "Dependencies: Sync Server"
summary: "What the sync server depends on and what depends on it."
status: "active"
version: "0.7.0"
---
# Dependencies - Sync Server

**Component:** sync-server

## Upstream

| Dependency | Kind | Use |
|------------|------|-----|
| `@hocuspocus/server` | npm runtime | WebSocket server, Yjs sync, the `onAuthenticate` and `beforeSync` hooks, direct connections for REST writes, the HTTP hook for `/health` and the API, and the `onUpgrade` hook for the event stream |
| `ws` | npm runtime, 8.23.2 | Serves the JSON event stream in `noServer` mode, with a 1 MiB `maxPayload` (ADR-0021) |
| `jose` | npm runtime, 6.3.1 | Checks each access token with `createRemoteJWKSet` and `jwtVerify` (ADR-0013). The test helper signs tokens with it. |
| Keycloak 26.4 | network, container image `keycloak/keycloak:26.4` | Issues the access tokens and serves the key set at `OIDC_JWKS_URL`. The unit and integration tests never call it. |
| `@hocuspocus/extension-database` | npm runtime, 4.10.0 | The `fetch` and `store` hooks that load and save each canvas |
| `pg` | npm runtime, 8.23.1 | The PostgreSQL client, with no ORM |
| PostgreSQL 16 | container image `postgres:16-alpine` | Stores `canvas_documents`, `schema_migrations`, the three access tables, `agent_tokens`, and `canvas_history`. CI uses `postgres:16`. |
| `yjs` | npm runtime | The shadow documents of the update check, the REST write replica, and the event stream observer |
| `y-protocols` | npm runtime | Peer package of Hocuspocus. The source does not import it. |
| `tsx` | npm runtime | Runs `src/main.ts` as TypeScript in the container |
| `board-model` | workspace package | The update check runs `checkChangedStickies`. The REST routes run `parseStickyInput`, `parseStickyPatch`, the sticky operations, and the canvas JSON functions. The event stream runs `listStickies`. |
| `@hocuspocus/provider` | npm dev | Client providers in the integration tests |
| `@types/pg` | npm dev, 8.23.1 | Types for `pg` |
| `@types/ws` | npm dev, 8.18.2 | Types for `ws` |

## Downstream

| Consumer | Kind | Use |
|----------|------|-----|
| `canvas-web` | network | One Hocuspocus WebSocket per open canvas, and the sharing and agent token routes from the Share panel |
| Agents | network | The REST routes, the event stream, and the Yjs endpoint with an agent token. See `docs/agent-api.md`. |
| `src/e2e` | process | Playwright starts the server and waits for `/health`. `agents.spec.ts` calls the REST routes as a Node agent. |
| `src/e2e` | workspace dev | Imports `@event-storming/sync-server/testing` for locally signed test tokens, and `createSyncServer` for the latency tests |
| `canvas-web` | workspace dev | `test/sync-link.test.ts` starts a server with `createSyncServer` and signs tokens with `@event-storming/sync-server/testing`. No runtime code imports it. |
| Docker Compose | health check | The container health check calls `/health`. The service waits for the PostgreSQL and Keycloak health checks. |
| `src/e2e/scripts/persist-check.ts` | network | The Compose job writes and reads one sticky across a restart |

See `docs/dependency-graph.md` for the full graph.
