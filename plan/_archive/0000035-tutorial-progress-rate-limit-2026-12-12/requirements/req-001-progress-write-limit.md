---
title: "Requirement: REQ-001 - Progress write limit"
summary: "The tutorial progress PUT answers 429 past 20 writes per person and canvas in 10 s."
status: "active"
version: "0.18.0"
---
# Requirement: REQ-001 - Progress write limit

**Feature:** 0000035-tutorial-progress-rate-limit
**Source:** US-001
**Priority:** must-have

## User Story

As an operator, I get a per-person limit on progress writes, so that one member cannot flood the database.

## Functional Requirements
- Component: sync-server.
- `src/rateLimit.ts` exports a sliding-window limiter with a limit, a window, and a clock.
- `PUT /tutorial-progress` checks the limiter for the canvas id and the token subject after the role check and before it reads the body.
- Past 20 writes in 10 s, the route answers 429 `rate-limited` and calls no store.
- The limiter drops a key once no write falls in its window.
- `docs/openapi.yaml` lists the 429 response on the PUT.

## Acceptance Criteria
- [ ] AC-1: The 21st write in the window gets 429
  - Given a person with 20 accepted PUTs on a canvas in the last 10 s
  - When they PUT again
  - Then the route answers 429 `rate-limited`, and the stored record stays the 20th
- [ ] AC-2: The limit is per person and canvas
  - Given a person at the limit on canvas A
  - When the same person PUTs on canvas B, or another person PUTs on canvas A
  - Then each call answers 204
- [ ] AC-3: The window slides
  - Given a person at the limit
  - When 10 s pass after their first write
  - Then their next PUT answers 204

## Dependencies
- None

## Input Validation

- [ ] Input source: the verified token subject and the canvas id from the path
- [ ] Allowed character pattern: as the canvas id check accepts today
- [ ] maximum length: as the canvas id check accepts today
- [ ] Failure behaviour: 429 `rate-limited`, with no body read
- [ ] Logging policy: raw value not logged
