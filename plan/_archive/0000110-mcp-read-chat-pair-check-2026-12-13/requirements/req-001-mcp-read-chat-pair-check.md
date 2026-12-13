---
title: "Requirement: REQ-001 - MCP read chat pair check"
summary: "MCP read_chat refuses a lone x or y through the SDK input check."
status: "active"
version: "0.16.13"
---
# Requirement: REQ-001 - MCP read chat pair check

**Feature:** 0000110-mcp-read-chat-pair-check
**Source:** US-001
**Priority:** must-have

## User Story

As an MCP host, I match one error prefix for every bad tool input, including a lone chat coordinate.

## Functional Requirements
- Component: agent-mcp (ADR-0126).
- The `read_chat` input schema refines the pair: `x` and `y` both appear or both stay out.
- The tool handler no longer checks the pair.
- The listed `read_chat` input schema still names `after`, `x`, and `y`.

## Acceptance Criteria
- [ ] AC-1: SDK text for a lone coordinate
  - Given an MCP client linked to the server
  - When it calls `read_chat` with `x` alone or `y` alone
  - Then the result carries `isError: true` and a text that starts `MCP error -32602: Input validation error`
  - And the server sends no request

## Dependencies
- None

## Input Validation

- [ ] Input source: MCP tool arguments
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: the SDK refuses the call with -32602
- [ ] Logging policy: none, as quirk Q-2 states
