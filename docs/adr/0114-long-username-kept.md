---
title: "ADR 0114: Long username kept"
summary: "The token verifier keeps a preferred username of any length, and the person name cuts it to 64 code points."
status: "accepted"
component: "sync-server"
version: "0.18.21"
---
# ADR-0114 - Long username kept

**Feature:** 0000098-long-username-kept
**Decided by:** agent
**Date:** 2026-12-13T01:15:24Z

## Context

The verifier read `preferred_username` only up to 255 UTF-16 units. A longer claim became no username, so `personName` showed "Person" and a subject prefix. A name of 128 emoji lost the name though `personName` would cut it to 64 code points. canvas-web shows the cut name since ADR-0113.

## Decision

- The verifier keeps any non-empty `preferred_username` string.
- The 8,192-character token cap bounds the claim.
- `personName` keeps its cut to 64 code points and its `@` fallback.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Count 255 in code points | Keeps a bound in the verifier | Still drops a longer name | The person loses their name |
| Cut to 64 code points in the verifier | Stores less per connection | Moves the name rule out of `personName` | Two places would hold one rule |

## Consequences

- A long username names the person in presence, history, and chat.
- sync-server moves to 0.18.21.

## Related ADRs

- ADR-0113 - related-to
