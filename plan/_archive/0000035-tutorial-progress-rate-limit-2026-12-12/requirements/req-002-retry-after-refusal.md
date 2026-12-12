---
title: "Requirement: REQ-002 - Retry after refusal"
summary: "The browser sends the latest progress record again 10 s after a 429."
status: "active"
version: "0.23.1"
---
# Requirement: REQ-002 - Retry after refusal

**Feature:** 0000035-tutorial-progress-rate-limit
**Source:** US-002
**Priority:** must-have

## User Story

As a learner, I keep my latest progress on the server after a refusal, so that the limit never loses my step.

## Functional Requirements
- Component: canvas-web.
- After a save fails with status 429, `createSyncedTutorialProgress` waits 10 s.
- It then sends the latest waiting record, or the refused record when no newer save came.
- A failure with any other status keeps today's behaviour: the next save tries again.

## Acceptance Criteria
- [ ] AC-1: A refused record goes again after 10 s
  - Given a save that the API refuses with 429
  - When 10 s pass with no other save
  - Then the writer sends the same record once more
- [ ] AC-2: The latest record wins the retry
  - Given a refused save and then two more saves during the wait
  - When the wait ends
  - Then the writer sends only the last record

## Dependencies
- REQ-001

## Input Validation

- [ ] Input source: the API response status
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: the browser copy stays saved
- [ ] Logging policy: raw value not logged
