---
title: "ADR 0171: The team page"
summary: "canvas-web serves the admin centre at /team. It calls the team API and shows only the changes the caller's team role allows."
status: "accepted"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0171 - The team page

**Feature:** 0000155-admin-centre
**Decided by:** agent
**Date:** 2026-12-25T09:53:00Z

## Context

Owners and Admins manage the team through the team API (ADR-0169). They need a page for it in the app.

## Decision

- canvas-web serves the team page at `/team`. That path opens no canvas.
- The user menu asks `/api/v1/team/me` for the caller's team role. It shows a **Team** link to Owners and Admins.
- The page lists people, and adds, edits, removes, and restores them through the team API.
- The page shows an action only when the caller's role allows it, by the rules of ADR-0169. The API still checks every call.
- Removal opens a dialog that asks for an inheritor from the enabled people, other than the person removed.
- A person reads as removed when disabled, and as waiting for set-up until Keycloak verifies their email.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| A separate admin app | Keeps the canvas bundle small | A second build, deploy, and sign-in client | One page does not justify a second app |
| The Keycloak admin console | No new code | It shows realm settings, and it ignores the Owner and Admin rules | Admins could change Owners |

## Consequences

**Positive:**
- Owners and Admins manage the team without a shell or a script.

**Negative:**
- The page copies the role rules of the server. A test on each side keeps them in step.
