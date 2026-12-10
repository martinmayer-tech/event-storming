---
title: "Dependencies: E2E and Performance Suites"
summary: "What the e2e package depends on and what depends on it."
status: "active"
version: "0.7.0"
---
# Dependencies - E2E and Performance Suites

**Component:** e2e

## Upstream

| Dependency | Kind | Use |
|------------|------|-----|
| `sync-server` | process | Playwright starts it on port 1234 for the tests and on port 1240 for the performance suites. `agents.spec.ts` calls its sticky and agent token routes as a Node agent. |
| `canvas-web` | process | Playwright starts the Vite dev server on port 5173 for the tests, and `vite preview` of the production build on port 5180 for the suites |
| `board-model` | workspace import | `addSticky` and `STICKY_KINDS` in the seed script. `addSticky`, `listStickies`, and `stickiesOf` in the latency tests. |
| `@hocuspocus/provider` | npm runtime | The seed script and both latency suites open providers |
| `yjs` | npm runtime | The seed script writes one Yjs transaction |
| `agent-mcp` | workspace dev | `agent-mcp.spec.ts` starts its `event-storming-mcp` bin over stdio |
| `@modelcontextprotocol/sdk` | npm dev | The stdio MCP client in `agent-mcp.spec.ts`, pinned at 1.32.2 |
| `@playwright/test` | npm dev | Test runner and browser control, pinned at 1.63.0 |
| `vitest` | npm dev | Unit tests for the seed script, the gate, the report helpers, the token source, and the realm file |
| `@event-storming/sync-server` | workspace dev | The suites start the server with `pnpm --filter`. The seed and latency tests import `createTestKeys` from `@event-storming/sync-server/testing`. `scaleLatency.test.ts` starts a server with `createSyncServer`. |
| Keycloak 26.4 | network | Start it with `docker compose up -d --wait keycloak`. The browser specs sign in on its page, and Node clients fetch tokens from it through `e2e-cli`. |
| `deploy/keycloak/eventstorming-realm.json`, `docker-compose.yml` | file | `realm.test.ts` reads both and checks the realm, the clients, the users, and the Keycloak service |

## Downstream

No other component depends on the e2e package. The root `pnpm test:e2e`, `pnpm perf:gpu`, and `pnpm perf:ci` scripts call it. The CI workflow runs the "Performance gate" job with `pnpm perf:ci`. That job checks out the base commit to `.perf-base`. If the base installs and builds, the job sets `PERF_BASE_DIR` (ADR-0027).

See `docs/dependency-graph.md` for the full graph.
