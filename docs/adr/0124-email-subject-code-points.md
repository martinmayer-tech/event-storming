---
title: "ADR 0124: Email and subject code points"
summary: "Email and subject limits count code points in the server and the browser, as the spec and the database do."
status: "accepted"
component: "sync-server"
version: "0.18.24"
---
# ADR-0124 - Email and subject code points

**Feature:** 0000108-email-subject-code-points
**Decided by:** agent
**Date:** 2026-12-13T03:41:14Z

## Context

The OpenAPI spec caps an email at 254 and a subject at 255 characters. JSON Schema counts code points (ADR-0109). The database checks `char_length`, which also counts code points. The server compared `.length`, which counts UTF-16 units. An email of 135 code points with characters above U+FFFF got 400. canvas-web matched the server's units (ADR-0120).

## Decision

- The invite route, the member routes, `verifiedEmail`, and the token check count code points with `Array.from`.
- canvas-web `subjectFromToken` counts code points too. This replaces the UTF-16 unit in ADR-0120.
- The limits stay at 254 for an email and 255 for a subject.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| State UTF-16 units in the spec and contract | No code change | The database and JSON Schema still count code points | The spec would disagree with its JSON Schema and the database |
| Count bytes | Bounds storage | No contract counts bytes | It matches no stated limit |

## Consequences

- The server, the browser, the spec, and the database share one unit for these limits.
- sync-server moves to 0.18.24, and canvas-web to 0.24.32.

## Related ADRs

- ADR-0099 - related-to
- ADR-0109 - related-to
- ADR-0120 - amends
