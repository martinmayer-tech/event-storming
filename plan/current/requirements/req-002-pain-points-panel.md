---
title: "Requirement: REQ-002 - Pain points panel"
summary: "A panel lists every hotspot sticky in reading order, moves the view to the one a person picks, and updates live."
status: "active"
version: "0.10.0"
---
# Requirement: REQ-002 - Pain points panel

**Feature:** 0000010-pain-points-tech-notes
**Source:** US-002
**Priority:** must-have

## User Story

As a collaborator, I list every hotspot in a pain points panel and go to one, so that I review the pain points.

## Functional Requirements
- Components: canvas-web for the panel. e2e for the browser test of the whole row.
- canvas-web adds a "Pain points" button to the canvas toolbar. It opens and closes the pain points panel.
  - The button carries `aria-expanded`, and every role sees it, viewers included.
- The panel holds a list with the accessible name "Pain points".
  - It lists every sticky of kind `hotspot` on the canvas, whatever the current phase.
  - Each item shows the sticky text as text, never as HTML.
  - A hotspot whose text holds only white space reads "Untitled hotspot".
  - With no hotspot, the panel shows "No hotspots yet" and no list item.
- The panel sorts hotspots by `y` ascending, then `x` ascending, then `id`.
- Each item works as a button. Choosing one centres the view on the hotspot's centre at the current zoom.
  - The view moves through the `viewport.ts` helpers, so the culled scene redraws.
- The list follows the sticky map. An added, moved, edited, recoloured, or deleted hotspot updates it without a reload.
- e2e adds `src/e2e/tests/phases-notes.spec.ts`, a Playwright test across two browsers.
  - Browser A sets the phase to "Process Modelling". Browser B reads it and sees Command in its palette.
  - Browser A adds a hotspot and a domain event with the note "Runs on Kafka".
  - Browser B reads "Technology note: Runs on Kafka" in the sticky list, opens "Pain points", and goes to the hotspot.
- Test: Vitest unit tests in canvas-web for the panel and the sort. The Playwright test above in e2e.

## Acceptance Criteria
- [ ] AC-1: An empty canvas has no pain points
  - Given a new canvas with 2 domain events and no hotspot
  - When a person opens the "Pain points" panel
  - Then the panel reads "No hotspots yet" and the "Pain points" list holds 0 items
- [ ] AC-2: The panel lists hotspots in reading order, live
  - Given hotspots "Slow refunds" at (400, 100), "Lost orders" at (100, 300), and "" at (100, 100)
  - When a person opens the panel
  - Then it lists "Untitled hotspot", "Slow refunds", and "Lost orders", in that order
  - And when another browser adds a hotspot at (0, 0), it heads the list without a reload
  - And when that hotspot turns into a domain event, it leaves the list
- [ ] AC-3: Going to a hotspot, end to end
  - Given the Playwright test with two browsers on one canvas
  - When browser B chooses the hotspot that browser A added off screen
  - Then browser B's view centres on it, and the hotspot falls inside the visible canvas
  - And the same test covers the phase change and the "Runs on Kafka" note, and passes in CI

## Dependencies
- REQ-001: the phase selector and the phase-aware palette, which the e2e test drives
- REQ-003: the technology note and its marker, which the e2e test drives
- 0000003-infinite-canvas: the viewport, pan and zoom, and the culled scene

## Input Validation

- [ ] Input source: the text of hotspot stickies from the Yjs document
- [ ] Allowed character pattern: any characters. canvas-web renders hotspot text as text, never as HTML.
- [ ] maximum length: 500 characters, the existing text limit
- [ ] Failure behaviour: white-space-only text shows "Untitled hotspot"
- [ ] Logging policy: canvas-web logs no sticky text
