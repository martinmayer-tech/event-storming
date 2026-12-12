# Build report - 0000082-chat-body-cap

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 46 | 0 |
| P1 Plan | 0 | primary | 1 | 60 | 0 |
| P2 Implement | 0 | primary | 6 | 368 | 0 |
| P3 Validate and Accept | 1 | primary | 1 | 103 | 0 |
| P4 Ship | 0 | primary | 0 | 11 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000082-chat-body-cap

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent ran while Playwright ran.
- **Self-corrections:** 3.
  - A hook refused a `git add` with a shell variable. Avoidable: write literal paths from the start.
  - The P0 lines carried each time twice, since the script adds its own. Avoidable: pass the text with no time.
  - An ADR cite pushed `docs/api-index.md` over its 400-word limit. Avoidable: check the limit before adding a cite.
- **Improvement suggestions:**
  - P2: run `docs-check.mjs check` before the first docs commit.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-001 (U2): the agent trimmed a word from `docs/api-index.md`.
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
| content | inline | 1 | 1 |
