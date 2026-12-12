---
title: "Verification Report - 0000063-text-length-code-points"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000063-text-length-code-points

## Started

- Keycloak, the sync server, and the canvas page through the Playwright web servers.
- A scratch Playwright probe in `src/e2e/tests-verify/`, deleted after the run.
- The probe signs `alice` in and opens **Share**, then **Agents**. It types an over-long name, then a name of 40 emoji, and issues the token.
- The probe starts the MCP bin over stdio with that token. It calls `send_chat` with 300 emoji, with 500 characters inside spaces, and with 501 emoji. It then reads the chat.
- The same probe ran against the `origin/main` `SharePanel.tsx` and `chat.ts`.

## Run

1. New code: a name of 65 emoji stayed whole in the field. **Add agent** showed "Use at most 64 characters for the agent name." and issued nothing.
2. New code: a name of 40 emoji issued a token, and the token list showed the whole name.
3. New code: `send_chat` stored 300 emoji and the padded 500 characters. 501 emoji failed in the tool with "Text holds more than 500 code points after a trim."
4. New code: `read_chat` returned both messages, of 300 and 500 code points, under the emoji agent name.
5. Old code: the field cut each emoji name at 32 emoji.
6. Old code: `send_chat` refused the padded 500 characters with "expected string to have <=500 characters". It stored 300 emoji, because zod 4.6 counts code points.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | MCP over stdio and tool test | verified | Steps 3, 4, and 6. `chat-tools.test.ts:154`. The old code also passed this case. |
| REQ-001 AC-2 | MCP over stdio and tool test | verified | Steps 3 and 6. `chat-tools.test.ts:163`. |
| REQ-002 AC-1 | Browser probe and form test | verified | Steps 2 and 5. `share-panel.test.tsx:535`. |
| REQ-002 AC-2 | Browser probe and form test | verified | Step 1. `share-panel.test.tsx:547`. |
