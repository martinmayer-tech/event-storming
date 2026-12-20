---
title: "ADR 0161: Pace of live messages"
summary: "The server slows a sender of too many live messages and drops none of them."
status: "proposed"
component: "sync-server"
version: "0.1.0"
---
# ADR-0161 - Pace of live messages

**Feature:** 0000144-live-edit-rate-limit
**Decided by:** agent
**Date:** 2026-12-20T04:51:59Z

## Context

REST calls have a limit, and Yjs edits had none. One editor could send edits as fast as the network allows, and the server checked, merged, and relayed each one. Each Yjs update builds on the one before it, so a dropped update leaves the copies of a canvas different.

## Decision

- Each signed-in person or agent may send 200 live messages and 4 MiB a second, across all connections. After a quiet time, 1,000 messages or 16 MiB pass at once.
- A message past the pace waits for its turn. The server drops none, and the connection stays open.
- While a sender waits, the server stops reading its socket. The rest of a flood stays with the sender.
- A request for the whole canvas counts as 10 messages, because its answer holds the canvas.
- A close ends every wait at once, and messages that arrived still run. After a change of access, the server drops them.
- The server logs `messages-slowed` with the canvas and the subject, at most once in 10 s for each connection.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Drop messages past a limit | Little work for the server | The copies of a canvas differ until a reconnect | It breaks live editing |
| Close the connection at a limit | One check | A reconnect sends a full sync, which costs more | It turns a flood into a reconnect loop |
| Count sticky changes | Matches the REST limit | The server must decode each update first | The decode is most of the cost |
| Limit each connection | No shared state | One person opens more connections | It does not limit a person |

## Consequences

**Positive:**
- One sender cannot use the server alone, and others stay fast.
- Every edit arrives.

**Negative:**
- A very fast script sees its edits arrive late.
- Each server process counts on its own.
