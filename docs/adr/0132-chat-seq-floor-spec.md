---
title: "ADR 0132: Chat seq floor spec"
summary: "The OpenAPI chat schemas state the ADR-0054 sequence floor."
status: "proposed"
component: "sync-server"
version: "0.18.27"
---
# ADR-0132 - Chat seq floor spec

**Feature:** 0000116-chat-seq-floor-spec
**Decided by:** agent
**Date:** 2026-12-13T14:27:13Z

## Context

ADR-0054 keeps a sequence floor after the chat sweep drops a canvas. A canvas with no entry answers the floor as its cursor, and its first message gets a `seq` above it. The OpenAPI spec still stated that `seq` starts at 1 and that an empty canvas answers cursor 0.

## Decision

- The `ChatMessage.seq` and `ChatPage.cursor` descriptions state the floor and cite ADR-0054.
- A chat store test reads both descriptions and runs the floor case.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Keep a floor per canvas | Each canvas starts at 1 | A dropped canvas forgets its own floor, so its cursor goes back | ADR-0054 chose one floor so no cursor goes back |
| Leave the spec as it is | No change | Client authors read a false rule | The spec is the contract |

## Consequences

- The spec, the contract, and the agent API guide agree.
- sync-server moves to 0.18.27.

## Related ADRs

- ADR-0054 - related-to
