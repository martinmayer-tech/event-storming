---
title: "ADR 0231: Board guests"
summary: "A board guest is a person with the realm role board-guest. A guest opens only the boards shared with them, creates no board, and sees no team feature. Owners and Admins choose guest or member for a new person. Members and agents create guests at most, and a guest creates no account. An Owner or Admin can make a guest a member later."
status: "accepted"
component: "sync-server"
version: "0.1.0"
---
# ADR-0231 - Board guests

**Feature:** 0000228-board-invite-email
**Component:** sync-server
**Decided by:** agent, on the human's rules. The agent weighed the options below.
**Date:** 2027-01-01T01:03:00Z

## Context

A board invite to an address with no account never reached anyone (0000228). The realm allows no self-registration, and only the Team page or `add-user.sh` creates accounts. Every person without a team realm role counts as a team Member (ADR-0169). So an invite that creates an account would have made every invited outsider a team Member.

The human set two rules on 2027-01-01:

- 00:58 UTC: "for new users it should ask team owners and admins if they should be a board guest or team member. Board owner invites from a member should always be guest only."
- 01:00 UTC: "we can always make a board guest a team member later."

## Decision

- The team role `guest` is the Keycloak realm role `board-guest`. `team-owner` and `team-admin` win over it. A person with none of the three is a `member`, as before.
- Setting a role holds exactly one of the three realm roles, or none for `member`.
- A guest:
  - opens only the boards whose member list or invites hold them, as every person does (ADR-0014)
  - can't create a board. People create a board by opening a new board id, so the server refuses a guest's connection to an unknown id with the reason `guest`.
  - reaches `GET` and `PATCH /api/v1/team/me` only. Every other team route answers 403 `not-allowed`, as for a Member.
  - never inherits boards (`mayInherit` takes Owners and Admins only).
- Who may cause an invite to create an account:

  | Inviter | New account |
  |---------|-------------|
  | Team Owner or Admin | guest or member, as the inviter chooses. The default is guest |
  | Team Member | guest only |
  | Agent editor token | guest only |
  | Board guest | none. The panel names the board owner and the team Owners and Admins |
  | A server with no team directory | none. The server guide names `add-user.sh` |

- An Admin manages Members and guests. An Admin grants `member` or `guest`. An Owner manages and grants every role but another Owner's, as before (ADR-0174).
- An Owner or Admin makes a guest a member on the Team page. The person keeps the account and every board. The sync server emails a notice when mail is on, and no set-password email goes out.
- The Team page shows **Board guest** in the role column. The Share panel shows **Board guest** beside a member who is a guest.
- `team-setup.sh` adds `board-guest` to a live realm. Both realm files list it for a new realm.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Any editor creates team Members | One rule | Outsiders join the team | The human's rules |
| Only Owners and Admins create accounts | Fewest accounts | A Member's invite never reaches a new person | The human's rules give Members guest invites |
| Guests also create guests | An outsider brings a colleague | Accounts grow with no team member involved | Keeps one team member behind each account |
| A guest flag in the sync server database | No Keycloak change | Two stores for one role, and the Team page reads Keycloak | Team roles already live in Keycloak (ADR-0169) |

## Affected Components

| Component | Impact |
|-----------|--------|
| sync-server | The role, the board-create check, the team rules, and the promotion notice |
| canvas-web | Role labels on the Team page, in the user menu, and in the Share panel. The home page hides **New board** for a guest |
| deploy | Both realm files and `team-setup.sh` |

## Consequences

**Positive:**
- An invited outsider never sees the team or makes boards on it.
- Owners and Admins still decide who joins the team.

**Negative:**
- A live realm needs `team-setup.sh` once before an invite creates a guest.
- A promotion reaches a signed-in guest at the next board creation, as the server reads the role from Keycloak each time.

**Risks:**
- If Keycloak is down, nobody can create a board, as the check can't read the role. Sign-in needs Keycloak too, so this adds no new outage.

## Related ADRs

- ADR-0014 - depends-on: board membership stays per board
- ADR-0169 - extends: a third team realm role
- ADR-0170 - related-to: editors still invite in new-only mode
- ADR-0174 - extends: who manages whom
- ADR-0232 - related-to: invite delivery creates the accounts
