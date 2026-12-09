---
title: "Feature Brief - Walking skeleton"
summary: "The business case, scope, and product requirements for the walking skeleton."
status: "approved"
version: "0.1.0"
---
# Feature Brief - Walking skeleton

**Feature ID:** 0000001-walking-skeleton

## Business Goal

The north star needs a real-time canvas for many collaborators. This feature proves the pinned stack end to end before any domain depth lands. Two browsers on one canvas share a sticky through Yjs and Hocuspocus. One command runs the stack, and CI checks every pull request.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Board model | As a developer, I add and list stickies in a shared document, so that every client holds the same canvas state | must-have | 1 |
| Sync server | As a collaborator, I connect to a canvas by id, so that my edits reach every other client on that canvas | must-have | 1 |
| Canvas page | As a facilitator, I open a canvas URL and add a sticky, so that the team sees the start of a map | must-have | 1 |
| Two-client test | As a facilitator, I see a sticky that a collaborator adds, so that we work on one shared map | must-have | 1 |
| Run and CI | As a developer, I start the stack with one command and get CI checks on each pull request, so that main stays green | must-have | 1 |

## Waves

| Wave | Features Included | Ships When |
|------|-------------------|------------|
| 1 | All five | All tests pass in CI |

## Target Architecture

### Components

| Component | Type | New or Existing | Responsibility |
|-----------|------|-----------------|---------------|
| board-model | component-pack | new | The shared Yjs document schema and sticky operations |
| sync-server | microservice | new | Hocuspocus WebSocket server that relays and holds canvas documents |
| canvas-web | microfrontend | new | React and PixiJS page that renders and edits one canvas |

### Data Ownership

| Data Store | Owner Component | Shared With |
|------------|----------------|-------------|
| Canvas document (in memory, per canvas id) | sync-server | canvas-web (through the Yjs protocol) |

### Integration Points

| From | To | Method | Contract |
|------|-----|--------|----------|
| canvas-web | sync-server | WebSocket (Hocuspocus protocol) | Document name is the canvas id. Schema from board-model. |

## Stack

| Concern | Decision |
|---------|----------|
| Language | TypeScript |
| Runtime | Node.js 22 |
| Framework | Hocuspocus server |
| Frontend | React 19 with Vite, PixiJS 8 |
| Database | none in this feature (PostgreSQL in row 4) |
| ORM | none |
| Testing | Vitest, Playwright |
| IaC | none |
| Cloud | none |
| Compute | Docker Compose |
| CI | GitHub Actions |
| Build target | docker |

## Scope Boundaries

### In Scope
- A pnpm workspace with three components.
- Add a sticky and see it in a second client.
- Docker Compose for local runs and a GitHub Actions workflow.

### Out of Scope
- Sticky types, editing, moving, and deleting (row 2).
- Pan, zoom, and performance suites (row 3).

### Deferred
- Persistence (row 4). Blocks restart survival.
- Auth and access control (row 5). Blocks exposure beyond local use.
- Offline, latency, and scale targets (row 6).

## Non-Functional Requirements

| NFR | Target | Measurement |
|-----|--------|-------------|
| Latency | A sticky shows in a second client within 1 s | Playwright two-client test |
| Availability | Not constrained | Local only |
| Throughput | Not constrained | Row 6 sets scale |
| Security | Server rejects canvas ids outside `^[a-z0-9-]{1,64}$` | Integration test |

## Constraints and Assumptions

### Constraints
- The north star fixes the stack.

### Assumptions
- Headless Chromium renders WebGL through SwiftShader in CI.

## Scenario Paths

**Happy path:**

> A facilitator opens a canvas URL and adds a sticky. A second browser on that URL shows it within 1 s.

**First-run path:**

> A new canvas id opens an empty canvas. The server creates the shared document on first connect.

**Error / sad path:**

> If the sync server is down, the page shows a "disconnected" status. Local edits sync when the client reconnects.

**Cross-session continuity:**

> Canvas state lives in server memory until row 4. A server restart loses it.

## Acceptance Criteria

- [ ] Two Yjs documents that exchange updates in any order hold the same stickies.
- [ ] Two providers on one canvas id converge through the sync server.
- [ ] A Playwright test with two browser contexts shows a sticky from one in the other.
- [ ] `docker compose up` starts the web page and the sync server.
- [ ] CI runs lint, type checks, unit, integration, and end-to-end tests on each pull request.
