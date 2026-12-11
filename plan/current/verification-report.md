---
title: "Verification Report - 0000026-tutorial-engine"
summary: "Each acceptance criterion checked by running the app in Chromium."
---
# Verification Report - 0000026-tutorial-engine

## What ran

- Keycloak from Docker Compose with the test realm.
- The sync server with in-memory storage on port 1234, and the Vite page on port 5173, with the Playwright config settings.
- A Playwright script in the session scratchpad drove Chromium as `alice` and `bob` on a new canvas. The agent stopped both servers afterwards.

## Criteria

| Criterion | Method | Outcome | Observation |
|-----------|--------|---------|-------------|
| REQ-001 AC-1: a snapshot carries no text | Side effect: read the localStorage entry after step 3 | verified | One `event-storming:tutorial:` key. The value held neither "Order placed" nor "Old event". |
| REQ-001 AC-2: earlier stickies do not count | Browser: added "Old event", opened the tutorial, moved to step 3 | verified | Step 3 read "Not done yet" with the earlier sticky on the canvas |
| REQ-001 AC-3: a check over 2,000 stickies under 10 ms | Unit run of `tutorial.test.ts` | not-verifiable | A browser run cannot isolate one check. The unit test measured the average under 10 ms. |
| REQ-002 AC-1: the steps run in order | Browser: Start, then Next through steps 2 and 3 | verified | The panel read "Step 1 of 6" with "Welcome to EventStorming", then steps 2 and 3 in order |
| REQ-002 AC-2: each check passes only on its work | Browser: added a domain event at step 3 | verified | "Step complete" showed 69 ms after **Add sticky**. Step 2 completed at once on a new Big Picture canvas. |
| REQ-002 AC-3: moves below 50 units do not count | Browser: at step 5, Move mode with the arrow keys | verified | After four presses, 40 units, the panel read "Not done yet". The fifth press, 50 units, showed "Step complete". |
| REQ-003 AC-1: the panel opens at step 1 | Browser: clicked **Tutorial** | verified | "Step 1 of 6", and focus sat on the "Tutorial" heading |
| REQ-003 AC-2: a step completes from a canvas change | Browser: added a domain event at step 3 | verified | The live region read "Step complete: Add your first domain event", and **Next** was enabled |
| REQ-003 AC-3: two browsers share the work, with no axe issue | Playwright spec `tutorial.spec.ts` | verified | 1 passed. The second browser listed five domain events. axe found no serious or critical issue at step 1 or step 3. |
| REQ-003 viewer note | Browser: `alice` invited `bob` as viewer, `bob` opened the tutorial | verified | The panel read "You can only view this canvas." with a link to `/` |
| REQ-004 AC-1: progress survives a reload | Browser: reloaded at step 3 and opened the tutorial | verified | The panel read "Step 3 of 6" |
| REQ-004 AC-2: bad values and broken storage are safe | Unit run of `tutorial-progress.test.ts` | not-verifiable | Corrupting browser storage needs a test double. The unit test covers bad JSON, a bad step, and a throwing storage. |
| REQ-004 AC-3: sign-out clears every tutorial key | Browser: **Sign out**, then read localStorage on the app origin | verified | 1 key before sign-out, 0 after |
