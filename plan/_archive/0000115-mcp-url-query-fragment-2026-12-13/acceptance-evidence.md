---
title: "Acceptance Evidence - 0000115-mcp-url-query-fragment"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000115-mcp-url-query-fragment

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/agent-mcp/test/config.test.ts:109`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1234 passed, 1 skipped, 0 failed. Baseline: 1229 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 1 |

## Security

- One low finding, mitigated. Overall risk is low. See `security-report.md`.

## Run evidence

- Before the fix, a fragment in `EVENT_STORMING_URL` stopped the process with a `ws` stack trace.
- After the fix, the same start printed `EVENT_STORMING_URL is invalid` and exited with code 1.
- After the fix, `parseConfig` refused a base URL with a query.
- The config tests failed on the old code and pass on the fixed code.

## Search evidence

- No program reported missing.

## Docs edit pass

- 8 changed docs, 1 subagent, 1 cycle, 2 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` and `ship` exit code 0.
