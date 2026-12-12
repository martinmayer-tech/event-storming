---
title: "ADR 0073: Silent renewal retry"
summary: "A renewal that the provider does not refuse keeps the canvas and retries with a backoff. Only a refused renewal asks for a reload."
status: "accepted"
component: "canvas-web"
version: "0.24.12"
---
# ADR-0073 - Silent renewal retry

**Feature:** 0000057-silent-renewal-retry
**Decided by:** agent
**Date:** 2026-12-12T09:36:41Z

## Context

ADR-0016 kept the canvas through a renewal that failed offline. Any other failed renewal stopped the session with the reload prompt. A short identity provider outage while online therefore ended the canvas, though the sign-in session still lived.

## Decision

- `RenewalError` gains `ended`. `auth.ts` sets it when the failure carries `invalid_grant`, `login_required`, `interaction_required`, or `consent_required`.
- The session stops only for an ended renewal.
- Any other renewal failure keeps the canvas, and the status reads "Offline".
- While online, the session retries after 1 s and doubles the wait up to 30 s. A success resets the wait.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Retry a fixed number of times, then stop | Bounded | A longer outage still ends the canvas | The provider's session decides, not a count |
| Treat every failure as offline and wait for the `online` event | No timer | The browser never fires `online` while it stays online | The canvas would never try again |

## Consequences

- A short provider outage no longer ends the canvas.
- A refused renewal still shows the reload prompt.
- canvas-web moves to 0.24.12.

## Related ADRs

- ADR-0013 - related-to
- ADR-0016 - related-to
