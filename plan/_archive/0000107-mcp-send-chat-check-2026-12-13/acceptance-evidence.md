---
title: "Acceptance Evidence - 0000107-mcp-send-chat-check"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000107-mcp-send-chat-check

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 and AC-2 at `src/agent-mcp/test/chat-tools.test.ts:172`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1214 passed, 1 skipped, 0 failed. Baseline: 1210 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 1 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- MCP `send_chat` stored 665 raw code points with CRLF as LF text. Before the fix, it answered -32602.
- Whitespace-only text and U+0001 got -32602 with no request. Before the fix, both reached the server.
- The tool tests failed on the old code and pass on the fixed code.

## Search evidence

- No program reported missing.

## Docs edit pass

- 8 changed docs, 1 subagent, 1 cycle, 4 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` and `ship` exit code 0.
