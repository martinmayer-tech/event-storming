---
title: "Requirement: REQ-001 - Agent single submit"
summary: "Add agent and Revoke run one request at a time, so a double click issues one token."
status: "active"
version: "0.24.10"
---
# Requirement: REQ-001 - Agent single submit

**Feature:** 0000055-agent-add-single-submit
**Source:** US-001
**Priority:** must-have

## User Story

As a canvas owner, I add an agent once per submit, so no token exists whose secret I never saw.

## Functional Requirements
- Component: canvas-web.
- `AgentsSection` in `SharePanel.tsx` holds a busy flag in a ref while an add or revoke request runs (ADR-0071).
- A submit or revoke while busy returns at once and sends no request.
- The section sets `aria-busy` while a request runs.

## Acceptance Criteria
- [ ] AC-1: A double submit issues one token
  - Given the owner's open Share panel with an agent name filled in
  - When the owner submits **Add agent** twice before the first request settles
  - Then the panel sends one issue request
  - And shows the secret of that one token
- [ ] AC-2: The section accepts a new submit once the request settles
  - Given an add request that settled
  - When the owner submits **Add agent** again
  - Then the panel sends a second issue request

## Dependencies
- None

## Input Validation

- [ ] Input source: the agent name field, unchanged
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged, 64
- [ ] Failure behaviour: a failed request clears the busy flag and shows the error
- [ ] Logging policy: unchanged
