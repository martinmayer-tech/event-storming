# Build report - 0000136-production-compose-split

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 1 | 0 |
| P1 Plan | 0 | primary | 0 | 3 | 0 |
| P2 Implement | 0 | primary | 1 | 79 | 0 |
| P3 Validate and Accept | 0 | primary | 15 | 946 | 0 |
| P4 Ship | 0 | primary | 0 | 0 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build Report - 0000136-production-compose-split

## Agent assessment

- Parallelism: none.
- Self-corrections: 0.
- Stops: none.
- Inherited failures: `src/sync-server/test/canvas-api.test.ts: AC-3: an import body over 5 MiB gets body-too-large`. It fails on `main` too, on macOS only. The server closes the socket during the upload, and the client can report a write error.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 0 | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| content | inline | 2 | 0 |
