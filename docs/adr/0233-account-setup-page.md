---
title: "ADR 0233: The set-up page of an invited account"
summary: "An invited account finishes its set-up on an app page after the Keycloak password page. The page shows the invited address, asks for a unique username with a live check, and asks for the first and last name. The invite no longer asks Keycloak for its profile page."
status: "proposed"
component: "sync-server"
version: "0.1.0"
---
# ADR-0233 - The set-up page of an invited account

**Feature:** 0000229-invite-username
**Component:** sync-server, canvas-web
**Decided by:** agent, on the human's request. The agent weighed the options below.
**Date:** 2027-01-01T12:19:50Z

## Context

An invite that creates an account asks Keycloak for `VERIFY_EMAIL`, `UPDATE_PROFILE`, and `UPDATE_PASSWORD` (ADR-0232). On the live server, page 2, "Update Account Information", showed an empty Email field, and the person typed the address in.

The agent could not reproduce the empty field. Throwaway Keycloak 26.4.7 containers ran both realm files with Mailpit. Each of these paths filled the field in:

- curl
- a real browser
- a resend in the same session
- a refused password

Keycloak renders that page from the stored account. So an empty field means the account held no address, or the live realm differs. This run has no access to the live realm.

The server also derives the username from the local part of the address, and the person never sees it. The human said, on 2027-01-01:

- "We allow many domains so this won't scale. We need people to pick a unique username."
- The realm lets people sign in with their email address. The username appears only on the Team page.
- "Happy to add username on either and even for all to be entered on a single form."

```text
username must be prompted for again if not unique so must be verified as available before submission. suggest a cross or tick next to the username if correctly formatted and available. blocks submission if not available.
```

## Options

1. **Keycloak's profile page with username editing on.** Keycloak shows a username field once the realm allows edits. A live tick needs script in a custom theme and an unsigned check that anyone on the internet could call. The page can't change the address under ADR-0235's rules, and it can't move board invites.
2. **A custom Keycloak page with every field, the password too.** Keycloak runs the password and the profile as two required actions, so one form needs a Java extension. The stack has none.
3. **An app page after the password page.** The person has signed in by then, so the check and the update run as that person. The sync server applies the address rules of ADR-0235.

## Decision

Option 3.

- An invite that creates an account asks Keycloak for `VERIFY_EMAIL` and `UPDATE_PASSWORD` only. So does an invite to an unverified account with no first name. The account gets the realm role `account-setup`.
- After sign-in, canvas-web reads `realm_access.roles` from the access token. With `account-setup` it shows the set-up page before any other page.
- The page is one form:
  - **Email**, filled in from the account and open to change
  - **Username**, filled in with the current one, with a tick or a cross
  - **First name** and **Last name**, both required
- The tick and the cross follow the name as the person types. The text beside them reads "Available", "Taken", or the format rule. A polite live region announces it. **Finish set-up** stays disabled until the name is available and every field holds a value.
- The sync server routes:
  - `GET /api/v1/team/me/setup` returns the address, the username, and the names of a person in set-up.
  - `GET /api/v1/team/me/username-availability?name=` answers `available` true or false, with `reason` `format` or `taken`. The person's own current name counts as available.
  - `PUT /api/v1/team/me/setup` saves the form. Keycloak's own uniqueness check on the update decides a race. If someone took the name meanwhile, the route answers 409 `username-taken` and the page asks again.
- Each route serves only a signed-in person whose account holds `account-setup`. Anyone else gets 403 `not-in-setup`. The check allows 30 calls a minute for each person.
- A successful set-up removes `account-setup`, renews the token, and opens the page the link asked for.
- For the empty field, the invite path no longer uses the Keycloak profile page. The browser suite follows the emailed link and checks that the set-up page shows the invited address.

## Consequences

- The invite email lists two Keycloak steps and then the set-up page.
- A live realm without `account-setup` still creates accounts. Those people skip the set-up page until `team-setup.sh` runs.
- The cause of the empty field on the live realm stays unknown. If it returns elsewhere, the agent needs the live realm's user profile and the account's stored address to find it.
