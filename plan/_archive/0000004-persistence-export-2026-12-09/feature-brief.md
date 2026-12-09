---
title: "Feature Brief - Persistence and JSON exchange"
summary: "Canvases persist in PostgreSQL, survive a server restart, and move in and out as JSON."
status: "approved"
version: "0.4.0"
---
# Feature Brief - Persistence and JSON exchange

**Feature ID:** 0000004-persistence-export

## Business Goal

Today a canvas lives only in server memory. A restart, or the last client leaving, erases the whole map. Facilitators need every canvas to persist in PostgreSQL and to move between systems as a JSON file.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Durable canvases | As a facilitator, I reopen a canvas after the server restarts, so that no sticky is lost | must-have | 1 |
| Canvas kept when empty | As a facilitator, I return to a canvas after every collaborator has left, so that the map waits for the next session | must-have | 1 |
| JSON export | As a facilitator, I download a canvas as a JSON file, so that I keep a copy or move it elsewhere | must-have | 1 |
| JSON import | As a facilitator, I load a JSON file into a canvas, so that I restore or merge a saved map | must-have | 1 |

## Waves

| Wave | Features Included | Ships When |
|------|-------------------|------------|
| 1 | All four | All tests pass, and a restart test proves no data loss |

## Target Architecture

### Components

| Component | Type | New or Existing | Responsibility |
|-----------|------|-----------------|---------------|
| board-model | component-pack | existing | Defines the canvas JSON format, and validates, exports, and imports it |
| sync-server | microservice | existing | Stores each canvas document in PostgreSQL and loads it on first open |
| canvas-web | microfrontend | existing | Export and import controls |
| e2e | test suite | existing | Restart and JSON round-trip tests across two clients |

### Data Ownership

| Data Store | Owner Component | Shared With |
|------------|----------------|-------------|
| `canvas_documents` table (PostgreSQL) | sync-server | none |
| Canvas document (Yjs) | sync-server | canvas-web (through the Yjs protocol) |
| Canvas JSON format | board-model | canvas-web |

### Integration Points

| From | To | Method | Contract |
|------|-----|--------|----------|
| canvas-web | sync-server | WebSocket (Hocuspocus protocol) | Schema from board-model, unchanged |
| sync-server | PostgreSQL | SQL over TCP | `canvas_documents` table, one row per canvas |
| canvas-web | board-model | function call | `exportCanvas`, `parseCanvasJson`, `importCanvas` |

## Stack

| Concern | Decision |
|---------|----------|
| Language | TypeScript |
| Runtime | Node.js 22 |
| Framework | Hocuspocus server with its database extension |
| Frontend | React 19 with Vite, PixiJS 8 |
| Database | PostgreSQL 16 |
| ORM | none. Plain SQL through `pg`. |
| Testing | Vitest, Playwright |
| IaC | none |
| Cloud | none |
| Compute | Docker Compose |
| CI | GitHub Actions |
| Build target | docker |

## Scope Boundaries

### In Scope
- A PostgreSQL service in Docker Compose and in CI.
- Versioned SQL migrations that the sync server applies at start-up.
- Load on first open, store after each change, and store all open canvases on shutdown.
- A versioned canvas JSON format with validation.
- **Export JSON** and **Import JSON** controls in the canvas page.

### Out of Scope
- Authentication and access control (row 0000005).
- An HTTP or agent API for export and import (row 0000007).
- Edit history and snapshots (row 0000009).
- Backups and point-in-time recovery of the database.

### Deferred
- Server-side validation of every Yjs update (backlog 0000013). It waits for rows 0000005 and 0000007, which add untrusted writers.

## Non-Functional Requirements

| NFR | Target | Measurement |
|-----|--------|-------------|
| Durability | 0 stickies lost across a graceful server restart | Integration and end-to-end restart tests |
| Store delay | A change reaches PostgreSQL within 2 s | Integration test with a timed read |
| Import size | Up to 10,000 stickies or 5 MB per file | Unit tests on the limits |
| Sync latency | The CI gate stays within 110% of its baseline | Performance gate |

## Constraints and Assumptions

### Constraints
- The north star fixes PostgreSQL, Hocuspocus, and Yjs.
- Docker does not run in this session. Local tests start a PostgreSQL 16 cluster from the installed binaries.

### Assumptions
- One row per canvas with the full Yjs state stays small enough for 2,000 stickies.

## Scenario Paths

**Happy path:**

> A facilitator builds a map, the server restarts, and the map returns unchanged. The facilitator exports it, then imports the file into a new canvas, and both canvases match.

**First-run path:**

> On first start the server creates its tables. A new canvas id opens empty and gains a row after its first change.

**Error / sad path:**

> If PostgreSQL is down at start-up, the server exits with a clear log line. A bad JSON file shows an error and changes nothing.

**Cross-session continuity:**

> Changes store within 2 s and on shutdown. A crash can lose at most the last 2 s of edits, and connected clients resend them on reconnect.

## Acceptance Criteria

- [ ] A canvas keeps every sticky across a graceful server restart.
- [ ] A canvas keeps its stickies after the last client leaves.
- [ ] Export writes a versioned JSON file with every sticky.
- [ ] Import merges a valid file and rejects an invalid one with no change.
