---
title: "Requirement: REQ-001 - Email lowercase length"
summary: "The server checks the email length after lower-casing, so PostgreSQL never refuses a stored email."
status: "active"
version: "0.18.13"
---
# Requirement: REQ-001 - Email lowercase length

**Feature:** 0000083-email-lowercase-length
**Source:** US-001, US-002
**Priority:** must-have

## User Story

As a canvas owner, I get 400 `invalid-email` for an invite email that is too long once lower-cased. As a member with such a verified email, I still open canvases.

## Functional Requirements
- Component: sync-server (ADR-0099).
- The invite route lower-cases the email, then checks 254 characters.
- `verifiedEmail` lower-cases the email, then checks 254 characters. A longer email counts as none (ADR-0085).

## Acceptance Criteria
- [ ] AC-1: Invite
  - Given a canvas owner
  - When it invites a 254-character email that lower-cases to 264 characters
  - Then the server answers 400 `invalid-email` and stores no invite
- [ ] AC-2: Sign-in
  - Given a person whose verified email lower-cases past 254 characters
  - When it opens a new canvas on either store
  - Then it becomes owner, and its member row holds no email

## Dependencies
- None

## Input Validation

- [ ] Input source: the invite path and the token `email` claim
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: 254 UTF-16 code units after lower-casing
- [ ] Failure behaviour: 400 `invalid-email`, or no stored email
- [ ] Logging policy: unchanged
