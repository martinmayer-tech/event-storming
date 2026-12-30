# Acceptance Evidence - 0000207-proximity-voice-and-chat

1. Checks: eslint exit 0, and tsc exit 0 in five packages. Unit tests passed in every package. Self-corrections: 5.
2. Security: no open finding. See `security-report.md`.
3. Execution: two people hear each other and chat, an agent posts over REST, and a removed person loses voice and chat. The owner then hears nobody.
4. Search evidence: `proximity-full-path.spec.ts`, `proximity.test.ts`, `proximity-chat.test.ts`, and `chat-api.test.ts`.
5. Docs edit pass: 1 cycle inline. `prose-check.mjs` and `docs-check.mjs` exit 0.
6. Scope changes: the human set the north-star wording, so the plan's bullets were not used.
