---
title: "Requirement: REQ-004 - Phase and notes API"
summary: "REST routes read and set the canvas phase, GET /stickies filters by kind, and the sticky bodies carry the technology note."
status: "active"
version: "0.10.0"
---
# Requirement: REQ-004 - Phase and notes API

**Feature:** 0000010-pain-points-tech-notes
**Source:** US-004
**Priority:** must-have

## User Story

As an agent, I read and set the phase, list hotspots, and read and write notes through the REST API.

## Functional Requirements
- Component: sync-server, in the `/api/v1` canvas routes, `docs/openapi.yaml`, and `docs/agent-api.md`.
- `GET /api/v1/canvases/{canvasId}/phase` returns 200 `{ "phase": "big-picture" }` with the current phase.
  - Any role may read it. A human OIDC token and an agent token both work.
- `PUT /api/v1/canvases/{canvasId}/phase` takes the body `{ "phase": "process-modelling" }`.
  - It writes the phase to the `canvas` root through `setPhase` and returns 200 with the new phase.
  - An owner, an editor, or an editor agent token may call it. A viewer gets 403 `read-only`.
  - An unknown phase, a missing `phase`, an extra field, or bad JSON gets 400 `invalid-body`.
- `GET /api/v1/canvases/{canvasId}/stickies?kind={kind}` returns only the stickies of that kind, in `listStickies` order.
  - With no `kind`, it returns every sticky, as today.
  - A kind outside `STICKY_KINDS`, or a repeated `kind`, gets 400 `invalid-query`.
- `POST /stickies` and `PATCH /stickies/{stickyId}` accept an optional `note` string.
  - A note over 500 characters or of another type gets 400 `invalid-sticky`.
  - In a PATCH, a `note` of "" clears the note.
- Every sticky in a response holds `note` only when the sticky holds a non-empty note.
- All new paths return the same 401, 403, and 404 responses as `GET /stickies`. Each call checks current access.
- `docs/openapi.yaml` moves to 0.10.0. It adds the phase path, the `Phase`, `PhaseBody`, and `StickyNote` schemas, the `kind` query, and `note` on the sticky schemas.
- `docs/agent-api.md` lists the phase routes and the `kind` query, as the existing route-table test demands.
- Test: Vitest integration tests in sync-server through `createSyncServer`. The existing test checks that every routed path appears in `openapi.yaml` and `docs/agent-api.md`.

## Acceptance Criteria
- [ ] AC-1: An agent reads and sets the phase
  - Given a new canvas, an editor agent token, and a viewer agent token
  - When the editor agent calls `GET .../phase`, then `PUT .../phase` with `{"phase": "process-modelling"}`
  - Then the GET returns 200 `{"phase": "big-picture"}`, and the PUT returns 200 `{"phase": "process-modelling"}`
  - And an open browser reads "Process Modelling" in its selector
  - And the viewer's PUT gets 403 `read-only`, and the phase stays `process-modelling`
- [ ] AC-2: The kind filter lists hotspots
  - Given a canvas with 2 domain events and no hotspot
  - When an agent calls `GET .../stickies?kind=hotspot`
  - Then the response is 200 with body `[]`
  - And after the agent adds 2 hotspots, the same call returns those 2 only
  - And `kind=storm`, `kind=` and `kind=hotspot&kind=actor` each get 400 `invalid-query`
- [ ] AC-3: Notes travel through the sticky routes, and bad bodies fail
  - Given an editor agent token on a canvas
  - When the agent posts a sticky with `note` "Runs on Kafka", then patches it with `note` ""
  - Then the POST answer holds the note, and the PATCH answer and a later GET hold no `note` field
  - And a note of 501 characters gets 400 `invalid-sticky`
  - And PUT bodies `{"phase": "storming"}`, `{}`, `{"phase": "big-picture", "x": 1}`, and `{` each get 400 `invalid-body`

## Dependencies
- REQ-001: `phaseOf`, `setPhase`, and the `canvas` root
- REQ-003: the `note` field and its schema check
- 0000007-agent-api: the `/api/v1` access checks and error codes
- ADR-0021: the agent REST API
- ADR-0024: phases and technology notes

## Input Validation

- [ ] Input source: the PUT `/phase` body, the `kind` query, and the `note` field of sticky bodies
- [ ] Allowed character pattern: `phase` one of `PHASES`. `kind` one of `STICKY_KINDS`. `note` any characters.
- [ ] maximum length: 500 characters for `note`, 4096 bytes for the phase body
- [ ] Failure behaviour: a bad value gets 400 `invalid-body`, `invalid-query`, or `invalid-sticky` and writes nothing
- [ ] Logging policy: logs name the canvas, the route, and the error code. They never show a note or a token.
