# Design - 0000229-invite-username

## Feature
- Problem: an invited person meets a Keycloak profile page with an empty Email field. They never pick the username, which the server derives from their address.
- Adoption mode: standard-iterative (source in `src/` beside `plan/_archive/`)
- Track: full
- Feature ID: 0000229-invite-username
- Version: 0.63.0 (minor, from 0.62.0)
- Discovery: see `plan/current/discovery.md`

## Product Layer
- User stories:
  - US-001: As an invited person, I see my invited address filled in on one set-up form, so that I never retype it.
  - US-002: As an invited person, I pick a unique username with a live tick or cross, so that the name is mine.
  - US-003: As an invited person, I may give a different address, so that the account uses the address I read, once I prove it.
  - US-004: As a team Owner, I see a renamed person's new name everywhere, so that nothing breaks or goes stale.
  - US-005: As the person who runs the server, I run `team-setup.sh` once after the update, so that the live realm allows the new set-up.
- The human's rules (2027-01-01) are in `discovery.md`, and ADR-0233 to ADR-0235 quote them.
- Constraints: no self-registration, no destructive schema change, and the account page email change of 0000166 stays.
- Integrations: Keycloak admin API, SMTP through Keycloak.

## Architecture Layer
- Latency target: the username check answers within 1 second.
- Availability target: a failed set-up changes nothing, and the page asks again.
- Scalability target: not constrained
- Security: OIDC as today. The set-up routes serve only the signed-in person, and only while their account holds the realm role `account-setup`. The check answers yes or no, at most 30 times a minute for each person. An address refusal says "not available" and nothing more.
- Data privacy: addresses, usernames, and names, internal. No address in a log.
- Observability: `account-setup-done` logs the outcome and whether the address changed, never the address or the name.
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, Node.js, React with Vite, Keycloak 26.4, PostgreSQL, Vitest, Playwright, axe.
- Components: sync-server (set-up API, team directory, invite delivery), canvas-web (set-up page, names), deploy (realm files, user profile, `team-setup.sh`).
- Data ownership: the sync-server team directory owns Keycloak users, realm roles, and the user profile. The sync-server access store owns invites and members.
- Deployment: Docker Compose. A live realm needs `team-setup.sh` once.
- API versioning: three new routes under `/api/v1/team/me`.

## Design decisions
- The set-up form is an app page, not a Keycloak page (ADR-0233). Keycloak keeps the password page only. The invite asks Keycloak for `VERIFY_EMAIL` and `UPDATE_PASSWORD`, and the new account holds `account-setup`.
- The app page shows the address from the account, a username prefilled with the current one, and the first and last name. One form holds every field but the password.
- `GET /api/v1/team/me/setup`, `GET /api/v1/team/me/username-availability?name=`, and `PUT /api/v1/team/me/setup`. Keycloak's own uniqueness check on the update is the final word, so a race ends in 409 `username-taken`.
- The realm allows username editing (the human's "yes"). A username policy allows `a-z`, `0-9`, `.`, `_`, and `-`, 3 to 64 characters, starting with a letter or digit, and never `service-account-` (ADR-0234). The first and last name turn optional in the realm, so Keycloak's `VERIFY_PROFILE` page never shows. The app page requires them.
- A changed address (ADR-0235): the server refuses an address that another account holds with 409 `email-unavailable`. It stores the new address unverified, adds the `VERIFY_EMAIL` required action, sends the link, and ends the sessions. Keycloak then refuses sign-in until the link is used. The page says so and offers a sign-in that sends the link again.
- At set-up, the board invites to the invited address turn into memberships, because the invite link proved that address.
- Names follow a rename: history and chat show the name from the board's people list by subject, with the stored name as a fallback. Viewers refresh their entry too, and canvas-web reads the name from each renewed ID token.
- The root cause of the empty field stays open: no local realm reproduces it. The Keycloak profile page leaves the invite path, and the browser test proves the address shows.

## Component Paths
- src/sync-server/
- src/canvas-web/
- src/board-model/
- src/e2e/
- deploy/
- docs/
- plan/
- README.md
- CHANGELOG.md
- product.yml

## Scope
- In: the set-up page and API, the username policy, the changed address, renames, realm files, `team-setup.sh`, and the guides.
- Out: a password field in the app, renames from the app's account page.
- Deferred: nothing deferred.

## Assumptions
- Keycloak marks the address verified when the person follows an invite link with `VERIFY_EMAIL` - impact if wrong: the person gets a second verification email. The browser test checks it.
- A realm import accepts the user profile as a component - impact if wrong: the test realm keeps the stock profile. The Keycloak suite checks it.

## Risks
- A live username outside the new policy meets Keycloak's profile page at the next sign-in. Likelihood low, impact low. `add-user.sh` and the Team page already use the same characters.
- Until `team-setup.sh` runs, the live realm lacks `account-setup`, and an invite creates the account without it. Likelihood high, impact low. The person lands on the board with the derived name, and the guide names the step.
- The check could help list usernames. Likelihood low, impact low. Only a person in set-up reaches it, at 30 a minute.

## Dependencies
- Upstream: Keycloak 26.4 admin API and user profile.
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - setup-page | ravintio-implement | server API and page |
| REQ-002 - username-check | ravintio-implement | server API and page |
| REQ-003 - changed-address | ravintio-implement | server rules |
| REQ-004 - renames | ravintio-implement | names across components |
| REQ-005 - realm-and-guide | ravintio-implement | realm files, script, docs |

## Repo Instructions
None

## Confirmation

Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 01 Jan 2027 @ 12:18 PM UTC
