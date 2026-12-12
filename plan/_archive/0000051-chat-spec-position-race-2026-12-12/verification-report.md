---
title: "Verification Report - 0000051-chat-spec-position-race"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000051-chat-spec-position-race

## Started

- The Playwright web server, sync server, and Keycloak, as `playwright.config.ts` starts them.
- A scratch probe: a copy of the chat spec that holds the PixiJS renderer chunk for 4 s in Carol's browser.
- A second probe copy without the **Reset view** wait.

## Run

1. Without the wait, the probe failed as the 0000049 CI run did. Carol listed 2 chat rows, not 0.
2. With the wait, the probe passed, including the 1,200-unit distance check.
3. `chat.spec.ts` and `voice.spec.ts` passed 10 of 10 with `--repeat-each 5`.
4. The full Playwright suite passed 40 of 40.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Browser run with a late scene | verified | Carol's message lay 1,200 units right of Alice's, read through `listChat`. |
| REQ-001 AC-2 | Repeated browser runs | verified | 10 of 10 spec runs passed. Without the wait, the late-scene probe failed with 2 rows. |

## Observation outside the criteria

- The discovery corrected the roadmap row. The chat filter runs in the browser against the view centre, not on the server.
