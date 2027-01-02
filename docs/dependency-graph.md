# Dependency Graph

> This doc shows how components depend on each other. Its manifest in `docs/manifest/` fixes its scope.

## Component graph

```mermaid
flowchart LR
    W[canvas-web] -->|imports| M[board-model]
    W -->|WebSocket, Yjs protocol| S[sync-server]
    S -->|package dependency| M
    S -->|SQL through pg| P[(PostgreSQL)]
    S -->|guarded HTTPS fetch of link previews| N[Public web]
    W -->|OpenID Connect| K[Keycloak]
    S -->|key set| K
    W -->|REST /api/v1| S
    E -->|password grant| K
    E[e2e] -->|imports| M
    E -->|seeds through Hocuspocus, Yjs protocol| S
    E -->|starts and drives| W
    E -->|starts| S
    W -->|local copy| I[(IndexedDB)]
    A[Agent] -->|REST, event stream, Yjs protocol| S
    H[MCP host] -->|starts, MCP over stdio| C[agent-mcp]
    C -->|imports| M
    C -->|REST /api/v1, event stream| S
    E -->|starts over stdio| C
```

## Edges

| From | To | Kind | Detail |
|------|----|------|--------|
| `canvas-web` | `board-model` | import | Calls sticky operations (ADR-0078, ADR-0083), `isStickyKind`, JSON functions (ADR-0012, ADR-0082), `phaseOf`, `setPhase`, and `isPhase`. Reads its kinds, phases, limits, and types. |
| `canvas-web` | `sync-server` | network | A WebSocket per canvas until sign-out (ADR-0066, ADR-0087). Calls sharing (ADR-0071, ADR-0089, ADR-0110), agent-token, history (ADR-0088, ADR-0093, ADR-0095, ADR-0105, ADR-0146), chat (ADR-0076, ADR-0096, ADR-0101), ICE, and tutorial-progress routes (ADR-0108, ADR-0109). Calls the set-up routes (ADR-0233). Reads pushes (ADR-0114). Retries 429s (ADR-0049). |
| `canvas-web` | Other browsers | network | WebRTC voice (ADR-0069). The tutorial reads link stats (ADR-0043). |
| `canvas-web` | Keycloak | network | PKCE sign-in, sign-out, and retried renewal through `oidc-client-ts` (ADR-0062, ADR-0073, ADR-0092, ADR-0113) |
| `sync-server` | Keycloak | network | Fetches token-checking keys (ADR-0013). Adds invited guests (ADR-0231, ADR-0232). Saves the set-up form and the set-up role (ADR-0233) |
| `e2e` | Keycloak | network | Signs in through the login page as client `e2e-cli` |
| `sync-server` | `board-model` | import | The update check calls `checkChangedStickies` (ADR-0127, ADR-0129) and reads `CANVAS_ROOT`. REST (ADR-0077) calls body parsers (ADR-0107), sticky operations (ADR-0160), JSON functions (ADR-0104, ADR-0112), `phaseOf`, `setPhase`, and `isPhase`. The event stream calls `listStickies`. The history recorder reads `STICKIES_ROOT` and `isStickyKind`. Chat calls checks (ADR-0035, ADR-0122, ADR-0132). |
| `e2e` | Compose files | file | Reads `docker-compose.yml`, `deploy/`, and `product.yml` (ADR-0046, ADR-0057, ADR-0136, ADR-0143, ADR-0152, ADR-0153, ADR-0164 to ADR-0168, ADR-0213). The rehearsal of ADR-0226 and ADR-0227 runs the scripts of `deploy/server` in a git clone |
| `e2e` | `board-model` | import | The seed script calls `addSticky` and reads `STICKY_KINDS` |
| `sync-server` | PostgreSQL | network | Stores canvases at `DATABASE_URL`, migrating at start-up (ADR-0011, ADR-0052, ADR-0064, ADR-0081, ADR-0085, ADR-0099, ADR-0100, ADR-0115, ADR-0210) |
| `sync-server` | Public web | network | Fetches link previews through a guard (ADR-0253) |
| `e2e` | `sync-server` | network | Seed, latency, load, and restart tests open Hocuspocus providers (ADR-0103). Playwright polls `/health` (ADR-0128). |
| `e2e` | `canvas-web` | process | Playwright drives three engines (ADR-0137, ADR-0138, ADR-0155). CI starts the base-commit page on 5181 (ADR-0027, ADR-0033). |
| `canvas-web` | `sync-server` | package, dev only | `test/sync-link.test.ts` starts `createSyncServer` (ADR-0121). `sync-server/testing` signs tokens. Guards: `docs/usability/` (ADR-0140), `Dockerfile` (ADR-0154). |
| `e2e` | `sync-server` | package, dev only | Latency tests start servers and sign tokens |
| `canvas-web` | IndexedDB, localStorage | browser storage | IndexedDB: canvas copies (ADR-0017, ADR-0120, ADR-0124). localStorage: tutorial progress (ADR-0038, ADR-0050) |
| `canvas-web` | Pointer Events | browser input | ADR-0236, ADR-0238 |
| Agent | `sync-server` | network | Uses REST, streams, or Yjs by token (ADR-0021, ADR-0086, ADR-0102, ADR-0130, ADR-0134, ADR-0145, ADR-0149, ADR-0150, ADR-0151, ADR-0157, ADR-0159, ADR-0161) |
| `agent-mcp` | `board-model` | import | Schemas (ADR-0106, ADR-0126) read `STICKY_KINDS`, `PHASES`, `MAX_COORDINATE` (ADR-0080), and length limits (ADR-0079, ADR-0097, ADR-0123). The change feed reads `Sticky` and `StickyPatch` |
| `agent-mcp` | `sync-server` | network | Calls the sticky, item, file, link, connector, layout, search, tag, phase, export, import, presence, history, and chat routes. Opens event streams (ADR-0022, ADR-0029, ADR-0030, ADR-0051, ADR-0084, ADR-0090, ADR-0094, ADR-0098, ADR-0133, ADR-0147) |
| `agent-mcp` | `sync-server` | package, dev only | Tests take servers from `createSyncServer` and tokens from `createTestKeys` |
| `agent-mcp` | Keycloak | network | Refresh-token renewal (ADR-0034, ADR-0156) |
| MCP host | `agent-mcp` | process | Starts `event-storming-mcp` and speaks MCP over stdio. The SDK loads after config checks (ADR-0048, ADR-0131) |
| `e2e` | `agent-mcp` | package, dev only | `agent-mcp.spec.ts` starts the bin over stdio |

Nothing depends on `canvas-web` or `e2e`. The graph is acyclic. Dev-only edges and doc reads (ADR-0075, ADR-0116 to ADR-0119, ADR-0125, ADR-0162, ADR-0163) never ship.

## External packages

| Component | Runtime packages |
|-----------|------------------|
| `board-model` | `yjs` |
| `sync-server` | `@hocuspocus/server`, `@hocuspocus/extension-database`, `pg`, `jose`, `ws`, `yjs`, `y-protocols`, `tsx`, `@resvg/resvg-wasm`, `@expo-google-fonts/inter` (ADR-0203) |
| `canvas-web` | `react`, `react-dom`, `pixi.js`, `@hocuspocus/provider`, `oidc-client-ts`, `yjs`, `y-indexeddb`, `jspdf`, `svg2pdf.js`, `@expo-google-fonts/inter` (ADR-0208) |
| `e2e` | `@hocuspocus/provider`, `yjs`, `@playwright/test` (dev), `vitest` (dev), `@modelcontextprotocol/sdk` (dev), `@axe-core/playwright` (dev) |
| `agent-mcp` | `@modelcontextprotocol/sdk`, `zod`, `ws`, `tsx` |
