# Execution Plan - Presence and history

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000009-presence-history
**Version:** 0.9.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-presence-list.md](requirements/req-001-presence-list.md) | The server registry and stateless push feed a browser presence list with an "Agent" badge |
| [req-002-history-panel.md](requirements/req-002-history-panel.md) | A browser history panel pages the history and shows live entries |
| [req-003-history-record.md](requirements/req-003-history-record.md) | Migration 004, the stores, and the recorder keep each sticky change with its actor |
| [req-004-presence-history-api.md](requirements/req-004-presence-history-api.md) | Two REST routes serve presence and history to any reader |
| [req-005-presence-history-mcp.md](requirements/req-005-presence-history-mcp.md) | MCP tools `list_presence` and `get_history` wrap the two routes |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | A presence change reaches a connected browser on a local run | p95 below 500 ms over 50 joins and leaves | REQ-001 AC-2 integration test with a Hocuspocus provider |
| NFR-002 | Performance | A history entry reaches a connected browser on a local run | p95 below 2 s over 50 edits | REQ-003 AC-1 integration test with a Hocuspocus provider |
| NFR-003 | Reliability | History rows per canvas | 10,000 or fewer after 10,005 inserts | REQ-003 AC-2 PostgreSQL test |
| NFR-004 | Reliability | Rows from one actor dragging one sticky for under 5 s | exactly 1 | REQ-003 AC-2 unit test with 50 moves in 2 s |
| NFR-005 | Availability | Canvas edits blocked by a failed history write | 0, with one `history-write-failed` log line naming the canvas id and error code | REQ-003 AC-3 test with a failing store |
| NFR-006 | Privacy | Email addresses in presence, history, pushes, REST answers, and MCP results | 0 over every case | Sentinel email scans in REQ-001, REQ-004, and REQ-005 tests |
| NFR-007 | Security | Names set by a client | 0. Forged awareness names never reach presence or history. | REQ-001 AC-2 test with a forged awareness name |
| NFR-008 | Compatibility | Event stream messages and every existing suite | unchanged. The stream actor keeps `{ kind, id }`. | `events.test.ts` and the full suite |

## API Summary

The full contract is in `src/sync-server/docs/openapi.yaml`, written in P1. Both routes need read access, any role, with an OIDC token or an agent token. Both give the same 401, 403, and 404 answers as `GET /stickies`.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| GET | /api/v1/canvases/{canvasId}/presence | 200 `{ actors }`, schema `PresenceList`. The call counts the caller as present. | 0000009-presence-history |
| GET | /api/v1/canvases/{canvasId}/history?before&limit | 200 `{ entries, next }`, schema `HistoryPage`, newest first. `limit` runs 1 to 100 with 50 as default. A bad query gives 400 `invalid-query`. | 0000009-presence-history |

Stateless pushes over Hocuspocus, to every browser of the canvas:

| Message | When |
|---------|------|
| `{ "type": "presence", "actors": [PresenceActor] }` | Each presence change, and at once to a new connection |
| `{ "type": "history", "entry": HistoryEntry }` | Each new or merged history entry |

MCP tools in agent-mcp:

| Tool | Input | Route out |
|------|-------|-----------|
| `list_presence` | `{}` | GET `/presence` |
| `get_history` | `{ before?: digits, limit?: 1..100 }` | GET `/history` |

## Data Model Summary

The full schema is in `src/sync-server/docs/data-contract.md` and `src/sync-server/docs/migrations/proposed-canvas-history.md`.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| `canvas_history` row | sync-server | `entry_id` bigserial, `canvas_id`, `at`, `actor_kind`, `actor_id`, `actor_name`, `action`, `sticky_id`, `sticky_kind`, `excerpt` | `canvas_id` references `canvases` with cascade delete. Index `(canvas_id, entry_id desc)`. |
| Presence entry, in memory | sync-server | `kind`, `id`, `name`, `lastSeenAt` | One map per canvas. Lost at restart. |

## Component Interactions

```mermaid
flowchart LR
  Browser[canvas-web] -- "Yjs WS + stateless presence/history" --> Hocus[Hocuspocus]
  Hocus -- "sticky map observer" --> Recorder[history recorder]
  Recorder -- "insert, merge, cap" --> DB[(canvas_history)]
  Hocus -- "connect, disconnect" --> Registry[presence registry]
  API[sync-server REST] -- "touch" --> Registry
  API -- "page read" --> DB
  MCP[agent-mcp] -- "GET /presence, /history" --> API
  Browser -- "GET /history" --> API
```

## Test impact

