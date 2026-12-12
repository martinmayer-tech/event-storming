# Build report - 0000030-tutorial-voice-listener

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 3 | 212 | 0 |
| P1 Plan | 0 | primary | 1 | 107 | 0 |
| P2 Implement | 0 | primary | 10 | 614 | 0 |
| P3 Validate and Accept | 1 | primary | 10 | 645 | 0 |
| P4 Ship | 0 | primary | 0 | 5 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000030-tutorial-voice-listener

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass. U1 and U2 ran in sequence, because U2 reads the U1 heard state. Batch 3 planned U3 and U4 together, but the build log shows them run in sequence.
- **Self-corrections:** 0 in P3. P2 logged 1 rework on REQ-002. It was avoidable: the P0 scope lock asked about a reload but not about the learner leaving voice after the step completed.
- **Improvement suggestions:**
  - P0: the scope lock should trace each instruction in a step body, such as "Select Leave voice", against the step check.
  - P0: the first baseline run in a clean clone failed with `vitest: not found`. The `baselineCommand` should install packages first.
  - P4: three living docs sat at their word limits, so each new fact forced cuts elsewhere. The plan should list word headroom for the docs a run touches.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-002 (U2): leaving voice cleared the live heard state and disabled **Next**. The page now keeps the first heard state.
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
| code | inline | 3 | 1 |
| content | inline | 1 | 0 |
