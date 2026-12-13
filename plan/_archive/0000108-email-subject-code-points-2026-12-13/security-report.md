---
title: "Security Report - 0000108-email-subject-code-points"
summary: "Security review of the email and subject code point limits."
---
# Security Report - 0000108-email-subject-code-points

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| Longer values in UTF-16 units now pass | `src/sync-server/src/api.ts`, `src/sync-server/src/auth.ts` | Low | The limits stay at 254 and 255 code points. The database checks the same. The 8,192-character token cap holds. |
| The member row could hold an email the database refuses | `src/sync-server/src/access.ts` | Low | Both count code points against 254 |

## Areas checked

- Injection points: the email pattern and the lower-case step stay. Subjects stay parameters in queries.
- Credential handling: none touched.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: no log holds an email.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. See the first finding.
- R-002: mitigated. See the second finding.
