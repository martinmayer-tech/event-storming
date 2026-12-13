# Build report - 0000110-mcp-read-chat-pair-check

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 30 | 0 |
| P1 Plan | 0 | primary | 0 | 40 | 0 |
| P2 Implement | 0 | primary | 6 | 418 | 0 |
| P3 Validate and Accept | 1 | primary | 1 | 118 | 0 |
| P4 Ship | 0 | primary | 0 | 11 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000110-mcp-read-chat-pair-check

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent ran while Playwright ran.
- **Self-corrections:** 2.
  - Two ADR cites took table cells to 26 words, and the docs hook refused the commit. Avoidable: count a cell before adding a cite.
  - The ship check asked for an MCP guide edit after the tool change. Avoidable: list `docs/agent-mcp.md` in the docs unit when a tool changes.
- **Improvement suggestions:**
  - P1: name the MCP guide in the living docs unit for every agent-mcp tool change.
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
