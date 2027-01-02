---
title: "Interface Contract: Sync Server"
summary: "The network, sharing API, agent API, format routes, event stream, presence, history, chat, proximity tickets, tutorial progress, update check, and module interfaces of the sync server."
status: "active"
version: "0.18.28"
---
# Interface Contract - Sync Server

**Component:** sync-server
**Package:** `@event-storming/sync-server`
**API spec:** `src/sync-server/docs/openapi.yaml`

## Network

| Interface | Detail |
|-----------|--------|
| `GET /health` | 200 with `Content-Type: application/json` and body `{"status":"ok"}`. A query string does not change the match. It needs no token and no origin. Any other method gets 404 `{"error":"not-found"}` (ADR-0128). |
| WebSocket upgrade | Hocuspocus protocol on `/`. The document name is the canvas id. The provider sends an access token or an agent token as its `token`. |
| Event stream | JSON WebSocket at `/api/v1/canvases/{canvasId}/events`, served by `ws`. See "Event stream" below. |
| Sharing API | REST under `/api/v1` on the same port. See "Sharing API" below and `openapi.yaml`. |
| Agent API | Agent token, sticky, format, export, and import routes under `/api/v1`. See "Agent tokens" and "Canvas routes" below, `openapi.yaml`, and `docs/agent-api.md`. |
| Presence and history | `GET /presence` and `GET /history` under each canvas, and stateless pushes over the Yjs WebSocket. See "Presence and history" below. |
| Chat | `POST /chat` and `GET /chat` under each canvas. Chat runs in the proximity service. See "Chat" below. |
| Voice | `POST /proximity/ticket` under each canvas. Voice runs in the proximity service. See "Proximity tickets" below. |
| Tutorial progress | `GET` and `PUT /tutorial-progress` under each canvas. See "Tutorial progress" below. |
| Workshop | `GET /workshop` under each canvas, the `self` push, and the `follow-view` relay over the Yjs WebSocket. See "Workshop" below. |
| Port | `PORT` environment variable, default 1234 |
| Bind address | `0.0.0.0` from `src/main.ts`. `127.0.0.1` by default from `createSyncServer`. |
| Message cap | 16 MiB per Yjs WebSocket message, so an offline diff syncs on reconnect (ADR-0087). 1 MiB per event stream message. Both use `maxPayload`. |

## Environment

| Variable | Read by | Effect |
|----------|---------|--------|
| `PORT` | `src/main.ts` | Listen port, an integer from 0 to 65535. Default 1234. |
| `DATABASE_URL` | `src/main.ts` | PostgreSQL connection string. Passed to `createSyncServer` as `databaseUrl`. |
| `SYNC_STORAGE` | `src/main.ts` | The value `memory` skips the database and keeps canvases, access data, agent tokens, and history in memory. Any other value, or none, needs `DATABASE_URL`. |
| `OIDC_ISSUER` | `src/main.ts` | Required. The token issuer, such as `http://localhost:8080/realms/eventstorming`. |
| `OIDC_AUDIENCE` | `src/main.ts` | The required token audience. Default `sync-server`. |
| `OIDC_JWKS_URL` | `src/main.ts` | The key set address. Default: the issuer plus `/protocol/openid-connect/certs`. |
| `ALLOWED_ORIGINS` | `src/main.ts` | Required. A comma-separated list of exact web origins. `parseAllowedOrigins` trims each entry and drops empty ones. |
| `PROXIMITY_PUBLIC_URL` | `src/proximity.ts` | The address of the proximity service that pages use, such as `https://chat.example.com` (ADR-0213). The five `PROXIMITY_` settings go together, or none is set. |
| `PROXIMITY_URL` | `src/proximity.ts` | The address of the service that this server uses, such as `http://proximity-server:1300`. |
| `PROXIMITY_TOKEN_URL` | `src/proximity.ts` | The token endpoint of the realm for the backend client. |
| `PROXIMITY_CLIENT_ID` | `src/proximity.ts` | The backend client, such as `event-storming-backend`. |
| `PROXIMITY_CLIENT_SECRET` | `src/proximity.ts` | Its secret, 16 to 512 characters. The server never logs it. |
| `TEAM_CLIENT_SECRET` | `src/teamConfig.ts` | Optional. The secret of the Keycloak client that manages people (ADR-0169). Without it the team API answers 503. |
| `TEAM_CLIENT_ID` | `src/teamConfig.ts` | That client's id. Default `sync-server-team`. |
| `TEAM_APP_CLIENT_ID` | `src/teamConfig.ts` | The client whose sign-in page the set-password email ends on. Default `canvas-web`. |
| `KEYCLOAK_URL` | `src/teamConfig.ts` | The Keycloak address that the server reaches, such as `http://keycloak:8080`. Default: the start of `OIDC_ISSUER`. |
| `SMTP_HOST` | `src/mailer.ts` | Optional. The mail server for the server's own mail (ADR-0175). Without it no such mail goes out. |
| `SMTP_PORT` | `src/mailer.ts` | The mail server port. Default 587. |
| `SMTP_FROM` | `src/mailer.ts` | The address the mail comes from. Required with `SMTP_HOST`. |
| `SMTP_USER` | `src/mailer.ts` | The mail account. Empty for a relay that knows the server by its address. |
| `SMTP_PASSWORD` | `src/mailer.ts` | The password of the mail account. The server never logs it. |
| `SMTP_STARTTLS` | `src/mailer.ts` | `false` turns off STARTTLS. Default `true`. |
| `APP_COMMIT` | `src/version.ts` | Optional. The commit of the build, which `GET /api/v1/version` names (0000213). The image passes it in, since it holds no git. A value that is not a hex hash reads as none. |
| `SUPPORT_EMAIL` | `src/main.ts` | Where requests about Owners go (0000160). Default `event-storming@martinmayer.tech`. |

`src/main.ts` checks its settings in this order and exits 1 on the first failure (ADR-0115). Each failure writes one JSON line to stderr.

| Missing setting | Line on stderr |
|-----------------|----------------|
| `OIDC_ISSUER` empty or unset | `{"event":"auth-config-missing","reason":"OIDC_ISSUER is not set"}` |
| `ALLOWED_ORIGINS` with no entry | `{"event":"origin-config-missing","reason":"ALLOWED_ORIGINS is not set"}` |
| `DATABASE_URL` unset, without `SYNC_STORAGE=memory` | `{"event":"storage-unavailable","reason":"DATABASE_URL is not set"}` |
| `PORT` not an integer from 0 to 65535 | `{"event":"port-config-invalid","reason":"PORT must be an integer from 0 to 65535"}` (ADR-0121) |
| Some but not all `PROXIMITY_` settings, a URL that is not http or https, or a short secret | `{"event":"proximity-config-invalid","reason":...}`. The reason names the setting and never holds the secret. |
| `TEAM_CLIENT_SECRET` set, with an issuer that has no `/realms/{realm}` or a bad `KEYCLOAK_URL` | `{"event":"team-config-invalid","reason":...}`. The reason never holds the secret. |
| A bad `SMTP_HOST`, `SMTP_PORT`, or `SMTP_FROM` | `{"event":"mail-config-invalid","reason":...}`. The reason never holds the password. |
| `SUPPORT_EMAIL` set to something that is not an email address | `{"event":"support-config-invalid","reason":"SUPPORT_EMAIL is not an email address"}` |

It writes `storage-unavailable` with the error `code` when the database refuses. It never prints the connection string. When the port cannot open, as with `EADDRINUSE`, it writes `{"event":"listen-failed","code":...}` (ADR-0121).

