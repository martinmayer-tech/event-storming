---
title: "Interface Contract: Sync Server"
summary: "The network, sharing API, and module interfaces of the sync server."
status: "active"
version: "0.6.0"
---
# Interface Contract - Sync Server

**Component:** sync-server
**Package:** `@event-storming/sync-server`
**API spec:** `src/sync-server/docs/openapi.yaml`

## Network

| Interface | Detail |
|-----------|--------|
| `GET /health` | 200 with `Content-Type: application/json` and body `{"status":"ok"}`. A query string does not change the match. It needs no token and no origin. |
| WebSocket upgrade | Hocuspocus protocol. The document name is the canvas id. The provider sends the access token as its `token`. |
| Sharing API | REST under `/api/v1` on the same port. See "Sharing API" below and `openapi.yaml`. |
| Port | `PORT` environment variable, default 1234 |
| Bind address | `0.0.0.0` from `src/main.ts`. `127.0.0.1` by default from `createSyncServer`. |
| Message cap | 1 MiB per WebSocket message (`maxPayload`) |

## Environment

| Variable | Read by | Effect |
|----------|---------|--------|
| `PORT` | `src/main.ts` | Listen port. Default 1234. |
| `DATABASE_URL` | `src/main.ts` | PostgreSQL connection string. Passed to `createSyncServer` as `databaseUrl`. |
| `SYNC_STORAGE` | `src/main.ts` | The value `memory` skips the database and keeps canvases and access data in memory. Any other value, or none, needs `DATABASE_URL`. |
| `OIDC_ISSUER` | `src/main.ts` | Required. The token issuer, such as `http://localhost:8080/realms/eventstorming`. |
| `OIDC_AUDIENCE` | `src/main.ts` | The required token audience. Default `sync-server`. |
| `OIDC_JWKS_URL` | `src/main.ts` | The key set address. Default: the issuer plus `/protocol/openid-connect/certs`. |
| `ALLOWED_ORIGINS` | `src/main.ts` | Required. A comma-separated list of exact web origins. `parseAllowedOrigins` trims each entry and drops empty ones. |

`src/main.ts` checks its settings in this order and exits 1 on the first failure. Each failure writes one JSON line to stderr.

| Missing setting | Line on stderr |
|-----------------|----------------|
| `OIDC_ISSUER` empty or unset | `{"event":"auth-config-missing","reason":"OIDC_ISSUER is not set"}` |
| `ALLOWED_ORIGINS` with no entry | `{"event":"origin-config-missing","reason":"ALLOWED_ORIGINS is not set"}` |
| `DATABASE_URL` unset, without `SYNC_STORAGE=memory` | `{"event":"storage-unavailable","reason":"DATABASE_URL is not set"}` |

It writes `storage-unavailable` with the error `code` when the database refuses. It never prints the connection string.

## WebSocket connection checks

Each connection passes these checks in order. A refusal ends the document connection with the reason, and the provider reports it through `onAuthenticationFailed`.

| Order | Hook | Check | Refusal reason |
|-------|------|-------|----------------|
| 1 | `onConnect` | The canvas id matches `^[a-z0-9-]{1,64}$` | `invalid-canvas-id` |
| 2 | `onConnect` | `isAllowedOrigin` passes the `Origin` header | `origin` |
| 3 | `onAuthenticate` | The token verifier accepts the token | `invalid-token` |
| 4 | `onAuthenticate` | The access store answers without an error | `storage-error` |
| 5 | `onAuthenticate` | `resolveRole` returns a role | `forbidden` |

- The token verifier refuses an empty token, one over 8,192 characters, and one that is not a compact JWS, before any parse.
- `jose` then checks the signature with `RS256` or `ES256`, the issuer, the audience, and the expiry. It allows 30 s of clock skew on `nbf` and `iat`, and needs the `sub` and `exp` claims.
- A token at or past its `exp` fails at once with `invalid-token`, with no clock tolerance (ADR-0016). No connection opens on it, so the `connected` expiry timer and its `token-expired` close never start. The log shows one `rejected` line with `reason: "invalid-token"`.
- `resolveRole` claims an unclaimed canvas for the caller as owner. It turns a matching invite into membership when the token carries `email_verified: true`.
- A viewer connects with `connectionConfig.readOnly` set. Hocuspocus answers the provider with the scope `readonly` and drops each document update from it.
- An owner or an editor gets the scope `read-write`.
- At the token `exp`, the server closes the whole WebSocket with code 4401 and reason `token-expired`. The provider reconnects and sends a fresh token.
- `closeConnections` closes the WebSocket of each matching connection with code 4401 and reason `access-changed`.

