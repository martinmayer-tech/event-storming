---
title: "Acceptance Evidence - 0000090-mcp-sticky-id-schema-case"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000090-mcp-sticky-id-schema-case

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/agent-mcp/test/sticky-tools.test.ts:227`, AC-2 at `:242`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1188 passed, 1 skipped, 0 failed. Baseline: 1186 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 2 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- With a real server, Ajv refused the listed upper-case id against the old advertised schema.
- The new advertised schema accepts it.

## Search evidence

- No program reported missing.

## Docs edit pass

- 7 changed docs, 1 subagent, 1 cycle, 6 edits. The agent then moved one ADR cite. Final `prose-check.mjs` exit code 0 on the 7 Markdown files. `docs-check.mjs check` and `ship` exit code 0.