## WebSocket connection checks

Each connection passes these checks in order. A refusal ends the document connection with the reason, and the provider reports it through `onAuthenticationFailed`.

| Order | Hook | Check | Refusal reason |
|-------|------|-------|----------------|
| 1 | `onConnect` | The canvas id matches `^[a-z0-9-]{1,64}$` | `invalid-canvas-id` |
| 2 | `onConnect` | `isAllowedOrigin` passes the `Origin` header | `origin` |
| 2 | `onConnect` | The `epoch` query parameter of the URL is absent or equals the restore epoch (ADR-0214) | `restored` |
| 3 | `onAuthenticate` | The token verifier accepts the token, or the agent token store finds an active token of this canvas | `invalid-token` |
| 4 | `onAuthenticate` | The access store or the agent token store answers without an error | `storage-error` |
| 5 | `onAuthenticate` | `resolveRole` returns a role. An agent token takes its own role. | `forbidden` |
| 5 | `onAuthenticate` | A claim keeps the person within 500 owned canvases (ADR-0151) | `canvas-limit` |
| 6 | `beforeSync` | Each SyncStep2 and Update message passes the update check | `invalid-update` |

- The token verifier refuses an empty token, one over 8,192 characters, and one that is not a compact JWS, before any parse.
- `jose` then checks the signature with `RS256` or `ES256`, the issuer, the audience, and the expiry. It allows 30 s of clock skew on `nbf` and `iat`, and needs the `sub` and `exp` claims.
- A token at or past its `exp` fails at once with `invalid-token`, with no clock tolerance (ADR-0016). No connection opens on it, so the `connected` expiry timer and its `token-expired` close never start. The log shows one `rejected` line with `reason: "invalid-token"`.
- `resolveRole` claims an unclaimed canvas for the caller as owner. It turns a matching invite into membership when the token carries `email_verified: true`.
- A viewer connects with `connectionConfig.readOnly` set. Hocuspocus answers the provider with the scope `readonly` and drops each document update from it.
- An owner or an editor gets the scope `read-write`.
- At the token `exp`, the server closes the whole WebSocket with code 4401 and reason `token-expired`. The provider reconnects and sends a fresh token.
- `closeConnections` closes the WebSocket of each matching connection with code 4401 and reason `access-changed`.
- An `esa_` token goes to the agent token store, and any other token to the OIDC verifier. An agent token never claims a canvas or accepts an invite.
- An agent connection reads `agent:{tokenId}` as its subject. The server checks the token a second time after it reads the access version, so a revocation in between still refuses it.
- A viewer agent token connects read-only, as a viewer does.
- A refused update closes only the document of that connection, with reason `invalid-update`. The socket stays open, and the live document stays unchanged.

## Origin allowlist

- A request with no `Origin` header passes the origin check. It still needs a token.
- An `Origin` header that is empty or longer than 2,048 characters fails.
- Any other header passes only when its trimmed value equals a listed origin. The server never matches a pattern or a prefix.
- The same list guards the WebSocket upgrade, the event stream upgrade, and every path under `/api`.

## Sharing API

The routes follow `openapi.yaml` (ADR-0015). Each call needs `Authorization: Bearer {access token}`.

| Method and path | Who | Success |
|-----------------|-----|---------|
| `GET /api/v1/canvases/{canvasId}/members` | Any member | 200 with `canvasId`, the caller's `role`, `members` (`subject`, `email`, `role`), and `invites` (`email`, `role`, `invitedAt`) |
| `PUT /api/v1/canvases/{canvasId}/invites/{email}` | Owner or editor, or an editor agent token | 200 with `kind: "invite"` and a `delivery` object, or with `kind: "member"` when the email belongs to a member whose role changed. An optional `account` of `guest` or `member` sets what a new address becomes (ADR-0231, ADR-0232). |
| `POST /api/v1/canvases/{canvasId}/invites/{email}/email` | Owner or editor, or an editor agent token | 200 with the `delivery` of a fresh attempt, or 404 `invite-not-found` (ADR-0232) |
| `DELETE /api/v1/canvases/{canvasId}/invites/{email}` | Owner | 204 |
| `DELETE /api/v1/canvases/{canvasId}/members/{subject}` | Owner | 204 |

- Each caller may make 300 REST calls in 10 s across every route and canvas, and 100 of them may write. The next one gets 429 `rate-limited` (ADR-0151).
- The `PUT` body is `{"role":"editor"}` or `{"role":"viewer"}` with `Content-Type: application/json`, and no other key.
- The server reads at most 4,096 body bytes. A larger body gets 400 `body-too-large` and `Connection: close`.
- On every route, the server sends that answer at once, so the client can read it. It then drops at most 32 MiB of the upload for at most 5 s, and closes (ADR-0159).
- The server compares emails in lower case. It checks the 254-code-point limit after lower-casing, since a few characters, such as U+0130, grow (ADR-0099, ADR-0124).
- An editor invites only an email that no member or pending invite holds. Any other email gets 409 `already-shared`, and nothing changes. A viewer's invite gets 403 `not-editor` (ADR-0170).
- An owner's invite to their own verified email gets 409 `is-owner`, even when their member row holds no email (ADR-0085).
- A WebSocket connection with a verified email of at most 254 characters in lower case updates the member row when it differs (ADR-0085, ADR-0099).
- An API call never claims a canvas and never accepts an invite. Only a WebSocket connection does.
- A role change or a removal closes the member's Yjs connections on that canvas at once. A role change keeps the member's event streams open (ADR-0084).
- A re-invite with the member's current role answers 200, closes nothing, and writes no `role-changed` log line (ADR-0084).
- Both access stores list invites by invite time. A re-invite moves the email to the end of the list (ADR-0110).

Each error carries a JSON body `{"error":"{code}"}`.

| Status | Codes |
|--------|-------|
| 400 | `invalid-path`, `invalid-canvas-id`, `invalid-email`, `invalid-subject`, `invalid-content-type`, `body-too-large`, `invalid-json`, `invalid-body`, `invalid-role` |
| 401 | `invalid-token` |
| 403 | `origin`, `not-member`, `not-editor`, `not-owner` |
| 404 | `not-found`, `canvas-not-found`, `invite-not-found`, `member-not-found` |
| 409 | `is-owner`, `already-shared` |
| 429 | `rate-limited` |
| 500 | `server-error` |

The server checks the origin first, then the path, then the token, then the membership, then the body.

An agent token on a sharing route gets 403 `not-member`, because an agent subject holds no member row.

## Agent tokens

The owner routes follow `openapi.yaml` (ADR-0019). Only the owner calls them, with an OIDC access token.

| Method and path | Success |
|-----------------|---------|
| `GET /api/v1/canvases/{canvasId}/agent-tokens` | 200 with the active tokens and the tokens that expired in the last 90 days, oldest first. Each holds `id`, `name`, `role`, `createdBy`, `createdAt`, `expiresAt`, and `status` (ADR-0211). |
| `POST /api/v1/canvases/{canvasId}/agent-tokens` | 201 with the same fields and the secret `token`, once |
| `DELETE /api/v1/canvases/{canvasId}/agent-tokens/{tokenId}` | 204. The server closes the token's Yjs connections and event streams with 4401. An expired token leaves the list too. |
| `POST /api/v1/canvases/{canvasId}/agent-tokens/{tokenId}/rotate` | 200 with the token and its new secret `token`, once. The body takes at most one expiry field. The old secret's connections close (ADR-0211). |

