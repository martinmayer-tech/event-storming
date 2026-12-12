---
title: "Verification Report - 0000053-voice-rejoin-after-reconnect"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000053-voice-rejoin-after-reconnect

## Started

- The Playwright web server, sync server, and Keycloak, as `playwright.config.ts` starts them, with fake media devices.
- A scratch browser check: `alice` and `bob` join voice near each other. Alice then changes Bob's role, so the server closes his link, as a token expiry does.
- The same check against the `origin/main` voice code, to show the defect.

## Run

1. Both browsers listed each other in "Talking with".
2. With the old code, the role change dropped Bob for good. Alice's list stayed empty for 10 s, while Bob's panel still offered **Leave voice**.
3. With the new code, Bob reconnected and both lists showed each other again within 1,494 ms of the change.
4. A failed sign-out stopped Alice's session. Her panel showed "Voice is unavailable" and no **Leave voice**. Bob's list emptied.
5. axe-core found no serious or critical violation on the stopped page.
6. A routed cut of the browser socket, as `offline.spec.ts` does, never reached the server's close path. Bob kept Alice in the roster, so that cut could not show the defect.
7. The full Playwright suite passed 40 of 40.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Manager test and browser check | verified | `voice-manager.test.ts:419`. Step 3. |
| REQ-001 AC-2 | Manager test and browser check | verified | `voice-manager.test.ts:431`. Step 3 relinked after a new peer id. |
| REQ-002 AC-1 | Manager test and browser check | verified | `voice-manager.test.ts:452`. Step 4. |

## Observation outside the criteria

- A stopped page still shows **Join voice**. A click shows "Voice is unavailable" again and opens no microphone.
