# Build report - 0000055-agent-add-single-submit

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 32 | 0 |
| P1 Plan | 0 | primary | 1 | 63 | 0 |
| P2 Implement | 0 | primary | 6 | 380 | 0 |
| P3 Validate and Accept | 1 | primary | 2 | 148 | 0 |
| P4 Ship | 0 | primary | 0 | 11 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000055-agent-add-single-submit

## Agent assessment

- **Parallelism:** the docs pass subagent ran in the background during the Playwright run.
- **Self-corrections:** 4.
  - A bare `reserve-id.mjs` call advanced the backlog counter. The agent restored the file. Avoidable: take the next ADR id from `docs/adr/`.
  - A `git add` with a shell variable hit the hook. Avoidable: write literal paths.
  - The design first named the wrong upstream rows. Avoidable: grep the roadmap before naming a row.
  - The security report first cited the sharing guard for an agents finding. Avoidable: check each cite against its finding.
- **Improvement suggestions:**
  - P1: take ADR ids from the `docs/adr/` listing.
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
| code | inline | 2 | 0 |
| content | inline | 1 | 0 |
