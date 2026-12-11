# Verification report - Proximity text chat

**Feature:** 0000024-proximity-text-chat

## What ran

- The local test Keycloak, container `event-storming-keycloak-1`, with realm `eventstorming`.
- A sync server from `pnpm --filter @event-storming/sync-server start` on port 1234, with memory storage and the Keycloak key set.
- The canvas page from Vite on port 5173, pointed at that server and Keycloak.
- A Playwright script in Chromium signed in as `alice` on the Keycloak page. It drove the **Chat** panel by role and label.
- The same script called the chat routes with `fetch`. It used agent tokens that `alice` issued, and a token for `bob`, who is not a member.
- The script started the `event-storming-mcp` bin over stdio with the MCP SDK client and an editor agent token.
- A second script read chat on a fresh canvas over REST and through `read_chat`.
- The agent stopped both servers at the end.

## Results

| Criterion | Method | Outcome | Observation |
|-----------|--------|---------|-------------|
| REQ-001 AC-1: an empty canvas has no chat | REST against the running server | verified | A fresh canvas answered 200 with `{"messages":[],"cursor":0}`. |
| REQ-001 AC-2: order, caps, and the near filter | REST against the running server | verified, caps not-verifiable | Reads returned messages in `seq` order. A read near (0, 0) returned "hello from alice" and "near agent note" and left out "far agent note" at (5,000, 0). A cursor above the latest `seq` read from the start. The 200-message and 24-hour caps were not run: 200 posts take 200 s per actor under the rate limit, and the age cap needs a 24-hour clock. `chat-store.test.ts` covers both with a fake clock. |
| REQ-001 AC-3: bad input and floods fail | REST against the running server | verified | A NUL text and an extra key got 400 `invalid-body`. A viewer agent got 201 for 10 posts in 10 s, then 429 `rate-limited`. |
| REQ-002 AC-1: an empty panel | Browser click-through | verified | The **Chat** button opened a region named "Chat". The note read "Everyone on this canvas can read chat. This panel shows messages sent near your view." The log was empty. |
| REQ-002 AC-2: near messages show and far ones do not | Browser click-through and REST posts | verified | An agent posted at (300, 400) and at (5,000, 0). The panel showed "near agent note" with the sender "Verify bot" and an "Agent" label. It never showed "far agent note". |
| REQ-002 AC-3: sending by keyboard | Browser click-through | verified | `alice` typed "hello from alice" in **Message** and pressed Enter. The message showed and the box cleared. The server stored it at the view centre (623, 280). A burst of Enter presses ended with "Too many messages. Wait a moment.", and the box kept "burst 9". |
| REQ-003 AC-1: an empty read | REST against the running server | verified | A viewer agent token on a fresh canvas got 200 with `{"messages":[],"cursor":0}`. |
| REQ-003 AC-2: send and read near a point | REST and the browser push | verified | Both agent posts got 201 with the agent's token name as the actor. The browser received the near message as a push within the wait of 5 s. A read near (0, 0) returned only the near messages. |
| REQ-003 AC-3: access and input checks | REST against the running server | verified | A viewer agent post got 201. A revoked token got 401 `invalid-token`. `bob` got 403 `forbidden`. An unknown canvas got 404 `canvas-not-found`. `?x=0` alone got 400 `invalid-query`. The server log held 6 `rate-limited` lines and neither the sentinel text nor "near agent note". |
| REQ-004 AC-1: an empty read | MCP bin over stdio | verified | `read_chat` on a fresh canvas returned `{"messages":[],"cursor":0}`. The `read_chat` description holds the untrusted-data note. |
| REQ-004 AC-2: a round trip | MCP bin over stdio | verified | The bin listed 14 tools. `send_chat` with "mcp hello" at (10, 20) returned the stored message as "Verify bot". `read_chat` near (0, 0) returned it as the last message. |
| REQ-004 AC-3: bad input sends no request | MCP bin over stdio | verified | `send_chat` with "" returned an input validation error. `read_chat` with x alone returned "Input validation error: pass x and y together". The 429 case ran against the stub in `chat-tools.test.ts`. |

Not verifiable: the 200-message and 24-hour caps of REQ-001 AC-2, for the reasons in the table.

## Checks

| Check | Result |
|-------|--------|
| Lint, `pnpm lint` | pass |
| Typecheck, `pnpm typecheck` | pass |
| Build, `pnpm build` | pass |
| Full suite in a clean clone | 888 passed, 0 failed, 1 skipped |
| Archetype gates | none installed |
