---
title: "Requirement: REQ-001 - MCP chat code points"
summary: "The send_chat tool counts code points after a trim, as the server does."
status: "active"
version: "0.16.4"
---
# Requirement: REQ-001 - MCP chat code points

**Feature:** 0000063-text-length-code-points
**Source:** US-001
**Priority:** must-have

## User Story

As an agent, I can send any chat text the server accepts, emoji included.

## Functional Requirements
- Component: agent-mcp (ADR-0079).
- `send_chat` trims the text and counts code points, with at most `MAX_CHAT_TEXT_LENGTH`.
- A text over the limit fails in the tool and never reaches the server.

## Acceptance Criteria
- [ ] AC-1: Emoji text passes
  - Given a text of 300 emoji, which is 600 UTF-16 units. Zod 4.6 passed it before this run too.
  - When an agent calls `send_chat`
  - Then the tool posts the text, and the server stores it
- [ ] AC-2: Over-limit text fails in the tool
  - Given a text of 501 code points after a trim
  - When an agent calls `send_chat`
  - Then the tool answers an error and sends no request
  - But a text of 500 characters with surrounding spaces passes

## Dependencies
- None

## Input Validation

- [ ] Input source: the MCP tool argument `text`
- [ ] Allowed character pattern: unchanged. The server refuses control characters.
- [ ] maximum length: 500 code points after a trim
- [ ] Failure behaviour: an MCP input error naming the limit
- [ ] Logging policy: unchanged
