---
title: "Requirement: REQ-001 - Chat body cap"
summary: "The chat route accepts any message the text rule allows, however the JSON escapes it."
status: "active"
version: "0.18.12"
---
# Requirement: REQ-001 - Chat body cap

**Feature:** 0000082-chat-body-cap
**Source:** US-001
**Priority:** must-have

## User Story

As a chat client that escapes every character, I post any message the text rule allows.

## Functional Requirements
- Component: sync-server (ADR-0098).
- The chat route reads at most 8192 bytes, as the sticky routes do (ADR-0029).
- The OpenAPI text and the interface contract state the cap.

## Acceptance Criteria
- [ ] AC-1: Escaped message at the text limit
  - Given a canvas member
  - When it posts 500 emoji with every character escaped as `\uXXXX`
  - Then the server answers 201 and stores the message
- [ ] AC-2: Body over the cap
  - Given a canvas member
  - When it posts a chat body over 8192 bytes
  - Then the server answers 400 `body-too-large`

## Dependencies
- None

## Input Validation

- [ ] Input source: the chat request body
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: 8192 bytes for the body, 500 code points for the text
- [ ] Failure behaviour: 400 `body-too-large`
- [ ] Logging policy: unchanged
