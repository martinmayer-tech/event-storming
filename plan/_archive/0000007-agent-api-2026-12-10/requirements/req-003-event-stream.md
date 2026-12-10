---
title: "Requirement: REQ-003 - Event stream"
summary: "A JSON WebSocket under /api/v1 sends a snapshot, then each sticky change with its actor, within 200 ms p95."
status: "active"
version: "0.7.0"
---
# Requirement: REQ-003 - Event stream

**Feature:** 0000007-agent-api
**Source:** US-003
**Priority:** must-have

## User Story

As an agent, I receive each sticky change as it happens over a WebSocket, so that I react while humans edit.

## Functional Requirements
- Component: sync-server, with `ws` 8.23.2 for the socket.
- `GET /api/v1/canvases/{id}/events` upgrades to a WebSocket.
- The token comes in the `Authorization: Bearer` header or the `?token=` query parameter. The query parameter serves agents and browsers that cannot set headers.
- The stream accepts an OIDC token or an agent token. Viewers and editors may subscribe.
- A missing or bad token fails the upgrade with 401 `invalid-token`. A subject with no role on the canvas gets 403 `forbidden`.
- On open, the server sends one message `{"type": "snapshot", "stickies": [...]}` in `listStickies` order.
- After the snapshot, the server sends one JSON message per change:
  - `sticky.added` with the full sticky
  - `sticky.updated` with the changed fields only
  - `sticky.deleted`
- Each change message holds `stickyId` and `actor: {kind, id}`. The kind is `human` or `agent`. The id is the OIDC subject or the agent token id.
- Changes from every writer reach the stream: browsers, REST routes, and Yjs agents.
- A change reaches each open stream with p95 below 200 ms on a local run.
- Revocation of the token, or removal of the member role, closes the stream with code 4401.
- The server accepts inbound messages of at most 1 MiB. It answers a ping and ignores every other client message.
- Test: Vitest integration tests in sync-server open streams with `ws` and cover each message type, the actor, and the close.

## Acceptance Criteria
- [ ] AC-1: A new stream gets a snapshot
  - Given a canvas with no stickies and a viewer agent token
  - When the agent opens the stream with `?token=`
  - Then the first message is `{"type": "snapshot", "stickies": []}`
  - And on a canvas with 3 stickies, the snapshot holds the same 3 stickies as `GET .../stickies`, in the same order
- [ ] AC-2: Each change arrives with its actor
  - Given an open stream with the token in the `Authorization: Bearer` header
  - When a browser user adds a sticky, a REST agent edits its text, and a Yjs agent deletes it
  - Then the stream receives `sticky.added`, `sticky.updated` with only `text`, and `sticky.deleted`, in that order
  - And the actors are `{"kind": "human", "id": <subject>}`, then `{"kind": "agent", "id": <token id>}` for each agent
  - And p95 from write to message is below 200 ms over 100 writes
- [ ] AC-3: Lost access closes the stream
  - Given two open streams, one for an agent token and one for a human member
  - When the owner revokes the token and removes the member
  - Then both streams close with code 4401 within 1 s
  - And a client message of more than 1 MiB closes the socket, while other client messages get no reply

## Dependencies
- `ws` 8.23.2 and `@types/ws` (approved in the design)
- REQ-001: the agent token check and revocation
- 0000005-human-auth: the access-version map that tracks role changes
- Row 0000009 reads the actor kind and id

## Input Validation

- [ ] Input source: the `Authorization` header, the `?token=` query parameter, and inbound socket messages
- [ ] Allowed character pattern: a compact JWS or `^esa_[A-Za-z0-9_-]{43}$`. The server drops every inbound message other than ping.
- [ ] maximum length: token 8,192 characters, inbound message 1 MiB
- [ ] Failure behaviour: the upgrade fails with 401 `invalid-token`. An oversized message closes the socket with code 1009.
- [ ] Logging policy: the log shows the canvas id, the actor kind and id, and the close code. It never shows a token or the `?token=` query string.
