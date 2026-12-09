---
title: "ADR 0001: Roadmap feature split"
summary: "The agent splits the north star into eleven thin vertical slices, with a walking skeleton first."
status: "accepted"
component: "roadmap"
version: "0.1.0"
---
# ADR-0001 - Roadmap feature split

**Feature:** roadmap
**Decided by:** agent
**Date:** 2026-12-09T01:39:20Z

## Context

The north star asks for a real-time, multi-user EventStorming canvas. Humans and agents both edit it. The quality bar covers sync, performance, security, accessibility, and agent parity. The agent must order the work into features that each ship one visible outcome.

## Decision

The roadmap holds eleven features in `plan/roadmap.md`:

1. A walking skeleton proves the full stack: React, Konva or PixiJS, Yjs, Hocuspocus, Docker Compose, and CI.
2. Later slices add one capability each. Sticky types, canvas performance, persistence, and auth come first.
3. Sync resilience, the agent API, and MCP follow.
4. Presence and history, hotspots and tech notes, and a final accessibility pass close the list.

Each feature meets the quality-bar points that apply to the code it adds. Each later feature keeps earlier points green in CI.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Horizontal layers (all backend, then all frontend) | Fewer cross-cutting changes | No visible outcome until late | Breaks the thin-slice rule |
| Five large features | Fewer PRs | Large reviews and risky merges | Raises the chance of a failed P3 |
| Auth before stickies | Security from day one | Delays the core EventStorming value | Access control needs a working canvas to protect |

## Consequences

**Positive:**
- Every merge ships a working canvas.

**Negative:**
- Early features run without auth until feature 5.

**Risks:**
- Performance work in feature 3 may force a canvas library change. ADRs record any change.
