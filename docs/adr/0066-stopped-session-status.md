---
title: "ADR 0066: Stopped session status"
summary: "A destroyed canvas session reports a stopped link state, and the status line shows Not syncing."
status: "proposed"
component: "canvas-web"
version: "0.24.6"
---
# ADR-0066 - Stopped session status

**Feature:** 0000050-stopped-session-status
**Decided by:** agent
**Date:** 2026-12-12T07:25:55Z

## Context

Sign-out stops the session before it clears local copies (ADR-0017). `destroy` clears the status listeners, so the page keeps its last status. A failed sign-out then shows "Connected" beside its alert (ADR-0062). The canvas no longer syncs.

## Decision

- `ConnectionStatus` gains `stopped`. `destroy` sets `stopped`, tells each status listener, then clears the listeners.
- `refresh` does nothing after `destroy`, so a late provider event never changes the status.
- The status line shows "Not syncing" with the class `status-stopped`.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Report `offline` on destroy | No new state | "Offline" points to the network, which works | Misleads the person |
| Reload the page after a failed sign-out | Fresh session | Hides the failure alert | ADR-0062 keeps the alert |
| Turn off every edit control | Stops edits that cannot sync | A larger change across the page | Out of scope for this fix |

## Consequences

- A stopped canvas always says so.
- Code that reads `ConnectionStatus` must handle a fourth state.

## Related ADRs

- ADR-0016 - related-to
- ADR-0017 - related-to
- ADR-0062 - related-to
