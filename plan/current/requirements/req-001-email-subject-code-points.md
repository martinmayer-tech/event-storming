---
title: "Requirement: REQ-001 - Email and subject code points"
summary: "Email and subject limits count code points, as the spec and the database do."
status: "active"
version: "0.18.24"
---
# Requirement: REQ-001 - Email and subject code points

**Feature:** 0000108-email-subject-code-points
**Source:** US-001
**Priority:** must-have

## User Story

As an owner, I invite and remove people whose email or account id holds characters above U+FFFF, up to the stated limits.

## Functional Requirements
- Components: sync-server and canvas-web (ADR-0124).
- The invite route counts the lower-cased email in code points against 254.
- The member routes count the subject in code points against 255.
- The token check and the member row count email and subject in code points.
- canvas-web `subjectFromToken` counts the subject in code points against 255.

## Acceptance Criteria
- [ ] AC-1: Sharing routes
  - Given an email of 135 code points that holds 265 UTF-16 units
  - When the owner invites it
  - Then the server answers 200
  - And a member path of 200 emoji answers 404 `member-not-found`
  - And 256 emoji answer 400 `invalid-subject`
- [ ] AC-2: Token subject
  - Given a token whose `sub` holds 255 emoji
  - When the server and canvas-web read it
  - Then both keep the subject
  - And 256 emoji fail in both

## Dependencies
- None

## Input Validation

- [ ] Input source: the path, and the access token claims
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: 254 code points for an email, 255 for a subject
- [ ] Failure behaviour: 400 `invalid-email` or `invalid-subject`, 401 for a token, null in the browser
- [ ] Logging policy: no email in any log
