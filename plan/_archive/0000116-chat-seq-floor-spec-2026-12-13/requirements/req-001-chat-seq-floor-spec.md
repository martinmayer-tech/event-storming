---
title: "Requirement: REQ-001 - Chat seq floor spec"
summary: "The OpenAPI chat schemas state the ADR-0054 sequence floor."
status: "active"
version: "0.18.27"
---
# Requirement: REQ-001 - Chat seq floor spec

**Feature:** 0000116-chat-seq-floor-spec
**Source:** US-001
**Priority:** must-have

## User Story

As an API client author, I read chat `seq` and `cursor` rules in the spec that match the server.

## Functional Requirements
- Component: sync-server (ADR-0132).
- The `ChatMessage.seq` description states that the first `seq` on a canvas sits above the sequence floor.
- The `ChatPage.cursor` description states that a canvas with no message answers the floor.

## Acceptance Criteria
- [ ] AC-1: Spec matches the floor
  - Given a chat store whose sweep dropped a canvas with 5 messages
  - When a client lists an unused canvas and then sends to it
  - Then the cursor is 5 and the first `seq` is 6
  - And the spec descriptions of `seq` and `cursor` cite ADR-0054 and no longer promise 1 or 0

## Dependencies
- None

## Input Validation

- [ ] Input source: none. The run changes spec text.
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: not applicable
- [ ] Logging policy: not applicable
