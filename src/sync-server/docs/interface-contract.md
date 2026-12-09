---
title: "Interface Contract: Sync Server"
summary: "The network and module interfaces of the sync server."
status: "active"
version: "0.1.0"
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

A canvas id that fails `^[a-z0-9-]{1,64}$` gets no document. The provider never syncs.

## Log output

Each line on stdout is one JSON object. `createSyncServer` adds a `time` field in ISO 8601 form.

| `event` | Fields | When |
|---------|--------|------|
| `listening` | `port` | `src/main.ts` starts (no `time` field) |
| `connected` | `canvasId`, `socketId` | A client joins a canvas |
| `disconnected` | `canvasId`, `socketId` | A client leaves a canvas |
| `rejected` | `canvasId` (first 64 characters), `reason: "invalid-canvas-id"`, `socketId` | The server refuses a canvas id |

On a failed shutdown, `src/main.ts` writes `{"event":"shutdown-failed","error":...}` to stderr.

## Module exports

| Export | Contract |
|--------|----------|
| `createSyncServer(options)` | Starts a server. Options: `port`, optional `host`, optional `logger`. Resolves to `{ port, url, stop }`. |
| `isValidCanvasId(id)` | Returns `true` only for ids that match `^[a-z0-9-]{1,64}$` |
| `SyncServerOptions`, `SyncServer`, `Logger`, `LogEvent` | Types for the above |

Port 0 asks the system for a free port. `url` reads `ws://127.0.0.1:{port}`. `stop()` destroys the server.

## Process

`src/main.ts` stops the server on `SIGINT` or `SIGTERM`. It exits 0 on a clean stop and 1 on a failed stop.
