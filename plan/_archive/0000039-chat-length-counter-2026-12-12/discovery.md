---
title: "Discovery - 0000039-chat-length-counter"
summary: "Raw findings before the self-check for a length counter on the chat field."
---
# Discovery - 0000039-chat-length-counter

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000038 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `e235f3a` after PR #40 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.0`, under `max-component-version`. `canvas-web` is at `0.23.2`.
- The chat textarea in `src/canvas-web/src/ChatPanel.tsx` shows no length and sets no limit.
- `normaliseChatText` in `board-model` trims the text and allows at most 500 code points (`MAX_CHAT_TEXT_LENGTH`).
- A draft over the limit fails only on send, with "Message is empty or too long" in a `role="alert"` paragraph. The paragraph has no link to the field.
- The textarea's `aria-describedby` names the panel note only.
- A browser `maxLength` counts UTF-16 code units, not code points. An emoji counts as 2.
- Tests: `src/canvas-web/test/chat-panel.test.tsx` and `src/e2e/tests/chat.spec.ts`.
- Constraining ADRs: ADR-0035 and ADR-0025.
- Backlog: empty.
- Repo instructions: none.
