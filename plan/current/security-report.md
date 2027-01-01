# Security report - 0000228-board-invite-email

**Feature:** 0000228-board-invite-email
**Version:** 0.62.0

> The review is advisory. It makes no code changes.

## Summary

**Overall risk assessment:** low
**Components reviewed:** sync-server, canvas-web, e2e, deploy
**Review scope:** code review, dependency audit, threat model

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | medium | data-exposure | sync-server | The `delivery.account` field tells an inviter whether an address has an account, at `src/sync-server/src/inviteDelivery.ts`. | Keep it. Only board owners and editors invite, and the call limiter at `src/sync-server/src/api.ts:598` caps the rate. | accepted |
| S-002 | medium | auth | sync-server | Any team Member and any editor agent token can now create a Keycloak account, as a guest only. | A guest reaches only shared boards. `checkAccountChoice` at `src/sync-server/src/api.ts:472` refuses a member request from anyone but an Owner or Admin. | mitigated |
| S-003 | low | auth | sync-server | A guest could claim a new board id over Yjs. | The authenticate step refuses it with reason `guest` at `src/sync-server/src/index.ts:861`, and a directory failure refuses with `team-unavailable`. | mitigated |
| S-004 | low | injection | sync-server | The board name goes into the subject and body of the link email. | The mailer refuses a subject with a line break at `src/sync-server/src/mailer.ts:203`, and it encodes non-ASCII headers. | mitigated |
| S-005 | low | injection | sync-server | The user name of a new account comes from the email's local part. | `inviteUsername` keeps only `a-z`, `0-9`, `.`, `_`, and `-`, and it caps the name at 64 characters. | mitigated |
| S-006 | low | data-exposure | sync-server | The log line of a delivery might name the address. | The `invite-delivered` event logs the outcome only. The verification run found 0 of 11 lines with an `@`. | mitigated |
| S-007 | low | auth | sync-server | An editor could resend the set-password mail of another person's unverified account. | The mail goes only to that account's own address, so nobody else gains access (R-006). | accepted |

## Dependency audit

| Package | Current version | Known CVEs | Severity | Action required |
|---------|-----------------|------------|----------|-----------------|
| none added | - | none | - | none |

The feature adds no package. `docker-compose.yml` publishes Mailpit's SMTP port on `127.0.0.1` only, for tests.

## Threat model

| Threat | Attack vector | Affected component | Likelihood | Impact | Existing mitigation | Gap |
|--------|---------------|--------------------|------------|--------|---------------------|-----|
| Mail flood | An editor invites many addresses | sync-server | low | medium | The call limiter and the board invite cap | No per-day mail cap |
| Privilege gain | A guest or agent asks for a member account | sync-server | low | high | `checkAccountChoice` and the guest check on board claims | none |
| Account listing | An editor probes addresses | sync-server | medium | low | Only board editors invite, under the limiter | Accepted in ADR-0232 |

## Risk register check

| Risk | State in the code |
|------|-------------------|
| R-001 | Open by design, as S-001 says |
| R-002 | Mitigated by `checkAccountChoice` |
| R-003 | Mitigated. The answer reads `create-failed`, and the guide names `team-setup.sh`. |
| R-004 | Open. The row lands before the mail, and the mailer has its own timeout. |
| R-005 | Mitigated. The Keycloak suite created an account with no names in CI. |
| R-006 | Accepted, as S-007 says |

## Recommendations

1. Consider a daily cap on invite mail per board if the server opens to people outside the team.
