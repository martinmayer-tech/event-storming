---
title: "Requirement: REQ-001 - Voice rejoin after reconnect"
summary: "The voice manager joins again once the canvas link returns, and relinks from a fresh roster."
status: "active"
version: "0.24.8"
---
# Requirement: REQ-001 - Voice rejoin after reconnect

**Feature:** 0000053-voice-rejoin-after-reconnect
**Source:** US-001
**Priority:** must-have

## User Story

As a person in voice, I stay in voice after the link reconnects, so a token renewal never cuts a conversation for good.

## Functional Requirements
- Component: canvas-web.
- `VoiceTransport` gains an optional `onStatus`, which `CanvasPage` fills from `session.onStatus` (ADR-0069).
- While joined, a change of status back to `connected` sends `voice-join` with the current view centre.
- A roster whose `self` differs from the last one closes every link before the manager relinks.

## Acceptance Criteria
- [ ] AC-1: The manager joins again after a reconnect
  - Given a joined manager
  - When the status goes to `reconnecting`, then back to `connected`
  - Then the manager sends `voice-join` with its view centre
- [ ] AC-2: A new peer id rebuilds the links
  - Given a joined manager with a link to a near peer
  - When a roster arrives with a new `self`
  - Then the manager closes the old link and opens a new one
  - But a roster with the same `self` keeps the link

## Dependencies
- None

## Input Validation

- [ ] Input source: the session status and the server roster
- [ ] Allowed character pattern: unchanged, as `parseStatelessMessage` sets
- [ ] maximum length: unchanged
- [ ] Failure behaviour: an unknown status changes nothing
- [ ] Logging policy: unchanged
