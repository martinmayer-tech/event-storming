---
title: "ADR 0098: Chat body cap"
summary: "The chat route reads at most 8192 bytes, so a full message fits as escaped JSON."
status: "proposed"
component: "sync-server"
version: "0.18.12"
---
# ADR-0098 - Chat body cap

**Feature:** 0000082-chat-body-cap
**Decided by:** agent
**Date:** 2026-12-12T20:45:12Z

## Context

Chat text holds 1 to 500 code points (ADR-0079). The chat route read at most 4096 bytes. A client that escapes every character as `\uXXXX` sends an emoji as 12 bytes. So 500 emoji took 6023 bytes, and the server refused a valid message with `400 body-too-large`.

## Decision

- The chat route reads at most 8192 bytes, as the sticky routes do (ADR-0029).
- The OpenAPI text, the interface contract, and the agent guide state the cap.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Keep 4096 bytes | No change | Refuses valid messages from escaping clients | Breaks the text rule |
| Raise every route to 8192 bytes | One cap | Other bodies hold no long text | Wider than the defect |

## Consequences

- An escaping client posts any message the text rule allows.
- A chat request may hold up to 8192 bytes in memory.
- sync-server moves to 0.18.12.

## Related ADRs

- ADR-0029 - related-to
- ADR-0079 - related-to
