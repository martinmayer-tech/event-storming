# Build report - 0000080-chat-restart-catch-up

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 44 | 0 |
| P1 Plan | 0 | primary | 0 | 55 | 0 |
| P2 Implement | 0 | primary | 6 | 367 | 0 |
| P3 Validate and Accept | 1 | primary | 2 | 151 | 0 |
| P4 Ship | 0 | primary | 0 | 1 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000080-chat-restart-catch-up

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent ran while Playwright ran.
- **Self-corrections:** 2.
  - `prettier --write` with no repo config rewrapped the chat files, as it had the history files in PR #81. Avoidable: run no formatter that the repo does not configure.
  - Three word-saving edits in the living docs changed their meaning, and the docs pass reversed them. Avoidable: check the meaning of each swap against the code.
- **Improvement suggestions:**
  - P2: check `git diff --stat` after each code edit, so a reformat shows before the commit.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-001 (U1): the agent restored the chat files after a reformat.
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
| code | inline | 1 | 1 |
| content | inline | 1 | 0 |
