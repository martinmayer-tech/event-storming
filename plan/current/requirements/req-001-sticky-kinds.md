---
title: "Requirement: REQ-001 - Sticky kinds"
summary: "The kind field on each sticky, with the update and delete operations of board-model."
status: "active"
version: "0.2.0"
---
# Requirement: REQ-001 - Sticky kinds

**Feature:** 0000002-eventstorming-stickies
**Source:** US-001
**Priority:** must-have

## User Story

As a developer, I set the kind, text, and position of a sticky or delete it, so that every client holds one map.

## Functional Requirements
- `STICKY_KINDS` lists the eight kind ids in legend order: `domain-event`, `command`, `actor`, `policy`, `read-model`, `external-system`, `aggregate`, and `hotspot` (ADR-0006).
- Each sticky holds `kind` beside `id`, `text`, `x`, `y`, and `createdAt` (ADR-0007).
- `addSticky(doc, input)` takes an optional `kind`. With no kind, it writes `domain-event`.
- `listStickies(doc)` returns `domain-event` for a sticky that has no `kind` field.
- `updateSticky(doc, id, patch)` takes a patch of `text`, `kind`, `x`, and `y`, each optional. It writes only the fields whose value changes, in one transaction. It returns `true` for a known id. It returns `false` for an unknown id and writes nothing.
- `deleteSticky(doc, id)` removes the sticky and returns `true`. It returns `false` for an unknown id.
- `addSticky` and `updateSticky` throw a `RangeError` and write nothing for an unknown kind, text over 500 characters, or a coordinate that is not finite.
- A delete and a concurrent update of one sticky converge on the delete in every document.

## Acceptance Criteria
- [ ] AC-1: Kind on add, with a default for old stickies
  - Given a document that holds one sticky with no `kind` field
  - When the caller adds "Place order" with the kind `command` and lists the stickies
  - Then the old sticky reads `domain-event`
  - And "Place order" reads `command`
- [ ] AC-2: Update writes only the changed fields
  - Given a document with the sticky "Order placed" at (10, 20)
  - When the caller updates it with the kind `policy` and x 50
  - Then the list shows "Order placed" as `policy` at (50, 20)
  - And an update with the kind "note" throws a `RangeError` and writes nothing
- [ ] AC-3: Delete wins over a concurrent edit
  - Given two documents that share the sticky "Order placed"
  - When document A deletes it, document B updates its text, and each applies the other's updates
  - Then both documents list `[]`
  - And `updateSticky` and `deleteSticky` return `false` for that id

## Dependencies
- None

## Input Validation

- [ ] Input source: sticky kind, text, and coordinates from the canvas page and from remote Yjs updates
- [ ] Allowed character pattern: `kind` matches one of the eight ids in `STICKY_KINDS`. Text takes any Unicode and renders as text only.
- [ ] maximum length: 500 characters of text. `addSticky` and `updateSticky` throw a `RangeError` beyond this limit.
- [ ] Failure behaviour: throw a `RangeError` and write nothing
- [ ] Logging policy: raw value not logged
