---
title: "ADR 0085: Member email refresh"
summary: "A member row takes the latest verified email, and the invite route refuses the caller's own email."
status: "proposed"
component: "sync-server"
version: "0.18.8"
---
# ADR-0085 - Member email refresh

**Feature:** 0000069-owner-email-refresh
**Decided by:** agent
**Date:** 2026-12-12T17:05:44Z

## Context

`resolveRole` wrote a member's email only when it created the row. An owner who claimed a canvas before verifying their email kept `email: null`. `putInvite` finds the owner by that email, so the owner could invite their own address. The sharing routes read access through `listAccess` and never refresh a row.

## Decision

- `resolveRole` updates a member's stored email when the verified email differs. Both stores do this.
- An unverified token leaves the stored email alone.
- `verifiedEmail` drops an address over 254 characters, the limit of the `canvas_members.email` column.
- The invite route answers 409 `is-owner` when the email matches the caller's own verified email in any letter case.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Refresh the email on each REST call | Fixes the row without a reconnect | A write path on every read route | The Yjs connect already runs `resolveRole` |
| Fill only a null email | Fewer writes | The row keeps the old address after a change, so invites miss the member | A changed address is the same problem |
| Route check only | No stored data write | The member list still shows no email | The list is part of the defect |

## Consequences

- The owner sees their email in the member list after their next connect.
- A self-invite gets 409 at once, with no reconnect.
- The update writes an existing column and needs no migration.
- sync-server moves to 0.18.8.

## Related ADRs

- ADR-0014 - related-to
- ADR-0084 - related-to
