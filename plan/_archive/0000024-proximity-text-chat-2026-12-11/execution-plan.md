# Execution Plan - Proximity text chat

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000024-proximity-text-chat
**Version:** 0.15.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-chat-store.md](requirements/req-001-chat-store.md) | Shared checks, the in-memory store, the rate limit, and the stateless push |
| [req-002-chat-panel.md](requirements/req-002-chat-panel.md) | A browser chat panel that sends from the view centre and shows near messages |
| [req-003-chat-api.md](requirements/req-003-chat-api.md) | Two REST routes send and read chat for people and agents |
| [req-004-chat-mcp.md](requirements/req-004-chat-mcp.md) | MCP tools `send_chat` and `read_chat` wrap the two routes |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | A chat message reaches a connected browser on a local run | p95 below 500 ms over 20 posts | REQ-003 AC-2 integration test with a Hocuspocus provider |
| NFR-002 | Reliability | Messages kept per canvas | 200 or fewer after 205 posts, none older than 24 hours | REQ-001 AC-2 unit test with fake time |
| NFR-003 | Security | Posts per actor and canvas in 10 s | 10. The 11th gets 429 `rate-limited`. | REQ-001 AC-3 and REQ-003 AC-3 tests |
| NFR-004 | Privacy | Chat text in logs | 0 over every case | Sentinel text scan of the captured log in REQ-003 AC-3 |
| NFR-005 | Accessibility | Serious or critical axe-core issues with the chat panel open | 0 | REQ-002 Playwright test with axe-core |
| NFR-006 | Compatibility | Existing routes, pushes, and suites | unchanged | The full suite |

## API Summary

The full contract is in `src/sync-server/docs/openapi.yaml`, written in P1. Both routes need canvas access, any role, with an OIDC token or an agent token. Both give the same 401, 403, and 404 answers as `GET /stickies`.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| POST | /api/v1/canvases/{canvasId}/chat | 201 `ChatMessage`. Body `ChatInput { text, x, y }`. A bad body gets 400 `invalid-body`. A flood gets 429 `rate-limited`. | 0000024-proximity-text-chat |
| GET | /api/v1/canvases/{canvasId}/chat?after&x&y | 200 `ChatPage { messages, cursor }`, oldest first. A bad query gets 400 `invalid-query`. | 0000024-proximity-text-chat |

Stateless push over Hocuspocus, to every browser of the canvas:

| Message | When |
|---------|------|
| `{ "type": "chat", "message": ChatMessage }` | Each new message |

MCP tools in agent-mcp:

| Tool | Input | Route out |
|------|-------|-----------|
| `send_chat` | `{ text, x, y }` | POST `/chat` |
| `read_chat` | `{ after?: digits, x?, y? }` | GET `/chat` |

## Data Model Summary

No table changes. `src/sync-server/docs/data-contract.md` gains the in-memory chat store.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Chat message, in memory | sync-server | `seq`, `at`, `actor { kind, id, name }`, `text`, `x`, `y` | One list per canvas. At most 200 messages, each at most 24 hours old. Lost at restart. |
| Send window, in memory | sync-server | canvas id, actor kind and id, send times in the last 10 s | One window per actor and canvas |

## Component Interactions

