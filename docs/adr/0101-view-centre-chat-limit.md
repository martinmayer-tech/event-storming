---
title: "ADR 0101: View centre chat limit"
summary: "The view centre clamps each coordinate to the chat limit, so chat works at every view."
status: "accepted"
component: "canvas-web"
version: "0.24.29"
---
# ADR-0101 - View centre chat limit

**Feature:** 0000085-view-centre-chat-limit
**Decided by:** agent
**Date:** 2026-12-12T21:43:02Z

## Context

Chat points stop at 1e10 canvas units (ADR-0035). The view allows a pan of 1e9 screen pixels at a scale of 0.1. So the view centre can pass 1e10, and the server then refuses each chat send and list with 400.

## Decision

- A pure `viewCentre(view, width, height)` in `viewport.ts` clamps each coordinate to the chat limit.
- `StickyScene` returns that point, so ChatPanel and voice send a valid point.
- The pan and zoom limits stay.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Lower `MAX_OFFSET` | No clamp at send | Changes how far a person can pan | Wider than the defect |
| Raise the chat limit | No client change | Changes a server rule and the OpenAPI spec | The limit already covers every sticky (ADR-0080) |

## Consequences

- Chat and voice work at every view the canvas allows.
- At the far edge, chat uses the nearest valid point.
- canvas-web moves to 0.24.29.

## Related ADRs

- ADR-0035 - related-to
- ADR-0080 - related-to
