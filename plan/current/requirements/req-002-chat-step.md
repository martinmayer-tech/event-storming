---
title: "Requirement: REQ-002 - Chat step"
summary: "A sent chat message completes the chat step."
status: "active"
version: "0.20.0"
---
# Requirement: REQ-002 - Chat step

**Feature:** 0000029-tutorial-proximity
**Source:** US-002
**Priority:** must-have

## User Story

As a learner, I send a chat message to the people near my view, so that I learn proximity chat.

## Functional Requirements
- Component: canvas-web.
- `ChatPanel` takes an optional `onSend` callback. It calls it with no argument after `sendChat` succeeds.
- The page records a `chat-sent` event. The event holds no text.
- `chat-nearby` passes on one `chat-sent` event since the step began.

## Acceptance Criteria
- [ ] AC-1: A sent message completes the step
  - Given the learner at `chat-nearby`
  - When they send a message from **Chat**
  - Then the panel shows "Step complete"
- [ ] AC-2: A refused message keeps the step open
  - Given the learner at `chat-nearby`
  - When the server refuses the message
  - Then `onSend` does not run

## Dependencies
- REQ-001

## Input Validation

- [ ] Input source: the chat panel callback
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: no event on a refused message
- [ ] Logging policy: raw value not logged
