---
title: "ADR 0092: REST token renewal"
summary: "The REST clients await getAccessToken, so each call carries a fresh token."
status: "proposed"
component: "canvas-web"
version: "0.24.25"
---
# ADR-0092 - REST token renewal

**Feature:** 0000076-catch-up-token
**Decided by:** agent
**Date:** 2026-12-12T19:03:53Z

## Context

`main.tsx` passed `currentAccessToken()` to the REST clients, and that call never renews. The Yjs provider uses `getAccessToken`, which renews a token with under 30 s left (ADR-0016). After an outage longer than the token life, the Chat and History catch-up sent an expired token. The server refused it, and the panels never showed what happened during the outage.

## Decision

- Each REST client takes a bearer source that returns a token now or later, and awaits it before each request.
- `main.tsx` passes `() => auth.getAccessToken()` to the share, history, chat, voice, and tutorial progress clients.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Start the catch-up on authentication, not on socket open | Fixes the two panels | Other REST calls still send an expired token | Fixes one symptom only |
| Retry once on a 401 with a forced renewal | Covers a revoked token too | Doubles the request on each expiry | A renewal before the call avoids the refusal |

## Consequences

- A REST call after a long outage carries a fresh token.
- A failed renewal rejects the call with `RenewalError`, which each caller already handles.
- canvas-web moves to 0.24.25.

## Related ADRs

- ADR-0016 - related-to
- ADR-0073 - related-to