## Origin allowlist

- A request with no `Origin` header passes the origin check. It still needs a token.
- An `Origin` header that is empty or longer than 2,048 characters fails.
- Any other header passes only when its trimmed value equals a listed origin. The server never matches a pattern or a prefix.
- The same list guards the WebSocket upgrade and every path under `/api`.

## Sharing API

The routes follow `openapi.yaml` (ADR-0015). Each call needs `Authorization: Bearer {access token}`.

| Method and path | Who | Success |
|-----------------|-----|---------|
| `GET /api/v1/canvases/{canvasId}/members` | Any member | 200 with `canvasId`, the caller's `role`, `members` (`subject`, `email`, `role`), and `invites` (`email`, `role`, `invitedAt`) |
| `PUT /api/v1/canvases/{canvasId}/invites/{email}` | Owner | 200 with `kind: "invite"`, or with `kind: "member"` when the email belongs to a member whose role changed |
| `DELETE /api/v1/canvases/{canvasId}/invites/{email}` | Owner | 204 |
| `DELETE /api/v1/canvases/{canvasId}/members/{subject}` | Owner | 204 |

- The `PUT` body is `{"role":"editor"}` or `{"role":"viewer"}` with `Content-Type: application/json`, and no other key.
- The server reads at most 4,096 body bytes. A larger body gets 400 `body-too-large` and `Connection: close`.
- The server compares emails in lower case.
- An API call never claims a canvas and never accepts an invite. Only a WebSocket connection does.
- A role change or a removal closes the member's connections on that canvas at once.

Each error carries a JSON body `{"error":"{code}"}`.

| Status | Codes |
|--------|-------|
| 400 | `invalid-path`, `invalid-canvas-id`, `invalid-email`, `invalid-subject`, `invalid-content-type`, `body-too-large`, `invalid-json`, `invalid-body`, `invalid-role` |
| 401 | `invalid-token` |
| 403 | `origin`, `not-member`, `not-owner` |
| 404 | `not-found`, `canvas-not-found`, `invite-not-found`, `member-not-found` |
| 409 | `is-owner` |
| 500 | `server-error` |

The server checks the origin first, then the path, then the token, then the membership, then the body.

## CORS

- A listed origin gets `Access-Control-Allow-Origin` set to that origin and `Vary: Origin` on every API answer.
- A preflight `OPTIONS` from a listed origin gets 204 with `Access-Control-Allow-Methods: GET, PUT, DELETE`, `Access-Control-Allow-Headers: Authorization, Content-Type`, and `Access-Control-Max-Age: 600`.
- An unlisted origin gets 403 `{"error":"origin"}` with no CORS headers, before any token check.
- A request with no `Origin` header gets no CORS headers.

## Log output

Each line on stdout is one JSON object. `createSyncServer` adds a `time` field in ISO 8601 form. No line holds a token, an email address, or an `Origin` value.

