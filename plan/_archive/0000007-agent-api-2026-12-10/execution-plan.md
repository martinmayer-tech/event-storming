# Execution Plan - Agent API

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000007-agent-api
**Version:** 0.7.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-agent-tokens.md](requirements/req-001-agent-tokens.md) | The owner issues, lists, and revokes agent tokens, and revocation closes every connection within 1 s |
| [req-002-rest-canvas-actions.md](requirements/req-002-rest-canvas-actions.md) | Agents and humans run every sticky action, export, and import through `/api/v1` |
| [req-003-event-stream.md](requirements/req-003-event-stream.md) | A JSON WebSocket sends a snapshot, then each sticky change with its actor |
| [req-004-update-validation.md](requirements/req-004-update-validation.md) | The server checks every Yjs update and REST write against the schema and refuses a bad one |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | REST sticky write to a connected Yjs client | p95 below 200 ms over 100 writes | REQ-002 AC-1 integration test |
| NFR-002 | Performance | Event stream delivery of a change from any writer | p95 below 200 ms | REQ-003 AC-2 integration test |
| NFR-003 | Performance | Update check cost at 2,000 stickies | p95 below 5 ms over 200 updates | REQ-004 AC-3 integration test |
| NFR-004 | Security | Time from revocation to closed connections | 1 s or less | REQ-001 AC-3 integration test |
| NFR-005 | Security | Secrets or hashes in list responses and logs | 0 | REQ-001 AC-1 test and a log scan in the same test |
| NFR-006 | Reliability | Forged updates that change the live or stored document | 0 over the forged cases | REQ-004 AC-1 integration test |
| NFR-007 | Compatibility | Existing `/api/v1` tests and sync tests | All pass unchanged, apart from the CORS methods line | Full suite |

## API Summary

`plan/current/openapi-spec.yaml` holds the full contract at version 0.7.0. Every existing route stays as it is.

| Method | Path | Caller | Change |
|--------|------|--------|--------|
| GET, POST | `/api/v1/canvases/{canvasId}/agent-tokens` | owner, OIDC only | New |
| DELETE | `/api/v1/canvases/{canvasId}/agent-tokens/{tokenId}` | owner, OIDC only | New |
| GET, POST | `/api/v1/canvases/{canvasId}/stickies` | member or agent | New. POST needs editor or owner. |
| GET, PATCH, DELETE | `/api/v1/canvases/{canvasId}/stickies/{stickyId}` | member or agent | New. PATCH and DELETE need editor or owner. |
| GET | `/api/v1/canvases/{canvasId}/export` | member or agent | New |
| POST | `/api/v1/canvases/{canvasId}/import` | editor, owner, or editor agent | New |
| GET (upgrade) | `/api/v1/canvases/{canvasId}/events` | member or agent | New WebSocket |
| WebSocket | `/` | member or agent | Accepts agent tokens. Refuses a bad update with `invalid-update`. |
| OPTIONS | `/api/*` | any allowed origin | Allowed methods add `POST` and `PATCH` |

## Data Model Summary

Migration `003_agent_tokens.sql` adds one table. It is additive. `src/sync-server/docs/migrations/proposed-agent-tokens.md` holds the proposal (M-005).

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Agent token | sync-server | `token_id`, `canvas_id`, `name`, `role`, `token_hash`, `created_by`, `created_at`, `expires_at`, `revoked_at` | Belongs to one canvas. Deleted with it. |
| Canvas document | sync-server | `canvas_id`, Yjs state | Unchanged. Every writer passes the update check. |
| Shadow document | sync-server, in memory | One `Y.Doc` per loaded canvas | Mirrors the live document. Never stored. |

## Component Interactions

```mermaid
flowchart LR
  Agent -- "REST /api/v1" --> API[sync-server api]
  Agent -- "WS /api/v1/.../events" --> Events[event stream]
  Agent -- "Yjs WS /" --> Hocus[Hocuspocus]
  Browser[canvas-web] -- "Yjs WS /" --> Hocus
  Browser -- "REST agent-tokens" --> API
  API -- "direct connection" --> Hocus
  Hocus -- "beforeSync" --> Check[update check]
  API -- "same check" --> Check
  Hocus -- "onChange" --> Events
  API --> Tokens[(agent_tokens)]
  Hocus --> Docs[(canvas_documents)]
```

