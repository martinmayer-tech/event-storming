---
title: "ADR 0002: Canvas library PixiJS"
summary: "The canvas page renders with PixiJS 8 on WebGL, with a DOM list that mirrors every sticky."
status: "proposed"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0002 - Canvas library PixiJS

**Feature:** 0000001-walking-skeleton
**Component:** canvas-web
**Decided by:** agent
**Date:** 2026-12-09T01:43:18Z

## Context

The north star allows PixiJS or Konva and asks for an ADR. Pan and zoom must hold 60 fps with 2,000 elements. A CI suite runs with software rendering.

## Decision

Use PixiJS 8 with its WebGL renderer. A DOM list mirrors every sticky for assistive technology and tests. The canvas page owns the PixiJS scene. React owns the controls around it.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Konva | Built-in hit tests, drag, and `react-konva` bindings | Canvas 2D redraws every shape each frame. 2,000 text shapes strain 60 fps. | Higher risk to the performance bar |
| Raw WebGL | Full control | Large build cost, no text layout | No gain over PixiJS |

## Affected Components

| Component | Impact |
|-----------|--------|
| canvas-web | Draws through PixiJS. Needs its own hit tests and drag code in roadmap row 2. |

## Consequences

**Positive:**
- The GPU batches sprites and text, which suits 2,000 elements.

**Negative:**
- PixiJS has no React bindings in this design, so the page bridges React state and the scene by hand.

**Risks:**
- CI needs WebGL in headless Chromium. SwiftShader provides it.
