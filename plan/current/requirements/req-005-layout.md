---
title: "Requirement: REQ-005 - Align, distribute, and tidy"
summary: "An Arrange menu aligns, spreads, or tidies a sticky or an item selection in one undo step."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-005 - Align, distribute, and tidy

**Feature:** 0000240-align-distribute-tidy
**Source:** US-005
**Priority:** must-have

## User Story

As a participant, I align, distribute, or tidy a selection, so that a messy group turns neat in one step.

## Functional Requirements
- `layoutBoxes` applies the nine actions of ADR-0246.
- The selection bar, for two or more stickies, and the item toolbar, for two or more items, offer an **Arrange** menu.
- Each action is one undo step. A locked item stays in place.

## Acceptance Criteria
- [ ] AC-1: align left
  - Given three shapes at x 100, 160, and 240
  - When a person picks Align left
  - Then all three sit at x 100
- [ ] AC-2: distribute
  - Given three stickies at x 0, 50, and 400 of equal width
  - When a person picks Distribute horizontally
  - Then the middle sticky sits halfway between the gaps
- [ ] AC-3: tidy and undo
  - Given five scattered items
  - When a person picks Tidy and then Undo
  - Then the items sit on a grid, then return to their places

## Dependencies
- ADR-0189, ADR-0246

## Input Validation

- [ ] Input source: the page selection
- [ ] Allowed character pattern: the fixed action names
- [ ] maximum length: not applicable
- [ ] Failure behaviour: fewer boxes than an action needs leaves the board as it was
- [ ] Logging policy: none
