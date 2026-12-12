---
title: "Requirement: REQ-001 - Restart catch-up"
summary: "The Chat catch-up shows the new run's messages after a server restart."
status: "active"
version: "0.24.28"
---
# Requirement: REQ-001 - Restart catch-up

**Feature:** 0000080-chat-restart-catch-up
**Source:** US-001
**Priority:** must-have

## User Story

As a facilitator back after a server restart, I see the new run's messages and not the cleared ones.

## Functional Requirements
- Component: canvas-web (ADR-0096).
- The Chat catch-up lists near the view centre with no `after` cursor.
- The panel merges the page with the ADR-0076 reset check.

## Acceptance Criteria
- [ ] AC-1: The new run passes the shown seq
  - Given the panel shows "old one" and "old two", seq 1 and 2
  - When the server restarts, takes 3 messages, and the link returns
  - Then the panel shows only "new one", "new two", and "new three"
- [ ] AC-2: A catch-up within one run
  - Given the panel shows seq 1
  - When seq 2 and 3 arrive during an outage, and the link returns
  - Then the panel shows seq 1 to 3, and the request carries no `after`

## Dependencies
- None

## Input Validation

- [ ] Input source: the chat route
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: unchanged, a failed catch-up keeps the rows
- [ ] Logging policy: unchanged
