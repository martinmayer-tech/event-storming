---
title: "Verification Report - 0000073-share-panel-refresh"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000073-share-panel-refresh

## Started

- A scratch Playwright spec signed in Alice and Bob through Keycloak. It used the sync server on the memory store and the Vite page.
- Alice invited Bob, and Bob opened the canvas, which turned the invite into membership. Alice's open panel still listed the invite.
- A jsdom probe rendered `SharePanel` with a fake `ShareApi` for the same case.
- Alice also revoked an agent token from a second browser while her first panel stayed open.
- Both checks ran on new code and on the `origin/main` copy of `SharePanel.tsx`.

## Run

1. Browser, new code: Alice clicked **Withdraw bob@example.test**. The panel showed "The server refused the change (404)." It dropped the invite and listed Bob as an editor.
2. Browser, old code: the **Withdraw** button stayed after the refusal.
3. jsdom, new code: one refused click called `listAccess` a second time, and the stale invite left the list.
4. jsdom, old code: two refused clicks kept the invite and called `listAccess` once.
5. Browser, new code: Alice issued a token, then revoked it from a second browser. Her first panel then clicked **Revoke Summariser**. It showed "That agent token no longer exists." and the empty token list.
6. Browser, old code: the revoked token stayed listed after the refusal.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Browser click-through and panel test | verified | Steps 1 to 4. `src/canvas-web/test/share-panel.test.tsx:563`. |
| REQ-001 AC-2 | Browser click-through and panel test | verified | Steps 5 and 6. `src/canvas-web/test/share-panel.test.tsx:586`. |
