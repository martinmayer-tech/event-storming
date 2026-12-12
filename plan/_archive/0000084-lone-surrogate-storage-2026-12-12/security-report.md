---
title: "Security Report - 0000084-lone-surrogate-storage"
summary: "Security review of the lone surrogate refusals."
---
# Security Report - 0000084-lone-surrogate-storage

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| Before the fix, a member could make the progress route log `storage-error` and answer 500 at will. | `src/sync-server/src/tutorialProgress.ts:46` | Low | Mitigated. The route answers 400 before any query. The rate limit already capped the calls. |
| Before the fix, a token name in the issue answer differed from the stored name. | `src/sync-server/src/agentTokens.ts:118` | Low | Mitigated. The check refuses the name. |

## Areas checked

- Injection points: none new. Queries stay parameterised. The new patterns run in linear time.
- Credential handling: none touched.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. Tests save an emoji record and issue an emoji name.
