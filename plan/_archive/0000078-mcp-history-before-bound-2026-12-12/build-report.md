# Build report - 0000078-mcp-history-before-bound

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 47 | 0 |
| P1 Plan | 0 | primary | 0 | 40 | 0 |
| P2 Implement | 0 | primary | 5 | 324 | 0 |
| P3 Validate and Accept | 1 | primary | 1 | 111 | 0 |
| P4 Ship | 0 | primary | 0 | 1 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000078-mcp-history-before-bound

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent ran while Playwright ran.
- **Self-corrections:** 2.
  - Zod ran the refinement after a failed pattern, and `BigInt("abc")` threw. Avoidable: guard each refinement on the pattern.
  - The first docs ship check named `docs/agent-api.md` and `docs/agent-mcp.md`. Avoidable: grep the guides for the changed parameter before the check.
- **Improvement suggestions:**
  - P3: a refinement that cites an ADR needs a check that the ADR states that rule.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-001 (U1): the refinement threw on a value that failed the pattern.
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