- The create body is `{"name", "role"}` plus at most one expiry field, `expiresInHours`, `expiresIn`, or `expiresInDays`, with no other key. `name` holds 1 to 64 characters with no control characters, no lone surrogate, and no `@`. At least one must be visible (ADR-0086, ADR-0100, ADR-0130). If a stored name holds `@`, the caller resolver shows "Agent " plus the first 8 characters of the token id instead. `role` is `editor` or `viewer`. `expiresInHours` is an integer from 6 to 8760. `expiresIn` is one of `6h`, `12h`, `1d`, `3d`, `7d`, `14d`, `30d`, `60d`, `90d`, `6mo` (4380 hours), and `12mo` (8760 hours). `expiresInDays` is an integer from 1 to 365, which the server maps to hours. With no expiry field the token ends after 7 days. Two expiry fields get 400 `invalid-body` (ADR-0197).
- A secret reads `esa_` plus 43 base64url characters from 32 random bytes. The store keeps its SHA-256 hash and compares it with `timingSafeEqual`.
- A canvas holds at most 20 active tokens.

| Status | Codes |
|--------|-------|
| 400 | `invalid-body`, `body-too-large`, `invalid-path` |
| 401 | `invalid-token` |
| 403 | `origin`, `human-only`, `not-member`, `not-owner` |
| 404 | `canvas-not-found`, `token-not-found` |
| 409 | `token-limit` |
| 429 | `rate-limited` |
| 500 | `server-error` |

The owner routes list and revoke canvas tokens only. Team tokens live under the team routes below.

## Team agent tokens

`GET /api/v1/canvases/{canvasId}/team-tokens` lets any board member read the active team tokens that work on the board (ADR-0195). It answers 200 with `{"tokens"}`, each with `id`, `name`, `role`, `createdAt`, and `expiresAt`, and never a secret. An agent token gets 403 `human-only`, a non-member 403 `not-member`, and an unknown board 404 `canvas-not-found`.

`src/teamAgentTokens.ts` serves the team routes of ADR-0194. Only a team Owner or Admin calls them, with an OIDC access token.

| Method and path | Success |
|-----------------|---------|
| `GET /api/v1/team/agent-tokens` | 200 with `{"tokens"}`, every active and recently expired token of the server, oldest first. Each holds `id`, `name`, `role`, `scope`, `canvasId`, `boards` (`canvasId`, `name`), `issuer` (`id`, `name`), `createdAt`, `expiresAt`, and `status` (ADR-0211). |
| `POST /api/v1/team/agent-tokens` | 201 with a team token record and the secret `token`, once |
| `DELETE /api/v1/team/agent-tokens/{tokenId}` | 204. Revokes a token of either scope and closes its Yjs connections and event streams on each of its boards at once. |
| `POST /api/v1/team/agent-tokens/{tokenId}/rotate` | 200 with the team token record and its new secret `token`, once. Rotates or regenerates a token of either scope and closes the old secret's connections on each board (ADR-0211). |

- The issue body follows the canvas token body: `{"name", "role"}` plus at most one expiry field, with no other key.
- A team token has `scope: "team"` and `canvasId: null`. `boards` lists the boards it created. An issuer the team no longer knows reads `Removed person`.
- The team holds at most 20 active team tokens (`MAX_ACTIVE_TEAM_TOKENS`). Each team token creates at most 100 boards (`MAX_TEAM_TOKEN_BOARDS`).
- Removing a person revokes every token they issued, team tokens included, and closes the connections on each board.
- A Member gets 403 `not-allowed`, and an agent token gets 403 `human-only`.

| Status | Codes |
|--------|-------|
| 400 | `invalid-body`, `body-too-large`, `invalid-token-id` |
| 401 | `invalid-token` |
| 403 | `origin`, `human-only`, `not-allowed` |
| 404 | `token-not-found` |
| 409 | `token-limit` |
| 429 | `rate-limited` |
| 503 | `team-unavailable`, without `TEAM_CLIENT_SECRET` |

## Canvas routes

`src/canvasApi.ts` serves the routes in `CANVAS_API_ROUTES` (ADR-0021). Each route accepts an OIDC access token or an agent token of the canvas.

| Method and path | Who | Success |
|-----------------|-----|---------|
| `GET /api/v1/canvases/{canvasId}/stickies` | Any member or token | 200 with every sticky in `listStickies` order. An optional `kind` keeps the stickies of that kind only. |
| `POST /api/v1/canvases/{canvasId}/stickies` | Owner, editor, editor token | 201 with the sticky |
| `POST /api/v1/canvases/{canvasId}/sticky-batches` | Owner, editor, editor token | 201 with `{"batch", "stickies", "lanes", "frames", "connectors"}`, each object in request order with its key (ADR-0194, ADR-0197) |
| `POST /api/v1/canvases/{canvasId}/arrange` | Owner, editor, editor token | 200 with `{"moved", "lanes", "frames", "batch"?}`, the counts that **Tidy up** changed and the batch of its moves (ADR-0197, ADR-0202) |
| `POST /api/v1/canvases/{canvasId}/pivotal-events` | Owner, editor, editor token | 201 with `{"batch", "sticky", "moved"}`, a pivotal event in a free column and the moves that made room (ADR-0202) |
| `GET /api/v1/canvases/{canvasId}/stickies/{stickyId}` | Any member or token | 200 with the sticky |
| `PATCH /api/v1/canvases/{canvasId}/stickies/{stickyId}` | Owner, editor, editor token | 200 with the sticky after the edit |
| `DELETE /api/v1/canvases/{canvasId}/stickies/{stickyId}` | Owner, editor, editor token | 204 |
| `GET /api/v1/canvases/{canvasId}/export` | Any member or token | 200 with the version 2 canvas file |
| `GET /api/v1/canvases/{canvasId}/image` | Any member or token | 200 with a PNG or an SVG of the board, drawn by the shared renderer (ADR-0203). The query takes `format`, `background`, `scale`, `maxSide`, `include`, and `area` with `id`, `ids`, or `x`, `y`, `width`, and `height`. |
| `GET /api/v1/canvases/{canvasId}/report` | Any member or token | 200 with the wrap-up report as `text/markdown`, or as `text/csv` with `format=csv`, built by the shared board-model builder (ADR-0208) |
| `GET /api/v1/canvases/{canvasId}/snapshots` | Any member or token | 200 with `{"snapshots"}`, newest first. Each holds `canDelete` for the caller (ADR-0210). |
| `POST /api/v1/canvases/{canvasId}/snapshots` | Owner, editor, editor token | 201 with the snapshot. The body is `{}` or `{"name"}`. |
| `GET /api/v1/canvases/{canvasId}/snapshots/compare` | Any member or token | 200 with `{"from", "to", "changes"}` for the `from` and `to` query ids |
| `GET /api/v1/canvases/{canvasId}/snapshots/{snapshotId}` | Any member or token | 200 with `{"snapshot", "board"}` |
| `GET /api/v1/canvases/{canvasId}/snapshots/{snapshotId}/image`, `/report`, and `/export` | Any member or token | 200 with the snapshot's picture, report, or canvas file, with the same query as the live route |
| `GET /api/v1/canvases/{canvasId}/snapshots/{snapshotId}/state` | Any member with an OIDC token. An agent token gets 403 `forbidden`. | 200 with the Yjs state as `application/octet-stream` |
| `DELETE /api/v1/canvases/{canvasId}/snapshots/{snapshotId}` | The owner, or the editor or editor token that saved it | 204 |
| `POST /api/v1/canvases/{canvasId}/import` | Owner, editor, editor token | 200 with `{"imported", "skipped"}` |
| `GET /api/v1/canvases/{canvasId}/format` | Any member or token | 200 with `{"format"}` |
| `PUT /api/v1/canvases/{canvasId}/format` | Owner, editor, editor token | 200 with `{"format"}` after the change |
| `GET /api/v1/canvases/{canvasId}/phase` | Any member or token | Deprecated alias (ADR-0198): 200 with `{"phase"}` |
| `PUT /api/v1/canvases/{canvasId}/phase` | Owner, editor, editor token | Deprecated alias (ADR-0198): 200 with `{"phase"}` after the change |
| `GET /api/v1/canvases/{canvasId}/name` | Any member or token | 200 with `{"name"}`. A canvas with no name reads `Untitled canvas`. |
| `PUT /api/v1/canvases/{canvasId}/name` | Owner, editor, editor token | 200 with `{"name"}` after the trim. A bad name gets 400 `invalid-name` (ADR-0181). |
| `GET /api/v1/canvases/{canvasId}/lanes` and `/frames` and `/connectors` | Any member or token | 200 with `{"lanes"}`, `{"frames"}`, or `{"connectors"}` (ADR-0190) |
| `POST /api/v1/canvases/{canvasId}/lanes` and `/frames` and `/connectors` | Owner, editor, editor token | 201 with the lane, frame, or connector |
| `PATCH /api/v1/canvases/{canvasId}/lanes/{laneId}` and `/frames/{frameId}` | Owner, editor, editor token | 200 with the lane or frame after the edit |
| `DELETE /api/v1/canvases/{canvasId}/lanes/{laneId}` and `/frames/{frameId}` and `/connectors/{connectorId}` | Owner, editor, editor token | 204 |
| `GET /api/v1/canvases/{canvasId}/workshop` | Any member or token | 200 with `{"step", "holdHotspots", "timer", "narrator", "vote", "progress", "reactionsHidden", "guideDone"}`. The vote holds ranked `results` only after the reveal (ADR-0191). `guideDone` lists the guide steps the owner ticked (ADR-0207). |
| `GET /api/v1/canvases/{canvasId}/presence` | Any member or token | 200 with `{"actors"}` |
| `GET /api/v1/canvases/{canvasId}/history` | Any member or token | 200 with `{"entries", "next"}` |
| `POST /api/v1/canvases/{canvasId}/chat` | Any agent token. A person's token gets 403 `forbidden`. | 201 with the message |
| `GET /api/v1/canvases/{canvasId}/chat` | Any member or token | 200 with `{"messages", "cursor"}` |
| `POST /api/v1/canvases/{canvasId}/proximity/ticket` | Any member with an OIDC token. An agent token gets 403 `forbidden`. | 201 with `{"url", "space", "ticket", "expiresAt"}` |
| `GET /api/v1/canvases/{canvasId}/tutorial-progress` | Any member with an OIDC token. An agent token gets 403 `forbidden`. | 200 with the caller's record, or 204 |
| `PUT /api/v1/canvases/{canvasId}/tutorial-progress` | Any member with an OIDC token. An agent token gets 403 `forbidden`. | 204 |

