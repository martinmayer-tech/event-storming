---
title: "ADR 0061: Share panel fresh list"
summary: "The Share panel clears its access list on open and drops stale answers, so an owner never acts on an old list."
status: "accepted"
component: "canvas-web"
version: "0.24.3"
---
# ADR-0061 - Share panel fresh list

**Feature:** 0000045-share-panel-fresh-list
**Decided by:** agent
**Date:** 2026-12-12T05:58:30Z

## Context

The Share panel keeps its access list across a close. On reopen it fetches a fresh list but shows the old one, with live **Remove** and **Withdraw** buttons, until the answer arrives. A failed fetch leaves the old list beside the error. Its `refresh` has no check for late answers. The Agents section in the same file already drops late answers (ADR-0019).

## Decision

- Opening the panel clears the access list. The panel shows "Loading members" until the fresh list or an error arrives.
- Each access request takes a number from a counter. A close or a newer request moves the counter on.
- An answer whose number is not the latest sets neither the list nor the error.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Keep the old list and disable its buttons while loading | No flash on open | The owner still reads an old list | The panel must not show stale access |
| Drop late answers only | Smallest change | The old list still shows on reopen | Fixes half the fault |
| Refetch the list on a timer | Keeps the list current while open | More requests and a larger change | Out of scope for this fix |

## Consequences

- An owner sees each access list only while it is the latest.
- Each open shows "Loading members" while its request runs.

## Related ADRs

- ADR-0014 - related-to
- ADR-0019 - related-to