```mermaid
flowchart LR
  Browser[canvas-web] -- "POST /chat, GET /chat" --> API[sync-server REST]
  MCP[agent-mcp] -- "POST /chat, GET /chat" --> API
  API -- "add, list" --> Store[chat store in memory]
  API -- "stateless chat push" --> Hocus[Hocuspocus]
  Hocus -- "chat push" --> Browser
  Browser -- "near filter" --> Model[board-model chat checks]
  Store -- "text and point checks" --> Model
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Public interface change: board-model exports chat constants and checks | none found. No test lists the board-model exports. | U1 |
| Public interface change: routes `POST` and `GET /chat` | `src/sync-server/test/canvas-api.test.ts:672` probes every spec path, so U3 adds both routes to `CANVAS_API_ROUTES`. `canvas-api.test.ts:706` checks each spec route against `docs/agent-api.md`, so U3 lists both. | U3 |
| Public interface change: `SceneNavigation` gains `viewCentre` | `src/canvas-web/test/pain-points-panel.test.tsx:24-29` builds the controls by hand. U4 adds `viewCentre`. The other 10 files that mock `StickyScene` pass no typed controls. | U4 |
| Output change: stateless `chat` push | none found for `"chat"` in `src/*/test` or `src/e2e/tests`. `parseStatelessMessage` keeps its other cases. | U3, U4 |
| Output change: toolbar gains a **Chat** button | `src/canvas-web/test/canvas-page.test.tsx` queries buttons by name. No test counts the toolbar buttons. | U4 |
| Output change: agent-mcp lists 14 tools, not 12 | `src/agent-mcp/test/bin.test.ts:10`, `:50`, and `:114`, `src/agent-mcp/test/docs.test.ts:10` and `:39`, `src/agent-mcp/test/phase-tools.test.ts:209`, and `src/agent-mcp/test/sticky-tools.test.ts:149` count or name 12 tools. Each moves to 14. P2 found the last two. | U5 |
| Output change: `docs/agent-mcp.md` names two more tools and routes | `src/agent-mcp/test/docs.test.ts` checks each named route against `openapi.yaml`. Both routes are in the spec. | U5 |
| Output change: `docs/`, `README.md`, `product.yml` | none found in the test folders. `docs-check.mjs` reads each `docs/manifest/*.yml`. | U7 |
| Schema change | none. The run adds no table. | none |
| Path move | none. The run moves no file. | none |
| Workflow job or step edit | none. `ci.yml` stays as it is. | none |
| New test file: board-model and sync-server Vitest files | Each `vitest.config.ts` includes `test/**/*.test.ts`. | U1, U2, U3 |
| New test file: canvas-web Vitest files | `src/canvas-web/vite.config.ts` includes `test/**/*.test.tsx` and `test/**/*.test.ts`. | U4 |
| New test file: agent-mcp Vitest file | `src/agent-mcp/vitest.config.ts` includes `test/**/*.test.ts`. | U5 |
| New test file: `src/e2e/tests/chat.spec.ts` | `src/e2e/playwright.config.ts` sets `testDir: "tests"`. `pnpm test:e2e` in `ci.yml` picks it up. | U6 |
| Diff reader | none. No unit reads a git diff. | none |
| Hook change | none. No unit changes a hook. | none |

## Branch-point reads

Read from `origin/main` at `70ea4c4`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/board-model/src/chat.ts` | new | U1 |
| `src/board-model/src/index.ts` | de83ad8 | U1 |
| `src/board-model/test/chat.test.ts` | new | U1 |
| `src/sync-server/src/chat.ts` | new | U2 |
| `src/sync-server/test/chat-store.test.ts` | new | U2 |
| `src/sync-server/src/canvasApi.ts` | 69c3338 | U3 |
| `src/sync-server/src/index.ts` | 723a004 | U3 |
| `docs/agent-api.md` | 69c3338 | U3 |
| `src/sync-server/test/chat-api.test.ts` | new | U3 |
| `src/canvas-web/src/session.ts` | 723a004 | U4 |
| `src/canvas-web/src/chatApi.ts` | new | U4 |
| `src/canvas-web/src/ChatPanel.tsx` | new | U4 |
| `src/canvas-web/src/StickyScene.tsx` | 678bc5e | U4 |
| `src/canvas-web/src/CanvasPage.tsx` | 678bc5e | U4 |
| `src/canvas-web/src/main.tsx` | 723a004 | U4 |
| `src/canvas-web/src/styles.css` | 678bc5e | U4 |
| `src/canvas-web/test/chat-panel.test.tsx` | new | U4 |
| `src/canvas-web/test/pain-points-panel.test.tsx` | 678bc5e | U4 |
| `src/agent-mcp/src/tools/chat.ts` | new | U5 |
| `src/agent-mcp/src/server.ts` | 70ea4c4 | U5 |
| `src/agent-mcp/test/chat-tools.test.ts` | new | U5 |
| `src/agent-mcp/test/bin.test.ts` | de83ad8 | U5 |
| `src/agent-mcp/test/docs.test.ts` | de83ad8 | U5 |
| `docs/agent-mcp.md` | 70ea4c4 | U5 |
| `src/agent-mcp/test/phase-tools.test.ts` | de83ad8 | U5 |
| `src/agent-mcp/test/sticky-tools.test.ts` | de83ad8 | U5 |
| `src/e2e/tests/chat.spec.ts` | new | U6 |
| `README.md` | 678bc5e | U7 |
| `docs/architecture-overview.md` | 70ea4c4 | U7 |
| `docs/api-index.md` | 69c3338 | U7 |
| `docs/component-registry.md` | 70ea4c4 | U7 |
| `docs/dependency-graph.md` | 70ea4c4 | U7 |
| `src/board-model/component.yml` | de83ad8 | U7 |
| `src/board-model/docs/interface-contract.md` | de83ad8 | U7 |
| `src/board-model/docs/test-coverage.md` | de83ad8 | U7 |
| `src/sync-server/component.yml` | 69c3338 | U7 |
| `src/sync-server/docs/data-contract.md` | a7d9582 | U7 |
| `src/sync-server/docs/interface-contract.md` | 69c3338 | U7 |
| `src/sync-server/docs/test-coverage.md` | 69c3338 | U7 |
| `src/canvas-web/component.yml` | 678bc5e | U7 |
| `src/canvas-web/docs/interface-contract.md` | 678bc5e | U7 |
| `src/canvas-web/docs/test-coverage.md` | 678bc5e | U7 |
| `src/agent-mcp/component.yml` | 70ea4c4 | U7 |
| `src/agent-mcp/docs/interface-contract.md` | 70ea4c4 | U7 |
| `src/agent-mcp/docs/test-coverage.md` | 70ea4c4 | U7 |
| `src/e2e/component.yml` | 836be83 | U7 |
| `src/e2e/docs/test-coverage.md` | 836be83 | U7 |
| `product.yml` | 70ea4c4 | U7 |

