---
title: "Scope: Sync Server"
summary: "What the sync server covers in this feature."
status: "active"
version: "0.6.0"
---
# Scope - Sync Server

**Component:** sync-server

## In Scope

- Relay canvas documents between clients by canvas id.
- Check canvas ids and cap message size.
- Serve `GET /health`.
- Log connection events as JSON lines.
- Store each canvas in PostgreSQL, apply the SQL migrations, and log storage events (ADR-0011).
- Check each access token and close a connection at token expiry (ADR-0013).
- Refuse an expired token at once, with no clock tolerance on `exp` (ADR-0016).
- Canvas ownership, membership, invites, and the read-only viewer role (ADR-0014).
- The sharing API under `/api/v1` and the origin allowlist for WebSockets and the API (ADR-0015).

## Out of Scope

- Rendering and client code.
- Agent API and MCP (roadmap rows 7 and 8).
- Edit history (roadmap row 9) and database backups.
- Invitation emails and ownership transfer.
- User accounts and sign-in pages. Keycloak owns them.

## Deferred

- Server-side validation of each Yjs update (backlog 0000013).
- Agent tokens (roadmap row 7).
