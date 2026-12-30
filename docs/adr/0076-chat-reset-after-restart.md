---
title: "ADR 0076: Chat reset after a restart"
summary: "The Chat panel spots a sync server restart from the messages it reads, and replaces its rows."
status: "superseded"
component: "canvas-web"
version: "0.24.15"
---
# ADR-0076 - Chat reset after a restart

**Feature:** 0000060-chat-seq-reset-after-restart
**Decided by:** agent
**Date:** 2026-12-12T10:36:19Z
**Status note:** ADR-0213 supersedes this decision. The Chat panel reads the messages of the proximity SDK, which names each message by an id.

## Context

The sync server keeps chat in memory (ADR-0035). After a restart, each canvas starts again at `seq` 1. The open Chat panel dropped each new message whose `seq` it already showed. The catch-up of ADR-0070 met the same clash.

## Decision

- A message marks a server reset when it shares a shown `seq` but differs in `at` or sender id.
- A message also marks a reset when its `seq` sits below the newest shown one while its `at` is later.
- A list page with a reset message replaces the shown rows.
- A push or a sent message that marks a reset shows alone, and the panel lists chat again.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| A server epoch on each message | Exact | Changes the chat route, the push, and the MCP tool | A client check needs no API change |
| Seed `seq` from the clock at start | No client change | A fast canvas could pass the next start time | The client check holds for any start value |

## Consequences

- An open panel shows each new message after a restart.
- The old rows leave the panel, as they left the server.
- canvas-web moves to 0.24.15.

## Related ADRs

- ADR-0035 - related-to
- ADR-0070 - related-to
