---
title: "ADR 0174: Team rules"
summary: "Each team role manages only the roles below it, only a confirmed Owner or Admin inherits boards, and removal deletes the account."
status: "accepted"
component: "sync-server"
version: "0.1.0"
---
# ADR-0174 - Team rules

**Feature:** 0000159-team-rules
**Decided by:** the human, with the agent
**Date:** 2026-12-26T16:34:24Z

## Context

ADR-0169 let an Owner change or remove anyone, Owners included. Removal disabled the account, and Restore turned it back on. The human set stricter rules. A person must never remove someone of the same or a higher role. Boards must go to someone who can manage them. A removed account must stay gone.

## Decision

- An Owner manages Admins and Members. An Admin manages Members. A Member manages nobody.
- An Owner can't edit or remove another Owner. That change needs a request to support.
- An Owner can still add an Owner or promote an Admin to Owner.
- A person edits their own name and email. Nobody changes their own role (`self`).
- Only a confirmed, enabled Owner or Admin can inherit boards. The person being removed can't.
- A person who owns no boards needs no inheritor. Without one, a person who owns boards gets 409 `inheritor-needed`.
- Removal deletes the account in Keycloak. The restore route is gone. To bring someone back, add them again as a new person.
- The list of people carries a `boards` count, so the Team page asks about an inheritor only when it matters.

## Alternatives Considered

- Keep disabled accounts. The human asked that removed accounts can't be restored, and a disabled account invites a restore.
- Let any enabled person inherit. A Member or an unconfirmed person could then hold boards that nobody manages.

## Consequences

- An Owner can't lock another Owner out. Support handles those changes.
- A removed person's history in the access log keeps their old subject. A new account gets a new subject.
- The last-owner check goes. Nobody can remove or demote an Owner through the team API, so the team always keeps one.
- Accounts that removal disabled before this change stay in the list as removed. An Owner can't restore them.
