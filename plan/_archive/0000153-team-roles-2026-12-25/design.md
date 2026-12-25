# Design - 0000153-team-roles

## Feature
- Problem: only a person with a shell on the server can add or remove people, and the app has no team roles.
- Adoption mode: standard-iterative (signal: archives of earlier features)
- Feature ID: 0000153-team-roles
- Discovery: see `plan/current/discovery.md`
- Version: sync-server minor, to 0.19.0, for the team API. e2e 0.24.24. The product 0.24.104.

## Product Layer
- User stories:
  - US-001: As an Owner, I want to control the team, so that the right people use the app.
  - US-002: As an Admin, I want to add, update, and remove Members, so that I can help the Owners.
- Acceptance criteria confirmed: 4. See `requirements/req-001-team-api.md`.
- Constraints: team roles give no access to boards. Keycloak stays the only store of people.
- Integrations: the Keycloak admin API

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: up to 1,000 people in one team
- Security: the team API checks the caller's role in Keycloak on every call. Agent tokens can't call it.
- Data privacy: the API shows names and emails to Owners and Admins only
- Observability: a log line for each change, with the actor and target subjects
- Cost boundary: none

## Engineering Layer
- Stack: TypeScript on Node.js, Keycloak 26.4, and PostgreSQL
- Build target: node
- Components:
  - sync-server: the team API, the Keycloak client, the board handover, and token revocation.
  - e2e: the test realm, CI wiring, and component checks.
- Dependency order: the rules, the stores, the Keycloak client, then the routes.
- Data ownership: Keycloak owns people and team roles. The sync server owns canvas roles.
- Deployment: two new settings, `TEAM_CLIENT_SECRET` and `KEYCLOAK_URL`
- API versioning: `/api/v1/team`

## Scope
- In: the team API, its rules, the handover, the test realm, and tests against a real Keycloak
- Out: the admin page, editor invites, and mail set-up. Later rows hold them.
- Deferred: none

## Assumptions
- `manage-users` lets the service account give and take the two realm roles. Impact if wrong: role changes fail with 403. The Keycloak test proved it, and showed that role reads also need `view-realm`.

## Risks
- The client secret leaks: likelihood low, impact high. Mitigation: it lives only in the settings file, and Keycloak can rotate it
- An Admin promotes themselves: likelihood low, impact high. Mitigation: the rules refuse any team role from an Admin, and tests cover it
- The last Owner leaves: likelihood medium, impact high. Mitigation: the API refuses to demote or remove the last enabled Owner

## Dependencies
- Upstream: ADR-0013, ADR-0014, ADR-0019
- Downstream: 0000154 to 0000156
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - team-api | ravintio-implement | one component with tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 25 Dec 2026 @ 02:10 UTC
