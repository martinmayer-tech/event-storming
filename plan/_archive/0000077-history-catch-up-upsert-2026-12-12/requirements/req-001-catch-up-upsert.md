---
title: "Requirement: REQ-001 - Catch-up upsert"
summary: "The History catch-up replaces known rows with the server version."
status: "active"
version: "0.24.26"
---
# Requirement: REQ-001 - Catch-up upsert

**Feature:** 0000077-history-catch-up-upsert
**Source:** US-001
**Priority:** must-have

## User Story

As a facilitator back from an outage, each History row shows the server's current text.

## Functional Requirements
- Component: canvas-web (ADR-0093).
- The catch-up replaces each known row that the newest page holds with the page's version.
- It adds each missed row, and orders all rows by id, newest first.

## Acceptance Criteria
- [ ] AC-1: A merged entry shows its current text
  - Given the panel shows entry 6 as "Order pl"
  - When the server merged later edits into entry 6 during an outage, and the link returns
  - Then the row for entry 6 reads "Order placed and paid"
- [ ] AC-2: Rows keep id order
  - Given a catch-up page whose newer id holds an earlier time
  - When the panel merges the page
  - Then the rows follow id order, newest first

## Dependencies
- None

## Input Validation

- [ ] Input source: the history route
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: unchanged, a failed catch-up keeps the rows
- [ ] Logging policy: unchanged
