---
title: "Verification Report - 0000080-chat-restart-catch-up"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000080-chat-restart-catch-up

## Started

- The hunt pass 5 probe rendered the real `ChatPanel` in jsdom with `createChatApi` against a sync server on the memory store.
- It sent "old one" and "old two", opened the panel, and set the link to `disconnected`.
- It stopped the server, started a new one, and sent "new one", "new two", and "new three". Then it set the link to `connected`.

## Run

1. Old code: the panel showed "old one", "old two", and "new three".
2. New code: the panel showed "new one", "new two", and "new three" only.
3. Panel tests checked the within-run catch-up: one request with no `after`, and seq 1 to 3 shown.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Restart probe with a real server, and panel test | verified | Steps 1 and 2. `src/canvas-web/test/chat-panel.test.tsx:430`. |
| REQ-001 AC-2 | Panel test | verified | Step 3. `src/canvas-web/test/chat-panel.test.tsx:453`. |
