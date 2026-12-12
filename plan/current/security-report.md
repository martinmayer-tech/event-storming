---
title: "Security Report - 0000078-mcp-history-before-bound"
summary: "Security review of the get_history before bound."
---
# Security Report - 0000078-mcp-history-before-bound

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| None. The schema narrows input the server already refused. | `src/agent-mcp/src/tools/activity.ts` | Low | Not applicable |

## Areas checked

- Injection points: none new. `URLSearchParams` encodes `before`, and the pattern allows digits only.
- Credential handling: none touched.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new. The refusal message names only the public bound.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. The existing schema test reads the listed `before` pattern, and it still passes.
