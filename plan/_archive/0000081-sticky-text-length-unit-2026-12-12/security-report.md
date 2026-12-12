---
title: "Security Report - 0000081-sticky-text-length-unit"
summary: "Security review of the MCP sticky length check."
---
# Security Report - 0000081-sticky-text-length-unit

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| None. The schemas narrow input the server already refused. | `src/agent-mcp/src/schemas.ts` | Low | Not applicable |

## Areas checked

- Injection points: none new. The server stays the authority on sticky text.
- Credential handling: none touched.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new. The refusal message names only the public limit.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: accepted. The listed `maxLength` stays an upper bound in code points. The description names the real unit, and the tool refuses locally.
