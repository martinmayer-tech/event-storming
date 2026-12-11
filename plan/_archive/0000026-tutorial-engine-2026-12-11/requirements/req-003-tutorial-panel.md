---
title: "Requirement: REQ-003 - Tutorial panel"
summary: "A Tutorial button opens a panel that shows the current step, its state, and the controls."
status: "active"
version: "0.17.0"
---
# Requirement: REQ-003 - Tutorial panel

**Feature:** 0000026-tutorial-engine
**Source:** US-003
**Priority:** must-have

## User Story

As a collaborator, I open, follow, and close the tutorial by mouse or keyboard, so that every person can use it.

## Functional Requirements
- Component: canvas-web, `src/TutorialPanel.tsx`, placed in the `CanvasPage` header.
- A **Tutorial** button with `aria-expanded` opens and closes the panel. The panel uses `usePanelFocus`, so Escape closes it.
- The panel heading reads "Tutorial". The panel shows "Step {n} of {total}", the step title, and the body.
- A checked step shows "Not done yet" or "Step complete" as text with an icon, never colour alone.
- **Next** stays disabled until a checked step completes. On the welcome step it reads **Start**. On the last step it reads **Finish** and closes the panel.
- **Back** goes to the earlier step. **Skip step** moves on without the check. **Restart** returns to step 1.
- Each move to a step takes a new start snapshot.
- A polite live region announces "Step complete: {title}" once per completion.
- A viewer sees the steps and the note "You can only view this canvas. Open a new canvas to do the steps." with a link to `/`. The controls stay usable.
- The panel re-checks on each change to the `stickies` map or the phase.

## Acceptance Criteria
- [ ] AC-1: The panel opens at the first step
  - Given a canvas with no saved progress
  - When the person presses **Tutorial**
  - Then the panel shows "Step 1 of 6" and the welcome title, and focus moves to the heading
- [ ] AC-2: A step completes from a canvas change
  - Given the panel at `first-event`
  - When a domain event joins the document
  - Then the panel shows "Step complete", the panel enables **Next**, and the live region announces it
  - And the step does not complete for a sticky that existed before the step began
- [ ] AC-3: Two browsers share the canvas work
  - Given two browsers signed in on one canvas, the first with the tutorial open
  - When the first browser follows every step to the end
  - Then the second browser lists the five domain events, and axe-core finds no serious or critical issue with the panel open

## Dependencies
- REQ-001: the engine
- REQ-002: the steps
- REQ-004: saved progress

## Input Validation

- [ ] Input source: the session Yjs document
- [ ] Allowed character pattern: not applicable, the panel renders fixed text
- [ ] maximum length: not applicable
- [ ] Failure behaviour: not applicable
- [ ] Logging policy: raw value not logged
