# REQ-002: every CI job stops at a time limit

## Acceptance criteria

- AC-1: each job in the CI workflows sets `timeout-minutes`, about twice its usual time or more.
- AC-2: each Playwright browser install step sets `timeout-minutes: 5` and tries once more after a failure.
