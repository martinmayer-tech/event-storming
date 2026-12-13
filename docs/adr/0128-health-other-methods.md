---
title: "ADR 0128: Health other methods"
summary: "The health route answers any method other than GET with 404 not-found, as the spec states."
status: "proposed"
component: "sync-server"
version: "0.18.25"
---
# ADR-0128 - Health other methods

**Feature:** 0000112-health-other-methods
**Decided by:** agent
**Date:** 2026-12-13T13:07:50Z

## Context

The OpenAPI spec states that a known path called with another method returns 404 `not-found`. `/health` defines only GET. The health handler passed any other method on, so POST, HEAD, and OPTIONS reached the Hocuspocus default and got 200 `text/plain`.

## Decision

- The health handler answers any method on `/health` other than GET with 404 `{"error":"not-found"}` as JSON.
- `GET /health` keeps its 200 answer.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Narrow the spec sentence to `/api` paths | No code change | A 200 answer to POST reads as success | The spec rule serves every client |
| Answer HEAD with 200 | Suits HEAD probes | The spec defines only GET | No caller sends HEAD |

## Consequences

- `/health` follows the method rule of every other known path.
- sync-server moves to 0.18.25.

## Related ADRs

- ADR-0015 - related-to
- ADR-0021 - related-to
