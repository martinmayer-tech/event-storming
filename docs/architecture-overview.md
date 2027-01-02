# Architecture Overview

> This doc describes the system as built. Its manifest in `docs/manifest/` fixes its scope.

## System Summary

Event Storming Canvas is a real-time canvas for EventStorming sessions. Collaborators edit stickies, chat, and talk by voice. A tutorial teaches all three. Agents use an API.

## Components

| Component | Type | Purpose | Status |
|-----------|------|---------|--------|
| `board-model` | component-pack | Defines canvas schema, schema check, sticky kinds, phases, operations (ADR-0160), board items (ADR-0240), and canvas JSON (ADR-0077, ADR-0112). Adds connector routes, layout, mind maps, search, tags, and rich content (ADR-0244 to ADR-0255) | active |
| `sync-server` | microservice | Checks tokens, roles, and updates, relays and stores canvases, tracks presence and history, and serves APIs (ADR-0029, ADR-0064, ADR-0084, ADR-0086, ADR-0115, ADR-0121, ADR-0128, ADR-0134) | active |
| `canvas-web` | microfrontend | Renders canvases: editing (ADR-0091), undo (ADR-0078), phases, hotspots, draw tools, connectors, and snapping (ADR-0242, ADR-0245), touch pan, zoom, JSON (ADR-0072). Offers presence, history (ADR-0093, ADR-0146), chat (ADR-0076, ADR-0101), voice (ADR-0069), sharing, sign-out (ADR-0113), tutorial, usability guard (ADR-0140) | active |
| `e2e` | component-pack | Runs Playwright, performance, and Vitest repo checks, and the server rehearsals of setup, update, and rebuild (ADR-0162, ADR-0163, ADR-0165, ADR-0226, ADR-0227) | active |
| `agent-mcp` | component-pack | Serves per-canvas MCP tools over REST (ADR-0079, ADR-0090, ADR-0094, ADR-0097, ADR-0106, ADR-0111, ADR-0123, ADR-0125, ADR-0126, ADR-0147). | active |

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
    A[Agent] -->|REST, event stream, or Yjs, agent token| S
    H[MCP host] -->|MCP over stdio| C[agent-mcp]
    C -->|REST and event stream, token| S
    E -->|starts over stdio| C
    B1 <-->|WebRTC audio| B2
