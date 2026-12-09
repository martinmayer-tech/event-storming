---
title: "Scope: Sync Server"
summary: "What the sync server covers in this feature."
status: "active"
version: "0.1.0"
---
# Scope - Sync Server

**Component:** sync-server

## In Scope

- Relay canvas documents between clients by canvas id.
- Check canvas ids and cap message size.
- Serve `GET /health`.
- Log connection events as JSON lines.

## Out of Scope

- Rendering and client code.
- Agent API and MCP (roadmap rows 7 and 8).

## Deferred

- Persistence in PostgreSQL (roadmap row 4).
- Sign-in and per-canvas access control (roadmap row 5).
- Latency and scale targets (roadmap row 6).
