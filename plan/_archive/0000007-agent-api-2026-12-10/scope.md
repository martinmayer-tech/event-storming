---
title: "Scope - Agent REST and WebSocket API"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.7.0"
---
# Scope - Agent REST and WebSocket API

**Feature:** 0000007-agent-api
**Version:** 0.7.0

## In Scope

- Agent tokens of `esa_` plus 43 base64url characters, stored only as a SHA-256 hash in a new `agent_tokens` table (REQ-001, ADR-0019).
- Owner routes to issue, list, and revoke tokens, open only to the owner signed in through OIDC (REQ-001).
- A limit of 20 active tokens per canvas, with a default expiry of 90 days and a maximum of 365 (REQ-001).
- Revocation that closes every open connection of a token within 1 s and survives a restart (REQ-001).
- Agent tokens on the REST routes, on the event stream, and on the Yjs sync endpoint, with the token role (REQ-001).
- An **Agents** section in the **Share** panel for the owner, with the secret shown once (REQ-001).
- REST sticky routes to list, read, add, edit, move, re-kind, and delete (REQ-002).
- REST canvas export and import in the version 1 canvas file format (REQ-002).
- A JSON event stream WebSocket with a snapshot and each sticky change with its actor kind and id (REQ-003).
- A server-side check of every Yjs update and every REST write on a shadow document, from backlog 0000013 (REQ-004, ADR-0020).
- A final `invalid-update` refusal in canvas-web with a reload prompt (REQ-004).
- `openapi.yaml` at version 0.7.0, `docs/api-index.md`, and the reference page `docs/agent-api.md` (REQ-002).
- Migration `003_agent_tokens.sql`, an additive change.
- Browser tests in e2e for token issue, an agent edit, and revocation.

## Out of Scope

- The MCP server. Row 0000008 builds it on this API.
- Agent marks in the presence list and the edit history. Row 0000009 adds them.
- Tokens that span several canvases or act for a whole account.
- A check of old stored data that no update touches. Old canvases load unchanged.
- A change to Compose or to the CI services.

## Deferred

- Per-token rate limits. Blocked: an agent can send writes as fast as the server takes them. Each canvas still caps a message at 1 MiB.
