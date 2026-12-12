---
title: "Requirement: REQ-001 - Own email refused"
summary: "An invite to the caller's own verified email answers 409 is-owner."
status: "active"
version: "0.18.8"
---
# Requirement: REQ-001 - Own email refused

**Feature:** 0000069-owner-email-refresh
**Source:** US-001
**Priority:** must-have

## User Story

As an owner, an invite to my own verified address gets 409 `is-owner`.

## Functional Requirements
- Component: sync-server (ADR-0085).
- The invite route compares the route email with the caller's verified email, in lower case.
- On a match it answers 409 `is-owner` and changes nothing.

## Acceptance Criteria
- [ ] AC-1: A self-invite gets 409
  - Given an owner whose member row holds no email
  - When the owner sends `PUT /invites/{email}` for their own verified email, in any letter case
  - Then the route answers 409 `is-owner`
  - And the canvas holds no invite for that email

## Dependencies
- None

## Input Validation

- [ ] Input source: `PUT /api/v1/canvases/{canvasId}/invites/{email}`
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: 409 `is-owner`
- [ ] Logging policy: unchanged