- A read opens a direct connection, reads, and disconnects with `{ unloadImmediately: false }`.
- A sticky body takes any kind in `STICKY_KINDS`, the `glossary` of ADR-0193 included. It also takes the flags `pivotal`, `validated`, `resolved`, and `rephrase` as booleans. A flag of `false` deletes the key, and a non-boolean flag gets 400.
- The sticky routes match `{stickyId}` in any case. An import before ADR-0077 may have stored an upper-case key. The answer carries the key as stored.
- A write builds its change on a replica of the live state and checks the diff with `checkUpdate`. It then applies the diff to the live document in one transaction. No await sits between the check and the apply.
- Each write checks the token, canvas, and role again after its body arrives (ADR-0149). A document write runs that check once its direct connection is open. A refusal gives the same answer as the first check.
- The transaction origin carries a `RestContext` with the actor, so the event stream names the writer.
- REST writes share one Yjs client id per server.
- A sticky body holds at most 8,192 bytes (`MAX_STICKY_BODY_BYTES`, ADR-0029). An import body holds at most 5 MiB.
- A sticky batch body is `{"stickies"?, "lanes"?, "frames"?, "connectors"?, "layout"?}` of at most 256 KiB (`MAX_BATCH_BODY_BYTES`), parsed by `parseStickyBatch` (ADR-0197). It needs at least one object and takes up to 200 stickies, 20 lanes, 50 frames, and 400 connectors. A sticky may carry a `key`, a `lane`, and the deprecated `pivotalLabel`. A connector end names a sticky key of the batch or a sticky id on the board.
- The batch writes every object in one transaction, each with the caller as `author` and one new `batch` id. It lands as finished work with no keep step. An unknown lane or connector end gets 400 `invalid-batch` and writes nothing.
- Every 20 objects of a batch take one write from the rate limit (`BATCH_STICKIES_PER_WRITE`). The layout reads the live board, and a Yjs client gets the batch in one update.
- `POST /arrange` takes `{}` or no body, and anything else gets 400 `invalid-body`. It runs `arrangeBoard` on the live board in one write, so a Yjs client gets the tidy in one update. A viewer gets 403 `read-only` (ADR-0197).
- A sticky body also takes the deprecated `pivotalLabel` on a domain event. A string marks the event pivotal and keeps no text, and `null` changes nothing (ADR-0198).
- A sticky body may hold `note`, at most 500 characters. A patch `note` of "" clears it. A sticky answer holds `note` only when the sticky has one.
- `kind` takes one of `STICKY_KINDS`. A bad or repeated `kind` gets 400 `invalid-query`.
- `PUT /format` takes `{"format"}`, and the deprecated `PUT /phase` takes `{"phase"}`, with no other key, at most 4,096 bytes. An unknown format, an extra key, or bad JSON gets 400 `invalid-body`.
- Both routes write the `canvas` root through `setFormat` (ADR-0024, ADR-0198). A matching format writes nothing. No route refuses a sticky kind because of the format.
- An import of a file that names a `workshopFormat`, or the older `phase`, sets the workshop format.
- The name routes write the `canvas` root through `setCanvasName`. An import sets the name only on a canvas with no name (ADR-0181).

| Status | Codes |
|--------|-------|
| 400 | `invalid-body` (malformed canvas id or sticky id), `invalid-batch`, `invalid-name`, `invalid-sticky`, `invalid-lane`, `invalid-frame`, `invalid-connector`, `invalid-canvas-file`, `body-too-large`, `invalid-query` (history, the `kind` filter, image options, and the report `format`) |
| 401 | `invalid-token` |
| 403 | `origin`, `forbidden`, `read-only` |
| 404 | `canvas-not-found`, `sticky-not-found`, `lane-not-found`, `frame-not-found`, `connector-not-found`, `stickies-not-found` (an image of stickies the board lacks), `snapshot-not-found` |
| 423 | `sticky-locked`, with `heldBy`, for a `PATCH` or `DELETE` on a sticky that another person holds in the app (ADR-0209) |
| 409 | `canvas-full`, for an add, a batch, or an import past 20,000 stickies, 50 lanes, 500 frames, or 20,000 connectors. `snapshot-limit` for a 51st snapshot, and `snapshot-too-large` for a board past 8 MiB (ADR-0210). |
| 429 | `rate-limited` (every route, with lower limits for chat, tutorial progress, and images) |
| 500 | `server-error` |