## Test impact

| Cause | Unit | Matches |
|-------|------|---------|
| Public interface change: CORS allowed methods | U4 | `src/sync-server/test/api.test.ts:469` expects `GET, PUT, DELETE`. U4 updates it to the new list. |
| Public interface change: new `/api/v1` routes | U4, U5, U6 | `src/sync-server/test/api.test.ts:246`, `:335` check 404 codes for unknown members and canvases. They keep their paths, so none changes. |
| Public interface change: `onAuthenticate` accepts agent tokens | U4 | `src/sync-server/test/sync-server.test.ts:343`, `:364` call `closeConnections`. The subject form stays. |
| Schema change: `agent_tokens` table | U2 | `src/sync-server/test/pg.ts:21-25` drops each table by name. U2 adds `agent_tokens` first. `src/sync-server/test/storage.test.ts:107-125` lists the applied migrations by name. U2 adds `003_agent_tokens`. |
| Output change: refused update closes the document | U3, U7 | none found for `invalid-update` in tests |
| Output change: Share panel gains an Agents section | U7 | `src/canvas-web/test/share-panel.test.tsx`, `src/e2e/tests/access.spec.ts` |
| Path move | none | none found |
| Workflow job or step edit | none | none found |
| New test file | U1 to U8 | Vitest picks up `test/**/*.test.ts(x)` in each package. Playwright picks up `src/e2e/tests/*.spec.ts`. |
| Diff reader | none | none found |
| Hook change | none | none found |

## Branch-point reads

Read from `origin/main` at `d6e1264`.

| File | Last commit |
|------|-------------|
| `src/board-model/src/index.ts` | d0c135f |
| `src/board-model/src/canvasJson.ts` | d0c135f |
| `src/board-model/src/schema.ts` | new |
| `src/sync-server/src/index.ts` | d006896 |
| `src/sync-server/src/api.ts` | d006896 |
| `src/sync-server/src/auth.ts` | d6e1264 |
| `src/sync-server/src/access.ts` | d006896 |
| `src/sync-server/src/agentTokens.ts` | new |
| `src/sync-server/src/updateCheck.ts` | new |
| `src/sync-server/src/canvasApi.ts` | new |
| `src/sync-server/src/events.ts` | new |
| `src/sync-server/migrations/003_agent_tokens.sql` | new |
| `src/sync-server/test/pg.ts` | d006896 |
| `src/sync-server/test/api.test.ts` | d006896 |
| `src/sync-server/package.json` | d006896 |
| `src/sync-server/docs/openapi.yaml` | d006896 |
| `src/canvas-web/src/session.ts` | d6e1264 |
| `src/canvas-web/src/shareApi.ts` | d006896 |
| `src/canvas-web/src/SharePanel.tsx` | d006896 |
| `src/canvas-web/src/CanvasPage.tsx` | d6e1264 |
| `src/canvas-web/src/styles.css` | d6e1264 |
| `src/canvas-web/test/share-panel.test.tsx` | d006896 |
| `src/*/component.yml` | d6e1264 |
| `docs/api-index.md` | d6e1264 |
| `docs/agent-api.md` | new |
| `docs/architecture-overview.md` | d6e1264 |
| `docs/component-registry.md` | d6e1264 |
| `docs/dependency-graph.md` | d6e1264 |
| `README.md` | d6e1264 |
| `pnpm-lock.yaml` | d6e1264 |

## Units

Each test goes RED before its code goes GREEN. A test that pins behaviour the code already has proves its oracle first. A planted fault must turn it red.

### U1 - Shared schema check (board-model, REQ-004 AC-1, REQ-002 AC-2)

- `schema.test.ts`: `checkStickyValue` accepts a valid sticky map and a map with no `kind`. It refuses these:
  - text over 500 characters, or text that is not a string
  - a non-finite x or y, or an unknown kind
  - an id that differs from its key
  - a negative or non-finite `createdAt`
  - a value that is not a map
