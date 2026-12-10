---
title: "ADR 0021: Agent REST API and event stream"
summary: "The sync server serves sticky, export, and import routes under /api/v1 through a Hocuspocus direct connection. A JSON event stream WebSocket at /api/v1/canvases/{id}/events, served by ws 8.23.2 through the onUpgrade hook, sends each sticky change with its actor."
status: "accepted"
component: "sync-server"
version: "0.7.0"
---
# ADR-0021 - Agent REST API and event stream

**Feature:** 0000007-agent-api
**Component:** sync-server
**Decided by:** agent
**Date:** 2026-12-10T02:44:00Z

## Context

An agent must do what a human can do on a canvas. It must also see each sticky change as it happens. Agents speak HTTP and JSON. Few of them carry a Yjs client.

The sync server runs one Hocuspocus 4.10 server. Its `onRequest` hook loops over raw `node:http` handlers, with no framework (ADR-0015). Errors return `{"error": code}`.

The P0 spike found these facts:

- A write through `openDirectConnection` plus `transact` reached a Node provider with p50 0.21 ms and p95 1.02 ms over 100 writes.
- The storage extension stored the result after its debounce.
- `disconnect()` unloads the document at once by default. `{ unloadImmediately: false }` keeps the storage debounce.
- A direct connection skips `onAuthenticate` and `beforeSync`.
- Hocuspocus serves its WebSocket protocol only. It offers no route for a second socket protocol.

## Decision

### REST routes

- New routes sit under `/api/v1/canvases/{canvasId}`, as `src/sync-server/docs/openapi.yaml` states:
  - `GET /stickies`, which returns an array in `listStickies` order, and `POST /stickies`
  - `GET`, `PATCH`, and `DELETE /stickies/{stickyId}`
  - `GET /export` and `POST /import`
- A route accepts an OIDC access token or an agent token (ADR-0019). Editors and owners write. Viewers read, and a write returns 403 `read-only`.
- Each write opens a direct connection with `openDirectConnection`, runs one `transact`, and disconnects with `{ unloadImmediately: false }`.
- Each write runs the ADR-0020 check before it commits. A refusal returns 400 `invalid-sticky`, or `invalid-canvas-file` for an import.
- `POST /stickies` writes the whole sticky map in one transaction. The server sets the id and `createdAt`. A missing kind reads as `domain-event`.
- `PATCH` edits text, moves, or changes the kind of one sticky.
- `GET /export` returns the version 1 canvas file format from board-model `canvasJson.ts` (ADR-0012).
- `POST /import` takes a version 1 canvas file of at most 5 MiB. It merges as ADR-0012 states and returns the imported and skipped counts.
- Sticky and token bodies keep the 4,096-byte cap from ADR-0015.
- The direct connection writes with the agent or human as the transaction origin. The event stream reads the actor from it.

### Event stream

- The event stream WebSocket sits at `/api/v1/canvases/{canvasId}/events`.
- `ws` 8.23.2 serves it in `noServer` mode. The Hocuspocus `onUpgrade` hook hands matching upgrades to it.
- After `ws` takes the socket, the hook throws `null`, as `onRequest` does. Hocuspocus then skips its own upgrade.
- The token comes from the `Authorization: Bearer` header or the `token` query parameter. Browsers cannot set headers on a WebSocket.
- The origin check from ADR-0015 runs before the token check.
- A missing or bad token fails the upgrade with 401 `invalid-token`. A subject with no role on the canvas gets 403 `forbidden`.
- Each message is one JSON object with a `type` field:
  - `snapshot`, sent once on connect, with every sticky in `listStickies` order
  - `sticky.added`, with the full sticky
  - `sticky.updated`, with the changed fields only, under `changes`
  - `sticky.deleted`
- Each change message carries `stickyId` and `actor: { kind, id }`. The kind reads `human` or `agent`. The id reads the OIDC subject or the token id.
- The stream reads changes from the live document through an `observeDeep` listener. It sends only changes that passed the ADR-0020 check.
- The stream is read-only. The server answers a ping and ignores every other client message.
- An inbound message over 1 MiB closes the socket with code 1009. `ws` enforces the cap through `maxPayload`.
- Revocation and removal of the member role close the stream with code 4401, through the access-version pattern from ADR-0014.

## Alternatives Considered

Event stream:

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| JSON over `ws` 8.23.2 through `onUpgrade` (chosen) | Plain JSON for any agent. Same port and origin check. `ws` is the most used Node socket library. | One new runtime dependency | Smallest change that meets US-003 |
| Server-Sent Events from `onRequest` | No new dependency | Browsers cannot send an `Authorization` header with `EventSource`. Proxies buffer long responses. | The design names a WebSocket, and the header limit forces a query token anyway |
| Yjs protocol only | No new code on the server | Each agent needs a Yjs client and must diff the document itself. No actor reaches the client. | Fails the actor need and raises the cost for agents |
| `crossws` | Runtime-agnostic socket layer | An extra layer over `ws` in a Node-only server | Adds a layer with no gain |

Writes:

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Direct connection, `unloadImmediately: false` (chosen) | Reaches clients in about 1 ms. Uses the storage extension unchanged. | Skips the hooks, so the route must run the check itself | Fastest path that keeps one writer per document |
| A server-side Hocuspocus provider client | Runs the same hooks as a browser | A loopback socket per write, plus auth for the server itself | More moving parts for the same result |
| Write to storage directly | No live document needed | Connected clients miss the change until reload. It races with the storage debounce. | Breaks live sync and risks lost writes |

## Affected Components

| Component | Impact |
|-----------|--------|
| sync-server | Adds the sticky, export, and import routes, the event stream, and the `ws` dependency |
| board-model | Supplies the sticky actions and the canvas file format to the server |
| e2e | Tests an agent edit that reaches a browser |

## Consequences

**Positive:**
- An agent reads and writes a canvas with plain HTTP and JSON.
- A REST write reaches every connected client within milliseconds.
- Each change names its actor, which row 0000009 needs.

**Negative:**
- The server adds `ws` and `@types/ws` as dependencies.
- A token in the query string can reach proxy logs. Agents should prefer the header.
- A second hand-written router, in `canvasApi.ts`, serves the seven new routes.

**Risks:**
- A future Hocuspocus release changes the `onUpgrade` contract. An integration test opens the stream through the real server.
- A slow stream reader holds memory in the server's send buffer. No test covers a slow reader. A later feature can drop slow readers.

## Related ADRs

- ADR-0012 - depends-on
- ADR-0014 - depends-on
- ADR-0015 - depends-on
- ADR-0019 - depends-on
- ADR-0020 - depends-on

## Revision

- 2026-12-10, feature 0000019-sticky-body-cap: ADR-0029 amends the body cap. The two sticky write routes accept bodies up to 8,192 bytes. Other routes keep 4,096 bytes.
