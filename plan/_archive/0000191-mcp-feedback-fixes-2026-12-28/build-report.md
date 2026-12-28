# Build report - 0000191-mcp-feedback-fixes

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 98 | 0 |
| P1 Plan | 0 | primary | 0 | 8 | 0 |
| P2 Implement | 6 | primary | 53 | 3214 | 2 |
| P3 Validate and Accept | 0 | primary | 0 | 55 | 0 |
| P4 Ship | 0 | primary | 0 | 0 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build Report - 0000191-mcp-feedback-fixes

**Run speed:** standard

## Agent assessment

- Scope: bundle 6 fixes the bundle 5 trial findings. It covers backlog entries 0000187 to 0000190 and the token expiry brief.
- Parallelism: the lead built the batch model, the route, author names on stickies, and the pivotal lane. Five helpers built the MCP tools, the agent batch UI, the layout, the server side of author names, and token expiry.
- A sixth helper brought the coverage docs, interface contracts, and versions up to date.
- Self-corrections: 1. Two pivotal lane tests expected the home view, but the board opens at a fit view. They now read the layer offset.
- Stops: none.
- The agent ran no local Playwright or rehearsal. CI judges both.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 1 | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 9 | 0 |
| docs | inline | 1 | 0 |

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
| code | inline | 9 | 0 |
| docs | inline | 1 | 0 |
