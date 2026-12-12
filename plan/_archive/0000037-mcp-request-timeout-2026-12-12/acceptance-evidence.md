---
title: "Acceptance Evidence - 0000037-mcp-request-timeout"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000037-mcp-request-timeout

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 and AC-2 in `src/agent-mcp/test/api-client.test.ts`, block "0000037 REQ-001". |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1031 passed, 1 skipped, 0 failed. Baseline: 1027 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 0 |

## Security

- No critical or high finding. Two low findings, both mitigated. See `security-report.md`.

## Run evidence

- REQ-001 AC-1: the real bin against a stalling server returned `0 timeout` as a tool error after 30,013 ms. The log held no token.
- REQ-001 AC-2: a refused port returned `0 unreachable`. Answers within the limit came back as before.

## Search evidence

- No program reported missing.

## Docs edit pass

- 8 changed docs, 1 cycle, 9 edits. The agent then restored ADR-0029, ADR-0048, and "with one token", which P2 had cut for word limits.
- Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
