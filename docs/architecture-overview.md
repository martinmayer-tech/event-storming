# Architecture Overview

> This doc describes the system as it is. Its manifest in `docs/manifest/` fixes its scope.

## System Summary

Event Storming Canvas is a real-time canvas for EventStorming sessions. Collaborators sign in, then open a canvas by URL. They add, edit, move, and delete stickies of eight EventStorming kinds. Every browser on the same canvas sees the same stickies at once. Each browser pans and zooms its own view.

## Components

| Component | Type | Purpose | Status |
|-----------|------|---------|--------|
| `board-model` | component-pack | Defines the canvas document schema, the eight sticky kind ids, the sticky operations, and the canvas JSON format | active |
| `sync-server` | microservice | Checks tokens and roles, relays canvas documents, stores them in PostgreSQL, and serves the sharing API | active |
| `canvas-web` | microfrontend | Signs the user in and renders one canvas, with editing, pan, zoom, JSON exchange, and the Share panel | active |
| `e2e` | component-pack | Runs the Playwright end-to-end tests and the performance suites, and owns the performance baseline | active |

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
```

- Each browser holds a Yjs document for one canvas. The document name is the canvas id.
- The browser writes stickies through `board-model` functions. Yjs sends the updates over the WebSocket.
- The sync server relays each update to every other client on that canvas.
- The sync server refuses a canvas id that does not match `^[a-z0-9-]{1,64}$`.
- The sync server caps each WebSocket message at 1 MiB.
- The sync server loads a canvas from PostgreSQL on first use. It stores the full state 500 ms after the last change and when the last client leaves. A store comes at most 2 s after the first unsaved change. A graceful stop stores every canvas (ADR-0011).
- Export and import run in the browser through `board-model` (ADR-0012).

## Access Control

- canvas-web signs the user in through OpenID Connect with PKCE (ADR-0013). Keycloak serves tests and local runs.
- The sync server checks each token's signature, issuer, audience, and expiry, and closes a connection when its token expires.
- The first signed-in opener owns a canvas. The owner invites editors and viewers by email (ADR-0014).
- A viewer connects read-only, so the server drops its updates.
- The sync server refuses web origins outside `ALLOWED_ORIGINS` (ADR-0015).

## View and Rendering

- The view holds a pan and a zoom in `canvas-web`. It runs from 10% to 400%.
- The view stays in each browser and never enters the Yjs document (ADR-0008). Collaborators move on their own.
- The scene draws only the stickies near the view. Stickies outside the view and a 100 px margin hide.
- Below 50% zoom the scene hides the text labels. Shapes keep their colour and size.

## Performance Suites

- `pnpm perf:gpu` runs headed Chromium on a MacBook. It fails below a mean of 58 fps or a p95 frame interval above 20 ms (ADR-0009).
- `pnpm perf:ci` runs headless Chromium with software WebGL. It fails when frame time or sync latency rises over 110% of the stored baseline and past its noise floor.

## Data Ownership

| Data Store | Owner | Consumers |
|------------|-------|-----------|
| Canvas documents, in PostgreSQL tables `canvas_documents` and `schema_migrations` | `sync-server` | `canvas-web` through the Yjs protocol |
| Canvas access, in tables `canvases`, `canvas_members`, and `canvas_invites` | `sync-server` | `canvas-web` through the sharing API |
| User accounts | Keycloak | `sync-server` through token claims |
| Canvas JSON format, version 1 | `board-model` | `canvas-web` |
| Performance baseline, `src/e2e/perf/baseline/ci-baseline.json` | `e2e` | `e2e` CI suite |

`board-model` defines the schema of a canvas document but stores nothing. Each sticky holds a `kind`. A sticky with no `kind` reads as a domain event. The data contract is at `src/sync-server/docs/data-contract.md`. The JSON format is at `src/board-model/docs/data-contract.md`. A canvas survives a graceful server restart.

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
| Keycloak 26.4 | container image, test identity provider | `canvas-web`, `sync-server`, `e2e` |
| `jose` | npm | `sync-server` |
| `oidc-client-ts` | npm | `canvas-web` |

## Runtime

- Docker Compose runs `postgres`, `keycloak` on port 8080, `sync-server` on port 1234, and `canvas-web` on port 5173. It binds every port to `127.0.0.1` only.
- `sync-server` starts after the `postgres` health check passes and reads `DATABASE_URL`. `SYNC_STORAGE=memory` skips the database.
- `canvas-web` starts only after the `sync-server` health check passes.
- nginx serves the built `canvas-web` page and sends every path to `index.html`.
- CI on GitHub Actions runs lint, type checks, Vitest, `pnpm audit`, and Playwright.
- A separate "Performance gate" job runs `pnpm perf:ci` on each pull request and uploads the report.
- CI also builds and starts the Compose stack, then checks both ports answer. It writes a sticky, restarts `sync-server`, and reads the sticky back.
- The CI test job runs a `postgres:16` service for the storage tests. The browser test jobs start Keycloak first.

## Key Architectural Decisions

`docs/decisions-index.md` lists every ADR with its status. ADR-0003 fixes document ownership, ADR-0011 storage, and ADR-0013 to ADR-0015 sign-in and access.
