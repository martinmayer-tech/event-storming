---
title: "Security Report - 0000098-long-username-kept"
summary: "Security review of keeping a preferred username of any length."
---
# Security Report - 0000098-long-username-kept

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A verified token can now carry a username of up to about 6,000 characters into memory. | `src/sync-server/src/auth.ts:100` | Low | The 8,192-character token cap bounds it, and `personName` sends only 64 code points |

## Areas checked

- Injection points: none new. The name reaches clients as JSON and Yjs text, cut to 64 code points.
- Credential handling: none touched. The verifier keeps every signature and claim check.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new. A claim that holds `@` still falls back, so no email shows.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. The token cap bounds the claim.
