---
title: "Security Report - 0000118-presence-refused-call"
summary: "Security review of the presence dispatch order."
---
# Security Report - 0000118-presence-refused-call

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A call refused with 403 listed the caller in presence for 60 s | `src/sync-server/src/canvasApi.ts` | Low | Mitigated. The dispatch runs every 403 check before it marks presence. |

## Areas checked

- Injection points: none. The change moves checks and reads no input.
- Credential handling: none touched.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: presence lists fewer actors, never more.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. The route tests keep each refusal code, and the new test checks `forbidden` and `read-only`.
