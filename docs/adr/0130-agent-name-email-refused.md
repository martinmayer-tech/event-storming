---
title: "ADR 0130: Agent name email refused"
summary: "Token issue refuses a name that holds @, and the resolver hides a stored one."
status: "proposed"
component: "sync-server"
version: "0.18.26"
---
# ADR-0130 - Agent name email refused

**Feature:** 0000114-agent-name-email-refused
**Decided by:** agent
**Date:** 2026-12-13T13:54:54Z

## Context

ADR-0023 states that the server never shows an email address. A person username that holds `@` falls back to "Person " plus the subject prefix. Agent token names got no such check, so a token named `alice@example.com` showed that address in presence, chat, and history.

## Decision

- Token issue refuses a name that holds `@` with 400 `invalid-body`.
- The caller resolver names an agent whose stored name holds `@` as "Agent " plus the first 8 characters of the token id.
- The owner's token list keeps the stored name.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Fallback only, with no issue check | Accepts every name | The owner sees one name and members see another | A clear refusal tells the owner at once |
| Issue check only | One change | Stored names keep showing | Tokens issued before the check stay live for up to 365 days |

## Consequences

- Agent names follow the same email rule as person names.
- sync-server moves to 0.18.26.

## Related ADRs

- ADR-0023 - related-to
- ADR-0086 - related-to
