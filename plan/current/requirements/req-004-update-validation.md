---
title: "Requirement: REQ-004 - Update validation"
summary: "The server checks every Yjs update and every REST write against the ADR-0003 schema on a shadow document, and refuses a bad update before the live document changes."
status: "active"
version: "0.7.0"
---
# Requirement: REQ-004 - Update validation

**Feature:** 0000007-agent-api
**Source:** US-004
**Priority:** must-have

## User Story

As a canvas member, I trust that every stored sticky meets the schema, whoever wrote it, so that bad data never reaches my canvas.

## Functional Requirements
- Components: board-model for the shared check of a changed sticky. sync-server for the shadow document and the hooks. canvas-web for the final refusal.
- The `beforeSync` hook runs the check on every SyncStep2 and Update message from every connection.
- Each loaded canvas keeps a shadow document that mirrors the live one. The shadow calls `getMap("stickies")` before it applies any update.
- The check applies the candidate update to the shadow first. It then reads only the keys that the update changed.
- The rules for a changed key:
  - The root holds only the `stickies` map.
  - Each value is a `Y.Map` whose `id` equals its key, and the key is a UUID.
  - `kind` is one of the eight `STICKY_KINDS`. A sticky with no `kind` reads as `domain-event` (ADR-0007).
  - `text` is a string of at most 500 characters.
  - `x` and `y` are finite numbers.
  - `createdAt` is a finite number of 0 or more.
- A deleted sticky passes the check.
- On a refusal, the hook throws an object. The live document stays unchanged and no other client receives the update.
- The sender gets a document close with reason `invalid-update`. The server rebuilds the shadow from the live document.
- canvas-web treats `invalid-update` as final. It stops the provider and shows a reload prompt.
- Each REST write from REQ-002 runs the same check before its direct connection applies it.
- The server logs one line per refusal with the canvas id and the reason.
- The check adds less than 5 ms p95 per update on a canvas of 2,000 stickies.
- A canvas stored before this row still loads, even with old data that fails the rules. Only changed keys face the check.
- `addSticky` writes the whole sticky map in one transaction. The docs state that a client must do the same.
- Test: Vitest unit tests in board-model cover each rule. Vitest integration tests in sync-server send forged updates through a Node provider. A Vitest benchmark measures the cost.

## Acceptance Criteria
- [ ] AC-1: A forged Yjs update never reaches the canvas
  - Given two connected clients on one canvas, one of them forged
  - When the forged client sends five updates, one at a time
  - And they hold text of 600 characters, an `x` of `Infinity`, an unknown kind, an extra root map, and a deleted `text` field
  - Then the server refuses each update and closes the forged document with reason `invalid-update`
  - And the live document, the stored document, and the other client's `listStickies` output stay unchanged
  - And an offline edit of 600 characters sent in SyncStep2 gets the same refusal
- [ ] AC-2: The browser treats a refusal as final
  - Given a browser page that receives a document close with reason `invalid-update`
  - When the close arrives
  - Then the page shows a reload prompt
  - And the provider sends no further sync message
- [ ] AC-3: The check is fast and spares old data
  - Given a canvas of 2,000 stickies, one of which holds text of 600 characters stored before this row
  - When the canvas loads and a client sends 200 valid updates to other stickies
  - Then the canvas loads and every update applies
  - And the check takes less than 5 ms at p95 per update

## Dependencies
- ADR-0003: the canvas document schema
- ADR-0007: a sticky with no kind field
- REQ-002: the REST writes that run the same check
- Hocuspocus 4.10: the `beforeSync` hook and direct connections

## Input Validation

- [ ] Input source: Yjs SyncStep2 and Update messages from any connection, and REST write bodies
- [ ] Allowed character pattern: sticky key a UUID. Kind one of the eight `STICKY_KINDS`. Text any string.
- [ ] maximum length: text 500 characters, Yjs message 1 MiB
- [ ] Failure behaviour: refuse the update and close the document with reason `invalid-update`. A REST write gets 400 `invalid-sticky`.
- [ ] Logging policy: one line per refusal with the canvas id and the rule that failed. It never shows sticky text.
