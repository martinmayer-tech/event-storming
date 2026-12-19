---
title: "Requirement: REQ-001 - Awareness message limits"
summary: "The server relays only the small heartbeat state, at a limited rate per connection."
status: "active"
version: "0.24.86"
---
# Requirement: REQ-001 - Awareness message limits

**Feature:** 0000134-awareness-message-limits
**Source:** US-001
**Priority:** must-have

## User Story

As a facilitator, I want one member's client to stay harmless, so that it cannot flood or disturb the others.

## Functional Requirements
- Component: sync-server (ADR-0150).
- The server keeps the `heartbeat` number of a state and drops every other field.
- Each connection speaks for one client id. It cannot take an id that a connection of another person holds.
- Each connection may send 20 awareness updates in 10 s. The server drops the rest in silence.

## Acceptance Criteria
- [ ] AC-1: Small state
  - Given a member that writes a large field and a heartbeat
  - When the server relays the state
  - Then peers get the `heartbeat` number and no other field
- [ ] AC-2: Own client id
  - Given a member that sends state or a removal for other client ids
  - When the server handles the message
  - Then peers see no forged client, and the real states stay
- [ ] AC-3: Rate limit
  - Given a member that sends 200 updates at once
  - When the server handles them
  - Then peers get at most 20 of them, and the log holds one `awareness-dropped` line
  - And a heartbeat after the window gets its echo

## Dependencies
- ADR-0016, ADR-0023

## Input Validation

- [ ] Input source: awareness updates over the WebSocket
- [ ] Allowed character pattern: a finite number in `heartbeat`
- [ ] maximum length: one state for each connection
- [ ] Failure behaviour: the server drops the excess and keeps the connection open
- [ ] Logging policy: one line for each flood, with the canvas id and no state
