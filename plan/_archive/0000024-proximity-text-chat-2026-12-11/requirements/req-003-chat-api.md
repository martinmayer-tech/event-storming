---
title: "Requirement: REQ-003 - Chat API"
summary: "Two REST routes send and read chat, for people and agents, with the access checks of the other canvas routes."
status: "active"
version: "0.15.0"
---
# Requirement: REQ-003 - Chat API

**Feature:** 0000024-proximity-text-chat
**Source:** US-003
**Priority:** must-have

## User Story

As an agent, I send and read chat through the REST API at a canvas point I choose.

## Functional Requirements
- Component: sync-server, in the `/api/v1` canvas routes and `docs/openapi.yaml`.
- `POST /api/v1/canvases/{canvasId}/chat` with body `{ text, x, y }` returns 201 with the `ChatMessage`.
  - Every role may send, viewers included. A bad body gets 400 `invalid-body`. A flood gets 429 `rate-limited`.
  - The server names the sender from verified data, as presence does.
- `GET /api/v1/canvases/{canvasId}/chat?after={seq}&x={x}&y={y}` returns 200 `{ "messages": [...], "cursor": n }`.
  - `after` takes 1 to 15 digits and defaults to 0. `x` and `y` come as a pair, as numbers within 1e10.
  - With a point, the route returns only messages within 1,000 canvas units of it. `cursor` holds the highest `seq` on the canvas.
  - A bad query gets 400 `invalid-query`.
- Both routes need canvas access and return the same 401, 403, and 404 responses as `GET /stickies`. Each call counts the caller as present.
- `docs/openapi.yaml` adds both routes, the `ChatMessage`, `ChatInput`, and `ChatPage` schemas, and a `RateLimited` response.
- `docs/agent-api.md` lists both routes.

## Acceptance Criteria
- [ ] AC-1: An empty read
  - Given a new canvas with no chat and a viewer agent token
  - When the agent calls `GET .../chat`
  - Then the response is 200 with body `{"messages": [], "cursor": 0}`
- [ ] AC-2: Send and read near a point
  - Given a person and an editor agent on one canvas, and a browser connection
  - When the agent posts "hello" at (10, 20) and the person posts at (4,000, 0)
  - Then each post returns 201, the browser receives both pushes, and a read near (0, 0) returns only "hello" with the agent's token name
- [ ] AC-3: Access and input checks
  - Given a canvas, a non-member, a viewer agent, and a revoked token
  - When each calls both routes, and calls send bad bodies, bad queries, and 11 posts within 10 s
  - Then a viewer may post, a revoked token gets 401, a non-member gets 403, and an unknown canvas gets 404
  - And bad input gets 400 `invalid-body` or `invalid-query`, the 11th post gets 429 `rate-limited`, and no log line holds chat text

## Dependencies
- REQ-001: the chat store
- 0000007-agent-api: the `/api/v1` access checks and error codes
- ADR-0035: chat design

## Input Validation

- [ ] Input source: the JSON body and the `after`, `x`, and `y` query parameters
- [ ] Allowed character pattern: `after` matches `^[0-9]{1,15}$`. `x` and `y` parse as finite numbers within 1e10.
- [ ] maximum length: a body of at most 4 KiB, and 500 code points of text
- [ ] Failure behaviour: 400 `invalid-body` or `invalid-query`, with no store write
- [ ] Logging policy: logs name the canvas, the route, and the error code, never the text or a token