`src/sync-server/docs/openapi.yaml` reads `69c3338` on `origin/main`. P1 changed it on this branch at `900a3ca`, and no unit edits it.

## Units

Each test goes RED before its code goes GREEN.

### U1 - Chat checks (board-model, REQ-001 shared part)

- `src/chat.ts` exports `CHAT_RADIUS`, `MAX_CHAT_TEXT_LENGTH`, `CHAT_COORDINATE_LIMIT`, `normaliseChatText`, `isChatPoint`, and `isNearChat`.
- `index.ts` re-exports it.
- `test/chat.test.ts` covers the trim, the length bounds in code points, control characters, point bounds, and the radius edge.

### U2 - Chat store (sync-server, REQ-001 AC-1 to AC-3)

- `src/chat.ts` exports `createChatStore({ now })` with `add(canvasId, actor, input)` and `list(canvasId, after, near?)`.
  - `add` returns the message, or the error `invalid-body` or `rate-limited`.
  - The store caps 200 messages and 24 hours per canvas, and 10 sends per 10 s per actor.
- `test/chat-store.test.ts` covers each criterion with a fake clock.

### U3 - Routes and push (sync-server, REQ-003 AC-1 to AC-3)

- `canvasApi.ts` adds `sendChat` and `listChat`, neither a write route, so viewers may post.
  - `sendChat` reads a JSON body of at most 4 KiB. It calls `onChat(canvasId, message)` after a store add.
  - `listChat` parses `after`, `x`, and `y`. A bad query gets 400 `invalid-query`.
  - A store error maps to 400 `invalid-body` or 429 `rate-limited`.
- `index.ts` creates the store and sends `{ "type": "chat", "message" }` to each connection of the canvas.
- `docs/agent-api.md` lists both routes.
- `test/chat-api.test.ts` covers each criterion through `createSyncServer`, with a provider for the push and a captured log.

### U4 - Chat panel (canvas-web, REQ-002 AC-1 to AC-3)

- `StickyScene.tsx` adds `viewCentre()` to `SceneNavigation`. It returns the canvas point at the centre of the canvas area.
- `session.ts` parses the `chat` push with the board-model checks and adds `onChat`.
- `chatApi.ts` calls both routes with the OIDC token, as `historyApi.ts` does.
- `ChatPanel.tsx` follows REQ-002. `CanvasPage.tsx` adds the **Chat** button and panel. `main.tsx` builds the chat client. `styles.css` styles the panel.
- `pain-points-panel.test.tsx` adds `viewCentre` to its controls.
- `chat-panel.test.tsx` covers each criterion with a fake session and a fake fetch.

