---
title: "Requirement: REQ-002 - Share step"
summary: "A sent invite completes the share step."
status: "active"
version: "0.19.0"
---
# Requirement: REQ-002 - Share step

**Feature:** 0000028-tutorial-collaboration
**Source:** US-002
**Priority:** must-have

## User Story

As a canvas owner, I invite a person from the tutorial, so that I learn how to share a canvas.

## Functional Requirements
- Component: canvas-web.
- `SharePanel` takes an optional `onInvite` callback. It calls it after `putInvite` succeeds.
- The page records an `invite-sent` event. The event holds no email.
- `share-canvas` passes on one `invite-sent` event since the step began.
- The step body says only the owner can invite, and names **Skip step** for others.

## Acceptance Criteria
- [ ] AC-1: A sent invite completes the step
  - Given the learner at `share-canvas`
  - When the owner sends an invite from **Share**
  - Then the panel shows "Step complete"
- [ ] AC-2: A refused invite keeps the step open
  - Given the learner at `share-canvas`
  - When the server refuses the invite
  - Then `onInvite` does not run and the step stays open
- [ ] AC-3: An agent token does not count
  - Given the learner at `share-canvas`
  - When the owner adds an agent
  - Then the step stays open

## Dependencies
- REQ-001

## Input Validation

- [ ] Input source: the share panel callback
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: no event on a refused invite
- [ ] Logging policy: raw value not logged
