# Build report - 0000037-mcp-request-timeout

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 31 | 0 |
| P1 Plan | 0 | primary | 0 | 39 | 0 |
| P2 Implement | 0 | primary | 6 | 390 | 0 |
| P3 Validate and Accept | 0 | primary | 3 | 231 | 0 |
| P4 Ship | 0 | primary | 0 | 9 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000037-mcp-request-timeout

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass. U1 and U2 ran in sequence, because the docs describe the code.
- **Self-corrections:** 0.
- **Improvement suggestions:**
  - P2: the word-limit trims in the overview docs dropped ADR-0029, ADR-0048, and "with one token". The docs edit pass caught the loss. Diff each trim against the base before the commit.
  - P3: the live stall check waits the full 30 s. An environment override for the limit would shorten it, but the run kept the shipped default.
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
