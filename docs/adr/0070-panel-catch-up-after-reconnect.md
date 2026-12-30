---
title: "ADR 0070: Panel catch-up after reconnect"
summary: "An open Chat or History panel lists what it missed each time the canvas link returns to connected. It adds the rows it lacks."
status: "partly superseded"
component: "canvas-web"
version: "0.24.9"
---
# ADR-0070 - Panel catch-up after reconnect

**Feature:** 0000054-panel-catch-up-after-reconnect
**Decided by:** agent
**Date:** 2026-12-12T08:45:26Z
**Status note:** ADR-0213 supersedes the Chat catch-up. The proximity SDK brings the missed messages when it rejoins. The History catch-up stays.

## Context

The Chat and History panels list once when they open, then read pushes. The server sends pushes over the canvas link and never replays them. Each link close, at token expiry or on a network drop, hid what others did in the gap.

## Decision

- Both panels take an optional `onStatus`. `CanvasPage` passes `session.onStatus`.
- While open, the Chat panel lists chat near the view centre after its highest `seq` on each return to `connected`.
- While open, the History panel lists its newest page on each return to `connected`.
- Each panel adds only the rows it lacks.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Replay missed pushes from the server | No extra list request | The server would need a per-browser buffer | The list routes already hold the data |
| Reload the whole panel on reconnect | Shortest code | A reader loses their scroll place and older pages | Catch-up keeps what the reader sees |
| Poll on a timer | Covers any miss | Sends requests while nothing changes | A reconnect marks the only gap |

## Consequences

- An open panel shows what others did in the gap.
- Each reconnect sends one list request per open panel.
- canvas-web moves to 0.24.9.

## Related ADRs

- ADR-0023 - related-to
- ADR-0035 - related-to
- ADR-0060 - related-to
- ADR-0069 - related-to
