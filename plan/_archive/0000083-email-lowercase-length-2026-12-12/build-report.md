# Build report - 0000083-email-lowercase-length

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 42 | 0 |
| P1 Plan | 0 | primary | 0 | 36 | 0 |
| P2 Implement | 0 | primary | 5 | 352 | 0 |
| P3 Validate and Accept | 1 | primary | 3 | 190 | 0 |
| P4 Ship | 0 | primary | 0 | 11 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000083-email-lowercase-length

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent ran while the agent wrote the P3 reports.
- **Self-corrections:** 3.
  - The discovery cited a vague ADR, so the agent named ADR-0085. Avoidable: search the ADRs before the first draft.
  - A contract sentence grew to 26 words, and the prose check refused it. Avoidable: count words before adding a clause.
  - The docs pass restored 2 meanings that word trims had dropped. Avoidable: test each trim against its meaning.
- **Improvement suggestions:**
  - P2: prefer trims that drop an article over trims that drop a condition.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-001 (U2): the agent shortened a 26-word contract sentence.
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
