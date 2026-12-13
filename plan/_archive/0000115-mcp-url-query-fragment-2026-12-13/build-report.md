# Build report - 0000115-mcp-url-query-fragment

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 27 | 0 |
| P1 Plan | 0 | primary | 0 | 42 | 0 |
| P2 Implement | 0 | primary | 6 | 392 | 0 |
| P3 Validate and Accept | 1 | primary | 1 | 106 | 0 |
| P4 Ship | 0 | primary | 0 | 10 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000115-mcp-url-query-fragment

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent ran while Playwright ran.
- **Self-corrections:** 1.
  - The ADR index row took the decisions index to 803 words. Avoidable: the index sits near its limit, so each row needs room made first.
- **Improvement suggestions:**
  - P1: shorten old index titles before each index row.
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
