# Build report - 0000034-mcp-start-timing-flake

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 90 | 0 |
| P1 Plan | 0 | primary | 1 | 60 | 0 |
| P2 Implement | 0 | primary | 6 | 400 | 0 |
| P3 Validate and Accept | 0 | primary | 1 | 91 | 0 |
| P4 Ship | 0 | primary | 0 | 11 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000034-mcp-start-timing-flake

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass. U1 and U2 ran in sequence, because U2 describes the U1 change.
- **Self-corrections:** 1. The probe fixture used the global `process` and failed lint. Avoidable: an import from `node:process` belongs in every `.mjs` fixture.
- **Improvement suggestions:**
  - P1: the design took the component version from `package.json`. The version lives in `component.yml`, so P0 should read it there.
  - P2: the agent-mcp coverage table had drifted by 16 tests. A docs test could compare its totals with the suite.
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
