---
title: "Security Report - 0000070-blank-agent-name"
summary: "Security review of the visible agent name check."
---
# Security Report - 0000070-blank-agent-name

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A visible character plus invisible padding still passes, so two tokens can look alike. | `src/sync-server/src/agentTokens.ts` | Low | Accepted (ADR-0086). Each token keeps its own id, and only the owner names tokens. |

## Areas checked

- Injection points: the check is a fixed regular expression with no backtracking risk. It scans 64 code points at most.
- Credential handling: unchanged. The probe printed no token secret.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. The store test issues Latin, CJK, Arabic, and emoji names on both stores.
- R-002: accepted. History keeps its fallback for any blank name that still passes.
