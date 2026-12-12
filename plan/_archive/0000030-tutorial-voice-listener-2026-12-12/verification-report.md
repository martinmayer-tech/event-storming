---
title: "Verification Report - 0000030-tutorial-voice-listener"
summary: "Each acceptance criterion checked by running the app in Chromium."
---
# Verification Report - 0000030-tutorial-voice-listener

## What ran

- Keycloak from Docker Compose with the test realm.
- The sync server with in-memory storage on port 1234, and the Vite page on port 5173. Playwright started and stopped both.
- A Playwright script in a scratch folder drove two Chromium contexts with fake media. `alice` was the learner and `bob` the listener, both at the default view. The agent deleted the script afterwards.
- The tutorial browser spec ran the same flow with a lone join first.

## Criteria

| Criterion | Method | Outcome | Observation |
|-----------|--------|---------|-------------|
| REQ-001 AC-1: a receiver report sets heard | Browser: alice in voice with Mute off, bob joined near | verified | The voice step showed "Step complete" 88 ms after alice turned Mute off, with bob in "Talking with" |
| REQ-001 AC-2: no report, a failed call, or Mute keeps heard false | Browser: alice muted, bob joined and linked, then 6 s of waiting. Unit run of `voice-manager.test.ts`. | verified (Mute, no report). not-verifiable in a browser (failed call, video report) | The step read "Not done yet" while muted with a linked listener. A browser can't make `getStats` reject on demand, so the unit test covers a failed call and a video report. |
| REQ-001 AC-3: leave stops the poll | Unit run of `voice-manager.test.ts` with fake timers | not-verifiable in a browser | A page exposes no count of stats calls. The unit test shows 1 call before leave and none in the 3 s after. |
| REQ-002 AC-1: joining alone does not complete the step | Browser: alice joined voice alone and waited 2 s | verified | The step read "Not done yet", and **Skip step** showed. The step text asked for a second person and named **Skip step**. |
| REQ-002 AC-2: a listener completes the step | Browser: as REQ-001 AC-1 | verified | "Step complete" showed. After **Leave voice** and 2.5 s, the step still read "Step complete", and **Next** stayed enabled. |
| REQ-002 AC-3: two browsers complete the step within 10 s | Browser spec `tutorial.spec.ts` | verified | bob joined voice near alice, and alice's step completed inside the 10 s limit. The whole test took 9.6 s, including sign-in. axe-core found no serious or critical issue. |
