---
title: "Acceptance Evidence - 0000063-text-length-code-points"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000063-text-length-code-points

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/agent-mcp/test/chat-tools.test.ts:154`, AC-2 at `:163`. REQ-002 AC-1 at `src/canvas-web/test/share-panel.test.tsx:535`, AC-2 at `:547`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1114 passed, 1 skipped, 0 failed. Baseline: 1111 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 2 |

## Security

- Two low findings, both mitigated. Each client check runs before any request, and the server checks stay. See `security-report.md`.

## Run evidence

- In the browser, the new code issued a token for a name of 40 emoji. It refused 65 emoji with the limit text.
- The old code cut each emoji name at 32 emoji.
- Over MCP stdio, the new `send_chat` stored 500 characters with spaces around them. The old tool refused them.
- Both versions stored 300 emoji, because zod 4.6 counts code points. The run's documents now say so.

## Search evidence

- No program reported missing.

## Docs edit pass

- 10 changed docs, 1 subagent, 2 cycles, 5 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
