---
title: "Requirement: REQ-001 - Offline diff sync"
summary: "An offline diff up to 16 MiB reaches the server on reconnect."
status: "active"
version: "0.18.10"
---
# Requirement: REQ-001 - Offline diff sync

**Feature:** 0000071-offline-diff-sync
**Source:** US-001
**Priority:** must-have

## User Story

As a facilitator, my offline import reaches the server when the link returns.

## Functional Requirements
- Component: sync-server (ADR-0087).
- The Yjs WebSocket accepts a message of up to 16 MiB.
- A larger message still closes the socket with 1009.
- The event stream keeps its 1 MiB cap.

## Acceptance Criteria
- [ ] AC-1: An offline import syncs
  - Given a provider that synced, then went offline
  - When it imports 3,000 stickies of 300 euro signs each and reconnects
  - Then a second provider lists 3,000 stickies
  - And the first provider has no unsynced changes
- [ ] AC-2: A frame over the cap still closes
  - Given a raw WebSocket on the Yjs endpoint
  - When it sends one frame of 16 MiB plus one byte
  - Then the server closes the socket with 1009

## Dependencies
- None

## Input Validation

- [ ] Input source: the Yjs WebSocket
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: 16 MiB per message
- [ ] Failure behaviour: close with 1009
- [ ] Logging policy: unchanged
