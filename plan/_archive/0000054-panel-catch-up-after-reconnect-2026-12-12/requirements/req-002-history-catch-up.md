---
title: "Requirement: REQ-002 - History catch-up after reconnect"
summary: "An open History panel lists the newest page once the canvas link returns, and adds the rows it lacks."
status: "active"
version: "0.24.9"
---
# Requirement: REQ-002 - History catch-up after reconnect

**Feature:** 0000054-panel-catch-up-after-reconnect
**Source:** US-002
**Priority:** must-have

## User Story

As a member with the History panel open, I see changes made while my link was down, so the panel stays a true record.

## Functional Requirements
- Component: canvas-web.
- `HistoryPanel` takes an optional `onStatus`, which `CanvasPage` fills from `session.onStatus` (ADR-0070).
- While the panel is open, a change of status to `connected` lists the newest history page.
- The panel adds each entry it lacks, newest first. A known `id` keeps its row, and **Load older** keeps its cursor.

## Acceptance Criteria
- [ ] AC-1: The open panel catches up
  - Given an open History panel that shows one entry
  - When the status returns to `connected` and the newest page holds a new entry
  - Then the panel shows the new entry above the known one
  - But a known entry shows once

## Dependencies
- REQ-001, for the shared status wiring

## Input Validation

- [ ] Input source: the history list route
- [ ] Allowed character pattern: unchanged, as `isHistoryEntry` checks
- [ ] maximum length: unchanged
- [ ] Failure behaviour: a failed catch-up leaves the shown rows as they are
- [ ] Logging policy: unchanged
