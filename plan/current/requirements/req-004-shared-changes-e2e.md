---
title: "Requirement: REQ-004 - Shared changes"
summary: "Two browsers on one canvas see each other's kinds, edits, moves, and deletes."
status: "active"
version: "0.2.0"
---
# Requirement: REQ-004 - Shared changes

**Feature:** 0000002-eventstorming-stickies
**Source:** US-004
**Priority:** must-have

## User Story

As a facilitator, I see a collaborator's edit, move, and delete, so that we keep one map.

## Functional Requirements
- A Playwright suite at `src/e2e/tests/shared-changes.spec.ts` opens two browser contexts on one canvas id.
- The suite moves stickies through the edit form, since PixiJS pointer events are not reliable in headless CI.
- The `two-clients.spec.ts` suite matches each list item by its sticky text, since items now also show a kind name and buttons.

## Acceptance Criteria
- [ ] AC-1: A kind reaches the second client
  - Given two browser contexts A and B on canvas "e2e-{random}"
  - When A adds the "Command" sticky "Place order"
  - Then B lists "Command" with "Place order" within 1 s
- [ ] AC-2: Edit and move reach the first client
  - Given A and B both list the sticky "Place order"
  - When B sets its text to "Submit order" and its position to (300, 200) in the edit form
  - Then A lists "Submit order" within 1 s
  - And the edit form in A shows X 300 and Y 200
- [ ] AC-3: Delete reaches the other client
  - Given A and B both list the sticky "Submit order"
  - When B deletes it
  - Then A lists no stickies within 1 s

## Dependencies
- REQ-002, REQ-003
