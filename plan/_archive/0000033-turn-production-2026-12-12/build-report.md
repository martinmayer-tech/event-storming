# Build report - 0000033-turn-production

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 80 | 0 |
| P1 Plan | 0 | primary | 0 | 56 | 0 |
| P2 Implement | 0 | primary | 5 | 305 | 0 |
| P3 Validate and Accept | 0 | primary | 2 | 130 | 0 |
| P4 Ship | 0 | primary | 0 | 7 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000033-turn-production

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass. U1 and U2 ran in sequence, because U2 describes the U1 file.
- **Self-corrections:** 0.
- **Improvement suggestions:**
  - P1: no component manifest owns the Compose files. A manifest entry would give the docs check a trigger for them.
  - P3: the coturn image logs an empty "Unknown argument" error with either file. A backlog entry could trace it to the image entrypoint.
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
