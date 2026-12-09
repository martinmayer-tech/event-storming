---
title: "Requirement: REQ-001 - Board model"
summary: "The shared Yjs document schema and the sticky operations."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-001 - Board model

**Feature:** 0000001-walking-skeleton
**Source:** US-001
**Priority:** must-have

## User Story

As a developer, I add and list stickies in a shared document, so that every client holds the same canvas state.

## Functional Requirements
- `addSticky(doc, input)` writes a sticky to the `stickies` map of a Yjs document and returns it.
- Each sticky holds `id`, `text`, `x`, `y`, and `createdAt`. The id is a random UUID.
- `addSticky` rejects text longer than 500 characters and coordinates that are not finite numbers.
- `listStickies(doc)` returns every sticky, sorted by `createdAt` and then by `id`.

## Acceptance Criteria
- [ ] AC-1: Empty canvas
  - Given a new document
  - When the caller lists stickies
  - Then the result is `[]`
- [ ] AC-2: Add and list
  - Given a new document
  - When the caller adds a sticky with text "Order placed" at (10, 20)
  - Then the list holds one sticky with that text and position
- [ ] AC-3: Convergence under reordering
  - Given two documents that each add two stickies
  - When each applies the other's updates in reverse order
  - Then both list the same four stickies

## Dependencies
- None

## Input Validation

- [ ] Input source: sticky text and coordinates from the canvas page
- [ ] Allowed character pattern: any Unicode text, rendered as text only
- [ ] maximum length: 500 characters. `addSticky` throws a `RangeError` beyond this limit.
- [ ] Failure behaviour: throw an error and write nothing
- [ ] Logging policy: raw value not logged