<!-- rule: piv-template-test-impact-table -->
| Cause | Test | Unit |
|-------|------|------|
| Schema change: migration 004 adds `canvas_history` | `src/sync-server/test/storage.test.ts:108`, `:112-116`, and `:126` list the applied migrations as 001 to 003. Each gains `004_canvas_history`. | U1 |
| Schema change: `canvas_history` references `canvases` | `src/sync-server/test/pg.ts:21-26` `resetDatabase` drops `canvases` without cascade. It must drop `canvas_history` first. `src/sync-server/test/agent-tokens.test.ts:381` deletes a canvas row, and the cascade covers it. | U1 |
| Public interface change: `RestContext` gains `name` | `src/sync-server/test/canvas-api.test.ts:715-720` builds a `RestContext` by hand. It gains a `name`. | U2 |
| Public interface change: `ConnectionContext` gains `name`, `AgentCaller` gains `name` | none found for a hand-built `ConnectionContext` or `AgentCaller` in `src/*/test` | U2 |
| Public interface change: event stream actor | none. The stream actor keeps `{ kind, id }`. `src/sync-server/test/events.test.ts:281-334`, `src/agent-mcp/test/changes-tool.test.ts:60`, and `src/e2e/tests/agent-mcp.spec.ts:22` stay green. | none |
| Public interface change: routes `/presence` and `/history` | `src/sync-server/test/canvas-api.test.ts:643` (AC-3) checks that every OpenAPI route appears in `docs/agent-api.md`. P1 added both routes to `openapi.yaml`, so this test fails until U3 adds both to `docs/agent-api.md`. `canvas-api.test.ts:610` probes every spec path, so U3 must add both routes to `CANVAS_API_ROUTES`. | U3 |
| Output change: stateless pushes to browsers | none found for `stateless` in `src/*/test` or `src/e2e/tests` | U2, U3 |
| Output change: toolbar gains a presence list and a **History** button | `src/canvas-web/test/canvas-page.test.tsx:86` and `src/canvas-web/test/palette-legend.test.tsx:81` query list items inside the lists named "Stickies" and "Legend". The presence list takes its own name, "People on this canvas", so both stay green. | U4 |
| Output change: `session.ts` handles stateless messages | `src/canvas-web/test/sync-link.test.ts`, `session-access.test.ts`, and `link-state.test.ts` import the session. The handler adds a listener and changes no existing return value. | U4 |
| Output change: agent-mcp lists 10 tools, not 8 | `src/agent-mcp/test/bin.test.ts:46` and `:106` and `src/agent-mcp/test/docs.test.ts:35` name 8 tools. Each moves to 10. | U5 |
| Output change: version 0.9.0 | `src/agent-mcp/test/bin.test.ts:71` expects 0.8.0. P4 ship moves it with the version fields. | P4 ship |
| Output change: `docs/agent-mcp.md` names two more tools and two routes | `src/agent-mcp/test/docs.test.ts:58` checks each named route against `openapi.yaml`. Both routes are in the spec. | U5 |
| Output change: `docs/`, `README.md`, `product.yml` | none found in the test folders. `docs-check.mjs` reads each `docs/manifest/*.yml`. | U7 |
| Path move | none. The run moves no file. | none |
| Workflow job or step edit | none. Migration 004 runs at start, and `ci.yml` stays as it is. | none |
| New test file: sync-server Vitest files | `src/sync-server/vitest.config.ts` includes `test/**/*.test.ts`. | U1, U2, U3 |
| New test file: canvas-web Vitest files | `src/canvas-web/vite.config.ts` includes `test/**/*.test.tsx` and `test/**/*.test.ts`. | U4 |
| New test file: agent-mcp Vitest file | `src/agent-mcp/vitest.config.ts` includes `test/**/*.test.ts`. | U5 |
| New test file: `src/e2e/tests/presence-history.spec.ts` | `src/e2e/playwright.config.ts` sets `testDir: "tests"`. `pnpm test:e2e` in `ci.yml` picks it up. | U6 |
| Diff reader | none. No unit reads a git diff. | none |
| Hook change | none. No unit changes a hook. | none |

## Branch-point reads

