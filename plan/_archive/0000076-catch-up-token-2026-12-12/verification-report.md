---
title: "Verification Report - 0000076-catch-up-token"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000076-catch-up-token

## Started

- A scratch tsx probe started the sync server on the memory store with local test keys.
- It signed in through the real `startAuth` with a fake identity client that issues 33 s tokens.
- It opened the canvas through `connectCanvas` with a provider stub, and rendered `ChatPanel` with `createChatApi` in jsdom.
- The probe ran once with the old wiring, `currentAccessToken`, and once with the new wiring, `getAccessToken`, as `main.tsx` now passes it.

## Run

1. The panel showed "before the outage". The link dropped, and an agent sent "sent during the outage" over REST.
2. The probe waited 34.5 s, so the token expired, and then the link returned.
3. New wiring: the panel showed both messages, and the server refused nothing.
4. Old wiring: the panel showed only the first message. The server refused the catch-up with `invalid-token`.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Outage probe and client tests | verified | Step 3: the chat client awaited the renewed token. `src/canvas-web/test/rest-token.test.ts:25`. |
| REQ-001 AC-2 | Outage probe with real auth and a real server, and panel test | verified | Steps 1 to 4. `src/canvas-web/test/chat-panel.test.tsx:381`. |
