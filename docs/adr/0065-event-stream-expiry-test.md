---
title: "ADR 0065: Event stream expiry test"
summary: "The event stream expiry test signs late in a clock second with a 2-second token, so every run meets the worst case with at least 1 s of life."
status: "proposed"
component: "sync-server"
version: "0.18.3"
---
# ADR-0065 - Event stream expiry test

**Feature:** 0000049-event-stream-expiry-test
**Decided by:** agent
**Date:** 2026-12-12T07:03:51Z

## Context

The `exp` claim counts whole seconds. The test helper sets it to the second of signing plus `expiresIn`. The event stream expiry test used `expiresIn: 1`, which gives 0 to 1,000 ms of life. Near the end of a clock second, the token expired before the stream opened, and the server answered 401. The server refuses an expired token with no tolerance (ADR-0016).

## Decision

- The test waits until at least 900 ms into a clock second, then signs a 2-second token.
- Every run then meets the worst case, with 1,000 ms to 1,100 ms of life.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| A 2-second token with no wait | Shortest change | Each run gets a random life, so a slow open still fails at random | The test should meet one known case |
| A fake clock in the server | Exact timing | The verifier and the stream close read the real clock | Needs server changes for a test |
| A longer token, such as 5 s | Large margin | The test outlasts the 5 s Vitest timeout | Slower and needs a new timeout |

## Consequences

- A failed expiry test means the server failed to open or close the stream.
- The test takes up to 2.1 s.
- The sync-server version stays at 0.18.3, because no shipped code changes.

## Related ADRs

- ADR-0016 - related-to
