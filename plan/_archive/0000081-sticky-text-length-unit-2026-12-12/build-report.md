# Build report - 0000081-sticky-text-length-unit

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 38 | 0 |
| P1 Plan | 0 | primary | 0 | 39 | 0 |
| P2 Implement | 0 | primary | 5 | 340 | 0 |
| P3 Validate and Accept | 1 | primary | 3 | 201 | 0 |
| P4 Ship | 0 | primary | 0 | 1 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000081-sticky-text-length-unit

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent ran while Playwright ran.
- **Self-corrections:** 2.
  - A living-docs cite pushed a dependency-graph sentence to 26 words, and the commit hook refused it. Avoidable: count the sentence before adding a cite.
  - The docs pass found the emoji rule overstated and an ADR cite on the wrong row. The agent aligned the schema text. Avoidable: state the exact rule, a code point above U+FFFF, from the start.
- **Improvement suggestions:**
  - P1: name the exact counting rule in the requirement, so the code and the docs share one wording.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-001 (U2): the agent split a 26-word sentence.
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
