---
title: "ADR 0159: Answer to an oversized upload"
summary: "The server answers an oversized upload at once, then drops the rest within limits before it closes."
status: "proposed"
component: "sync-server"
version: "0.1.0"
---
# ADR-0159 - Answer to an oversized upload

**Feature:** 0000142-oversized-body-answer
**Decided by:** agent
**Date:** 2026-12-20T03:20:33Z

## Context

The server answered 400 `body-too-large` and closed the socket while the client still sent its body. Unread data at close resets the link. The client then saw `EPIPE` in place of the answer. For a chunked body, leaving the read loop destroyed the request, and the socket with it.

## Decision

- The server writes the whole answer at once, with its length and `Connection: close`.
- It then reads and drops the rest of the upload, and closes at the end of the body.
- The drain stops after 32 MiB or 5 s, whichever comes first. The server then closes as before.
- The read loops no longer destroy the request when they stop early.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Give the test a retry | No server change | A real client still loses the answer | The fault is in the server |
| Drain with no limit | Every client reads the answer | A client could hold the server with an endless body | Limits keep the cost bounded |
| Answer after the drain | Shorter code | A client that reads early waits for no reason | The answer can go first |

## Consequences

**Positive:**
- A client learns why the server refused its upload, on every platform.

**Negative:**
- A refused upload can use up to 32 MiB of traffic and hold its socket for 5 s.
