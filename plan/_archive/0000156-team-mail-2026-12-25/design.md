# Design - 0000156-team-mail

## Feature
- Problem: Keycloak sends no set-up email, and the server has no team features.
- Adoption mode: standard-iterative (signal: archives of earlier features)
- Feature ID: 0000156-team-mail
- Discovery: see `plan/current/discovery.md`
- Version: e2e 0.24.26, for the rehearsal and the deploy tests. The product stays at the highest component version.

## Product Layer
- User stories:
  - US-001: As an Owner, I want a new person to get the set-up email. Then they can sign in without a password from me.
  - US-002: As the person who runs the server, I want one script that turns on the team features. Then my server gets them without a new realm.
- Acceptance criteria confirmed: 4. See `requirements/req-001-team-mail.md`.
- Constraints: the script changes nothing that the realm needs for sign-in. It never prints a secret.
- Integrations: SMTP, and Mailpit for local use

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: the client secret and the SMTP password reach Keycloak through the script's input, never a command line
- Data privacy: Mailpit keeps mail in memory and listens on the loopback address only
- Observability: the script prints each step it takes
- Cost boundary: an SMTP account from a mail provider, chosen by the person who runs the server

## Engineering Layer
- Stack: Docker Compose, Keycloak 26.4, and POSIX shell
- Build target: none
- Components:
  - deploy: Mailpit in the local file, the server realm, `setup.sh`, `compose.server.yml`, and `team-setup.sh`.
  - e2e: the deploy tests, the Keycloak mail test, and the rehearsal.
- Dependency order: local mail, the server files, the script, then the rehearsal.
- Data ownership: Keycloak holds the SMTP settings in its database
- Deployment: one new script, and six new settings in `deploy/server/.env`
- API versioning: none

## Scope
- In: local mail, server mail settings, the team client on the server, and the first Owner
- Out: a mail provider account, which the person who runs the server chooses
- Deferred: none

## Assumptions
- Keycloak fills `${TEAM_CLIENT_SECRET}` into the realm on import, as it does `${CANVAS_ORIGIN}`. Impact if wrong: a new server's team API answers 502 until `team-setup.sh` runs.

## Risks
- A secret shows in a process list: likelihood low, impact high. Mitigation: the script passes secrets through its input, as `add-user.sh` does
- The script breaks a live realm: likelihood low, impact high. Mitigation: it only adds roles and a client, sets SMTP, and grants one role. The rehearsal runs it on a server that imported its realm already

## Dependencies
- Upstream: ADR-0165, ADR-0169
- Downstream: none
- Approved dependencies: the `axllent/mailpit` image for local use

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - team-mail | ravintio-implement | deploy files with tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 25 Dec 2026 @ 10:16 UTC
