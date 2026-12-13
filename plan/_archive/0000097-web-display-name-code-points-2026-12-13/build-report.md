# Build report - 0000097-web-display-name-code-points

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 26 | 0 |
| P1 Plan | 0 | primary | 1 | 90 | 0 |
| P2 Implement | 0 | primary | 5 | 336 | 0 |
| P3 Validate and Accept | 1 | primary | 2 | 124 | 0 |
| P4 Ship | 0 | primary | 0 | 8 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000097-web-display-name-code-points

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent ran while Playwright ran.
- **Self-corrections:** 2.
  - The test used `String.prototype.isWellFormed`, which the TypeScript lib target lacks. Avoidable: check the lib target before a new built-in.
  - The coverage doc kept the old unit count. Avoidable: update the Unit and Total rows together.
- **Improvement suggestions:**
  - P2: run the coverage count guard right after each coverage doc edit.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-001 (U2), the coverage unit count missed the new test.
- **Inherited failures:** none.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 1 (REQ-001) | 2 | ok |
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
| unclassified | unclassified | 0 | 1 |
