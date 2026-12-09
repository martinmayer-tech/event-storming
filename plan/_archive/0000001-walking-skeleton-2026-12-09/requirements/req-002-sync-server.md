---
title: "Requirement: REQ-002 - Sync server"
summary: "The Hocuspocus server that relays canvas documents by id."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-002 - Sync server

**Feature:** 0000001-walking-skeleton
**Source:** US-002
**Priority:** must-have

## User Story

As a collaborator, I connect to a canvas by id, so that my edits reach every other client on that canvas.

## Functional Requirements
- The server listens on the port in `PORT`, default 1234.
- The document name is the canvas id. The server accepts ids that match `^[a-z0-9-]{1,64}$`.
- The server answers `GET /health` with status 200 and `{"status":"ok"}`.
- The server logs connect, disconnect, and rejection events as JSON lines.

## Acceptance Criteria
- [ ] AC-1: Two providers converge
  - Given a running server
  - When provider A adds a sticky to canvas "demo"
  - Then provider B on canvas "demo" lists that sticky
- [ ] AC-2: Invalid canvas id
  - Given a running server
  - When a provider connects to canvas "Bad Id!"
  - Then the server refuses the connection and the provider gets no document
- [ ] AC-3: Health check
  - Given a running server
  - When a client sends `GET /health`
  - Then the response is 200 with `{"status":"ok"}`

## Dependencies
- REQ-001

## Input Validation

- [ ] Input source: WebSocket document name
- [ ] Allowed character pattern: `[a-z0-9-]`
- [ ] maximum length: 64 characters. The server refuses longer ids.
- [ ] Failure behaviour: refuse the connection
- [ ] Logging policy: sanitised value only in output (first 64 characters, JSON-escaped)
