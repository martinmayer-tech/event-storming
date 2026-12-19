---
title: "Requirement: REQ-001 - Event stream token outside the URL"
summary: "The event stream ignores a token in the URL and offers browsers a header instead."
status: "active"
version: "0.24.93"
---
# Requirement: REQ-001 - Event stream token outside the URL

**Feature:** 0000141-event-stream-url-token
**Source:** US-001
**Priority:** must-have

## User Story

As a canvas owner, I want agent tokens kept out of URLs, so that a proxy log cannot give access to my canvas.

## Functional Requirements
- Component: sync-server (ADR-0157).
- The event stream ignores `?token=`.
- A client that cannot set `Authorization` offers the subprotocols `event-storming.v1` and `bearer.{token}`.
- The server answers with `event-storming.v1` and never with the token.

## Acceptance Criteria
- [ ] AC-1: No token in the URL
  - Given a valid token in `?token=` only
  - When a client opens the stream
  - Then the server answers 401 `invalid-token`
- [ ] AC-2: Browser clients
  - Given a valid token in the subprotocol list
  - When a client opens the stream
  - Then it gets the snapshot
  - And the answer names `event-storming.v1` only

## Dependencies
- ADR-0019, ADR-0021

## Input Validation

- [ ] Input source: the `Authorization` and `Sec-WebSocket-Protocol` headers
- [ ] Allowed character pattern: a token of at most 8,192 characters
- [ ] maximum length: none
- [ ] Failure behaviour: the server answers 401 `invalid-token`
- [ ] Logging policy: the server logs no token
