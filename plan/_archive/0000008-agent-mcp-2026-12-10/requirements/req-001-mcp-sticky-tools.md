---
title: "Requirement: REQ-001 - MCP sticky tools"
summary: "A stdio MCP server reads its env config, then lists, reads, adds, edits, and deletes stickies through the agent REST API."
status: "active"
version: "0.8.0"
---
# Requirement: REQ-001 - MCP sticky tools

**Feature:** 0000008-agent-mcp
**Source:** US-001
**Priority:** must-have

## User Story

As an agent, I list, read, add, edit, move, re-kind, and delete stickies through MCP tools. I then need no HTTP code of my own.

## Functional Requirements
- Component: agent-mcp, a new workspace package `@event-storming/agent-mcp` at version 0.8.0.
- Stack: `@modelcontextprotocol/sdk` 1.32.2 over stdio, `zod` 4.6.7, and the workspace `board-model` for kinds and limits.
- The server reports the name `event-storming` and the version `0.8.0` to the MCP host.
- Configuration comes from three env vars:
  - `EVENT_STORMING_URL`: an `http` or `https` URL, default `http://localhost:1234`.
  - `EVENT_STORMING_CANVAS`: required, matching `^[a-z0-9-]{1,64}$`.
  - `EVENT_STORMING_TOKEN`: required, a non-empty string of at most 8,192 characters.
- A missing or bad value stops the process before it reads stdin. The exit code reads 1.
- That stop writes one stderr line that names the variable, such as `EVENT_STORMING_TOKEN is missing`. The line never holds the value.
- Tools and their routes, all under `/api/v1/canvases/{canvas}`:
  - `list_stickies` with input `{}` calls `GET .../stickies`.
  - `get_sticky` with input `{ id }` calls `GET .../stickies/{id}`.
  - `add_sticky` with input `{ text, kind?, x, y }` calls `POST .../stickies`.
  - `update_sticky` with input `{ id, text?, kind?, x?, y? }` calls `PATCH .../stickies/{id}`. It needs at least one field besides `id`.
  - `delete_sticky` with input `{ id }` calls `DELETE .../stickies/{id}`.
- Each tool input has a `zod` schema that mirrors `board-model`:
  - `id` a UUID.
  - `text` a string of 0 to 500 characters (`MAX_STICKY_TEXT_LENGTH`).
  - `kind` one of the 8 `STICKY_KINDS`.
  - `x` and `y` finite numbers.
- The SDK refuses a bad input with an `isError` result. No HTTP request leaves the process for it.
- Every call sends the token only in the `Authorization: Bearer` header.
- A success result holds the API JSON in `structuredContent` and a JSON text copy in `content`.
  - `list_stickies` returns `{ stickies: [...] }` in `listStickies` order.
  - `delete_sticky` returns `{ deleted: true, id }`.
- A failed API call returns `isError: true` with the text `{status} {error code}` from the API body, such as `403 read-only`.
- A network failure returns `isError: true` with the text `0 unreachable`.
- The server logs to stderr only. Each log line names the canvas and the error code. No output ever holds the token.
- A sticky that `add_sticky` adds reaches a connected browser with p95 below 200 ms on a local run.
- The server calls only routes in `src/sync-server/docs/openapi.yaml` at version 0.7.0.
- Test: Vitest integration tests in agent-mcp start a real sync server through `createSyncServer`. An SDK client talks to the MCP server through an in-memory or stdio transport.

## Acceptance Criteria
- [ ] AC-1: An agent runs every sticky tool on a real sync server
  - Given a real sync server, a canvas with no stickies, and an editor agent token
  - When the agent calls `list_stickies`
  - Then the result has no `isError` and `structuredContent` reads `{"stickies": []}`
  - And `add_sticky`, `get_sticky`, `update_sticky` of `x`, `y`, and `kind`, and `delete_sticky` each succeed in turn
  - And `list_stickies` then returns 0 stickies, and `get_sticky` of the deleted id returns `isError` with text `404 sticky-not-found`
  - And over 100 `add_sticky` calls, a connected Yjs client sees each sticky with p95 below 200 ms
- [ ] AC-2: Viewer writes and bad input fail
  - Given a viewer agent token and a sync server that counts requests
  - When the agent calls `add_sticky`, `update_sticky`, and `delete_sticky` with valid input
  - Then each result has `isError: true` and text `403 read-only`, and the canvas holds no change
  - And `add_sticky` with 501 characters of text, a kind `foo`, or an `x` of `Infinity` returns `isError`
  - And `update_sticky` with only `id`, or `get_sticky` with a non-UUID id, returns `isError`
  - And the request count stays the same across those 5 bad calls
- [ ] AC-3: Config errors stop the start and the token never leaks
  - Given the bin with `EVENT_STORMING_TOKEN` unset, then with `EVENT_STORMING_CANVAS=Bad_Id`
  - When each process starts
  - Then each exits with code 1 within 2 s, and stderr names the variable, not the value
  - And over a run with a sentinel token that calls every tool, with successes and failures
  - Then stdout, stderr, and every tool result hold the sentinel 0 times

## Dependencies
- 0000007-agent-api: the `/api/v1` sticky routes, agent tokens, and error codes
- board-model: `STICKY_KINDS` and `MAX_STICKY_TEXT_LENGTH`
- ADR-0019: one token binds one canvas and one role
- ADR-0020: the sync server checks every write again
- ADR-0022: the MCP server design

## Input Validation

- [ ] Input source: env vars `EVENT_STORMING_URL`, `EVENT_STORMING_CANVAS`, `EVENT_STORMING_TOKEN`, and tool arguments from the MCP host
- [ ] Allowed character pattern: canvas `^[a-z0-9-]{1,64}$`. Sticky id a UUID. Kind one of the 8 `STICKY_KINDS`. Text any string.
- [ ] maximum length: token 8,192 characters, text 500 characters
- [ ] Failure behaviour: a bad env var exits with code 1. A bad tool argument returns `isError` with no HTTP call.
- [ ] Logging policy: logs name the canvas, the tool, and the error code. They never show the token or sticky text.