### U5 - MCP tools (agent-mcp, REQ-004 AC-1 to AC-3)

- `tools/chat.ts` registers `send_chat` and `read_chat`. `read_chat` has `readOnlyHint` true. Results carry the UNTRUSTED note.
- `server.ts` calls `registerChatTools`.
- `bin.test.ts` and `docs.test.ts` move from 12 tools to 14. `docs/agent-mcp.md` names both tools and routes.
- `chat-tools.test.ts` runs against a stub HTTP server in the `openapi.yaml` shapes.

### U6 - Browser test (e2e, REQ-002 Playwright)

- `chat.spec.ts`: an owner and an editor sign in on one canvas with views near each other. A third member pans far away.
- The owner sends a message. The editor sees it. The far member does not.
- An agent posts near the owner through REST. The owner sees it with the "Agent" label.
- axe-core finds no serious or critical issue with the panel open.

### U7 - Living docs

- `README.md`, `docs/architecture-overview.md`, `docs/api-index.md`, `docs/component-registry.md`, and `docs/dependency-graph.md` describe chat.
- Each touched component updates its `component.yml`, interface contract, and test coverage. `src/sync-server/docs/data-contract.md` adds the chat store.
- `product.yml` moves to 0.15.0 in P4 ship.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/board-model/src/chat.ts`, `src/board-model/src/index.ts`, `src/board-model/test/chat.test.ts` | 1 | Every other unit imports its checks | none |
| U2 | U1 | `src/sync-server/src/chat.ts`, `src/sync-server/test/chat-store.test.ts` | 2 | none | none |
| U4 | U1 | `src/canvas-web/src/session.ts`, `src/canvas-web/src/chatApi.ts`, `src/canvas-web/src/ChatPanel.tsx`, `src/canvas-web/src/StickyScene.tsx`, `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/src/main.tsx`, `src/canvas-web/src/styles.css`, `src/canvas-web/test/chat-panel.test.tsx`, `src/canvas-web/test/pain-points-panel.test.tsx` | 2 | none | none |
| U5 | U1 | `src/agent-mcp/src/tools/chat.ts`, `src/agent-mcp/src/server.ts`, `src/agent-mcp/test/chat-tools.test.ts`, `src/agent-mcp/test/bin.test.ts`, `src/agent-mcp/test/docs.test.ts`, `src/agent-mcp/test/phase-tools.test.ts`, `src/agent-mcp/test/sticky-tools.test.ts`, `docs/agent-mcp.md`, `docs/manifest/agent-mcp.md.yml` | 2 | none | none |
| U3 | U2 | `src/sync-server/src/canvasApi.ts`, `src/sync-server/src/index.ts`, `docs/agent-api.md`, `src/sync-server/test/chat-api.test.ts` | 3 | Needs the U2 store | none |
| U6 | U3, U4 | `src/e2e/tests/chat.spec.ts` | 4 | none | port:1234, port:5173, port:8080 |
| U7 | U3, U4, U5 | `README.md`, `docs/architecture-overview.md`, `docs/api-index.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `src/board-model/component.yml`, `src/board-model/docs/interface-contract.md`, `src/board-model/docs/test-coverage.md`, `src/sync-server/component.yml`, `src/sync-server/docs/data-contract.md`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `src/agent-mcp/component.yml`, `src/agent-mcp/docs/interface-contract.md`, `src/agent-mcp/docs/test-coverage.md`, `src/e2e/component.yml`, `src/e2e/docs/test-coverage.md` (living docs unit) | 4 | none | none |

- `pnpm-lock.yaml`: no unit changes it, as the run adds no library.
- U4 and U5 code against `openapi.yaml`, which P1 wrote. Their tests use a fake fetch or a stub server, so they need no U3 route at write time.
- Ports: the Vitest suites start servers on port 0. Only U6 binds ports 1234, 5173, and 8080.

## Assumptions

Each is a risk item with likelihood: medium.

| ID | Assumption | Impact if Wrong |
|----|-----------|----------------|
| A-001 | A radius of 1,000 canvas units matches "near" on the board | A later row tunes one constant |
| A-002 | Chat may end at a server restart | A later row adds a table through an additive migration |

## Open Questions

| ID | Question | Blocking |
|----|----------|----------|
| none | none | none |
