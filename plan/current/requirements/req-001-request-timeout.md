---
title: "Requirement: REQ-001 - Request timeout"
summary: "Each MCP call to the sync server ends within 30 s with a 0 timeout error."
status: "active"
version: "0.16.2"
---
# Requirement: REQ-001 - Request timeout

**Feature:** 0000037-mcp-request-timeout
**Source:** US-001
**Priority:** must-have

## User Story

As an agent, I get a tool error within 30 s when the sync server stalls, so that I can retry or report it.

## Functional Requirements
- Component: agent-mcp.
- `createApiClient` takes `timeoutMs`, which defaults to 30,000.
- Each `fetch` and its body read share one `AbortSignal.timeout(timeoutMs)`.
- A timeout rejects with `ApiError(0, "timeout")`. Any other thrown `fetch` keeps `ApiError(0, "unreachable")`.
- A renewal retry after a 401 gets its own time limit.

## Acceptance Criteria
- [ ] AC-1: A stalled call ends with 0 timeout
  - Given a server that accepts the request and never answers
  - When a tool calls the API
  - Then the call rejects with `0 timeout` within the time limit plus 1 s
- [ ] AC-2: Other failures keep their codes
  - Given a refused connection, or an answer within the limit
  - When a tool calls the API
  - Then the call rejects with `0 unreachable`, or returns the answer, as today

## Dependencies
- None

## Input Validation

- [ ] Input source: the sync server response
- [ ] Allowed character pattern: as today
- [ ] maximum length: as today
- [ ] Failure behaviour: `0 timeout` with no cause
- [ ] Logging policy: raw value not logged
