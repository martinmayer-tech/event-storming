---
title: "Acceptance Evidence - 0000034-mcp-start-timing-flake"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000034-mcp-start-timing-flake

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/agent-mcp/test/config.test.ts:139`. REQ-001 AC-2 at `src/agent-mcp/test/bin.test.ts`. REQ-002 AC-1 at `src/agent-mcp/test/config.test.ts:130`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1012 passed, 1 skipped, 0 failed. Baseline: 1011 passed, 1 skipped. |
| Archetype gates | none installed |
| Self-corrections | 1: the probe fixture failed lint on the global `process`. It now imports `node:process`. |

## Security

- No critical or high finding. Two low findings, both mitigated. See `security-report.md`.

## Run evidence

- REQ-001 AC-1: a missing-token start resolved 0 MCP SDK modules and 0 server modules.
- REQ-001 AC-2: a valid start answered `initialize` and listed 14 tools.
- REQ-002 AC-1: missing-token starts exited with code 1 in 140 to 149 ms, against 360 to 390 ms before.
- Not verifiable: none.

## Search evidence

- No program reported missing.

## Docs edit pass

- 9 changed docs, 1 cycle, 6 edits. Final `prose-check.mjs` exit code 0.
