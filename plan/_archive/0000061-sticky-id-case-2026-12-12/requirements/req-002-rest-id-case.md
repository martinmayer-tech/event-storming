---
title: "Requirement: REQ-002 - REST id case"
summary: "The REST sticky routes find a stored sticky whatever the case of its key."
status: "active"
version: "0.18.4"
---
# Requirement: REQ-002 - REST id case

**Feature:** 0000061-sticky-id-case
**Source:** US-002
**Priority:** must-have

## User Story

As an agent, I can read, edit, and delete a sticky whose stored id holds upper case.

## Functional Requirements
- Component: sync-server (ADR-0077).
- `findSticky` compares the lower case of each stored id with the lower-case path id.
- The update and delete routes pass the stored key to `updateSticky` and `deleteSticky`.
- The answer carries the stored id as it stands.

## Acceptance Criteria
- [ ] AC-1: Get, update, and delete reach an upper-case key
  - Given a canvas that holds a sticky under an upper-case key
  - When an agent gets, updates, then deletes it by its id in either case
  - Then each call succeeds
- [ ] AC-2: An unknown id still answers 404
  - Given a canvas without the id
  - When an agent gets it
  - Then the answer is 404 `sticky-not-found`

## Dependencies
- None

## Input Validation

- [ ] Input source: the path sticky id
- [ ] Allowed character pattern: a UUID in either case
- [ ] maximum length: unchanged
- [ ] Failure behaviour: 400 `invalid-body` for a bad id, 404 for an unknown one
- [ ] Logging policy: unchanged
