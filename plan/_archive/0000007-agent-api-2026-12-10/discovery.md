---
title: "Discovery - 0000007-agent-api"
summary: "Raw findings before the self-check for agent tokens, the agent API, and server-side validation."
---
# Discovery - 0000007-agent-api

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000006 and 0000014 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `d6e1264` after PR #7 |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.6.0`. `versionPolicy` is `max-component-version`. `releaseSize` is `large`.
- Prior features: 0000001 to 0000006 and 0000014 built the shared canvas, sticky kinds, and the infinite canvas. They also added storage, sign-in with sharing, and offline editing.
- Constraining ADRs:
  - 0003 canvas document schema: one root map `stickies`, each value a nested map with id, kind, text, x, y, and createdAt.
  - 0012 JSON exchange runs in the browser only.
  - 0013 OIDC token checks, 0014 roles and membership, 0015 the sharing API and the origin allowlist.
  - 0016 a reconnect needs a fresh token.
- Sync server today (`src/sync-server/src/`):
  - One Hocuspocus 4.10 server. `onRequest` loops over raw node:http handlers. No HTTP framework exists.
  - `api.ts` serves `/api/v1/canvases/{id}/members` and `/invites`. Errors return `{"error": code}`. Bodies must be JSON of at most 4,096 bytes.
  - The origin check runs before the token check. A request with no `Origin` header passes it.
  - `onAuthenticate` verifies an OIDC token, resolves the role, and sets `readOnly` for a viewer. Hocuspocus drops a viewer's updates without a reply.
  - An access-version map closes the connections of a member whose access changes.
  - Only OIDC tokens exist. No other token type, no agent identity, and no check of document content.
- Data today: tables `canvas_documents`, `canvases`, `canvas_members`, `canvas_invites`, and `schema_migrations`. `migrate.ts` applies numbered SQL files in one transaction each under an advisory lock.
- Board model today (`src/board-model/src/`):
  - `addSticky`, `updateSticky` (edit, move, and kind change), `deleteSticky`, and `listStickies`.
  - `assertValidFields` checks kind, text of at most 500 characters, and finite x and y. Only clients run it.
  - `canvasJson.ts` parses and serialises the canvas file format, version 1.
- Docs today: `docs/api-index.md` and `src/sync-server/docs/openapi.yaml` (OpenAPI 3.1, version 0.5.0). A breaking change moves to `/api/v2`.
- Tests today: `src/sync-server/test/` starts the server on port 0 with test keys from `tokens.ts`. `pg.ts` resets the database by dropping every listed table.

### Environment

- PostgreSQL 16 runs on port 54329. Docker and Keycloak run again after a container restart.
- `docker compose build` cannot reach npm in this session, so CI builds the images.
- Baseline: a clean clone of `488a1a7` runs `pnpm test` with the test database.

### Backlog

- 0000013 server-side document validation: pull in. Agents add writers that skip the browser checks, and the entry names this row.
- 0000015 same-runner frame-time gate: leave. The gate has not failed a good build since PR 5.

### Open questions for the spike

- Can a Hocuspocus 4.10 hook decode an incoming Yjs update, check the result against ADR-0003, and refuse it before the document changes?
- What does that check cost per update at 2,000 stickies?
- Does a write through `openDirectConnection` reach connected browsers and the storage extension?
- Can `onAuthenticate` accept an opaque agent token beside an OIDC token, and close that connection on revocation?

## Spike findings

Setup: Node 22.23, Yjs 13.6.33, Hocuspocus 4.10.0, on loopback. Scripts sit in the session scratchpad under `spike7/`.

### Server-side validation

- The `beforeSync` hook runs before Hocuspocus applies a SyncStep2 or Update message (`MessageReceiver.ts:329`). If the hook throws an object, the update never applies (`Connection.ts:287-297`).
- The hook refused all 9 forged updates and left the live document unchanged. The cases:
  - text of 600 characters
  - an x of `Infinity` or `NaN`
  - an unknown kind
  - a string in place of a sticky map
  - an extra root map, and an extra root text
  - a deleted `text` field
  - an offline edit of 600 characters sent in SyncStep2
- The refused client gets a document close with reason `invalid-update`. Its socket stays open and it stops syncing. Closing the socket too starts a reconnect loop that resends the bad state. The client must treat `invalid-update` as final.
- Cost at 2,000 stickies (487 KB, 200 updates):

| Method | p50 | p95 |
|--------|-----|-----|
| Clone per update, full scan | 30.0 ms | 43.7 ms |
| Clone per update, changed keys only | 25.3 ms | 37.1 ms |
| Shadow document, changed keys only | 0.049 ms | 0.102 ms |

- A shadow document mirrors the live one. Each candidate update applies to the shadow first, and the check reads the changed keys. A refusal rebuilds the shadow in about 25 ms. Memory doubles per loaded canvas.

### REST writes

- `openDirectConnection` plus `transact` reached a Node provider with p50 0.21 ms and p95 1.02 ms over 100 writes. The storage extension stored the result after its debounce.
- A direct connection skips `onAuthenticate` and `beforeSync` (`Hocuspocus.ts:767-785`). It wrote an extra root and a bad sticky unchecked. The REST path must run the same check itself.
- `disconnect()` unloads the document at once by default (`DirectConnection.ts:52`). `{ unloadImmediately: false }` keeps the storage debounce.

### Agent tokens

- `onAuthenticate` tells an `esa_` token from a JWT by its prefix. The format is `esa_` plus 43 base64url characters, from 32 random bytes.
- A SHA-256 lookup with `timingSafeEqual` takes 1.5 to 2.0 µs. An RS256 JWT check takes 100 to 127 µs.
- An unknown token and a token for another canvas got `invalid-token`. Revocation closed the connection with code 4401, and the reconnect got `invalid-token` about 1 s later.

### Quirks

- Q1: a root that first appears through `applyUpdate` gets a generic type. The shadow must call `getMap("stickies")` before it applies anything (Yjs `Doc.js:215-241`).
- Q2: a hook that throws `null` or a string leaves the connection stuck (`Connection.ts:293`). Hooks must throw objects.
- Q3: the provider rewrites a document close code to 1000. Only the reason string reaches the client.
- Q4: every refusal writes a `console.error`, even with `quiet: true`. A forged client can fill the log.
- Q5: the check refuses a sticky written one field per transaction, because the first update holds an empty map. `addSticky` writes the whole map in one transaction.
