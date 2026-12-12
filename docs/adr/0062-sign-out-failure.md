---
title: "ADR 0062: Sign-out failure"
summary: "The user menu shows a pending state while sign-out runs, and an alert with a retry when it fails."
status: "accepted"
component: "canvas-web"
version: "0.24.4"
---
# ADR-0062 - Sign-out failure

**Feature:** 0000046-sign-out-failure
**Decided by:** agent
**Date:** 2026-12-12T06:14:40Z

## Context

The **Sign out** button calls `void session.signOut()`. If a step rejects, the rejection goes unhandled and the person stays on the page with no message. A press during a slow sign-out starts a second run. On a shared device, a person may walk away while still signed in.

## Decision

- While sign-out runs, the button reads "Signing out" and takes no press.
- If sign-out rejects, the menu shows the alert "Sign-out did not finish. Try again." and enables the button.
- A new press clears the alert and runs every sign-out step again.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Reload the page after a failure | The person gets a fresh session | Hides the failure, and the person may think they left | The person must learn of the failure |
| Retry the failed step on its own | Skips steps that already ran | Needs step state in `signOutInOrder` | Each step tolerates a repeat, so a full retry is enough |
| Show the error in the page live region | No new element in the menu | A polite message can go unheard | A failed sign-out needs an alert |

## Consequences

- A person always learns when sign-out fails, and can retry from the same button.
- A retry runs the steps that already finished once more.

## Related ADRs

- ADR-0013 - related-to
- ADR-0017 - related-to
