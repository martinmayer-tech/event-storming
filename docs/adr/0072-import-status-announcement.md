---
title: "ADR 0072: Import status announcement"
summary: "A live region waits in the Canvas file group from the first render. Each successful import adds its result line inside it."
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

- The Canvas file group holds an `aria-live="polite"` region from the first render, with no `hidden` attribute.
- A successful import adds the role `status` line inside the region. A failed import leaves the region empty.
- At rest the page keeps one role `status` element, the connection line. Tests that read that line stay valid.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Keep the role `status` line in the tree, empty | One element | The page holds two role `status` elements at rest | Many tests and tools expect one |
| Hide the line with CSS when empty | Same look | `display: none` also leaves the tree | Same defect |
| Use a role `alert` for results | Announces on insertion | Interrupts the reader for routine news | A result is not urgent |

## Consequences

- Screen readers announce each import result.
- canvas-web moves to 0.24.11.

## Related ADRs

- ADR-0012 - related-to
- ADR-0063 - related-to
