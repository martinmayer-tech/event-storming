# Build report - 0000063-text-length-code-points

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 53 | 0 |
| P1 Plan | 0 | primary | 0 | 50 | 0 |
| P2 Implement | 0 | primary | 5 | 334 | 0 |
| P3 Validate and Accept | 1 | primary | 5 | 319 | 0 |
| P4 Ship | 0 | primary | 0 | 1 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000063-text-length-code-points

## Agent assessment

- **Parallelism:** U1 and U2 shared a batch but ran one after the other inline. The docs pass subagent ran in the background while the agent wrote the P3 reports.
- **Self-corrections:** 3.
  - The first agent name RED came from a helper scoped to another test block. Avoidable: read the helper's scope before reuse.
  - The old-code probe stopped on a missing alert. Avoidable: give each probe a path for the old behaviour.
  - Discovery claimed zod counts UTF-16 units. Avoidable: probe the library in P0, as the 0000062 run did with Yjs.
- **Improvement suggestions:**
  - P0: confirm each claim from a bug hunt with a scratch probe before the design.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-002 (U2), a test helper out of scope.
- **Inherited failures:** none.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 1 (REQ-002) | 2 | ok |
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
| unclassified | unclassified | 0 | 1 |
