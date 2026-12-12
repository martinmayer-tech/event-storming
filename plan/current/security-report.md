---
title: "Security Report - 0000090-mcp-sticky-id-schema-case"
summary: "Security review of the MCP id pattern fix."
---
# Security Report - 0000090-mcp-sticky-id-schema-case

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| None. The pattern accepts the same ids as before, with no flag. | `src/agent-mcp/src/schemas.ts:14` | Low | Not applicable |

## Areas checked

- Injection points: none new. The pattern still allows hex digits and hyphens only, anchored at both ends.
- Credential handling: none touched.
- Path traversal: none. The id still reaches the URL only after the pattern check.
- Dependency risk: none. No package changed.
- Data exposure: none new.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. A test checks the advertised pattern against an upper-case id.
