---
title: "Requirement: REQ-002 - REST canvas actions"
summary: "Agents and signed-in humans list, read, add, edit, move, re-kind, and delete stickies, and export and import the canvas, through documented /api/v1 routes."
status: "active"
version: "0.7.0"
---
# Requirement: REQ-002 - REST canvas actions

**Feature:** 0000007-agent-api
**Source:** US-002
**Priority:** must-have

## User Story

As an agent, I use a versioned REST API for every sticky and canvas action, so that I can do what a human can.

## Functional Requirements
- Components: sync-server for the routes. board-model for the input checks. docs for the reference page.
- Every route accepts an OIDC token or an agent token. The member role or the token role applies.
- Routes:
  - `GET /api/v1/canvases/{id}/stickies` returns an array in `listStickies` order.
  - `POST /api/v1/canvases/{id}/stickies` takes `{text, kind?, x, y}` and returns 201 with the new sticky.
  - `GET /api/v1/canvases/{id}/stickies/{stickyId}` returns one sticky.
  - `PATCH /api/v1/canvases/{id}/stickies/{stickyId}` takes any of `text`, `kind`, `x`, and `y`, and returns the sticky.
  - `DELETE /api/v1/canvases/{id}/stickies/{stickyId}` returns 204.
  - `GET /api/v1/canvases/{id}/export` returns the canvas file, format version 1, from `canvasJson.ts`.
  - `POST /api/v1/canvases/{id}/import` takes a canvas file and returns `{imported, skipped}`.
- An unknown sticky id gets 404 `sticky-not-found`.
- A write from a viewer gets 403 `read-only`.
- A bad sticky body gets 400 `invalid-sticky`. A bad canvas file gets 400 `invalid-canvas-file`.
- Sticky bodies hold at most 4,096 bytes. An import body holds at most 5 MiB.
- Import adds each sticky whose id the canvas lacks. It skips each id the canvas already holds.
- Each write runs through a Hocuspocus direct connection in one transaction. It runs the REQ-004 check before it applies.
- A REST write reaches a connected Yjs client with p95 below 200 ms on a local run.
- `docs/agent-api.md` documents every route, the token header, and each error code. `docs/api-index.md` links to it.
- `src/sync-server/docs/openapi.yaml` moves to version 0.7.0 and holds every route.
- Every existing `/api/v1` route keeps its behaviour.
- Test: Vitest integration tests in sync-server cover each route and each error. A test compares the server route table with the OpenAPI paths.

## Acceptance Criteria
- [ ] AC-1: An agent runs every sticky action
  - Given an editor agent token on a canvas with no stickies
  - When the agent calls `GET .../stickies`
  - Then the response is 200 with body `[]`
  - And a POST returns 201, and a GET, a PATCH of `x`, `y`, and `kind`, and a DELETE then return 200, 200, and 204
  - And a connected Yjs client sees each write, with p95 below 200 ms over 100 writes
  - And a GET of the deleted id returns 404 `sticky-not-found`
- [ ] AC-2: Bad input and viewer writes fail
  - Given a viewer token and an editor token on one canvas
  - When the viewer posts a valid sticky, and the editor posts text of 600 characters
  - Then the viewer gets 403 `read-only` and the editor gets 400 `invalid-sticky`
  - And an import of a file that fails `canvasJson.ts` parsing gets 400 `invalid-canvas-file`
  - And the canvas holds no new sticky
- [ ] AC-3: Export, import, and the OpenAPI file agree
  - Given a canvas with 3 stickies exported through `GET .../export`
  - When an agent imports that file into a canvas that already holds 1 of those ids
  - Then the response is `{"imported": 2, "skipped": 1}`
  - And every method and path in the server route table appears in `openapi.yaml` and in `docs/agent-api.md`

## Dependencies
- REQ-001: the agent token check
- REQ-004: the update check that each write runs
- 0000004-persistence-export: the storage extension stores direct connection writes
- ADR-0012: the canvas file format, version 1

## Input Validation

- [ ] Input source: the JSON request body, the canvas id, and the sticky id from the path
- [ ] Allowed character pattern: sticky id a UUID. Kind one of the eight `STICKY_KINDS`. Text any string.
- [ ] maximum length: text 500 characters, sticky body 4,096 bytes, import body 5 MiB
- [ ] Failure behaviour: 400 `invalid-sticky` or 400 `invalid-canvas-file`, with no change to the canvas
- [ ] Logging policy: the log shows the route, the canvas id, and the error code. It never shows sticky text or a token.
