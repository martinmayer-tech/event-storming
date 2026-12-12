---
title: "Security Report - 0000034-mcp-start-timing-flake"
summary: "Security review of the MCP start order change."
---
# Security Report - 0000034-mcp-start-timing-flake

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| The config error line could echo a value | `src/agent-mcp/src/main.ts:8` | Low | The line comes from `ConfigError.message`, which names the variable only. The bad-canvas run showed no value. |
| The module probe writes to any path in `MODULE_PROBE_FILE` | `src/agent-mcp/test/fixtures/module-probe.mjs` | Low | Test fixture only. The bin never loads it. |

- Injection points: none new. The change reorders imports.
- Credential handling: unchanged. The token never reaches stderr.
- Path traversal: none in shipped code.
- Dependency risk: no new dependency.
- Data exposure: none.

## Overall risk

Low. No critical or high finding.

## Risk register cross-check

- R-001 (start order): mitigated. A valid start lists 14 tools, and the full suite passed.
- R-002 (CI load): reduced. The error path now takes about 150 ms on this host.
