---
title: "Requirement: REQ-002 - Share single submit"
summary: "Invite, Remove, and Withdraw run one request at a time."
status: "active"
version: "0.24.10"
---
# Requirement: REQ-002 - Share single submit

**Feature:** 0000055-agent-add-single-submit
**Source:** US-002
**Priority:** must-have

## User Story

As a canvas owner, I send one invite request per submit, so the panel does not race itself.

## Functional Requirements
- Component: canvas-web.
- `SharePanel` holds a busy flag in a ref while an invite, remove, or withdraw request runs (ADR-0071).
- A submit or click while busy returns at once and sends no request.

## Acceptance Criteria
- [ ] AC-1: A double submit sends one invite
  - Given the owner's open Share panel with an email filled in
  - When the owner submits **Invite** twice before the first request settles
  - Then the panel sends one invite request

## Dependencies
- None

## Input Validation

- [ ] Input source: the email field, unchanged
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged, 254
- [ ] Failure behaviour: a failed request clears the busy flag and shows the error
- [ ] Logging policy: unchanged