Read from `origin/main` at `1fc9f0f`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/migrations/004_canvas_history.sql` | new | U1 |
| `src/sync-server/src/history.ts` | new | U1 |
| `src/sync-server/test/history.test.ts` | new | U1 |
| `src/sync-server/test/history-store.test.ts` | new | U1 |
| `src/sync-server/test/pg.ts` | b395882 | U1 |
| `src/sync-server/test/storage.test.ts` | b395882 | U1 |
| `src/sync-server/src/presence.ts` | new | U2 |
| `src/sync-server/src/api.ts` | b395882 | U2 |
| `src/sync-server/src/agentTokens.ts` | b395882 | U2 |
| `src/sync-server/src/events.ts` | b395882 | U2 |
| `src/sync-server/src/index.ts` | b395882 | U2, U3 |
| `src/sync-server/src/canvasApi.ts` | b395882 | U2, U3 |
| `src/sync-server/test/presence.test.ts` | new | U2 |
| `src/sync-server/test/canvas-api.test.ts` | b395882 | U2 |
| `src/sync-server/src/main.ts` | d006896 | U3 |
| `docs/agent-api.md` | 1fc9f0f | U3 |
| `src/sync-server/test/presence-history-api.test.ts` | new | U3 |
| `src/sync-server/test/history-wiring.test.ts` | new | U3 |
| `src/canvas-web/src/PresenceList.tsx` | new | U4 |
| `src/canvas-web/src/HistoryPanel.tsx` | new | U4 |
| `src/canvas-web/src/historyApi.ts` | new | U4 |
| `src/canvas-web/src/session.ts` | b395882 | U4 |
| `src/canvas-web/src/CanvasPage.tsx` | b395882 | U4 |
| `src/canvas-web/src/styles.css` | b395882 | U4 |
| `src/canvas-web/test/presence-list.test.tsx` | new | U4 |
| `src/canvas-web/test/history-panel.test.tsx` | new | U4 |
| `src/agent-mcp/src/tools/activity.ts` | new | U5 |
| `src/agent-mcp/src/server.ts` | 1fc9f0f | U5 |
| `src/agent-mcp/test/activity-tools.test.ts` | new | U5 |
| `src/agent-mcp/test/bin.test.ts` | 1fc9f0f | U5 |
| `src/agent-mcp/test/docs.test.ts` | 1fc9f0f | U5 |
| `docs/agent-mcp.md` | 1fc9f0f | U5 |
| `src/e2e/tests/presence-history.spec.ts` | new | U6 |
| `README.md` | 1fc9f0f | U7 |
| `docs/architecture-overview.md` | 1fc9f0f | U7 |
| `docs/api-index.md` | 1fc9f0f | U7 |
| `docs/component-registry.md` | 1fc9f0f | U7 |
| `src/sync-server/component.yml` | b395882 | U7 |
| `src/sync-server/docs/data-contract.md` | b395882 | U7 |
| `src/sync-server/docs/interface-contract.md` | b395882 | U7 |
| `src/sync-server/docs/test-coverage.md` | b395882 | U7 |
| `src/canvas-web/component.yml` | b395882 | U7 |
| `src/canvas-web/docs/interface-contract.md` | b395882 | U7 |
| `src/canvas-web/docs/test-coverage.md` | b395882 | U7 |
| `src/agent-mcp/component.yml` | 1fc9f0f | U7 |
| `src/agent-mcp/docs/interface-contract.md` | 1fc9f0f | U7 |
| `src/agent-mcp/docs/test-coverage.md` | 1fc9f0f | U7 |
| `src/e2e/component.yml` | 1fc9f0f | U7 |
| `src/e2e/docs/test-coverage.md` | 1fc9f0f | U7 |
| `product.yml` | 1fc9f0f | U7 |

`src/sync-server/docs/openapi.yaml` reads `b395882` on `origin/main`. P1 changed it on this branch at `982f229`, and no unit edits it. `src/sync-server/docs/migrations/proposed-canvas-history.md` exists on this branch only, from `982f229`.

## Units

Each test goes RED before its code goes GREEN. A test that pins behaviour the code already has proves its oracle first. A planted fault must turn it red.

### U1 - History store and recorder (sync-server, REQ-003 AC-1 to AC-3)

- `migrations/004_canvas_history.sql` follows `docs/migrations/proposed-canvas-history.md`. ADR-0023 records the additive change.
- `history.ts` exports the `HistoryEntry` and `HistoryStore` types, a memory store, and a PostgreSQL store.
  - `append` inserts a row and deletes the canvas's rows older than the newest 10,000, in one transaction.
  - `mergeLatest` updates the time and excerpt of an entry.
  - `page(canvasId, before, limit)` reads newest first and returns `next`.
- `history.ts` also exports `createHistoryRecorder({ store, log, onEntry })`. It attaches to a `Y.Doc` and returns a detach function.
  - It reads the actor and name from the transaction origin. It skips a transaction with no actor.
  - It writes one entry per sticky per transaction and merges an update within 5 s.
  - It catches each store error and logs `history-write-failed` with the canvas id and error code.
- U1 leaves `index.ts` alone. U3 wires the recorder.
- `test/pg.ts` drops `canvas_history` before `canvases`. `test/storage.test.ts` expects `004_canvas_history`.
- `history.test.ts`: AC-1 add, update, and delete entries with a memory store. AC-2 the 5 s merge with fake timers. AC-3 a failing store.
- `history-store.test.ts`: AC-2 the 10,000 cap and AC-3 a restart keeps entries, both on PostgreSQL.

### U2 - Presence registry and push (sync-server, REQ-001 server side)

- `presence.ts` holds the per-canvas registry. It counts Yjs connections and streams per actor and expires REST touches after 60 s.
  - It sorts agents last, then by name. It calls `onChange(canvasId, actors)` on each change.
- Names: `ConnectionContext`, `RestContext`, and `AgentCaller` gain `name`. A person reads `preferred_username`, cut to 64 characters, or "Person " plus 8 subject characters.
  - `agentTokens.ts` returns the token name on verify, if it does not yet.
- `index.ts`: `onAuthenticate` sets `name`. `onConnect` and `onDisconnect` feed the registry. `onChange` sends the stateless presence push to each connection of the canvas.
- A new connection gets the list at once.
- `events.ts`: a stream open and close feed the registry. The stream actor keeps `{ kind, id }`.
- `test/canvas-api.test.ts:717` gains `name` in its hand-built context.
- `presence.test.ts`: AC-1 a lone person. AC-2 an agent joins and leaves with a forged awareness name ignored, p95 below 500 ms. AC-3 REST expiry with fake timers.
- U2 runs its tests with `TEST_DATABASE_URL` unset, so the database suites skip while U1 owns the database.

### U3 - Routes and wiring (sync-server, REQ-004 AC-1 to AC-3, REQ-003 wiring)

- `canvasApi.ts` adds `listPresence` and `listHistory` to `CANVAS_API_ROUTES`. Both need read access.
  - `before` must match `^[0-9]{1,19}$`. `limit` must be a whole number from 1 to 100. Else 400 `invalid-query`.
  - Each REST call touches the registry for its actor.
- `index.ts` takes a `historyStore` option, attaches the recorder at document load, and detaches it at unload.
  - Each recorded entry goes out as the stateless history push.
- `main.ts` passes the PostgreSQL store, or the memory store when `SYNC_STORAGE=memory`.
- `docs/agent-api.md` lists `GET /presence` and `GET /history`, so `canvas-api.test.ts:643` passes.
- `presence-history-api.test.ts`: AC-1 empty history and a lone caller. AC-2 paging walks 120 entries in pages of 50. AC-3 401, 403, 404, and `invalid-query`, plus a sentinel email scan.
- `history-wiring.test.ts`: a Yjs edit with no stream open records an entry. The history push reaches a provider within 2 s at p95.

### U4 - Presence list and history panel (canvas-web, REQ-001 browser, REQ-002 AC-1 and AC-2)

- `session.ts` handles the stateless `presence` and `history` messages and exposes them to the page.
- `PresenceList.tsx` renders a list named "People on this canvas" in the toolbar. Each agent carries a text "Agent" badge.
- `historyApi.ts` calls `GET /history` with the OIDC token, as `shareApi.ts` does. It codes against `openapi.yaml`.
- `HistoryPanel.tsx` opens from a **History** button.
  - It shows 50 rows per page, newest first, a **Load older** button, and "No changes yet" on an empty canvas.
  - It prepends live entries from the push and replaces a merged entry by id.
  - A failed history read shows "History is unavailable".
  - Each row shows the name, the badge, "added", "edited", or "deleted", the excerpt, and a relative time with the ISO time in a title.
- `presence-list.test.tsx` and `history-panel.test.tsx` cover each case with a fake session and a fake fetch.

### U5 - MCP tools (agent-mcp, REQ-005)

- `tools/activity.ts` registers `list_presence` and `get_history`, both with `readOnlyHint` true. It codes against `openapi.yaml`.
  - `get_history` takes `before` as a string of digits and `limit` from 1 to 100. Its results carry the UNTRUSTED note.
  - Errors keep the `{status} {code}` form.
- `server.ts` calls `registerActivityTools`.
- `bin.test.ts` and `docs.test.ts` move from 8 tools to 10.
- `docs/agent-mcp.md` names both tools and both routes.
- `activity-tools.test.ts`: round trips against a stub HTTP server that answers in the `openapi.yaml` shapes. It also covers a bad input with 0 requests and a sentinel email scan.
- U6 and the batch-end suite cover the tools against the real U3 routes.

### U6 - Browser test (e2e, REQ-002 AC-3)

- `presence-history.spec.ts`: the owner signs in through Keycloak and issues an editor agent token in the **Share** panel.
- An agent adds a sticky through REST. The owner sees the agent with the "Agent" badge in the presence list.
- The history panel shows the agent's "added" row with the excerpt.
- The Playwright `webServer` starts the sync server on port 1234 with memory storage, and Vite on port 5173.

### U7 - Living docs

- `README.md`, `docs/architecture-overview.md`, `docs/api-index.md`, and `docs/component-registry.md` describe presence and history.
- `src/sync-server/docs/data-contract.md` adds `canvas_history`. Each touched component updates its `component.yml`, interface contract, and test coverage.
- `product.yml` moves to 0.9.0. The other version fields move in P4 ship.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/migrations/004_canvas_history.sql`, `src/sync-server/src/history.ts`, `src/sync-server/test/history.test.ts`, `src/sync-server/test/history-store.test.ts`, `src/sync-server/test/pg.ts`, `src/sync-server/test/storage.test.ts` | 1 | none | db:TEST_DATABASE_URL |
| U2 | none | `src/sync-server/src/presence.ts`, `src/sync-server/src/api.ts`, `src/sync-server/src/agentTokens.ts`, `src/sync-server/src/events.ts`, `src/sync-server/src/index.ts`, `src/sync-server/src/canvasApi.ts`, `src/sync-server/test/presence.test.ts`, `src/sync-server/test/canvas-api.test.ts` | 1 | none | none |
| U3 | U1, U2 | `src/sync-server/src/canvasApi.ts`, `src/sync-server/src/index.ts`, `src/sync-server/src/main.ts`, `docs/agent-api.md`, `src/sync-server/test/presence-history-api.test.ts`, `src/sync-server/test/history-wiring.test.ts` | 2 | none | db:TEST_DATABASE_URL |
| U4 | U2 | `src/canvas-web/src/PresenceList.tsx`, `src/canvas-web/src/HistoryPanel.tsx`, `src/canvas-web/src/historyApi.ts`, `src/canvas-web/src/session.ts`, `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/src/styles.css`, `src/canvas-web/test/presence-list.test.tsx`, `src/canvas-web/test/history-panel.test.tsx` | 2 | none | none |
| U5 | U2 | `src/agent-mcp/src/tools/activity.ts`, `src/agent-mcp/src/server.ts`, `src/agent-mcp/test/activity-tools.test.ts`, `src/agent-mcp/test/bin.test.ts`, `src/agent-mcp/test/docs.test.ts`, `docs/agent-mcp.md` | 2 | none | none |
| U6 | U3, U4 | `src/e2e/tests/presence-history.spec.ts` | 3 | none | port:1234, port:5173, port:8080 |
| U7 | U3, U4, U5 | `README.md`, `docs/architecture-overview.md`, `docs/api-index.md`, `docs/component-registry.md`, `src/sync-server/component.yml`, `src/sync-server/docs/data-contract.md`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `src/agent-mcp/component.yml`, `src/agent-mcp/docs/interface-contract.md`, `src/agent-mcp/docs/test-coverage.md`, `src/e2e/component.yml`, `src/e2e/docs/test-coverage.md`, `product.yml` (living docs unit) | 3 | none | none |

- `src/sync-server/src/index.ts` and `src/sync-server/src/canvasApi.ts`: U2 edits them in batch 1, U3 in batch 2.
- `pnpm-lock.yaml`: no unit changes it, as the run adds no library.
- The test database: U1 owns it in batch 1 and U3 in batch 2. U2, U4, and U5 run their tests with `TEST_DATABASE_URL` unset. The full suite runs at each batch end.
- Ports: the sync-server, agent-mcp, and canvas-web Vitest suites start servers on port 0. Only U6 binds ports 1234, 5173, and 8080.
- U4 and U5 code against `openapi.yaml`, which P1 wrote. U4 and U5 tests run against a fake fetch or the U2 server, so they need no U3 route at write time. The batch-end suite runs them against the U3 routes.

## Assumptions

Each is a risk item with likelihood: medium.

| ID | Assumption | Impact if Wrong |
|----|-----------|----------------|
| A-001 | Keycloak sets `preferred_username` for every account | The server shows "Person" with the short subject id |
| A-002 | A REST caller counts as present for 60 s after its last call | A later row tunes the window |

## Open Questions

| ID | Question | Blocking |
|----|----------|----------|
| none | none | none |
