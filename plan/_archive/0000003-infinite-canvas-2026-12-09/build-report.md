# Build report - 0000003-infinite-canvas

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 1 | primary | 3 | 188 | 1 |
| P1 Plan | 5 | primary | 4 | 243 | 1 |
| P2 Implement | 9 | primary | 43 | 2617 | 3 |
| P3 Validate and Accept | 4 | primary | 10 | 620 | 2 |
| P4 Ship | 0 | primary | 0 | 10 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000003-infinite-canvas

**Run speed:** standard

## Agent assessment

- **Parallelism:** The human asked for more subagents mid-run, and the run used 17 dispatches.
  - P0: one spike agent measured PixiJS while the agent drafted the design.
  - P1: 5 requirement writers ran in parallel.
  - P2: U1 and U2 ran in parallel. U3 started as soon as U1 ended. U4 wrote its suites during U3. U5 docs ran beside U4.
  - P3: verification, security review, and the docs edit pass ran in parallel. A fix agent followed the security review.
- **Self-corrections:** 2.
  - REQ-005: the CI metric kept a "normalised" name after measurement removed the divisor, and sync latency needed a noise floor. Avoidable in part: the spike had already shown that calibration did not help.
  - REQ-003 and REQ-004: four security findings needed bounds and escaping. Avoidable: the requirements could name input bounds for wheel and pan.
- **Improvement suggestions:**
  - P0: make the spike measure the CI metric's run-to-run spread before the design names a metric.
  - P1: state numeric bounds for every pointer and wheel input in the requirement's Input Validation section.
  - P2: a worker restart stopped U4 mid-run. The agent resumed it from its uncommitted files. Long measured units should commit after each stage.
  - P3: GitHub Actions runners may differ from this session in speed. Check the first CI run of the performance gate against the stored baseline.
- **Stops:** none. The build log holds 2 `Rework:` causes, as above.
- **Inherited failures:** none.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 1 (REQ-003) | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | primary | 6 | 3 |
