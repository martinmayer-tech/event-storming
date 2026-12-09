---
title: "Purpose: Sync Server"
summary: "Why the sync server exists and what it does."
status: "active"
version: "0.4.0"
---
# Purpose - Sync Server

**Component:** sync-server
**Type:** microservice (Hocuspocus on Node.js 22)
**Feature:** 0000004-persistence-export

## Summary

Sync Server relays canvas documents between clients and stores each one in PostgreSQL. It is the hub between `canvas-web` clients and, in later features, agents.

## Responsibilities

- Relay canvas documents between clients by canvas id.
- Refuse canvas ids that do not match `^[a-z0-9-]{1,64}$`.
- Cap each WebSocket message at 1 MiB.
- Serve `GET /health`.
- Log connect, disconnect, and rejection events as JSON lines on stdout.
- Store each canvas in PostgreSQL, and load it when a client first opens it (ADR-0011).
- Apply the SQL migrations at start-up, and fail fast when the database refuses.
- Log storage events as JSON lines, with no connection string and no sticky text.

## Not Responsible For

- Rendering.
- Sign-in and access control. Roadmap row 5 adds them.
- Checks on sticky content. `board-model` checks input on the client.

## Data Ownership

Sync Server owns every canvas document, the `canvas_documents` table, and the `schema_migrations` table. See `data-contract.md`. Clients change a document only through the Yjs protocol (ADR-0003).
