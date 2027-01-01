---
title: "ADR 0232: Invite delivery"
summary: "Each board invite emails the person. A verified account gets a board link from the sync server. An unverified or new account gets the Keycloak set-password email, which ends on the board. The answer carries a delivery object, and a resend route sends the email again. Agent editor tokens invite with the same rules."
status: "accepted"
component: "sync-server"
version: "0.1.0"
---
# ADR-0232 - Invite delivery

**Feature:** 0000228-board-invite-email
**Component:** sync-server
**Decided by:** agent, on the human's request. The agent weighed the options below.
**Date:** 2027-01-01T01:03:00Z

## Context

`PUT /api/v1/canvases/{canvasId}/invites/{email}` stored an invite row and sent nothing (ADR-0014). The human invited two new addresses, saw "Invited · hasn't signed in yet", and got no email. The human said the invite should invite people who are not members. ADR-0231 sets who may create an account.

## Decision

- The server stores the invite row first. Delivery runs after it and never undoes it.
- The server looks up the address in the team directory:
  - **Verified account.** The sync server mailer sends a board-link email to `{appUrl}/c/{canvasId}`.
  - **Unverified account.** Keycloak sends the set-password email again, with `redirect_uri` set to the board.
  - **No account.** If ADR-0231 lets the inviter, the server creates the account with the team role and sends the set-password email. The email asks the person to confirm the address, give a name, and choose a password, and it ends on the board.
  - **No team directory.** The mailer sends the board-link email. The answer says the account is unknown.
- A new account takes a user name from the local part of the address. Characters outside `a-z`, `0-9`, `.`, `_`, and `-` become `-`. A taken name gets `-2` up to `-9`.
- The invite body takes an optional `account` of `guest` or `member`, for a new account only. A caller who may not create a member gets 403 `member-needs-team-admin`.
- The answer holds `delivery`:
  - `account`: `existing`, `created`, `none`, or `unknown`
  - `team`: `guest` or `member` for a known account, else null. Owners and Admins read as `member`.
  - `mail`: `sent`, `failed` (the mail server or Keycloak refused), `off` (the sync server has no mail), or `none` (no email was due)
  - `reason`: null, `inviter-cannot-create`, `team-off`, `team-unavailable`, or `create-failed`
- `POST /api/v1/canvases/{canvasId}/invites/{email}/email` runs delivery again for a pending invite. The owner and editors call it. It answers 200 with `delivery`, or 404 `invite-not-found` when no invite waits.
- An agent editor token may `PUT` an invite in new-only mode, as a person editor (ADR-0170), and may resend. It creates guests only. Agents still can't list members, withdraw invites, or remove members.
- `GET /api/v1/canvases/{canvasId}/members` adds `team` to each member: `guest`, `member`, or null when the server can't tell.
- The server logs `invite-delivered` with the canvas, the actor, the account outcome, and the mail outcome. It never logs the address.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| The sync server mails every case, with its own set-password link | One mail path | A second password flow beside Keycloak | Keycloak owns passwords (ADR-0173) |
| Keycloak mails every case | One sender | Keycloak has no plain "open this board" email | A verified person needs no action in Keycloak |
| Store the mail outcome on the invite row | The panel shows it after a reload | A schema change for a status line | The resend button covers it. Deferred |
| Same answer whether or not an account exists | Hides who has an account | The panel can't say what happened | The human asked for an accurate panel. Only editors invite, under the call limiter |

## Affected Components

| Component | Impact |
|-----------|--------|
| sync-server | Delivery, the resend route, agent invites, and the `team` field |
| canvas-web | The Share panel says the outcome, asks Owners and Admins guest or member, and offers **Resend** |
| agent API docs | `docs/agent-api.md` and the OpenAPI file |

## Consequences

**Positive:**
- An invite reaches the person, with or without an account.
- The panel says when mail is off or failed, and the row stays usable.

**Negative:**
- An invite now waits for Keycloak and SMTP, up to the mailer timeout.
- An editor learns whether an address has an account.

**Risks:**
- A live realm with no SMTP for Keycloak fails every set-password email. The answer says `failed`, and the guide names the setting.

## Related ADRs

- ADR-0014 - extends: an invite now also sends mail
- ADR-0169 - depends-on: the team directory creates accounts
- ADR-0170 - extends: agent editor tokens invite in the same mode
- ADR-0173 - depends-on: the set-password email wording
- ADR-0175 - depends-on: the sync server mailer
- ADR-0231 - depends-on: who may create an account
