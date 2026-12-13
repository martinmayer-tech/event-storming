---
title: "ADR 0117: Token rate limit doc"
summary: "The agent guide and README state the chat rate limit per agent token, and a repo guard keeps them in step with the code."
status: "proposed"
component: "e2e"
version: "0.24.4"
---
# ADR-0117 - Token rate limit doc

**Feature:** 0000101-token-rate-limit-doc
**Decided by:** agent
**Date:** 2026-12-13T02:00:49Z

## Context

The agent guide and the README said the server sets no rate limit per token. Chat allows each actor 10 messages per 10 s on one canvas, and an agent token is one actor (ADR-0035). The guide already listed the 429 for chat, so it contradicted itself.

## Decision

- Both docs state that chat allows 10 messages per 10 s per token, and that no other route limits a token.
- A guard in `src/e2e/repo/agent-doc-limits.test.ts` reads the limit from `src/sync-server/src/chat.ts` and checks both docs.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Drop the sentence | Smaller change | An agent author still misses the limit summary | The limits section is where readers look |
| Fix the text with no guard | Smaller change | The claim can drift again | A guard costs one test |

## Consequences

- The agent docs state one limit, in step with the code.
- e2e moves to 0.24.4.

## Related ADRs

- ADR-0035 - related-to
- ADR-0116 - related-to
