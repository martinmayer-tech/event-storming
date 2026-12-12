---
title: "Verification Report - 0000060-chat-seq-reset-after-restart"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000060-chat-seq-reset-after-restart

## Started

- A memory sync server on port 1234, started by the agent so the check could stop and start it.
- Keycloak and the Vite dev server, as `playwright.config.ts` starts them.
- A scratch Playwright check: `alice` opens a new canvas and the Chat panel, then sends 3 messages.
- The check stops the sync server, starts a new one, and waits for "Connected". It then sends "after restart".
- The same check against the `origin/main` `ChatPanel.tsx`.

## Run

1. Old code: the panel kept "before one", "before two", and "before three". It never showed "after restart".
2. New code: the panel showed "after restart" alone.
3. The catch-up after the restart found an empty chat, so it changed no rows in either run.
4. The agent stopped its sync server and deleted the scratch check.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Browser check across a real restart, and panel tests | verified | Steps 1 and 2 cover a sent message, which takes the same `showReset` path as a push. `chat-panel.test.tsx:303` and `:323` cover the push. |
| REQ-001 AC-2 | Panel test | not-verifiable | A live check needs a second member to send during the link cut. Step 3 shows the empty case. `chat-panel.test.tsx:340` covers a page from the new run. |
