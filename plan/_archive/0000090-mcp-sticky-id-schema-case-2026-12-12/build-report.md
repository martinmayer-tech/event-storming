# Build report - 0000090-mcp-sticky-id-schema-case

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 21 | 0 |
| P1 Plan | 0 | primary | 0 | 34 | 0 |
| P2 Implement | 0 | primary | 5 | 349 | 0 |
| P3 Validate and Accept | 1 | primary | 1 | 111 | 0 |
| P4 Ship | 0 | primary | 0 | 0 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000090-mcp-sticky-id-schema-case

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent ran while Playwright ran.
- **Self-corrections:** 2.
  - A hook refused the run start and the plan writes in one command, before the sentinel existed. Avoidable: run `run-start.mjs` alone first.
  - A living-doc cite raised the registry word count by 3. Avoidable: count the words before the commit.
- **Improvement suggestions:**
  - P0: run `run-start.mjs` as its own command.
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
