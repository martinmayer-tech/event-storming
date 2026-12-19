---
title: "ADR 0150: Awareness message limits"
summary: "The server relays one heartbeat number for each connection and drops all other awareness state."
status: "proposed"
component: "sync-server"
version: "0.1.0"
---
# ADR-0150 - Awareness message limits

**Feature:** 0000134-awareness-message-limits
**Decided by:** agent
**Date:** 2026-12-19T20:14:53Z

## Context

Hocuspocus relays awareness state to every connection on a canvas. The server checked neither its shape nor its sender. The browser uses awareness for its heartbeat only (ADR-0016).

## Decision

- A `beforeHandleAwareness` hook keeps the `heartbeat` number of a state and drops every other field.
- A connection speaks for the first client id it sends. If another person holds that id, the server drops the state.
- The same person may reuse an id, because a reconnect can overlap the old connection.
- Each connection may send 20 awareness updates in 10 s. The server drops the rest. It logs `awareness-dropped` at most once in 10 s for each connection.
- The hook never closes the connection.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Close the connection on a bad update | A clear signal | A harmless client with extra fields would reconnect in a loop | Dropping is enough |
| Turn awareness off and answer a stateless ping | No relay at all | Needs a new client and breaks old pages | More change for the same gain |
| Cap the size only | Small change | Forged client ids would still pass | It leaves half of the fault |

## Consequences

**Positive:**
- One member can no longer flood or forge the awareness state of a canvas.

**Negative:**
- A future cursor feature must extend the hook.
