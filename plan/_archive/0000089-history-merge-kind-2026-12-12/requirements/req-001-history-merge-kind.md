---
title: "Requirement: REQ-001 - History merge kind"
summary: "A merged history entry takes the later sticky kind."
status: "active"
version: "0.18.17"
---
# Requirement: REQ-001 - History merge kind

**Feature:** 0000089-history-merge-kind
**Source:** US-001
**Priority:** must-have

## User Story

As a canvas member reading history, I see the kind a sticky took in the latest merged change.

## Functional Requirements
- Component: sync-server (ADR-0105).
- `mergeLatest` takes one change with the time, kind, and excerpt.
- Both history stores set all three on the merged entry.

## Acceptance Criteria
- [ ] AC-1: Recorder merge
  - Given a sticky that an actor adds as `domain-event`
  - When the same actor changes it to `command` within 5 s
  - Then the one history entry holds the kind `command` and the new excerpt
- [ ] AC-2: Store merge
  - Given an entry with the kind `command` in the memory store or the PostgreSQL store
  - When `mergeLatest` runs with the kind `policy`
  - Then the store returns and pages the entry with the kind `policy`

## Dependencies
- None

## Input Validation

- [ ] Input source: the recorder, from the live document
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: unchanged. A failed write logs `history-write-failed`.
- [ ] Logging policy: unchanged
