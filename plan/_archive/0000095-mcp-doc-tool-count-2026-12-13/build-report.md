# Build report - 0000095-mcp-doc-tool-count

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 31 | 0 |
| P1 Plan | 0 | primary | 0 | 43 | 0 |
| P2 Implement | 0 | primary | 5 | 338 | 0 |
| P3 Validate and Accept | 1 | primary | 1 | 83 | 0 |
| P4 Ship | 0 | primary | 0 | 0 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000095-mcp-doc-tool-count

## Agent assessment

- **Parallelism:** one test unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent ran while Playwright ran.
- **Self-corrections:** 1.
  - The first design cited ADR-0076 for the chat tools. ADR-0035 added them. Avoidable: grep the ADRs for the tool name first.
- **Improvement suggestions:**
  - P0: grep the ADRs for a name before citing one.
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
| content | inline | 2 | 0 |
