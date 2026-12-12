---
title: "Requirement: REQ-001 - Chat store pruning"
summary: "The chat store drops expired canvases and idle senders, and keeps reader cursors valid."
status: "active"
version: "0.18.2"
---
# Requirement: REQ-001 - Chat store pruning

**Feature:** 0000040-chat-store-pruning
**Source:** US-001
**Priority:** must-have

## User Story

As an operator, I see the chat store shrink once messages expire. A long-running server then keeps steady memory.

## Functional Requirements
- Component: sync-server.
- The send limit uses `createRateLimiter` (ADR-0049), with one key per canvas and actor. The limit stays 10 sends in 10 s.
- At most once per `CHAT_SWEEP_MS` (60 s), an `add` or a `list` sweeps every canvas. It prunes messages older than 24 h and drops a canvas with no message left.
- A store-wide sequence floor keeps the highest `lastSeq` of a dropped canvas. A new canvas entry starts at the floor.
- `list` on a canvas with no entry answers the floor as its cursor.
- `size()` reports the canvas count and the sender count.

## Acceptance Criteria
- [ ] AC-1: Expired canvases leave the store
  - Given 1,000 canvases that each got one message
  - When 24 h and one sweep interval pass, and any canvas gets a call
  - Then the store holds no canvas
- [ ] AC-2: Idle senders leave the store
  - Given senders on several canvases
  - When a send window and one sweep pass
  - Then the store holds only the senders of the latest window, and the limit of 10 still holds
- [ ] AC-3: A reader cursor survives a drop
  - Given a reader at cursor N on a canvas the sweep dropped
  - When a new message arrives on that canvas
  - Then `list` with `after` N returns the new message, with a `seq` above N

## Dependencies
- None

## Input Validation

- [ ] Input source: unchanged
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: unchanged
- [ ] Logging policy: raw value not logged
