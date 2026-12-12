---
title: "Verification Report - 0000036-tutorial-progress-snapshot-size"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000036-tutorial-progress-snapshot-size

## Started

- The Playwright web servers: the sync server on 1234 with memory storage, and the Vite page on 5173, with the local Keycloak.
- A scratch Playwright spec in `src/e2e/tests-verify/`, deleted after the run.

## Run

1. Browser A signed in as `alice` and imported a canvas file of 3,000 domain events through **Canvas JSON file**.
2. Browser A opened **Tutorial**, pressed **Start**, and skipped to "Read the history". It then opened **History**, and the step showed "Step complete".
3. Browser B, a new context with no localStorage, opened the same canvas and **Tutorial**.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Chromium, request bodies | verified | All 19 progress PUTs answered 204. Each body held the trimmed flag and no start stickies, at most 135 bytes. |
| REQ-001 AC-2 | Unit test | verified | `tutorial-progress-sync.test.ts` sends a 10-sticky record whole. The Playwright suite saves small records with 204. |
| REQ-002 AC-1 | Unit test | not-verifiable | A reload in browser A would run the merge, but the page shows no sign of which start it kept. The unit test reads the stored start. |
| REQ-002 AC-2 | Chromium click-through | verified | Browser B showed "Read the history" and "Step complete" from the saved History event. The 3,000 imported stickies completed no step. |

## Regression

- The Playwright suite passed 40 of 40.

## Before the change

- Discovery measured 106 bytes per sticky, so a 3,000-sticky start would make a body of about 318 KB. The server refuses a body over 262,144 bytes.
