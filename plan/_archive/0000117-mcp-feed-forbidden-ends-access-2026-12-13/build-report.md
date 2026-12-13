# Build report - 0000117-mcp-feed-forbidden-ends-access

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 27 | 0 |
| P1 Plan | 0 | primary | 0 | 43 | 0 |
| P2 Implement | 0 | primary | 493 | 29591 | 0 |
| P3 Validate and Accept | 0 | primary | 12 | 735 | 0 |
| P4 Ship | 0 | primary | 0 | 12 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000117-mcp-feed-forbidden-ends-access

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline ran during P0 to P2.
- **Self-corrections:** 3.
  - The ADR index row took the decisions index to 802 words. Avoidable: shorten titles before each row.
  - docs-check refused the change word "since". Avoidable: use "because".
  - The first two Playwright runs failed after a worker restart. A stale Vite server held port 5173, and Keycloak was down. Not avoidable from the code.
- **Improvement suggestions:**
  - P3: after a restart, check ports 1234 and 5173 and the Keycloak realm before Playwright.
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
