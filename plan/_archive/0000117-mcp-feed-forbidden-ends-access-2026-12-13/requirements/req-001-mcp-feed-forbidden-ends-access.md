---
title: "Requirement: REQ-001 - MCP feed forbidden ends access"
summary: "A 403 forbidden refusal of the change feed ends access."
status: "active"
version: "0.16.15"
---
# Requirement: REQ-001 - MCP feed forbidden ends access

**Feature:** 0000117-mcp-feed-forbidden-ends-access
**Source:** US-001
**Priority:** must-have

## User Story

As an agent operator, I read `401 access-lost` from `get_changes` once the token holder is no longer a member.

## Functional Requirements
- Component: agent-mcp (ADR-0133).
- A refused upgrade with 403 `forbidden` ends access at once, with no renewal and no reconnect.
- The feed logs `access-lost` with code 403.

## Acceptance Criteria
- [ ] AC-1: Forbidden refusal ends access
  - Given a running change feed
  - When the server refuses the stream upgrade with 403 `forbidden`
  - Then every later `get_changes` returns `401 access-lost`
  - And the feed opens no further stream

## Dependencies
- None

## Input Validation

- [ ] Input source: the event stream upgrade answer
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: `401 access-lost` from `get_changes`
- [ ] Logging policy: `access-lost` with the code, never the token
