---
title: "Acceptance Evidence - 0000117-mcp-feed-forbidden-ends-access"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000117-mcp-feed-forbidden-ends-access

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/agent-mcp/test/change-feed.test.ts:330`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1236 passed, 1 skipped, 0 failed. Baseline: 1235 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 3 |

## Security

- One low finding, mitigated. Overall risk is low. See `security-report.md`.

## Run evidence

- Before the fix, a removed member's feed retried a 403 refusal with no end, and `get_changes` returned empty pages.
- After the fix, the feed logged `access-lost` with code 403, and `get_changes` returned `401 access-lost`.
- The feed test failed on the old code and passes on the fixed code.

## Search evidence

- No program reported missing.

## Docs edit pass

- Inline, not a subagent, after a worker restart. 5 changed docs, 1 cycle, 1 edit. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` and `ship` exit code 0.
