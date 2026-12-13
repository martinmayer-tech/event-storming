---
title: "Requirement: REQ-001 - Chat CRLF line break"
summary: "Chat takes a CRLF or CR line break as a line feed."
status: "active"
version: "0.16.7"
---
# Requirement: REQ-001 - Chat CRLF line break

**Feature:** 0000106-chat-crlf-line-break
**Source:** US-001
**Priority:** must-have

## User Story

As an agent or API client, I send chat with CRLF line breaks, and readers see line breaks.

## Functional Requirements
- Component: board-model (ADR-0122).
- `normaliseChatText` turns each CRLF pair and each lone CR into LF before the trim and the checks.
- Every other control character but tab still gives null.

## Acceptance Criteria
- [ ] AC-1: CRLF and CR
  - Given the text "line1\r\nline2" or "line1\rline2"
  - When `normaliseChatText` reads it
  - Then it returns "line1\nline2"
  - And "bad\u0085text" still returns null
- [ ] AC-2: Length counts the line feed
  - Given 250 "a" pairs joined by CRLF, 499 code points once normalised
  - When `normaliseChatText` reads it
  - Then it returns the text with LF line breaks

## Dependencies
- None

## Input Validation

- [ ] Input source: chat text from the browser, the agent API, or MCP
- [ ] Allowed character pattern: any text with no control character but LF and tab, after CR conversion
- [ ] maximum length: 500 code points after conversion and trim
- [ ] Failure behaviour: null, which the route answers with 400 `invalid-body`
- [ ] Logging policy: no chat text in any log
