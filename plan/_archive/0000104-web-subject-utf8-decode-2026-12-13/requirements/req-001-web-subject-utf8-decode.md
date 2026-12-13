---
title: "Requirement: REQ-001 - Web subject UTF-8 decode"
summary: "canvas-web reads the token's sub claim as UTF-8, as the sync server does."
status: "active"
version: "0.24.31"
---
# Requirement: REQ-001 - Web subject UTF-8 decode

**Feature:** 0000104-web-subject-utf8-decode
**Source:** US-001
**Priority:** must-have

## User Story

As a signed-in person with a non-ASCII account id, I keep a local canvas copy under my real subject.

## Functional Requirements
- Component: canvas-web (ADR-0120).
- `subjectFromToken` decodes the token payload bytes as UTF-8.
- The 1 to 255 character check counts UTF-16 units, as the server's check does.

## Acceptance Criteria
- [ ] AC-1: Non-ASCII subject
  - Given a token whose `sub` claim is "jösé", "用户-42", or 200 "é" characters
  - When canvas-web reads the subject
  - Then it returns the claim unchanged
  - And a claim of 256 "é" characters returns null

## Dependencies
- None

## Input Validation

- [ ] Input source: the access token from Keycloak
- [ ] Allowed character pattern: any UTF-8 text
- [ ] maximum length: 255 UTF-16 units
- [ ] Failure behaviour: null, so the page keeps no local copy
- [ ] Logging policy: no subject in any log