| `event` | Fields | When |
|---------|--------|------|
| `listening` | `port`, `storage` (`postgres` or `memory`) | `src/main.ts` starts (no `time` field) |
| `connected` | `canvasId`, `subject`, `role`, `socketId` | A client joins a canvas |
| `disconnected` | `canvasId`, `socketId` | A client leaves a canvas |
| `rejected` | `canvasId` (first 64 characters), `reason: "invalid-canvas-id"`, `socketId` | The server refuses a canvas id |
| `rejected` | `canvasId`, `reason` (`origin`, `invalid-token`, or `storage-error`), `socketId` | The server refuses a WebSocket connection |
| `rejected` | `canvasId`, `reason: "forbidden"`, `subject`, `socketId` | The server refuses a signed-in non-member |
| `rejected` | `reason` (`origin` or `invalid-token`) | The sharing API refuses a call |
| `auth-error` | `canvasId` and `socketId` on a connection, none on an API call | The verifier failed with an error other than `InvalidTokenError`. A `rejected` line follows. |
| `token-expired` | `canvasId`, `subject`, `socketId` | The token of an open connection expires. A token that has already expired gets `rejected` instead. |
| `connection-closed` | `canvasId`, `subject`, `reason: "access-changed"` | `closeConnections` closes a connection |
| `canvas-claimed` | `canvasId`, `subject` | The first signed-in opener claims a canvas |
| `invite-accepted` | `canvasId`, `subject`, `role` | An invite turns into membership |
| `invite-added` | `canvasId`, `actor` | The owner creates or updates an invite |
| `invite-removed` | `canvasId`, `actor` | The owner withdraws an invite |
| `role-changed` | `canvasId`, `actor` | The owner changes a member's role |
| `member-removed` | `canvasId`, `actor` | The owner removes a member |
| `api-error` | none | An API call fails with an error other than a refusal. The answer is 500. |
| `migrations-applied` | `versions` (list, empty when none ran) | Start-up finishes the migrations, with a database only |
| `canvas-loaded` | `canvasId`, `bytes` (0 for a new canvas) | The server reads a canvas from PostgreSQL |
| `canvas-stored` | `canvasId`, `bytes` | The server upserts a canvas into PostgreSQL |
| `storage-error` | `canvasId` (absent on an idle pool error), `code` | A query or an idle connection fails. The line holds the error code only. |

Storage log lines never hold the connection string or sticky text.

On a failed shutdown, `src/main.ts` writes `{"event":"shutdown-failed","error":...}` to stderr.

## Module exports

| Export | Contract |
|--------|----------|
| `createSyncServer(options)` | Starts a server. Options: `port`, optional `host`, optional `logger`, optional `databaseUrl`, `auth: { verifier }`, `allowedOrigins`, and optional `accessStore`. Resolves to `{ port, url, accessStore, closeConnections, stop }`. |
| `closeConnections(canvasId, subject)` | On the server object. Closes each open connection of that subject on that canvas, and returns the count. |
| `isValidCanvasId(id)` | Returns `true` only for ids that match `^[a-z0-9-]{1,64}$` |
| `isAllowedOrigin(origin, allowed)` | Returns `true` for a missing header, or for a trimmed header that equals a listed origin |
| `parseAllowedOrigins(value)` | Splits a comma-separated list, trims each entry, and drops empty ones |
| `MAX_ORIGIN_LENGTH` | 2048 |
| `createTokenVerifier(options)` | Options: `issuer`, `audience`, optional `jwksUrl`, optional `keySet`, and optional `now` (a clock in milliseconds, default `Date.now`). Returns a `TokenVerifier` whose `verify(token)` resolves a `VerifiedToken` or rejects with `InvalidTokenError`. |
| `InvalidTokenError` | The refusal error. Its `reason` reads `invalid-token`, and its message never holds the token. |
| `createMemoryAccessStore`, `createPostgresAccessStore` | The two `AccessStore` implementations, with the same rules |
| `SyncServerOptions`, `SyncServer`, `ConnectionContext`, `RequestHandler`, `Logger`, `LogEvent` | Types for the above |
| `AccessStore`, `AccessUser`, `CanvasAccess`, `Invite`, `InviteRole`, `Member`, `PutInviteResult`, `RemoveMemberResult`, `Role` | Access types |
| `TokenVerifier`, `TokenVerifierOptions`, `VerifiedToken` | Token types |

The `./testing` export points at `test/tokens.ts`. Its `createTestKeys()` makes a local RS256 key pair. It returns `sign`, `signForged`, a `verifier` that trusts only the local key, and `publicJwk`. It also exports `TEST_ISSUER`, `TEST_AUDIENCE`, and `TEST_ORIGIN`. Tests in other packages import it and never call Keycloak.

Port 0 asks the system for a free port. `url` reads `ws://127.0.0.1:{port}`. `stop()` destroys the server.

With `databaseUrl`, `createSyncServer` runs the migrations, then listens. It rejects when the database refuses. The server stores a canvas 500 ms after its last change and when the last client leaves. A store comes at most 2,000 ms after the first unsaved change. `stop()` stores every loaded canvas, then closes the connection pool. Without `databaseUrl`, canvases and access data stay in memory.

## Process

`src/main.ts` stops the server on `SIGINT` or `SIGTERM`. The stop stores every loaded canvas. It exits 0 on a clean stop and 1 on a failed stop.
