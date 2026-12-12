---
title: "Acceptance Evidence - 0000078-mcp-history-before-bound"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000078-mcp-history-before-bound

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/agent-mcp/test/activity-tools.test.ts:223`, AC-2 at `src/agent-mcp/test/activity-tools.test.ts:232`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1161 passed, 1 skipped, 0 failed. Baseline: 1159 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 2 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- With a real server, `get_history` refused a `before` one above 9223372036854775807 with an input error. It served a `before` at the bound.
- The old code sent the large values, and the server answered 400 `invalid-query`.

## Search evidence

- No program reported missing.

## Docs edit pass

- 10 changed docs, 1 subagent, 1 cycle, 1 edit. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
