# Acceptance Evidence - 0000132-mcp-chat-trimmed-text

1. Checks: library audit clean, lint exit 0, typecheck exit 0, archetype gates none installed. Clean-clone full suite: 1,186 passed, 0 failed, 0 inherited. Self-correction cycles: 0.
2. Security: no critical or high finding.
3. Execution: on a real sync server, `send_chat` with `"a"` plus 9,000 spaces stored `"a"` (AC-1). The old code got `400 body-too-large`. Coverage: `src/agent-mcp/test/chat-tools.test.ts`, the 0000132 case. The 0000107 CRLF case now expects line feeds in the body.
4. Search evidence: no program reported missing.
5. Docs edit pass: 6 changed docs, 1 cycle inline, `prose-check.mjs` exit 0.
