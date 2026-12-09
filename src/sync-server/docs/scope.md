---
title: "Scope: Sync Server"
summary: "What the sync server covers in this feature."
status: "active"
version: "0.4.0"
---
# Scope - Sync Server

**Component:** sync-server

## In Scope

- Relay canvas documents between clients by canvas id.
- Check canvas ids and cap message size.
- Serve `GET /health`.
- Log connection events as JSON lines.
- Store each canvas in PostgreSQL, apply the SQL migrations, and log storage events (ADR-0011).

## Out of Scope

- Rendering and client code.
- Agent API and MCP (roadmap rows 7 and 8).
- Edit history (roadmap row 9) and database backups.

## Deferred

- Server-side validation of each Yjs update (backlog 0000013).
- Sign-in and per-canvas access control (roadmap row 5).
- Latency and scale targets (roadmap row 6).
