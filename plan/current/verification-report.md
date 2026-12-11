---
title: "Verification Report - 0000029-tutorial-proximity"
summary: "Each acceptance criterion checked by running the app in Chromium."
---
# Verification Report - 0000029-tutorial-proximity

## What ran

- Keycloak from Docker Compose with the test realm.
- The sync server with in-memory storage on port 1234, and the Vite page on port 5173.
- A Playwright script in the session scratchpad drove Chromium with fake media as `alice`, with `bob` near her view. A second Chromium had no microphone grant. The agent stopped both servers afterwards.

## Criteria

| Criterion | Method | Outcome | Observation |
|-----------|--------|---------|-------------|
| REQ-001 AC-1: the section sits before the finish | Browser: skipped to the step after `history` | verified | Step 20 of 23 read Proximity and named 1,000 canvas units. Steps 21 and 22 followed, and step 23 is the finish. |
| REQ-001 AC-2: the finish points nowhere else | Browser: read step 23 | verified | The body named no later section |
| REQ-002 AC-1: a sent message completes the step | Browser: **Chat**, sent "Who owns refunds?" | verified | "Step complete" 81 ms after **Send**. Bob, near alice, saw the message. |
| REQ-002 AC-2: a refused message keeps the step open | Browser: sent a blank message, and a unit run of `chat-panel.test.tsx` | verified | The panel showed "Message is empty or too long", and the step stayed open. The unit test covers a server refusal (429). |
| REQ-003 AC-1: joining voice completes the step | Browser with fake media: **Voice**, **Join voice** | verified | "Step complete" 3 ms after **Leave voice** showed |
| REQ-003 AC-2: a blocked microphone keeps the step open | Browser with no microphone grant: **Join voice** | verified | The voice panel showed "Microphone blocked", and the step read "Not done yet" |

## Side effects

- The stored progress entry held no message text and no event name after the chat step.
