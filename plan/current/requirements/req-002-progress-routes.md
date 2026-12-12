---
title: "Requirement: REQ-002 - Progress routes"
summary: "The sync server stores one progress record per subject and canvas behind two routes for canvas members."
status: "active"
version: "0.23.0"
---
# Requirement: REQ-002 - Progress routes

**Feature:** 0000032-tutorial-progress-sync
**Source:** US-002
**Priority:** must-have

## User Story

As a canvas member, I read and write only my own progress record, so that no one else sees or changes it.

## Functional Requirements
- Component: sync-server.
- Migration 005 adds `tutorial_progress`: `canvas_id`, `subject`, `record` jsonb, and `updated_at`. The key is canvas and subject. Deleting the canvas deletes its rows.
- `GET /tutorial-progress` answers 200 with the caller's record, or 204 with none.
- `PUT /tutorial-progress` stores the body as the caller's record and answers 204.
- The subject comes from the verified token only.
- Both routes need canvas membership, any role. An agent gets 403 `forbidden`.
- A body that fails the record check gets 400 `invalid-body`. A body over 256 KiB gets 413 `body-too-large`.
- A memory store serves the memory storage mode, and a Postgres store serves the database mode.

## Acceptance Criteria
- [ ] AC-1: A record round-trips per subject
  - Given two members of one canvas
  - When each `PUT`s a record and then calls `GET`
  - Then each gets only their own record, and a member with no record gets 204
- [ ] AC-2: Refusals
  - Given an agent token, a non-member, a bad record, and a 300 KiB body
  - When each calls the routes
  - Then they get 403, 403, 400, and 413, and no row changes
- [ ] AC-3: Postgres store
  - Given the Postgres store after migration 005
  - When a record goes in twice for one subject and canvas, and the canvas goes away
  - Then the second write replaces the first, and the delete removes the row

## Dependencies
- None

## Input Validation

- [ ] Input source: the `PUT` body from any canvas member
- [ ] Allowed character pattern:
  - version 3 and a step id of 1 to 64 characters
  - a snapshot object with a phase string and a stickies array
  - at most 3 event strings of at most 32 characters
  - a boolean heard
- [ ] maximum length: 256 KiB
- [ ] Failure behaviour: 400 `invalid-body` or 413 `body-too-large`, with no write
- [ ] Logging policy: raw value not logged
