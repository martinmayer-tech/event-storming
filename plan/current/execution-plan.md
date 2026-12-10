# Execution Plan - Agent MCP server

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000008-agent-mcp
**Version:** 0.8.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-mcp-sticky-tools.md](requirements/req-001-mcp-sticky-tools.md) | A stdio MCP server reads its env config and runs every sticky action through the agent REST API |
| [req-002-mcp-canvas-file-tools.md](requirements/req-002-mcp-canvas-file-tools.md) | MCP tools export the canvas file and import one |
| [req-003-mcp-change-feed.md](requirements/req-003-mcp-change-feed.md) | `get_changes` returns the sticky changes after a cursor from a bounded buffer |
| [req-004-mcp-setup-docs.md](requirements/req-004-mcp-setup-docs.md) | One bin starts the server, one page wires it into a host, and a browser test proves the loop |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | `add_sticky` to a connected Yjs client on a local run | p95 below 200 ms over 100 calls | REQ-001 AC-1 integration test |
| NFR-002 | Performance | `get_changes` long poll return after a write | within 200 ms of the write | REQ-003 AC-1 integration test |
| NFR-003 | Performance | `add_sticky` to a signed-in browser | within 2 s | REQ-004 AC-3 Playwright test |
| NFR-004 | Security | Token copies in stdout, stderr, and tool results | 0 over every tool, success and failure | REQ-001 AC-3 and REQ-003 AC-3 sentinel scans |
| NFR-005 | Security | HTTP requests that a bad tool input sends | 0 over the bad cases | REQ-001 AC-2 and REQ-002 AC-3 request counts |
| NFR-006 | Reliability | Change buffer size | 1,000 events or fewer | REQ-003 AC-2 unit test with 1,005 events |
| NFR-007 | Reliability | Reconnect waits, and reconnects after a 4401 close | 1, 2, 4, 8, 16, 30, 30 s, then 0 attempts over 5 s after 4401 | REQ-003 AC-2 and AC-3 tests with fake timers |
| NFR-008 | Operability | Start with a missing or bad env var | exit code 1 within 2 s, stderr names the variable only | REQ-001 AC-3 process test |
| NFR-009 | Compatibility | Routes that the client calls | only routes in `openapi.yaml` 0.7.0, and every existing suite passes unchanged | REQ-004 AC-2 docs test and the full suite |

## API Summary

No OpenAPI spec for this run. The server exposes MCP tools over stdio and calls the 0.7.0 `/api/v1` routes of `src/sync-server/docs/openapi.yaml`. It adds no route.

| MCP tool in | Input | Route out, under `/api/v1/canvases/{canvasId}` | Output |
|-------------|-------|---------------------------------|--------|
| `list_stickies` | `{}` | GET `/stickies` | `{ stickies }` |
| `get_sticky` | `{ id }` | GET `/stickies/{stickyId}` | the sticky |
| `add_sticky` | `{ text, kind?, x, y }` | POST `/stickies` | the new sticky |
| `update_sticky` | `{ id, text?, kind?, x?, y? }` | PATCH `/stickies/{stickyId}` | the sticky |
| `delete_sticky` | `{ id }` | DELETE `/stickies/{stickyId}` | `{ deleted: true, id }` |
| `export_canvas` | `{}` | GET `/export` | the canvas file, format version 1 |
| `import_canvas` | `{ file }` | POST `/import` | `{ imported, skipped }` |
| `get_changes` | `{ after?, waitMs? }` | GET `/events` (WebSocket, opened at start) | `{ events, cursor, gap }` |

A failed call returns `isError: true` with the text `{status} {error code}`. A network failure returns `0 unreachable`.

## Data Model Summary

agent-mcp owns no stored data and needs no migration or data contract. sync-server keeps every canvas and token.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Change buffer, in memory | agent-mcp | `seq`, `type`, `stickyId`, `actor`, `sticky?`, `changes?` | Fed by the event stream. Lost at process exit. |

## Component Interactions