`src/boardImage.ts` draws the image route (ADR-0203). It builds the SVG with `@event-storming/board-model/image`, measures text with the Inter font files, and turns the SVG into a PNG with `@resvg/resvg-wasm`. A PNG stays within 4,096 pixels on its longest side, and `maxSide` takes 64 to 4,096. Each caller gets 10 images a minute. The PNG holds the board name, the export time, and the program name as text chunks. Every image reply carries `Cache-Control: no-store`.

`GET /report` reads the board document and answers `buildBoardReport` as Markdown or CSV (ADR-0208). Votes show only after the reveal, and reactions hide while the owner hides them. `format` takes `markdown`, the default, or `csv`. Another value or a repeated key gets 400 `invalid-query`. The Inter font reader now lives in board-model, and `src/boardImage.ts` re-exports it.

`src/snapshots.ts` keeps the board snapshots of ADR-0210:

- A snapshot holds the board document from `snapshotState`. It leaves out the ballots of an unrevealed vote and the reactions while they hide, and it never holds awareness state.
- `createPostgresSnapshotStore` writes `canvas_snapshots` under a transaction advisory lock per canvas. `createMemorySnapshotStore` keeps the same caps in memory.
- A canvas holds at most 50 snapshots (`MAX_SNAPSHOTS`) of at most 8 MiB each (`MAX_SNAPSHOT_BYTES`). A save body holds at most 1 KiB.
- `createSnapshotRecorder` watches the workshop `step`. A change from a live connection saves an automatic snapshot named after the step that ended. It skips a board that matches the newest snapshot, and at the cap it replaces the oldest automatic one.
- Each save sends the `snapshot` push. The image, report, and export routes of a snapshot read its stored document with the live route's code.
- A bad snapshot id or compare query gets 400 `invalid-query`. A body other than `{}` or `{"name"}` gets 400 `invalid-body`.

A write that the update check refuses gets `invalid-sticky`, or `invalid-canvas-file` for an import. The canvas stays unchanged.

`src/canvasList.ts` serves `GET /api/v1/canvases` for a person with an OIDC token (ADR-0181). It answers 200 with `{"canvases"}`, newest change first, at most 1,000 entries. Each entry holds `canvasId`, `name`, `role`, `format`, a deprecated copy `phase`, `changedAt`, `preview`, and `invited`. A canvas token gets 403 `team-token-required`, which names the team token it lacks (ADR-0197). A missing or bad token gets 401. A team token lists the boards it created, each with the token's role and `invited: false` (ADR-0194).

`POST /api/v1/canvases` creates a board for a team token (ADR-0194). It takes no body or `{}`, and answers 201 with `{"canvasId", "name", "role"}`. The new id is a random UUID. The token's issuer owns the board, and the token works there with its own role.

- A person gets 403 `team-token-only`, and a canvas token gets 403 `team-token-required` (ADR-0197). A viewer team token gets 403 `read-only`.
- Any other body gets 400 `invalid-body`.
- A token with 100 boards gets 409 `board-limit`. An issuer at the owner cap of ADR-0151 gets 409 `canvas-limit`.
- If the token record fails after the claim, the server deletes the claimed board through `releaseClaim`. A token revoked meanwhile gets 401 `invalid-token`, and a token filled meanwhile gets 409 `board-limit` (ADR-0195).
- A team token reaches only the boards it created. Any other board answers 401 `invalid-token` over REST, Yjs, and the event stream.

## Event stream

`src/events.ts` serves `GET /api/v1/canvases/{canvasId}/events` with `ws` in `noServer` mode. The Hocuspocus `onUpgrade` hook hands it each matching upgrade (Q-23).

- The token comes from the `Authorization: Bearer` header, or else from the WebSocket subprotocol `bearer.{token}`. The server never reads it from the URL (ADR-0157). A token over 8,192 characters fails.
- When a client offers the subprotocol `event-storming.v1`, the server picks it. It picks no other name.
- The server checks the origin, the canvas id, the token, the canvas, and then the role. A refusal answers a plain HTTP status with `{"error": code}`: 400 `invalid-body`, 401 `invalid-token`, 403 `origin` or `forbidden`, 404 `canvas-not-found`, or 500 `server-error`.
- The first message is `{"type": "snapshot", "stickies": [...]}`. Later messages are `sticky.added`, `sticky.updated` with the edited fields under `changes`, and `sticky.deleted`. Each carries `stickyId` and `actor: {kind, id}`.
- The snapshot and `sticky.added` carry a sticky `note` only when it is not empty, as `GET /stickies` does (ADR-0102). `changes` names `text`, `kind`, `note`, `x`, and `y`. A cleared note reads as `""`.
- A format change sends no message. A reader calls `GET /format` instead.
- One direct connection per canvas keeps the canvas loaded for its streams. An `observeDeep` listener on the sticky map feeds every stream.
- The stream answers `{"type": "ping"}` with `{"type": "pong"}` and ignores every other client message. `ws` answers protocol pings.

| Close code | Reason | When |
|------------|--------|------|
| 4401 | `access-changed` | `closeConnections` runs for the subject: revocation or removal. A role change keeps the stream open (ADR-0084). |
| 4401 | `token-expired` | The token reaches its expiry |
| 1009 | none | A client message exceeds 1 MiB (`maxPayload`) |
| 1001 | `server-stop` | `stop()` runs |
| 1011 | `canvas-unavailable` | The canvas fails to load |

## Presence and history

`src/presence.ts` keeps the presence registry, and `src/history.ts` keeps the history store and the history recorder (ADR-0023).

### Display names

- A person's name is the verified `preferred_username` of any length, cut to 64 code points (ADR-0114). With no such claim, or a claim that holds `@`, it reads "Person " plus the first 8 code points of the subject.
- An agent's name is its token name.
- Names come from the verified token only. Client awareness state never feeds presence or history, and no name holds an email.

### Awareness state

`src/awarenessFilter.ts` filters each awareness update before Hocuspocus relays it (ADR-0150).

- A state keeps its `heartbeat` number, a checked `cursor`, a checked `editing`, and a checked `voice`. Every other field goes (ADR-0209).
- `voice` holds a voice icon's `{x, y, heading}`, rounded to whole units and degrees, or null outside nearby voice (ADR-0218).
- `cursor` holds `{x, y}` within the board bounds, or null. `editing` holds `{ids, mode}` with 1 to 100 sticky ids and a mode of `add`, `edit`, or `drag`, or null. A field of the wrong shape goes.
- The filter stamps each state with `user: {id, name}` from the verified token. It adds `fullName` from clean `given_name` and `family_name` claims (ADR-0239). It stamps `editing.since` with the server clock. The stamp stays while the ids stay the same.
- When a connection starts to hold a new set of ids, the server sends it a stateless `{"type":"edit-start","since":n}` message.
- A connection speaks for the first client id it sends. An id that another person's live connection holds stays theirs.
- Each connection may send 40 updates in 10 s. The server drops the rest and keeps the connection open.

### Sticky locks

The filter keeps one claim per connection that holds stickies (ADR-0209).

- `lockOf(canvasId, stickyId)` gives the holder. The earliest `since` wins, and the lower client id breaks a tie.
- A claim ends when its state holds null `editing`, when the state goes, or when the connection closes. A claim with no update for 12 s (`LOCK_TIMEOUT_MS`) ends too.
- `PATCH` and `DELETE` on a held sticky answer 423 `sticky-locked` with `heldBy`, the holder's name. A call with the holder's own subject passes.
- The server refuses no live Yjs update for a lock. A refusal would close the link with `invalid-update`.

### Message pace

`src/messagePace.ts` slows a sender of too many live messages (ADR-0161).

