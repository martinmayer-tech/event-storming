---
title: "Requirement: REQ-001 - MCP chat trimmed text"
summary: "send_chat posts the normalised text it checked."
status: "active"
version: "0.16.17"
---
# Requirement: REQ-001 - MCP chat trimmed text

**Feature:** 0000132-mcp-chat-trimmed-text
**Source:** US-001
**Priority:** must-have

## User Story

As an agent, I send a padded chat message, so that the server stores the trimmed text the schema accepted.

## Functional Requirements
- Component: agent-mcp (ADR-0147).
- `send_chat` posts the output of `normaliseChatText`, the text its schema checked.

## Acceptance Criteria
- [ ] AC-1: Padded text
  - Given the text `"a"` plus 9,000 spaces
  - When the agent calls `send_chat`
  - Then the request body holds `"a"`
  - And the call succeeds

## Dependencies
- ADR-0098, ADR-0122, ADR-0123

## Input Validation

- [ ] Input source: the `text` tool argument
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: the schema refuses text that normalises to null, with no request
- [ ] Logging policy: unchanged
