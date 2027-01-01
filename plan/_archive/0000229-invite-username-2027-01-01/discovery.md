---
title: "Discovery - 0000229-invite-username"
summary: "Raw discovery-pass findings for the invite set-up page, the empty email field, and a chosen username."
---
# Discovery - 0000229-invite-username

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `source in src/ beside plan/_archive/` |
| Git pre-flight | `feat/0000229-invite-username, cut from origin/main at 6a4b1131` |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.62.0`. `releaseSize: large`. Last archive: `plan/_archive/0000228-board-invite-email-2027-01-01`. Backlog: none open.
- Repo instructions (`ravintio-overrides/instructions/`): none.
- The human tested the live server after 0000228. The invite email opens Keycloak 26.4 pages. Page 1 asks for the password. Page 2, "Update Account Information", showed an empty Email field, and the person typed the address.
- `inviteDelivery.ts` asks Keycloak for `VERIFY_EMAIL`, `UPDATE_PROFILE`, and `UPDATE_PASSWORD`. `inviteUsername()` builds the username from the local part of the address, so `alice@a.com` and `alice@b.com` become `alice` and `alice-2`. The realm sets no `editUsernameAllowed`, so the person never sees the name.
- Reproduction on 2027-01-01, with throwaway Keycloak 26.4.7 containers and Mailpit:
  - Both realm files, the test realm and the server realm, fill in the Email field on page 2. The checks covered curl and a real browser, a resend opened in the same session, and a password refused once.
  - Keycloak's `UpdateProfile.requiredActionChallenge` renders the form from the stored account, and the template prints that value. An empty field means the account held no address at that moment, or the live realm differs from both files.
  - Keycloak's own `VERIFY_PROFILE` action shows the same page at sign-in whenever a required attribute is missing. The stock user profile requires the first and last name for people, so removing `UPDATE_PROFILE` from the email alone does not remove the page.
  - With the `UPDATE_EMAIL` action on, Keycloak hides the field rather than leaving it empty. A browser signed in as someone else gets "You are already authenticated as different user".
- Nobody imports the live realm again. `team-setup.sh` applies realm changes with `kcadm`.
- Usernames: the sync server keys access, members, tokens, and support on the Keycloak subject. It stores names at write time in `history.actor_name` and `canvas_conversation_messages.sender_name`. The board's `people` map refreshes on an editor's connect only. `isServiceAccount` treats any username that starts with `service-account-` as a service account. canvas-web keeps the first ID token's username.
- Board invites are rows keyed by address. An invite turns into membership when a person with that verified address opens the board (ADR-0014, ADR-0099).
- Human decisions, 2027-01-01, in order:
  - "We allow many domains so this won't scale. We need people to pick a unique username."
  - "The realm lets people sign in with their email address, so nobody has to remember the username. The username appears only on the Team page."
  - On existing people renaming themselves in the account console: "yes".
  - "Happy to add username on either and even for all to be entered on a single form."
  - The live username check and the address change, quoted below.

```text
username must be prompted for again if not unique so must be verified as available before submission. suggest a cross or tick next to the username if correctly formatted and available. blocks submission if not available.
```

```text
if the user changes their email address at registration, their new email address must be unique and must be validated before the account can be logged in. If matches the invitation email address, the invitation is the validation.
```

- Constraining ADRs: ADR-0014, ADR-0099, ADR-0169, ADR-0172, ADR-0173, ADR-0180, ADR-0182, ADR-0231, ADR-0232.