- Each person or agent may send 200 messages and 4 MiB a second, across all connections. After a quiet time, 1,000 messages or 16 MiB pass at once.
- A message past the pace waits. The server drops none, keeps the connection open, and stops reading that socket.
- A request for the whole canvas counts as 10 messages.
- A close ends each wait, and the messages that arrived still run. After a change of access, the server drops them.

### Presence registry

- One in-memory map per canvas holds one entry per actor: `kind`, `id`, `name`, and `lastSeenAt` in ISO form. The `id` is the subject or the agent token id, as on the event stream.
- A Yjs connection or an open event stream holds the actor present until it closes.
- Each canvas route call that passes every 403 check keeps its caller present for 60 s (`REST_PRESENCE_MS`, ADR-0134). A later call restarts the 60 s.
- The list sorts persons first, then agents, each by name and then by id.
- A restart clears the registry. Nothing stores it.

### History recorder

- `afterLoadDocument` attaches the recorder to the sticky map of each loaded canvas, and `afterUnloadDocument` detaches it. It records every writer, with or without an event stream.
- Each `sticky.added`, `sticky.updated`, and `sticky.deleted` change gives one entry with action `add`, `update`, or `delete`. A move or a kind change counts as `update`.
- An `update` by the same actor to the same sticky within 5 s (`MERGE_WINDOW_MS`) merges into that actor's latest entry. That entry must be an `add` or `update` (ADR-0088). The merge sets `at`, the sticky kind, and `excerpt` again and keeps the id (ADR-0105).
- The excerpt holds the first 80 code points of the sticky text. A delete keeps the kind and the text from before it.
- The excerpt swaps each U+0000 for U+FFFD, because PostgreSQL text refuses it (ADR-0081).
- One write queue per canvas keeps the entries in change order. `stop()` waits for the queues to settle.
- A queued `update` absorbs a later `update` by the same actor to the same sticky that comes within 5 s of it. It takes the later time, kind, and excerpt. The stored entries match the result with no coalescing (ADR-0028).
- An `add` or `delete` ends coalescing for that actor and sticky.
- Each canvas queue holds at most 1,000 writes (`HISTORY_QUEUE_CAP`). Past that, the recorder drops the entry and logs `history-dropped`.
- A canvas never holds more than 10,000 entries (`HISTORY_CAP`). The Postgres store trims on its first insert per canvas after start, then on every 100th (`HISTORY_TRIM_EVERY`). A trim keeps the newest 9,901. The memory store keeps the newest 10,000 on each insert.
- A failed write logs `history-write-failed` and drops the entry. The canvas edit still stands.

### Routes

- `GET /presence` answers `{"actors": [...]}` from the registry. The call itself counts the caller as present.
- `GET /history` answers `{"entries": [...], "next"}`, newest first. `before` takes 1 to 19 digits. `limit` takes an integer from 1 to 100, 50 by default.
- A bad or repeated `before` or `limit` gets 400 `invalid-query` before any store read.
- `next` holds the id of the oldest entry in the page, or null on the last page.
- Neither route opens the canvas document.

### Stateless pushes

The server sends JSON messages over each Hocuspocus connection of the canvas with `sendStateless`. They never change the Yjs document.

| Message | When |
|---------|------|
| `{"type": "presence", "actors": [...]}` | The presence list of the canvas changes. A new connection gets the current list at once. |
| `{"type": "history", "entry": {...}}` | The recorder writes or merges an entry |
| `{"type": "snapshot", "snapshot": {...}}` | A save or a step change stores a snapshot. The saver shows as `{kind, name}` with no subject (ADR-0210). |
| `{"type": "self", "id", "name", "role"}` | Once, when a connection connects. It tells the page its own subject, verified name, and role (ADR-0191). |
| `{"type": "epoch", "epoch"}` | Once, when a connection connects. It tells the page the restore epoch, which the page names in its sync URL from then on (ADR-0214). |
| `{"type": "follow-view", "x", "y", "scale"}` | The narrator's page sends its view. See "Workshop" below. |

## Chat

`src/proximityChat.ts` passes the chat routes to the message routes of the proximity service (ADR-0035, ADR-0213). People chat from the page through the SDK, in the same space as voice.

- `POST /chat` takes `{"text", "x", "y"}` with no other key, at most 8,192 bytes, so 500 escaped emoji fit (ADR-0098). Text holds 1 to 500 code points after a trim.
- A control character other than a line feed or tab, a bad point, an extra key, or bad JSON gets 400 `invalid-body`. A refused body never reaches the service.
- Only an agent token may post. A person's token gets 403 `forbidden` before the server reads the body. The service posts as the agent, with the token id and name.
- The service refuses a point past 1e9, so the route clamps it to 1e9. The answer holds the point the agent sent.
- The service allows each sender 10 messages in 10 s, across all canvases. The next one gets 429 `rate-limited`.
- A message holds `seq`, `at`, `actor`, `text`, `x`, and `y`. `actor` holds `kind`, `id`, and `name`, never an email. A person the service shows with no name reads as `Someone`.
- `GET /chat` reads the latest 200 messages of the space, and answers `{"messages": [...], "cursor"}`, oldest first, above `after`. `after` takes 1 to 15 digits.
- `x` and `y` come together. With them, the route keeps the messages within `CHAT_RADIUS` (1,000 canvas units). One alone gets 400 `invalid-query`.
- The service keeps at most 200 messages and 24 hours per canvas. A restart of the service clears them.
- The service names each message by an id. The route numbers each new id in memory, from one counter for all canvases, so `seq` and `cursor` never go back while the server runs. Before it numbers an agent's post, the route reads the space, so the post takes a number after people's earlier messages.
- A read drops the numbers of ids that the service no longer lists. A canvas untouched for 24 hours drops its numbers, and so does a canvas with no message left. A canvas keeps at most 400 numbers.
- On a canvas with no message, `cursor` is the highest `seq` of any canvas. The OpenAPI spec calls this cursor the sequence floor (ADR-0132).
- A restart of the sync server numbers the kept messages again from 1. An `after` above every number counts as 0.
- Without the proximity service, or while it is down, both routes answer 503 `proximity-unavailable` after the access checks.
- Chat never enters the canvas document, the history, the event stream, or a log line.

## Proximity tickets

`src/proximity.ts` is the client of the proximity service (ADR-0213).

- `POST /proximity/ticket` answers 201 `{"url", "space", "ticket", "expiresAt"}` to a person with canvas access, viewers included. An agent token gets 403 `forbidden`. Without the settings, or when the service gives no ticket, it answers 503 `proximity-unavailable`. A 429 of the service gives 429 `rate-limited`.
- The space is `canvas:{canvasId}`. The ticket names the subject of the checked token.
- On `access-lost`, the server calls `DELETE /api/v1/spaces/{space}/people/{subject}` of the service. It tries again after a failure, from 1 s and doubling to 30 s, until it works or the person has access again.
- A failed call logs `proximity-call-failed` with `step` and `reason`, a status or an error code. It never logs a token or the secret.

## Tutorial progress

`src/tutorialProgress.ts` keeps one progress record per person and canvas (ADR-0045).

- The subject comes from the verified token. No path or body names one, so a caller reaches only their own record.
- `PUT` replaces the record. The body must hold version 3, a step id of 1 to 64 code points, and a snapshot. It may hold at most 3 event names of at most 32 code points (ADR-0109), and needs a boolean `heard`.
- A bad body answers 400 `invalid-body`. A body over 262,144 bytes answers 400 `body-too-large`.
- A body with U+0000 in any string or key counts as bad, because jsonb refuses it. So does a body nested 32 levels or more (ADR-0081).
- A lone surrogate in any string or key also counts as bad, since jsonb refuses it too (ADR-0100).
- A `start.stickies` item that is not an object counts as bad, as the OpenAPI schema states (ADR-0108).
- canvas-web owns the record format (ADR-0044) and checks each field again when it loads a record.
- No log line holds a record.

