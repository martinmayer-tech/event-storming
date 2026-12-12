---
title: "Security Report - 0000083-email-lowercase-length"
summary: "Security review of the lower-case email length check."
---
# Security Report - 0000083-email-lowercase-length

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| Before the fix, one crafted verified email blocked its owner from every canvas, and an invite caused a 500. | `src/sync-server/src/access.ts:84`, `src/sync-server/src/api.ts:189` | Low | Mitigated. Both checks run on the lower-cased email. |

## Areas checked

- Injection points: none new. Queries stay parameterised.
- Credential handling: none touched.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new. Error bodies name only `invalid-email`.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: accepted. The memory store now drops the same emails as PostgreSQL.
