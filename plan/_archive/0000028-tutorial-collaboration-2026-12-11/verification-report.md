---
title: "Verification Report - 0000028-tutorial-collaboration"
summary: "Each acceptance criterion checked by running the app in Chromium."
---
# Verification Report - 0000028-tutorial-collaboration

## What ran

- Keycloak from Docker Compose with the test realm.
- The sync server with in-memory storage on port 1234, and the Vite page on port 5173.
- A Playwright script in the session scratchpad drove Chromium as `alice`, with `bob` in a second context. The agent stopped both servers afterwards.

## Criteria

| Criterion | Method | Outcome | Observation |
|-----------|--------|---------|-------------|
| REQ-001 AC-1: the section sits before the finish | Browser: **Back** from the finish | verified | Steps 16 to 19 read Collaboration, step 15 read Technology, and step 20 is the finish. Step 16 "Work together" shows no **Skip step**. |
| REQ-001 AC-2: saved progress keeps its step | Browser: seeded a version 2 entry at `finish`, then reloaded | verified | The panel opened at "Step 20 of 20", "Session complete" |
| REQ-001 AC-3: earlier events do not count | Browser: sent an invite, moved on, then went **Back** to the share step | verified | The share step read "Not done yet" |
| REQ-002 AC-1: a sent invite completes the step | Browser: **Share**, invited `bob@example.test` as editor | verified | "Step complete" 68 ms after **Invite** |
| REQ-002 AC-2: a refused invite keeps the step open | Unit run of `share-panel.test.tsx` | not-verifiable | The form blocks bad input, so a browser run would need a forced server refusal. The unit test covers it. |
| REQ-002 AC-3: an agent token does not count | Browser: added an agent named Summariser | verified | The step stayed "Not done yet" |
| REQ-003 AC-1: a second person completes the step | Browser: `bob` opened the canvas | verified | "Step complete" 2 ms after bob's page read Connected. With bob gone, the step read "Not done yet" again. |
| REQ-003 AC-2: an agent does not count | Browser: the agent token above held no connection | verified | One person listed, step "Not done yet". The page test covers an agent in the presence push. |
| REQ-004 AC-1: opening History completes the step | Browser: selected **History** | verified | "Step complete" |
| REQ-004 AC-2: closing History adds no event | Browser: closed **History** | verified | The step stayed complete. A reload cleared the events, and the step read "Not done yet". |

## Side effects

- The stored progress entry held no `@` and no event name after the invite.
