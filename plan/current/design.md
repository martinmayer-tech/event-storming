# Design - 0000228-board-invite-email

## Feature
- Problem: a board invite sends no email, and an address with no account can never accept it.
- Adoption mode: standard-iterative (source in `src/` beside `plan/_archive/`)
- Track: full
- Feature ID: 0000228-board-invite-email
- Version: 0.62.0 (minor, from 0.61.1)
- Discovery: see `plan/current/discovery.md`

## Product Layer
- User stories:
  - US-001: As a team Owner, I let a board guest open only the boards someone shares with them, so that outsiders never see the team.
  - US-002: As a board owner, I invite an address with no account, so that the person gets an account and a board link.
  - US-003: As a board editor, I invite someone who has an account, so that they get an email with a link to the board.
  - US-004: As an inviter, I see whether the email went out and can send it again, so that I know the person heard.
  - US-005: As an agent with an editor token, I invite through the API, so that I share a board as an editor person can.
  - US-006: As a team Admin, I make a board guest a team member, so that they keep their account and boards.
  - US-007: As the person who runs the server, I read how invites create accounts, so that I know when to run `add-user.sh`.
- The human's rules (2027-01-01): Owners and Admins choose guest or team member for a new person. An invite from a member creates a guest. A guest can become a team member later.
- Constraints: no self-registration, no destructive schema change.
- Integrations: Keycloak admin API, SMTP.

## Architecture Layer
- Latency target: an invite answers within 5 seconds with mail on.
- Availability target: an invite row lands even when Keycloak or SMTP fails.
- Scalability target: not constrained
- Security: OIDC people and scoped agent tokens as today. Only team Owners and Admins create team members. Team Members, guests with no right, and agent editor tokens create guests at most. Guests create no accounts.
- Data privacy: email addresses and names, internal. No secret leaves the server in a response or a log.
- Observability: each delivery logs `invite-delivered` with the account outcome and the mail outcome, never the address.
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, Node.js, React with Vite, Keycloak, PostgreSQL, Vitest, Playwright.
- Components: sync-server (invite delivery, guest rules, team API), canvas-web (Share panel, Team page, home page).
- Data ownership: the sync-server team directory owns Keycloak users and realm roles. The sync-server access store owns `canvas_invites`.
- Deployment: Docker Compose. A live realm needs `team-setup.sh` once for the `board-guest` role.
- API versioning: additive fields and one new route under `/api/v1`.

## Design decisions
- Team role `guest` is the realm role `board-guest`. Owner and Admin win over it. Setting `member` drops it (ADR-0231).
- A guest reaches only the boards they belong to. A guest can't create a board, can't reach team routes other than `me`, and can't inherit boards.
- Invite delivery (ADR-0232):
  - An account with a verified email gets a board-link email from the sync server mailer.
  - An account with an unverified email gets the Keycloak set-password email again, which ends on the board.
  - No account: an Owner or Admin creates a guest or member, as the body's `account` says (default guest). A Member or an agent editor token creates a guest. A guest creates no account.
  - With no team directory the server sends the board-link email and says the account is unknown.
- `PUT /invites/{email}` answers with a `delivery` object. `POST /invites/{email}/email` sends it again.
- A promotion from guest to member on the Team page sends a notice email from the sync server mailer, and no set-password email.

## Component Paths
- src/sync-server/
- src/canvas-web/
- src/e2e/
- deploy/
- docs/
- plan/
- README.md
- CHANGELOG.md
- product.yml

## Scope
- In: the guest role, invite delivery, resend, agent invites, promotion, docs, realm files, and `team-setup.sh`.
- Out: an MCP invite tool, self-registration.
- Deferred: a stored mail status on the invite row (nothing blocks on it).

## Assumptions
- Keycloak accepts an admin-created user with no first or last name - impact if wrong: account creation fails and the panel says so. The Keycloak suite in CI checks it.
- The `canvas-web` client allows `{appUrl}/*` redirects - impact if wrong: the set-password email ends on the home page.

## Risks
- Inviting reveals whether an address has an account. Likelihood medium, impact low. Only board editors invite, and the call limiter applies.
- A live realm without `board-guest` refuses guest creation. Likelihood high until `team-setup.sh` runs, impact medium. The panel names the failure and the guide names the step.
- An editor could resend set-password mail to an unverified account. Likelihood low, impact low. The mail goes only to the account's own address.

## Dependencies
- Upstream: Keycloak 26 admin API, SMTP.
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - guest-role | ravintio-implement | server rules and UI |
| REQ-002 - invite-new-account | ravintio-implement | server delivery |
| REQ-003 - invite-existing-account | ravintio-implement | server delivery |
| REQ-004 - delivery-status-and-resend | ravintio-implement | API and Share panel |
| REQ-005 - agent-invites | ravintio-implement | API and docs |
| REQ-006 - promote-guest | ravintio-implement | team API and Team page |
| REQ-007 - server-guide | ravintio-implement | docs |

## Repo Instructions
None

## Confirmation

Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 01 Jan 2027 @ 01:01 AM UTC
