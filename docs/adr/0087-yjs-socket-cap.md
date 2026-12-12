---
title: "ADR 0087: Yjs socket cap"
summary: "The Yjs WebSocket reads messages of up to 16 MiB, so an offline diff syncs on reconnect."
status: "proposed"
component: "sync-server"
version: "0.18.10"
---
# ADR-0087 - Yjs socket cap

**Feature:** 0000071-offline-diff-sync
**Decided by:** agent
**Date:** 2026-12-12T17:41:27Z

## Context

The Yjs WebSocket read at most 1 MiB per message. On reconnect a provider sends all its offline changes as one SyncStep2. An offline import of a few thousand stickies passed 1 MiB, so the server closed each attempt with 1009. The page then looped in reconnecting, and the changes never reached the server. A local copy that holds a whole canvas meets the same cap (ADR-0017).

## Decision

- The Yjs WebSocket reads messages of up to 16 MiB.
- A larger message still closes the socket with 1009.
- The event stream keeps its 1 MiB cap (ADR-0021).

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Refuse import in the page while offline | Keeps the 1 MiB cap | A restored local copy still passes 1 MiB | It covers one cause of the loop |
| Split the offline diff on the client | Keeps small frames | The provider sends SyncStep2 itself, with no hook to split it | Needs a fork of the provider |
| No cap | Every diff syncs | One frame can hold any amount of memory | Unbounded memory per socket |

## Consequences

- An offline diff up to 16 MiB syncs on reconnect.
- One frame per socket may hold up to 16 MiB before sign-in. Hocuspocus still caps the queue before sign-in at 5 MiB.
- A larger offline diff still loops on 1009.
- sync-server moves to 0.18.10.

## Related ADRs

- ADR-0012 - related-to
- ADR-0016 - related-to
- ADR-0017 - related-to
- ADR-0021 - related-to
