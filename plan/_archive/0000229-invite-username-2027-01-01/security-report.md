# Security Report - An invited person picks a username

**Skill:** validate-and-accept
**Feature:** 0000229-invite-username
**Version:** 0.63.0

> The review is advisory and makes no code changes.

## Summary

**Overall Risk Assessment:** low
**Components Reviewed:** sync-server, canvas-web, deploy/server, deploy/keycloak
**Review Scope:** code review, dependency audit, and threat model

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | low | data-exposure | sync-server | `GET /api/v1/team/me/username-availability` tells whether a username exists. Only an account with `account-setup` can call it, 30 times a minute, and the answer holds no other field. | Keep the role gate and the limit. | mitigated |
| S-002 | low | data-exposure | sync-server | `PUT /api/v1/team/me/setup` answers `email-unavailable` for an address another account holds. A person in set-up could probe addresses. The team call limiter counts each PUT as a write, and the answer names nothing else. | Keep the answer free of the holder's details. | mitigated |
| S-003 | low | auth | sync-server | A person in set-up can claim an address they don't own. Keycloak marks it unverified and holds sign-in until the link is used, so it opens no board. The address stays taken until an Owner removes the account. | If squatting shows up, let an Owner clear an unverified address on the Team page. | accepted |
| S-004 | informational | auth | canvas-web | The page reads `account-setup` from the access token to choose what to show. The server checks the role in Keycloak on each set-up call, so a forged claim reaches nothing. | None. | mitigated |
| S-005 | informational | injection | sync-server | `parseSetupForm` refuses unknown keys. It checks the username against `USERNAME_RULE`, and the names and the address through the existing parsers. The Keycloak query uses `URLSearchParams`, so a name can't add a parameter. | None. | mitigated |
| S-006 | informational | config | deploy/server | `team-setup.sh` passes the user profile on the container's input, beside the secrets, and prints no secret. | None. | mitigated |
| S-007 | low | auth | deploy/keycloak | `editUsernameAllowed` lets people rename themselves. The policy refuses `service-account-` names, so nobody can pose as an agent client. Names and history resolve by subject. | Keep the policy in both realms and in `user-profile.json`. | mitigated |

## Dependency Audit

| Package | Current Version | Known CVEs | Severity | Action Required |
|---------|----------------|------------|----------|----------------|
| none added | - | none | - | none |

## Threat Model

| Threat | Attack Vector | Affected Component | Likelihood | Impact | Existing Mitigation | Gap |
|--------|--------------|-------------------|------------|--------|--------------------|----|
| Username enumeration | Repeated availability checks | sync-server | low | low | Role gate, 30 a minute | none |
| Taking another board's invites | A changed address at set-up | sync-server | low | medium | Invites turn into memberships only for the invited address, which the action token proved | none |
| Sign-in with an unproven address | Change the address at set-up | Keycloak | low | medium | `VERIFY_EMAIL` and ended sessions | none |
| Impersonating an agent | Rename to `service-account-x` | Keycloak | low | medium | Username policy | none |

## Recommendations

1. Run `deploy/server/team-setup.sh` on the live server after the update, so the role and the policy exist there.
2. Watch the `account-setup-done` and `account-setup-role-missing` log events after the first live invites.
