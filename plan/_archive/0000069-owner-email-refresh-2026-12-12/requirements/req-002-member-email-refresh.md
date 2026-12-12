---
title: "Requirement: REQ-002 - Member email refresh"
summary: "A member row takes the verified email of the member's latest connection."
status: "active"
version: "0.18.8"
---
# Requirement: REQ-002 - Member email refresh

**Feature:** 0000069-owner-email-refresh
**Source:** US-002
**Priority:** must-have

## User Story

As a member, my row shows the verified email of my latest sign-in.

## Functional Requirements
- Component: sync-server (ADR-0085).
- `resolveRole` updates a member's stored email when a verified email differs from it. Both stores do this.
- An unverified token never changes the stored email.
- `verifiedEmail` drops an address over 254 characters, the column limit.

## Acceptance Criteria
- [ ] AC-1: A verified email fills the row
  - Given an owner who claimed a canvas with an unverified email
  - When the owner connects again with that email verified
  - Then `listAccess` shows the email in lower case
  - And an invite to that email from the store returns `is-owner`
- [ ] AC-2: An unverified token changes nothing
  - Given a member row with a stored email
  - When the member connects with an unverified token for another email
  - Then the stored email stays as it was

## Dependencies
- None

## Input Validation

- [ ] Input source: the verified `email` claim of the access token
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: 254 characters, the column check
- [ ] Failure behaviour: a longer email counts as no verified email
- [ ] Logging policy: unchanged
