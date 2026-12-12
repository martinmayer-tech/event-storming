---
title: "Requirement: REQ-001 - Chat catch-up after reconnect"
summary: "An open Chat panel lists the messages it missed once the canvas link returns."
status: "active"
version: "0.24.9"
---
# Requirement: REQ-001 - Chat catch-up after reconnect

**Feature:** 0000054-panel-catch-up-after-reconnect
**Source:** US-001
**Priority:** must-have

## User Story

As a member with the Chat panel open, I see messages sent while my link was down, so I never miss a nearby message.

## Functional Requirements
- Component: canvas-web.
- `ChatPanel` takes an optional `onStatus`, which `CanvasPage` fills from `session.onStatus` (ADR-0070).
- While the panel is open, a change of status to `connected` lists chat after the highest `seq` shown, near the view centre.
- The panel adds each message it lacks in `seq` order. A known `seq` keeps its row.

## Acceptance Criteria
- [ ] AC-1: The open panel catches up
  - Given an open Chat panel that shows message 1
  - When the status goes to `reconnecting`, then back to `connected`
  - Then the panel lists chat after 1 near the view centre
  - And shows each new message in `seq` order
- [ ] AC-2: A closed panel stays quiet
  - Given a closed Chat panel
  - When the status returns to `connected`
  - Then the panel sends no list request

## Dependencies
- None

## Input Validation

- [ ] Input source: the chat list route
- [ ] Allowed character pattern: unchanged, as `isChatPage` checks
- [ ] maximum length: unchanged, 500 characters per message
- [ ] Failure behaviour: a failed catch-up leaves the shown rows as they are
- [ ] Logging policy: unchanged
