---
title: "Scope - Walking skeleton"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.1.0"
---
# Scope - Walking skeleton

**Feature:** 0000001-walking-skeleton
**Version:** 0.1.0

## In Scope

- A pnpm workspace with `board-model`, `sync-server`, and `canvas-web` under `src/`.
- Add and list stickies in a Yjs document, with convergence tests.
- A Hocuspocus server with canvas id checks and a health endpoint.
- A canvas page that draws stickies with PixiJS and mirrors them in a DOM list.
- A Playwright suite with two clients on one canvas.
- Docker Compose for local runs and a GitHub Actions workflow.

## Out of Scope

- Sticky types, editing, moving, and deleting (row 2).
- Pan, zoom, and performance suites (row 3).
- Agent API, MCP, presence, and history (rows 7 to 9).

## Deferred

- Persistence in PostgreSQL (row 4). Blocks restart survival.
- Auth and per-canvas access control (row 5). Blocks any shared deployment.
- Offline merge, 200 ms p95 latency, and 20 collaborators (row 6). Blocks those quality-bar claims.
