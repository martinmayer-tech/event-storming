---
title: "ADR 0072: Import status announcement"
summary: "The import status line stays in the accessibility tree from the first render. Only its text changes."
status: "proposed"
component: "canvas-web"
version: "0.24.11"
---
# ADR-0072 - Import status announcement

**Feature:** 0000056-import-status-announcement
**Decided by:** agent
**Date:** 2026-12-12T09:19:38Z

## Context

The import status line carried `hidden` until an import succeeded. A `hidden` element sits outside the accessibility tree. The line entered the tree with its text already set, so many screen readers announced nothing.

## Decision

- The role `status` line renders with no `hidden` attribute from the first render.
- An import result changes only its text. A failed import leaves it empty.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Hide the line with CSS when empty | Same look | `display: none` also leaves the tree | Same defect |
| Use a role `alert` for results | Announces on insertion | Interrupts the reader for routine news | A result is not urgent |

## Consequences

- Screen readers announce each import result.
- canvas-web moves to 0.24.11.

## Related ADRs

- ADR-0012 - related-to
