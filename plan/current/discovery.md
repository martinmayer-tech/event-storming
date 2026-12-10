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
