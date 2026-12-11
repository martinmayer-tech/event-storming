# Architecture Overview

> This doc describes the system as it is. Its manifest in `docs/manifest/` fixes its scope.

## System Summary

Event Storming Canvas is a real-time canvas for EventStorming sessions. Collaborators sign in and edit stickies of eight kinds on a shared canvas. Every browser sees each change. Each canvas shows who is present and keeps a history. Agents use a token-based API.

## Components

| Component | Type | Purpose | Status |
|-----------|------|---------|--------|
| `board-model` | component-pack | Defines the canvas schema and its check, the sticky kinds, phases, and operations, and the canvas JSON format | active |
| `sync-server` | microservice | Checks tokens, roles, and updates, relays and stores canvases, tracks presence and history, and serves the sharing and agent APIs (ADR-0029) | active |
| `canvas-web` | microfrontend | Signs the user in and renders one canvas, with editing, phases, pain points, pan, zoom, JSON exchange, presence, history, chat, and sharing | active |
| `e2e` | component-pack | Runs Playwright tests and the performance suites | active |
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

- The sync server relays each update to other clients.
- The sync server stores a canvas in PostgreSQL at most 2 s after a change (ADR-0011).
- Agents call REST routes, read a JSON event stream, or join through Yjs (ADR-0021).
- Per canvas, an MCP host runs `agent-mcp`, which calls REST routes and renews tokens (ADR-0022, ADR-0034).
- The sync server checks updates against the schema (ADR-0020).
- The sync server records changes in `canvas_history` (ADR-0023, ADR-0028).

## Access Control

- canvas-web signs the user in through OpenID Connect with PKCE (ADR-0013).
- The sync server checks each token and closes connections at expiry.
- The first signed-in opener owns a canvas and invites editors and viewers by email (ADR-0014).
- The sync server refuses web origins outside `ALLOWED_ORIGINS` (ADR-0015).
- The owner issues agent tokens, each bound to one canvas and one role (ADR-0019).

## Offline and reconnect

- `canvas-web` keeps editing through a lost link, and shows the link state and unsynced changes (ADR-0016).
- `canvas-web` keeps a local copy of each canvas in IndexedDB. Sign-out and a `forbidden` refusal clear it (ADR-0017).
- Yjs merges the copies on reconnect. A delete wins over a concurrent edit.

## Phases and notes

- A `canvas` Yjs root holds the phase: Big Picture, Process Modelling, or Software Design (ADR-0024).
- The phase guides the palette and legend only. No write path refuses a kind because of it.
- Each sticky holds an optional technology note of at most 500 characters.
- The pain points panel lists hotspots and centres the view on one.

## View and Rendering

- Each browser keeps its own pan and zoom, from 10% to 400%, outside the Yjs document (ADR-0008).
- The scene draws only stickies near the view, and hides labels below 50% zoom.
- The sticky layer is a Pixi render group, so the GPU applies pan and zoom (ADR-0025).

## Accessibility

- The focusable "Canvas view" region takes arrow keys to pan, "+" and "-" to zoom, and "0" to reset (ADR-0025).
- A **Move** button nudges a sticky by keyboard, and a polite live region reads its position.
- Each panel takes focus on open and closes on Escape.
- No two kinds share outline and size, so colour is never the only cue.
- Playwright runs axe-core over each page state and drives each canvas action by keyboard.

## Performance Suites

- `pnpm perf:gpu` gates frame rate on a MacBook GPU (ADR-0009).
- `pnpm perf:ci` compares frame time and sync latency with a baseline. It fails when the p95 latency of 20 clients reaches 200 ms (ADR-0018).

## Data Ownership

| Data Store | Owner | Consumers |
|------------|-------|-----------|
| Canvas documents, in PostgreSQL tables `canvas_documents` and `schema_migrations` | `sync-server` | `canvas-web` through the Yjs protocol |
| Canvas access, in tables `canvases`, `canvas_members`, and `canvas_invites` | `sync-server` | `canvas-web` through the sharing API |
| Agent tokens, in table `agent_tokens` | `sync-server` | `canvas-web` through the agent token routes |
| Canvas history, in table `canvas_history` | `sync-server` | `canvas-web` and `agent-mcp` |
| Presence, in memory | `sync-server` | `canvas-web` and `agent-mcp` |
| Chat, in memory (ADR-0035) | `sync-server` | `canvas-web` and `agent-mcp` |
| User accounts | Keycloak | `sync-server` through token claims |
| Canvas JSON format, version 2 | `board-model` | `canvas-web`, `sync-server`, and `agent-mcp` |
| Local canvas copies, in browser IndexedDB | `canvas-web` | `canvas-web` |
| Performance baseline file | `e2e` | `e2e` (ADR-0027, ADR-0033) |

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
| nginx | container image | `canvas-web` |
| PostgreSQL 16 and `pg` | container image and npm | `sync-server` |
| Keycloak 26.4 | container image | `canvas-web`, `sync-server`, `e2e` |
| `jose` | npm | `sync-server` |
| `ws` | npm | `sync-server` and `agent-mcp` |
| `oidc-client-ts` | npm | `canvas-web` |
| `y-indexeddb` | npm | `canvas-web` |
| `@modelcontextprotocol/sdk` and `zod` | npm | `agent-mcp` |

## Runtime

- Docker Compose runs `postgres`, `keycloak` on port 8080, `sync-server` on port 1234, and `canvas-web` on port 5173, bound to `127.0.0.1`.
- CI runs lint, type checks, Vitest, `pnpm audit`, Playwright, and a Compose restart check.

## Key Architectural Decisions

`docs/decisions-index.md` lists every ADR with its status and links each record.
