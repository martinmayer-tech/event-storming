---
title: "ADR 0091: Coordinate input step"
summary: "The Edit form X and Y inputs take any number, fractions included."
status: "proposed"
component: "canvas-web"
version: "0.24.24"
---
# ADR-0091 - Coordinate input step

**Feature:** 0000075-fractional-coordinate-save
**Decided by:** agent
**Date:** 2026-12-12T18:48:10Z

## Context

The Edit form X and Y inputs set `min` and `max` (ADR-0080) but no `step`. The browser then accepts only whole steps from `min`. A drag at a zoom other than 100% can commit a fractional position, and agents can set one too. The browser then blocks **Save** for such a sticky, so a text edit cannot save.

## Decision

- Both inputs set `step="any"`.
- The inputs keep `min` and `max`, and `parseCoordinate` still checks each value.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Set `noValidate` on the form | Turns off every browser check | Also drops the text length check | Too broad for one field rule |
| Round each drag commit | Whole positions from drags | Agents and REST still set fractions | Leaves the form blocked for those |

## Consequences

- A sticky at any position saves from the Edit form.
- The step arrows move by 1 from the current value.
- canvas-web moves to 0.24.24.

## Related ADRs

- ADR-0080 - related-to