## Workshop

`src/workshopRelay.ts` and the update check carry the workshop of ADR-0191.

- On connect, each connection gets the `self` push. For a writable connection the server also writes the verified name to the `people` root. A name that fails the canvas name rule reads `Someone`.
- A page sends `{"type": "follow-view", "x", "y", "scale"}` of at most 200 bytes, with a scale from 0.1 to 4.
- The server relays it to every other connection of the canvas only when the sender is an owner whom the `workshop` root names as `narrator`. It drops any other follow-view in silence.
- Each connection may send 40 follow-view messages per 4 s. The page sends at most one per 150 ms.
- A REST create records the caller's subject as the sticky's `author`. For an agent token the subject reads `agent:{tokenId}`.
- An agent's REST write also records its token name under `agent:{tokenId}` in the `people` root, in the same transaction. Every page can then name the agent's stickies after the agent leaves. A read records nothing (ADR-0197).
- `GET /workshop` reads the state and never writes. While a vote runs, `vote` gives `state`, `votesEach`, and `voters`, and `results` appear only after the reveal.
- An owner's change to the `workshop` root may also set `askedMissing`, the wrap-up tick of ADR-0193. The check takes only `true`, and `GET /workshop` leaves the key out.
- An owner's change may also set `guideDone`, the list of format guide steps ticked done (ADR-0207). The check takes only distinct known step ids, and `GET /workshop` gives the list.

## Update check

`src/updateCheck.ts` keeps a shadow Yjs document per loaded canvas (ADR-0020).

- `afterLoadDocument` builds the shadow, and `afterUnloadDocument` drops it.
- `beforeSync` applies each SyncStep2 and Update message from a writable connection to the shadow first. It then runs `checkChangedStickies` on the roots and sticky keys that the update touched.
- The shadow also defines the `lanes`, `frames`, and `connectors` roots, checks their changed keys with `checkChangedObjects`, and refuses a change past their caps (ADR-0190).
- It defines the `workshop`, `votes`, `pins`, and `people` roots too, and checks their changed keys with `checkChangedWorkshop` (ADR-0191). Then it applies the writer rules:
  - Only an owner changes `workshop`.
  - A person changes only the ballot and pins under their own subject. An owner may also delete another person's ballot.
  - A person changes only the `reactions` entry under their own subject, and an owner may not clear another's. A viewer gives no reaction, even on a writable connection (ADR-0206).
  - No client changes `people`. The server writes it outside the check.
  - A REST write has no writer, so `checkUpdate` refuses any change to a workshop root.
- The shadow defines the `stickies` and `canvas` roots before any update applies. The check refuses list content in either root, a `canvas` key other than `phase`, and a phase outside `PHASES` (ADR-0024).
- A refusal throws `{ reason: "invalid-update" }` and rebuilds the shadow from the live document.
- `checkUpdate(canvasId, update, subject)` runs the same check for a REST write. It returns null for a pass, or the failed rule.
- Each refusal logs one `update-refused` line with the canvas id, the subject, the reason, and the rule, at most 200 characters.

## CORS

- A listed origin gets `Access-Control-Allow-Origin` set to that origin and `Vary: Origin` on every API answer.
- A preflight `OPTIONS` from a listed origin gets 204 with `Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE`, `Access-Control-Allow-Headers: Authorization, Content-Type`, and `Access-Control-Max-Age: 600`.
- An unlisted origin gets 403 `{"error":"origin"}` with no CORS headers, before any token check.
- A request with no `Origin` header gets no CORS headers.

## Log output

Each line on stdout is one JSON object. `createSyncServer` adds a `time` field in ISO 8601 form. No line holds a token, an email address, or an `Origin` value.

| `event` | Fields | When |
|---------|--------|------|
| `listening` | `port`, `storage` (`postgres` or `memory`) | `src/main.ts` starts (no `time` field) |
| `connected` | `canvasId`, `subject`, `role`, `socketId` | A client joins a canvas |
| `disconnected` | `canvasId`, `socketId` | A client leaves a canvas. A REST direct connection logs `socketId: "server"` (Q-21). |
| `rejected` | `canvasId` (first 64 characters), `reason: "invalid-canvas-id"`, `socketId` | The server refuses a canvas id |
| `rejected` | `canvasId`, `reason` (`origin`, `restored`, `invalid-token`, or `storage-error`), `socketId` | The server refuses a WebSocket connection |
| `rejected` | `canvasId`, `reason: "forbidden"`, `subject`, `socketId` | The server refuses a signed-in non-member |
| `rejected` | `reason` (`origin` or `invalid-token`) | The sharing API refuses a call |
| `rejected` | `route` (an operation id or `openEventStream`), `canvasId` when valid, `reason` (the error code) | A canvas route or the event stream refuses a call |
| `agent-token-issued` | `canvasId`, `tokenId`, `role` | The owner issues a token. A team token logs `canvasId: "team"`. |
| `agent-token-revoked` | `canvasId`, `tokenId` | A token ends. A team token logs `canvasId: "team"`. |
| `team-agent-token-revoked` | `actor`, `tokenId`, `boards` | An Owner or Admin revokes a token through the team route (ADR-0194) |
| `agent-token-renewed` | `canvasId`, `tokenId`, `expired` | A token gets a new secret and expiry. `expired` tells a regenerate from a rotate (ADR-0211). |
| `team-agent-token-rotated` | `actor`, `tokenId`, `expired` | An Owner or Admin rotates or regenerates a token through the team route (ADR-0211) |
| `canvas-created` | `canvasId`, `tokenId`, `subject` | A team token creates a board. `subject` names the issuer. |
| `update-refused` | `canvasId`, `subject` when known, `reason` (`invalid-update` or `invalid-sticky`), `rule` | The update check refuses an update |
| `events-opened` | `canvasId`, `actorKind` | A stream opens |
| `events-closed` | `canvasId`, `actorKind`, `code` | A stream closes |
| `events-error` | `canvasId` when known | A stream fails to load its canvas or to check a caller |
| `events-actor-unknown` | `canvasId` | A change arrives with no known writer. The stream names the actor `{kind: "human", id: "unknown"}`. |
| `close-listener-error` | `canvasId` | A `closeConnections` listener throws |
| `history-write-failed` | `canvasId`, `code` | The history store fails to write an entry. The line never holds a name or an excerpt. |
| `snapshot-saved` | `canvasId`, `automatic`, `bytes` | A step change saves an automatic snapshot (ADR-0210) |
| `snapshot-skipped` | `canvasId`, `reason` (`too-large`, or `full` when 50 snapshots hold no automatic one) | A step change saves no snapshot. A board that matches the newest snapshot skips with no line. |
| `snapshot-save-failed` | `canvasId`, `code` | An automatic save fails. The line never holds a name or sticky text. |
| `history-dropped` | `canvasId`, `dropped` | A canvas queue is full, so the recorder drops an entry. The first drop logs `dropped: 1`. When the queue empties, a second line gives the total of that burst. |
| `history-push-failed` | `canvasId` | The `history` push fails |
| `proximity-call-failed` | `step`, `reason` | A call to Keycloak or the proximity service failed. The step is `token`, `ticket`, or `removal`. The reason is a status or an error code (ADR-0213). |
| `proximity-removal-open` | `space` | A removal still fails after 10 minutes. It keeps trying. |
| `awareness-dropped` | `canvasId`, `reason: "rate-limited"` | A connection sends more than 40 awareness updates in 10 s. Each connection logs it at most once in 10 s (ADR-0150). |
| `messages-slowed` | `canvasId`, `subject` | A sender passes the pace of live messages. Each connection logs it at most once in 10 s (ADR-0161). |
| `auth-error` | `canvasId` and `socketId` on a connection, none on an API call | The verifier failed with an error other than `InvalidTokenError`. A `rejected` line follows. |
| `token-expired` | `canvasId`, `subject`, `socketId` | The token of an open connection expires. A token that has already expired gets `rejected` instead. |
| `connection-closed` | `canvasId`, `subject`, `reason: "access-changed"` | `closeConnections` closes a connection |
| `canvas-claimed` | `canvasId`, `subject` | The first signed-in opener claims a canvas |
| `canvas-released` | `canvasId`, `subject` | The server deletes a team token's claimed board after the token record failed (ADR-0195) |
| `invite-accepted` | `canvasId`, `subject`, `role` | An invite turns into membership |
| `invite-added` | `canvasId`, `actor` | The owner creates or updates an invite |
| `invite-removed` | `canvasId`, `actor` | The owner withdraws an invite |
| `role-changed` | `canvasId`, `actor` | The owner changes a member's role |
| `member-removed` | `canvasId`, `actor` | The owner removes a member |
| `api-error` | `route` and `canvasId` on a canvas route, none on the sharing API | An API call fails with an error other than a refusal. The answer is 500. |
| `migrations-applied` | `versions` (list, empty when none ran) | Start-up finishes the migrations, with a database only |
| `canvas-loaded` | `canvasId`, `bytes` (0 for a new canvas) | The server reads a canvas from PostgreSQL or, in memory mode, from its memory store (ADR-0103) |
| `canvas-stored` | `canvasId`, `bytes` | The server upserts a canvas into PostgreSQL or its memory store |
| `storage-error` | `canvasId` (absent on an idle pool error), `code` | A query or an idle connection fails. The canvas, access, agent token, and tutorial progress stores log it, as does a history page read (ADR-0052). The line holds the error code only. |

