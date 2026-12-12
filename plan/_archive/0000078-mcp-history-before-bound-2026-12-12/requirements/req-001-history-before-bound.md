---
title: "Requirement: REQ-001 - History before bound"
summary: "get_history refuses a before above the server bound with no request."
status: "active"
version: "0.16.7"
---
# Requirement: REQ-001 - History before bound

**Feature:** 0000078-mcp-history-before-bound
**Source:** US-001
**Priority:** must-have

## User Story

As an MCP agent, I get an input error with no request for a `before` above the server bound.

## Functional Requirements
- Component: agent-mcp (ADR-0094).
- `get_history` refuses a `before` above 9223372036854775807 in its input schema.
- Every `before` of 1 to 19 digits up to that bound still reaches the server.

## Acceptance Criteria
- [ ] AC-1: Above the bound
  - Given a linked MCP client
  - When it calls `get_history` with `before` "9223372036854775808"
  - Then the tool returns an input validation error and sends no request
- [ ] AC-2: At the bound
  - Given a linked MCP client
  - When it calls `get_history` with `before` "9223372036854775807"
  - Then the tool sends the request with that `before`

## Dependencies
- None

## Input Validation

- [ ] Input source: the MCP tool call
- [ ] Allowed character pattern: `^[0-9]{1,19}$`
- [ ] maximum length: 19 digits, at most 9223372036854775807
- [ ] Failure behaviour: input validation error, no request
- [ ] Logging policy: unchanged
