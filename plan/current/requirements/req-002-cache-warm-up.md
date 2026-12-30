# REQ-002: a CI run builds the proximity image at most once

## Acceptance criteria

- AC-1: one job looks up the proximity image in the cache, and builds and saves it on a miss, with retries and `timeout-minutes: 15`.
- AC-2: every job that starts the proximity service waits for that job.
- AC-3: on a hit, the job loads nothing, so a pull request run gets no more than a few seconds slower.