Storage log lines never hold the connection string or sticky text. No line holds an agent token secret, its hash, or a query string.

On a failed shutdown, `src/main.ts` writes `{"event":"shutdown-failed","error":...}` to stderr.

## Module exports

| Export | Contract |
|--------|----------|
| `createSyncServer(options)` | Starts a server. Options: `port`, optional `host`, optional `logger`, optional `databaseUrl`, `auth: { verifier }`, `allowedOrigins`, optional `accessStore`, optional `agentTokenStore`, and optional `historyStore`. Resolves to `{ port, url, accessStore, agentTokens, resolveCaller, closeConnections, onConnectionsClosed, stop }`. |
| `closeConnections(canvasId, subject)` | On the server object. Closes each open connection of that subject on that canvas, and returns the count. Listeners from `onConnectionsClosed` then close the subject's event streams. |
| `onConnectionsClosed(listener)` | On the server object. Calls the listener on each `closeConnections` call. Returns a function that removes it. |
| `resolveCaller(token, canvasId)` | On the server object. Resolves a `HumanCaller` or an `AgentCaller`, or rejects with `InvalidTokenError` |
| `createMemoryAgentTokenStore`, `createPostgresAgentTokenStore` | The two `AgentTokenStore` implementations: `issue`, `issueTeam`, `list`, `listAll`, `revoke`, `revokeAny`, `revokeCreatedBy`, `renew`, `addCanvas`, and `verify` (ADR-0194, ADR-0211). `verify` returns the token's `scope` and the `canvases` it reaches. The lists carry each token's `status`, and `renew` swaps the secret hash and the expiry on the same row. |
| `AGENT_TOKEN_PATTERN`, `AgentTokenError` | `^esa_[A-Za-z0-9_-]{43}$`, and the store refusal with `reason` `token-limit`, `invalid-input`, or `canvas-not-found` |
| `agentSubject(tokenId)` | Returns `agent:{tokenId}` |
| `CANVAS_API_ROUTES` | The route table of the canvas routes: method, path, operation id, and whether the route writes |
| `createMemoryHistoryStore`, `createPostgresHistoryStore` | The two `HistoryStore` implementations: `append`, `mergeLatest`, and `page` |
| `createHistoryRecorder(options)` | Options: `store`, `log`, `onEntry`, and optional `nameOf`. Returns `attach(canvasId, document)` and `idle()`. |
| `isValidCanvasId(id)` | Returns `true` only for ids that match `^[a-z0-9-]{1,64}$` |
| `isAllowedOrigin(origin, allowed)` | Returns `true` for a missing header, or for a trimmed header that equals a listed origin |
| `parseAllowedOrigins(value)` | Splits a comma-separated list, trims each entry, and drops empty ones |
| `MAX_ORIGIN_LENGTH` | 2048 |
| `createTokenVerifier(options)` | Options: `issuer`, `audience`, optional `jwksUrl`, optional `keySet`, and optional `now` (a clock in milliseconds, default `Date.now`). Returns a `TokenVerifier` whose `verify(token)` resolves a `VerifiedToken` or rejects with `InvalidTokenError`. |
| `InvalidTokenError` | The refusal error. Its `reason` reads `invalid-token`, and its message never holds the token. |
| `createMemoryAccessStore`, `createPostgresAccessStore` | The two `AccessStore` implementations, with the same rules. `releaseClaim` deletes a board that its owner alone holds (ADR-0195). |
| `SyncServerOptions`, `SyncServer`, `ConnectionContext`, `RequestHandler`, `Logger`, `LogEvent` | Types for the above |
| `AccessStore`, `AccessUser`, `CanvasAccess`, `Invite`, `InviteRole`, `Member`, `PutInviteResult`, `RemoveMemberResult`, `Role` | Access types |
| `HistoryEntry`, `HistoryPage`, `HistoryStore` | History types |
| `AgentToken`, `AgentTokenRole`, `AgentTokenStore`, `Caller`, `HumanCaller`, `AgentCaller`, `CallerResolver`, `RestActor`, `RestContext` | Agent API types |
| `TokenVerifier`, `TokenVerifierOptions`, `VerifiedToken` | Token types |

The `./testing` export points at `test/tokens.ts`. Its `createTestKeys()` makes a local RS256 key pair. It returns `sign`, `signForged`, a `verifier` that trusts only the local key, and `publicJwk`. It also exports `TEST_ISSUER`, `TEST_AUDIENCE`, and `TEST_ORIGIN`. Tests in other packages import it and never call Keycloak.

Port 0 asks the system for a free port. `url` reads `ws://127.0.0.1:{port}`. `stop()` destroys the server.

With `databaseUrl`, `createSyncServer` runs the migrations, then listens. It rejects when the database refuses. The server stores a canvas 500 ms after its last change and when the last client leaves. A store comes at most 2,000 ms after the first unsaved change. `stop()` stores every loaded canvas, then closes the connection pool. Without `databaseUrl`, canvases, access data, agent tokens, and history stay in memory until a restart. A memory document store keeps each canvas state, so a canvas survives its unload (ADR-0103). The memory store follows the PostgreSQL store timing.

## Process

`src/main.ts` stops the server on `SIGINT` or `SIGTERM`. The stop stores every loaded canvas. It exits 0 on a clean stop and 1 on a failed stop.
