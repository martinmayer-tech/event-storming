---
title: "Requirement: REQ-001 - Share panel fresh list"
summary: "The Share panel shows only the latest access list, and never an old list or a late answer."
status: "active"
version: "0.24.3"
---
# Requirement: REQ-001 - Share panel fresh list

**Feature:** 0000045-share-panel-fresh-list
**Source:** US-001
**Priority:** must-have

## User Story

As an owner, I see only the current access list in the Share panel, so I never act on stale access.

## Functional Requirements
- Component: canvas-web.
- Opening the Share panel clears the access list. The panel shows "Loading members" until the fresh list or an error arrives (ADR-0061).
- Each access request takes a generation number. A close, an open, or a newer request makes an older answer stale.
- A stale answer sets neither the list nor the error.

## Acceptance Criteria
- [ ] AC-1: A reopen never shows the old list
  - Given an owner who saw a member list, closed the panel, and another owner removed that member
  - When the owner opens the panel again
  - Then the panel shows "Loading members" and no **Remove** button until the fresh list arrives
  - And the fresh list holds no removed member
  - But a failed load shows the error with no list
- [ ] AC-2: A late answer never replaces a newer one
  - Given two access requests in flight, the older one slower
  - When the older answer arrives last
  - Then the panel keeps the newer list

## Dependencies
- None

## Input Validation

- [ ] Input source: the access route
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: a failed load shows the error and no list
- [ ] Logging policy: raw value not logged
