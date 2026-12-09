---
title: "Dependencies: E2E and Performance Suites"
summary: "What the e2e package depends on and what depends on it."
status: "active"
version: "0.3.0"
---
# Dependencies - E2E and Performance Suites

**Component:** e2e

## Upstream

| Dependency | Kind | Use |
|------------|------|-----|
| `sync-server` | process | Playwright starts it on port 1234 for the tests and on port 1240 for the performance suites |
| `canvas-web` | process | Playwright starts the Vite dev server on port 5173 for the tests, and `vite preview` of the production build on port 5180 for the suites |
| `board-model` | workspace import | `addSticky` and `STICKY_KINDS` in the seed script |
| `@hocuspocus/provider` | npm runtime | The seed script and the sync latency suite open providers |
| `yjs` | npm runtime | The seed script writes one Yjs transaction |
| `@playwright/test` | npm dev | Test runner and browser control, pinned at 1.63.0 |
| `vitest` | npm dev | Unit tests for the seed script, the gate, and the report helpers |
| `@event-storming/sync-server` | workspace dev | Declared in devDependencies. The suites start the server with `pnpm --filter`. |

## Downstream

No other component depends on the e2e package. The root `pnpm test:e2e`, `pnpm perf:gpu`, and `pnpm perf:ci` scripts call it. The CI workflow runs the "Performance gate" job with `pnpm perf:ci`.

See `docs/dependency-graph.md` for the full graph.
