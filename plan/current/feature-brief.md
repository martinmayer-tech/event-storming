---
title: "Feature Brief - A board invite sends an email"
summary: "An invite emails the person. A person with no account gets a guest or member account and a set-password link that opens the board."
status: "approved"
version: "0.1.0"
---
# Feature Brief - A board invite sends an email

**Feature ID:** 0000228-board-invite-email

## Business Goal

The human invited two addresses as Editors from the Share panel. The panel said "Invited · hasn't signed in yet", but no email went out, and neither address had an account. The human said the invite should invite them if they are not members. An invite must reach the person, and the panel must say what happened.

## The human's decisions

- 2027-01-01 00:58 UTC: "for new users it should ask team owners and admins if they should be a board guest or team member. Board owner invites from a member should always be guest only."
- 2027-01-01 01:00 UTC: "we can always make a board guest a team member later."

These two rules settle who may cause an account to be created. ADR-0231 records them.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Board guests | As a team Owner, I let a board guest open only the boards they are invited to, so that outsiders never see the team. | must-have | 1 |
| Invite a new address | As a board owner, I invite an address with no account, so that the person gets an account and a link that opens the board. | must-have | 1 |
| Invite an existing person | As a board editor, I invite someone who has an account, so that they get an email with a link to the board. | must-have | 1 |
| Delivery status and resend | As an inviter, I see whether the email went out and can send it again, so that I know the person heard. | must-have | 1 |
| Agent invites | As an agent with an editor token, I invite through the API, so that I share a board as an editor person can. | must-have | 1 |
| Promote a guest | As a team Admin, I make a board guest a team member, so that they keep their account and boards. | must-have | 1 |
| Server guide | As the person who runs the server, I read how invites create accounts, so that I know when to run `add-user.sh`. | should-have | 1 |

## Waves

| Wave | Features Included | Ships When |
|------|-------------------|------------|
| 1 | All | One PR, green CI |

## Target Architecture

### Components

| Component | Type | New or Existing | Responsibility |
|-----------|------|-----------------|---------------|
| sync-server | microservice | existing | Invite delivery, guest rules, team API |
| canvas-web | microfrontend | existing | Share panel, Team page, home page |

### Data Ownership

| Data Store | Owner Component | Shared With |
|------------|----------------|-------------|
| Keycloak users and realm roles | sync-server (team directory) | none |
| `canvas_invites` | sync-server | none |

### Integration Points

| From | To | Method | Contract |
|------|-----|--------|----------|
| canvas-web | sync-server | REST | `src/sync-server/docs/openapi.yaml` |
| sync-server | Keycloak | REST admin API | users, realm roles, execute-actions email |
| sync-server | SMTP | SMTP | the board-link and promotion emails |

## Stack

| Concern | Decision |
|---------|----------|
| Language | TypeScript |
| Runtime | Node.js |
| Framework | Hocuspocus and the Node HTTP server |
| Frontend | React with Vite |
| Database | PostgreSQL, no schema change |
| ORM | none |
| Testing | Vitest, Playwright |
| IaC | none |
| Cloud | none |
| Compute | Docker Compose |
| CI | GitHub Actions |
| Build target | docker |

## Scope Boundaries

### In Scope
- A `guest` team role, held as the realm role `board-guest`.
- Invite delivery for both paths, the mail-off and mail-fail cases, and a resend route.
- Agent editor tokens invite, and create guests only.
- Promotion of a guest on the Team page, with a notice email.
- OpenAPI, `docs/agent-api.md`, `deploy/server/README.md`, both realm files, and `team-setup.sh`.

### Out of Scope
- An MCP tool for invites.
- Self-registration. The realm keeps `registrationAllowed: false`.

### Deferred
- Storing whether an invite email went out on the invite row. Nothing depends on it.

## Non-Functional Requirements

| NFR | Target | Measurement |
|-----|--------|-------------|
| Latency | An invite answers within 5 seconds with mail on | The mailer timeout and the integration tests |
| Security | Only team Owners and Admins create team members. Guests and agents never create a team member | Unit and integration tests |

## Constraints and Assumptions

### Constraints
- No destructive schema change. No self-registration.
- Keycloak sends the set-password email. The sync server sends the board-link and promotion emails.

### Assumptions
- The live realm has SMTP set for Keycloak and the sync server, as the human states.

## Scenario Paths

**Happy path:** An owner who is a team Admin invites a new address as Editor and picks Board guest. The server creates a guest account and Keycloak emails a set-password link. The panel says the invitation went out. The person sets a password and the board opens.

**First-run path:** A live realm from before this run has no `board-guest` role. Until `team-setup.sh` runs, account creation from an invite fails with a clear reason and the invite row stays.

**Error / sad path:** Mail is off or fails. The invite row stays, the panel says the email did not go out, and **Send email again** retries.

**Cross-session continuity:** The server stores the invite row before any mail goes out. A failed account creation or mail leaves the row, and a resend finishes the work.

## Acceptance Criteria

- [ ] An invite to an address with no account creates a guest or member account by the human's rules. Keycloak sends the set-password email, which ends on the board.
- [ ] An invite to an existing account emails a link to the board.
- [ ] The Share panel says whether the email went out, says why not, and offers **Send email again** on a pending invite.
- [ ] A guest can't create a board or reach the team routes, and the Team page and Share panel show guest and member.
- [ ] An Owner or Admin turns a guest into a member on the Team page, and the person gets a notice email.
- [ ] Agents invite through the API with the same rules, guest only, as the OpenAPI file and `docs/agent-api.md` say.
