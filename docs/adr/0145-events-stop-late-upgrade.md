---
title: "ADR 0145: Events stop with a late upgrade"
summary: "The event stream route refuses an upgrade whose auth resolves after stop starts."
status: "accepted"
component: "sync-server"
version: "0.1.0"
---
# ADR-0145 - Events stop with a late upgrade

**Feature:** 0000130-events-stop-late-upgrade
**Decided by:** agent
**Date:** 2026-12-18T01:32:59Z

## Context

`handleUpgrade` checks `stopped` before it awaits `admit`. An upgrade whose auth resolves after `stop()` starts opens a stream that `stop()` never closes. With another stream open, `stop()` never resolves.

## Decision

- `handleUpgrade` checks `stopped` again after the `admit` await. If the server is stopping, it destroys the socket.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Answer 503 | The client gets a reason | The socket may already be gone | A stopping server owes no answer, as the first check shows |
| Close streams that open after stop | Covers every path | The client gets a snapshot first | Refusal is cheaper and clearer |

## Consequences

**Positive:**
- A graceful shutdown ends.

**Negative:**
- None.
