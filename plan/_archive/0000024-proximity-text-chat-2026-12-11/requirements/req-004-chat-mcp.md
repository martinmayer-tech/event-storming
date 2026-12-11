---
title: "Requirement: REQ-004 - Chat MCP tools"
summary: "MCP tools send_chat and read_chat wrap the two chat routes."
status: "active"
version: "0.15.0"
---
# Requirement: REQ-004 - Chat MCP tools

**Feature:** 0000024-proximity-text-chat
**Source:** US-004
**Priority:** must-have

## User Story

As an agent, I send and read chat through MCP tools, so that I need no HTTP code.

## Functional Requirements
- Component: agent-mcp, in `src/tools/chat.ts`.
- `send_chat` takes `{ text, x, y }` and calls `POST /chat`. The schema uses the board-model limits.
- `read_chat` takes `{ after?, x?, y? }` and calls `GET /chat`. It has `readOnlyHint` true.
  - `x` and `y` come as a pair. The tool refuses one without the other and sends no request.
- Results carry the UNTRUSTED note, because chat text comes from other people and agents.
- Errors keep the `{status} {code}` form.
- `docs/agent-mcp.md` names both tools and both routes.

## Acceptance Criteria
- [ ] AC-1: An empty read
  - Given a canvas with no chat
  - When an agent calls `read_chat` with no input
  - Then the result holds no message and cursor 0, with the UNTRUSTED note
- [ ] AC-2: A round trip
  - Given a stub server that answers in the `openapi.yaml` shapes
  - When an agent calls `send_chat` with "hello" at (10, 20), then `read_chat` near (0, 0)
  - Then the stub receives the matching body and query, and the result holds the message
- [ ] AC-3: Bad input sends no request
  - Given the stub server
  - When an agent calls `send_chat` with an empty text and `read_chat` with x but no y
  - Then each call fails with a validation error, and the stub receives 0 requests
  - And a 429 answer reaches the agent as `429 rate-limited`

## Dependencies
- REQ-003: the chat routes
- ADR-0022: the MCP server wraps the agent API

## Input Validation

- [ ] Input source: MCP tool arguments
- [ ] Allowed character pattern: as REQ-003
- [ ] maximum length: 500 code points of text
- [ ] Failure behaviour: a validation error with no request
- [ ] Logging policy: raw value not logged
