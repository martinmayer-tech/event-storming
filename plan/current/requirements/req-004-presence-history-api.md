---
title: "Requirement: REQ-004 - Presence and history API"
summary: "Two read routes return the presence list and a page of history, with the same access checks as the sticky routes."
status: "active"
version: "0.9.0"
---
# Requirement: REQ-004 - Presence and history API

**Feature:** 0000009-presence-history
**Source:** US-004
**Priority:** must-have

## User Story

As an agent, I read presence and history through the REST API, so that I know who changed what.

## Functional Requirements
- Component: sync-server, in the `/api/v1` canvas routes and `docs/openapi.yaml`.
- `GET /api/v1/canvases/{canvasId}/presence` returns 200 `{ "actors": [ { kind, id, name, lastSeenAt } ] }` in registry order.
  - The read counts the caller as present before the response, so the caller appears in `actors`.
- `GET /api/v1/canvases/{canvasId}/history?before={entryId}&limit={n}` returns 200 `{ "entries": [...], "next": "{entryId}" | null }`.
  - `entries` holds entries with `id` below `before`, newest first. With no `before`, it starts at the newest.
  - `limit` takes an integer from 1 to 100. It defaults to 50.
  - `next` holds the id of the last entry when an older entry exists. Otherwise it holds null.
- A `before` that is not a string of 1 to 19 digits gets 400 `invalid-query`.
- A `limit` that is not an integer from 1 to 100 gets 400 `invalid-query`.
- Both routes need read access with any role. A human OIDC token and an agent token both work.
  - They return the same 401, 403, and 404 responses as `GET /stickies`.
  - Each read checks current access, so a member who lost access gets 403.
- No response holds an email address.
- `docs/openapi.yaml` moves to 0.9.0 and adds both routes, the `Presence`, `PresenceActor`, `HistoryPage`, and `HistoryEntry` schemas, and the `InvalidQuery` response.
- `docs/agent-api.md` lists both routes, as the existing route-table test demands.
- Test: Vitest integration tests in sync-server through `createSyncServer`. The existing test checks that every routed path appears in `openapi.yaml` and `docs/agent-api.md`.

## Acceptance Criteria
- [ ] AC-1: An empty history and a lone caller
  - Given a new canvas with no history and no other actor, and a viewer agent token named "Reader"
  - When the agent calls `GET .../history`
  - Then the response is 200 with body `{"entries": [], "next": null}`
  - And `GET .../presence` returns 200 with 1 actor: kind `agent`, the token id, and name "Reader"
- [ ] AC-2: Paging walks the whole history
  - Given a canvas with 120 history entries
  - When a client calls `GET .../history?limit=50`, then twice more with `before` set to the last `next`
  - Then the pages hold 50, 50, and 20 entries, newest first, with no repeat, and the last `next` is null
  - And the default limit returns 50 entries
  - And `before=abc`, `before=-1`, `limit=0`, `limit=101`, and `limit=2.5` each get 400 `invalid-query`
- [ ] AC-3: Access checks match the sticky routes
  - Given a canvas, a member, a non-member, and a revoked agent token
  - When each calls both routes, and one call names an unknown canvas
  - Then a missing or revoked token gets 401 `invalid-token`, and a non-member gets 403 `not-member`
  - And an unknown canvas gets 404 `canvas-not-found`, and no body of either route holds the email of any test account

## Dependencies
- REQ-001: the presence registry
- REQ-003: the history store
- 0000007-agent-api: the `/api/v1` access checks and error codes
- ADR-0023: presence and history design

## Input Validation

- [ ] Input source: the `before` and `limit` query parameters
- [ ] Allowed character pattern: `before` matches `^[0-9]{1,19}$`. `limit` matches `^[0-9]{1,3}$` with a value from 1 to 100.
- [ ] maximum length: 19 characters for `before`, 100 entries per page
- [ ] Failure behaviour: a bad parameter gets 400 `invalid-query` and reads no store
- [ ] Logging policy: logs name the canvas, the route, and the error code. They never show a token.
