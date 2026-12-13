---
title: "Acceptance Evidence - 0000102-mcp-agent-token-expiry-doc"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000102-mcp-agent-token-expiry-doc

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/e2e/repo/agent-doc-limits.test.ts:37`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1203 passed, 1 skipped, 0 failed. Baseline: 1202 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 2 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- A default agent token answered 200 at once and 401 `invalid-token` 91 days on.
- The guard failed on the old guide and passes on the new guide.

## Search evidence

- No program reported missing.

## Docs edit pass

- 7 changed docs, 1 subagent, 1 cycle, 5 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` and `ship` exit code 0.
