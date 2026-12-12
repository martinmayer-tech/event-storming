---
title: "Verification Report - 0000031-tutorial-reload-events"
summary: "Each acceptance criterion checked by running the app in Chromium."
---
# Verification Report - 0000031-tutorial-reload-events

## What ran

- Keycloak from Docker Compose with the test realm.
- The sync server with in-memory storage on port 1234, and the Vite page on port 5173. Playwright started and stopped both.
- A Playwright script in a scratch folder drove Chromium as `alice` and read localStorage. The agent deleted the script afterwards.

## Criteria

| Criterion | Method | Outcome | Observation |
|-----------|--------|---------|-------------|
| REQ-001 AC-1: events and heard round-trip | Browser: sent a chat message at the chat step, then read localStorage | verified | The entry held `version: 3`, `stepId: "chat-nearby"`, `events: ["chat-sent"]`, and `heard: false`. It held no message text. |
| REQ-001 AC-2: the panel restores a finished step, and a step change empties events | Browser: reloaded, opened **Tutorial**, then selected **Next** | verified | The chat step read "Step complete". After **Next**, the entry held `stepId: "voice-nearby"` and `events: []`. |
| REQ-001 AC-3: a reload keeps the step complete within 1 s | Browser: reloaded and opened **Tutorial** | verified | "Step complete" showed 234 ms after the **Tutorial** click. The browser spec also keeps the history step complete after a reload. |
| REQ-002 AC-1: version 2 loads with no actions | Browser: wrote a version 2 entry at `history` and reloaded | verified | The panel opened at "Read the history" with "Not done yet" |
| REQ-002 AC-2: version 1 loads with no actions | Unit run of `tutorial-progress.test.ts` | not-verifiable in a browser | No build that writes version 1 exists to run. The unit test loads a version 1 entry at index 4 as `timeline` with no actions. |
| REQ-002 AC-3: bad action values degrade | Unit run of `tutorial-progress.test.ts` | verified by unit run | Unknown names, numbers, and repeats dropped, and `heard: "yes"` read as false |
