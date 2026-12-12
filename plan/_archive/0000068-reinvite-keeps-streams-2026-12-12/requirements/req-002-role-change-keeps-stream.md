---
title: "Requirement: REQ-002 - Role change keeps the stream"
summary: "A role change closes the member's Yjs connections and leaves their event streams open."
status: "active"
version: "0.18.7"
---
# Requirement: REQ-002 - Role change keeps the stream

**Feature:** 0000068-reinvite-keeps-streams
**Source:** US-002
**Priority:** must-have

## User Story

As an agent on a member's token, a role change keeps my change feed open.

## Functional Requirements
- Component: sync-server (ADR-0084).
- `closeConnections` takes a cause, `access-lost` by default or `role-changed`.
- The event stream listener closes streams only for `access-lost`.
- A role change still closes the member's Yjs connections, so they reconnect with the new role.

## Acceptance Criteria
- [ ] AC-1: The stream stays open
  - Given a member with an open event stream
  - When the owner changes the member's role
  - Then the stream stays open and carries the next sticky change
  - But a removal of the member still closes it with 4401

## Dependencies
- None

## Input Validation

- [ ] Input source: `PUT /api/v1/canvases/{canvasId}/invites/{email}`
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: unchanged
- [ ] Logging policy: unchanged
