---
title: "Security Report - 0000069-owner-email-refresh"
summary: "Security review of the member email refresh and the self-invite refusal."
---
# Security Report - 0000069-owner-email-refresh

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A member row now follows the identity provider's verified email. An attacker who changes a victim's Keycloak email already controls the account. | `src/sync-server/src/access.ts` | Low | Accepted (ADR-0085). Only a verified email writes the row. |

## Areas checked

- Injection points: the update uses bound parameters. The route compares strings only.
- Credential handling: unchanged. The probe printed no token.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: the member list shows the owner's verified email, as it does for every other member.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. `verifiedEmail` drops an over-long email, and `test/access.test.ts:165` checks it on PostgreSQL.
- R-002: mitigated. An unverified connect leaves the row alone, as step 4 and the store test show.
