---
title: "Requirement: REQ-005 - Phase and notes MCP tools"
summary: "MCP tools get_phase and set_phase wrap the phase route, list_stickies takes a kind, and the sticky tools carry the note."
status: "active"
version: "0.10.0"
---
# Requirement: REQ-005 - Phase and notes MCP tools

**Feature:** 0000010-pain-points-tech-notes
**Source:** US-005
**Priority:** must-have

## User Story

As an agent, I work with the phase, hotspots, and notes through MCP tools, so that I need no HTTP code.

## Functional Requirements
- Component: agent-mcp, at version 0.10.0. The server reports version `0.10.0` to the MCP host.
- `get_phase` takes input `{}` and calls `GET /api/v1/canvases/{canvas}/phase`.
  - It returns `{ phase }` from the API in `structuredContent`, with a JSON text copy in `content`.
  - It carries the annotation `readOnlyHint: true`.
- `set_phase` takes input `{ phase }`, one of `big-picture`, `process-modelling`, `software-design`.
  - It calls `PUT /api/v1/canvases/{canvas}/phase` and returns `{ phase }` from the API.
  - It carries `readOnlyHint: false`, `destructiveHint: false`, and `idempotentHint: true`.
  - Its description states that the phase guides the palette only and refuses no kind.
- `list_stickies` takes an optional `kind`, one of `STICKY_KINDS`. With a kind, it calls `GET /stickies?kind={kind}`.
- `add_sticky` and `update_sticky` take an optional `note`, a string of at most 500 characters.
  - `update_sticky` counts `note` among the fields of which it needs at least one. A `note` of "" clears the note.
- The sticky tools keep the UNTRUSTED note. Its text now names notes beside sticky text.
- The SDK refuses a bad input with an `isError` result. No HTTP request leaves the process for it.
- A failed API call returns `isError: true` with the text `{status} {error code}`, such as `403 read-only`.
- The token appears only in the `Authorization: Bearer` header, never in a tool result or a log line.
- `docs/agent-mcp.md` adds `get_phase` and `set_phase` to its tool table, with `kind` and `note` on the sticky tools.
- The server calls only routes in `src/sync-server/docs/openapi.yaml` at version 0.10.0.
- Test: Vitest integration tests in agent-mcp against a real sync server through `createSyncServer`, with an SDK client.

## Acceptance Criteria
- [ ] AC-1: An agent reads and sets the phase
  - Given a new canvas, an editor agent token, and a viewer agent token
  - When the editor agent calls `get_phase`, then `set_phase {phase: "software-design"}`
  - Then the results read `{"phase": "big-picture"}`, then `{"phase": "software-design"}`
  - And the viewer's `set_phase` returns `isError: true` with text `403 read-only`
  - And the tool list shows `readOnlyHint: true` on `get_phase`, and `idempotentHint: true` on `set_phase`
- [ ] AC-2: Hotspots and notes through the sticky tools
  - Given a canvas with 1 domain event and no hotspot
  - When the agent calls `list_stickies {kind: "hotspot"}`
  - Then the result reads `{"stickies": []}`
  - And after `add_sticky` with kind `hotspot` and `note` "Runs on Kafka", the same call returns that sticky with its note
  - And `update_sticky {id, note: ""}` returns the sticky with no `note` field
- [ ] AC-3: Bad input stays local
  - Given an MCP server whose sync server counts requests
  - When the agent calls `set_phase {phase: "storming"}`, `list_stickies {kind: "storm"}`, or `add_sticky` with a 501-character note
  - Then each result has `isError: true`, and the request count stays the same
  - And with a revoked token, `get_phase` returns `isError: true` with text `401 invalid-token`, and no output holds the token

## Dependencies
- REQ-004: the phase routes, the `kind` query, and `note` in sticky bodies
- 0000008-agent-mcp: the tool runner, the error form, and the UNTRUSTED note
- ADR-0022: the MCP server design
- ADR-0024: phases and technology notes

## Input Validation

- [ ] Input source: tool arguments from the MCP host, and sticky text and notes from the API
- [ ] Allowed character pattern: `phase` one of `PHASES`. `kind` one of `STICKY_KINDS`. `note` any characters.
- [ ] maximum length: 500 characters for `note`. The SDK refuses a longer note and never cuts it.
- [ ] Failure behaviour: a bad input returns `isError: true` and sends no request
- [ ] Logging policy: logs name the tool and the error code. They never show a note or a token.
