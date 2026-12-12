---
title: "ADR 0100: Lone surrogate storage"
summary: "Tutorial progress and agent token names refuse a lone surrogate, as progress refuses U+0000."
status: "proposed"
component: "sync-server"
version: "0.18.14"
---
# ADR-0100 - Lone surrogate storage

**Feature:** 0000084-lone-surrogate-storage
**Decided by:** agent
**Date:** 2026-12-12T21:24:38Z

## Context

ADR-0081 refuses U+0000 in tutorial progress, since jsonb refuses it. A lone surrogate, such as `\ud800`, passed that check. On PostgreSQL the progress write failed with 22P02 and answered 500. A token name with a lone surrogate stored as U+FFFD, so the list differed from the issue answer.

## Decision

- `unstorable` counts a string or key with a lone surrogate as bad, so the progress route answers 400 `invalid-body`.
- The token name check refuses a lone surrogate, so the token route answers 400 `invalid-body`.
- A paired surrogate, as in an emoji, still passes.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Replace each lone surrogate with U+FFFD | Accepts every body | Stores data the client did not send | Hides a client error |
| Catch 22P02 and answer 400 | One change | Leaves the token name altered, and the memory store differs | Treats the symptom |

## Consequences

- No lone surrogate causes a 500 or an altered name.
- The memory store and PostgreSQL apply one rule.
- sync-server moves to 0.18.14.

## Related ADRs

- ADR-0081 - related-to
- ADR-0086 - related-to
