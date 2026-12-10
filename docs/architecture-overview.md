# Architecture Overview

> This doc describes the system as it is. Its manifest in `docs/manifest/` fixes its scope.

## System Summary

Event Storming Canvas is a real-time canvas for EventStorming sessions. Collaborators sign in, open a canvas, and add, edit, move, and delete stickies of eight kinds. Every browser on the same canvas sees the same stickies at once. Each canvas lists who is present and keeps a sticky history. Agents use a token-based API.

## Components

| Component | Type | Purpose | Status |
|-----------|------|---------|--------|
| `board-model` | component-pack | Defines the canvas schema and its check, the sticky kinds and operations, and the canvas JSON format | active |
| `sync-server` | microservice | Checks tokens, roles, and updates, relays and stores canvases, tracks presence and history, and serves the sharing and agent APIs | active |
| `canvas-web` | microfrontend | Signs the user in and renders one canvas, with editing, pan, zoom, JSON exchange, presence, history, and sharing | active |
| `e2e` | component-pack | Runs the Playwright tests and the performance suites | active |
| `agent-mcp` | component-pack | Serves MCP tools over stdio for one canvas through the agent API | active |

## Communication Patterns

```mermaid
flowchart LR
    B1[Browser A: canvas-web] -->|WebSocket and REST, bearer token| S[sync-server]
    B2[Browser B: canvas-web] -->|WebSocket and REST, bearer token| S
    B1 -->|code flow with PKCE| K[Keycloak]
    S -->|key set| K
    S -->|SQL through pg| P[(PostgreSQL)]
    B1 -->|imports| M[board-model]
    B2 -->|imports| M
    E[e2e] -->|seeds through Hocuspocus| S
    E -->|drives in Playwright| B1
    O[Docker or CI probe] -->|GET /health| S
    A[Agent] -->|REST, event stream, or Yjs, agent token| S
    H[MCP host] -->|MCP over stdio| C[agent-mcp]
    C -->|REST and event stream, token| S
    E -->|starts over stdio| C
```

- Each browser holds a Yjs document named by the canvas id.
- The browser writes stickies through `board-model`, and Yjs sends the updates.
- The sync server relays each update to the other clients.
- The sync server caps each message at 1 MiB.
- The sync server loads a canvas from PostgreSQL on first use, and stores it at most 2 s after a change (ADR-0011).
- Export and import run in the browser through `board-model` (ADR-0012).
- Agents call REST routes, read a JSON event stream, or join through Yjs (ADR-0021).
- An MCP host runs `agent-mcp` per canvas. Its tools call the REST API (ADR-0022).
- The sync server checks every update against the schema before it applies it (ADR-0020).
- The sync server tracks presence in memory and records sticky changes in `canvas_history` (ADR-0023).

## Access Control

- canvas-web signs the user in through OpenID Connect with PKCE (ADR-0013).
- The sync server checks each token and closes a connection at token expiry.
- The first signed-in opener owns a canvas. The owner invites editors and viewers by email (ADR-0014).
- A viewer connects read-only.
- The sync server refuses web origins outside `ALLOWED_ORIGINS` (ADR-0015).
- The owner issues agent tokens, each bound to one canvas and one role (ADR-0019).

## Offline and reconnect

- `canvas-web` keeps editing through a lost link. The page shows the link state and the unsynced change count (ADR-0016).
- `canvas-web` renews the token before each connect.
- `canvas-web` keeps a local copy of each canvas in IndexedDB. Sign-out and a `forbidden` refusal clear it (ADR-0017).
- Yjs merges the copies on reconnect. A delete wins over a concurrent edit.

## View and Rendering

- The view holds a pan and a zoom from 10% to 400%.
- The view stays in each browser and never enters the Yjs document (ADR-0008).
- The scene draws only the stickies near the view, and hides text labels below 50% zoom.

## Performance Suites

- `pnpm perf:gpu` gates frame rate and frame interval in headed Chromium on a MacBook (ADR-0009).
- `pnpm perf:ci` compares frame time and sync latency in headless Chromium with a stored baseline.
- `pnpm perf:ci` also fails when the p95 sync latency of 20 clients reaches 200 ms (ADR-0018).

## Data Ownership

| Data Store | Owner | Consumers |
|------------|-------|-----------|
| Canvas documents, in PostgreSQL tables `canvas_documents` and `schema_migrations` | `sync-server` | `canvas-web` through the Yjs protocol |
| Canvas access, in tables `canvases`, `canvas_members`, and `canvas_invites` | `sync-server` | `canvas-web` through the sharing API |
| Agent tokens, in table `agent_tokens` | `sync-server` | `canvas-web` through the agent token routes |
| Canvas history, in table `canvas_history` | `sync-server` | `canvas-web` and `agent-mcp` |
| Presence, in memory only | `sync-server` | `canvas-web` and `agent-mcp` |
| User accounts | Keycloak | `sync-server` through token claims |
| Canvas JSON format, version 1 | `board-model` | `canvas-web` |
| Local canvas copies, in browser IndexedDB databases `es-canvas:{subject}:{canvasId}` | `canvas-web` | `canvas-web` |
| Performance baseline, `src/e2e/perf/baseline/ci-baseline.json` | `e2e` | `e2e` CI suite |

`board-model` and `agent-mcp` store nothing. Data contracts live in `src/{component-id}/docs/data-contract.md`.

## External Dependencies

| Dependency | Type | Components That Use It |
|-----------|------|----------------------|
| Yjs | npm | `board-model`, `sync-server`, `canvas-web`, `e2e` |
| Hocuspocus server and provider | npm | `sync-server`, `canvas-web`, `e2e` |
| React | npm | `canvas-web` |
| PixiJS | npm | `canvas-web` |
| Playwright | npm | `e2e` |
| nginx | container image | `canvas-web` |
| PostgreSQL 16 and `pg` | container image and npm | `sync-server` |
| Keycloak 26.4 | container image | `canvas-web`, `sync-server`, `e2e` |
| `jose` | npm | `sync-server` |
| `ws` | npm | `sync-server` and `agent-mcp` |
| `oidc-client-ts` | npm | `canvas-web` |
| `y-indexeddb` | npm | `canvas-web` |
| `@modelcontextprotocol/sdk` and `zod` | npm | `agent-mcp` |

## Runtime

- Docker Compose runs `postgres`, `keycloak` on port 8080, `sync-server` on port 1234, and `canvas-web` on port 5173. It binds every port to `127.0.0.1` only.
- `sync-server` starts after the `postgres` health check, and `canvas-web` after the `sync-server` one.
- CI on GitHub Actions runs lint, type checks, Vitest, `pnpm audit`, and Playwright.
- CI also starts the Compose stack and checks that a sticky survives a `sync-server` restart.

## Key Architectural Decisions

`docs/decisions-index.md` lists every ADR with its status. ADR-0003 fixes document ownership. ADR-0011 fixes storage. ADR-0013 to ADR-0015 cover access, ADR-0016 to ADR-0018 offline editing, ADR-0019 to ADR-0022 agents, and ADR-0023 presence and history.
