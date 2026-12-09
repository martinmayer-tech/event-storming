---
title: "Requirement: REQ-004 - Two-client sync"
summary: "Two browsers on one canvas see each other's stickies."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-004 - Two-client sync

**Feature:** 0000001-walking-skeleton
**Source:** US-004
**Priority:** must-have

## User Story

As a facilitator, I see a sticky that a collaborator adds, so that we work on one shared map.

## Functional Requirements
- A Playwright suite in `src/e2e` starts the sync server and the web page.
- The suite opens two browser contexts on one canvas id.

## Acceptance Criteria
- [ ] AC-1: Sticky reaches the second client
  - Given two browser contexts on canvas "e2e-{random}"
  - When context A adds the sticky "Order placed"
  - Then context B lists "Order placed" within 1 s
- [ ] AC-2: Both directions
  - Given the same two contexts
  - When context B adds "Payment taken"
  - Then context A lists both stickies

## Dependencies
- REQ-002, REQ-003
