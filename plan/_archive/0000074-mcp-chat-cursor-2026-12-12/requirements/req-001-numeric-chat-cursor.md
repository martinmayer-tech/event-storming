---
title: "Requirement: REQ-001 - Numeric chat cursor"
summary: "read_chat takes its own numeric cursor as after."
status: "active"
version: "0.16.6"
---
# Requirement: REQ-001 - Numeric chat cursor

**Feature:** 0000074-mcp-chat-cursor
**Source:** US-001
**Priority:** must-have

## User Story

As an MCP agent, the `read_chat` cursor passed back as `after` reads only newer messages.

## Functional Requirements
- Component: agent-mcp (ADR-0090).
- `after` takes a whole number from 0 to 999,999,999,999,999, or a string of 1 to 15 digits.
- The tool sends `after` to the chat route as a decimal string.

## Acceptance Criteria
- [ ] AC-1: A numeric cursor reads newer messages
  - Given `read_chat` returned cursor 1
  - When the agent calls `read_chat` with `after: 1`
  - Then the chat route receives `after=1`
  - And the tool returns only messages above seq 1
- [ ] AC-2: A bad cursor stays local
  - Given an agent passes `after` as -1, 1.5, or a 16-digit number
  - When it calls `read_chat`
  - Then the tool returns an input error and sends no request

## Dependencies
- None

## Input Validation

- [ ] Input source: MCP `tools/call` arguments
- [ ] Allowed character pattern: a whole number, or digits only
- [ ] maximum length: 15 digits
- [ ] Failure behaviour: an input error, with no request
- [ ] Logging policy: unchanged
