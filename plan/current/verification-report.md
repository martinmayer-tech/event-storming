---
title: "Verification Report - 0000032-tutorial-progress-sync"
summary: "Each acceptance criterion checked by running the app in Chromium and calling the routes."
---
# Verification Report - 0000032-tutorial-progress-sync

## What ran

- Keycloak from Docker Compose with the test realm.
- The sync server with in-memory storage on port 1234, and the Vite page on port 5173. Playwright started and stopped both.
- A Playwright script in a scratch folder drove three Chromium contexts as `alice`. It also called the routes with test-realm tokens for `alice` and `bob`. The agent deleted the script afterwards.

## Criteria

| Criterion | Method | Outcome | Observation |
|-----------|--------|---------|-------------|
| REQ-001 AC-1: the pull writes the server record to the browser | Browser: a fresh context opened the canvas after context A saved | verified | The panel opened at step 19 of 23, "Read the history", with "Step complete" 8 ms after the **Tutorial** click |
| REQ-001 AC-2: saves reach the server in order | Browser: watched the `PUT` responses of context A, then read the record | verified | 19 `PUT` calls all answered 204. `GET` then returned `stepId: "history"` and `events: ["history-opened"]`. |
| REQ-001 AC-3: a second browser resumes the tutorial | Browser, as AC-1 | verified | Same observation as AC-1 |
| REQ-002 AC-1: a record round-trips per subject | HTTP: `GET` with the token of `alice` | verified | 200 with the 5 record keys only: `version`, `stepId`, `start`, `events`, and `heard` |
| REQ-002 AC-2: refusals | HTTP: `GET` as `bob`, who is no member, then two bad `PUT` calls as `alice` | verified | 403 `forbidden`, 400 `invalid-body` for version 2, and 400 `body-too-large` for 300 KiB. The agent token refusal ran in the integration test only. |
| REQ-002 AC-3: Postgres store | Integration test against local PostgreSQL 16 | verified by test run | The second write replaced the first, and the canvas delete removed the row |
| REQ-003 AC-1: a slow server | Unit test with fake timers | not-verifiable in a browser | A browser run can't hold a call open for a measured 2 s without a proxy. The unit test ends the pull at 2,000 ms. |
| REQ-003 AC-2: a failing server | Browser: a fresh context with every progress call answered 500 | verified | The panel opened at the welcome step. After **Start**, localStorage held `stepId: "big-picture"`. |
