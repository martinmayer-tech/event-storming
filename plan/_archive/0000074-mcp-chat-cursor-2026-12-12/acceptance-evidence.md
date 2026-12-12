---
title: "Acceptance Evidence - 0000074-mcp-chat-cursor"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000074-mcp-chat-cursor

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/agent-mcp/test/chat-tools.test.ts:197`, AC-2 at `:213`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1149 passed, 1 skipped, 0 failed. Baseline: 1147 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 2 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- On a running server, `read_chat` took its returned cursor 1 as `after` and returned only the newer message.
- The string form "1" still worked. Values of -1, 1.5, and 16 digits got an input error.
- Old code refused the numeric cursor with "expected string, received number".

## Search evidence

- No program reported missing.

## Docs edit pass

- 8 changed docs, 1 subagent, 1 cycle, 1 edit. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
