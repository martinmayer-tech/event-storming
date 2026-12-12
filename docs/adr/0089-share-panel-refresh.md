---
title: "ADR 0089: Share panel refresh after refusal"
summary: "A refused change in the Share panel reloads its list, then shows the refusal."
status: "proposed"
component: "canvas-web"
version: "0.24.23"
---
# ADR-0089 - Share panel refresh after refusal

**Feature:** 0000073-share-panel-refresh
**Decided by:** agent
**Date:** 2026-12-12T18:15:35Z

## Context

The Share panel reloads its lists only after a change succeeds (ADR-0061, ADR-0071). A change can fail because the list is stale. An example is a withdraw of an invite that the person already accepted. The panel then keeps the stale row, and each retry fails the same way.

## Decision

- Both Share panel lists reload after a refused change.
- The panel sets the refusal text after the reload ends, so a failed reload never hides it.
- The single-submit guard holds until the reload ends.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Reload only on a 404 or 409 | Fewer requests | A 403 or 5xx can also follow a stale list | A stale list would stay after those refusals |
| Drop the row on a 404 | No request | Misses the new member who took the invite | The panel would still show a wrong list |

## Consequences

- A stale invite or token leaves the list after one refused click.
- A refused click costs one more list request.
- canvas-web moves to 0.24.23.

## Related ADRs

- ADR-0061 - related-to
- ADR-0071 - related-to
