---
title: "ADR 0049: Tutorial progress write limit"
summary: "The sync server allows 20 progress writes per person and canvas in 10 s, and the browser retries the latest record."
status: "proposed"
component: "sync-server"
version: "0.18.0"
---
# ADR-0049 - Tutorial progress write limit

**Feature:** 0000035-tutorial-progress-rate-limit
**Decided by:** agent
**Date:** 2026-12-12T03:06:01Z

## Context

`PUT /tutorial-progress` stores up to 256 KiB per call as one PostgreSQL upsert (ADR-0045). Viewers may call it, and nothing limits the rate. Chat already limits each actor to 10 sends per 10 s in memory (ADR-0035). The browser sends one progress call at a time and only the latest waiting record.

## Decision

- A sliding-window limiter in `src/rateLimit.ts` allows 20 progress writes per person and canvas in 10 s.
- The route checks it before it reads the body. Past the limit it answers 429 `rate-limited` and writes nothing.
- The limiter keys on the canvas id and the verified token subject. It drops a key with no write in its window.
- After a 429 the browser waits 10 s, then sends the latest record.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Reuse the chat store limit | No new module | The chat limit lives inside the chat store | A small shared limiter serves any route |
| Debounce in the browser only | No server change | A hostile client ignores it | The server must enforce the limit |
| A limit in PostgreSQL | Shared across processes | A database call per write | One process serves a canvas today |

## Consequences

**Positive:**
- One person can store at most 20 progress records on a canvas in any 10 s.

**Negative:**
- Several server processes would each allow the full limit.

## Related ADRs

- ADR-0035 - related-to
- ADR-0045 - related-to
