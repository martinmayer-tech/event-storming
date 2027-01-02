---
title: "Requirement: REQ-001 - Zoom to fit"
summary: "Zoom to fit shows every sticky, item, and frame, or the selection, with a button or a key."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-001 - Zoom to fit

**Feature:** 0000241-minimap-and-zoom-to-fit
**Source:** US-002
**Priority:** must-have

## User Story

As a participant, I zoom to fit the whole board or my selection with a button or a key, so that I see what matters.

## Functional Requirements
- The Zoom to fit button and Shift+1 show the box of every sticky, item, and frame, at 100% at most.
- Shift+2 shows the box of the selected stickies, items, or connector ends.
- An empty board goes back to the home view.

## Acceptance Criteria
- [ ] AC-1: fit takes items
  - Given a sticky at 0, 0 and a shape at 3000, 2000
  - When a person presses Zoom to fit
  - Then both show inside the area the chrome leaves clear
- [ ] AC-2: fit the selection
  - Given one selected shape far from the view
  - When the person presses Shift+2
  - Then the view centres on the shape at 100% at most
- [ ] AC-3: keys stay out of fields
  - Given focus in a text field
  - When the person types Shift+1
  - Then the view stays as it was

## Dependencies
- ADR-0183, ADR-0247

## Input Validation

- [ ] Input source: key presses and a button
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: nothing to fit keeps or resets the view
- [ ] Logging policy: none
