---
title: "Requirement: REQ-001 - Same-role re-invite"
summary: "A re-invite with a member's current role answers 200 and closes nothing."
status: "active"
version: "0.18.7"
---
# Requirement: REQ-001 - Same-role re-invite

**Feature:** 0000068-reinvite-keeps-streams
**Source:** US-001
**Priority:** must-have

## User Story

As a member, a re-invite with my current role leaves my session alone.

## Functional Requirements
- Component: sync-server (ADR-0084).
- `putInvite` returns `unchanged` with the subject when the member already holds the role. Both stores do this.
- The invite route answers 200 with the member body and closes nothing.

## Acceptance Criteria
- [ ] AC-1: The store reports no change
  - Given a member with the editor role
  - When the owner invites the member's email as editor, in any letter case
  - Then `putInvite` returns `unchanged` with the member's subject
- [ ] AC-2: The route closes nothing
  - Given that member with an open Yjs connection
  - When the owner sends the same `PUT /invites/{email}`
  - Then the route answers 200 with the member body
  - And the connection stays open, with no `role-changed` log line

## Dependencies
- None

## Input Validation

- [ ] Input source: `PUT /api/v1/canvases/{canvasId}/invites/{email}`
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: unchanged
- [ ] Logging policy: no `role-changed` line for a same-role re-invite
