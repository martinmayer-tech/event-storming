# Build report - 0000023-mcp-token-renewal

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 51 | 0 |
| P1 Plan | 0 | primary | 0 | 0 | 0 |
| P2 Implement | 0 | primary | 8 | 503 | 0 |
| P3 Validate and Accept | 0 | primary | 2 | 155 | 0 |
| P4 Ship | 0 | primary | 0 | 5 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000023-mcp-token-renewal

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass while the agent wrote the security report and the changelog. P2 ran its units in sequence.
- **Self-corrections:** 0.
- **Improvement suggestions:**
  - P2: run the clean clone with an install step from the start. A bare `pnpm test` fails with no `node_modules`.
  - P3: a short-lived access token in the test realm would let a run watch a real expiry. The run moved the source clock instead.
- **Stops:** none. No `Rework:` line.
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
| code | inline | 2 | 0 |
| content | inline | 1 | 0 |