- `schema.test.ts`: `checkChangedStickies(doc, keys)` reads only the given keys. A root other than `stickies` fails.
- `schema.test.ts`: `parseStickyInput` and `parseStickyPatch` accept the REST bodies and refuse extra keys and bad fields with a named reason.

### U2 - Agent token store (sync-server, REQ-001 AC-1, AC-3)

- Migration `003_agent_tokens.sql` and the `pg.ts` drop list.
- `agent-tokens.test.ts`: issue returns an `esa_` secret that matches `^esa_[A-Za-z0-9_-]{43}$`. The table holds only its 32-byte SHA-256 hash.
- `agent-tokens.test.ts`: `verify` finds a live token, and refuses an expired, revoked, other-canvas, or near-miss secret. It confirms with `timingSafeEqual`.
- `agent-tokens.test.ts`: list returns active tokens only, with no secret or hash. The 21st active token fails with `token-limit`.
- `agent-tokens.test.ts`: a token and its revocation survive a new store on the same database. The memory store passes the same cases.

### U3 - Update check (sync-server, REQ-004 AC-1, AC-3)

- `updateCheck.ts`: a shadow document per loaded canvas, made with `getMap("stickies")` before any update. `beforeSync` applies each candidate update to the shadow and checks the changed keys with U1. A refusal throws an object with reason `invalid-update` and rebuilds the shadow.
- `update-check.test.ts`: each forged case from the requirement gets `invalid-update`. The live document, the stored state, and a peer stay unchanged.
- `update-check.test.ts`: a valid edit after a refusal from another client still reaches every peer.
- `update-check.test.ts`: a canvas with stored bad data loads, and a valid edit to another sticky passes.
- `update-check.test.ts`: p95 below 5 ms over 200 updates at 2,000 stickies.

### U4 - Token routes and token checks (sync-server, REQ-001 AC-1 to AC-3)

- `agent-api.test.ts`: the owner issues, lists, and revokes tokens. An editor gets 403 `not-owner`. An agent token gets 403 `human-only`. A bad body gets 400 `invalid-body`.
- `agent-api.test.ts`: an agent token joins the Yjs endpoint with its role. A viewer token cannot write.
- `agent-api.test.ts`: revocation closes the token's Yjs connections within 1 s. The next request gets 401 `invalid-token`.
- `api.test.ts:469`: the CORS methods line now reads `GET, POST, PUT, PATCH, DELETE`.

### U5 - REST canvas actions (sync-server, REQ-002 AC-1 to AC-3, REQ-004 AC-1)

- `canvasApi.ts`: sticky routes, export, and import through `openDirectConnection` with `{ unloadImmediately: false }`. Each write parses its input with U1 and runs the U3 check on its change.
- `canvas-api.test.ts`: list, create, read, patch, and delete. A REST write reaches a Yjs client with p95 below 200 ms over 100 writes.
- `canvas-api.test.ts`: a viewer write gets 403 `read-only`. Bad input gets 400 `invalid-sticky` or `invalid-canvas-file`, and the document stays unchanged.
- `canvas-api.test.ts`: export then import into another canvas gives `{imported, skipped}`. Every route in the server's route table appears in `openapi.yaml`.

### U6 - Event stream (sync-server, REQ-003 AC-1 to AC-3)

- `events.ts`: `ws` 8.23.2 in `noServer` mode behind the Hocuspocus `onUpgrade` hook. The token comes from the `Authorization` header or `?token=`.
- `events.test.ts`: a new stream gets a snapshot in `listStickies` order.
- `events.test.ts`: changes from a browser client, a REST write, and a Yjs agent arrive with their actor within 200 ms p95.
- `events.test.ts`: revocation and member removal close the stream with 4401 within 1 s. A message over 1 MiB closes it with 1009.

### U7 - Agents section and final refusal (canvas-web, REQ-001 AC-2, REQ-004 AC-2)

