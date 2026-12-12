---
title: "Acceptance Evidence - 0000081-sticky-text-length-unit"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000081-sticky-text-length-unit

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/agent-mcp/test/sticky-tools.test.ts:161`, AC-2 at `:180`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1168 passed, 1 skipped, 0 failed. Baseline: 1166 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 2 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- With a real server, `add_sticky` with 300 emoji got an input error and sent no request. 250 emoji stored.
- The old code sent the 300 emoji, and the server answered `400 invalid-sticky`.

## Search evidence

- No program reported missing.

## Docs edit pass

- 10 changed docs, 1 subagent, 1 cycle, 7 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
- The schema text in `src/agent-mcp/src/schemas.ts` now states the same U+FFFF rule as the docs.
