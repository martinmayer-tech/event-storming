# Security Report - 0000159-team-rules

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| Removal deletes a Keycloak account | `src/sync-server/src/team.ts` | low | Only an Owner or Admin can remove, and only a lower role. The server blocks the subject and ends sessions before the delete |
| A failed hand-over could leave boards with no owner | `src/sync-server/src/team.ts` | low | The server checks for an inheritor before it deletes anything, and re-enables the person if one is needed |

- The rules narrow what each role can do. No route gains a power it lacked.

## Overall risk

Low. No critical, high, or medium finding.
