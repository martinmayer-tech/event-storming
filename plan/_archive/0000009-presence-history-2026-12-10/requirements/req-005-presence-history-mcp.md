---
title: "Requirement: REQ-005 - Presence and history MCP tools"
summary: "MCP tools list_presence and get_history wrap the two read routes, with the untrusted-text note and the usual error form."
status: "active"
version: "0.9.0"
---
# Requirement: REQ-005 - Presence and history MCP tools

**Feature:** 0000009-presence-history
**Source:** US-005
**Priority:** must-have

## User Story

As an agent, I read presence and history through MCP tools, so that I need no HTTP code.

## Functional Requirements
- Component: agent-mcp, at version 0.9.0. The server reports version `0.9.0` to the MCP host.
- `list_presence` takes input `{}` and calls `GET /api/v1/canvases/{canvas}/presence`.
  - It returns `{ actors }` from the API in `structuredContent`, with a JSON text copy in `content`.
- `get_history` takes input `{ before?, limit? }` and calls `GET /api/v1/canvases/{canvas}/history`.
  - `before` a string that matches `^[0-9]{1,19}$`. `limit` an integer from 1 to 100.
  - It passes only the fields the agent gave as query parameters.
  - It returns `{ entries, next }` from the API.
- Both tools carry the annotation `readOnlyHint: true`.
- The `get_history` description carries the UNTRUSTED note of the sticky tools, since excerpts hold text that others wrote.
- The SDK refuses a bad input with an `isError` result. No HTTP request leaves the process for it.
- A failed API call returns `isError: true` with the text `{status} {error code}`, such as `400 invalid-query`.
- The token appears only in the `Authorization: Bearer` header, never in a tool result or a log line.
- `docs/agent-mcp.md` adds both tools to its tool table, with inputs, outputs, and an example of paging with `next`.
- The server calls only routes in `src/sync-server/docs/openapi.yaml` at version 0.9.0.
- Test: Vitest integration tests in agent-mcp against a real sync server through `createSyncServer`, with an SDK client.

## Acceptance Criteria
- [ ] AC-1: Empty history and the calling agent's presence
  - Given a new canvas with no history and an editor agent token named "Summariser"
  - When the agent calls `get_history` with no input
  - Then the result has no `isError` and `structuredContent` reads `{"entries": [], "next": null}`
  - And `list_presence` returns 1 actor with kind `agent` and name "Summariser"
- [ ] AC-2: History pages through MCP
  - Given a canvas where a person added 3 stickies and the agent added 1
  - When the agent calls `get_history {limit: 2}`, then `get_history` with `before` set to `next`
  - Then the first result holds the 2 newest entries, and the second holds the other 2, with `next` null
  - And each agent entry reads actor kind `agent` and name "Summariser"
  - And the tool list shows `readOnlyHint: true` on both tools, and the UNTRUSTED note on `get_history`
- [ ] AC-3: Bad input and API errors
  - Given an MCP server whose sync server counts requests
  - When the agent calls `get_history` with `limit: 0`, `limit: 101`, or `before: "abc"`
  - Then each result has `isError: true`, and the request count stays the same
  - And with a revoked token, both tools return `isError: true` with text `401 invalid-token`, and no output holds the token

## Dependencies
- REQ-004: the two routes and `invalid-query`
- 0000008-agent-mcp: the tool runner, the error form, and the UNTRUSTED note
- ADR-0022: the MCP server design

## Input Validation

- [ ] Input source: `get_history` arguments from the MCP host, and excerpts from the API
- [ ] Allowed character pattern: `before` matches `^[0-9]{1,19}$`. `limit` an integer from 1 to 100.
- [ ] maximum length: 19 characters for `before`, 100 entries per result
- [ ] Failure behaviour: a bad argument returns `isError` with no HTTP call
- [ ] Logging policy: logs name the canvas, the tool, and the error code. They never show the token or an excerpt.