```mermaid
flowchart LR
  Host[MCP host] -- "stdio JSON-RPC" --> MCP[agent-mcp]
  MCP -- "REST /api/v1 + Bearer token" --> API[sync-server api]
  MCP -- "WS /api/v1/.../events" --> Events[event stream]
  MCP -- "kinds and limits" --> Model[board-model]
  Browser[canvas-web] -- "Yjs WS /" --> Hocus[Hocuspocus]
  API --> Hocus
  Hocus -- "onChange" --> Events
```

## Test impact

<!-- rule: piv-template-test-impact-table -->
| Cause | Test | Unit |
|-------|------|------|
| Public interface change: new bin `event-storming-mcp` and 8 MCP tools | none found for `agent-mcp` or `event-storming-mcp` in `src/*/test`, `src/e2e/tests`, `src/e2e/perf`, `ravintio-north-star/tests` | U1 |
| Public interface change: sync-server routes | none. The run changes no route. | none |
| Schema or data shape change | none. agent-mcp owns no data. | none |
| Output change: version bump to 0.8.0 | none found for `0.7.0` in the test folders. `ravintio-north-star/tests/response-cut.test.mjs:47` reads `product.yml`, but only its `baselineCommand` line. | P4 ship |
| Output change: `product.yml` gains an `agent-mcp` components entry | `ravintio-north-star/tests/response-cut.test.mjs:47` reads `baselineCommand` only, so it stays green. `ravintio-north-star/scripts/product-version.mjs` reads the list for `max-component-version`. | U5 |
| Output change: new workspace package under `src/*` | none found for package or component lists in the test folders. `pnpm-workspace.yaml` takes `src/*`. Root `pnpm test` runs each package `test` script. Root `eslint.config.js` lints every package. | U1 |
| Output change: `pnpm-lock.yaml` | none found in the test folders. `.github/workflows/ci.yml:42`, `:63`, `:91`, `:120` run `pnpm install --frozen-lockfile`, so the lockfile must match each `package.json`. | U1, U4 |
| Output change: `README.md` gains an **MCP server** section | none found for `README` in the test folders. U5 adds `src/agent-mcp/test/docs.test.ts` for REQ-004 AC-2. | U5 |
| Output change: `docs/decisions-index.md` row for ADR-0022 | none found in the test folders. `docs-check.mjs` in `.github/workflows/ravintio.yml:133` checks the docs against `docs/manifest`. | none, P1 wrote it |
| Output change: `docs/agent-mcp.md`, `docs/api-index.md`, `docs/component-registry.md`, `docs/architecture-overview.md`, `docs/dependency-graph.md` | none found in the test folders. `docs-check.mjs` reads each `docs/manifest/*.yml`. U5 adds `docs/manifest/agent-mcp.md.yml`. | U5 |
| Path move | none found. The run moves no file. | none |
| Workflow job or step edit | none. The e2e spec builds the bin in `beforeAll`, so `ci.yml` stays as it is. | none |
| New test file: agent-mcp Vitest files | `src/agent-mcp/vitest.config.ts` includes `test/**/*.test.ts`. Root `pnpm test` runs it through the package `test` script. | U1 to U5 |
| New test file: `src/e2e/tests/agent-mcp.spec.ts` | `src/e2e/playwright.config.ts` sets `testDir: "tests"`. `pnpm test:e2e` in `ci.yml:67` picks it up. | U4 |
| Diff reader | none. No unit reads a git diff. | none |
| Hook change | none. No unit changes a hook. | none |

## Branch-point reads

