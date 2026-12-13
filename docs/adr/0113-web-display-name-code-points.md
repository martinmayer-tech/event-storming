---
title: "ADR 0113: Web display name code points"
summary: "The canvas-web user menu cuts a name at 64 code points, as the server's presence name does."
status: "accepted"
component: "canvas-web"
version: "0.24.30"
---
# ADR-0113 - Web display name code points

**Feature:** 0000097-web-display-name-code-points
**Decided by:** agent
**Date:** 2026-12-13T00:59:09Z

## Context

`displayName` cut the `preferred_username` with `slice(0, 64)`, which counts UTF-16 code units. The server's `personName` cuts at 64 code points. So a name of 40 emoji showed 32 in the menu and 40 in presence. A cut inside a pair left a lone surrogate. ADR-0079 made two other client limits count code points, as the server does.

## Decision

- `displayName` cuts at 64 code points with `Array.from`.
- The canvas-web contract names the unit.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Cut at grapheme clusters | Keeps joined emoji whole | Differs from the server count | The two names must match |
| Leave the cut | No change | Splits emoji and differs from presence | Departs from ADR-0079 |

## Consequences

- The menu and presence show the same name.
- canvas-web moves to 0.24.30.

## Related ADRs

- ADR-0079 - related-to
