# Build report - 0000042-coturn-start-argument

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 34 | 0 |
| P1 Plan | 0 | primary | 0 | 0 | 0 |
| P2 Implement | 0 | primary | 5 | 340 | 0 |
| P3 Validate and Accept | 0 | primary | 2 | 147 | 0 |
| P4 Ship | 0 | primary | 0 | 8 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000042-coturn-start-argument

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass while Playwright ran. U1 and U2 ran in sequence, because the docs describe the change.
- **Self-corrections:** 0.
- **Improvement suggestions:**
  - P0: a bisect ran `docker run --rm` under `timeout`. The timeout stopped the client but left one container running until P3. Use `docker run -d` with `docker rm -f` for short probes.
  - P1: a `git add` with a path variable tripped the guard hook. Write literal paths from the start.
- **Stops and rework:**
  - Stops: none.
  - Rework: none.
- **Inherited failures:** none.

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
| code | inline | 1 | 0 |
| content | inline | 1 | 0 |
