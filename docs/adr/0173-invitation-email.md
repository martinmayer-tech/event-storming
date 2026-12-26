---
title: "ADR 0173: Invitation email"
summary: "An EventStorming email theme words the set-up email as an invitation, and a changed address gets its own email."
status: "accepted"
component: "sync-server"
version: "0.1.0"
---
# ADR-0173 - Invitation email

**Feature:** 0000158-invitation-email
**Decided by:** agent, on the human's request
**Date:** 2026-12-26T15:15:00Z

## Context

The team API asks Keycloak to email a new person (ADR-0169). Keycloak's default email says "Your administrator has just requested that you update your account" and lists the actions. The human's first invitation landed in spam, and it read as an account warning rather than an invitation. The same email also confirmed a changed address, so one wording had to fit both cases.

## Decision

- An email theme, `deploy/keycloak/themes/eventstorming/email`, replaces the wording of two Keycloak emails. Its parent is the base theme, which keeps the layout.
  - The execute-actions email becomes "Your invitation to EventStorming", with a **Choose a password** link and no list of actions.
  - The verify-email email becomes "Confirm your email address for EventStorming".
- The team API confirms a changed address with Keycloak's verify-email email. The execute-actions email now serves only new people and resent invitations.
- Both realms set `emailTheme` to `eventstorming`, and both Compose files mount the theme read-only.
- `team-setup.sh` sets the theme on a realm that already exists.

## Alternatives Considered

- One template that chose its words from the actions. Keycloak takes the subject from a fixed message, so the subject could not change with the case.
- Sending mail from the sync server. That would need a second mail account and a second set of SMTP settings.

## Consequences

- An existing server needs `git pull`, `team-setup.sh`, and a restart of Keycloak to send the new wording.
- A Keycloak upgrade can rename a message key. The Keycloak tests with Mailpit check both subjects, so CI catches that.
