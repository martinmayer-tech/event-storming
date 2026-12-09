---
title: "Requirement: REQ-006 - Origin allowlist"
summary: "The sync server accepts browser traffic only from the web origins the operator lists."
status: "active"
version: "0.5.0"
---
# Requirement: REQ-006 - Origin allowlist

**Feature:** 0000005-human-auth
**Source:** US-004 (backlog 0000012)
**Priority:** must-have

## User Story

As an operator, I list the web origins the server accepts, so that another site cannot reach a canvas through the browser.

## Functional Requirements
- Component: sync-server.
- The sync server reads `ALLOWED_ORIGINS` as a comma-separated list of origins.
- If `ALLOWED_ORIGINS` is unset or empty, `main.ts` exits 1 with the log event `origin-config-missing`. The server never starts open to every origin (ADR-0015).
- The server refuses a WebSocket connection whose `Origin` header lies outside the list. It logs `{"event":"rejected","reason":"origin"}`.
- The REST API sends CORS headers only for a listed origin. It answers a call from an unlisted origin with 403.
- A request without an `Origin` header passes the origin check. Node clients send no origin. The request still needs a valid token.
- The server compares origins as exact strings after it trims spaces. It never matches a pattern.
- Test: Vitest integration tests open WebSockets and call the API with listed, unlisted, and missing origins.

## Acceptance Criteria
- [ ] AC-1: A listed origin connects
  - Given `ALLOWED_ORIGINS=http://localhost:5173`
  - When a client with that origin and a valid token connects and calls the API
  - Then the client receives the canvas document
  - And the API answer carries `Access-Control-Allow-Origin: http://localhost:5173`
- [ ] AC-2: The server refuses a foreign origin
  - Given `ALLOWED_ORIGINS=http://localhost:5173`
  - When a client with origin `http://evil.example` opens a WebSocket and calls the API
  - Then the server refuses the connection and the API answers 403 with no CORS headers
  - And the log shows `{"event":"rejected","reason":"origin"}`
- [ ] AC-3: A request without an origin still needs a token
  - Given `ALLOWED_ORIGINS=http://localhost:5173`
  - When a Node client with no `Origin` header connects without a token
  - Then the server refuses the connection with reason `invalid-token`

## Dependencies
- REQ-002 for the token check
- REQ-004 for the REST API
- Backlog 0000012: WebSocket origin allowlist

## Input Validation

- [ ] Input source: the `ALLOWED_ORIGINS` environment variable and the `Origin` request header
- [ ] Allowed character pattern: each entry holds a scheme, a host, and an optional port, with no path
- [ ] maximum length: the server ignores an `Origin` header longer than 2,048 characters and refuses the request
- [ ] Failure behaviour: refuse the connection or answer 403
- [ ] Logging policy: the log shows the event and the reason. It never shows the full header value.
