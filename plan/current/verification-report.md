---
title: "Verification Report - 0000049-event-stream-expiry-test"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000049-event-stream-expiry-test

## Started

- The sync-server Vitest suite with the test database.
- The Playwright suite, three more times after one failure.

## Run

1. With the old 1-second token, the late signing check failed: the token had 97 ms of life.
2. With the 2-second token, the agent ran the expiry test 10 times in a row.
3. The Playwright suite ran once with 1 failure, then 3 times with 40 of 40 passed.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Repeated test runs | verified | 10 of 10 runs passed. Each signed at least 900 ms into a clock second. |
| REQ-001 AC-2 | Test runs | verified | Each run got the 4401 close. The old 1-second token, signed late, held 97 ms of life. |

## Observation outside the criteria

- One Playwright run failed `src/e2e/tests/chat.spec.ts:125`. The far browser showed 2 chat rows.
- The spec never waits for the server to learn the far browser's new position. Three reruns passed 40 of 40. Roadmap row 0000051 covers the race.
