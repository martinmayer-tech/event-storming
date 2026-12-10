---
title: "Requirement: REQ-003 - Panel focus"
summary: "Share, History, and Pain points move focus to their heading on open, and Escape closes them and the edit form with focus back on the toggle."
status: "active"
version: "0.11.0"
---
# Requirement: REQ-003 - Panel focus

**Feature:** 0000011-accessibility
**Source:** US-003
**Priority:** must-have

## User Story

As a keyboard user, I open a panel and land inside it, and Escape closes it and returns me to its toggle.

## Functional Requirements
- Components: canvas-web for the three panels and the edit form.
- Each panel holds an `h2` heading with `tabIndex={-1}`, which labels the panel.
  - Share gains the heading "Sharing". Pain points gains the heading "Pain points". History keeps "History".
- Opening a panel from its toggle moves focus to the panel heading.
- Escape on any element inside an open panel closes it and moves focus to its toggle.
  - The toggle's `aria-expanded` turns `false`.
  - Escape outside every panel changes no panel.
- Escape inside the sticky edit form acts as "Cancel".
  - The form closes without a write, and focus returns to the sticky's "Edit" button, as "Cancel" does today.
- Test: Vitest unit tests in `src/canvas-web/test/panel-focus.test.tsx`, plus the existing `share-panel.test.tsx`, `history-panel.test.tsx`, `pain-points-panel.test.tsx`, and `edit-move-delete.test.tsx`.

## Acceptance Criteria
- [ ] AC-1: Opening a panel moves focus to its heading
  - Given an owner on a canvas with every panel closed
  - When the owner presses Enter on "Share", "History", and "Pain points" in turn
  - Then focus lands on the headings "Sharing", "History", and "Pain points" in turn
- [ ] AC-2: Escape closes a panel and returns focus
  - Given the "Pain points" panel open with focus on a hotspot button inside it
  - When the person presses Escape
  - Then the panel leaves the page, and focus lands on the "Pain points" toggle
  - And the toggle's `aria-expanded` reads `false`, and the same holds for Share and History
- [ ] AC-3: Escape cancels the edit form
  - Given the edit form of "Domain event: Order placed" open, with its text changed to "Order sent"
  - When the editor presses Escape in the text field
  - Then the form closes, the sticky text still reads "Order placed", and focus lands on "Edit Domain event: Order placed"

## Dependencies
- `SharePanel.tsx`: the Share panel and its toggle
- 0000009-presence-history: the History panel
- 0000010-pain-points-tech-notes: the Pain points panel and the technology note in the edit form
- ADR-0025: keyboard access and kind shapes
