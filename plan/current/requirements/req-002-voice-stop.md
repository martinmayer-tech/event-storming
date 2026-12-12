---
title: "Requirement: REQ-002 - Voice ends when the session stops"
summary: "A stopped session ends voice, closes the microphone, and shows Voice is unavailable."
status: "active"
version: "0.24.8"
---
# Requirement: REQ-002 - Voice ends when the session stops

**Feature:** 0000053-voice-rejoin-after-reconnect
**Source:** US-002
**Priority:** must-have

## User Story

As a person in voice whose session stops, I see that voice ended, so my microphone never stays open for nobody.

## Functional Requirements
- Component: canvas-web.
- A `stopped` status tears voice down. Every link closes, every track stops, and the timers end.
- The state turns to the `unavailable` error, which the panel shows as "Voice is unavailable".
- A later **Join voice** on a stopped session shows the same error and opens no microphone.

## Acceptance Criteria
- [ ] AC-1: A stop ends voice
  - Given a joined manager with an open microphone
  - When the status turns `stopped`
  - Then each track stops, each link closes, and the state reads the `unavailable` error

## Dependencies
- REQ-001, for the transport status hook

## Input Validation

- [ ] Input source: the session status
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: not applicable
- [ ] Logging policy: unchanged
