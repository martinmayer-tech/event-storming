# Security Report - 0000161-owner-email-change

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| The block route needs no sign-in | `src/sync-server/src/team.ts` | low | The token holds 32 random bytes. The server stores only its hash, compares in constant time, and checks the origin |
| A block link sits in an inbox | `src/sync-server/src/emailChanges.ts` | low | The link can only stop a change. It can't change an address or sign anyone in |

## Overall risk

Low. No critical, high, or medium finding.