Read from `origin/main` at `698348d`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/agent-mcp/package.json` | new | U1 |
| `src/agent-mcp/tsconfig.json` | new | U1 |
| `src/agent-mcp/tsconfig.build.json` | new | U1 |
| `src/agent-mcp/vitest.config.ts` | new | U1 |
| `src/agent-mcp/src/config.ts` | new | U1 |
| `src/agent-mcp/src/log.ts` | new | U1 |
| `src/agent-mcp/src/apiClient.ts` | new | U1 |
| `src/agent-mcp/src/result.ts` | new | U1 |
| `src/agent-mcp/src/schemas.ts` | new | U1 |
| `src/agent-mcp/src/server.ts` | new | U1 |
| `src/agent-mcp/src/main.ts` | new | U1 |
| `src/agent-mcp/src/tools/stickies.ts` | new | U1 |
| `src/agent-mcp/src/tools/canvasFile.ts` | new | U1, U2 |
| `src/agent-mcp/src/tools/changes.ts` | new | U1, U3 |
| `src/agent-mcp/src/changeFeed.ts` | new | U3 |
| `src/agent-mcp/test/harness.ts` | new | U1 |
| `src/agent-mcp/test/config.test.ts` | new | U1 |
| `src/agent-mcp/test/api-client.test.ts` | new | U1 |
| `src/agent-mcp/test/sticky-tools.test.ts` | new | U1 |
| `src/agent-mcp/test/canvas-file-tools.test.ts` | new | U2 |
| `src/agent-mcp/test/change-feed.test.ts` | new | U3 |
| `src/agent-mcp/test/changes-tool.test.ts` | new | U3 |
| `src/agent-mcp/test/bin.test.ts` | new | U4 |
| `src/agent-mcp/test/docs.test.ts` | new | U5 |
| `eslint.config.js` | 88ba374 | U1 |
| `pnpm-lock.yaml` | b395882 | U1, U4 |
| `src/e2e/package.json` | b6d89ce | U4 |
| `src/e2e/tests/agent-mcp.spec.ts` | new | U4 |
| `src/agent-mcp/component.yml` | new | U5 |
| `src/agent-mcp/docs/*` | new | U5 |
| `src/e2e/component.yml` | b395882 | U5 |
| `src/e2e/docs/test-coverage.md` | b395882 | U5 |
| `src/e2e/docs/dependencies.md` | b395882 | U5 |
| `docs/agent-mcp.md` | new | U5 |
| `docs/manifest/agent-mcp.md.yml` | new | U5 |
| `docs/api-index.md` | b395882 | U5 |
| `docs/component-registry.md` | b395882 | U5 |
| `docs/architecture-overview.md` | b395882 | U5 |
| `docs/dependency-graph.md` | b395882 | U5 |
| `README.md` | b395882 | U5 |
| `product.yml` | b395882 | U5 |

`src/agent-mcp/component.yml` exists on this branch from P1, but not on `origin/main`.

## Units

Each test goes RED before its code goes GREEN. A test that pins behaviour the code already has proves its oracle first. A planted fault must turn it red.

### U1 - Scaffold, config, API client, and sticky tools (agent-mcp, REQ-001 AC-1 to AC-3)

- Scaffold `@event-storming/agent-mcp` at 0.8.0 with the bin `event-storming-mcp` pointing at `dist/main.js`.
  - Scripts: `build` (`tsc -p tsconfig.build.json`), `start`, `typecheck`, `test`.
  - Dependencies: `@modelcontextprotocol/sdk` 1.32.2, `zod` 4.6.7, `ws` 8.23.2, workspace `board-model`.
  - Dev dependencies: `@types/ws` 8.18.2, `tsx`, workspace `sync-server`, `@hocuspocus/provider`, `yjs`.
  - U1 adds every dependency, so U2 and U3 leave `package.json` and the lockfile alone.
- `eslint.config.js` gains a `no-console` rule for `src/agent-mcp/src/**` (R-004). `log.ts` writes to stderr only.
- `config.ts`: a `zod` parse of the three env vars. A bad value throws a message that names the variable only.
- `apiClient.ts`: `fetch` with `Authorization: Bearer`. It maps an API error body to `{status} {code}` and a network failure to `0 unreachable`.
- `result.ts` builds success results with `structuredContent` and a text copy, and error results with `isError`.
- `schemas.ts` holds the shared `zod` pieces from `board-model`: UUID id, text 0 to 500, the 8 kinds, finite x and y.
- `server.ts` builds the `McpServer` named `event-storming` at 0.8.0. It calls `registerStickyTools`, `registerCanvasFileTools`, and `registerChangeTools`.
  - Each register function takes `(server, ctx)` with the config, client, and logger. It returns a disposer that `close()` calls.
  - U1 writes `tools/canvasFile.ts` and `tools/changes.ts` as stubs that register nothing and return a no-op disposer.
- `main.ts` parses the config, exits 1 with one stderr line on failure, and connects the stdio transport.
- `test/harness.ts` starts `createSyncServer` with memory stores on port 0. It issues agent tokens and links an SDK client through `InMemoryTransport`.
- `config.test.ts`, `api-client.test.ts`: each env case, the error mapping, and the header.
- `sticky-tools.test.ts`: AC-1 round trip and p95 below 200 ms over 100 calls to a Yjs client. AC-2 viewer writes and the 5 bad inputs with a fixed request count.
- `config.test.ts`: AC-3 spawns `src/main.ts` through `tsx` with no token, then with `EVENT_STORMING_CANVAS=Bad_Id`. A sentinel token scan covers the sticky tools.

### U2 - Canvas file tools (agent-mcp, REQ-002 AC-1 to AC-3)

- `tools/canvasFile.ts`: `export_canvas` and `import_canvas`. `file` must be a JSON object of at most 5 MiB as JSON text.
- `canvas-file-tools.test.ts`: AC-1 round trip into a second canvas gives `{imported: 2, skipped: 1}`. AC-2 empty canvas.
- `canvas-file-tools.test.ts`: AC-3 viewer `403 read-only`, version 2 `400 invalid-canvas-file`, and bad `file` inputs with 0 requests.

### U3 - Change feed (agent-mcp, REQ-003 AC-1 to AC-3)

- `changeFeed.ts`: a `ws` client on `/events` with the `Authorization` header. It drops the snapshot and numbers each event from 1.
  - The buffer holds 1,000 events and drops the oldest. It tracks the lowest kept `seq` and the last reconnect `seq` for `gap`.
  - Backoff runs 1 s, doubling to 30 s, and resets on a good open. A 4401 close or a 401 upgrade sets `access-lost`.
  - Waiters resolve on the next event or at `waitMs`.
- `tools/changes.ts`: `registerChangeTools` starts the feed and registers `get_changes`. Its disposer closes the socket and timers.
- `change-feed.test.ts`: buffer cap, `gap` rules, backoff waits, and bad messages, with fake timers. AC-2.
- `changes-tool.test.ts`: AC-1 cursor, empty feed, and long poll against a real sync server. AC-3 revocation gives `401 access-lost`, 0 reconnects over 5 s, and 0 token copies.

### U4 - Bin and browser test (agent-mcp, e2e, REQ-004 AC-1, AC-3)

- `bin.test.ts`: `beforeAll` runs the package build. An SDK `StdioClientTransport` starts `dist/main.js`.
  - AC-1: name `event-storming`, version 0.8.0, exactly 8 tools with input schemas, and each stdout line parses as JSON-RPC.
  - Each input schema carries its limits, such as `maxLength: 500` (R-008). A sentinel token scan covers all 8 tools.
- `src/e2e/package.json` gains `@modelcontextprotocol/sdk` 1.32.2 and workspace `agent-mcp` as dev dependencies.
- `agent-mcp.spec.ts`: e2e reaches agent-mcp through its built bin. `beforeAll` runs `pnpm --filter @event-storming/agent-mcp run build`.
  - The Playwright `webServer` already starts the sync server on port 1234 with memory storage, and Vite on port 5173.
  - The owner signs in through Keycloak on port 8080 and issues an editor token in the **Agents** section of the **Share** panel.
  - The spec starts the bin through `StdioClientTransport` with `EVENT_STORMING_URL=http://127.0.0.1:1234`, the canvas, and the token.
  - AC-3: `add_sticky` shows `From MCP` within 2 s. `get_changes` sees `From browser` with a human actor. `delete_sticky` leaves only `From browser`.

### U5 - Living docs (REQ-004 AC-2)

- `docs/agent-mcp.md` and `docs/manifest/agent-mcp.md.yml`, modelled on `docs/manifest/agent-api.md.yml`.
- `src/agent-mcp/docs/`: `purpose.md`, `interface-contract.md`, `dependencies.md`, `risk.md`, `scope.md`, `quirks.md`, `test-coverage.md`. No data contract, as the component owns no data.
- `src/agent-mcp/component.yml` close-out: `status`, `quality`, and `metadata`.
- `src/e2e/component.yml` and `src/e2e/docs/` name the new spec and the agent-mcp dev dependency.
- `docs/api-index.md` and `README.md` link to `docs/agent-mcp.md`. The README section stays at 15 lines or fewer.
- `docs/component-registry.md`, `docs/architecture-overview.md`, and `docs/dependency-graph.md` add agent-mcp. `product.yml` gains its components entry.
- `docs.test.ts`: AC-2 checks the 8 tools, the 3 env vars, one host config block, both links, and routes against `openapi.yaml`.
- Version fields move to 0.8.0 in P4 ship.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/agent-mcp/package.json`, `src/agent-mcp/tsconfig.json`, `src/agent-mcp/tsconfig.build.json`, `src/agent-mcp/vitest.config.ts`, `src/agent-mcp/src/config.ts`, `src/agent-mcp/src/log.ts`, `src/agent-mcp/src/apiClient.ts`, `src/agent-mcp/src/result.ts`, `src/agent-mcp/src/schemas.ts`, `src/agent-mcp/src/server.ts`, `src/agent-mcp/src/main.ts`, `src/agent-mcp/src/tools/stickies.ts`, `src/agent-mcp/src/tools/canvasFile.ts`, `src/agent-mcp/src/tools/changes.ts`, `src/agent-mcp/test/harness.ts`, `src/agent-mcp/test/config.test.ts`, `src/agent-mcp/test/api-client.test.ts`, `src/agent-mcp/test/sticky-tools.test.ts`, `eslint.config.js`, `pnpm-lock.yaml` | 1 | U2 and U3 build on its package, client, harness, and register stubs | pnpm-lock.yaml, node_modules |
| U2 | U1 | `src/agent-mcp/src/tools/canvasFile.ts`, `src/agent-mcp/test/canvas-file-tools.test.ts` | 2 | none | none |
| U3 | U1 | `src/agent-mcp/src/changeFeed.ts`, `src/agent-mcp/src/tools/changes.ts`, `src/agent-mcp/test/change-feed.test.ts`, `src/agent-mcp/test/changes-tool.test.ts` | 2 | none | none |
| U4 | U1, U2, U3 | `src/agent-mcp/test/bin.test.ts`, `src/e2e/package.json`, `src/e2e/tests/agent-mcp.spec.ts`, `pnpm-lock.yaml` | 3 | none | pnpm-lock.yaml, node_modules, build:src/agent-mcp/dist, port:1234, port:5173, port:8080 |
| U5 | U1, U2, U3 | `docs/agent-mcp.md`, `docs/manifest/agent-mcp.md.yml`, `docs/api-index.md`, `docs/component-registry.md`, `docs/architecture-overview.md`, `docs/dependency-graph.md`, `README.md`, `product.yml`, `src/agent-mcp/component.yml`, `src/agent-mcp/docs/*`, `src/e2e/component.yml`, `src/e2e/docs/test-coverage.md`, `src/e2e/docs/dependencies.md`, `src/agent-mcp/test/docs.test.ts` (living docs unit) | 3 | none | none |

U2 and U3 write separate files. Their tests start sync servers on port 0, so they share no port. U1 owns `server.ts` and the register signatures, so neither U2 nor U3 edits it. U4 owns the second lockfile change and every build of `dist/`. U5 writes only docs, manifests, and one docs test.

## Assumptions

| ID | Assumption | Impact if Wrong |
|----|-----------|----------------|
| A-001 | MCP hosts start the server as a child process with environment variables | A later row adds an HTTP transport |
| A-002 | One canvas per process meets agent needs, as one token binds one canvas | A later row adds a canvas argument per tool |
| A-003 | The `tsc` build in `dist/` runs under plain Node, though `board-model` exports TypeScript source | U1 bundles `dist/main.js` with esbuild, and U5 updates REQ-004, the design, and the component docs to match |

## Open Questions

| ID | Question | Blocking |
|----|----------|----------|
| none | none | none |