```

- The sync server relays updates and stores canvases within 2 s of a change (ADR-0011, ADR-0103).
- Agents call REST, read event streams, or use Yjs (ADR-0021, ADR-0102, ADR-0145, ADR-0149, ADR-0157, ADR-0159).
- `agent-mcp` calls REST and renews tokens (ADR-0022, ADR-0034, ADR-0141, ADR-0048, ADR-0051, ADR-0074, ADR-0131, ADR-0133, ADR-0156).
- The server checks updates against the schema (ADR-0020, ADR-0127, ADR-0129, ADR-0150, ADR-0151, ADR-0161).
- The server records changes in `canvas_history` (ADR-0023, ADR-0028, ADR-0081, ADR-0088, ADR-0105).
- Voice flows between browsers over WebRTC, and the tutorial reads link stats (ADR-0036, ADR-0043).

## Access Control

- canvas-web signs users in with PKCE under a Content Security Policy (ADR-0013, ADR-0155).
- The sync server checks tokens and closes expired connections.
- The first signed-in opener owns a canvas and invites editors and viewers by email (ADR-0014).
- The sync server refuses origins outside `ALLOWED_ORIGINS` (ADR-0015).
- Owners issue expiring, chat-limited agent tokens per canvas and role (ADR-0019, ADR-0117, ADR-0118, ADR-0130).

## Offline and reconnect

- `canvas-web` survives link and renewal failures, showing link state and unsynced changes (ADR-0016, ADR-0073, ADR-0092).
- `canvas-web` keeps canvas copies in IndexedDB. Sign-out and `forbidden` refusals clear them (ADR-0017).
- Yjs merges copies on reconnect (ADR-0087).

## Phases and notes

- A `canvas` Yjs root holds the phase: Big Picture, Process Modelling, or Software Design (ADR-0024).
- The phase guides palette and legend but never refuses writes.
- Each sticky holds an optional technology note of up to 500 characters.

## View and Rendering

- Each browser keeps its pan and zoom (10% to 400%) outside Yjs (ADR-0008).
- The scene draws only nearby stickies, and hides labels below 50% zoom.
- The sticky layer is a Pixi render group, so the GPU pans and zooms (ADR-0025).

## Accessibility

- Arrow keys pan the focusable "Canvas view" region, "+" and "-" zoom, and "0" resets (ADR-0025).
- A **Move** icon nudges a sticky by keyboard, and a polite live region reads its position.
- Panels take focus on open and close on Escape.
- No two kinds share outline and size.
- Playwright runs axe-core per page state and keyboard-drives the canvas in each engine (ADR-0138).

## Performance Suites

- `pnpm perf:gpu` gates MacBook frame rate (ADR-0009).
- `pnpm perf:load` loads one canvas (ADR-0139).
- `pnpm perf:ci` compares frame time and sync latency with a baseline (ADR-0018).

## Data Ownership

| Data Store | Owner | Consumers |
|------------|-------|-----------|
| Canvas documents, PostgreSQL tables `canvas_documents` and `schema_migrations` | `sync-server` | `canvas-web` through Yjs |
| Canvas access, tables `canvases`, `canvas_members`, and `canvas_invites` (ADR-0099, ADR-0110, ADR-0124) | `sync-server` | `canvas-web` through sharing routes |
| Agent tokens, table `agent_tokens` | `sync-server` | `canvas-web` through agent-token routes |
| Canvas history, table `canvas_history` | `sync-server` | `canvas-web` and `agent-mcp` |
| Board snapshots, table `canvas_snapshots` (ADR-0210) | `sync-server` | `canvas-web` and `agent-mcp` through snapshot routes |
| Board files, table `canvas_files` (ADR-0252) | `sync-server` | `canvas-web` and `agent-mcp` through file routes |
| Presence, in memory | `sync-server` | `canvas-web` and `agent-mcp` |
| Chat, in memory (ADR-0035, ADR-0054, ADR-0098, ADR-0122, ADR-0132) | `sync-server` | `canvas-web` and `agent-mcp` |
| Voice roster, in memory (ADR-0036) | `sync-server` | `canvas-web` |
| User accounts | Keycloak | `sync-server` reads claims (ADR-0114, ADR-0233) |
| Canvas JSON v2 | `board-model` | `canvas-web`, `sync-server`, and `agent-mcp` |
| Local canvas copies, browser IndexedDB (ADR-0120) | `canvas-web` | `canvas-web` |
| Tutorial progress, `tutorial_progress` (ADR-0045, ADR-0049, ADR-0100, ADR-0108, ADR-0109, ADR-0119) | `sync-server` | `canvas-web` through routes (ADR-0050) |
| Tutorial progress copy, localStorage | `canvas-web` | itself |
| Performance baseline | `e2e` | `e2e` (ADR-0027, ADR-0033) |

`board-model` and `agent-mcp` store nothing. Data contracts live in `src/{component-id}/docs/data-contract.md`.

## External Dependencies

| Dependency | Type | Components That Use It |
|-----------|------|----------------------|
| Yjs | npm | `board-model`, `sync-server`, `canvas-web`, `e2e` |
| Hocuspocus server and provider | npm | `sync-server`, `canvas-web`, `e2e` |
| React | npm | `canvas-web` |
| PixiJS | npm | `canvas-web` |
| Playwright | npm | `e2e` |
| `@axe-core/playwright` | npm, development only | `e2e` |
| nginx 1.30 (ADR-0154) | container image | `canvas-web` |
| coturn 4.19 (ADR-0153) | container image | `canvas-web` voice |
| PostgreSQL 16 and `pg` | container image and npm | `sync-server` |
| Keycloak 26.4 | container image | `canvas-web`, `sync-server`, `e2e` |
| `jose` | npm | `sync-server` |
| `ws` | npm | `sync-server` and `agent-mcp` |
| `oidc-client-ts` | npm | `canvas-web` |
| `y-indexeddb` | npm | `canvas-web` |
| `@modelcontextprotocol/sdk` and `zod` | npm | `agent-mcp` |

## Runtime

- Compose runs `postgres`, `keycloak` on 8080, `sync-server` on 1234, `canvas-web` on 5173, and `coturn` on 3478, bound to `127.0.0.1` (ADR-0057, ADR-0116). Mail goes to `mailpit` on 1025. `deploy/coturn/compose.production.yml` drops Keycloak and adds TLS and public ports (ADR-0046, ADR-0136, ADR-0152, ADR-0164). `deploy/server` adds Caddy and backups (ADR-0165 to ADR-0168).
- CI runs lint, typecheck, Vitest, `pnpm audit`, Playwright, and restart checks.

## Key Architectural Decisions

`docs/decisions-index.md` links every ADR.
