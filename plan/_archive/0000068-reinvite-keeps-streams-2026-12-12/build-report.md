# Build report - 0000068-reinvite-keeps-streams

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 72 | 0 |
| P1 Plan | 0 | primary | 0 | 46 | 0 |
| P2 Implement | 0 | primary | 6 | 414 | 0 |
| P3 Validate and Accept | 1 | primary | 3 | 217 | 0 |
| P4 Ship | 0 | primary | 0 | 12 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000068-reinvite-keeps-streams

## Agent assessment

- **Parallelism:** two code units and one docs unit ran in order. The docs pass subagent ran while the agent wrote the P3 reports.
- **Self-corrections:** 3.
  - A word-neutral edit pushed `api-index.md` to 401 words. Avoidable: count the words before the edit.
  - A word-neutral edit pushed `dependency-graph.md` to 501 words. Avoidable: swap a word instead of adding one.
  - Two build-log lines carried a doubled time. Avoidable: the line script adds the time itself.
- **Improvement suggestions:**
  - P2: check claims about side effects, such as history, against the route code before writing the contract note.
  - P3: tell the docs pass which rows must keep an ADR reference for the ship check.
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
