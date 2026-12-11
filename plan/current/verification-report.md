---
title: "Verification Report - 0000027-tutorial-eventstorming"
summary: "Each acceptance criterion checked by running the app in Chromium."
---
# Verification Report - 0000027-tutorial-eventstorming

## What ran

- Keycloak from Docker Compose with the test realm.
- The sync server with in-memory storage on port 1234, and the Vite page on port 5173.
- A Playwright script in the session scratchpad drove Chromium as `alice` through every new step. The agent stopped both servers afterwards.

## Criteria

| Criterion | Method | Outcome | Observation |
|-----------|--------|---------|-------------|
| REQ-001 AC-1: arranging needs two moves | Browser: Move mode with Shift+ArrowDown on two domain events | verified | After one move the panel read "Not done yet". After the second it read "Step complete". |
| REQ-001 AC-2: people and systems need both kinds | Browser: added an actor, then an external system | verified | "Not done yet" after the actor, "Step complete" after the external system |
| REQ-001 AC-3: a peer's hotspot completes the step | Playwright spec with two browsers | verified | 2 passed. The learner's panel read "Step complete" within the 1 s timeout. |
| REQ-002 AC-1: steps in order with sections | Browser: walked steps 1 to 16 | verified | Step 1 read Big Picture, step 9 Process Modelling, step 13 Software Design, step 15 Technology, and step 16 Wrap-up |
| REQ-002 AC-2: each kind step needs its kind | Browser: added a command, a policy, a read model, and an aggregate | verified | Each step read "Step complete" after its own kind |
| REQ-002 AC-3: phase steps read the phase | Browser: set the Phase control twice | verified | Both phase steps completed. Before Software Design the palette offered no Aggregate. |
| REQ-003 AC-1: the snapshot flags notes without text | Side effect: read the localStorage entry after the note | verified | The entry held no note text |
| REQ-003 AC-2: a new note completes the step | Browser: **Edit** on a command, filled Technology note, saved | verified | The panel read "Step complete" |
| REQ-004 AC-1: version 2 round trip | Side effect: read the localStorage entry | verified | `version` 2 and `stepId` `technology-notes` |
| REQ-004 AC-2: version 1 maps to the same step | Browser: seeded a version 1 entry at index 5, then reloaded | verified | The panel opened at "Step 16 of 16", "Session complete" |
| REQ-004 AC-3: an unknown id loads as null | Unit run of `tutorial-progress.test.ts` | not-verifiable | A browser run would need a forged entry. The unit test covers it. |
