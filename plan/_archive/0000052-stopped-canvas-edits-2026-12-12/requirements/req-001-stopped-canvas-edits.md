---
title: "Requirement: REQ-001 - Stopped canvas edits"
summary: "A stopped canvas shows the read-only layout, so nobody makes edits that can never sync."
status: "active"
version: "0.24.7"
---
# Requirement: REQ-001 - Stopped canvas edits

**Feature:** 0000052-stopped-canvas-edits
**Source:** US-001
**Priority:** must-have

## User Story

As a member whose sign-out failed, I see no edit controls on a stopped canvas, so I never make edits that vanish.

## Functional Requirements
- Component: canvas-web.
- `readOnly` in `CanvasPage` holds without granted access, for a viewer, or when the status reads `stopped` (ADR-0068).
- A stopped page drops the add form, **Edit**, **Delete**, **Move**, **Import JSON**, drag, and the undo key, and disables the phase select.
- The "View only" badge still shows to viewers alone. **Export JSON** stays.

## Acceptance Criteria
- [ ] AC-1: A stopped page offers no edit
  - Given an editor on a connected canvas
  - When the session stops
  - Then the page shows no **Add sticky** button and no **Edit** or **Delete** button
  - And the phase select turns off
- [ ] AC-2: A stopped page keeps its view
  - Given that stopped page
  - When the member looks at the header
  - Then the status reads "Not syncing" and no "View only" badge shows
  - But **Export JSON** still works

## Dependencies
- None

## Input Validation

- [ ] Input source: the session status
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: not applicable. No input reaches the page.
- [ ] Logging policy: unchanged
