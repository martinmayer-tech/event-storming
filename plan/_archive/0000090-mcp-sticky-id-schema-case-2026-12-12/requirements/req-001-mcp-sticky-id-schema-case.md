---
title: "Requirement: REQ-001 - MCP sticky id schema case"
summary: "The advertised MCP schemas accept upper-case sticky ids."
status: "active"
version: "0.16.9"
---
# Requirement: REQ-001 - MCP sticky id schema case

**Feature:** 0000090-mcp-sticky-id-schema-case
**Source:** US-001
**Priority:** must-have

## User Story

As an agent host that checks tool arguments, I can pass back every sticky id a tool returned.

## Functional Requirements
- Component: agent-mcp (ADR-0106).
- The sticky id pattern lists both hex cases and carries no regex flag.

## Acceptance Criteria
- [ ] AC-1: Advertised pattern
  - Given the `tools/list` answer
  - When a host checks an upper-case and a lower-case UUID against the `id` pattern of `get_sticky`, `update_sticky`, and `delete_sticky`
  - Then both match, and a value with a non-hex letter does not
- [ ] AC-2: Tool call
  - Given a stored sticky with an upper-case id
  - When an agent calls `get_sticky` with that id
  - Then the tool returns the sticky

## Dependencies
- None

## Input Validation

- [ ] Input source: MCP tool arguments
- [ ] Allowed character pattern: hex digits in either case and hyphens, in the UUID layout
- [ ] maximum length: 36 characters, as the layout fixes
- [ ] Failure behaviour: the SDK refuses the call with no request
- [ ] Logging policy: unchanged
