---
title: "ADR 0182: Your account page"
summary: "A person changes their own name and email at /account. A new email waits until they open a link sent to the new address, and a password change runs on the sign-in service's own page."
status: "accepted"
component: "sync-server"
version: "0.1.0"
---
# ADR-0182 - Your account page

**Feature:** 0000166-account-page
**Decided by:** agent, from the design the human approved
**Date:** 2026-12-27T09:00:00Z

## Context

A person had no page of their own. Only Owners and Admins saw the team page, where they could edit their own row. A Member could not change their name, email, or password at all. The design handoff gives the app an account page, `Account.dc.html`. It shows the name, email, username, and team role, and a waiting email change. Its password section sends the person to the sign-in page and back.

The team API already reads the caller at `GET /api/v1/team/me`. It changes a person through `PATCH /api/v1/team/people/{id}`. An Admin's or a Member's new email applied at once, unverified, and Keycloak's verify-email email asked them to confirm it (ADR-0173). An Owner's new email waited three days, and the old address could block it (ADR-0176).

## Decision

### The page

- `/account` shows **Your account** behind the sign-in. The user menu links to it as **Your account** on the board and in the header of every other page.
- A **Profile** card holds **First name**, **Last name**, and **Email** fields, the username, the team role, and **Save changes**. Keycloak keeps the first and last name apart, so the page shows two fields where the artboard shows one.
- The page offers no way to set the team role.
- A person the team API doesn't know sees their name, username, and email from the ID token, read-only. That covers a `403 not-in-team` and a server without the team API.
- A **Password** card holds **Change password**. It sends an OpenID Connect sign-in request with `kc_action=UPDATE_PASSWORD`, and returns to `/account`. The sign-in theme of ADR-0180 already styles that page, with **Save password and continue** and **Cancel**.
- The callback carries `kc_action_status`. The page then says the password changed, or that the person kept it.
- The page leads back to the home page, because it has no record of the board the person came from.

### The routes

- `PATCH /api/v1/team/me` changes the caller's own `firstName`, `lastName`, and `email`. The server checks each field with the team API's rules. A `role` key answers `403 not-allowed`, and any other key answers `400 invalid-body`.
- `GET /api/v1/team/me` adds `pendingEmail`, the caller's own waiting change, or null.
- Both routes keep the team API's checks: a person's sign-in, an allowed origin, the call limiter, and an enabled account. Agent tokens get `403 human-only`.

### A new email waits for its confirmation

- A person's own new email never applies before they open a link sent to the new address. That holds on the account page and on their own row of the team page.
- The server keeps the change in `pending_email_changes`, as for an Owner. Migration 009 adds `confirm_token_hash` and `confirmed_at`. A new request replaces the old one, so an older link stops working.
- The sync server's mailer sends the link to `/account/confirm-email?token=...`. The token holds 32 random bytes. The server stores only its SHA-256 hash and compares hashes in constant time. The link works for seven days.
- `POST /api/v1/team/email-change/confirm` takes the token with no sign-in, as the block route does. The page works in any browser, signed in or not.
- The old address hears of every own change too, with the block link of ADR-0176. A stolen session then can't move the address without the person's knowledge.
- On confirmation the server writes the address to Keycloak as verified. The link proved the mailbox, so Keycloak's verify-email email doesn't follow.
- An Owner's own change keeps ADR-0176 and also waits three days. It applies once it is both confirmed and due.
- The server refuses a taken address at the request and again at the confirmation. Nothing changes then.
- An Owner's or Admin's edit of someone else applies as before.

## Alternatives considered

| Alternative | Why rejected |
|-------------|--------------|
| Keycloak's `UPDATE_EMAIL` action | It would skip the three-day wait of ADR-0176. A stolen session and the thief's own mailbox would take an Owner's account. The app also can't see a change that waits inside Keycloak, so the page could not say that it waits. |
| Keycloak's verify-email email after the change | The address changes first and is confirmed after. The person could lose their sign-in address to a typing mistake. |
| Applying a new email at once, as for an Admin before | The design and the north star say a new email waits for its confirmation. |
| A separate `/api/v1/account` API | The team API already holds the caller check, the field rules, and the email change store. |
| Changing the password on the page | The app would handle the password. The sign-in service already checks the old session and the password rules. |

## Consequences

- A server without mail settings can't send the link, so a person's own new email never applies there. The page says the email did not go out.
- An Admin who edits their own email on the team page now waits for the link, as on the account page.
- A link older than seven days stops working. The person saves the address again to get a new one.
- Keycloak may ask the person to sign in again before the new password, when their sign-in is old.

## Related ADRs

- ADR-0173 - related-to
- ADR-0176 - related-to
- ADR-0180 - related-to

## Revision

2027-01-01, 0000229: the decider line now reads `agent` in the form that the consistency check reads. The decision holds. ADR-0233 puts the set-up routes beside this page's routes under `/api/v1/team/me`, as this ADR chose over a separate `/api/v1/account` API. ADR-0235 keeps this page's email change for later changes, and handles a changed address at set-up on its own.
