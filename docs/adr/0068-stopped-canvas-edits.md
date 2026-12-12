---
title: "ADR 0068: Stopped canvas edits"
summary: "A stopped canvas uses the read-only layout, so nobody makes edits on a destroyed doc."
status: "proposed"
component: "canvas-web"
version: "0.24.7"
---
# ADR-0068 - Stopped canvas edits

**Feature:** 0000052-stopped-canvas-edits
**Decided by:** agent
**Date:** 2026-12-12T08:03:10Z

## Context

Sign-out stops the session first. If sign-out then fails, the page stays open with "Not syncing" (ADR-0062, ADR-0066). `destroy` has destroyed the doc by then. The page still offered every edit control, and each edit vanished.

## Decision

- `readOnly` in `CanvasPage` also holds when the status reads `stopped`.
- The page reuses the viewer layout (ADR-0014). Only a viewer sees the "View only" badge.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Restart the session after a failed sign-out | Edits work again | A restart races a sign-out retry, which may succeed | The member asked to leave |
| Keep the controls and show an alert on edit | No layout change | Each edit still vanishes after the alert | Offers an action that cannot work |
| Show the "View only" badge too | One more cue | The badge names a role, and the member's role has not changed | Misleads about access |

## Consequences

- A stopped page keeps the controls outside the doc, such as export and the panels. **Sign out** stays for a retry.
- A reload starts a new session and brings the controls back.
- canvas-web moves to 0.24.7.

## Related ADRs

- ADR-0014 - related-to
- ADR-0062 - related-to
- ADR-0066 - related-to
