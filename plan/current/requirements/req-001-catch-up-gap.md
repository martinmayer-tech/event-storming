---
title: "Requirement: REQ-001 - Catch-up gap"
summary: "The History catch-up leaves no entry from an outage out of reach."
status: "active"
version: "0.24.27"
---
# Requirement: REQ-001 - Catch-up gap

**Feature:** 0000079-history-catch-up-gap
**Source:** US-001
**Priority:** must-have

## User Story

As a facilitator back from a long outage, I can reach every History entry from the outage.

## Functional Requirements
- Component: canvas-web (ADR-0095).
- The catch-up pages back with `before` until a page reaches the newest shown row, for at most 4 pages.
- If no page reaches it, the panel replaces the older rows with the pages and sets the **Load older** cursor from the last page.

## Acceptance Criteria
- [ ] AC-1: A gap under 4 pages
  - Given the panel shows 3 entries
  - When 60 entries land during an outage, and the link returns
  - Then the panel shows all 63 entries
- [ ] AC-2: A gap over 4 pages
  - Given the panel shows 3 entries
  - When 250 entries land during an outage, and the link returns
  - Then the panel shows the newest 200 entries with **Load older**
  - And **Load older** reads the next older page
- [ ] AC-3: An empty panel
  - Given the panel shows no entry
  - When 60 entries land during an outage, and the link returns
  - Then the panel reads one page and shows 50 entries with **Load older**

## Dependencies
- None

## Input Validation

- [ ] Input source: the history route
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: a failed page keeps the shown rows
- [ ] Logging policy: unchanged
