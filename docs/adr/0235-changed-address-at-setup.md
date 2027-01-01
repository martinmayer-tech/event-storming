---
title: "ADR 0235: A changed address at set-up"
summary: "The invite link proves the invited address. A different address at set-up must belong to no other account, gets its own link, and blocks sign-in until the link is used. The board invites to the invited address become memberships at set-up."
status: "proposed"
component: "sync-server"
version: "0.1.0"
---
# ADR-0235 - A changed address at set-up

**Feature:** 0000229-invite-username
**Component:** sync-server, canvas-web
**Decided by:** agent, on the human's request. The agent weighed the options below.
**Date:** 2027-01-01T12:20:27Z

## Context

The set-up page of ADR-0233 shows the invited address and lets the person change it. The human said, on 2027-01-01:

```text
if the user changes their email address at registration, their new email address must be unique and must be validated before the account can be logged in. If matches the invitation email address, the invitation is the validation.
```

ADR-0182 says a changed address stays unproven until a link confirms it. Board invites are rows keyed by address. Opening a board with a verified matching address turns an invite into membership (ADR-0014, ADR-0099).

## Options for the board invites

1. **Leave them on the old address.** The person could never accept them, since the account no longer holds that address.
2. **Move them to the new address.** They would wait for the new link. A clash with an invite to the new address would need a merge rule.
3. **Turn them into memberships at set-up.** The person followed the invite link, so Keycloak holds the invited address as verified. That proof is the same one that opening the board uses.

## Decision

Option 3 for the invites, and these address rules:

- **Same address.** Keycloak marked it verified when the person followed the invite link. No second email goes out.
- **Changed address.** The server checks the new address against every other account. If another account holds it, the server answers 409 `email-unavailable` and the page says "This address is not available." It says nothing about why.
- The server then, in order:
  1. Turns each pending board invite to the invited address into a membership of the account.
  2. Saves the username, the names, and the new address, unverified, in one Keycloak update. Keycloak's own uniqueness check settles a race with 409 `email-unavailable`.
  3. Removes `account-setup` and adds the `VERIFY_EMAIL` required action.
  4. Asks Keycloak to email the verification link, which ends on the board.
  5. Ends the account's sessions.
- Keycloak refuses sign-in until the person uses the link. At each sign-in attempt, its own page sends the link again.
- The set-up page then says where the link went and that sign-in waits for it. It offers **Sign in to get a new link**, which leads to that Keycloak page.

## Consequences

- ADR-0182 holds: the new address stays unproven until its link works.
- A person who mistypes the new address can't sign in. An Owner or Admin fixes the address on the Team page, which sends a new link (ADR-0182).
- The membership rows keep the invited address, as rows do after any address change.
