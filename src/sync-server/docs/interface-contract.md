---
title: "Interface Contract: Sync Server"
summary: "The network and module interfaces of the sync server."
status: "active"
version: "0.4.0"
---
# Interface Contract - Sync Server

**Component:** sync-server
**Package:** `@event-storming/sync-server`
**API spec:** `plan/_archive/0000001-walking-skeleton-2026-12-09/openapi-spec.yaml`

## Network

| Interface | Detail |
|-----------|--------|
| `GET /health` | 200 with `Content-Type: application/json` and body `{"status":"ok"}`. A query string does not change the match. |
| WebSocket upgrade | Hocuspocus protocol. The document name is the canvas id. |
| Port | `PORT` environment variable, default 1234 |
| Bind address | `0.0.0.0` from `src/main.ts`. `127.0.0.1` by default from `createSyncServer`. |
| Message cap | 1 MiB per WebSocket message (`maxPayload`) |

## Environment

| Variable | Read by | Effect |
|----------|---------|--------|
| `PORT` | `src/main.ts` | Listen port. Default 1234. |
| `DATABASE_URL` | `src/main.ts` | PostgreSQL connection string. Passed to `createSyncServer` as `databaseUrl`. |
| `SYNC_STORAGE` | `src/main.ts` | The value `memory` skips the database and keeps canvases in memory. Any other value, or none, needs `DATABASE_URL`. |

Without `DATABASE_URL` and without `SYNC_STORAGE=memory`, `src/main.ts` writes `{"event":"storage-unavailable","reason":"DATABASE_URL is not set"}` to stderr and exits 1. It writes the same event with the error `code` when the database refuses. It never prints the connection string.

A canvas id that fails `^[a-z0-9-]{1,64}$` gets no document. The provider never syncs.

## Log output

Each line on stdout is one JSON object. `createSyncServer` adds a `time` field in ISO 8601 form.

| `event` | Fields | When |
|---------|--------|------|
| `listening` | `port`, `storage` (`postgres` or `memory`) | `src/main.ts` starts (no `time` field) |
| `connected` | `canvasId`, `socketId` | A client joins a canvas |
| `disconnected` | `canvasId`, `socketId` | A client leaves a canvas |
| `rejected` | `canvasId` (first 64 characters), `reason: "invalid-canvas-id"`, `socketId` | The server refuses a canvas id |
| `migrations-applied` | `versions` (list, empty when none ran) | Start-up finishes the migrations, with a database only |
| `canvas-loaded` | `canvasId`, `bytes` (0 for a new canvas) | The server reads a canvas from PostgreSQL |
| `canvas-stored` | `canvasId`, `bytes` | The server upserts a canvas into PostgreSQL |
| `storage-error` | `canvasId` (absent on an idle pool error), `code` | A query or an idle connection fails. The line holds the error code only. |

Storage log lines never hold the connection string or sticky text.

On a failed shutdown, `src/main.ts` writes `{"event":"shutdown-failed","error":...}` to stderr.

## Module exports

| Export | Contract |
|--------|----------|
| `createSyncServer(options)` | Starts a server. Options: `port`, optional `host`, optional `logger`, optional `databaseUrl`. Resolves to `{ port, url, stop }`. |
| `isValidCanvasId(id)` | Returns `true` only for ids that match `^[a-z0-9-]{1,64}$` |
| `SyncServerOptions`, `SyncServer`, `Logger`, `LogEvent` | Types for the above |

Port 0 asks the system for a free port. `url` reads `ws://127.0.0.1:{port}`. `stop()` destroys the server.

With `databaseUrl`, `createSyncServer` runs the migrations, then listens. It rejects when the database refuses. The server stores a canvas 500 ms after its last change and when the last client leaves. A store comes at most 2,000 ms after the first unsaved change. `stop()` stores every loaded canvas, then closes the connection pool. Without `databaseUrl`, canvases stay in memory.

## Process

`src/main.ts` stops the server on `SIGINT` or `SIGTERM`. The stop stores every loaded canvas. It exits 0 on a clean stop and 1 on a failed stop.
