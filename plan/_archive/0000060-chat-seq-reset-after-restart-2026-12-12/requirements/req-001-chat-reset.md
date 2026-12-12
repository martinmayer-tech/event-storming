---
title: "Requirement: REQ-001 - Chat reset"
summary: "An open Chat panel spots a sync server restart and shows the new messages."
status: "active"
version: "0.24.15"
---
# Requirement: REQ-001 - Chat reset

**Feature:** 0000060-chat-seq-reset-after-restart
**Source:** US-001
**Priority:** must-have

## User Story

As a member with Chat open, I see each new message after a server restart.

## Functional Requirements
- Component: canvas-web. `ChatPanel` only (ADR-0076).
- A message marks a server reset when it shares a shown `seq` but differs in `at` or sender id.
- A message also marks a reset when its `seq` is below the newest shown `seq` and its `at` is later.
- A list page that holds a reset message replaces the shown rows with the page.
- A push that marks a reset replaces the shown rows with the push. The panel then lists chat near the view centre again, and adds each message in order.
- A repeat of a shown message still keeps one row.

## Acceptance Criteria
- [ ] AC-1: A reset push shows the new messages
  - Given an open panel that shows messages 1 to 3
  - When the server restarts and pushes a new message 1
  - Then the panel shows the new message, and not the old rows
  - And the panel lists chat again near the view centre
- [ ] AC-2: A reset catch-up replaces the rows
  - Given an open panel that shows messages 1 to 3
  - When the link returns and the list answers new messages 1 and 2
  - Then the panel shows only the 2 new messages, in order

## Dependencies
- None

## Input Validation

- [ ] Input source: the chat push and the chat list route
- [ ] Allowed character pattern: unchanged, the parsers check the shape
- [ ] maximum length: unchanged
- [ ] Failure behaviour: a failed reload keeps the push row
- [ ] Logging policy: no chat text in any log
