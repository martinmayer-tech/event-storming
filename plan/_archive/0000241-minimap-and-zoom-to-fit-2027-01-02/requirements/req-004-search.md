---
title: "Requirement: REQ-004 - Search across the board"
summary: "One search reads stickies, notes, items, frames, lanes, connector labels, and tags, and the page steps through the matches."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-004 - Search across the board

**Feature:** 0000243-board-search
**Source:** US-004
**Priority:** must-have

## User Story

As a participant, I search the text on the board and step through the matches, so that I find anything fast.

## Functional Requirements
- Ctrl+F, Cmd+F, or **Find** in the top bar opens the Find panel.
- The search ignores case and accents. It reads the sources of ADR-0249, in reading order.
- Enter goes to the next match and Shift+Enter to the one before. The view shows the match and marks it.
- The panel reads "3 of 7" and names the match. Escape closes it.

## Acceptance Criteria
- [ ] AC-1: find across kinds
  - Given a sticky "Order placed", a shape "order form", and a frame "Ordering"
  - When a person searches "order"
  - Then three matches show, top to bottom
- [ ] AC-2: step
  - Given three matches
  - When the person presses Enter twice
  - Then the view shows the third and the panel reads "3 of 3"
- [ ] AC-3: accents
  - Given a sticky "Café opened"
  - When the person searches "cafe"
  - Then it matches

## Dependencies
- ADR-0249

## Input Validation

- [ ] Input source: the search field and the query of the search route
- [ ] Allowed character pattern: any text
- [ ] maximum length: 200 characters
- [ ] Failure behaviour: a longer query gets 400 from the route, and the field caps its length
- [ ] Logging policy: no log holds the query
