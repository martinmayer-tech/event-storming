---
title: "Requirement: REQ-001 - Stream empty note"
summary: "Stream events omit an empty note, as the sticky routes and export do."
status: "active"
version: "0.18.15"
---
# Requirement: REQ-001 - Stream empty note

**Feature:** 0000086-stream-empty-note
**Source:** US-001
**Priority:** must-have

## User Story

As an agent reading the event stream, I get each added sticky in the same shape as `GET /stickies`.

## Functional Requirements
- Component: sync-server (ADR-0102).
- The event stream `readSticky` drops an empty or non-string note, as board-model `readSticky` does.
- A cleared note in `sticky.updated` still reads as `""`.

## Acceptance Criteria
- [ ] AC-1: Empty note
  - Given a Yjs writer that adds a sticky map with `note: ""`
  - When the stream sends `sticky.added`
  - Then its sticky holds no `note` key and equals the sticky from `GET /stickies/{id}`
- [ ] AC-2: Real note
  - Given a sticky added with a non-empty note
  - When the stream sends `sticky.added`
  - Then its sticky holds that note

## Dependencies
- None

## Input Validation

- [ ] Input source: the live canvas document
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: the event omits the note
- [ ] Logging policy: unchanged
