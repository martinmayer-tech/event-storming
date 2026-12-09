# Architecture Overview

> This doc describes the system as it is. Its manifest in `docs/manifest/` fixes its scope.

## System Summary

Event Storming Canvas is a real-time canvas for EventStorming sessions. Collaborators open a canvas by URL. They add, edit, move, and delete stickies of eight EventStorming kinds. Every browser on the same canvas sees the same stickies at once.

## Components

| Component | Type | Purpose | Status |
|-----------|------|---------|--------|
| `board-model` | component-pack | Defines the canvas document schema, the eight sticky kind ids, and the add, list, update, and delete operations | active |
| `sync-server` | microservice | Relays and holds canvas documents for every connected client | active |
| `canvas-web` | microfrontend | Renders one canvas, with the kind palette, the legend, drag, the edit form, and delete | active |

## Communication Patterns

```mermaid
flowchart LR
    B1[Browser A: canvas-web] -->|Hocuspocus WebSocket| S[sync-server]
    B2[Browser B: canvas-web] -->|Hocuspocus WebSocket| S
    B1 -->|imports| M[board-model]
    B2 -->|imports| M
    O[Docker or CI probe] -->|GET /health| S
```

- Each browser holds a Yjs document for one canvas. The document name is the canvas id.
- The browser writes stickies through `board-model` functions. Yjs sends the updates over the WebSocket.
- A drag writes the end position once, on pointer up. An edit writes only the fields that differ from the stored sticky.
- A delete wins over a concurrent edit of the same sticky.
- The sync server relays each update to every other client on that canvas.
- The sync server refuses a canvas id that does not match `^[a-z0-9-]{1,64}$`.
- The sync server caps each WebSocket message at 1 MiB.

## Data Ownership

| Data Store | Owner | Consumers |
|------------|-------|-----------|
| Canvas documents, in server memory | `sync-server` | `canvas-web` through the Yjs protocol |

`board-model` defines the schema of a canvas document but stores nothing. Each sticky holds a `kind`. A sticky with no `kind` reads as a domain event. The data contract is at `src/sync-server/docs/data-contract.md`. A server restart loses every canvas.

## External Dependencies

| Dependency | Type | Components That Use It |
|-----------|------|----------------------|
| Yjs | npm | `board-model`, `sync-server`, `canvas-web` |
| Hocuspocus server and provider | npm | `sync-server`, `canvas-web` |
| React | npm | `canvas-web` |
| PixiJS | npm | `canvas-web` |
| nginx | container image | `canvas-web` |

## Runtime

- Docker Compose runs `sync-server` on port 1234 and `canvas-web` on port 5173. It binds both ports to `127.0.0.1` only.
- `canvas-web` starts only after the `sync-server` health check passes.
- nginx serves the built `canvas-web` page and sends every path to `index.html`.
- CI on GitHub Actions runs lint, type checks, Vitest, `pnpm audit`, and Playwright.
- CI also builds and starts the Compose stack, then checks both ports answer.
- No component has sign-in or access control.

## Key Architectural Decisions

- ADR-0001: The roadmap splits the product into thin vertical slices, with a walking skeleton first.
- ADR-0002: The canvas page draws with PixiJS on WebGL, and a DOM list mirrors every sticky.
- ADR-0003: The sync server owns each canvas document. Stickies live in a Yjs map of nested maps, keyed by UUID.
- ADR-0004: A pnpm workspace holds one package per component. CI runs services as Node processes and builds the Compose images.
- ADR-0005: CI runs the pack suite only when a PR changes the pack.
- ADR-0006: Eight sticky kinds follow the DDD Crew legend. Each kind has a name, a fill, and a size, so colour is never the only cue.
- ADR-0007: Each sticky map holds an additive `kind` field. `board-model` adds update and delete operations.
