---
title: "ADR 0234: Usernames people choose and change"
summary: "The realm lets people edit their username, with one username policy for every path. Names are optional in the realm. Each place that shows a person follows a rename through the subject."
status: "proposed"
component: "sync-server"
version: "0.1.0"
---
# ADR-0234 - Usernames people choose and change

**Feature:** 0000229-invite-username
**Component:** sync-server, canvas-web, deploy
**Decided by:** agent, on the human's request. The agent weighed the options below.
**Date:** 2027-01-01T12:20:08Z

## Context

ADR-0233 lets an invited person pick a username. The agent asked whether username editing should also let existing people rename themselves in the Keycloak account console. The human answered "yes" on 2027-01-01. The human also asked that usernames stay unique, and that nothing breaks after a rename.

An audit of the code found these places:

- Access, members, agent tokens, support requests, and the Team page key on the Keycloak subject. A rename changes none of them.
- `history.actor_name` and `canvas_conversation_messages.sender_name` keep the name from the moment of writing.
- The board's people list refreshes on an editor's connect only, and the chat prefers it over the live name.
- canvas-web keeps the username of the first ID token.
- `isServiceAccount` reads any username that starts with `service-account-` as a service account. A person who took such a name would drop off the Team page and lose their team role.

## Options

1. **Keep names frozen and block renames.** This goes against the human's "yes".
2. **Allow renames with Keycloak's stock username rules.** Stock rules allow a `service-account-` name and characters that the Team page refuses.
3. **Allow renames with one policy, and show names through the subject.**

## Decision

Option 3.

- The realm sets `editUsernameAllowed` to true.
- The realm's user profile holds one username policy. A username has 3 to 64 characters from `a-z`, `0-9`, `.`, `_`, and `-`. It starts with a letter or a digit and never with `service-account-`. The set-up page, the Team page, and `add-user.sh` check the same rule.
- The first and last name turn optional in the realm's user profile. Keycloak's `VERIFY_PROFILE` page then never interrupts the invite path. The set-up page and the Team page still require both.
- `deploy/server/user-profile.json` holds the profile. Both realm files carry the same profile, and a test keeps them equal. `team-setup.sh` applies the profile and `editUsernameAllowed` to a live realm.
- Names follow a rename:
  - The history panel and the conversation view show the name from the board's people list by subject. The stored name stays as the fallback for a subject the list lacks.
  - A viewer's connect refreshes a name that the people list already holds.
  - canvas-web reads `preferred_username` from each renewed ID token.
- No stored row changes, so the run needs no migration.

## Consequences

- People may rename themselves in the account console. The Team page shows the new name at its next load.
- A username outside the policy meets Keycloak's profile page at the next sign-in, where the person fixes it. The old Team page and `add-user.sh` rule differed from this policy in two cases only. One is names under 3 characters, which Keycloak already refused. The other is the `service-account-` prefix.
- A snapshot keeps the names of the moment it froze.
