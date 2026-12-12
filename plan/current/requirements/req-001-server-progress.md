---
title: "Requirement: REQ-001 - Server progress"
summary: "The page start pulls the server progress record into the browser, and each save pushes to the server."
status: "active"
version: "0.23.0"
---
# Requirement: REQ-001 - Server progress

**Feature:** 0000032-tutorial-progress-sync
**Source:** US-001
**Priority:** must-have

## User Story

As a learner, I open the canvas in another browser, so that the tutorial resumes at my saved step.

## Functional Requirements
- Component: canvas-web, with a browser test in e2e.
- `tutorialProgressApi.ts` calls `GET` and `PUT /api/v1/canvases/{canvasId}/tutorial-progress` with the bearer token.
- `pullTutorialProgress` runs beside `openCanvas` at page start. A server record that the ADR-0044 loader accepts replaces the browser copy.
- With no server record, the pull uploads the browser record, if one exists.
- `createSyncedTutorialProgress` saves to the browser at once and sends the record to the server.
- The synced store sends one call at a time. A save during a call waits, and only the latest waiting record goes next.

## Acceptance Criteria
- [ ] AC-1: The pull writes the server record to the browser
  - Given a server record at the history step and a browser copy at the welcome step
  - When the page start pulls progress
  - Then the browser store loads the history step with the server's actions and heard state
- [ ] AC-2: Saves reach the server in order
  - Given the synced store with a server call in progress
  - When the panel saves twice more
  - Then the server receives the first record and then only the latest record
- [ ] AC-3: A second browser resumes the tutorial
  - Given the learner reached the history step in one Chromium context
  - When the same person signs in on a new context and opens **Tutorial**
  - Then the panel shows the history step

## Dependencies
- REQ-002 serves the routes.

## Input Validation

- [ ] Input source: the server response body
- [ ] Allowed character pattern: the ADR-0044 loader's shape and known event names
- [ ] maximum length: the server caps a record at 256 KiB
- [ ] Failure behaviour: a record that fails the loader counts as no server record
- [ ] Logging policy: raw value not logged
