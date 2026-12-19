---
title: "Scope: Sync Server"
summary: "What the sync server covers in this feature."
status: "active"
version: "0.7.0"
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
- Agent tokens bound to one canvas and one role, with issue, list, and revoke routes for the owner (ADR-0019).
- Server-side validation of every Yjs update and REST write (ADR-0020, backlog 0000013).
- The sticky, export, and import routes and the JSON event stream under `/api/v1` (ADR-0021).

## Out of Scope

- Rendering and client code.
- The MCP server (roadmap row 0000008).
- Tokens that span canvases.
- Presence and edit history (roadmap row 0000009) and database backups.
- Invitation emails and ownership transfer.
- User accounts and sign-in pages. Keycloak owns them.

## Deferred

- A rate limit on Yjs document updates. Each message and each canvas already has a size cap.
