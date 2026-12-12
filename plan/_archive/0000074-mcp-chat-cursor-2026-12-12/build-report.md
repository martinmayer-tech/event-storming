# Build report - 0000074-mcp-chat-cursor

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 28 | 0 |
| P1 Plan | 0 | primary | 1 | 62 | 0 |
| P2 Implement | 0 | primary | 5 | 309 | 0 |
| P3 Validate and Accept | 1 | primary | 1 | 104 | 0 |
| P4 Ship | 0 | primary | 0 | 10 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000074-mcp-chat-cursor

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent and hunt pass 4 ran while Playwright ran.
- **Self-corrections:** 2.
  - A hook refused a `git add` that named a shell variable. Avoidable: write literal paths in every `git add`.
  - The first verification draft cited test lines one off. Avoidable: grep the feature id before writing cites.
- **Improvement suggestions:**
  - P1: compare each MCP tool's input schema with its own result types.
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
