---
title: "Requirement: REQ-001 - MCP send chat check"
summary: "MCP send_chat applies the server's chat check before any request."
status: "active"
version: "0.16.11"
---
# Requirement: REQ-001 - MCP send chat check

**Feature:** 0000107-mcp-send-chat-check
**Source:** US-001
**Priority:** must-have

## User Story

As an MCP agent, I get the server's chat rule before any request.

## Functional Requirements
- Component: agent-mcp (ADR-0123).
- The `send_chat` text schema passes only text that `normaliseChatText` from board-model accepts.
- The tool sends the text as given. The server stores the normalised form.

## Acceptance Criteria
- [ ] AC-1: CRLF counts once
  - Given text of 665 raw code points that holds 499 once CRLF turns into LF
  - When the agent calls `send_chat`
  - Then the tool posts the text and returns the stored message
- [ ] AC-2: Bad text stays local
  - Given whitespace-only text, or text with U+0001
  - When the agent calls `send_chat`
  - Then the call fails with -32602 and the tool sends no request

## Dependencies
- None

## Input Validation

- [ ] Input source: MCP tool arguments
- [ ] Allowed character pattern: any text with no control character but LF and tab, after CR conversion
- [ ] maximum length: 500 code points after conversion and trim
- [ ] Failure behaviour: MCP error -32602, with no HTTP request
- [ ] Logging policy: no chat text in any log