- `shareApi.ts` gains token list, issue, and revoke calls against the OpenAPI shapes.
- `share-panel.test.tsx`: the owner sees **Agents** with the list, adds a token, sees the secret once with a copy control, and revokes one. A non-owner sees no **Agents** section.
- `link-state.test.ts` or `canvas-page.test.tsx`: an `invalid-update` close stops the provider and shows a reload prompt. The session sends no further sync message.

### U8 - Browser tests (e2e, REQ-001, REQ-002, REQ-004 AC-2)

- `agents.spec.ts`: the owner issues a token in the **Share** panel. A Node agent adds and moves a sticky over REST, and the page shows both.
- `agents.spec.ts`: the owner revokes the token, and the agent's next request gets 401.
- `agents.spec.ts`: a forged update from the page's own provider shows the reload prompt.

### U9 - Living docs

- `docs/agent-api.md` covers every agent route, the event stream messages, the token rules, and the one-transaction rule for Yjs agents.
- `src/sync-server/docs/openapi.yaml` takes the plan copy. `docs/api-index.md` lists the new routes.
- Component manifests, data contracts, quirks, the migration status, and `README.md` describe the new modules.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/board-model/src/schema.ts`, `src/board-model/src/index.ts`, `src/board-model/test/schema.test.ts` | 1 | none | none |
| U2 | none | `src/sync-server/migrations/003_agent_tokens.sql`, `src/sync-server/src/agentTokens.ts`, `src/sync-server/test/agent-tokens.test.ts`, `src/sync-server/test/pg.ts`, `src/sync-server/test/storage.test.ts` | 1 | none | port:54329 test database |
| U7 | none | `src/canvas-web/src/shareApi.ts`, `src/canvas-web/src/SharePanel.tsx`, `src/canvas-web/src/session.ts`, `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/src/styles.css`, `src/canvas-web/test/*` | 1 | none | none |
| U3 | U1 | `src/sync-server/src/updateCheck.ts`, `src/sync-server/src/index.ts`, `src/sync-server/test/update-check.test.ts` | 2 | Every sync-server unit edits `index.ts` and uses the test database | port:54329 test database |
| U4 | U2, U3 | `src/sync-server/src/index.ts`, `src/sync-server/src/api.ts`, `src/sync-server/test/agent-api.test.ts`, `src/sync-server/test/api.test.ts` | 3 | Edits `index.ts` and `api.ts` after U3 | port:54329 test database |
| U5 | U1, U3, U4 | `src/sync-server/src/canvasApi.ts`, `src/sync-server/src/index.ts`, `src/sync-server/test/canvas-api.test.ts` | 4 | Edits `index.ts` after U4 and reuses its token checks | port:54329 test database |
| U6 | U4, U5 | `src/sync-server/src/events.ts`, `src/sync-server/src/index.ts`, `src/sync-server/package.json`, `pnpm-lock.yaml`, `src/sync-server/test/events.test.ts` | 5 | Edits `index.ts` after U5 and reads REST writes from it | port:54329 test database, pnpm-lock.yaml |
| U8 | U5, U7 | `src/e2e/tests/agents.spec.ts` | 6 | none | port:8080 Keycloak, port:1234, port:5173 |
| U9 | U1, U2, U3, U4, U5, U6, U7 | `src/sync-server/test/canvas-api.test.ts` (the docs half of REQ-002 AC-3), `docs/agent-api.md`, `docs/api-index.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `src/*/component.yml`, `src/*/docs/*`, `README.md` (living docs unit) | 6 | none | none |

The sync-server units run one at a time. Each edits `index.ts`, and the test database at port 54329 takes one user at a time. U1 and U7 run beside U2, because they touch other packages and no shared port.

## Assumptions

| ID | Assumption | Impact if Wrong |
|----|-----------|----------------|
| A-001 | An agent works on one canvas per token | A later row adds account-wide tokens |
| A-002 | Owners keep a secret safe once the page shows it | The owner revokes the token and issues a new one |
| A-003 | `ws` 8.23.2 and crossws share one HTTP server without conflict | U6 falls back to Server-Sent Events for the stream and updates ADR-0021 |

## Open Questions

| ID | Question | Blocking |
|----|----------|----------|
| none | none | none |
