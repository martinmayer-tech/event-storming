# Build report - 0000127-mcp-short-token-renewal

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 27 | 0 |
| P1 Plan | 0 | primary | 0 | 31 | 0 |
| P2 Implement | 0 | primary | 6 | 401 | 0 |
| P3 Validate and Accept | 0 | primary | 0 | 39 | 0 |
| P4 Ship | 0 | primary | 0 | 7 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build Report - 0000127-mcp-short-token-renewal

## Parallelism

- Not applied in the run. Each phase ran inline. Before the run, two review subagents ran in parallel over the code.

## Self-corrections

- None.

## Improvement suggestions

- P0: the clean-clone baseline needs `pnpm install` in the clone.
- P0: the id counter read 0000043, below shipped ids. Check it against the roadmap at each reserve.

## Stops and rework

- Stops: none.

## Inherited failures

- Inherited failures: none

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
