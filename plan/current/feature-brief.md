---
title: "Feature Brief - An invited person picks a username"
summary: "The invite link ends on an app page that shows the invited address, asks for a unique username with a live check, and handles a changed address."
status: "approved"
version: "0.1.0"
---
# Feature Brief - An invited person picks a username

**Feature ID:** 0000229-invite-username

## Business Goal

An invited person set a password and then met Keycloak's "Update Account Information" page with an empty Email field. They typed the address in. The server also picked their username from the local part of the address, so people from different domains collide, and nobody ever sees the name. The human wants each person to pick a unique username while they still sign in with their email.

## The human's decisions

All on 2027-01-01. The ADRs quote them in full.

- "We allow many domains so this won't scale. We need people to pick a unique username."
- The realm lets people sign in with their email address. The username appears only on the Team page.
- Existing people may rename themselves in the Keycloak account console: "yes".
- The username may go on either page, or all fields on one form.
- The username check runs before submission, with a tick or a cross, and a taken name blocks the form.
- A changed address must be unique and proven before the account signs in. The invitation proves the invited address.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Set-up page | As an invited person, I see my invited address filled in on one set-up form, so that I never retype it. | must-have | 1 |
| Chosen username | As an invited person, I pick a unique username with a live tick or cross, so that my name is mine on the Team page. | must-have | 1 |
| Changed address | As an invited person, I may give a different address, so that the account uses the address I read, once I prove it. | must-have | 1 |
| Renames hold | As a team Owner, I see the new name wherever a person shows after they rename themselves, so that nothing breaks or goes stale. | must-have | 1 |
| Server steps | As the person who runs the server, I run `team-setup.sh` once after the update, so that the live realm allows the new set-up. | must-have | 1 |

## Waves

| Wave | Features Included | Ships When |
|------|-------------------|------------|
| 1 | All | One PR, green CI |

## Target Architecture

### Components

| Component | Type | New or Existing | Responsibility |
|-----------|------|-----------------|---------------|
| sync-server | microservice | existing | Set-up and username API, invite delivery, team directory |
| canvas-web | microfrontend | existing | Set-up page, session name, history and chat names |
| deploy | configuration | existing | Realm files, user profile, `team-setup.sh` |

### Data Ownership

| Data Store | Owner Component | Shared With |
|------------|----------------|-------------|
| Keycloak users, realm roles, and the user profile | sync-server (team directory) | none |
| `canvas_invites` and `canvas_members` | sync-server | none |

### Integration Points

| From | To | Method | Contract |
|------|-----|--------|----------|
| canvas-web | sync-server | REST | `src/sync-server/docs/openapi.yaml` |
| sync-server | Keycloak | Admin REST | Keycloak 26.4 admin API |

## Stack

TypeScript, Node.js, React with Vite, Keycloak 26.4, PostgreSQL, Vitest, Playwright, axe.

## Scope Boundaries

### In Scope
- An app set-up page after the password page, for accounts that an invite created.
- A live username check with a tick or a cross, and a server refusal of a taken name.
- A changed address: uniqueness, a verification link, no sign-in until it is used, and the board invites.
- Username editing in the realm, a username policy, optional names in the realm user profile, and `team-setup.sh`.
- Names that follow a rename: history, chat, the board's people list, and the signed-in name.

### Out of Scope
- A password field in the app. Keycloak keeps the password page.
- Renaming from the app's own account page. The Keycloak account console covers it.

### Deferred
- Nothing deferred.

## Non-Functional Requirements

| NFR | Target | Measurement |
|-----|--------|-------------|
| Latency | The username check answers within 1 second | Unit tests and the browser suite |
| Security | The check answers only yes or no, only to a person in set-up, at most 30 times a minute | Unit tests |
| Accessibility | The tick and the cross carry text for screen readers, and the page passes axe | canvas-web tests |

## Constraints and Assumptions

### Constraints
- No destructive schema change. No self-registration. ADR-0182 stays: a changed address is unproven until a link confirms it.
- Nobody imports the live realm again, so `team-setup.sh` applies each realm change.

### Assumptions
- Keycloak marks the address verified when the person follows the invite link with `VERIFY_EMAIL`.

## Scenario Paths

**Happy path:** An Owner invites a new address. The person follows the email link, sets a password, and lands on the set-up page. It shows the invited address and a suggested username with a tick. They add their name, keep or change the username, and the board opens.

**First-run path:** A live realm from before this run lacks the set-up role and username editing. Until `team-setup.sh` runs, the invite still creates the account and sends the email, and the person lands on the board without the set-up page.

**Error / sad path:** Someone else takes the name between the check and the submission. The server refuses it, the field shows a cross with "taken", and the form asks again.

**Cross-session continuity:** The set-up role stays on the account until the form succeeds. If the person closes the tab, the set-up page comes back at the next sign-in.

## Acceptance Criteria

- [ ] The invite email path shows the invited address filled in on the set-up page, proven by a browser test that follows the emailed link.
- [ ] As the person types, a tick or a cross next to the username shows whether the name is well formed and free.
- [ ] The submit button stays disabled while someone holds the name or its form breaks the rules.
- [ ] If someone takes the name between the check and the submission, the server refuses it and the form asks again.
- [ ] The tick and the cross carry text for screen readers, and the page passes axe.
- [ ] The availability check answers only yes or no, to a person in set-up, with a rate limit, as the OpenAPI file says.
- [ ] An unchanged address needs no second email, and Keycloak marks it verified.
- [ ] A changed address must belong to no other account, or the form says "not available" and nothing more.
- [ ] A changed address gets its own link, and the account can't sign in until the link is used. The page says so and offers a resend.
- [ ] The board invites to the invited address become memberships of the account at set-up.
- [ ] Sign-in by email keeps working, and the Team page and `add-user.sh` keep working.
- [ ] After a rename, history, chat, the people list, and the signed-in name show the new name, and no one can take a `service-account-` name.
