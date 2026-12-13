---
title: "Acceptance Evidence - 0000106-chat-crlf-line-break"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000106-chat-crlf-line-break

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 and AC-2 at `src/board-model/test/chat.test.ts:57`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1210 passed, 1 skipped, 0 failed. Baseline: 1208 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 0 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- A chat post with "line1\r\nline2" got 201 and stored "line1\nline2". Before the fix, it got 400.
- NEL inside a text got 400.
- The unit tests failed on the old code and pass on the fixed code.

## Search evidence

- No program reported missing.

## Docs edit pass

- 9 changed docs, 1 subagent, 2 cycles, 4 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` and `ship` exit code 0.
