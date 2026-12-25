---
title: "Purpose: Sync Server"
summary: "Why the sync server exists and what it does."
status: "active"
version: "0.7.0"
---
# Purpose - Sync Server

**Component:** sync-server
**Type:** microservice (Hocuspocus on Node.js 22)
**Feature:** 0000007-agent-api

## Summary

Sync Server relays canvas documents between signed-in clients and stores each one in PostgreSQL. It decides who may open each canvas and serves the sharing API. It is the hub between `canvas-web` clients and agents. It checks every update against the canvas schema.

## Responsibilities

- Relay canvas documents between clients by canvas id.
- Refuse canvas ids that do not match `^[a-z0-9-]{1,64}$`.
- Cap each Yjs WebSocket message at 16 MiB and each event stream message at 1 MiB.
- Serve `GET /health`.
- Check the `Origin` header of each connection and API call against `ALLOWED_ORIGINS` (ADR-0015).
- Check the OpenID Connect access token on each connection and API call with `jose` (ADR-0013).
- Refuse an expired token at once with `invalid-token`, so no connection opens on it (ADR-0016).
- Close a connection when its token expires, so the client reconnects with a fresh token.
- Give an unclaimed canvas to its first signed-in opener as owner (ADR-0014).
- Refuse a signed-in user who holds no membership and no matching invite.
- Open a viewer's connection read-only, so the server drops every update from it.
- Serve the sharing API under `/api/v1`, so an owner invites, withdraws, changes roles, and removes members. An editor invites new people (ADR-0170).
- Close a member's connections on a canvas after a role change or a removal.
- Log connection, access, and membership events as JSON lines on stdout, with no token and no email address.
- Store each canvas in PostgreSQL, and load it when a client first opens it (ADR-0011).
- Apply the SQL migrations at start-up, and fail fast when the database refuses.
- Log storage events as JSON lines, with no connection string and no sticky text.
- Issue, list, and revoke agent tokens for the owner, and keep only their SHA-256 hash (ADR-0019).
- Accept an agent token on the REST routes, the event stream, and the Yjs endpoint, with the token role.
- Check every Yjs update and every REST write against the canvas schema on a shadow document, and refuse a bad one (ADR-0020).
- Serve the sticky, export, and import routes through a Hocuspocus direct connection (ADR-0021).
- Serve the JSON event stream of sticky changes, with the actor of each change (ADR-0021).

## Not Responsible For

- Rendering.
- Sign-in pages and user accounts. Keycloak runs them, and `canvas-web` drives the sign-in.
- The schema rules themselves. `board-model` defines them, and the server runs them.
- The MCP server (roadmap row 0000008).
- Invitation emails. The owner tells the invitee.

## Data Ownership

Sync Server owns every canvas document and seven tables:

- `canvas_documents` and `schema_migrations`
- `canvases`, `canvas_members`, and `canvas_invites`
- `agent_tokens` and `canvas_history`

See `data-contract.md`. Clients change a document through the Yjs protocol (ADR-0003) or the REST routes, and change access only through the sharing and agent token routes.
