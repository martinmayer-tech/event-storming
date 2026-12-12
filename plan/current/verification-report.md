---
title: "Verification Report - 0000035-tutorial-progress-rate-limit"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000035-tutorial-progress-rate-limit

## Started

- A sync server from `createSyncServer` with memory storage and test keys, on a free port. A `tsx` script in the scratchpad sent real HTTP requests to it, then stopped it.
- The Playwright web servers: the sync server on 1234 and the Vite page on 5173, with the local Keycloak.
- A scratch Playwright spec in `src/e2e/tests-verify/`, deleted after the run.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | HTTP against the running server | verified | 21 PUTs as one person on canvas A: 20 answered 204, the 21st 429 `{"error":"rate-limited"}`. A GET then read step `s20`. |
| REQ-001 AC-2 | HTTP against the running server | verified | The same person at the limit on canvas A got 204 on canvas B. The API test shows a second person on canvas A gets 204. |
| REQ-001 AC-3 | HTTP against the running server | verified | After a 10,050 ms wait the same person got 204 on canvas A again. |
| REQ-002 AC-1 | Chromium click-through | verified | The spec answered the first progress PUT with 429. The browser sent the next PUT 10,029 ms later, and the server answered 204. |
| REQ-002 AC-2 | Chromium click-through | verified | During the wait the learner moved on a step. The resend carried `first-event`, not the refused `big-picture`, and no other PUT ran. |

## Regression

- The Playwright suite passed 40 of 40, including the three tutorial specs that save progress fast.
