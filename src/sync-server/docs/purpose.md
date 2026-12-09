---
title: "Purpose: Sync Server"
summary: "Why the sync server exists and what it does."
status: "active"
version: "0.1.0"
---
# Purpose - Sync Server

**Component:** sync-server
**Type:** microservice (Hocuspocus on Node.js 22)
**Feature:** 0000001-walking-skeleton

## Summary

Sync Server relays and holds canvas documents for every connected client. It is the hub between `canvas-web` clients and, in later features, agents.

## Responsibilities

- Relay canvas documents between clients by canvas id.
- Refuse canvas ids that do not match `^[a-z0-9-]{1,64}$`.
- Cap each WebSocket message at 1 MiB.
- Serve `GET /health`.
- Log connect, disconnect, and rejection events as JSON lines on stdout.

## Not Responsible For

- Rendering.
- Durable storage. Canvases live in memory until roadmap row 4.
- Sign-in and access control. Roadmap row 5 adds them.
- Checks on sticky content. `board-model` checks input on the client.

## Data Ownership

Sync Server owns every canvas document. See `data-contract.md`. Clients change a document only through the Yjs protocol (ADR-0003).
