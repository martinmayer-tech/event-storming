---
title: "ADR 0006: EventStorming legend"
summary: "Eight sticky kinds follow the DDD Crew legend. Each kind has a colour, a size, and a text label, so colour is never the only cue."
status: "accepted"
component: "canvas-web"
version: "0.2.0"
---
# ADR-0006 - EventStorming legend

**Feature:** 0000002-eventstorming-stickies
**Component:** canvas-web
**Decided by:** agent
**Date:** 2026-12-09T02:52:09Z

## Context

The north star asks for the sticky types and colours of eventstorming.com. That site fails DNS from the build session. Colour must never be the only cue for a kind.

## Decision

The kinds follow the DDD Crew legend. Sources: the DDD Crew EventStorming glossary cheat sheet on GitHub and the Xebia glossary and legend post.

| Id | Display name | Fill | Size (w by h) |
|----|--------------|------|---------------|
| `domain-event` | Domain event | `#ff9f1c` orange | standard, 160 by 100 |
| `command` | Command | `#4fa3f7` blue | standard, 160 by 100 |
| `actor` | Actor | `#fff275` yellow | small, 100 by 80 |
| `policy` | Policy | `#c9a7eb` lilac | wide, 220 by 100 |
| `read-model` | Read model | `#8fd694` green | standard, 160 by 100 |
| `external-system` | External system | `#f7a1c4` pink | wide, 220 by 100 |
| `aggregate` | Aggregate | `#fff5b1` pale yellow | large, 220 by 160 |
| `hotspot` | Hotspot | `#ff3d9a` neon pink | 120 by 120, turned 45 degrees |

- Each sticky shows its display name above its text.
- The hotspot draws as a diamond with upright text.
- All text uses `#1a1a1a`. Its lowest contrast ratio is 5.29:1, on the hotspot fill.
- `board-model` owns the ids. `canvas-web` owns the names, fills, and sizes in one style table.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Read eventstorming.com first | The primary source | Fails DNS from the session | Unreachable. The DDD Crew legend follows the same notation. |
| Colour alone | Simplest to draw | Fails the accessibility quality bar | Colour must never be the only cue |
| Shape images per kind, in the Konva style | Rich visuals | Adds image assets and a second render path | PixiJS Graphics draw the shapes with no assets (ADR-0002) |

## Affected Components

| Component | Impact |
|-----------|--------|
| board-model | Holds the eight kind ids |
| canvas-web | Draws each kind and shows the palette and legend |

## Consequences

**Positive:**
- A kind reads from its name, its size, and its colour.
- One style table feeds the legend and the scene.

**Negative:**
- Text labels take space on small actor stickies.

**Risks:**
- The eventstorming.com colours may differ. A later row may change the fills, with no schema change.

## Related ADRs

- ADR-0002 - depends-on
- ADR-0007 - related-to
