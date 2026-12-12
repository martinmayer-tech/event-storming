---
title: "ADR 0060: History load older reset on open"
summary: "Each open of the History panel resets the older page load state, so a close during a load never leaves Load older disabled."
status: "proposed"
component: "canvas-web"
version: "0.24.2"
---
# ADR-0060 - History load older reset on open

**Feature:** 0000044-history-load-older-reset
**Decided by:** agent
**Date:** 2026-12-12T05:43:00Z

## Context

The History panel stays mounted while closed. Each open bumps a generation, so a late answer for a closed open changes nothing (ADR-0023). `loadOlder` sets `loadingOlder` before its request. Both of its callbacks return on a stale generation before they clear the flag. The open effect resets the rest of the panel state but not this flag. A close during an older page load leaves **Load older** disabled until a reload.

## Decision

- The open effect sets `loadingOlder` to false with the rest of its reset.
- The callbacks keep their generation check, so a stale answer still changes nothing.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Clear the flag in the stale callbacks | Ends the load where it started | A stale answer then changes state for the new open | The generation rule says a stale answer changes nothing |
| Clear the flag in the effect cleanup | Runs at close | Splits the reset across two places | The reset belongs with the other open resets |
| Unmount the panel state on close | No stale state at all | A larger change to a working panel | The one-line reset fixes the fault |

## Consequences

- **Load older** works after any close and reopen.

## Related ADRs

- ADR-0023 - related-to
