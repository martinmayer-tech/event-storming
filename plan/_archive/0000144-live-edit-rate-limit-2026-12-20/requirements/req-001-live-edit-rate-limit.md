---
title: "Requirement: REQ-001 - Limit on live edits"
summary: "One fast sender cannot slow a canvas for others."
status: "active"
version: "0.24.96"
---
# Requirement: REQ-001 - Limit on live edits

**Feature:** 0000144-live-edit-rate-limit
**Source:** US-001
**Priority:** must-have

## User Story

As a canvas member, I want one fast sender to slow down, so that my own edits stay quick.

## Functional Requirements
- The server allows 200 messages and 4 MiB a second for each person or agent, with a burst of 1,000 messages or 16 MiB.
- A message past the pace waits, and the server reads no more from that socket.
- The edits that wait when access ends never land.

## Acceptance Criteria
- [ ] AC-1: the server slows a flood and loses nothing
  - Given a person who sends 2,000 moves at once
  - When the server reads them
  - Then 1,000 run at once, the rest run at 200 a second, and every copy ends the same
- [ ] AC-2: others stay fast
  - Given that flood on one canvas
  - When another person edits
  - Then their edit reaches the other browser within 500 ms at p95
- [ ] AC-3: a flood holds no memory and no lock
  - Given a flood that waits
  - When the server stops, the person leaves, or the owner removes them
  - Then the socket stays paused, a stop takes under 5 s, and the edits of a removed member never land

## Dependencies
- ADR-0020, ADR-0087, ADR-0150, ADR-0151

## Input Validation

- [ ] Input source: a live message
- [ ] Allowed character pattern: bytes
- [ ] maximum length: up to 16 MiB
- [ ] Failure behaviour: none
- [ ] Logging policy: a wait
