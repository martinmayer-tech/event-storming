---
title: "Acceptance Evidence - 0000095-mcp-doc-tool-count"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000095-mcp-doc-tool-count

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/agent-mcp/test/docs.test.ts:82`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1197 passed, 1 skipped, 0 failed. Baseline: 1196 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 1 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- An MCP SDK client read 14 tools from `tools/list`.
- The new docs test failed on the old README with 12, and passes on the new docs.

## Search evidence

- No program reported missing.

## Docs edit pass

- 9 changed docs, 1 subagent, 1 cycle, 5 edits. Final `prose-check.mjs` exit code 0 on the 9 Markdown files. `docs-check.mjs check` and `ship` exit code 0.
